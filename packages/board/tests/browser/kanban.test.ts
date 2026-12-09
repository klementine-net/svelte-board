/*
 * The Svelte layer in a browser (`pnpm test:browser`): the board as it is drawn, a card moved
 * with the keys and with a pointer, what is said, folding, and the two entries.
 */

import { expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { Editor } from '../../src/lib/index.ts';
import * as main from '../../src/lib/index.ts';
import * as core from '../../src/lib/core.ts';
import Plan from './plan.svelte';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function plan(options: ConstructorParameters<typeof Editor>[0] = {}) {
	const editor = new Editor(options);
	editor.addColumn({ id: 'column:todo', name: 'To do' });
	editor.addColumn({ id: 'column:doing', name: 'Doing' });
	editor.addColumn({ id: 'column:done', name: 'Done', folded: true });
	for (const name of ['a', 'b', 'c']) {
		editor.addCard({ id: `card:${name}`, column: 'column:todo', title: name });
	}
	editor.addCard({ id: 'card:d', column: 'column:doing', title: 'd', kind: 'task' });
	editor.history.clear();
	const screen = await render(Plan, { editor });
	const el = (selector: string) => screen.container.querySelector<HTMLElement>(selector)!;
	const card = (name: string) => el(`[data-kb-card="card:${name}"]`);
	const column = (name: string) => el(`[data-kb-column="column:${name}"]`);
	const inColumn = (name: string) =>
		[...column(name).querySelectorAll<HTMLElement>('[data-kb-card]')].map((c) => c.dataset.kbCard);
	const live = () => el('[aria-live]').textContent;
	const key = (target: HTMLElement, name: string, init: KeyboardEventInit = {}) =>
		target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, ...init }));
	return { editor, screen, el, card, column, inColumn, live, key };
}

test('the board is drawn from the editor: columns, a folded pill, one tab stop', async () => {
	const { card, column, inColumn, screen } = await plan();
	expect(inColumn('todo')).toEqual(['card:a', 'card:b', 'card:c']);
	expect(column('done').matches('button.kb-pill')).toBe(true);
	expect(column('done').getAttribute('aria-label')).toBe('Open Done, 0 cards');
	const stops = [...screen.container.querySelectorAll('[data-kb-card][tabindex="0"]')];
	expect(stops).toEqual([card('a')]);
	expect(card('d').querySelector('[role=checkbox]')).not.toBeNull();
});

test('a card is carried with the keys: the line shows the place, focus follows, it is said', async () => {
	const { editor, card, inColumn, live, key, column } = await plan();
	card('a').focus();
	key(card('a'), 'Enter');
	await wait(20);
	expect(card('a').dataset.state).toBe('lifted');
	expect(live()).toBe('a picked up in To do.');

	key(card('a'), 'ArrowRight');
	await wait(20);
	expect(card('d').dataset.insert).toBe('before');
	expect(column('doing').hasAttribute('data-drop')).toBe(true);
	expect(live()).toBe('a: Doing, place 1 of 2.');

	key(card('a'), 'Enter');
	await wait(20);
	expect(inColumn('doing')).toEqual(['card:a', 'card:d']);
	expect(document.activeElement).toBe(card('a'));
	expect(live()).toBe('a put down in Doing, place 1 of 2.');

	key(card('a'), 'z', { ctrlKey: true });
	await wait(20);
	expect(inColumn('todo')).toEqual(['card:a', 'card:b', 'card:c']);
	expect(document.activeElement).toBe(card('a'));
	expect(editor.history.canRedo.peek()).toBe(true);
});

test('leaving a card that is carried with the keys puts it back', async () => {
	const { editor, card, key } = await plan();
	card('b').focus();
	key(card('b'), ' ');
	key(card('b'), 'ArrowUp');
	card('c').focus();
	await wait(20);
	expect(editor.carrying.peek()).toBeNull();
	expect(editor.board.cards('column:todo').map((c) => c.title)).toEqual(['a', 'b', 'c']);
});

const pointer = (type: string, x: number, y: number, target: EventTarget, kind = 'mouse') =>
	target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			isPrimary: true,
			pointerId: 1,
			pointerType: kind,
			button: 0,
			clientX: x,
			clientY: y
		})
	);

test('a card is dragged with a mouse to a place between two others', async () => {
	const { editor, card, inColumn, screen } = await plan();
	const from = card('d').getBoundingClientRect();
	const b = card('b').getBoundingClientRect();
	const x0 = from.left + from.width / 2;
	const y0 = from.top + from.height - 6;
	pointer('pointerdown', x0, y0, card('d'));
	pointer('pointermove', x0 + 2, y0, window);
	expect(editor.carrying.peek(), 'two pixels are a press, not a drag').toBeNull();

	// Onto the upper half of b: before it.
	pointer('pointermove', b.left + b.width / 2, b.top + 4, window);
	await wait(20);
	expect(editor.carrying.peek()?.to).toEqual({ column: 'column:todo', before: 'card:b' });
	expect(screen.container.querySelector('.kb-ghost')).not.toBeNull();
	expect(card('d').dataset.state).toBe('dragging');
	expect(card('b').dataset.insert).toBe('before');

	pointer('pointerup', b.left + b.width / 2, b.top + 4, window);
	await wait(600);
	expect(inColumn('todo')).toEqual(['card:a', 'card:d', 'card:b', 'card:c']);
	expect(screen.container.querySelector('.kb-ghost')).toBeNull();
	expect(card('d').dataset.state).toBe('idle');
});

test('Escape during a drag puts the card back and takes the copy away', async () => {
	const { editor, card, inColumn, screen } = await plan();
	const from = card('d').getBoundingClientRect();
	const a = card('a').getBoundingClientRect();
	pointer('pointerdown', from.left + 20, from.bottom - 6, card('d'));
	pointer('pointermove', a.left + 20, a.top + 4, window);
	expect(editor.carrying.peek()?.to).toEqual({ column: 'column:todo', before: 'card:a' });
	window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
	await wait(400);
	expect(editor.carrying.peek()).toBeNull();
	expect(inColumn('doing')).toEqual(['card:d']);
	expect(screen.container.querySelector('.kb-ghost')).toBeNull();
	pointer('pointerup', a.left + 20, a.top + 4, window);
	expect(inColumn('doing')).toEqual(['card:d']);
});

test('a finger lifts a card after a still press; moving sooner is a scroll', async () => {
	const { editor, card, inColumn } = await plan();
	const from = card('d').getBoundingClientRect();
	const a = card('a').getBoundingClientRect();
	const x = from.left + 20;
	const y = from.bottom - 6;

	pointer('pointerdown', x, y, card('d'), 'touch');
	pointer('pointermove', x, y + 30, window, 'touch');
	await wait(400);
	expect(editor.carrying.peek(), 'a finger that moved at once scrolls').toBeNull();
	pointer('pointerup', x, y + 30, window, 'touch');

	pointer('pointerdown', x, y, card('d'), 'touch');
	await wait(400);
	expect(editor.carrying.peek()?.card).toBe('card:d');
	pointer('pointermove', a.left + 20, a.bottom + 2, window, 'touch');
	pointer('pointerup', a.left + 20, a.bottom + 2, window, 'touch');
	await wait(500);
	expect(inColumn('todo')).toEqual(['card:a', 'card:d', 'card:b', 'card:c']);
});

test('the line marks the landing place: before a first card, after a last one, a ring on an empty column', async () => {
	const { editor, card, column, key } = await plan();
	editor.addColumn({ id: 'column:empty', name: 'Empty' }, 'column:done');
	card('d').focus();
	key(card('d'), 'Enter');
	key(card('d'), 'ArrowLeft');
	await wait(20);
	// Above the first card of To do: the line is inside the scroller, not clipped by it.
	expect(card('a').dataset.insert).toBe('before');
	const line = getComputedStyle(card('a'), '::before');
	const body = column('todo').querySelector('.kb-column-body')!.getBoundingClientRect();
	expect(card('a').getBoundingClientRect().top + parseFloat(line.top)).toBeGreaterThanOrEqual(
		body.top
	);
	const height = column('todo').getBoundingClientRect().height;

	key(card('d'), 'ArrowDown');
	key(card('d'), 'ArrowDown');
	key(card('d'), 'ArrowDown');
	await wait(20);
	expect(card('c').dataset.insert).toBe('after');
	expect(column('todo').getBoundingClientRect().height, 'the line takes no room').toBe(height);

	key(card('d'), 'ArrowRight');
	key(card('d'), 'ArrowRight');
	await wait(20);
	expect(column('empty').hasAttribute('data-drop')).toBe(true);
	expect(column('empty').querySelector('[data-insert]')).toBeNull();
});

test('carried with the keys, the landing place is scrolled into view', async () => {
	const { editor, card, column, key, el } = await plan();
	for (const name of ['e', 'f', 'g']) editor.addColumn({ id: `column:${name}`, name });
	await wait(20);
	const viewport = el('.kb-viewport');
	expect(viewport.scrollWidth).toBeGreaterThan(viewport.clientWidth);
	card('d').focus();
	key(card('d'), 'Enter');
	for (let i = 0; i < 4; i++) key(card('d'), 'ArrowRight');
	await wait(50);
	expect(editor.carrying.peek()?.to).toEqual({ column: 'column:g' });
	const there = column('g').getBoundingClientRect();
	const frame = viewport.getBoundingClientRect();
	expect(there.right).toBeLessThanOrEqual(frame.right + 1);
	expect(there.left).toBeGreaterThanOrEqual(frame.left - 1);
});

test('a press on a control inside a card is the control, not a drag', async () => {
	const { editor, card } = await plan();
	const tick = card('d').querySelector<HTMLElement>('[role=checkbox]')!;
	tick.click();
	await wait(20);
	expect(tick.getAttribute('aria-checked')).toBe('true');
	expect(card('d').dataset.tone).toBe('done');
	expect(editor.carrying.peek()).toBeNull();
});

test('the app refuses a move and it is said', async () => {
	const { card, inColumn, live, key } = await plan({
		allow: (_card, to) => to.column !== 'column:doing'
	});
	card('a').focus();
	key(card('a'), 'Enter');
	key(card('a'), 'ArrowRight');
	key(card('a'), 'Enter');
	await wait(20);
	expect(inColumn('todo')).toEqual(['card:a', 'card:b', 'card:c']);
	expect(live()).toBe('a cannot go to Doing. It stays where it was.');
});

test('folding hands the focus to the pill, and opening to the fold button', async () => {
	const { column } = await plan();
	column('todo').querySelector<HTMLElement>('.kb-fold')!.click();
	await wait(20);
	expect(column('todo').matches('button.kb-pill')).toBe(true);
	expect(document.activeElement).toBe(column('todo'));
	column('todo').click();
	await wait(20);
	expect(column('todo').matches('section')).toBe(true);
	expect(document.activeElement).toBe(column('todo').querySelector('.kb-fold'));
});

test('a column narrows into its pill as it folds, and the columns beside it come along', async () => {
	const { el, column } = await plan();
	el('.kb-root').style.setProperty('--kb-dur-base', '400ms');
	const slot = el('[data-kb-slot="column:todo"]');
	const doing = el('[data-kb-slot="column:doing"]');
	const before = doing.getBoundingClientRect().left;
	column('todo').querySelector<HTMLElement>('.kb-fold')!.click();
	await wait(60);
	// Halfway: the place is between the column and the pill, and Doing is on its way left.
	expect(slot.dataset.kbFolding).toBe('');
	const width = slot.getBoundingClientRect().width;
	expect(width).toBeLessThan(120);
	expect(width).toBeGreaterThan(52);
	const midway = doing.getBoundingClientRect().left;
	expect(midway).toBeLessThan(before);
	// What it showed fades out as a copy that nothing can reach or find as a column or a card.
	const copy = slot.querySelector<HTMLElement>('.kb-fold-copy')!;
	expect(copy.inert).toBe(true);
	expect(copy.querySelector('[data-kb-card], [id]')).toBeNull();
	expect(el('.kb-root').querySelectorAll('[data-kb-column="column:todo"]')).toHaveLength(1);
	// The pill is there from the start, with the keys.
	expect(document.activeElement).toBe(column('todo'));
	await wait(500);
	expect(slot.getBoundingClientRect().width).toBe(52);
	// Doing came along: halfway it was between where it stood and where it stands now.
	expect(doing.getBoundingClientRect().left).toBeLessThan(midway);
	expect(slot.dataset.kbFolding).toBeUndefined();
	expect(slot.querySelector('.kb-fold-copy')).toBeNull();
});

test('opened again halfway through folding, a column turns back from where it stands', async () => {
	const { el, column } = await plan();
	el('.kb-root').style.setProperty('--kb-dur-base', '400ms');
	const slot = el('[data-kb-slot="column:todo"]');
	column('todo').querySelector<HTMLElement>('.kb-fold')!.click();
	await wait(100);
	const halfway = slot.getBoundingClientRect().width;
	column('todo').click();
	await wait(20);
	expect(Math.abs(slot.getBoundingClientRect().width - halfway)).toBeLessThan(16);
	await wait(600);
	expect(slot.getBoundingClientRect().width).toBe(120);
	expect([...slot.children].map((child) => child.tagName)).toEqual(['SECTION']);
	expect(slot.dataset.kbFolding).toBeUndefined();
});

test('with less motion asked for, a column folds at once', async () => {
	const real = window.matchMedia;
	window.matchMedia = (query: string) =>
		({ ...real.call(window, query), matches: query.includes('reduce') }) as MediaQueryList;
	try {
		const { el, column } = await plan();
		const slot = el('[data-kb-slot="column:todo"]');
		column('todo').querySelector<HTMLElement>('.kb-fold')!.click();
		await wait(20);
		expect(slot.getBoundingClientRect().width).toBe(52);
		expect(slot.dataset.kbFolding).toBeUndefined();
		expect(slot.querySelector('.kb-fold-copy')).toBeNull();
	} finally {
		window.matchMedia = real;
	}
});

test('a column is as tall as its cards, between the least and the most height set', async () => {
	const { editor, el, column } = await plan();
	el('.kb-root').style.setProperty('--kb-column-min-height', '200px');
	el('.kb-root').style.setProperty('--kb-column-max-height', '300px');
	await wait(20);
	// Doing has one card: it keeps the least height, and the room is its body's.
	expect(column('doing').getBoundingClientRect().height).toBe(200);
	const body = column('doing').querySelector<HTMLElement>('.kb-column-body')!;
	expect(body.getBoundingClientRect().bottom).toBeGreaterThan(
		column('doing').querySelector('[data-kb-card]')!.getBoundingClientRect().bottom + 40
	);
	// To do grows with its cards up to the most, then its cards scroll.
	const short = column('todo').getBoundingClientRect().height;
	for (let i = 0; i < 12; i++) editor.addCard({ column: 'column:todo', title: `more ${i}` });
	await wait(20);
	expect(column('todo').getBoundingClientRect().height).toBeGreaterThan(short);
	expect(column('todo').getBoundingClientRect().height).toBe(300);
	const cards = column('todo').querySelector<HTMLElement>('.kb-column-body')!;
	expect(cards.scrollHeight).toBeGreaterThan(cards.clientHeight);
	// Folded at its most, it still narrows into its pill and leaves nothing behind.
	const slot = el('[data-kb-slot="column:todo"]');
	column('todo').querySelector<HTMLElement>('.kb-fold')!.click();
	await wait(500);
	expect(slot.getBoundingClientRect().width).toBe(52);
	expect(column('todo').getBoundingClientRect().height).toBeLessThan(300);
	expect(slot.dataset.kbFolding).toBeUndefined();
	expect(slot.querySelector('.kb-fold-copy')).toBeNull();
});

test("a folded column's pill is taller by a step for each card, up to the most height", async () => {
	const { editor, el, column } = await plan();
	// With no step set, every pill is as tall as the next, whatever it holds.
	editor.addCard({ column: 'column:done', title: 'e' });
	await wait(20);
	expect(column('done').getBoundingClientRect().height).toBe(132);
	el('.kb-root').style.setProperty('--kb-pill-card-height', '20px');
	el('.kb-root').style.setProperty('--kb-column-max-height', '300px');
	await wait(500);
	expect(column('done').getBoundingClientRect().height).toBe(152);
	// To do folds with its three cards into a taller pill.
	column('todo').querySelector<HTMLElement>('.kb-fold')!.click();
	await wait(500);
	expect(column('todo').getBoundingClientRect().height).toBe(192);
	// A card more grows it by a step, and it grows to it rather than jumping.
	editor.addCard({ column: 'column:todo', title: 'more' });
	await wait(20);
	expect(column('todo').getAnimations().length).toBeGreaterThan(0);
	await wait(500);
	expect(column('todo').getBoundingClientRect().height).toBe(212);
	// Past the most, it grows no more.
	for (let i = 0; i < 12; i++) editor.addCard({ column: 'column:todo', title: `more ${i}` });
	await wait(500);
	expect(column('todo').getBoundingClientRect().height).toBe(300);
});

test('on a board lower than the least height, a column keeps to the board', async () => {
	const { editor, el, column } = await plan();
	el('.kb-root').parentElement!.style.height = '150px';
	el('.kb-root').style.setProperty('--kb-column-min-height', '200px');
	for (let i = 0; i < 12; i++) editor.addCard({ column: 'column:todo', title: `more ${i}` });
	await wait(20);
	// Nothing of a column is cut off below the board: its last card can be scrolled to.
	const board = el('.kb-viewport').getBoundingClientRect();
	for (const name of ['todo', 'doing']) {
		expect(column(name).getBoundingClientRect().bottom).toBeLessThanOrEqual(board.bottom);
	}
	expect(column('doing').getBoundingClientRect().height).toBeLessThan(200);
	// Folded and opened again, it comes back to the same height.
	const before = column('todo').getBoundingClientRect().height;
	column('todo').querySelector<HTMLElement>('.kb-fold')!.click();
	await wait(500);
	el('[data-kb-column="column:todo"]').click();
	await wait(500);
	expect(column('todo').getBoundingClientRect().height).toBe(before);
	expect(el('[data-kb-slot="column:todo"]').dataset.kbFolding).toBeUndefined();
});

test('the caret that folds a column is 44px to touch, though drawn at 36px', async () => {
	const { column } = await plan();
	const fold = column('todo').querySelector<HTMLElement>('.kb-fold')!;
	const box = fold.getBoundingClientRect();
	expect(box.width).toBe(36);
	// 3px past its drawn edge, beside it and above it, a press still finds it.
	const beside = document.elementFromPoint(box.left - 3, box.top + box.height / 2);
	const above = document.elementFromPoint(box.left + box.width / 2, box.top - 3);
	expect(beside?.closest('.kb-fold')).toBe(fold);
	expect(above?.closest('.kb-fold')).toBe(fold);
});

test('a card put down in a folded column leaves the keys on its pill', async () => {
	const { editor, card, column, key } = await plan();
	card('d').focus();
	key(card('d'), 'Enter');
	key(card('d'), 'ArrowRight');
	key(card('d'), 'Enter');
	await wait(20);
	expect(editor.board.cards('column:done').map((c) => c.title)).toEqual(['d']);
	expect(document.activeElement).toBe(column('done'));
});

test('the main entry has the whole engine, and its plugins come with their views', () => {
	for (const name of Object.keys(core)) expect(main, name).toHaveProperty(name);
	expect(core.taskPlugin).not.toHaveProperty('views');
	expect(main.taskPlugin.views).toHaveProperty('task');
	expect(main.defaultPlugins[0]).toBe(main.taskPlugin);
});
