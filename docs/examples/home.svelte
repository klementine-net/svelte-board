<script lang="ts">
	import './home.css';
	import LiveBoard from './live-board.svelte';
	import { homeBoard } from './home-board.ts';

	/* The board on the home page: a small plan to move cards on. */
	const editor = homeBoard();
</script>

<div class="mx-(--site-margin) md:mx-0">
	<LiveBoard
		{editor}
		label="A board to try svelte-board on"
		class="home-board h-[25rem] md:h-[27rem]"
	/>
</div>
