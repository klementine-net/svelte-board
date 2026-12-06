/*
 * A column folding into its pill, or opening out of it: what needs a screen. The board is drawn
 * with the new state at once (the pill or the column is there, has the keys, takes a press);
 * this only shows the change. The column's place narrows or widens to its new size and the
 * columns beside it come along; what it showed fades out as a copy while what it shows now
 * fades in, a little after. Whatever folded it (a click, the keys, a script, someone else on
 * the board) looks the same. A fold or an open in the middle of one starts from where the place
 * stands then. With less motion asked for, it changes at once.
 */

import { ms, reduced, settle } from './motion.ts';

export type FoldOptions = {
	root: () => HTMLElement | null;
};

/** A column's place just before the board is drawn anew: its size, its corners, a copy. */
type Before = {
	slot: HTMLElement;
	width: number;
	height: number;
	radius: string;
	copy: HTMLElement;
};

/** What the outgoing copy takes of the motion, and when the new content starts and how long it takes. */
const OUT = 0.5;
const IN_AT = 0.3;

export class Fold {
	#options: FoldOptions;
	/** The folded state each column was last drawn with. */
	#drawn = new Map<string, boolean>();
	/** The size motion running on each place. */
	#running = new Map<HTMLElement, Animation>();

	constructor(options: FoldOptions) {
		this.#options = options;
	}

	/**
	 * Called with every column's folded state, before the board is drawn with it. Returns what a
	 * changed column looked like, for `after`; nothing where nothing folded or opened.
	 */
	before(columns: readonly { id: string; folded?: boolean }[]): Before[] {
		const changed: string[] = [];
		const drawn = new Map<string, boolean>();
		for (const column of columns) {
			const folded = !!column.folded;
			const was = this.#drawn.get(column.id);
			if (was !== undefined && was !== folded) changed.push(column.id);
			drawn.set(column.id, folded);
		}
		this.#drawn = drawn;
		if (!changed.length || reduced()) return [];
		const out: Before[] = [];
		for (const id of changed) {
			const slot = this.#slot(id);
			const content = slot?.querySelector<HTMLElement>(':scope > [data-kb-column]');
			if (!slot || !content) continue;
			// Read where it stands now, before a motion running on it is stopped: mid-motion that is
			// the place (the size it has come to), otherwise what is in it (the place is as high as
			// the board lets a column be).
			const own = content.getBoundingClientRect();
			const box = this.#running.has(slot) ? slot.getBoundingClientRect() : own;
			const style = getComputedStyle(content);
			this.#running.get(slot)?.cancel();
			this.#running.delete(slot);
			out.push({
				slot,
				width: box.width,
				height: box.height,
				radius: style.borderRadius,
				copy: copyOf(content, own, style.opacity)
			});
		}
		return out;
	}

	/** Once the board is drawn anew: each place moves from what it was to what it is now. */
	after(changes: Before[]) {
		for (const { slot, width, height, radius, copy } of changes) {
			const content = slot.querySelector<HTMLElement>(':scope > [data-kb-column]');
			if (!slot.isConnected || !content) continue;
			const duration = ms(slot, '--kb-dur-base', 220);
			if (duration <= 0) continue;
			const easing = settle(slot);
			const to = content.getBoundingClientRect();
			slot.dataset.kbFolding = '';
			const motion = slot.animate(
				[
					{ width: `${width}px`, height: `${height}px`, borderRadius: radius },
					{
						width: `${to.width}px`,
						height: `${to.height}px`,
						borderRadius: getComputedStyle(content).borderRadius
					}
				],
				{ duration, easing }
			);
			this.#running.set(slot, motion);
			motion.finished
				.then(() => {
					if (this.#running.get(slot) !== motion) return;
					this.#running.delete(slot);
					delete slot.dataset.kbFolding;
				})
				.catch(() => {});

			slot.prepend(copy);
			copy
				.animate([{ opacity: copy.style.opacity || '1' }, { opacity: 0 }], {
					duration: duration * OUT,
					easing,
					fill: 'forwards'
				})
				.finished.catch(() => {})
				.finally(() => copy.remove());
			content.animate([{ opacity: 0 }, { opacity: 1 }], {
				delay: duration * IN_AT,
				duration: duration * (1 - IN_AT),
				easing,
				fill: 'backwards'
			});
		}
	}

	destroy() {
		for (const motion of this.#running.values()) motion.cancel();
		this.#running.clear();
	}

	#slot(column: string): HTMLElement | null {
		const slots = this.#options.root()?.querySelectorAll<HTMLElement>('[data-kb-slot]') ?? [];
		for (const el of slots) if (el.dataset.kbSlot === column) return el;
		return null;
	}
}

// A still copy of a column or a pill as it stood, to fade out over its place: nothing in it can
// be reached, found as a column or a card, or read out.
function copyOf(content: HTMLElement, box: DOMRect, opacity: string): HTMLElement {
	const copy = content.cloneNode(true) as HTMLElement;
	for (const el of [copy, ...copy.querySelectorAll<HTMLElement>('*')]) {
		el.removeAttribute('id');
		for (const name of Object.keys(el.dataset)) {
			if (name.startsWith('kb')) delete el.dataset[name];
		}
	}
	copy.classList.add('kb-fold-copy');
	copy.inert = true;
	copy.setAttribute('aria-hidden', 'true');
	Object.assign(copy.style, {
		width: `${box.width}px`,
		height: `${box.height}px`,
		opacity
	});
	return copy;
}
