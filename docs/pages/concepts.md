Two layers. The core never imports Svelte, and the Svelte layer decides nothing: it draws what
the editor holds and tells the editor what happened.

| Layer  | Import                          | What                                                                |
| ------ | ------------------------------- | ------------------------------------------------------------------- |
| Core   | `@klementine/svelte-board/core` | the records, the `Board` that changes them, the `Editor`, the kinds |
| Svelte | `@klementine/svelte-board`      | `Kanban`, the views of the built-in kinds, the words the board says |

The main import is the Svelte layer with the whole core in it.

## 1. Everything is a record in one store

A column is plain data, and so is a card:

```ts
{ id: 'column:todo', type: 'column', name: 'To do', index: 'a0' }
{ id: 'card:k3x9', type: 'card', column: 'column:todo', index: 'a1', title: 'Write', kind: 'task', props: { done: false } }
```

The order of columns, and of the cards in one, is `index`: a string that sorts with plain `<`.
A card moves between two others by taking an index between theirs, so a move writes one record
and renumbers nobody. That is what keeps reordering safe when two people do it at once.

Every write lands in a diff (`added`, `updated`, `removed`) that the store announces with its
source: `user` for this screen, `remote` for someone else. Saving and syncing are listeners on
`editor.store`.

## 2. Undo is a listener on that stream

The history folds `user` diffs into steps. The editor marks it before and after each thing a
person does, so one action is one step: a card dropped, a column folded, a tick set. What
arrives as `remote` is never recorded: undo takes back only what this person did.

## 3. Moving a card is one interaction, whatever moves it

```ts
editor.pickUp(card, 'pointer'); // or 'keyboard'
editor.carryTo({ column, before }); // the place under the pointer, as often as it changes
editor.step('down'); // or one step with an arrow key
editor.drop(); // 'drop', 'refused' or 'cancel'
editor.cancel(); // or put it back
```

Nothing is written before the drop. Until then the card being carried is a signal,
`editor.carrying`, with where it came from and where it would land. The pointer and the keys
are two ways to call the same methods, which is why a test moves cards without a browser, and
why a move by keys is as complete as a move by mouse.

A place is a column and the card to stand before; without `before` it is the end of the
column. The card's own place is no place: let go there, it stays, and nothing is written.

## 4. The app's rules are asked at the drop

A board knows nothing about limits, dates or who may move what. The app says no where it
matters:

```ts
const editor = new Editor({
	allow: (card, to, editor) => to.column !== doing.id || editor.board.cards(doing.id).length < 3
});
```

A refused card stays where it was, `drop()` answers `'refused'`, and the editor says so
(`editor.said`), for the screen and for a screen reader. A kind of card can refuse a place too.

## 5. A kind of card is a `CardUtil`

A kind knows its settings and checks them, may refuse a place, and gives a card a tone (`done`,
`late`). It draws nothing: the Svelte layer pairs each kind with a view. The editor asks the
util and never names a kind, so the built-in `task` is written the way a kind of your own is.

## Signals

What changes on the editor is a signal: `focus` (the card that has the keys), `carrying`, `said`
(the last thing that happened to a carried card), `peers` (the others on the board, as the app
tells it). `.get()` reads and is reactive in a Svelte
template, `.peek()` reads without tracking, `.listen()` calls you after a change. The lists
(`editor.board.columns()`, `editor.board.cards(column)`) follow one signal, the board's version.
