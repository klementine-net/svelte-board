/* The board as records: order, moves, what is refused. Under Node (`pnpm test`). */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Board, BoardError } from '../src/lib/core.ts';
import { titles, small } from './helpers.ts';

test('columns and cards come in the order they were added', () => {
	const board = small();
	assert.deepEqual(
		board.columns().map((c) => c.name),
		['To do', 'Doing', 'Done']
	);
	assert.deepEqual(titles(board, 'column:todo'), ['a', 'b', 'c']);
});

test('a card moves before another, to an end, and across columns, writing one record', () => {
	const board = small();
	let written = 0;
	board.store.listen((diff) => (written += Object.keys(diff.updated).length));

	assert.equal(board.moveCard('card:c', { column: 'column:todo', before: 'card:a' }), true);
	assert.deepEqual(titles(board, 'column:todo'), ['c', 'a', 'b']);
	assert.equal(board.moveCard('card:c', { column: 'column:todo' }), true);
	assert.deepEqual(titles(board, 'column:todo'), ['a', 'b', 'c']);
	assert.equal(board.moveCard('card:a', { column: 'column:doing', before: 'card:d' }), true);
	assert.deepEqual(titles(board, 'column:doing'), ['a', 'd']);
	assert.deepEqual(titles(board, 'column:todo'), ['b', 'c']);
	assert.equal(written, 3);
});

test('a move to where the card already stands writes nothing', () => {
	const board = small();
	let changes = 0;
	board.store.listen(() => changes++);
	assert.equal(board.moveCard('card:b', { column: 'column:todo', before: 'card:c' }), false);
	assert.equal(board.moveCard('card:b', { column: 'column:todo', before: 'card:b' }), false);
	assert.equal(board.moveCard('card:c', { column: 'column:todo' }), false);
	assert.equal(changes, 0);
});

test('a `before` that is not in the column means its end', () => {
	const board = small();
	board.moveCard('card:a', { column: 'column:doing', before: 'card:nowhere' });
	assert.deepEqual(titles(board, 'column:doing'), ['d', 'a']);
});

test('two cards with the same index still take a card between them', () => {
	const board = new Board([
		{ id: 'column:x', type: 'column', name: 'X', index: 'a0' },
		{ id: 'card:1', type: 'card', column: 'column:x', index: 'a1', title: '1' },
		{ id: 'card:2', type: 'card', column: 'column:x', index: 'a1', title: '2' }
	]);
	board.addCard({ id: 'card:3', column: 'column:x', title: '3' }, 'card:2');
	assert.deepEqual(titles(board, 'column:x'), ['1', '3', '2']);
});

test('columns move, fold and are removed with their cards', () => {
	const board = small();
	board.moveColumn('column:done', 'column:todo');
	assert.deepEqual(
		board.columns().map((c) => c.id),
		['column:done', 'column:todo', 'column:doing']
	);
	board.setFolded('column:done', true);
	assert.equal(board.column('column:done')?.folded, true);
	board.setFolded('column:done', false);
	assert.equal('folded' in board.column('column:done')!, false);
	board.removeColumn('column:todo');
	assert.equal(board.card('card:a'), undefined);
	assert.equal(board.snapshot().length, 3);
});

test('what cannot be done is refused with a code', () => {
	const board = small();
	const code = (fn: () => unknown) => {
		try {
			fn();
		} catch (error) {
			assert.ok(error instanceof BoardError);
			return error.code;
		}
		assert.fail('nothing was refused');
	};
	assert.equal(
		code(() => board.moveCard('card:zz', { column: 'column:todo' })),
		'unknown_card'
	);
	assert.equal(
		code(() => board.moveCard('card:a', { column: 'column:zz' })),
		'unknown_column'
	);
	assert.equal(
		code(() => board.addCard({ id: 'card:a', column: 'column:todo', title: 'again' })),
		'duplicate_id'
	);
	assert.equal(
		code(() => board.addCard({ column: 'column:todo', title: '  ' })),
		'bad_text'
	);
	assert.equal(
		code(() => board.renameColumn('column:todo', '')),
		'bad_text'
	);
});

test('cards added inside one transaction keep the order they were added in', () => {
	const board = small();
	board.store.transact(() => {
		board.addCard({ id: 'card:z', column: 'column:done', title: 'z' });
		board.addCard({ id: 'card:y', column: 'column:done', title: 'y' });
		board.addCard({ id: 'card:x', column: 'column:done', title: 'x' }, 'card:y');
	});
	assert.deepEqual(titles(board, 'column:done'), ['z', 'x', 'y']);
});
