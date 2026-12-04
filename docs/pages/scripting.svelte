<script lang="ts">
	import { Editor } from '@klementine/svelte-board';
	import { Runner } from '#docs';
	import LiveBoard from '../examples/live-board.svelte';
	// Each example is run by its button, and shown as the very file that runs.
	import add from '../examples/scripts/add.ts';
	import addCode from '../examples/scripts/add.ts?highlight';
	import fold from '../examples/scripts/fold.ts';
	import foldCode from '../examples/scripts/fold.ts?highlight';
	import keys from '../examples/scripts/keys.ts';
	import keysCode from '../examples/scripts/keys.ts?highlight';
	import move from '../examples/scripts/move.ts';
	import moveCode from '../examples/scripts/move.ts?highlight';
	import read from '../examples/scripts/read.ts';
	import readCode from '../examples/scripts/read.ts?highlight';
	import tick from '../examples/scripts/tick.ts';
	import tickCode from '../examples/scripts/tick.ts?highlight';
	import undo from '../examples/scripts/undo.ts';
	import undoCode from '../examples/scripts/undo.ts?highlight';

	// An empty board for the examples to work on.
	const editor = new Editor();
</script>

<p>
	The editor has a method for everything a person does on the board, and the board uses the same
	methods. So what you can do with the pointer and the keys, a script can do too: fill a board
	from your data, react to a button outside it, or test your own controls without a browser.
</p>

<!-- The board stays in view while the examples scroll under it; the paper above and below it
     keeps what scrolls from showing at its edges. -->
<div class="not-prose sticky top-(--site-header) z-10 my-6 bg-paper py-2 md:py-4">
	<LiveBoard
		{editor}
		label="A board for the examples on this page"
		none="An empty board. Run the first example."
		class="h-64 md:h-72"
	/>
</div>

<h2>Columns and cards</h2>
<p>
	<code>addColumn</code> and <code>addCard</code> answer the record they made. An id of your own
	starts with <code>column:</code> or <code>card:</code>; without one, the editor makes it. Run
	it, and the board above fills.
</p>
<Runner code={addCode} run={() => add(editor)} />

<h2>Move a card</h2>
<p>
	A move is <code>pickUp</code>, then <code>carryTo</code> a place, then <code>drop</code>. A
	place is a column and the card to stand before; without <code>before</code> it is the end of
	the column. <code>drop</code> answers how it ended: <code>drop</code>, <code>refused</code> or
	<code>cancel</code>.
</p>
<Runner code={moveCode} run={() => move(editor)} />

<h2>Do what the keys do</h2>
<p>
	<code>key</code> is what the board calls for a key on a card. Enter picks the card up, an arrow
	moves where it would land, Enter puts it down. What happened last is in
	<code>editor.said</code>.
</p>
<Runner code={keysCode} run={() => keys(editor)} />

<h2>Change cards</h2>
<p>
	A card's settings belong to its kind. <code>editor.setProps</code> changes them as one step;
	here several cards change together, so the script writes to the board and marks the history
	itself.
</p>
<Runner code={tickCode} run={() => tick(editor)} />

<h2>Fold a column</h2>
<p>A folded column keeps its cards and shows its count. A card can still be dropped on it.</p>
<Runner code={foldCode} run={() => fold(editor)} />

<h2>Read the board</h2>
<p>
	<code>editor.board.columns()</code> and <code>editor.board.cards(column)</code> are the lists
	in their order. The whole board is a list of plain records: this is what is saved, sent to
	others and written to a file.
</p>
<Runner code={readCode} run={() => read(editor)} />

<h2>Undo</h2>
<p>Everything done through the editor is one step.</p>
<Runner code={undoCode} run={() => undo(editor)} />

<h2>Listen</h2>
<p>
	<code>editor.store.listen</code> calls you after every change with the diff and where it came
	from. Saving and syncing are built this way, and so is the undo history.
</p>
<pre class="code"><code
		>{`const stop = editor.store.listen((diff, source) => {
	if (source === 'user') send(diff);
});`}</code
	></pre>
<p>
	The card that has the keys, the card being carried and what was last said are signals with a
	<code>listen</code> of their own: <code>editor.carrying.listen(() =&gt; …)</code>.
</p>

<h2>Without Svelte</h2>
<p>
	A script under Node or a server has no screen. It takes the editor from
	<code>@klementine/svelte-board/core</code>, the engine alone, and calls the same methods.
</p>
<pre class="code"><code
		>{`import { Editor } from '@klementine/svelte-board/core';

const editor = new Editor();
const todo = editor.addColumn({ name: 'To do' });
const done = editor.addColumn({ name: 'Done' });
const card = editor.addCard({ column: todo.id, title: 'Ship it' });

editor.pickUp(card.id, 'keyboard');
editor.step('right');
editor.drop(); // 'drop'
editor.board.cards(done.id).length; // 1`}</code
	></pre>
<p>
	The methods are listed, with what each does, in the <a href="../reference/">API reference</a>.
</p>
