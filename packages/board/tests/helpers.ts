/* What the tests share: a small board, and its cards read as their titles. */

import { Board, type Editor } from '../src/lib/core.ts';

/** To do: a, b, c. Doing: d. Done: nothing. Ids are `column:todo`, `card:a`, … */
export function small(): Board {
	const board = new Board();
	board.addColumn({ id: 'column:todo', name: 'To do' });
	board.addColumn({ id: 'column:doing', name: 'Doing' });
	board.addColumn({ id: 'column:done', name: 'Done' });
	for (const name of ['a', 'b', 'c']) {
		board.addCard({ id: `card:${name}`, column: 'column:todo', title: name });
	}
	board.addCard({ id: 'card:d', column: 'column:doing', title: 'd' });
	board.history.clear();
	return board;
}

export const titles = (board: Board, column: string) =>
	board.cards(column).map((card) => card.title);

/** Presses keys on the editor, one after another. */
export function press(editor: Editor, ...keys: string[]) {
	for (const key of keys) editor.key({ key });
}
