import type { Editor } from '@klementine/svelte-board';

/** Folds Done into its pill, or opens it again. */
export default function run(editor: Editor) {
	const done = editor.board.column('column:done');
	if (!done) return 'There is no Done column yet.';
	if (done.folded) editor.open(done.id);
	else editor.fold(done.id);
	return done.folded ? 'Opened.' : 'Folded.';
}
