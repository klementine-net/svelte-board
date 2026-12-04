/*
 * The record store a board lives in, its undo history, the small signals both are made of, and
 * the indexes that order columns and cards. None of them is written here: they are
 * svelte-draw's (`@klementine/svelte-draw/core`, plain TypeScript without a UI framework).
 * Every write to a board goes through the store, is grouped into a diff and announced with its
 * source (`user` for this screen, `remote` for someone else), so undo, saving and syncing are
 * all listeners on that one stream, the same way for a board as for a canvas or a sheet.
 *
 * A signal (`Atom`) is a value that is read, written and listened to. The engine imports no UI
 * framework; a renderer hooks into every tracked read with `setTracker` (the Svelte layer does,
 * in svelte/reactive.ts), which is what makes `editor.carrying.get()` reactive in a template.
 *
 * An index is a string that sorts with plain `<`: a card moves between two others without
 * renumbering anyone, which keeps reordering safe when two people do it at once.
 *
 * This file is the only one that imports them. Only the `/core` entry is used: the package's
 * root would bring Svelte with it.
 */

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
} from '@klementine/svelte-draw/core';
