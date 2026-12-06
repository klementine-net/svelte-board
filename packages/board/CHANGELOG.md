# Changelog

## 0.2.0 (2026-12-06)

The others on the board: where other people are, drawn on the cards they are on.

- New: `editor.peers`, a signal the app sets with the people on the board, each on a card
  (`Peer`: `id`, `card`, `color`, `label`, and `wash` and `writing` where wanted). `Kanban`
  rings each one's card in their colour and puts their name on a flag in its corner, which
  fades after a moment and stays while they type. Someone on a card in a folded column, or on a
  card that is not there, is not drawn. Where the others are is the app's to know, over its own
  connection. The look is `.kb-peers` and `.kb-peer-name` on `--kb-peer` and `--kb-peer-wash`.
- Nothing changes for an app on 0.1.2.

## 0.1.2 (2026-12-04)

- Fixed: in an app built for production the board was drawn once and never again. A card that
  was moved, added or ticked stayed where it was on screen, although the editor had changed.
  While developing it worked. The bundler dropped the import that ties the engine's signals to
  Svelte, because only the package's entry had it; the `Kanban` component imports it now, as
  the canvas of svelte-draw and the grid of svelte-sheet do, and a test holds that.

## 0.1.1 (2026-12-04)

- Fixed: the board could not be rendered on a server. A page that a SvelteKit app renders
  before it reaches the browser stopped with `window is not defined`. It renders now, with its
  columns and cards in the HTML, and a test under Node holds that (`pnpm test:ssr`).

## 0.1.0 (2026-12-04)

The first version.

- The engine (`@klementine/svelte-board/core`): columns and cards as records in a store, a
  `Board` that changes them, an `Editor` with a method for everything a person does (carry a
  card by pointer or by keys, fold, add, remove, undo), kinds of cards as plugins, a board as a
  file, errors with codes.
- The Svelte layer (`@klementine/svelte-board`): `Kanban`, the views of the built-in kinds
  (`task`), the words a screen reader is told (`labels`), and `board.css`.
