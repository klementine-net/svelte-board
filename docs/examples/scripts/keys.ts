import type { Editor } from '@klementine/svelte-board';

/** Carries the card that has the keys one column to the right, with the keys. */
export default function run(editor: Editor) {
	// No card has the keys yet: the first arrow gives them to the first card.
	if (!editor.focus.peek()) editor.key({ key: 'ArrowDown' });
	const card = editor.focus.peek();
	if (!card) return 'There is no card to carry.';

	for (const key of ['Enter', 'ArrowRight', 'Enter']) editor.key({ key });
	const event = editor.said.peek();
	return `${editor.board.card(card)?.title}: ${event?.type}.`;
}
