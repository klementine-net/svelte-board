import type { Editor } from '@klementine/svelte-board';

/** Moves the first card of To do to the top of Doing, the way a pointer does. */
export default function run(editor: Editor) {
	const card = editor.board.cards('column:todo')[0];
	if (!card) return 'To do has no card to move.';
	const first = editor.board.cards('column:doing')[0];

	editor.pickUp(card.id, 'pointer');
	// The place under the pointer: a column, and the card to stand before.
	editor.carryTo({ column: 'column:doing', before: first?.id });
	return `${card.title}: ${editor.drop()}.`;
}
