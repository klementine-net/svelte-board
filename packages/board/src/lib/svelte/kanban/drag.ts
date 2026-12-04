/*
 * A card dragged with a pointer: what needs a screen. It decides when a press becomes a drag (a
 * mouse after a short move, a finger after a still press, so a swipe still scrolls), moves a
 * copy of the card under the pointer, finds the place beneath it, scrolls the board and a
 * column near their edges, and flies the copy to wherever the card stands once it is let go.
 * What the drag means is the editor's: this file calls `pickUp`, `carryTo`, `drop`, `cancel`.
 */

import { tick } from 'svelte';
import type { Editor, Place } from '../../core.ts';

/** A press that starts on one of these inside a card is that control's, not a drag. */
const OWN_PRESS =
	'button, a[href], input, select, textarea, label, [contenteditable=""], [contenteditable="true"], [role="button"], [role="checkbox"], [role="menuitem"], [data-kb-press]';
const SLOP = 5; // px a mouse moves before a press becomes a drag
const TOUCH_SLOP = 8; // px a finger may wander during the long press
const LONG_PRESS = 350; // ms a finger holds still before the card lifts
const EDGE = 56; // px from a scroller's edge where it starts scrolling by itself
const EDGE_SPEED = 18; // px per frame at the very edge

type Pending = {
	card: string;
	el: HTMLElement;
	pointerId: number;
	touch: boolean;
	x0: number;
	y0: number;
	x: number;
	y: number;
	timer: ReturnType<typeof setTimeout> | 0;
	active: boolean;
};

export type DragOptions = {
	editor: () => Editor;
	root: () => HTMLElement | null;
	/** Where the copy of the card is put: over the board, inside it. */
	layer: () => HTMLElement | null;
	/** What scrolls sideways. */
	viewport: () => HTMLElement | null;
	/** The card whose copy is flying to it: the renderer hides it until the copy lands. */
	landing: (card: string | null) => void;
};

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A duration the stylesheet names (`--kb-dur-base`), in ms. */
function ms(node: Element, name: string, fallback: number): number {
	const raw = getComputedStyle(node).getPropertyValue(name).trim();
	const n = parseFloat(raw);
	if (!Number.isFinite(n)) return fallback;
	return raw.endsWith('ms') ? n : n * 1000;
}

export class Drag {
	#options: DragOptions;
	#pending: Pending | null = null;
	#ghost: HTMLElement | null = null;
	#base = { left: 0, top: 0, dx: 0, dy: 0 };
	#raf = 0;

	constructor(options: DragOptions) {
		this.#options = options;
	}

	/** The card's element on this board, wherever it is drawn now. */
	cardElement(card: string): HTMLElement | null {
		const cards = this.#options.root()?.querySelectorAll<HTMLElement>('[data-kb-card]') ?? [];
		for (const el of cards) if (el.dataset.kbCard === card) return el;
		return null;
	}

	/** The column's element: its section when open, its pill when folded. */
	columnElement(column: string): HTMLElement | null {
		const columns = this.#options.root()?.querySelectorAll<HTMLElement>('[data-kb-column]') ?? [];
		for (const el of columns) if (el.dataset.kbColumn === column) return el;
		return null;
	}

	/**
	 * A finger's drag needs a touchmove listener that may cancel and is already there when the
	 * touch starts: a browser decides at touchstart whether the gesture may be kept from
	 * scrolling. An attachment for each card.
	 */
	holdTouch = (el: HTMLElement) => {
		const block = (event: TouchEvent) => {
			if (event.cancelable && this.#pending?.active && this.#pending.el === el) {
				event.preventDefault();
			}
		};
		el.addEventListener('touchmove', block, { passive: false });
		return () => el.removeEventListener('touchmove', block);
	};

	down(event: PointerEvent, card: string) {
		const el = event.currentTarget as HTMLElement;
		const editor = this.#options.editor();
		if (this.#pending || this.#ghost || editor.carrying.peek()) return;
		if (event.defaultPrevented || !event.isPrimary) return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		const own = event.target instanceof Element ? event.target.closest(OWN_PRESS) : null;
		if (own && own !== el && el.contains(own)) return;

		const pending: Pending = {
			card,
			el,
			pointerId: event.pointerId,
			touch: event.pointerType === 'touch',
			x0: event.clientX,
			y0: event.clientY,
			x: event.clientX,
			y: event.clientY,
			timer: 0,
			active: false
		};
		this.#pending = pending;
		if (pending.touch) pending.timer = setTimeout(() => this.#lift(), LONG_PRESS);
		window.addEventListener('pointermove', this.#move);
		window.addEventListener('pointerup', this.#up);
		window.addEventListener('pointercancel', this.#cancelled);
		window.addEventListener('keydown', this.#key, true);
	}

	#release() {
		// Nothing was pressed, so nothing is listening. This is also every call on a server, where
		// the component is taken down after it was rendered and there is no window.
		if (!this.#pending) return;
		if (this.#pending.timer) clearTimeout(this.#pending.timer);
		this.#pending = null;
		window.removeEventListener('pointermove', this.#move);
		window.removeEventListener('pointerup', this.#up);
		window.removeEventListener('pointercancel', this.#cancelled);
		window.removeEventListener('keydown', this.#key, true);
		if (this.#raf) cancelAnimationFrame(this.#raf);
		this.#raf = 0;
	}

	#move = (event: PointerEvent) => {
		const p = this.#pending;
		if (!p || event.pointerId !== p.pointerId) return;
		p.x = event.clientX;
		p.y = event.clientY;
		if (!p.active) {
			const moved = Math.hypot(p.x - p.x0, p.y - p.y0);
			if (p.touch) {
				if (moved > TOUCH_SLOP) this.#release();
				return;
			}
			if (moved < SLOP) return;
			this.#lift();
			if (!this.#pending?.active) return;
		}
		event.preventDefault();
		this.#follow();
	};

	#up = (event: PointerEvent) => {
		const p = this.#pending;
		if (!p || event.pointerId !== p.pointerId) return;
		const active = p.active;
		this.#release();
		if (!active) return;
		// The click that ends a drag must not press anything.
		const swallow = (click: Event) => {
			click.preventDefault();
			click.stopPropagation();
		};
		window.addEventListener('click', swallow, { capture: true, once: true });
		setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
		void this.#finish(false);
	};

	#cancelled = (event: PointerEvent) => {
		const p = this.#pending;
		if (!p || event.pointerId !== p.pointerId) return;
		const active = p.active;
		this.#release();
		if (active) void this.#finish(true);
	};

	#key = (event: KeyboardEvent) => {
		if (event.key !== 'Escape' || !this.#pending?.active) return;
		event.preventDefault();
		event.stopPropagation();
		this.#release();
		void this.#finish(true);
	};

	#lift() {
		const p = this.#pending;
		const layer = this.#options.layer();
		if (!p || p.active || !layer || !p.el.isConnected) return;
		if (!this.#options.editor().pickUp(p.card, 'pointer')) return this.#release();
		p.active = true;
		if (p.timer) clearTimeout(p.timer);
		p.timer = 0;
		getSelection()?.removeAllRanges();

		const rect = p.el.getBoundingClientRect();
		const frame = layer.getBoundingClientRect();
		const ghost = p.el.cloneNode(true) as HTMLElement;
		for (const el of [ghost, ...ghost.querySelectorAll<HTMLElement>('*')]) {
			for (const name of ['id', 'aria-labelledby', 'aria-describedby', 'tabindex']) {
				el.removeAttribute(name);
			}
		}
		for (const name of ['role', 'data-kb-card', 'data-state', 'data-insert']) {
			ghost.removeAttribute(name);
		}
		ghost.setAttribute('aria-hidden', 'true');
		ghost.inert = true;
		ghost.classList.add('kb-ghost');
		this.#base = {
			left: rect.left - frame.left,
			top: rect.top - frame.top,
			dx: p.x0 - rect.left,
			dy: p.y0 - rect.top
		};
		Object.assign(ghost.style, {
			left: `${this.#base.left}px`,
			top: `${this.#base.top}px`,
			width: `${rect.width}px`,
			height: `${rect.height}px`,
			translate: '0px 0px'
		});
		layer.append(ghost);
		this.#ghost = ghost;
		// Next frame: lift it, so the change is a transition.
		requestAnimationFrame(() => {
			if (this.#ghost === ghost) ghost.dataset.lifted = '';
		});
		this.#follow();
		this.#raf = requestAnimationFrame(this.#autoscroll);
	}

	// Moves the copy under the pointer and tells the editor the place beneath it.
	#follow() {
		const p = this.#pending;
		const layer = this.#options.layer();
		if (!p?.active || !this.#ghost || !layer) return;
		const frame = layer.getBoundingClientRect();
		const x = p.x - frame.left - this.#base.dx - this.#base.left;
		const y = p.y - frame.top - this.#base.dy - this.#base.top;
		this.#ghost.style.translate = `${x}px ${y}px`;
		this.#options.editor().carryTo(this.#placeAt(p.x, p.y, p.card));
	}

	// The place under a point: the column there, and the first of its cards whose middle is below.
	#placeAt(x: number, y: number, carried: string): Place | null {
		const root = this.#options.root();
		const under = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-kb-column]');
		const column = under?.dataset.kbColumn;
		if (!under || column === undefined || !root?.contains(under)) return null;
		for (const el of under.querySelectorAll<HTMLElement>('[data-kb-card]')) {
			if (el.dataset.kbCard === carried) continue;
			const rect = el.getBoundingClientRect();
			if (y < rect.top + rect.height / 2) return { column, before: el.dataset.kbCard };
		}
		return { column };
	}

	#autoscroll = () => {
		const p = this.#pending;
		if (!p?.active) return;
		const speed = (pos: number, start: number, end: number) => {
			if (end - start < EDGE * 3) return 0;
			if (pos < start + EDGE) return -EDGE_SPEED * Math.min(1, (start + EDGE - pos) / EDGE);
			if (pos > end - EDGE) return EDGE_SPEED * Math.min(1, (pos - (end - EDGE)) / EDGE);
			return 0;
		};
		let moved = false;
		const viewport = this.#options.viewport();
		if (viewport) {
			const r = viewport.getBoundingClientRect();
			const s = speed(p.x, r.left, r.right);
			if (s && p.y >= r.top && p.y <= r.bottom) {
				const before = viewport.scrollLeft;
				viewport.scrollLeft += s;
				moved ||= viewport.scrollLeft !== before;
			}
		}
		const body = document.elementFromPoint(p.x, p.y)?.closest<HTMLElement>('.kb-column-body');
		if (body && this.#options.root()?.contains(body)) {
			const r = body.getBoundingClientRect();
			const s = speed(p.y, r.top, r.bottom);
			if (s) {
				const before = body.scrollTop;
				body.scrollTop += s;
				moved ||= body.scrollTop !== before;
			}
		}
		if (moved) this.#follow();
		this.#raf = requestAnimationFrame(this.#autoscroll);
	};

	// The end of a drag, either way: the editor decides, then the copy goes where the card is.
	async #finish(cancelled: boolean) {
		const editor = this.#options.editor();
		const carry = editor.carrying.peek();
		const ghost = this.#ghost;
		this.#ghost = null;
		if (!carry) return ghost?.remove();
		const outcome = cancelled ? (editor.cancel(), 'cancel' as const) : editor.drop();
		if (!ghost) return;

		this.#options.landing(carry.card);
		await tick();
		const onto = this.cardElement(carry.card);
		// Dropped into a folded column, there is no card to land on: the copy sinks into the pill.
		const into =
			!onto && outcome === 'drop' && carry.to ? this.columnElement(carry.to.column) : null;
		await this.#fly(ghost, onto, into);
		ghost.remove();
		this.#options.landing(null);
	}

	async #fly(ghost: HTMLElement, onto: HTMLElement | null, into: HTMLElement | null) {
		const layer = this.#options.layer();
		const target = onto ?? into;
		if (!layer || !target || reduced()) return;
		const frame = layer.getBoundingClientRect();
		const rect = target.getBoundingClientRect();
		const size = ghost.getBoundingClientRect();
		const style = getComputedStyle(ghost);
		const from: Keyframe = {
			translate: ghost.style.translate || '0px 0px',
			scale: style.scale === 'none' ? '1' : style.scale,
			rotate: style.rotate === 'none' ? '0deg' : style.rotate
		};
		// The animation owns scale and rotate from here.
		ghost.style.transition = 'none';
		const to: Keyframe = onto
			? {
					translate: `${rect.left - frame.left - this.#base.left}px ${rect.top - frame.top - this.#base.top}px`,
					scale: '1',
					rotate: '0deg'
				}
			: {
					translate: `${rect.left + rect.width / 2 - size.width / 2 - frame.left - this.#base.left}px ${rect.top + Math.min(rect.height / 2, 120) - size.height / 2 - frame.top - this.#base.top}px`,
					scale: '0.4',
					rotate: '0deg',
					opacity: '0'
				};
		const easing = style.getPropertyValue('--kb-ease-settle').trim() || 'ease-out';
		const duration = ms(ghost, '--kb-dur-base', 220);
		await ghost
			.animate([from, to], { duration, easing, fill: 'forwards' })
			.finished.catch(() => {});
		if (!onto) return;
		// Hand over to the card: it shows under the copy as the copy fades.
		this.#options.landing(null);
		await ghost
			.animate([{ opacity: 1 }, { opacity: 0 }], {
				duration: ms(ghost, '--kb-dur-quick', 140),
				easing: 'linear',
				fill: 'forwards'
			})
			.finished.catch(() => {});
	}

	destroy() {
		const active = this.#pending?.active;
		this.#release();
		if (active) this.#options.editor().cancel();
		this.#ghost?.remove();
		this.#ghost = null;
	}
}
