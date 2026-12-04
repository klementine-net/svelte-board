## Refusing a move

`allow` is asked at every drop, with the card, the place it would go to and the editor. Answer
`false` and the card stays where it was.

```ts
import { Editor } from '@klementine/svelte-board';

const LIMIT = 3;

const editor = new Editor({
	allow: (card, to, editor) =>
		to.column !== 'column:doing' ||
		card.column === 'column:doing' ||
		editor.board.cards('column:doing').length < LIMIT
});
```

The second line lets a card be reordered inside a full column. The rule is asked only at the
drop, never while the card is carried, so it may read whatever it needs.

What happens then: `editor.drop()` answers `'refused'`, nothing is written, nothing lands in
the undo history, and `editor.said` holds `{ type: 'refused', card, to, via }`. The board tells
a screen reader in its own words ("… cannot go to Doing. It stays where it was."). Why it was
refused is the app's to say, where the person looks: listen to `said`.

```ts
editor.said.listen(() => {
	const event = editor.said.peek();
	if (event?.type === 'refused') toast(`Doing holds ${LIMIT} cards.`);
});
```

## A kind of card

A kind is a `CardUtil` for the engine and a view for the screen, named together by a plugin.

```ts
import { CardUtil, type BoardSveltePlugin, type KindCard } from '@klementine/svelte-board';
import DueView from './due-view.svelte';

type DueProps = { due: string };

class DueCardUtil extends CardUtil<DueProps> {
	static override kind = 'due';

	override defaultProps(): DueProps {
		return { due: '' };
	}

	// How the card stands. The board puts it on the card as data-tone.
	override tone(card: KindCard<DueProps>) {
		return card.props.due && card.props.due < today() ? 'late' : undefined;
	}

	// Where it may go. False refuses the drop, like the app's `allow`.
	override canMove(card: KindCard<DueProps>, to: { column: string }) {
		return to.column !== 'column:archive' || card.props.due !== '';
	}
}

export const duePlugin: BoardSveltePlugin = {
	name: 'due',
	cards: [DueCardUtil],
	views: { due: DueView }
};
```

The view gets the card as its kind sees it and the editor, and draws inside the card:

```svelte
<script lang="ts">
	import type { CardViewProps } from '@klementine/svelte-board';

	let { card, editor }: CardViewProps<{ due: string }> = $props();
</script>

<span class="kb-card-title">{card.title}</span>
<input
	type="date"
	value={card.props.due}
	onchange={(event) => editor.setProps(card.id, { due: event.currentTarget.value })}
/>
```

A button, a link or a field in a view takes a press itself, and so does anything with
`data-kb-press`; a press anywhere else on the card picks it up.

Hand the plugins to the editor. The library's own come first if you want to keep them:

```ts
import { defaultPlugins, Editor } from '@klementine/svelte-board';

const editor = new Editor({ plugins: [...defaultPlugins, duePlugin] });
editor.addCard({ column: 'column:todo', title: 'Send the invoice', kind: 'due' });
```

## Settings are checked

`checkProps` is where a kind takes in settings that arrived from a file, a script or another
app. Take only what the kind holds and throw for what it cannot:

```ts
override checkProps(props: KindProps): DueProps {
	if (props.due !== undefined && typeof props.due !== 'string') {
		throw new BoardError('bad_props', 'a due date is text, as 2026-12-24');
	}
	return { due: props.due ?? '' };
}
```

A card whose kind this editor does not know, or whose settings its kind refuses, is drawn as a
plain card with its title. Its record is kept as it is: an app without the kind still shows a
right board.

## Errors

What the engine refuses is a `BoardError` with a `code`. Branch on the code; the message is for
a log and may change.

| Code             | When                                                        |
| ---------------- | ----------------------------------------------------------- |
| `unknown_column` | no column has this id                                       |
| `unknown_card`   | no card has this id                                         |
| `duplicate_id`   | a record with this id is already on the board               |
| `bad_text`       | a name or a title is empty, or longer than the board holds  |
| `bad_props`      | a card's settings are not ones its kind holds               |
| `bad_file`       | what was read is not a board file, or is of a newer version |
