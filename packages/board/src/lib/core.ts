/*
 * svelte-board's engine on its own: `@klementine/svelte-board/core`. Plain TypeScript, no UI
 * framework: it runs in a browser, in a test and on a server alike. The editor is here too, so
 * everything a person does on a board can be done without one. A Svelte app imports
 * `@klementine/svelte-board` instead, which has all of this and the board on screen.
 */

export { BoardError, type BoardErrorCode } from './core/errors.ts';

// The record store a board lives in, its undo history, the signals and the indexes.
export {
	Atom,
	atom,
	byIndex,
	History,
	indexBetween,
	indexesAbove,
	setTracker,
	Store,
	type ChangeSource,
	type Diff,
	type StoreListener,
	type Tracker
} from './core/store.ts';

// A board as records, and the one place they are changed.
export {
	Board,
	BOARD_VERSION,
	cardId,
	checkRecord,
	columnId,
	MAX_NAME,
	MAX_TITLE,
	type BoardRecord,
	type CardRecord,
	type ColumnRecord,
	type KindProps,
	type Place
} from './core/model.ts';

// A kind of card: what the engine knows of it, and the plugin that brings it.
export {
	CardUtil,
	type BoardPlugin,
	type CardUtilConstructor,
	type KindCard
} from './core/card-util.ts';

// The library's own kinds, each a plugin. From the main entry they come with their views.
export { TaskCardUtil, taskPlugin, type TaskProps } from './cards/task.ts';
export { defaultPlugins } from './cards/index.ts';

// One board as one person works on it: the card that has the keys, the card being carried, and
// a method for everything done on a board.
export {
	Editor,
	parseBoardFile,
	type BoardEvent,
	type Carry,
	type CarryVia,
	type Direction,
	type DocumentFile,
	type DrawnCard,
	type DropOutcome,
	type EditorOptions,
	type KeyInfo,
	type Peer
} from './core/editor.ts';
