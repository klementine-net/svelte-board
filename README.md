# svelte-board

A kanban board for Svelte: columns side by side, cards in them, a column folded into a pill.
A card is moved with a mouse, a finger or the keys, to any place in any column, and every move
can be undone. Kinds of cards are plugins.

![The svelte-board demo: a folded Later pill and three columns, To do, Doing and Done. A card is being dragged from To do into Done; a line shows where it would land, and its column is ringed](docs/static/board.png)

> [!WARNING]
> **Early development.** The board works, and it is young. Its API will change between
> releases without notice, and parts of it are little tested. Pin the version you install, and
> check [what is built](FEATURES.md) before you rely on a part of it.

**Documentation:** <https://docs.klementine.net/svelte-board/>, with a board to move cards on
and examples that run. **Demo:** <https://docs.klementine.net/svelte-board/demo/>. The demo
keeps your board in your own browser; the boards on the documentation's pages keep nothing.
Nothing you put on a board is sent anywhere.

## Install

```sh
npm install @klementine/svelte-board @klementine/svelte-draw
```

```svelte
<script lang="ts">
	import { Editor, Kanban } from '@klementine/svelte-board';
	import '@klementine/svelte-board/board.css';

	const editor = new Editor();
	const todo = editor.addColumn({ name: 'To do' });
	editor.addColumn({ name: 'Done' });
	editor.addCard({ column: todo.id, title: 'Write the first card' });
</script>

<div style="height: 100dvh">
	<Kanban {editor} label="Plan" />
</div>
```

It needs Svelte 5.57 or newer and `@klementine/svelte-draw`, whose record store, undo history
and signals a board is built on (its `/core` entry only: no canvas comes with it). The styles
are plain CSS on a few custom properties (`--kb-column`, `--kb-card`, `--kb-ink`, …), and the
engine alone (`@klementine/svelte-board/core`) is plain TypeScript that Node runs as it is.

The library provides the board and the logic; the controls around it (a field that adds a card,
undo buttons, a menu on a card) you build in your own design, on the editor.
[The example](examples/kanban) has a small set.

## How it is built

Two layers, structured like svelte-draw and svelte-sheet. The core never imports Svelte.

| Layer                          | Import                          | What                                                             |
| ------------------------------ | ------------------------------- | ---------------------------------------------------------------- |
| Core (`packages/board/…/core`) | `@klementine/svelte-board/core` | the records, the `Board` that changes them, the `Editor`         |
| Built-ins (`cards`)            | `@klementine/svelte-board/core` | the library's own kinds of cards (`task`), each a plugin         |
| Svelte (`src/lib/svelte`)      | `@klementine/svelte-board`      | `Kanban`, the views of the built-in kinds, the board's own words |

The main import is the Svelte layer with the whole core in it: an app takes everything from
`@klementine/svelte-board`, and a built-in plugin from there comes with its view.

The core in five ideas:

1. **Everything is a record in one store** (`model.ts`). A column is plain data (`name`,
   `index`, `folded`), and so is a card (`column`, `index`, `title`, `kind`, `props`). Order is
   an index that sorts as text, so a move writes one record and two people can reorder at once.
   Every write lands in a diff that is announced with its source, `user` or `remote`: saving
   and syncing are listeners on `editor.store`.
2. **Undo is a listener on that stream.** One thing a person does is one step: the editor
   marks the history before and after.
3. **Moving a card is one interaction, whatever moves it**: `pickUp`, then `carryTo` (the
   place under a pointer) or `step` (an arrow key) as often as wanted, then `drop` or `cancel`.
   Nothing is written before the drop. The pointer and the keys are two ways to say the same
   thing, so a test moves cards with no browser.
4. **The app's rules are asked at the drop.** `new Editor({ allow })` refuses a move (a limit
   on a column); a kind of card can refuse too (`CardUtil.canMove`). A refused card stays where
   it was, and the editor says so.
5. **A kind of card is a `CardUtil`** (`card-util.ts`): its settings, checked; where it may go;
   how it stands (`tone`). No rendering: the Svelte layer pairs each kind with a view. The
   editor asks the util and never names a kind.

What is carried, and what was last said about it, are signals on the editor (`carrying`,
`said`, `focus`): `.get()` in a template is reactive. `Kanban` puts `said` into words for a
screen reader, from `labels`; pass your own for another language.

Where other people are is your app's to know (its presence, over its own connection). Tell the
editor, and the board rings each one's card in their colour, with their name on a flag:

```ts
editor.peers.set([{ id: 'ada', card: 'card:write', color: '#2e9455', label: 'Ada' }]);
```

The flag fades a moment after they move; `writing: true` keeps it while they type. `wash` sets
the flag's ground when a mix of `color` is not what you want.

## A kind of card

```ts
class DueCardUtil extends CardUtil<{ due: string }> {
	static override kind = 'due';
	override defaultProps() {
		return { due: '' };
	}
	override tone(card) {
		return card.props.due && card.props.due < today() ? 'late' : undefined;
	}
}

export const duePlugin: BoardSveltePlugin = {
	name: 'due',
	cards: [DueCardUtil],
	views: { due: DueView }
};
```

```ts
const editor = new Editor({ plugins: [...defaultPlugins, duePlugin] });
```

A view gets `{ card, editor }` and draws inside the card. A button, a link or a field in it
takes a press itself; a press anywhere else picks the card up. The tone is on the card as
`data-tone`, for the stylesheet.

## Errors

What the engine refuses is a `BoardError` with a `code`: `unknown_column`, `unknown_card`,
`duplicate_id`, `bad_text`, `bad_props`, `bad_file`. Branch on the code; the message is for a
log.

## What is not built

- Limits as a setting: a limit is the app's `allow`. A column has no groups inside it, on
  purpose: a board is columns and cards.
- Dragging a column to reorder it on screen (`editor.moveColumn` does it from code).
- Motion when the other cards make room for a card.
- Several cards carried at once, and a sync: the store announces every change for one to
  listen to, and `editor.peers` draws where the others are, but no server or connection is
  here.

## Built with AI

svelte-board's code, tests and documentation are written by AI coding agents (Claude Code),
directed by the project's maintainers. How each part was checked is listed at the end of
[FEATURES.md](FEATURES.md).

## This repository

| Folder            | What                                                                                                  |
| ----------------- | ----------------------------------------------------------------------------------------------------- |
| `packages/board`  | the library, `@klementine/svelte-board`: the engine and its Svelte layer. Start there                 |
| `examples/kanban` | the demo: a small planner kept in the browser, with a field that adds a card and undo buttons to copy |
| `docs`            | the documentation: its pages, live boards and examples that run, shown at docs.klementine.net         |

How it is built, a kind of card of your own and what is not built, as npm shows them:
[`packages/board/README.md`](packages/board/README.md).

## Develop

Node 24 and pnpm 11. Everything in this repository installs from npm.

```sh
pnpm install
pnpm dev      # the demo, on http://localhost:5197
pnpm check && pnpm test && pnpm lint
pnpm test:ssr      # the board rendered under Node, as a server does
pnpm test:browser  # the Svelte layer, in the Chrome installed on the machine
```

The demo uses the library as it ships: built, in `packages/board/dist`. `pnpm dev`, `check`,
`test:browser` and `lint` build it first, and `pnpm dev` rebuilds it on every change.

The documentation is the folder `docs/`: its pages, the examples that run in them and a
manifest, by the standard of [docs.klementine.net](https://docs.klementine.net). That site
builds and shows them, with the demo, from the package as it is on npm.

## Credits

The board's look and the way it behaves under a pointer and the keys come from Klementine's
own board, which is drawn after Fizzy by 37signals. The store, the history and the signals are
[svelte-draw](https://github.com/klementine-net/svelte-draw)'s.

## Licence

[MIT](LICENSE). Use it, change it, ship it; keep the copyright notice.
