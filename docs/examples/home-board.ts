/*
 * The board on the home page: a small plan that says what to try, made the way a script makes
 * a board.
 */

import { Editor } from '@klementine/svelte-board';

/** Three open columns and a folded one. Doing holds three cards: the page's own rule. */
export function homeBoard(): Editor {
	const editor = new Editor({
		allow: (card, to, editor) =>
			to.column !== 'column:doing' ||
			card.column === 'column:doing' ||
			editor.board.cards('column:doing').length < 3
	});
	editor.addColumn({ id: 'column:later', name: 'Later', folded: true });
	editor.addColumn({ id: 'column:todo', name: 'To do' });
	editor.addColumn({ id: 'column:doing', name: 'Doing' });
	editor.addColumn({ id: 'column:done', name: 'Done' });
	const cards: [string, string, boolean?][] = [
		['later', 'Open this column with a press'],
		['todo', 'Drag me to Doing'],
		['todo', 'Or press Space on me, then the arrows'],
		['todo', 'Doing holds three: try a fourth'],
		['doing', 'Tick me off'],
		['doing', 'Fold a column with its caret'],
		['done', 'Find the board', true]
	];
	for (const [column, title, done] of cards) {
		editor.addCard({ column: `column:${column}`, title, kind: 'task', props: { done } });
	}
	// What a board starts with is no undo step.
	editor.history.clear();
	return editor;
}
