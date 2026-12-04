# Agents: svelte-board

svelte-board: a kanban board for Svelte, by Simon Lund. A pnpm workspace: the library in
`packages/board` (`@klementine/svelte-board`), the example in `examples/kanban`. Read
README.md, then `packages/board/AGENTS.md`.

- **A library on its own.** Nothing here imports an application's code; an app installs the
  built package (`pnpm --filter @klementine/svelte-board build` makes it).
- **The library has no controls and no framework.** `packages/board` is the engine and the
  board in plain CSS, with no Tailwind class. Controls (a field that adds a card, undo buttons)
  live in `examples/kanban`, for apps to copy.
- **Structured like svelte-draw and svelte-sheet.** A core in plain TypeScript that knows no
  framework, the editor included (one object with a method for everything a person does), and
  a thin Svelte layer on top. When they differ in how a thing is named or shaped, follow
  svelte-sheet, the nearer relative: a kind of card is what a kind of cell is there (a util in
  the engine, a view on the screen, a plugin that names both), and the plugins are handed to
  the editor alone.
- **The store is not ours.** A board's columns and cards are records in the store of
  `@klementine/svelte-draw` (`Store`, `History`, the signals and the indexes, from its `/core`
  entry), a peer dependency. One file imports it, `packages/board/src/lib/core/store.ts`.
  Never write a second store, and never import that package's main entry: it brings Svelte
  into the engine.
- **Everything installs from npm.** No dependency on anything private or outside this
  repository (`file:` paths, sibling checkouts): a bare clone must install, build and test.
- **Checks:** `pnpm check`, `pnpm test`, `pnpm lint` at the root (Node 24, pnpm 11); each
  builds the package first. `pnpm test:ssr` renders the board under Node, as a server does, and
  `pnpm test:browser` runs the Svelte layer in the Chrome installed on the machine. Where Node and pnpm are installed through asdf, call them by the absolute
  path of the install: the shims fail outside an interactive shell.
- **This repository is in the Klementine organization** (`klementine-net/svelte-board`), MIT
  licensed, and meant to be public: no local paths or anything private in code, docs or commit
  messages. A release to npm is the maintainer's own step (`npm publish` in `packages/board`,
  which builds first): do not publish, tag or push a release yourself.
- **No groups inside a column.** Decided by the maintainer: a board is columns and cards. Do
  not add them.
- Commits: `<gitmoji> <type>(<scope>): <subject>`, e.g. `✨ feat(board): …`.
- Code, comments and docs in English.
