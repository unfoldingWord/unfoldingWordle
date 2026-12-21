import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { WORDS } from '../constants/wordlistULT'
import { WordDefinition } from './definitions'

// The game fetches public/definitions/<word>.json for the day's word once the
// game is over. These files are built by scripts/definitions/build-definitions.mjs.
const DIR = join(process.cwd(), 'public', 'definitions')
const SOURCES = ['tw', 'stepbible', 'drafted', 'manual']

test('every word in the list has a definition file', () => {
  const missing = WORDS.filter((word) => !existsSync(join(DIR, `${word}.json`)))
  expect(missing).toEqual([])
})

test('there are no definition files for words not in the list', () => {
  const words = new Set(WORDS)
  const extra = readdirSync(DIR).filter(
    (file) => !words.has(file.replace(/\.json$/, ''))
  )
  expect(extra).toEqual([])
})

test('every definition file is complete', () => {
  const problems: string[] = []
  for (const word of new Set(WORDS)) {
    const file = join(DIR, `${word}.json`)
    if (!existsSync(file)) continue
    const d: WordDefinition = JSON.parse(readFileSync(file, 'utf8'))
    if (d.word !== word) problems.push(`${word}: word is "${d.word}"`)
    if (d.title.toLowerCase() !== word)
      problems.push(`${word}: title "${d.title}"`)
    if (!d.definition?.trim()) problems.push(`${word}: no definition`)
    if (!d.reference || !d.verse) problems.push(`${word}: no verse`)
    if (!SOURCES.includes(d.source))
      problems.push(`${word}: source ${d.source}`)
  }
  expect(problems).toEqual([])
})
