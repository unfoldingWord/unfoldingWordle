#!/usr/bin/env node
// Builds public/definitions/<word>.json for every word in the game's word list.
// See README.md in this folder for the sources, their licenses and how to edit.
//
//   node scripts/definitions/build-definitions.mjs            write all files
//   node scripts/definitions/build-definitions.mjs --worklist <file>
//        also write the words that still need a drafted definition, with their
//        verses, as JSON to <file>
//
// Needs Node 24+ (it imports the TypeScript word list directly) and `unzip`.

import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { WORDS } from '../../src/constants/wordlistULT.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..', '..')
const CACHE = join(HERE, '.cache')
const OUT = join(ROOT, 'public', 'definitions')

// Pinned versions, so a rebuild gives the same text.
// ULT release 32 (2021-12-06) is the text the word list was taken from in
// January 2022: it contains all 1,985 words, typos included.
const SOURCES = {
  ult: {
    url: 'https://git.door43.org/unfoldingWord/en_ult/archive/32.zip',
    name: 'en_ult-32',
  },
  tw: {
    url: 'https://git.door43.org/unfoldingWord/en_tw/archive/v93.zip',
    name: 'en_tw-v93',
  },
  tipnr: {
    url:
      'https://raw.githubusercontent.com/STEPBible/STEPBible-Data/' +
      'be4191f0082aeedddb0eff0c02c966292b2bd641/Proper%20Nouns/' +
      'TIPNR%20-%20Translators%20Individualised%20Proper%20Names%20with%20all%20References%20-%20STEPBible.org%20CC%20BY.txt',
    name: 'tipnr-be4191f.txt',
  },
}

// USFM book code -> STEPBible (TIPNR) reference abbreviation.
const TIPNR_BOOK = {
  GEN: 'Gen',
  EXO: 'Exo',
  LEV: 'Lev',
  NUM: 'Num',
  DEU: 'Deu',
  JOS: 'Jos',
  JDG: 'Jdg',
  RUT: 'Rut',
  '1SA': '1Sa',
  '2SA': '2Sa',
  '1KI': '1Ki',
  '2KI': '2Ki',
  '1CH': '1Ch',
  '2CH': '2Ch',
  EZR: 'Ezr',
  NEH: 'Neh',
  EST: 'Est',
  JOB: 'Job',
  PSA: 'Psa',
  PRO: 'Pro',
  ECC: 'Ecc',
  SNG: 'Sng',
  ISA: 'Isa',
  JER: 'Jer',
  LAM: 'Lam',
  EZK: 'Ezk',
  DAN: 'Dan',
  HOS: 'Hos',
  JOL: 'Jol',
  AMO: 'Amo',
  OBA: 'Oba',
  JON: 'Jon',
  MIC: 'Mic',
  NAM: 'Nam',
  HAB: 'Hab',
  ZEP: 'Zep',
  HAG: 'Hag',
  ZEC: 'Zec',
  MAL: 'Mal',
  MAT: 'Mat',
  MRK: 'Mrk',
  LUK: 'Luk',
  JHN: 'Jhn',
  ACT: 'Act',
  ROM: 'Rom',
  '1CO': '1Co',
  '2CO': '2Co',
  GAL: 'Gal',
  EPH: 'Eph',
  PHP: 'Php',
  COL: 'Col',
  '1TH': '1Th',
  '2TH': '2Th',
  '1TI': '1Ti',
  '2TI': '2Ti',
  TIT: 'Tit',
  PHM: 'Phm',
  HEB: 'Heb',
  JAS: 'Jas',
  '1PE': '1Pe',
  '2PE': '2Pe',
  '1JN': '1Jn',
  '2JN': '2Jn',
  '3JN': '3Jn',
  JUD: 'Jud',
  REV: 'Rev',
}

// ---------------------------------------------------------------- sources

async function fetchSource({ url, name }) {
  mkdirSync(CACHE, { recursive: true })
  const isZip = url.endsWith('.zip')
  const file = join(CACHE, isZip ? `${name}.zip` : name)
  if (!existsSync(file)) {
    console.log(`Downloading ${url}`)
    const res = await fetch(url)
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
    writeFileSync(file, Buffer.from(await res.arrayBuffer()))
  }
  if (!isZip) return file
  const dir = join(CACHE, name)
  if (!existsSync(dir)) {
    execFileSync('unzip', ['-q', '-o', file, '-d', dir])
  }
  return dir
}

function listFiles(dir, pattern) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...listFiles(p, pattern))
    else if (pattern.test(entry.name)) out.push(p)
  }
  return out.sort()
}

// ---------------------------------------------------------------- ULT

// One pass over each book. Records, for every wanted word, the first verse it
// appears in, the Strong's numbers it is aligned to there, and how it is
// capitalized; and keeps every verse's plain text.
function parseUlt(dir, wanted) {
  const TOKEN = new RegExp(
    [
      String.raw`\\f\s[\s\S]*?\\f\*`, // footnote: skipped
      String.raw`\\x\s[\s\S]*?\\x\*`, // cross reference: skipped
      String.raw`\\zaln-s\s*\|([^\\]*)\\\*`, // 1: alignment start
      String.raw`\\zaln-e\\\*`, // alignment end
      String.raw`\\w\s+([^|\\]*)\|[^\\]*?\\w\*`, // 2: aligned English word
      // headings and book info: skipped with the rest of their line
      String.raw`\\(?:id|ide|usfm|h|toc\d|mt\d?|imt\d?|ip|is\d?|ms\d?|mr|sp|qa|cl|rem|r|s\d?)(?![a-z])[^\n]*`,
      String.raw`\\c\s+(\d+)`, // 3: chapter
      String.raw`\\v\s+(\d+)(?:-\d+)?`, // 4: verse
      String.raw`\\[a-z0-9-]+(?:\\?\*)?`, // other marker (\p, \q1, \ts\*): ignored
      String.raw`([^\\]+)`, // 5: text
    ].join('|'),
    'g'
  )
  const first = new Map()
  const verses = new Map()
  const bookNames = {}

  for (const file of listFiles(dir, /^\d\d-[0-9A-Z]{3}\.usfm$/)) {
    const code = basename(file).slice(3, 6)
    if (!TIPNR_BOOK[code]) continue
    const src = readFileSync(file, 'utf8')
    bookNames[code] = src.match(/^\\h\s+(.+)$/m)[1].trim()
    let chapter = null
    let verse = null
    let prefix = [] // text after \c and before \v (psalm titles): verse 1
    const stack = []

    const key = () => `${code} ${chapter}:${verse ?? 1}`
    const append = (text) => {
      if (verse === null) prefix.push(text)
      else verses.get(key()).push(text)
    }
    const look = (text, strongs) => {
      const sofar = (verse === null ? prefix : verses.get(key())).join('')
      for (const m of text.matchAll(/[A-Za-z]+/g)) {
        const lower = m[0].toLowerCase()
        if (!wanted.has(lower) || first.has(lower)) continue
        const before = (sofar + text.slice(0, m.index)).trim()
        first.set(lower, {
          code,
          chapter,
          verse: verse ?? '1',
          strongs,
          form: m[0],
          sentenceStart:
            before === '' ||
            /[.!?:;][’”'")\]]*$/.test(before) ||
            /[“‘(]$/.test(before),
        })
      }
    }

    for (const m of src.matchAll(TOKEN)) {
      const [whole, zaln, word, c, v, text] = m
      if (zaln !== undefined) {
        stack.push(zaln.match(/x-strong="([^"]*)"/)?.[1] ?? '')
      } else if (whole.startsWith('\\zaln-e')) {
        stack.pop()
      } else if (word !== undefined) {
        if (chapter === null) continue
        look(word, [...stack])
        append(word)
      } else if (c !== undefined) {
        chapter = c
        verse = null
        prefix = []
      } else if (v !== undefined) {
        if (chapter === null) continue
        verse = v
        const k = key()
        verses.set(k, verse === '1' ? prefix : [])
        prefix = []
      } else if (text !== undefined) {
        if (chapter === null) continue
        look(text, [])
        append(text)
      }
    }
  }

  const verseText = (code, chapter, verse) =>
    (verses.get(`${code} ${chapter}:${verse}`) ?? [])
      .join('')
      .replace(/\s+/g, ' ')
      .replace(/\s+([,.;:!?’”)])/g, '$1')
      .trim()

  return { first, verseText, bookNames }
}

// ---------------------------------------------------------------- STEPBible

function normStrong(s) {
  const m = /([GH])(\d+)/.exec(s.split(':').pop())
  if (!m) return null
  let num = m[2]
  if (m[1] === 'G' && num.length === 5) num = num.slice(0, 4) // ULT: G00100
  return `${m[1]}${String(Number(num)).padStart(4, '0')}`
}

// Loose spelling key, so that ULT spellings match other Bibles' spellings:
// Kozbi/Cozbi, Hanok/Hanoch, Zikri/Zichri, Shilo/Shiloh.
function nameKey(s) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z]/g, '')
    .replace(/ch/g, 'k')
    .replace(/ph/g, 'f')
    .replace(/[cq]/g, 'k')
    .replace(/z/g, 's')
    .replace(/[yj]/g, 'i')
    .replace(/w/g, 'v')
    .replace(/h/g, '')
    .replace(/(.)\1+/g, '$1')
}

function parseTipnr(file) {
  const entries = []
  let cur = null
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (line.startsWith('$==========')) {
      cur = {
        kind: line.replace(/[$=\t]/g, '').trim(), // PERSON(s), PLACE, OTHER
        name: null,
        spellings: new Set(),
        strongs: new Set(),
        refs: new Set(),
        short: '',
      }
      entries.push(cur)
      continue
    }
    if (!cur) continue
    const cols = line.split('\t')
    if (!cur.name && /^[^\t–@$]+@[^\t]*=[GH]\d/.test(line)) {
      cur.name = line.split('@')[0].trim()
      cur.spellings.add(cur.name)
    } else if (line.startsWith('– ')) {
      // "– Named", "– Spelled", "– Group", "– Aramaic", … list a form of the
      // name: Strong's, spellings ("Imnah,Imnite =ESV,NIV; Jimna =KJV") and
      // references. "– Total" sums them up with its columns shifted by one.
      const total = line.startsWith('– Total')
      const [spellingCols, strongCol, refCol] = total
        ? [[cols[1], cols[2]], cols[3], cols[4]]
        : [[cols[3]], cols[2], cols[4]]
      for (const s of (strongCol ?? '').matchAll(/[GH]\d+/g)) {
        cur.strongs.add(normStrong(s[0]))
      }
      for (const col of spellingCols) {
        for (const group of (col ?? '').split(/;| or /)) {
          for (const s of group.split('=')[0].split(',')) {
            if (/^[A-Za-z][A-Za-z' -]*$/.test(s.trim())) {
              cur.spellings.add(s.trim())
            }
          }
        }
      }
      // references look like Gen.1.1 or 1Sa.25.3a
      for (const r of (refCol ?? '').matchAll(
        /\b([1-3][A-Z][a-z]|[A-Z][a-z]{2})\.(\d+)\.(\d+)/g
      )) {
        cur.refs.add(`${r[1]}.${r[2]}.${Number(r[3])}`)
      }
    } else if (line.startsWith('@Short=')) {
      cur.short = line.slice(7).trim()
    }
  }
  return entries.filter((e) => e.name && e.short && e.refs.size)
}

// Finds the person or place a word names in the verse it first appears in.
// Returns { entry, partial } where partial means the word is only part of the
// name (like "jerub" in Jerubbaal), or null. Only capitalized words are names.
function findName(entries, word, occurrence) {
  if (!/^[A-Z]/.test(occurrence.form)) return null
  const key = nameKey(word)
  const ref = `${TIPNR_BOOK[occurrence.code]}.${occurrence.chapter}.${Number(
    occurrence.verse
  )}`
  const keys = (e) => [...e.spellings].map(nameKey)
  // 1. named in this very verse, spelled alike
  const inVerse = entries.filter((e) => e.refs.has(ref))
  const same = inVerse.find((e) => keys(e).includes(key))
  if (same) return { entry: same, partial: false }
  // 2. same Strong's number and spelling, in case the verse numbering differs
  const strongs = new Set(occurrence.strongs.map(normStrong).filter(Boolean))
  const byStrong = entries.find(
    (e) => [...e.strongs].some((s) => strongs.has(s)) && keys(e).includes(key)
  )
  if (byStrong) return { entry: byStrong, partial: false }
  // 3. named in this verse, and the word is part of the name
  const part = inVerse.find((e) =>
    keys(e).some((k) => key.length >= 4 && k.includes(key))
  )
  return part ? { entry: part, partial: true } : null
}

// The whole name a word is part of in its verse: "Geber" -> "Ezion Geber".
function wholeName(verse, form) {
  const tokens = verse.split(/([ -])/)
  const core = (t) => t.replace(/^[“‘"(]+|[,.;:!?’”")]+$/g, '')
  const endsClause = (t) => core(t) !== t.replace(/^[“‘"(]+/, '')
  const joins = (t) => /^[A-Z][a-z’']*$/.test(core(t)) && !STOP.has(core(t))
  const at = tokens.findIndex((t) => core(t) === form)
  if (at < 0) return form
  let start = at
  let end = at
  while (
    start >= 2 &&
    /^[ -]$/.test(tokens[start - 1]) &&
    joins(tokens[start - 2]) &&
    !endsClause(tokens[start - 2])
  ) {
    start -= 2
  }
  while (
    !endsClause(tokens[end]) &&
    end + 2 < tokens.length &&
    /^[ -]$/.test(tokens[end + 1]) &&
    joins(tokens[end + 2])
  ) {
    end += 2
  }
  return tokens
    .slice(start, end + 1)
    .map((t, i, all) => (i === 0 || i === all.length - 1 ? core(t) : t))
    .join('')
}
const STOP = new Set([
  'The',
  'And',
  'Then',
  'But',
  'So',
  'In',
  'At',
  'To',
  'From',
  'As',
  'Now',
  'When',
  'O',
])

function cleanTipnr(s) {
  return s
    .replace(/<ref="[^"]*">([^<]*)<\/ref>/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// Other people (or places) that some English Bible spells exactly like the
// game word.
function othersWithName(entries, picked, word) {
  return entries.filter(
    (e) =>
      e !== picked &&
      e.kind === picked.kind &&
      [...e.spellings].some((s) => s.toLowerCase() === word)
  ).length
}

// ---------------------------------------------------------------- tW

function cleanMarkdown(s) {
  return s
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__/g, '')
    .replace(/(^|\W)[*_]([^*_]+)[*_](?=\W|$)/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim()
}

function firstSentences(s, max = 320) {
  if (s.length <= max) return s
  const sentences = s.match(/[^.!?]+[.!?]+["”’)]*\s*/g) ?? [s]
  let out = ''
  for (const sentence of sentences) {
    if (out && (out + sentence).length > max) break
    out += sentence
  }
  return out.trim()
}

function parseTw(dir) {
  const byWord = new Map()
  const files = listFiles(dir, /\.md$/).filter((f) =>
    /[/\\]bible[/\\](kt|names|other)[/\\]/.test(f)
  )
  const definitionOf = (text) => {
    const lines = text.split('\n')
    const start = lines.findIndex((l) =>
      /^##\s*(Definition|Facts|Description)/i.test(l)
    )
    if (start < 0) return ''
    const para = []
    for (const l of lines.slice(start + 1)) {
      if (/^#/.test(l)) break
      if (!l.trim()) {
        if (para.length) break
        continue
      }
      if (/^\s*[*-]\s/.test(l)) {
        if (para.length) break
        para.push(l.replace(/^\s*[*-]\s/, ''))
        break
      }
      para.push(l)
    }
    return firstSentences(cleanMarkdown(para.join(' ')))
  }
  // filename matches first, then headwords; kt before names before other
  const order = ['kt', 'names', 'other']
  const sorted = files.sort(
    (a, b) =>
      order.indexOf(basename(dirname(a))) - order.indexOf(basename(dirname(b)))
  )
  const add = (word, entry) => {
    if (/^[a-z]+$/.test(word) && !byWord.has(word)) byWord.set(word, entry)
  }
  const parsed = sorted.map((f) => {
    const text = readFileSync(f, 'utf8')
    const title = text.split('\n')[0].replace(/^#\s*/, '').trim()
    const strongsLine = text.match(/^\s*\*\s*Strong['’]s:(.*)$/m)?.[1] ?? ''
    return {
      file: f,
      category: basename(dirname(f)),
      stem: basename(f, '.md'),
      strongs: new Set(
        [...strongsLine.matchAll(/[GH]\d+/g)].map((m) => normStrong(m[0]))
      ),
      headwords: title
        .split(/[,;]/)
        .map((h) => h.trim().toLowerCase())
        .filter(Boolean),
      definition: definitionOf(text),
    }
  })
  for (const p of parsed) if (p.definition) add(p.stem, p)
  for (const p of parsed) {
    if (p.definition) for (const h of p.headwords) add(h, p)
  }
  return byWord
}

// ---------------------------------------------------------------- build

function readJson(file) {
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
}

function reference(bookNames, { code, chapter, verse }) {
  const book = code === 'PSA' ? 'Psalm' : bookNames[code]
  return `${book} ${chapter}:${verse}`
}

async function main() {
  const args = process.argv.slice(2)
  const worklistPath = args.includes('--worklist')
    ? args[args.indexOf('--worklist') + 1]
    : null

  const words = [...new Set(WORDS)]
  const [ultDir, twDir, tipnrFile] = await Promise.all([
    fetchSource(SOURCES.ult),
    fetchSource(SOURCES.tw),
    fetchSource(SOURCES.tipnr),
  ])
  const { first, verseText, bookNames } = parseUlt(ultDir, new Set(words))
  const names = parseTipnr(tipnrFile)
  const tw = parseTw(twDir)
  const drafted = readJson(join(HERE, 'drafted.json'))
  const overrides = readJson(join(HERE, 'overrides.json'))

  rmSync(OUT, { recursive: true, force: true })
  mkdirSync(OUT, { recursive: true })

  const counts = {}
  const worklist = []
  const missing = []
  const partialNames = []

  for (const word of words) {
    const override = overrides[word] ?? {}
    const lookup = override.lookup ?? word
    const entry = { word }

    // where the word first appears; an override's "at" (e.g. "PSA 119:1")
    // places a word that only occurs in a heading or footnote
    let occurrence = first.get(word)
    if (override.at) {
      const [, code, chapter, verse] = /^(\w{3}) (\d+):(\d+)$/.exec(override.at)
      occurrence = {
        code,
        chapter,
        verse,
        strongs: [],
        form: word,
        sentenceStart: true,
      }
    }
    if (occurrence) {
      entry.reference = reference(bookNames, occurrence)
      entry.verse = verseText(
        occurrence.code,
        occurrence.chapter,
        occurrence.verse
      )
    }

    // A tW article is used only when it is about the Hebrew or Greek word the
    // ULT translates in this verse, so "cross" (over the Jordan) doesn't get
    // the article about the cross. An override's lookup skips that check.
    const auto = override.auto !== false
    const twEntry = tw.get(lookup)
    const verseStrongs = new Set(
      (occurrence?.strongs ?? []).map(normStrong).filter(Boolean)
    )
    const twFits =
      auto &&
      twEntry &&
      (override.lookup || [...twEntry.strongs].some((s) => verseStrongs.has(s)))
    const name = auto && occurrence ? findName(names, lookup, occurrence) : null

    if (drafted[word]) {
      const d = drafted[word]
      entry.title = d.pos === 'name' && occurrence ? occurrence.form : word
      entry.partOfSpeech = d.pos
      entry.definition = d.definition
      if (d.note) entry.notes = [d.note]
      entry.source = 'drafted'
    } else if (twFits) {
      entry.title =
        twEntry.category === 'names' && occurrence ? occurrence.form : word
      entry.definition = twEntry.definition
      entry.source = 'tw'
    } else if (name) {
      const { entry: person, partial } = name
      entry.title = occurrence.form
      entry.definition = cleanTipnr(person.short)
      entry.source = 'stepbible'
      const notes = []
      if (partial) {
        const whole = wholeName(entry.verse, occurrence.form)
        partialNames.push(`${word}: ${whole} (${person.name})`)
        if (whole !== occurrence.form) {
          notes.push(`“${occurrence.form}” is part of the name ${whole}.`)
        }
      }
      const spelledSame = [...person.spellings].some(
        (s) => s.toLowerCase() === word
      )
      if (!partial && !spelledSame) {
        notes.push(`Many English Bibles spell this name ${person.name}.`)
      }
      const others = othersWithName(names, person, word)
      if (others > 0) {
        const what = person.kind.startsWith('PERSON')
          ? others === 1
            ? 'other person'
            : 'other people'
          : person.kind === 'PLACE'
            ? others === 1
              ? 'other place'
              : 'other places'
            : others === 1
              ? 'other'
              : 'others'
        notes.push(
          `The Bible mentions ${others} ${what} with this name. This is the one in the verse below.`
        )
      }
      if (notes.length) entry.notes = notes
    }

    // hand-written values win
    for (const field of [
      'title',
      'partOfSpeech',
      'definition',
      'notes',
      'source',
    ]) {
      if (override[field] !== undefined) entry[field] = override[field]
    }
    if (override.definition && !override.source) entry.source = 'manual'
    if (override.misspellingOf) {
      entry.notes = [
        `“${word}” is a misspelling of “${override.misspellingOf}”. ` +
          'This game’s word list came from the December 2021 edition of the ' +
          'unfoldingWord® Literal Text, which had this typo. Later editions ' +
          'corrected it.',
        ...(entry.notes ?? []),
      ]
    }

    if (!entry.title) entry.title = word
    if (
      occurrence &&
      entry.title === word &&
      entry.source !== 'drafted' &&
      /^[A-Z]/.test(occurrence.form) &&
      !occurrence.sentenceStart
    ) {
      entry.title = occurrence.form
    }

    if (!entry.definition) {
      worklist.push({
        word,
        reference: entry.reference ?? null,
        verse: entry.verse ?? null,
        ...(override.misspellingOf
          ? { misspellingOf: override.misspellingOf }
          : {}),
        ...(occurrence &&
        /^[A-Z]/.test(occurrence.form) &&
        !occurrence.sentenceStart
          ? { capitalized: true }
          : {}),
      })
      missing.push(word)
      continue
    }
    counts[entry.source] = (counts[entry.source] ?? 0) + 1

    const ordered = {
      word: entry.word,
      title: entry.title,
      ...(entry.partOfSpeech ? { partOfSpeech: entry.partOfSpeech } : {}),
      definition: entry.definition,
      ...(entry.notes?.length ? { notes: entry.notes } : {}),
      ...(entry.reference ? { reference: entry.reference } : {}),
      ...(entry.verse ? { verse: entry.verse } : {}),
      source: entry.source,
    }
    writeFileSync(
      join(OUT, `${word}.json`),
      JSON.stringify(ordered, null, 2) + '\n'
    )
  }

  if (worklistPath) {
    writeFileSync(worklistPath, JSON.stringify(worklist, null, 1) + '\n')
    console.log(
      `Wrote ${worklist.length} words needing a definition to ${worklistPath}`
    )
  }
  console.log('Definitions by source:', counts)
  if (partialNames.length) {
    console.log(
      `Check these, matched as part of a longer name: ${partialNames.join(', ')}`
    )
  }
  console.log(
    `Not found in the ULT text: ${words.filter((w) => !first.has(w)).join(', ') || 'none'}`
  )
  if (missing.length) {
    console.log(
      `${missing.length} words have no definition yet: ${missing.slice(0, 30).join(', ')}${missing.length > 30 ? ', …' : ''}`
    )
    process.exitCode = 1
  }
}

await main()
