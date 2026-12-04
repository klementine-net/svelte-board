/*
 * The package as an app's bundler sees it. Under Node (`pnpm test`).
 *
 * The engine's signals reach Svelte through svelte/reactive.ts, a file imported for what it
 * does, not for what it exports. The package says so (`sideEffects`), but that keeps the file
 * only where something a built app uses imports it: the import in the package's entry alone is
 * dropped when an app is built, and the board is then drawn once and never again (0.1.1).
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the board itself imports the bridge to Svelte, and the package keeps that file', () => {
	assert.match(read('src/lib/svelte/kanban.svelte'), /^\timport '\.\/reactive\.ts';$/m);
	assert.match(read('src/lib/index.ts'), /^import '\.\/svelte\/reactive\.ts';$/m);
	const { sideEffects } = JSON.parse(read('package.json')) as { sideEffects: string[] };
	assert.ok(sideEffects.includes('./dist/svelte/reactive.js'));
});
