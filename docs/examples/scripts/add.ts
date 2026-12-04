import type { Editor } from '@klementine/svelte-board';

/** Three columns and a few cards. Each call is one undo step. */
export default function run(editor: Editor) {
	if (editor.board.columns().length) return 'The board has its columns already.';
	const todo = editor.addColumn({ id: 'column:todo', name: 'To do' });
	editor.addColumn({ id: 'column:doing', name: 'Doing' });
	editor.addColumn({ id: 'column:done', name: 'Done' });
	for (const title of ['Sketch', 'Build', 'Test']) {
		editor.addCard({ column: todo.id, title, kind: 'task' });
	}
	return `${editor.board.cards(todo.id).length} cards in ${todo.name}.`;
}
