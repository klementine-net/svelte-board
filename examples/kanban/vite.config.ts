import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

/* The kanban example of svelte-board (`pnpm dev` at the repo root). */
export default defineConfig({
	root: import.meta.dirname,
	server: { port: 5197, strictPort: true },
	plugins: [svelte({ compilerOptions: { runes: true } })]
});
