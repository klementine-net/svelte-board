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

test('the others are drawn on their cards: a ring, a flag each; one on no card is not', () => {
	const editor = new Editor();
	const todo = editor.addColumn({ name: 'To do' });
	const card = editor.addCard({ column: todo.id, title: 'Write the first card' });
	editor.peers.set([
		{ id: 'ada', card: card.id, color: '#2e9455', label: 'Ada is writing', writing: true },
		{ id: 'bo', card: card.id, color: '#7a4fd6', wash: 'var(--violet-wash)', label: 'Bo' },
		{ id: 'cy', card: 'card:gone', color: '#c2410c', label: 'Cy' },
		{ id: 'di', card: 'constructor', color: '#0e7490', label: 'Di' }
	]);

	const { body } = render(Kanban, { props: { editor, label: 'Plan' } });
	// Ringed in the first one's colour; each has a flag in their own.
	expect(body).toMatch(/class="kb-peers" aria-hidden="true" style="--kb-peer: #2e9455;"/);
	expect(body).toMatch(/data-writing="true" style="--kb-peer: #2e9455;">Ada is writing</);
	expect(body).toMatch(/--kb-peer-wash: var\(--violet-wash\);">Bo</);
	expect(body).not.toContain('Cy');
	expect(body).not.toContain('Di');
});
