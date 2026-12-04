<script>
	import { Notice } from '#docs';
</script>

## Start

Install it, make an editor and show it: that is already a board. Cards move by mouse, by touch
and with the keys, columns fold, and every move can be undone. The controls around it (a field
that adds a card, undo buttons) are yours to build, or to copy from the example.

```sh
npm install @klementine/svelte-board @klementine/svelte-draw
```

[Getting started](docs/start/)

```svelte
<script lang="ts">
	import { Editor, Kanban } from '@klementine/svelte-board';
	import '@klementine/svelte-board/board.css';

	const editor = new Editor();
	const todo = editor.addColumn({ name: 'To do' });
	editor.addColumn({ name: 'Done' });
	editor.addCard({ column: todo.id, title: 'The first card' });
</script>

<Kanban {editor} label="Plan" />
```

## How it is built

Every column and every card is a plain record in one store, and every change is a diff. Undo,
saving and syncing are listeners on that stream. The editor has a method for everything a
person does on a board, and the pointer and the keys call the same four to move a card. It is
structured like the TanStack libraries: the engine, editor included, is plain TypeScript and
knows no framework, so it runs in a test or on a server just the same, and Svelte is a thin
layer on top.

[How it is built](docs/concepts/)

## Where it stands

<Notice />

- Written with Claude: the code, the tests and these pages. The pages are not finished, and
  not all of them are reviewed yet.
- It provides the engine and the board. You build the controls in your own design, or adapt
  the demo's.
- A board is columns and cards. No groups inside a column, no dragging a column to reorder it,
  no layout of its own for a phone.
- Every change is announced record by record, ready to save or send. The library itself sends
  nothing anywhere: a sync is yours to write.
- MIT licensed.

[What is built](docs/features/)
