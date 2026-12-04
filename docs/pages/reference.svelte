<script lang="ts">
	import { Api } from '#docs';
	// Read from the library's source when the site is built (the manifest's `api`).
	import api from '#api';
</script>

<p>
	Read from the library's source when this site was built, so it says what the code says. An id
	is the whole of it, with its start: <code>column:todo</code>, <code>card:k3x9</code>. A place is
	<code>&#123; column, before? &#125;</code>: a column's id and the id of the card to stand
	before, or the end of the column without it.
</p>

<h2 id="editor">Editor</h2>
<p>
	<code>new Editor(&#123; board?, records?, plugins?, allow? &#125;)</code>. One board as one
	person works on it: the board (its store and history), the card that has the keys and the card
	being carried. What changes is held in signals: <code>.get()</code> reads and is reactive in
	Svelte, <code>.peek()</code> reads without tracking, <code>.set()</code> writes,
	<code>.listen()</code> calls you after a change. From <code>@klementine/svelte-board</code>, and
	from <code>@klementine/svelte-board/core</code> where there is no Svelte.
</p>
<Api of={api.Editor} />

<h2 id="board">Board</h2>
<p>
	<code>new Board(records?)</code>. The document: the columns and cards as records, and the one
	place they are changed. An editor has one (<code>editor.board</code>); a server or a script
	makes its own. A write through the board is not marked in the undo history: the editor does
	that for what a person does, and a script calls <code>history.mark()</code> around its own
	steps.
</p>
<Api of={api.Board} />

<h2 id="components">Components</h2>
<p>
	From <code>@klementine/svelte-board</code>. The classes above also come from
	<code>@klementine/svelte-board/core</code>, the engine alone; the components do not.
</p>
<Api of={api.components} />

<h2 id="more">Kinds, errors, files</h2>
<p>
	<code>CardUtil</code> and the plugin types are shown in
	<a href="../rules/">Rules and kinds of cards</a>, with the error codes.
	<code>checkRecord</code> and <code>parseBoardFile</code> check data that arrived, and are shown
	in <a href="../saving/">Saving and syncing</a>. Each has its documentation comment in the
	source.
</p>
