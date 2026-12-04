/*
 * A plugin, as the Svelte layer sees it: the engine's part (the kinds' utils) plus what goes on
 * screen for it: one view per kind, drawn in the card.
 *
 * A view draws inside its card. It gets the card as its kind sees it and the editor, and
 * changes the card through the editor (`editor.setProps(card.id, …)`). A `<button>`, a link or
 * a field in a view takes a press itself (so does anything with `data-kb-press`); a press
 * anywhere else on the card picks it up.
 */

import type { Component } from 'svelte';
import {
	taskPlugin as taskCore,
	type BoardPlugin,
	type Editor,
	type KindCard,
	type KindProps
} from '../core.ts';
import TaskView from './task-view.svelte';

/** What a kind's view gets. */
export interface CardViewProps<Props = KindProps> {
	/** The card as its kind sees it: the record, with the kind's settings checked. */
	card: KindCard<Props>;
	editor: Editor;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type CardView = Component<CardViewProps<any>>;

export interface BoardSveltePlugin extends BoardPlugin {
	/** Kind → the component that draws a card of it. */
	views?: Record<string, CardView>;
}

export const taskPlugin: BoardSveltePlugin = { ...taskCore, views: { task: TaskView } };

/** The library's own kinds with their views. */
export const defaultPlugins: BoardSveltePlugin[] = [taskPlugin];
