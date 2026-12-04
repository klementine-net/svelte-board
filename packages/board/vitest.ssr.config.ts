/*
 * The server tests (`pnpm test:ssr`): the Svelte layer rendered to HTML under Node, as a
 * SvelteKit app renders a page before it reaches a browser. No `window`, no `document`.
 */

import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [svelte()],
	test: { include: ['tests/ssr/*.test.ts'], environment: 'node' }
});
