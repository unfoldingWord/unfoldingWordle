# unfoldingWordle

A daily Bible word game, live at https://www.unfoldingwordle.org (Netlify site
`unfoldingwordle`, auto-deployed from `main`). Real people play it every day.

## Requirement: never change the word of the day

Players' streaks, saved in-progress games and shared results ("📖 1749 ✅ 3/6")
depend on every day's word and puzzle number staying exactly as they have been
since January 2022. Any change, including dependency upgrades, refactors and
reformatting, must leave all of the following unchanged:

- **`src/lib/words.ts`**: the `getWordOfDay()` algorithm. It uses the player's
  local time: `dayOfTheYear * Math.round(WORDS.length / 365.25) + (year - 2022)`,
  modulo the list length. `solutionIndex` is the puzzle number in the Share text.
- **`src/constants/wordlistULT.ts`**: the contents **and order** of `WORDS`
  (1,985 words). It is both the answer list and the valid-guess list.
- **`src/lib/localStorage.ts`**: the keys `gameState` and `gameStats` and their
  shapes. Renaming them wipes every player's saved game and streak.
- **`src/lib/share.ts`**: the Share text format.
- **The site's origins.** Players use `www.unfoldingwordle.org` (primary).
  `bw.unfoldingword.org` and Netlify's own `unfoldingwordle.netlify.app` also
  serve the game directly instead of redirecting; `unfoldingwordle.org`
  redirects to www (checked 2026-12-15). localStorage is per-origin, so each
  address has its own saved games and stats. Moving domains, or turning one of
  these addresses into a redirect, resets the stats of everyone who plays there.

Known quirks that are part of the established behavior and must **not** be
"fixed": the word depends on the player's local time zone, and during daylight
saving time the new word appears at 1:00 AM local time, not midnight.

Guard rails:

- `src/lib/words.test.ts` checks the word list's checksum, plus every day's word,
  puzzle number and countdown for 2022–2035 in six time zones. Its golden values
  came from the original code. **Never update them to make the test pass.** If it
  fails, find the change that caused it and revert it.
- `src/lib/words.ts` and `src/constants/` are in `.prettierignore` so formatters
  never touch them.
- If the word list or algorithm ever must change on purpose, the maintainers need
  to decide that explicitly. The change must keep every past and current day's
  word the same (for example, a switch gated to a future date).

## Word definitions

After a game ends, `src/components/definition/DefinitionPanel.tsx` fetches
`public/definitions/<word>.json` and shows it between the board and keyboard.
Those files are generated: edit `scripts/definitions/drafted.json` or
`overrides.json`, then run `node scripts/definitions/build-definitions.mjs`
(see `scripts/definitions/README.md`). The word list came from ULT **release
32** (December 2021), which has typos such as `catle`; files keep the list's
spelling. `src/lib/definitions.test.ts` checks every word has a complete file.

## Stack and commands

React 19, Vite 8, TypeScript 7, Tailwind CSS 4, Headless UI 2, Vitest 5. Node 24
(`.nvmrc`, and `NODE_VERSION` in `netlify.toml`). npm only; there's no yarn.lock.

- `npm start`: dev server on http://localhost:3000
  - Add `?word=<word>` (any word in the list) to play that word instead, to see
    how it looks once the puzzle is over. Dev server only: a preview game isn't
    saved and doesn't change stats (`src/lib/game.ts`). Production ignores it.
- `npm test`: Vitest, including the word-of-the-day guard
- `npm run build`: type-check, then build to `build/` (Netlify's publish dir)
- `npm run lint` / `npm run fix`: Prettier

Browser support is modern browsers only: Tailwind 4 needs Safari 16.4+, Chrome
111+ and Firefox 128+. The maintainers decided on 2026-12-15 that older phones
don't need support, because the known players all use recent phones. Netlify's
request logs for the week to that date agree. Counting only browsers that
loaded the game, not crawlers, players used iOS 18.7 or newer and
Chrome-based browsers version 114 or newer. Don't add `@vitejs/plugin-legacy`
or go back to Tailwind 3 for older browsers unless the maintainers ask for it.

## Styling notes (from the Tailwind 3 → 4 upgrade)

- `src/index.css` pins the colors in use to Tailwind v3's hex values. This keeps
  the original look and supports browsers without `oklch()`. If you use a new
  color, add its v3 hex value there too.
- v4's `transform` class no longer creates a stacking context, so the modal's
  `DialogPanel` needs `relative`. Without it, the backdrop covers the dialog and
  blocks clicks.
- When two conflicting utilities are applied together, v4 can resolve them
  differently from v3. Make conditional classes mutually exclusive (see
  `src/components/grid/Cell.tsx`).
