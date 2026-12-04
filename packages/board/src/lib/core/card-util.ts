/*
 * A CardUtil is everything the engine needs to know about one kind of card: the settings a
 * card of that kind has, where it may go, how it stands. It holds no card; the editor hands it
 * the card each time. How a card of the kind looks is not here: the renderer pairs each kind
 * with a view (see svelte/plugin.ts), so the engine runs without a UI.
 *
 * A new kind of card is a subclass, registered through a plugin. The library's own kinds
 * (cards/) are written the same way.
 */

import type { Editor } from './editor.ts';
import type { CardRecord, KindProps, Place } from './model.ts';

/** A card as its kind sees it: the record, with the kind's settings as the util checked them. */
export type KindCard<Props = KindProps> = Omit<CardRecord, 'kind' | 'props'> & {
	kind: string;
	props: Props;
};

export interface CardUtilConstructor {
	// `any` so a util's own settings type is a CardUtil without a cast.
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	new (editor: Editor): CardUtil<any>;
	kind: string;
}

/** What a plugin brings to the engine: kinds of cards. */
export interface BoardPlugin {
	name: string;
	cards?: CardUtilConstructor[];
}

// A kind without settings has none to name; `object` lets a kind's own type stand in.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export abstract class CardUtil<Props extends object = {}> {
	/** The `kind` of the cards this util owns, as their records say it. */
	static kind: string;

	readonly editor: Editor;

	constructor(editor: Editor) {
		this.editor = editor;
	}

	/** The settings of a new card of this kind. A kind without settings leaves this out. */
	defaultProps(): Props {
		return {} as Props;
	}

	/**
	 * A card's settings, checked: what comes back is what the card keeps and what the kind's view
	 * gets. `props` are data that arrived (from a script, a file, another app): take from them
	 * only what the kind holds, and throw for what it cannot. As written here, whatever is given
	 * is laid over the defaults.
	 */
	checkProps(props: KindProps): Props {
		return { ...this.defaultProps(), ...props } as Props;
	}

	/**
	 * Whether a card of this kind may be put down at `to`. False refuses the move: the card
	 * stays where it was and the editor says `refused`. The app's own rules (a limit on a column)
	 * are the editor's `allow` option; both must agree.
	 */
	canMove(_card: KindCard<Props>, _to: Place): boolean {
		return true;
	}

	/**
	 * A name for how the card stands, worked out from what it holds: `done` for a ticked task,
	 * `late` for a date gone by, whatever the kind tells apart. The renderer puts it on the card
	 * (`data-tone`), and the stylesheet colours by it. Undefined for a card that stands as usual.
	 */
	tone(_card: KindCard<Props>): string | undefined {
		return undefined;
	}
}
