/*
 * The board's own words: what its two buttons are called and what a screen reader is told while
 * a card is carried. English as given here; an app in another language passes its own
 * (`<Kanban labels={…}>`), whole. Column names and card titles are the app's data and are
 * handed in.
 */

export type KanbanLabels = {
	/** The button that folds a column. */
	fold: (column: string) => string;
	/** A folded column's pill: pressing it opens the column. */
	open: (column: string, cards: number) => string;
	/** What an open column without cards says. */
	empty: string;
	/** The keys, read once with a card. */
	keys: string;
	pickedUp: (card: string, column: string) => string;
	/** Where the carried card would land: place `position` of `total` in `column`. */
	over: (card: string, column: string, position: number, total: number) => string;
	/** The carried card is back over where it was. */
	back: (card: string) => string;
	dropped: (card: string, column: string, position: number, total: number) => string;
	refused: (card: string, column: string) => string;
	cancelled: (card: string) => string;
};

export const defaultLabels: KanbanLabels = {
	fold: (column) => `Fold ${column}`,
	open: (column, cards) => `Open ${column}, ${cards} ${cards === 1 ? 'card' : 'cards'}`,
	empty: 'No cards',
	keys: 'Space or Enter picks the card up. The arrow keys choose where it goes, Space or Enter puts it down, Escape puts it back.',
	pickedUp: (card, column) => `${card} picked up in ${column}.`,
	over: (card, column, position, total) => `${card}: ${column}, place ${position} of ${total}.`,
	back: (card) => `${card}: back where it was.`,
	dropped: (card, column, position, total) =>
		`${card} put down in ${column}, place ${position} of ${total}.`,
	refused: (card, column) => `${card} cannot go to ${column}. It stays where it was.`,
	cancelled: (card) => `${card} put back.`
};
