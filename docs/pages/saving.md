A board is a list of plain records. Keeping one is keeping that list; the library sends nothing
anywhere.

## Keep it

`editor.toFile()` is the board as data: its records and the version of their shape.
`editor.load(data)` puts one back. It checks what it is given first and refuses what is no
board with a `BoardError` of the code `bad_file`, changing nothing.

```ts
const KEY = 'my-board';

const saved = localStorage.getItem(KEY);
if (saved) editor.load(JSON.parse(saved));

editor.store.listen(() => {
	localStorage.setItem(KEY, JSON.stringify(editor.toFile()));
});
```

After `load` the undo history starts afresh: a board that was opened is no step to take back.

## Follow every change

`editor.store.listen` calls you after every change with the diff and where it came from. A
card that moved is one updated record:

```ts
editor.store.listen((diff, source) => {
	if (source !== 'user') return;
	for (const record of Object.values(diff.added)) send('put', record);
	for (const [, to] of Object.values(diff.updated)) send('put', to);
	for (const id of Object.keys(diff.removed)) send('remove', id);
});
```

## Other people in the same board

What arrives from elsewhere goes into the store as `remote`. It shows at once, and it is never
recorded in this person's undo history:

```ts
socket.on('put', (record) => editor.store.put([checkRecord(record)], 'remote'));
socket.on('remove', (id) => editor.store.remove([id], 'remote'));
```

`checkRecord` checks a record that arrived and throws `bad_file` for what is none.

Two people can move cards at once. A card's place is an index between its neighbours', so two
moves in different places do not touch each other's records. Two cards given the same index at
the same moment still order the same on every screen (by index, then by id), and the next move
between them numbers that column afresh.

What is not here: a server, a connection, and a way to settle two people changing the same
card's title (the last write wins, as you send it).

## The others on the board

Where other people are is your app's to know, from its own presence messages. Tell the editor,
and the board rings each one's card in their colour, with their name on a flag:

```ts
socket.on('presence', (people) =>
	editor.peers.set(people.map((p) => ({ id: p.id, card: p.card, color: p.color, label: p.name })))
);
```

The flag fades a moment after they move; `writing: true` keeps it while they type on the card.
`wash` sets the flag's ground when a mix of `color` is not what you want. Someone on a card in a
folded column, or on a card that is not there, is not drawn. Sending where this person is
(`editor.focus`) to the others is the app's as well.

## An agent, a script, a server

The engine without Svelte is `@klementine/svelte-board/core`. A tool that an AI agent calls, or
a job on a server, works on the same records with the same methods:

```ts
import { Board } from '@klementine/svelte-board/core';

const board = new Board(records);
const card = board.addCard({ column: 'column:todo', title: 'From the agent' });
board.moveCard(card.id, { column: 'column:doing' });
save(board.snapshot());
```
