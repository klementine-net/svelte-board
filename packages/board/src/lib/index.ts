/*
 * svelte-board: the board for Svelte, and the engine with it. Everything a Svelte app needs
 * comes from here. The engine alone, for where there is no Svelte (Node, a server, a script),
 * is `@klementine/svelte-board/core`.
 */

import './svelte/reactive.ts';

// The whole engine, the editor included.
export * from './core.ts';

export { default as Kanban } from './svelte/kanban.svelte';
export { default as CardView } from './svelte/card-view.svelte';
export { default as TaskView } from './svelte/task-view.svelte';
export { defaultLabels, type KanbanLabels } from './svelte/labels.ts';

// The library's own kinds of cards with their views. They are exported by name: the engine's
// plugins of the same names, which bring no views, would otherwise show through the star above.
export {
	defaultPlugins,
	taskPlugin,
	type BoardSveltePlugin,
	type CardView as CardViewComponent,
	type CardViewProps
} from './svelte/plugin.ts';
