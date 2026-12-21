# Word definitions

When a game is over (won, lost, or reopened later that day), the game fetches
`public/definitions/<word>.json` for the day's word and shows it between the
board and the keyboard: the word, what it means, and the verse where it first
appears in the ULT. There is one small file per word, so players download only
that day's definition.

`build-definitions.mjs` writes every file in `public/definitions/`. Don't edit
those files by hand: change `drafted.json` or `overrides.json` here and run the
script again. Commit both.

```sh
node scripts/definitions/build-definitions.mjs
```

It needs Node 24+ and `unzip`. The first run downloads the sources below into
`.cache/` (git-ignored). It exits with an error if any word has no definition,
and `npm test` checks that every word has a complete file.

## Where the text comes from

The word list was taken from **ULT release 32** (December 2021), the edition
that was current when the game started. It contains all 1,985 words, typos
included; later editions fixed the typos and changed some words, so the script
is pinned to release 32 and every verse shown comes from it.

For each word, the script finds the first verse it appears in, then takes the
definition from the first of these that applies:

| Source (`source` field)                                                                   | Used for                                                                                                                        | License                                                    |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `overrides.json` (`manual`)                                                               | words that needed a hand-written entry                                                                                          | —                                                          |
| `drafted.json` (`drafted`)                                                                | ordinary words, and names the other sources don't cover                                                                         | —                                                          |
| [unfoldingWord® Translation Words](https://git.door43.org/unfoldingWord/en_tw) v93 (`tw`) | key terms and names, when the article is about the same Hebrew or Greek word (Strong's number) the ULT translates in that verse | CC BY-SA 4.0                                               |
| [STEP Bible TIPNR](https://github.com/STEPBible/STEPBible-Data) (`stepbible`)             | people and places: the one named in that verse, matched by verse and spelling                                                   | CC BY 4.0, credit "STEP Bible" linked to www.STEPBible.org |

Verse text: [unfoldingWord® Literal Text](https://git.door43.org/unfoldingWord/en_ult/releases/tag/32),
release 32, CC BY-SA 4.0. The panel shows the credits each license requires.

`drafted.json` was drafted with AI from each word's verse, following
[`drafting-guide.md`](drafting-guide.md): plain language, and the sense the
word has in its verse. Entries with `"check": true` are ones the drafter was
unsure about or that touch sensitive subjects. Once a person has reviewed one,
remove its `check`. Any entry can be corrected here at any time; the game
doesn't say which definitions were drafted.

## `overrides.json`

Keyed by game word. All fields are optional:

- `misspellingOf`: the word is a typo in release 32. Adds a note that says so.
- `lookup`: take the definition from this word's Translation Words article or
  STEP Bible entry instead (for example `alter` → `altar`).
- `auto: false`: don't use Translation Words or STEP Bible; the word needs a
  drafted definition (used where the automatic match was wrong).
- `at`: `"PSA 119:1"`: the verse to show, for words that appear only in a
  heading or footnote (`aleph`, `gimel`, `zayin`, `verse`).
- `title`, `partOfSpeech`, `definition`, `notes`, `source`: replace what the
  script would produce. A `definition` here makes the source `manual`.

## Rules

- Files are named by the word list's spelling, typos included (`catle`,
  `wiith`, …). Never correct the word list: see `CLAUDE.md`.
- When the script prints "matched as part of a longer name", check those
  entries; mark wrong ones `auto: false` and draft them instead.
