/*
 * The editor: a card carried by keys and by a pointer's places, what is said on the way, the
 * app's rule, undo, kinds, and a board as a file. No screen: the tests call what a renderer calls.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	BoardError,
	CardUtil,
	Editor,
	type BoardEvent,
	type BoardPlugin,
	type Peer,
	type Place
} from '../src/lib/core.ts';
import { press, small, titles } from './helpers.ts';

const heard = (editor: Editor) => {
	const events: BoardEvent[] = [];
	editor.said.listen(() => events.push(editor.said.peek()!));
	return events;
};

test('the arrows move the keys between cards, and across to a column that has cards', () => {
	const editor = new Editor({ board: small() });
	press(editor, 'ArrowDown');
	assert.equal(editor.focus.peek(), 'card:a');
	press(editor, 'ArrowDown', 'ArrowDown', 'ArrowDown');
	assert.equal(editor.focus.peek(), 'card:c');
	press(editor, 'ArrowRight');
	assert.equal(editor.focus.peek(), 'card:d', 'the last card of a shorter column');
	press(editor, 'ArrowRight');
	assert.equal(editor.focus.peek(), 'card:d', 'Done has no card to stand on');
});

test('a card is carried with the keys and put down: one move, one undo step', () => {
	const editor = new Editor({ board: small() });
	const events = heard(editor);
	editor.focus.set('card:a');
	press(editor, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter');
	assert.deepEqual(titles(editor.board, 'column:todo'), ['b', 'c', 'a']);
	assert.deepEqual(
		events.map((e) => e.type),
		['pickup', 'over', 'over', 'drop']
	);
	assert.equal(editor.carrying.peek(), null);
	assert.equal(editor.focus.peek(), 'card:a');

	editor.undo();
	assert.deepEqual(titles(editor.board, 'column:todo'), ['a', 'b', 'c']);
	editor.redo();
	assert.deepEqual(titles(editor.board, 'column:todo'), ['b', 'c', 'a']);
});

test('carried across, a card lands as far down the next column as it was', () => {
	const editor = new Editor({ board: small() });
	editor.focus.set('card:a');
	press(editor, ' ', 'ArrowRight');
	assert.deepEqual(editor.carrying.peek()?.to, { column: 'column:doing', before: 'card:d' });
	press(editor, 'ArrowDown');
	assert.deepEqual(editor.carrying.peek()?.to, { column: 'column:doing' });
	press(editor, 'ArrowDown');
	assert.deepEqual(editor.carrying.peek()?.to, { column: 'column:doing' }, 'no further');
	press(editor, 'ArrowRight', ' ');
	assert.deepEqual(titles(editor.board, 'column:done'), ['a']);
});

test('back over its own place is no place, and a drop there moves nothing', () => {
	const editor = new Editor({ board: small() });
	const events = heard(editor);
	editor.focus.set('card:b');
	press(editor, 'Enter', 'ArrowUp', 'ArrowDown');
	assert.equal(editor.carrying.peek()?.to, null);
	press(editor, 'Enter');
	assert.deepEqual(titles(editor.board, 'column:todo'), ['a', 'b', 'c']);
	assert.equal(events.at(-1)?.type, 'cancel');
	assert.equal(editor.history.canUndo.peek(), false);
});

test('Escape puts a carried card back', () => {
	const editor = new Editor({ board: small() });
	editor.focus.set('card:a');
	press(editor, 'Enter', 'ArrowRight', 'Escape');
	assert.equal(editor.carrying.peek(), null);
	assert.deepEqual(titles(editor.board, 'column:todo'), ['a', 'b', 'c']);
});

test('a pointer says the place under it; the drop is the same drop', () => {
	const editor = new Editor({ board: small() });
	assert.equal(editor.pickUp('card:d', 'pointer'), true);
	assert.equal(editor.pickUp('card:a', 'pointer'), false, 'one card at a time');
	editor.carryTo({ column: 'column:todo', before: 'card:b' });
	editor.carryTo({ column: 'column:todo', before: 'card:b' });
	assert.equal(editor.drop(), 'drop');
	assert.deepEqual(titles(editor.board, 'column:todo'), ['a', 'd', 'b', 'c']);
	assert.equal(editor.drop(), 'cancel', 'nothing is carried any more');
});

test('the app refuses a move: the card stays, and it is said', () => {
	const allow = (_card: unknown, to: Place, editor: Editor) =>
		to.column !== 'column:doing' || editor.board.cards('column:doing').length < 1;
	const editor = new Editor({ board: small(), allow });
	const events = heard(editor);
	editor.pickUp('card:a', 'pointer');
	editor.carryTo({ column: 'column:doing' });
	assert.equal(editor.drop(), 'refused');
	assert.deepEqual(titles(editor.board, 'column:doing'), ['d']);
	assert.equal(events.at(-1)?.type, 'refused');
	assert.equal(editor.history.canUndo.peek(), false);
});

test('a card dropped into a folded column gives up the keys', () => {
	const editor = new Editor({ board: small() });
	editor.fold('column:done');
	editor.focus.set('card:d');
	press(editor, 'Enter', 'ArrowRight', 'Enter');
	assert.deepEqual(titles(editor.board, 'column:done'), ['d']);
	assert.equal(editor.focus.peek(), null);
});

test('a kind checks its settings, gives a tone, and may refuse a place', () => {
	class PinnedUtil extends CardUtil {
		static override kind = 'pinned';
		override canMove(_card: unknown, to: Place) {
			return to.column === 'column:todo';
		}
	}
	const pinned: BoardPlugin = { name: 'pinned', cards: [PinnedUtil] };
	const editor = new Editor({ board: small(), plugins: [pinned] });
	editor.setKind('card:a', 'pinned');
	editor.pickUp('card:a', 'pointer');
	editor.carryTo({ column: 'column:done' });
	assert.equal(editor.drop(), 'refused');

	const tasks = new Editor({ board: small() });
	const card = tasks.addCard({ column: 'column:todo', title: 'write', kind: 'task' });
	assert.deepEqual(card.props, { done: false });
	tasks.setProps(card.id, { done: true });
	assert.equal(tasks.drawn('column:todo').at(-1)?.tone, 'done');
	assert.throws(
		() => tasks.setProps(card.id, { done: 'yes' }),
		(error) => error instanceof BoardError && error.code === 'bad_props'
	);
	tasks.board.setKind('card:a', 'from-another-app', { x: 1 });
	assert.deepEqual(tasks.drawn('column:todo')[0], { card: tasks.board.card('card:a') });
});

test('removing the card that has the keys hands them to its neighbour', () => {
	const editor = new Editor({ board: small() });
	editor.focus.set('card:c');
	editor.removeCard('card:c');
	assert.equal(editor.focus.peek(), 'card:b');
	editor.undo();
	assert.deepEqual(titles(editor.board, 'column:todo'), ['a', 'b', 'c']);
});

test('a board is saved and read back; what is no board is refused', () => {
	const editor = new Editor({ board: small() });
	const file = JSON.parse(JSON.stringify(editor.toFile()));
	const other = new Editor();
	other.load(file);
	assert.deepEqual(other.board.snapshot(), editor.board.snapshot());
	assert.equal(other.history.canUndo.peek(), false);

	const bad = (data: unknown) =>
		assert.throws(
			() => other.load(data),
			(error) => error instanceof BoardError && error.code === 'bad_file'
		);
	bad(null);
	bad({ version: 99, records: [] });
	bad({
		version: 1,
		records: [{ id: 'card:x', type: 'card', column: 'column:gone', index: 'a0', title: 'x' }]
	});
	assert.deepEqual(
		other.board.snapshot(),
		editor.board.snapshot(),
		'a refused file changes nothing'
	);
});

test('the others on the board are a signal the app sets, written whole', () => {
	const editor = new Editor({ board: small() });
	const told: (readonly Peer[])[] = [];
	editor.peers.listen(() => told.push(editor.peers.peek()));
	assert.deepEqual(editor.peers.peek(), []);
	const ada: Peer = { id: 'ada', card: 'card:a', color: '#2e9455', label: 'Ada' };
	editor.peers.set([ada]);
	assert.deepEqual(told, [[ada]]);
	// Not a change to the board: nothing to undo.
	assert.equal(editor.history.canUndo.peek(), false);
});
