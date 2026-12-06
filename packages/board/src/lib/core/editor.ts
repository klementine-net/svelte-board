/*
 * The editor: one board as one person works on it. It owns the board (its store and history),
 * the card that has the keys and the card being carried, and has a method for everything a
 * person does on a board. A renderer reads from it and tells it what happened (a key, a card
 * picked up, the place under the pointer); a script or a test calls the same methods, with no
 * screen at all.
 *
 * Moving a card is one interaction with three ends, whether by pointer or by keys: `pickUp`,
 * then `carryTo` or `step` as often as wanted, then `drop` or `cancel`. Nothing is written
 * until the drop, and a drop is one undo step. Each step of it is announced in `said`, for a
 * renderer to put into words.
 *
 * What changes is held in signals (`focus`, `carrying`, `said`, `peers`): `.get()` reads and is reactive
 * where a renderer tracks reads, `.peek()` reads without tracking, `.set()` writes.
 *
 * Kinds of cards come with plugins (card-util.ts): the editor keeps one util per kind and asks
 * it, and never names a kind itself.
 */

import { defaultPlugins } from '../cards/index.ts';
import type { BoardPlugin, CardUtil, KindCard } from './card-util.ts';
import { BoardError } from './errors.ts';
import {
	Board,
	BOARD_VERSION,
	checkRecord,
	type BoardRecord,
	type CardRecord,
	type ColumnRecord,
	type KindProps,
	type Place
} from './model.ts';
import { atom, type History, type Store } from './store.ts';

/** How a card is carried, mutually exclusive: dragged with a pointer, or moved with the keys. */
export type CarryVia = 'pointer' | 'keyboard';

/**
 * A card being carried: which, where it was picked up, and where it would land if it were let
 * go now (`null`: nowhere new, it would stay where it was).
 */
export type Carry = { card: string; from: Place; to: Place | null; via: CarryVia };

/**
 * What happened to a carried card, mutually exclusive and exhaustive over a carry's life.
 * - `pickup`: a card was picked up
 * - `over`: where it would land changed (`to: null`: back where it was, or over nothing)
 * - `drop`: it was put down at `to` and moved there
 * - `refused`: it was put down at `to`, and its kind or the app said no: it stays where it was
 * - `cancel`: it was put back (Escape, or let go over no new place)
 */
export type BoardEvent =
	| { type: 'pickup'; card: string; from: Place; via: CarryVia }
	| { type: 'over'; card: string; to: Place | null; via: CarryVia }
	| { type: 'drop'; card: string; from: Place; to: Place; via: CarryVia }
	| { type: 'refused'; card: string; to: Place; via: CarryVia }
	| { type: 'cancel'; card: string; via: CarryVia };

/** How a carry ended. */
export type DropOutcome = 'drop' | 'refused' | 'cancel';

export type Direction = 'left' | 'right' | 'up' | 'down';

/**
 * A key as the editor reads it: its name as a browser gives it (`ArrowDown`, `Enter`, `z`) and
 * what was held with it.
 */
export type KeyInfo = {
	key: string;
	shift?: boolean;
	/** Ctrl, or ⌘ on a Mac. */
	mod?: boolean;
};

/**
 * A card as it is drawn. One of a kind this editor knows has `kind` and `props` (the kind's
 * settings as its util checked them) and, where the kind says so, a `tone`. One of a kind no
 * plugin here brought, or whose settings its kind does not hold, has neither and is drawn as a
 * plain card.
 */
export type DrawnCard = {
	card: CardRecord;
	kind?: string;
	props?: KindProps;
	tone?: string;
};

/**
 * Someone else on the board: the card they are on. Where the others are is the app's to know
 * (its presence, over its own connection): it sets `editor.peers`.
 */
export type Peer = {
	/** Who: the same for one person as long as they are here. */
	id: string;
	/** The card they are on. */
	card: string;
	/** Their colour, as CSS (`#2e9455`, `var(--my-green)`): the ring, the flag's words. */
	color: string;
	/** The ground of their flag, as CSS. A light mix of `color` when left out. */
	wash?: string;
	/** What their flag says: their name, or that they are writing. */
	label: string;
	/** True while they type on their card: the flag stays instead of fading. */
	writing?: boolean;
};

/** A board as it is saved: its records, and the version of their shape. */
export type DocumentFile = { version: number; records: BoardRecord[] };

export type EditorOptions = {
	/** The board to work on. Without it, a new one from `records`. */
	board?: Board;
	records?: BoardRecord[];
	/** The kinds of cards. Without it, the library's own. */
	plugins?: BoardPlugin[];
	/**
	 * The app's rule for a move: false refuses it (a limit on a column, a column that takes no
	 * card back). Asked at the drop, after the card's kind.
	 */
	allow?: (card: CardRecord, to: Place, editor: Editor) => boolean;
};

/** A util as the editor keeps it: of whatever kind, with whatever settings. */
type AnyUtil = CardUtil<object>;

const ARROWS: Record<string, Direction> = {
	ArrowLeft: 'left',
	ArrowRight: 'right',
	ArrowUp: 'up',
	ArrowDown: 'down'
};

export class Editor {
	readonly board: Board;
	readonly plugins: BoardPlugin[];

	/** The card that has the keys, or `null`. */
	readonly focus = atom<string | null>(null);
	/** The card being carried, or `null`. Written whole, never mutated. */
	readonly carrying = atom<Carry | null>(null);
	/** The last thing that happened to a carried card. */
	readonly said = atom<BoardEvent | null>(null);
	/** The others on the board, as the app tells it. Written whole, never mutated. */
	readonly peers = atom<readonly Peer[]>([]);

	#utils = new Map<string, AnyUtil>();
	#allow: EditorOptions['allow'];

	constructor(options: EditorOptions = {}) {
		this.board = options.board ?? new Board(options.records);
		this.plugins = options.plugins ?? defaultPlugins;
		this.#allow = options.allow;
		for (const plugin of this.plugins) {
			for (const Util of plugin.cards ?? []) {
				if (this.#utils.has(Util.kind)) {
					throw new BoardError('duplicate_id', `the kind ${Util.kind} is registered twice`);
				}
				this.#utils.set(Util.kind, new Util(this));
			}
		}
	}

	get store(): Store<BoardRecord> {
		return this.board.store;
	}

	get history(): History<BoardRecord> {
		return this.board.history;
	}

	/** The util of a kind, or undefined for a kind no plugin brought. */
	util(kind: string): AnyUtil | undefined {
		return this.#utils.get(kind);
	}

	// A card as its kind sees it, or undefined: a plain card, an unknown kind, settings the kind
	// does not hold.
	#kindCard(card: CardRecord): { util: AnyUtil; card: KindCard<object> } | undefined {
		if (card.kind === undefined) return undefined;
		const util = this.#utils.get(card.kind);
		if (!util) return undefined;
		try {
			const { props, ...rest } = card;
			return { util, card: { ...rest, kind: card.kind, props: util.checkProps(props ?? {}) } };
		} catch {
			return undefined;
		}
	}

	/** A column's cards as they are drawn, top to bottom. */
	drawn(column: string): DrawnCard[] {
		return this.board.cards(column).map((card) => {
			const kind = this.#kindCard(card);
			if (!kind) return { card };
			const tone = kind.util.tone(kind.card);
			return {
				card,
				kind: kind.card.kind,
				props: kind.card.props as KindProps,
				...(tone ? { tone } : {})
			};
		});
	}

	// ── one action, one undo step ──
	#act<T>(fn: () => T): T {
		this.history.mark();
		try {
			return fn();
		} finally {
			this.history.mark();
		}
	}

	addColumn(column: { id?: string; name: string; folded?: boolean }, before?: string) {
		return this.#act(() => this.board.addColumn(column, before));
	}

	renameColumn(id: string, name: string) {
		this.#act(() => this.board.renameColumn(id, name));
	}

	moveColumn(id: string, before?: string) {
		this.#act(() => this.board.moveColumn(id, before));
	}

	removeColumn(id: string) {
		const focus = this.focus.peek();
		if (focus && this.board.card(focus)?.column === id) this.focus.set(null);
		this.#act(() => this.board.removeColumn(id));
	}

	/** Folds a column into its pill. A card in it gives up the keys. */
	fold(id: string) {
		const focus = this.focus.peek();
		if (focus && this.board.card(focus)?.column === id) this.focus.set(null);
		this.#act(() => this.board.setFolded(id, true));
	}

	open(id: string) {
		this.#act(() => this.board.setFolded(id, false));
	}

	/** Adds a card; its kind's settings are checked (`bad_props` where the kind refuses them). */
	addCard(
		card: { id?: string; column: string; title: string; kind?: string; props?: KindProps },
		before?: string
	): CardRecord {
		const util = card.kind === undefined ? undefined : this.#utils.get(card.kind);
		const props = util ? (util.checkProps(card.props ?? {}) as KindProps) : card.props;
		return this.#act(() => this.board.addCard({ ...card, props }, before));
	}

	setTitle(id: string, title: string) {
		this.#act(() => this.board.setTitle(id, title));
	}

	/** Gives a card a kind (its settings checked), or none. */
	setKind(id: string, kind: string | undefined, props: KindProps = {}) {
		const util = kind === undefined ? undefined : this.#utils.get(kind);
		const checked = util ? (util.checkProps(props) as KindProps) : props;
		this.#act(() => this.board.setKind(id, kind, checked));
	}

	/** Changes some of a card's settings; the kind checks the whole. */
	setProps(id: string, patch: KindProps) {
		const card = this.board.card(id);
		if (!card) throw new BoardError('unknown_card', `no card ${id}`);
		if (card.kind === undefined) throw new BoardError('bad_props', 'a plain card has no settings');
		this.setKind(id, card.kind, { ...card.props, ...patch });
	}

	/** Removes a card. The keys go to the card after it, else the one before. */
	removeCard(id: string) {
		const card = this.board.card(id);
		if (!card) throw new BoardError('unknown_card', `no card ${id}`);
		if (this.carrying.peek()?.card === id) this.cancel();
		if (this.focus.peek() === id) {
			const list = this.board.cards(card.column);
			const at = list.indexOf(card);
			this.focus.set((list[at + 1] ?? list[at - 1])?.id ?? null);
		}
		this.#act(() => this.board.removeCard(id));
	}

	undo() {
		this.history.undo();
		this.#keepFocus();
	}

	redo() {
		this.history.redo();
		this.#keepFocus();
	}

	// After an undo: the keys cannot stay on a card that is gone or folded away.
	#keepFocus() {
		const focus = this.focus.peek();
		if (!focus) return;
		const card = this.board.card(focus);
		if (!card || this.board.column(card.column)?.folded) this.focus.set(null);
	}

	// ── carrying a card ──
	#say(event: BoardEvent) {
		this.said.set(event);
	}

	// A column's cards without the one being carried: what a place's `before` is counted in.
	#others(column: string, card: string): CardRecord[] {
		return this.board.cards(column).filter((c) => c.id !== card);
	}

	// Whether `place` is where the carried card already stands.
	#isHome(carry: Carry, place: Place): boolean {
		if (place.column !== carry.from.column) return false;
		return place.before === carry.card || place.before === carry.from.before;
	}

	/** Picks a card up. False when another one is being carried, or there is no such card. */
	pickUp(card: string, via: CarryVia): boolean {
		if (this.carrying.peek() || !this.board.card(card)) return false;
		const from = this.board.placeOf(card);
		this.carrying.set({ card, from, to: null, via });
		this.focus.set(card);
		this.#say({ type: 'pickup', card, from, via });
		return true;
	}

	/**
	 * Says where the carried card would land: the place under the pointer, or `null` for none.
	 * Its own place counts as none. A `before` that is not in the column means its end.
	 */
	carryTo(place: Place | null) {
		const carry = this.carrying.peek();
		if (!carry) return;
		let to: Place | null = null;
		if (place && this.board.column(place.column)) {
			const known = this.#others(place.column, carry.card).some((c) => c.id === place.before);
			const exact: Place =
				known || place.before === carry.card
					? { column: place.column, before: place.before }
					: { column: place.column };
			to = this.#isHome(carry, exact) ? null : exact;
		}
		const was = carry.to;
		if (was?.column === to?.column && was?.before === to?.before) return;
		this.carrying.set({ ...carry, to });
		this.#say({ type: 'over', card: carry.card, to, via: carry.via });
	}

	/**
	 * Moves the carried card's landing place one step: up or down among its column's cards, left
	 * or right into the neighbouring column (a folded one too), as far down it as it was.
	 */
	step(direction: Direction) {
		const carry = this.carrying.peek();
		if (!carry) return;
		const at = carry.to ?? carry.from;
		const list = this.#others(at.column, carry.card);
		const found = at.before === undefined ? -1 : list.findIndex((c) => c.id === at.before);
		const position = found === -1 ? list.length : found;

		if (direction === 'up' || direction === 'down') {
			const next = position + (direction === 'up' ? -1 : 1);
			if (next < 0 || next > list.length) return;
			this.carryTo({ column: at.column, before: list[next]?.id });
			return;
		}
		const columns = this.board.columns();
		const here = columns.findIndex((c) => c.id === at.column);
		const column = columns[here + (direction === 'left' ? -1 : 1)];
		if (!column) return;
		const there = column.folded ? [] : this.#others(column.id, carry.card);
		this.carryTo({ column: column.id, before: there[position]?.id });
	}

	#allows(card: CardRecord, to: Place): boolean {
		const kind = this.#kindCard(card);
		if (kind && !kind.util.canMove(kind.card, to)) return false;
		return this.#allow?.(card, to, this) !== false;
	}

	/** Puts the carried card down where it would land. One undo step when it moves. */
	drop(): DropOutcome {
		const carry = this.carrying.peek();
		if (!carry) return 'cancel';
		const card = this.board.card(carry.card);
		this.carrying.set(null);
		if (!card || !carry.to) {
			this.#say({ type: 'cancel', card: carry.card, via: carry.via });
			return 'cancel';
		}
		const to = carry.to;
		if (!this.#allows(card, to)) {
			this.#say({ type: 'refused', card: carry.card, to, via: carry.via });
			return 'refused';
		}
		this.#act(() => this.board.moveCard(carry.card, to));
		// Into a folded column: the card is out of sight, so the keys cannot stay on it.
		if (this.board.column(to.column)?.folded) this.focus.set(null);
		this.#say({ type: 'drop', card: carry.card, from: carry.from, to, via: carry.via });
		return 'drop';
	}

	/** Puts the carried card back where it was. */
	cancel() {
		const carry = this.carrying.peek();
		if (!carry) return;
		this.carrying.set(null);
		this.#say({ type: 'cancel', card: carry.card, via: carry.via });
	}

	// ── keys ──
	// The cards the keys can reach: those in open columns.
	#open(): ColumnRecord[] {
		return this.board.columns().filter((column) => !column.folded);
	}

	/** Moves the keys to the neighbouring card: up or down its column, or across to the next open column that has cards. */
	move(direction: Direction) {
		const focus = this.focus.peek();
		const card = focus ? this.board.card(focus) : undefined;
		if (!card) {
			const first = this.#open().find((column) => this.board.cards(column.id).length);
			this.focus.set(first ? this.board.cards(first.id)[0].id : null);
			return;
		}
		const list = this.board.cards(card.column);
		const at = list.indexOf(card);
		if (direction === 'up' || direction === 'down') {
			const next = list[at + (direction === 'up' ? -1 : 1)];
			if (next) this.focus.set(next.id);
			return;
		}
		const columns = this.#open().filter((column) => this.board.cards(column.id).length);
		const here = columns.findIndex((column) => column.id === card.column);
		const column = columns[here + (direction === 'left' ? -1 : 1)];
		if (!column) return;
		const there = this.board.cards(column.id);
		this.focus.set(there[Math.min(at, there.length - 1)].id);
	}

	/**
	 * A key was pressed on the card that has the keys. True when it was the editor's (the
	 * renderer then keeps the browser from acting on it).
	 *
	 * Not carrying: the arrows move the keys, Space or Enter picks the card up, Ctrl/⌘+Z undoes
	 * and with Shift (or Ctrl/⌘+Y) redoes. Carrying: the arrows choose where it lands, Space or
	 * Enter puts it down, Escape puts it back.
	 */
	key(info: KeyInfo): boolean {
		const carry = this.carrying.peek();
		const direction = ARROWS[info.key];
		if (carry) {
			if (carry.via !== 'keyboard') {
				if (info.key !== 'Escape') return false;
				this.cancel();
				return true;
			}
			if (direction) this.step(direction);
			else if (info.key === ' ' || info.key === 'Enter') this.drop();
			else if (info.key === 'Escape') this.cancel();
			else return false;
			return true;
		}
		if (info.mod) {
			const key = info.key.toLowerCase();
			if (key === 'z' && !info.shift) this.undo();
			else if ((key === 'z' && info.shift) || key === 'y') this.redo();
			else return false;
			return true;
		}
		if (direction) {
			this.move(direction);
			return true;
		}
		const focus = this.focus.peek();
		if ((info.key === ' ' || info.key === 'Enter') && focus) {
			return this.pickUp(focus, 'keyboard');
		}
		return false;
	}

	// ── a board as a file ──
	toFile(): DocumentFile {
		return { version: BOARD_VERSION, records: this.board.snapshot() };
	}

	/**
	 * Replaces the board with a file's. The data is checked first (`bad_file` for what is no
	 * board, or one of a newer version); the history starts afresh.
	 */
	load(data: unknown) {
		const records = parseBoardFile(data);
		this.cancel();
		this.focus.set(null);
		this.store.transact(() => {
			this.store.remove(
				this.store.snapshot().map((record) => record.id),
				'remote'
			);
			this.store.put(records, 'remote');
		}, 'remote');
		this.history.clear();
	}
}

/** The records of a board file, checked. Throws `bad_file`. */
export function parseBoardFile(data: unknown): BoardRecord[] {
	const file = data as Partial<DocumentFile> | null;
	if (typeof file !== 'object' || file === null || !Array.isArray(file.records)) {
		throw new BoardError('bad_file', 'not a board file');
	}
	if (typeof file.version !== 'number' || file.version > BOARD_VERSION) {
		throw new BoardError('bad_file', `a board file of version ${String(file.version)}`);
	}
	const records = file.records.map(checkRecord);
	const columns = new Set(records.filter((r) => r.type === 'column').map((r) => r.id));
	const ids = new Set<string>();
	for (const record of records) {
		if (ids.has(record.id)) throw new BoardError('bad_file', `${record.id} is there twice`);
		ids.add(record.id);
		if (record.type === 'card' && !columns.has(record.column)) {
			throw new BoardError('bad_file', `${record.id} is in a column that is not in the file`);
		}
	}
	return records;
}
