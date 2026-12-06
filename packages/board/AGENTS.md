# Agents: svelte-board

Read README.md first (the two layers, the five ideas, what is not built).

- **The core never imports Svelte** (`src/lib/core.ts`, `core/`, `cards/`): it must run under
  `node --test` and on a server. The editor is core too (`core/editor.ts`): the card that has
  the keys, the card being carried, what a key means.
- **The Svelte layer is thin** (`src/lib/svelte`): `Kanban` draws what the editor holds and
  tells it what happened (`editor.key`, `editor.pickUp`, `editor.carryTo`, `editor.drop`). What
  an event means is decided in the editor, never in the component, so it is tested in Node and
  a script can do it. The component and `svelte/kanban/drag.ts` keep only what needs a screen:
  when a press becomes a drag, the copy under the pointer, the place beneath it, scrolling near
  an edge, where the focus goes.
- **State is signals, not runes.** What changes on the editor is an `Atom` (`focus`,
  `carrying`, `said`, `peers`), written whole, never mutated. `svelte/reactive.ts` hooks the reads into
  Svelte. Inside the editor, a method that acts uses `.peek()`. What is read from the board
  follows one signal, the board's version.
- **Erasable TypeScript only** in the core (no enums, no parameter properties): the tests run
  the `.ts` files directly with Node. Import with the `.ts` extension.
- **Every change to a board goes through `Board`** (`core/model.ts`), which writes to the
  store. A change a person makes on the screen goes through `Editor`, which marks the history
  before and after: one action, one undo step.
- **A card is moved by pointer and by keys through the same four methods** (`pickUp`,
  `carryTo` or `step`, `drop`, `cancel`). Do not add a second path for one of them, and write
  nothing before the drop.
- **Contracts, never renamed once released:** the error codes (`core/errors.ts`), the record
  shapes and their ids (`column:…`, `card:…`), `BOARD_VERSION`, the board file's shape, the
  `BoardEvent` types, the `Peer` shape.
- **A new kind of card is a plugin**, also inside this package: a `CardUtil` in `cards/`, a
  view in `svelte/`, both named by a plugin in `svelte/plugin.ts` and exported from both
  entries. Do not special-case a kind in the editor, the board or the component.
- The board's classes are `kb-*` in `src/lib/board.css`: plain CSS, on the package's own
  properties on `.kb-root` (`--kb-column`, `--kb-ink`, …) with defaults under
  `:where(.kb-root)`. No Tailwind class and no design system in this package. Flat: only the
  card that is carried gets a shadow. One accent (`--kb-accent`): the card in hand and the
  place it would land. Other people are drawn in their own colours, which the app gives in
  `editor.peers` (`--kb-peer`, `--kb-peer-wash` on `.kb-peers` and `.kb-peer-name`), never in
  the accent.
- **The board says its own words from `labels`** (`svelte/labels.ts`), English by default;
  column names and card titles are the app's data. No other copy in the package.
- **Two entries.** `src/lib/core.ts` is the engine alone; `src/lib/index.ts` is the main one:
  the Svelte layer, plus the whole engine by `export * from './core.ts'`. A built-in plugin
  that has a view must be exported from `index.ts` by name, or the engine's plugin of the same
  name shows through the star; `tests/browser/kanban.test.ts` checks that.
- **It renders on a server.** Nothing in the Svelte layer touches `window` or `document` while
  a component is made or taken down, only in what a pointer or a key starts;
  `tests/ssr/render.test.ts` holds that.
- Checks: `pnpm --filter @klementine/svelte-board check`, `test`, `test:ssr`, `test:browser`,
  `lint`.
