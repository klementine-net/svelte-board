/*
 * A board as records, and the one place they are changed. A board is columns side by side and
 * cards in them. A column has a name, a place among the columns and may be folded; a card has
 * a title, the column it is in and a place among that column's cards. The order of both is an
 * index (store.ts), so a move writes one record.
 *
 * A card may have a kind (`kind`, with the kind's settings in `props`): a task with a tick, one
 * of an app's own. A kind says how the card is drawn and where it may go (card-util.ts). The
 * board keeps a kind as data and knows no kind by name.
 *
 * The records live in a store: every write here is a write to it, announced as a diff, and the
 * history beside it undoes what this user did. Saving and syncing a board is listening to
 * `board.store`; what arrives from elsewhere is put into it as `remote`.
 */

import { BoardError } from './errors.ts';
import { atom, byIndex, History, indexBetween, indexesAbove, Store } from './store.ts';

/** The version of the record shapes below; kept with every board file. */
export const BOARD_VERSION = 1;

/** How many characters a column's name and a card's title hold at most. */
export const MAX_NAME = 120;
export const MAX_TITLE = 500;

/** A kind's settings on a card: plain data, whatever the kind keeps. */
export type KindProps = Record<string, unknown>;

export type ColumnRecord = {
	/** `column:` and a name of its own (`column:today`). */
	id: string;
	type: 'column';
	name: string;
	/** Its place among the columns. */
	index: string;
	/** Shown as a pill with its count instead of its cards. Left out when open. */
	folded?: true;
};

export type CardRecord = {
	/** `card:` and a name of its own. */
	id: string;
	type: 'card';
	/** The id of the column it is in. */
	column: string;
	/** Its place among that column's cards. */
	index: string;
	title: string;
	/** Which CardUtil owns it. Left out for a plain card. */
	kind?: string;
	props?: KindProps;
};

export type BoardRecord = ColumnRecord | CardRecord;

/**
 * A place for a card: a column, and the card it comes to stand before. Without `before`, the
 * end of the column.
 */
export type Place = { column: string; before?: string };

export const columnId = (name: string) => `column:${name}`;
export const cardId = (name: string) => `card:${name}`;

const fresh = () => globalThis.crypto.randomUUID().slice(0, 8);

function checkText(text: unknown, max: number, what: string): string {
	if (typeof text !== 'string' || !text.trim() || text.length > max) {
		throw new BoardError('bad_text', `${what} must be 1 to ${max} characters`);
	}
	return text;
}

/** A record that arrived (from a file, a script, another app), checked. Throws `bad_file`. */
export function checkRecord(data: unknown): BoardRecord {
	const bad = (why: string) => new BoardError('bad_file', `not a board record: ${why}`);
	if (typeof data !== 'object' || data === null) throw bad('not an object');
	const r = data as Record<string, unknown>;
	if (typeof r.id !== 'string' || typeof r.index !== 'string') throw bad('id or index missing');
	if (r.type === 'column') {
		if (!r.id.startsWith('column:')) throw bad(`a column's id starts with column: (${r.id})`);
		if (typeof r.name !== 'string' || !r.name || r.name.length > MAX_NAME) throw bad('name');
		const column: ColumnRecord = { id: r.id, type: 'column', name: r.name, index: r.index };
		if (r.folded === true) column.folded = true;
		return column;
	}
	if (r.type === 'card') {
		if (!r.id.startsWith('card:')) throw bad(`a card's id starts with card: (${r.id})`);
		if (typeof r.column !== 'string') throw bad('column');
		if (typeof r.title !== 'string' || !r.title || r.title.length > MAX_TITLE) throw bad('title');
		const card: CardRecord = {
			id: r.id,
			type: 'card',
			column: r.column,
			index: r.index,
			title: r.title
		};
		if (typeof r.kind === 'string') {
			card.kind = r.kind;
			if (typeof r.props === 'object' && r.props !== null) card.props = r.props as KindProps;
		}
		return card;
	}
	throw bad(`type ${String(r.type)}`);
}

type Read = { columns: ColumnRecord[]; cards: Map<string, CardRecord[]> };

export class Board {
	readonly store: Store<BoardRecord>;
	readonly history: History<BoardRecord>;
	/** Bumped with every change: a reader of the lists below follows this one signal. */
	readonly version = atom(0);

	#read: Read | null = null;

	constructor(records: BoardRecord[] = []) {
		this.store = new Store<BoardRecord>(records);
		this.history = new History(this.store);
		this.store.listen(() => {
			this.#read = null;
			this.version.update((n) => n + 1);
		});
	}

	// Every write of the board's own: the lists are stale from here, also inside a transaction,
	// where the store has not announced anything yet.
	#put(records: BoardRecord[]) {
		this.#read = null;
		this.store.put(records);
	}

	#remove(ids: string[]) {
		this.#read = null;
		this.store.remove(ids);
	}

	// The lists, worked out once per change.
	#lists(): Read {
		this.version.get();
		if (this.#read) return this.#read;
		const columns: ColumnRecord[] = [];
		const cards = new Map<string, CardRecord[]>();
		for (const record of this.store.snapshot()) {
			if (record.type === 'column') columns.push(record);
			else {
				const list = cards.get(record.column);
				if (list) list.push(record);
				else cards.set(record.column, [record]);
			}
		}
		columns.sort(byIndex);
		for (const list of cards.values()) list.sort(byIndex);
		return (this.#read = { columns, cards });
	}

	/** The columns, first to last. */
	columns(): ColumnRecord[] {
		return this.#lists().columns;
	}

	/** A column's cards, top to bottom. */
	cards(column: string): CardRecord[] {
		return this.#lists().cards.get(column) ?? [];
	}

	column(id: string): ColumnRecord | undefined {
		const record = this.store.get(id);
		return record?.type === 'column' ? record : undefined;
	}

	card(id: string): CardRecord | undefined {
		const record = this.store.get(id);
		return record?.type === 'card' ? record : undefined;
	}

	/** Where a card is: its column and the card after it. */
	placeOf(id: string): Place {
		const card = this.#card(id);
		const list = this.cards(card.column);
		const next = list[list.indexOf(card) + 1];
		return next ? { column: card.column, before: next.id } : { column: card.column };
	}

	#column(id: string): ColumnRecord {
		const column = this.column(id);
		if (!column) throw new BoardError('unknown_column', `no column ${id}`);
		return column;
	}

	#card(id: string): CardRecord {
		const card = this.card(id);
		if (!card) throw new BoardError('unknown_card', `no card ${id}`);
		return card;
	}

	#free(id: string) {
		if (this.store.has(id)) {
			throw new BoardError('duplicate_id', `${id} is already on the board`);
		}
	}

	/**
	 * An index for standing before `before` among `siblings` (at the end without it, or where it
	 * is not among them). Where two neighbours have the same index (two people made it at the
	 * same moment), the siblings are numbered afresh first.
	 */
	#indexAt<R extends BoardRecord>(siblings: R[], before: string | undefined): string {
		const found = before === undefined ? -1 : siblings.findIndex((r) => r.id === before);
		const at = found === -1 ? siblings.length : found;
		let below = siblings[at - 1]?.index;
		let above = siblings[at]?.index;
		if (below !== undefined && above !== undefined && below >= above) {
			const indexes = indexesAbove(undefined, siblings.length);
			this.#put(siblings.map((r, i) => ({ ...r, index: indexes[i] })));
			below = indexes[at - 1];
			above = indexes[at];
		}
		return indexBetween(below, above);
	}

	/** Adds a column before `before` (a column's id), or at the end. */
	addColumn(
		column: { id?: string; name: string; folded?: boolean },
		before?: string
	): ColumnRecord {
		const id = column.id ?? columnId(fresh());
		this.#free(id);
		let record!: ColumnRecord;
		this.store.transact(() => {
			record = {
				id,
				type: 'column',
				name: checkText(column.name, MAX_NAME, 'a column name'),
				index: this.#indexAt(this.columns(), before)
			};
			if (column.folded) record.folded = true;
			this.#put([record]);
		});
		return record;
	}

	renameColumn(id: string, name: string) {
		const column = this.#column(id);
		this.#put([{ ...column, name: checkText(name, MAX_NAME, 'a column name') }]);
	}

	/** Folds a column into its pill, or opens it. */
	setFolded(id: string, folded: boolean) {
		const { folded: was, ...column } = this.#column(id);
		if (!!was === folded) return;
		this.#put([folded ? { ...column, folded: true } : column]);
	}

	/** Moves a column before `before`, or to the end. */
	moveColumn(id: string, before?: string) {
		const column = this.#column(id);
		if (before === id) return;
		this.store.transact(() => {
			const others = this.columns().filter((c) => c.id !== id);
			this.#put([{ ...column, index: this.#indexAt(others, before) }]);
		});
	}

	/** Removes a column and the cards in it. */
	removeColumn(id: string) {
		this.#column(id);
		this.#remove([id, ...this.cards(id).map((card) => card.id)]);
	}

	/** Adds a card at `before` in its column, or at the column's end. */
	addCard(
		card: { id?: string; column: string; title: string; kind?: string; props?: KindProps },
		before?: string
	): CardRecord {
		const id = card.id ?? cardId(fresh());
		this.#free(id);
		this.#column(card.column);
		let record!: CardRecord;
		this.store.transact(() => {
			record = {
				id,
				type: 'card',
				column: card.column,
				index: this.#indexAt(this.cards(card.column), before),
				title: checkText(card.title, MAX_TITLE, 'a card title')
			};
			if (card.kind !== undefined) {
				record.kind = card.kind;
				if (card.props) record.props = card.props;
			}
			this.#put([record]);
		});
		return record;
	}

	setTitle(id: string, title: string) {
		const card = this.#card(id);
		this.#put([{ ...card, title: checkText(title, MAX_TITLE, 'a card title') }]);
	}

	/** Gives a card a kind with its settings, or none (a plain card). */
	setKind(id: string, kind: string | undefined, props?: KindProps) {
		const was = this.#card(id);
		const card: CardRecord = {
			id: was.id,
			type: 'card',
			column: was.column,
			index: was.index,
			title: was.title
		};
		if (kind !== undefined) {
			card.kind = kind;
			if (props) card.props = props;
		}
		this.#put([card]);
	}

	/**
	 * Moves a card to a place. True when it moved; false when it already stood there (nothing is
	 * written then, and nothing lands in the history).
	 */
	moveCard(id: string, to: Place): boolean {
		const card = this.#card(id);
		this.#column(to.column);
		const home = this.placeOf(id);
		if (to.before === id) return false;
		if (to.column === home.column && to.before === home.before) return false;
		this.store.transact(() => {
			const others = this.cards(to.column).filter((c) => c.id !== id);
			this.#put([{ ...card, column: to.column, index: this.#indexAt(others, to.before) }]);
		});
		return true;
	}

	removeCard(id: string) {
		this.#card(id);
		this.#remove([id]);
	}

	/** Every record as plain data, to save. */
	snapshot(): BoardRecord[] {
		return this.store.snapshot();
	}
}
