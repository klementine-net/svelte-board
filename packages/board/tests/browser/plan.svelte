<script lang="ts">
	import '../../src/lib/board.css';
	import { Kanban, type Editor } from '../../src/lib/index.ts';

	/*
	 * The board the browser tests work: a small room with narrow columns, so the whole board is
	 * inside the test's window and a pointer can reach every card.
	 */
	let { editor }: { editor: Editor } = $props();
</script>

<div class="room">
	<Kanban {editor} label="Plan" />
</div>

<style>
	.room {
		width: 400px;
		height: 400px;
	}
	.room :global(.kb-root) {
		--kb-column-width: 120px;
		--kb-gap: 8px;
	}
</style>
