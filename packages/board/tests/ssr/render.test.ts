/*
 * The board rendered on a server (`pnpm test:ssr`): it must come out as HTML with its columns
 * and cards in it, and touch nothing that only a browser has.
 */

import { render } from 'svelte/server';
import { expect, test } from 'vitest';
import { Editor, Kanban } from '../../src/lib/index.ts';

test('a board renders on a server, with its columns, a folded pill and its cards', () => {
	const editor = new Editor();
	const todo = editor.addColumn({ name: 'To do' });
	editor.addColumn({ name: 'Later', folded: true });
	editor.addCard({ column: todo.id, title: 'Write the first card', kind: 'task' });

	const { body } = render(Kanban, { props: { editor, label: 'Plan' } });
	expect(body).toContain('To do');
	expect(body).toContain('Write the first card');
	expect(body).toContain('kb-pill');
	expect(body).toContain('role="checkbox"');
	// One card is the tab stop, as in a browser.
	expect(body.match(/tabindex="0"/g)).toHaveLength(1);
});

test('a board without columns renders on a server', () => {
	const { body } = render(Kanban, { props: { editor: new Editor(), label: 'Plan' } });
	expect(body).toContain('kb-root');
});
