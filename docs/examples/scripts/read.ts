import type { Editor } from '@klementine/svelte-board';

/** Reads the board: its columns with their cards, and the records it is made of. */
export default function run(editor: Editor) {
	const columns = editor.board
		.columns()
		.map((column) => `${column.name} ${editor.board.cards(column.id).length}`);
	if (!columns.length) return 'The board is empty.';
	const { records } = editor.toFile();
	return `${columns.join(', ')}; kept as ${records.length} records.`;
}
