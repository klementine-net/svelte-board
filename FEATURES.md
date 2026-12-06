# svelte-board: what is built

What svelte-board can do, feature by feature. This is the one list of what is built and what
is not; it changes with the code.

The library is the engine and the board. The controls this list names (a field that adds a
card, undo buttons) are the example's (`examples/kanban`): an app copies them or builds its own.

**Yes**: built. **Partly**: the core of it works, the rest of the line says what is missing.
**No**: not built. Yes does not mean proven in daily use: the last section says how each part
was checked.

## The board

| Feature                      | Board  | What is there, what is missing                                                                                                                                                                                                                                     |
| ---------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Columns                      | Yes    | Added, renamed, moved, removed (with their cards). A name holds 120 characters.                                                                                                                                                                                    |
| Cards                        | Yes    | A title of up to 500 characters, in a column, at a place among its cards. Added, renamed, moved, removed.                                                                                                                                                          |
| Order                        | Yes    | A card stands at any place in any column. A move writes one record.                                                                                                                                                                                                |
| A column's height            | Yes    | As tall as its cards, between a least and a most height the app may set (`--kb-column-min-height`, `--kb-column-max-height`); past the most, its cards scroll. A folded column's pill is taller by a step the app may set for each card (`--kb-pill-card-height`). |
| Folded columns               | Yes    | A column folds into a pill with its count and opens again. A card can be dropped on a pill and lands at the column's end.                                                                                                                                          |
| Kinds of cards               | Partly | A kind is a plugin: its settings, where it may go, its tone, its view. One is built in, `task` (a tick). No dates, people, labels or pictures.                                                                                                                     |
| Rules                        | Yes    | The app refuses a move at the drop (`allow`), and so can a kind. A refused card stays, and it is said.                                                                                                                                                             |
| Limits on a column           | No     | A limit is a rule the app writes with `allow`; the board draws none.                                                                                                                                                                                               |
| Groups inside a column       | No     | Left out on purpose: a board is columns and cards.                                                                                                                                                                                                                 |
| A card's text beyond a title | No     | No description, comments or checklist. A kind of your own can hold more in its settings.                                                                                                                                                                           |
| Search, filters, sorting     | No     |                                                                                                                                                                                                                                                                    |
| Several boards               | No     | One board per editor.                                                                                                                                                                                                                                              |

## Moving a card

| Feature                        | Board  | What is there, what is missing                                                                                                                                                                                    |
| ------------------------------ | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| With a mouse                   | Yes    | A press becomes a drag after 5px. A copy follows the pointer, a line shows where the card would land, the column it is over is ringed.                                                                            |
| With a finger                  | Partly | The card lifts after a still press of 350ms; moving sooner scrolls. Checked with touch events sent by a test, not on a phone.                                                                                     |
| With the keys                  | Yes    | Space or Enter picks a card up, the arrows choose its place (across columns too, folded ones included), Space or Enter puts it down, Escape puts it back.                                                         |
| Scrolling while carrying       | Yes    | The board and a column scroll near their edges under a pointer; carried with the keys, the landing place is brought into view.                                                                                    |
| Escape, and letting go nowhere | Yes    | The card goes back to where it was and nothing is written.                                                                                                                                                        |
| A press on a control in a card | Yes    | A button, a link or a field in a card takes the press; it does not start a drag.                                                                                                                                  |
| Several cards at once          | No     |                                                                                                                                                                                                                   |
| Dragging a column              | No     | `editor.moveColumn` moves one from code; there is nothing to drag.                                                                                                                                                |
| Motion                         | Partly | The dropped card's copy flies to where the card now stands, and a column narrows into its pill as it folds and widens as it opens, the columns beside it coming along. The other cards do not slide to make room. |

## Around the board

| Feature            | Board  | What is there, what is missing                                                                                                               |
| ------------------ | ------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Undo and redo      | Yes    | One step per thing a person does. Ctrl or ⌘ with Z on a card; a button is the app's.                                                         |
| Saving             | Partly | A board as data (`toFile`, `load`, checked on the way in) and a listener on every change. Where it is kept is the app's.                     |
| Syncing            | Partly | Every change is a diff with its source, and what arrives is put in as `remote`. No server, no connection, no merge of one card's two titles. |
| Other people shown | Yes    | `editor.peers`: each one's card ringed in their colour, their name on a flag. Where they are is the app's to know.                           |
| Without Svelte     | Yes    | The engine, editor included, runs in Node: `@klementine/svelte-board/core`.                                                                  |
| Light and dark     | Yes    | `scheme`: light, dark, or as the system is set. Colours are custom properties.                                                               |
| Other languages    | Yes    | The board's own words are one object (`labels`), English by default.                                                                         |
| A narrow screen    | No     | The board scrolls sideways on a phone; it has no layout of its own for one.                                                                  |
| Controls           | No     | On purpose. A field that adds a card and undo buttons are in the example.                                                                    |

## For people who do not see the screen or use a mouse

| Feature            | Board  | What is there, what is missing                                                                                                      |
| ------------------ | ------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Everything by keys | Yes    | One card is the tab stop; the arrows go from card to card. Folding and opening are buttons.                                         |
| Focus              | Yes    | Follows a card to where it lands; goes to the pill when a column folds, and back to the fold button when it opens.                  |
| What is said       | Partly | Each step of a carry is put into a polite live region, with the place as "2 of 4". Checked as text; not heard with a screen reader. |
| Reduced motion     | Yes    | Nothing flies, nothing tilts.                                                                                                       |

## How it was checked

- **The engine:** tests under Node, with no browser: order and moves, a carry by keys and by
  places, rules, kinds, undo, files.
- **The board on screen:** tests in Chrome, through Playwright, with keys, a mouse and a touch
  sent by the test.
- **Not checked:** Firefox, Safari, a real phone or tablet, a screen reader, daily use, a board
  of thousands of cards.
