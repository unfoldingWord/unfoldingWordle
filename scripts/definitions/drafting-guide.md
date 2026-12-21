# Drafting definitions for unfoldingWordle

unfoldingWordle is a daily Bible word game (like Wordle) with five-letter words
taken from the unfoldingWord® Literal Text (ULT), a very literal English Bible
translation. After a player finishes the day's puzzle, the game shows the word,
a short definition, and the verse where the word first appears in the ULT.
You are drafting those definitions. A person will review every one before it
goes live, so mark anything you are unsure of (see "check" below).

## Input

A JSON array. Each item:

- `word`: the game word, lowercase. Some are odd (see below).
- `reference`, `verse`: where it first appears in the ULT and the verse text.
- `misspellingOf` (sometimes): the word is a typo in that edition; this is the
  intended word.
- `capitalized` (sometimes): the word is capitalized mid-sentence in the verse,
  so it is probably a name or part of a name.

## Output

One JSON object, keyed by `word`, in the same order as the input:

```json
{
  "hosts": {
    "pos": "plural noun",
    "definition": "Very large groups, such as armies. Here it means everything God made to fill the heavens and the earth."
  },
  "their": { "pos": "determiner", "definition": "Belonging to them." },
  "lahai": {
    "pos": "name",
    "definition": "Part of Beer Lahai Roi, the name Hagar gave to a well after God saw and helped her in the wilderness.",
    "note": "“Lahai” is part of the name Beer Lahai Roi."
  }
}
```

- `pos`: one of noun, plural noun, verb, verb (past tense), verb (past
  participle), verb (-ing form), adjective, adverb, pronoun, determiner,
  preposition, conjunction, number, interjection, name. Use the part of speech
  the word has **in its verse**.
- `definition`: required.
- `note` (optional): one short sentence, only for names that are part of a
  longer name, as in the example. Do not use it for anything else.
- `check` (optional): `true` when you are not confident, the verse is unclear,
  you had to rely on knowledge beyond the verse for a name, or the word is
  sensitive (sexual, bodily, violent). Reviewers look at these first.

Write the result with the Write tool to the output path you were given, then
check it parses: `node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" <path>`,
and that it has exactly one entry per input word.

## How to write a definition

- **The sense in the verse.** Define the word as it is used in its verse, not
  its most common modern sense. "cross" in "cross over the Jordan" is a verb
  meaning to go across; "hosts" in "the heavens and the earth were finished,
  and all their hosts" means great multitudes or armies.
- **Short and plain.** One sentence, two at most, under 35 words. Everyday
  words, about an 8th-grade reading level. Define any unusual word you use.
- **Dictionary style.** Don't start with the word itself or "This word means".
  Match the form: a plural noun gets a plural definition ("Small parts of a
  plant that grow into new plants."), a past-tense verb a past-tense one
  ("Went quickly."). For small grammar words, say plainly how they are used:
  "which": "Used to point out one thing among others, or to add information
  about something just mentioned."
- **Optionally one short "Here …" sentence** when the verse uses the word in a
  special way or it helps a player connect the word to the verse. Don't retell
  the verse.
- **Faithful, not flashy.** No preaching, hype, doctrine debates, or claims
  beyond what the word means. Don't name other Bible translations, scholars or
  websites. Don't mention unfoldingWord or the game.
- **Names** (`capitalized`): say who or what it is from what the verse shows and
  well-established Bible facts only. Never invent details (parents, dates,
  places) you aren't sure of; if the verse is all you have, say only what it
  shows and set `check`. If the word is only part of a longer name in the
  verse (e.g. "Lahai" in "Beer Lahai Roi"), define the whole name and add a
  `note`.
- **Misspellings** (`misspellingOf`): define the intended word as used in the
  verse. Don't mention the typo; the game adds that note itself.
- **Fragments**: the ULT sometimes splits a word across a hyphen
  ("man-stealers"). If the game word is only part of a word in the verse,
  define the game word and add one "Here …" sentence explaining the whole word.
- **Sensitive words**: neutral, brief and family-friendly, and set `check`.
- English: American spelling, curly quotes and apostrophes (“ ” ‘ ’), end
  with a period.
