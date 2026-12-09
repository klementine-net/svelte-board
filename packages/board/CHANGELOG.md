# Changelog

## 0.3.1 (2026-12-09)

Sized for touch, as klementine.ui is now.

- Changed: the caret that folds a column is 44px to touch, as a button on its own should be;
  it is still drawn at 36px, so nothing moves.

## 0.3.0 (2026-12-07)

A column in motion and in proportion: it folds and opens in motion, and a column or its pill
is as tall as what it holds.

- New: folding a column is animated. It narrows into its pill, and a pill that opens widens
  back into the column, in `--kb-dur-base` on `--kb-ease-settle`; the columns beside it come
  along, and what it showed fades out as what it shows now fades in. A fold or an open in the
  middle of one turns back from where the column stands. However it was folded (a click, the
  keys, a script, someone else on the board), it looks the same; with less motion asked for,
  it changes at once.
- New: `--kb-column-min-height` and `--kb-column-max-height`. An open column stays as tall as
  its cards, but no shorter than the least and no taller than the most, after which its cards
  scroll; neither takes it past the board; room it has beyond its cards is a place to drop one.
  Without them nothing changes: a column starts at its cards' height and stops at the board's.
- New: `--kb-pill-min-height` and `--kb-pill-card-height`. A folded column's pill is taller by
  a step for each of its cards, up to the column's most height, and grows or shrinks to its
  new height when its count changes. The step is 0 unless set: every pill as tall as the next,
  as before.
- Changed: each column and pill now sits in a place of its own in the row, `.kb-slot`. A rule
  that styled a column or a pill as a child of `.kb-track` (`.kb-track > .kb-column`) needs
  `.kb-track > .kb-slot > .kb-column` now.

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
