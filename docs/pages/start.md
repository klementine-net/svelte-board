<script>
	import { Notice } from '#docs';
</script>

<Notice />

## Install

```sh
npm install @klementine/svelte-board @klementine/svelte-draw
```

svelte-board needs Svelte 5.57 or newer. It needs no CSS framework and no component kit: the
styles are plain CSS. The second package is where the columns and cards live: a board keeps
its records in the store of svelte-draw. Only that library's engine is used, so an app's
bundle gets the store, not the canvas.

The engine alone, for a server or a script without Svelte, is
`@klementine/svelte-board/core`: plain TypeScript that runs in Node as well as in a browser.

## A board on a page

The component shows an editor's board and tells the editor what the pointer and the keys did.
It fills its parent, so give the parent a size: an open column grows to that height and then
scrolls its cards.

```svelte
<script lang="ts">
	import { Editor, Kanban } from '@klementine/svelte-board';
	import '@klementine/svelte-board/board.css';

	const editor = new Editor();
	const todo = editor.addColumn({ name: 'To do' });
	editor.addColumn({ name: 'Doing' });
	editor.addColumn({ name: 'Done' });
	editor.addCard({ column: todo.id, title: 'Write the first card' });
	// What a board starts with is no undo step.
	editor.history.clear();
</script>

<div style="height: 100dvh">
	<Kanban {editor} label="Plan" />
</div>
```

That is a board already. Drag a card with a mouse; on a touch screen, hold it still for a
moment and then drag. With the keys: Tab reaches a card, the arrows go from card to card, Space
or Enter picks one up, the arrows choose where it goes, Space or Enter puts it down, and Escape
puts it back. Ctrl Z takes a step back. The caret in a column's head folds it into a pill; the
pill opens it again.

`label` names the board for a screen reader, and is required.

## A card with a tick

A card can have a kind. One is built in, `task`: a card with a round tick, quieter once it is
done.

```ts
editor.addCard({ column: todo.id, title: 'Read the docs', kind: 'task' });
editor.addCard({ column: todo.id, title: 'Install it', kind: 'task', props: { done: true } });
```

[Rules and kinds of cards](../rules/) shows how to write a kind of your own.

## Controls of your own

The library has no controls. What an app puts around a board is built on the editor, which has
a method for each thing and signals to read:

```svelte
<button disabled={!editor.history.canUndo.get()} onclick={() => editor.undo()}>Undo</button>
<button disabled={!editor.history.canRedo.get()} onclick={() => editor.redo()}>Redo</button>
```

A control that belongs to a column goes into the `footer` snippet, which is drawn under the
column's cards, and `empty` is drawn while the board has no column at all:

```svelte
<Kanban {editor} label="Plan">
	{#snippet footer(column)}
		<button onclick={() => editor.addCard({ column: column.id, title: 'A new card' })}>
			Add a card
		</button>
	{/snippet}
	{#snippet empty()}
		<p>No columns yet.</p>
	{/snippet}
</Kanban>
```

The [demo](../../demo/) has a small set to copy: undo and redo, a field that adds a card under
each column, and a rule that one column holds three cards. Its
[source](https://github.com/klementine-net/svelte-board/tree/main/examples/kanban/src) is one
component and one stylesheet.

## Next

- [Driving the editor](../scripting/): everything a person does, done from code.
- [Saving and syncing](../saving/): keeping a board.
- [Look, words and controls](../styling/): colours, another language.
