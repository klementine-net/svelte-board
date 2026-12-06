<script lang="ts">
	import { onDestroy, tick, untrack, type Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	// The board follows the engine's signals through this. It is imported here too, not only by
	// the package's entry: a bundler drops the entry's import when an app is built, and the
	// board would then be drawn once and never again.
	import './reactive.ts';
	import type { BoardEvent, ColumnRecord, Editor, KindCard, Peer, Place } from '../core.ts';
	import CardView from './card-view.svelte';
	import { Drag } from './kanban/drag.ts';
	import { Fold } from './kanban/fold.ts';
	import { defaultLabels, type KanbanLabels } from './labels.ts';
	import { defaultPlugins, type BoardSveltePlugin, type CardView as KindView } from './plugin.ts';

	/**
	 * Kanban: the board on screen. It draws what the editor holds (columns side by side, a folded
	 * one as a pill with its count, cards in their order) and tells the editor what happened: a
	 * key on a card, a card picked up, the place under the pointer. What any of it means is the
	 * editor's.
	 *
	 * A card is dragged with a mouse after a short move and with a finger after a still press; a
	 * copy follows the pointer, a line shows where it would land, and the board and a column
	 * scroll near their edges. With the keys: one card is the tab stop, the arrows move between
	 * cards, Space or Enter picks one up, the arrows choose its place, Space or Enter puts it
	 * down, Escape puts it back; every step is said in a polite live region, in `labels`' words.
	 *
	 * The others on the board (`editor.peers`) show where they are in their colour: their card
	 * ringed, their name on a flag in its corner that shows when they move and fades after a
	 * moment (it stays while they type there). Someone on a card in a folded column, or on no
	 * card there is, is not drawn.
	 *
	 * A column that folds narrows into its pill, and the columns beside it come along; a pill
	 * that opens widens back into the column. Whatever folded it, a click or a script or someone
	 * else, it looks the same, and with less motion asked for it changes at once.
	 *
	 * Give it a height (it fills its parent): an open column grows to it, then scrolls its cards.
	 * `label` names the board. `footer` draws under a column's cards: the place for an app's
	 * own control to add one. `empty` draws while the board has no column at all.
	 *
	 * @example
	 * <Kanban {editor} label="Plan" />
	 */
	let {
		editor,
		label,
		labels = defaultLabels,
		scheme = 'light',
		footer,
		empty,
		class: className
	}: {
		editor: Editor;
		/** The board's name, for assistive technology. */
		label: string;
		/** The board's own words; English without it. */
		labels?: KanbanLabels;
		/** Light, dark, or as the system is set. */
		scheme?: 'light' | 'dark' | 'auto';
		/** Drawn under an open column's cards. */
		footer?: Snippet<[ColumnRecord]>;
		/** Drawn in place of the columns while the board has none: the app's words and its way to add one. */
		empty?: Snippet;
		class?: ClassValue;
	} = $props();

	const uid = $props.id();
	let root = $state<HTMLElement | null>(null);
	let layer = $state<HTMLElement | null>(null);
	let viewport = $state<HTMLElement | null>(null);
	/** The card a dragged copy is flying to: hidden until the copy lands. */
	let landing = $state<string | null>(null);
	let announcement = $state('');

	const drag = new Drag({
		editor: () => editor,
		root: () => root,
		layer: () => layer,
		viewport: () => viewport,
		landing: (card) => (landing = card)
	});
	const motion = new Fold({ root: () => root });
	onDestroy(() => {
		drag.destroy();
		motion.destroy();
	});

	/**
	 * What the editor's plugins bring for the screen: a view for each kind. The library's own
	 * views lie under them (an editor made without plugins has the engine's, which bring none).
	 */
	const views = $derived.by(() => {
		const all: Record<string, KindView> = {};
		for (const plugin of [...defaultPlugins, ...(editor.plugins as BoardSveltePlugin[])]) {
			Object.assign(all, plugin.views);
		}
		return all;
	});
	const columns = $derived(editor.board.columns());
	// A column folded or opened: measured before the board is drawn anew, moved once it is.
	$effect.pre(() => {
		const changes = motion.before(columns);
		if (changes.length) tick().then(() => motion.after(changes));
	});
	const carry = $derived(editor.carrying.get());
	const focus = $derived(editor.focus.get());
	/** The others, by the card they are on, in the order the app gave them. */
	const peersOn = $derived.by(() => {
		// No prototype: a card id the app got wrong (`constructor`) is just a card not drawn.
		const on: Record<string, Peer[]> = Object.create(null);
		for (const peer of editor.peers.get()) (on[peer.card] ??= []).push(peer);
		return on;
	});
	/** The one card Tab reaches: the one that has the keys, else the first there is. */
	const stop = $derived.by(() => {
		if (focus) return focus;
		for (const column of columns) {
			if (!column.folded && editor.board.cards(column.id).length) {
				return editor.board.cards(column.id)[0].id;
			}
		}
		return null;
	});

	/** A card's look, mutually exclusive: at rest, its copy is out, carried with the keys, its copy is landing. */
	function stateOf(card: string) {
		if (landing === card) return 'landing';
		if (carry?.card !== card) return 'idle';
		return carry.via === 'pointer' ? 'dragging' : 'lifted';
	}

	/**
	 * Where the line that shows the landing place is drawn on a card: before it, or after the
	 * last card for the end of a column. (An empty column has its ring and no line.)
	 */
	function insertAt(over: boolean, card: string, last: boolean) {
		if (!over || !carry?.to) return undefined;
		if (carry.to.before === card) return 'before';
		return last && carry.to.before === undefined && carry.card !== card ? 'after' : undefined;
	}

	// ── what is said ──
	function say(event: BoardEvent): string {
		const card = editor.board.card(event.card)?.title ?? '';
		const name = (place: Place) => editor.board.column(place.column)?.name ?? '';
		// Where a place is in its column, counted with the card in it.
		const where = (place: Place): [number, number] => {
			const others = editor.board.cards(place.column).filter((c) => c.id !== event.card);
			const at = others.findIndex((c) => c.id === place.before);
			return [(at === -1 ? others.length : at) + 1, others.length + 1];
		};
		switch (event.type) {
			case 'pickup':
				return labels.pickedUp(card, name(event.from));
			case 'over':
				return event.to ? labels.over(card, name(event.to), ...where(event.to)) : labels.back(card);
			case 'drop':
				return labels.dropped(card, name(event.to), ...where(event.to));
			case 'refused':
				return labels.refused(card, name(event.to));
			case 'cancel':
				return labels.cancelled(card);
		}
	}
	$effect(() => {
		const event = editor.said.get();
		if (!event) return;
		const text = untrack(() => say(event));
		// Emptied first, so the same words are said again.
		announcement = '';
		queueMicrotask(() => (announcement = text));
	});

	// ── keys ──
	async function onkeydown(event: KeyboardEvent) {
		if (event.target !== event.currentTarget || event.altKey) return;
		const handled = editor.key({
			key: event.key,
			shift: event.shiftKey,
			mod: event.ctrlKey || event.metaKey
		});
		if (!handled) return;
		event.preventDefault();
		event.stopPropagation();
		// The card may be drawn somewhere else now: the keys follow it.
		await tick();
		// Carried with the keys: the place it would land is brought into view.
		if (editor.carrying.peek()) {
			root
				?.querySelector('[data-insert], [data-drop]')
				?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
			return;
		}
		const next = editor.focus.peek();
		if (next) return drag.cardElement(next)?.focus();
		// Put down in a folded column: its pill takes the keys.
		const said = editor.said.peek();
		if (said?.type === 'drop') drag.columnElement(said.to.column)?.focus();
	}
	function onfocusout(event: FocusEvent, card: string) {
		const el = event.currentTarget as HTMLElement;
		if (el.contains(event.relatedTarget as Node | null)) return;
		const carried = editor.carrying.peek();
		if (carried?.via === 'keyboard' && carried.card === card) editor.cancel();
	}

	// ── folding ──
	async function fold(column: string) {
		editor.fold(column);
		await tick();
		drag.columnElement(column)?.focus();
	}
	async function open(column: string) {
		editor.open(column);
		await tick();
		drag.columnElement(column)?.querySelector<HTMLElement>('.kb-fold')?.focus();
	}
</script>

<div
	bind:this={root}
	class={['kb-root', className]}
	data-scheme={scheme}
	data-carrying={carry?.via}
	role="region"
	aria-label={label}
>
	<div bind:this={viewport} class="kb-viewport">
		{#if !columns.length}
			<div class="kb-none">{@render empty?.()}</div>
		{/if}
		<div class="kb-track">
			{#each columns as column (column.id)}
				{@const cards = editor.drawn(column.id)}
				{@const over = carry?.to?.column === column.id}
				<!-- The column's place in the row: the column, or its pill. -->
				<div class="kb-slot" data-kb-slot={column.id}>
					{#if column.folded}
						<button
							type="button"
							class="kb-pill"
							data-kb-column={column.id}
							data-drop={over || undefined}
							style:--kb-cards={cards.length}
							aria-expanded="false"
							aria-label={labels.open(column.name, cards.length)}
							onclick={() => open(column.id)}
						>
							<span class="kb-count">{cards.length}</span>
							<span class="kb-pill-name">{column.name}</span>
						</button>
					{:else}
						<section
							class="kb-column"
							data-kb-column={column.id}
							data-drop={over || undefined}
							aria-labelledby="{uid}-{column.id}"
						>
							<header class="kb-column-head">
								<h2 class="kb-column-name" id="{uid}-{column.id}">{column.name}</h2>
								<span class="kb-count">{cards.length}</span>
								<button
									type="button"
									class="kb-fold"
									aria-expanded="true"
									aria-label={labels.fold(column.name)}
									onclick={() => fold(column.id)}
								>
									<svg viewBox="0 0 16 16" aria-hidden="true">
										<path d="M10 3.5L5.5 8l4.5 4.5" />
									</svg>
								</button>
							</header>
							<div class="kb-column-body">
								{#each cards as drawn, at (drawn.card.id)}
									{@const card = drawn.card}
									{@const View = drawn.kind === undefined ? undefined : views[drawn.kind]}
									{@const peers = peersOn[card.id]}
									<!--
									A focusable group: the keys are the keyboard's way to move a card, so it
									needs a tab stop of its own although "group" is not an interactive role.
								-->
									<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
									<div
										class="kb-card"
										data-kb-card={card.id}
										data-kind={drawn.kind}
										data-tone={drawn.tone}
										data-state={stateOf(card.id)}
										data-insert={insertAt(over, card.id, at === cards.length - 1)}
										role="group"
										aria-label={card.title}
										aria-describedby="{uid}-keys"
										tabindex={stop === card.id ? 0 : -1}
										{@attach drag.holdTouch}
										onpointerdown={(event) => drag.down(event, card.id)}
										{onkeydown}
										onfocusin={() => editor.focus.set(card.id)}
										onfocusout={(event) => onfocusout(event, card.id)}
									>
										{#if View}
											<View
												card={{ ...card, kind: drawn.kind, props: drawn.props } as KindCard}
												{editor}
											/>
										{:else}
											<CardView {card} />
										{/if}
										{#if peers}
											<!-- Ringed in the first one's colour; each has a flag. -->
											<div class="kb-peers" style:--kb-peer={peers[0].color} aria-hidden="true">
												{#each peers as peer (peer.id)}
													{#key peer.label}
														<span
															class="kb-peer-name"
															style:--kb-peer={peer.color}
															style:--kb-peer-wash={peer.wash}
															data-writing={peer.writing || undefined}
														>
															{peer.label}
														</span>
													{/key}
												{/each}
											</div>
										{/if}
									</div>
								{:else}
									<p class="kb-empty">{labels.empty}</p>
								{/each}
							</div>
							{@render footer?.(column)}
						</section>
					{/if}
				</div>
			{/each}
		</div>
	</div>
	<!-- The dragged copy's layer: inside the board, so it takes the board's colours. -->
	<div bind:this={layer} class="kb-layer" aria-hidden="true"></div>
	<span class="kb-hidden" id="{uid}-keys">{labels.keys}</span>
	<span class="kb-hidden" aria-live="polite" aria-atomic="true">{announcement}</span>
</div>
