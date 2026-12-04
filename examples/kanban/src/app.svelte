<script lang="ts">
	import { Editor, Kanban, type ColumnRecord } from '@klementine/svelte-board';

	/*
	 * A small planner on svelte-board. The library is the board and its engine; everything else
	 * here is the app's: the starting cards, the rule that Doing holds three, undo and redo
	 * buttons, the field that adds a card, and keeping the board in the browser.
	 */

	const KEY = 'svelte-board-example';
	const LIMIT = 3;

	const editor = new Editor({
		// The app's rule, asked at every drop: Doing takes a card only while it has room.
		allow: (card, to, editor) =>
			to.column !== 'column:doing' ||
			card.column === 'column:doing' ||
			editor.board.cards('column:doing').length < LIMIT
	});

	function start() {
		editor.addColumn({ id: 'column:later', name: 'Later', folded: true });
		editor.addColumn({ id: 'column:todo', name: 'To do' });
		editor.addColumn({ id: 'column:doing', name: 'Doing' });
		editor.addColumn({ id: 'column:done', name: 'Done' });
		const cards: [string, string, boolean?][] = [
			['later', 'Write the changelog'],
			['later', 'A page for every kind of card'],
			['todo', 'Drag a card with a finger'],
			['todo', 'Move one with the arrow keys'],
			['todo', 'Fold a column into its pill'],
			['todo', 'Try to put a fourth card into Doing'],
			['doing', 'Read the README'],
			['doing', 'Add a card below'],
			['done', 'Install the package', true]
		];
		for (const [column, title, done] of cards) {
			editor.addCard({ column: `column:${column}`, title, kind: 'task', props: { done } });
		}
		editor.history.clear();
	}

	// The board is kept in the browser: read once, written after every change.
	try {
		const saved = localStorage.getItem(KEY);
		if (saved) editor.load(JSON.parse(saved));
		else start();
	} catch {
		start();
	}
	editor.store.listen(() => localStorage.setItem(KEY, JSON.stringify(editor.toFile())));

	let drafts = $state<Record<string, string>>({});

	function add(event: SubmitEvent, column: ColumnRecord) {
		event.preventDefault();
		const title = (drafts[column.id] ?? '').trim();
		if (!title) return;
		editor.addCard({ column: column.id, title, kind: 'task' });
		drafts[column.id] = '';
	}

	function reset() {
		for (const column of editor.board.columns()) editor.removeColumn(column.id);
		start();
	}
</script>

<main class="plan">
	<div class="plan-bar">
		<h1>svelte-board</h1>
		<button
			class="plan-button"
			disabled={!editor.history.canUndo.get()}
			onclick={() => editor.undo()}
		>
			Undo
		</button>
		<button
			class="plan-button"
			disabled={!editor.history.canRedo.get()}
			onclick={() => editor.redo()}
		>
			Redo
		</button>
		<button class="plan-button" onclick={reset}>Start again</button>
	</div>
	<p class="plan-note">
		Drag a card, or focus one and press Space, then the arrow keys. Doing holds {LIMIT} cards: that rule
		is this app's, not the board's.
	</p>
	<div class="plan-board">
		<Kanban {editor} label="Plan" scheme="auto">
			{#snippet empty()}
				<p>No columns yet. Start again brings the first ones back.</p>
			{/snippet}
			{#snippet footer(column)}
				<form class="plan-add" onsubmit={(event) => add(event, column)}>
					<input
						bind:value={drafts[column.id]}
						aria-label="A new card in {column.name}"
						placeholder="Add a card"
					/>
					<button class="plan-button" type="submit">Add</button>
				</form>
			{/snippet}
		</Kanban>
	</div>
</main>
