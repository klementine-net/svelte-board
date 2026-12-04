import type { Editor } from '@klementine/svelte-board';

/** Takes back the last step, as Ctrl Z would. */
export default function run(editor: Editor) {
	if (!editor.history.canUndo.peek()) return 'Nothing to take back.';
	editor.undo();
	return 'One step back.';
}
