## Colours

The board is plain CSS: classes that start with `kb-`, on a handful of custom properties set on
`.kb-root`. The defaults carry no weight (`:where(.kb-root)`), so a rule of yours wins wherever
it stands.

```css
.kb-root {
	--kb-column: #eef1f4; /* a column, and a folded pill */
	--kb-card: #ffffff;
	--kb-ink: #1c2530; /* names and titles */
	--kb-ink-2: #55606c; /* the fold button */
	--kb-ink-3: #8a94a0; /* counts, an empty column's line */
	--kb-line: rgb(28 37 48 / 0.12); /* a card's edge */
	--kb-accent: #1c2530; /* the card in hand, and the line where it would land */
	--kb-column-width: 280px;
	--kb-column-min-height: 240px; /* an open column: no shorter than this */
	--kb-column-max-height: 640px; /* and no taller (nor than the board): then its cards scroll */
	--kb-pill-min-height: 132px; /* a folded column's pill, with no card */
	--kb-pill-card-height: 24px; /* what each of its cards adds, up to the most height */
	--kb-radius: 12px;
	--kb-card-radius: 8px;
	--kb-font: inherit;
}
```

An open column is as tall as its cards. `--kb-column-min-height` keeps room in one that has
few or none (the room is a place to drop a card), and `--kb-column-max-height` stops it
growing, after which its cards scroll. Neither takes a column past the board: on a board lower
than the least height, a column is as high as the board. Without them a column starts at its
cards' height and stops at the board's.

A folded column shows its count by its height too: its pill is `--kb-pill-min-height` tall, and
each of its cards adds `--kb-pill-card-height`, up to the column's most height. When its count
changes, it grows or shrinks to the new height. `--kb-pill-card-height` is 0 unless you set it:
then every pill is as tall as the next.

A column is a recess in the page and a card a surface in it. Nothing has a shadow but the card
that is carried. There is one accent, and it marks one thing: the card in hand and where it
would land.

`scheme` on the component picks light or dark, or follows the system:

```svelte
<Kanban {editor} label="Plan" scheme="auto" />
```

## A card by its tone

A kind gives a card a tone, and the board puts it on the card as `data-tone`. The kind is there
as `data-kind`:

```css
.kb-card[data-tone='late'] {
	box-shadow: 0 0 0 1.5px #c0392b;
}
```

## The others on the board

Someone else on a card (`editor.peers`) is drawn in the colour your app gives them: a ring
(`.kb-peers`) and a flag with their name (`.kb-peer-name`), on the properties `--kb-peer` and
`--kb-peer-wash`, set from each peer. The flag fades after a moment, at once under reduced
motion, and stays while `writing` is true:

```css
.kb-peer-name {
	font-weight: 600;
}
```

## Motion

Two durations and one curve, as properties: `--kb-dur-quick` (140ms), `--kb-dur-base` (220ms)
and `--kb-ease-settle`. A card that is let go flies to where it now stands. A column that folds
narrows into its pill, and one that opens widens out of it, in `--kb-dur-base`: the columns
beside it come along, what it showed fades out and what it shows now fades in. Everything
else changes at once. Under reduced motion nothing flies, nothing tilts and a column folds at once.

## The words the board says

The board has few words of its own: what its two buttons are called, what an empty column says,
and what a screen reader is told while a card is carried. They are English unless you pass your
own, whole:

```svelte
<script lang="ts">
	import { Kanban, type KanbanLabels } from '@klementine/svelte-board';

	const labels: KanbanLabels = {
		fold: (column) => `${column} einklappen`,
		open: (column, cards) => `${column} öffnen, ${cards} ${cards === 1 ? 'Karte' : 'Karten'}`,
		empty: 'Keine Karten',
		keys: 'Leertaste oder Eingabe nimmt die Karte auf. Die Pfeiltasten wählen den Platz, Leertaste oder Eingabe legt sie ab, Escape legt sie zurück.',
		pickedUp: (card, column) => `${card} aufgenommen in ${column}.`,
		over: (card, column, position, total) => `${card}: ${column}, Platz ${position} von ${total}.`,
		back: (card) => `${card}: wieder am alten Platz.`,
		dropped: (card, column, position, total) =>
			`${card} abgelegt in ${column}, Platz ${position} von ${total}.`,
		refused: (card, column) => `${card} kann nicht nach ${column}. Die Karte bleibt, wo sie war.`,
		cancelled: (card) => `${card} zurückgelegt.`
	};
</script>

<Kanban {editor} {labels} label="Plan" />
```

Column names and card titles are your data and are shown as they are.

## Controls

The library has none. A control is a button of yours that calls the editor:
`editor.addCard`, `editor.removeCard`, `editor.setTitle`, `editor.addColumn`,
`editor.renameColumn`, `editor.moveColumn`, `editor.fold`, `editor.undo`. Each is one undo
step. What a control needs to read is a signal: `editor.history.canUndo.get()`,
`editor.focus.get()` for the card that has the keys.

Two places inside the board are yours: the `footer` snippet under each column's cards, and the
`empty` snippet while there is no column. Everything else stands around the board, in your own
layout.

## A narrow screen

The board is columns side by side, and on a phone it scrolls sideways. It has no layout of its
own for a narrow screen. An app that needs one draws it from the same editor: one column at a
time, the others as a row of pills, is a few lines over `editor.board.columns()`.
