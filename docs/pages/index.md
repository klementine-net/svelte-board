<script>
	import { Notice } from '#docs';
</script>

svelte-board is a kanban board for Svelte: the engine of one, and a component to put it on a
page. Columns stand side by side with their cards; a column folds into a pill that keeps its
count. A card is moved with a mouse, with a finger or with the keys, to any place in any
column, and every move can be undone. Columns and cards are records in a store, so a board is
saved and synced record by record, and a person and a script can work in the same one.

The engine is plain TypeScript. It runs without Svelte and without a browser, so a server, a
test or an AI agent's tool reads and changes the same board the screen shows, with the same
methods the component uses.

<Notice />

## What it is made of

Two layers, structured like the [TanStack](https://tanstack.com) libraries: a core in plain
TypeScript that knows no framework, and a Svelte layer on top. A Svelte app imports one thing,
and the core also comes on its own:

| Import                          | What it is                                                                                               |
| ------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `@klementine/svelte-board`      | everything for a Svelte app: the board on screen, and the whole engine                                   |
| `@klementine/svelte-board/core` | the engine alone: the board, the kinds of cards and the editor, in plain TypeScript with no UI framework |

[How it is built](./concepts/) explains the engine in five ideas.

## Where it stands

- **Tested in Node and in Chrome, nowhere else.** The engine has its own tests, which need no
  browser, and the board is worked in Chrome with a pointer, a touch and keys, all sent by a
  test. Nobody has tried it in another browser, on a real phone or with a screen reader.
  [What is built](./features/) says which is which, line by line.
- **Built with AI.** The code, the tests and these pages are written by AI coding agents
  (Claude Code), directed by the project's maintainers. The pages are not finished: not all of
  them have been reviewed by a person yet.
- **The UI around it is yours.** The library provides the engine and the board, in plain CSS.
  A field that adds a card, undo buttons and a card's menu you build in your own design, on
  the editor, or by adapting the ones in the example. [Getting started](./start/) shows both.
- **A small board.** Columns and cards, one kind of card built in (a task with a tick). No
  groups inside a column, no limits as a setting, no layout of its own for a phone.
- **No sync in the box.** Every change is announced as a diff of records with where it came
  from, and the library sends nothing anywhere. A sync is a listener you write;
  [Saving and syncing](./saving/) shows the seam.

## Credits

The columns and cards are kept in the record store of
[svelte-draw](https://www.npmjs.com/package/@klementine/svelte-draw), an infinite canvas for
Svelte, and the undo history, the editor's signals and the indexes that order the cards are
that library's too. The indexes come from
[fractional-indexing](https://www.npmjs.com/package/fractional-indexing). The board's look, and
the way it behaves under a pointer and the keys, are drawn after
Fizzy by 37signals. svelte-board is an independent project and is not
affiliated with 37signals.

## Licence

[MIT](https://github.com/klementine-net/svelte-board/blob/main/LICENSE). Use it, change it, ship
it; keep the copyright notice.
