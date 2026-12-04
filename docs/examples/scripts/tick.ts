import type { Editor } from '@klementine/svelte-board';

/** Ticks every task in Done, as one undo step. */
export default function run(editor: Editor) {
	const tasks = editor.board.cards('column:done').filter((card) => card.kind === 'task');
	// Everything between two marks undoes together.
	editor.history.mark();
	for (const card of tasks) editor.board.setKind(card.id, 'task', { done: true });
	editor.history.mark();
	return `${tasks.length} ticked.`;
}
