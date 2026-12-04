<script lang="ts">
	import '@klementine/svelte-board/board.css';
	import './live-board.css';
	import { Kanban, type Editor } from '@klementine/svelte-board';

	/**
	 * LiveBoard: a real board set into a page, in the page's colours. Give it a height. `none`
	 * is what it says while it has no column.
	 */
	let {
		editor,
		label,
		none = 'No columns yet.',
		class: className
	}: {
		editor: Editor;
		label: string;
		none?: string;
		class?: string;
	} = $props();
</script>

<div class={['live-board', className]}>
	<Kanban {editor} {label}>
		{#snippet empty()}
			<p class="live-board-none">{none}</p>
		{/snippet}
	</Kanban>
</div>
