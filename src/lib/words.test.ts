// @vitest-environment node
//
// GUARD TEST: the word of the day must never change.
//
// Real people play this game daily. Their streaks, shared results ("📖 1749")
// and saved in-progress games all depend on getWordOfDay() returning exactly
// what it has always returned. The golden values below were generated from
// the ORIGINAL code (commit 40e8224, the version deployed on Netlify in
// December 2026) before the React 19 / Vite upgrade. If this test fails,
// do not "update the snapshot": find what changed and revert it.
//
// Covered: the word list itself (order and contents), the solution, the
// puzzle number (solutionIndex) and the countdown target (tomorrow), for every
// day from 2022 through 2035, at 00:30, 12:00 and 23:30 local time, in six
// time zones (including DST, half-hour offsets and the southern hemisphere).
import { createHash } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import { WORDS } from '../constants/wordlistULT'
import { getWordOfDay } from './words'

const WORDS_COUNT = 1985
const WORDS_SHA256 =
  '105281d2a60e4da1340ca9116e94e6c649f1105d1ac7142631ed59b36df3deb7'

// "SOLUTION solutionIndex" at local noon; identical in every time zone below.
const NOON_SAMPLES: Record<string, string> = {
  '2022-01-01': 'UNDER 5',
  '2022-04-24': 'WAIST 570',
  '2024-02-29': 'STRAW 302',
  '2025-12-31': 'ABYSS 1828',
  '2026-01-01': 'SEEDS 9',
  '2026-03-08': 'QUICK 339',
  '2026-12-15': 'HAZER 1749',
  '2026-12-16': 'EASED 1754',
  '2027-01-01': 'FRUIT 10',
  '2030-07-04': 'DOORS 933',
}

// sha256 (first 16 hex chars) of every "date time SOLUTION index tomorrow"
// line in a year, per time zone.
const YEAR_HASHES: Record<string, Record<number, string>> = {
  UTC: {
    2022: 'ffb2f60a694f031c',
    2023: 'fc7e73a945c3c55e',
    2024: 'a39fc4f43de515b3',
    2025: 'fba661ade879a193',
    2026: '0d060b95b014a82e',
    2027: '2b208aa64afc86c4',
    2028: 'e8077cdf40a5e548',
    2029: '275e14f543bdb530',
    2030: 'a1efc79640424225',
    2031: '87b1ca5b934b6582',
    2032: '0ebd46ab70038029',
    2033: '5d2ec60ea9877128',
    2034: 'caad2045079a6ff6',
    2035: '4491f63427b54070',
  },
  'America/New_York': {
    2022: '0c813c15344de382',
    2023: 'a474f6ef20ef05a0',
    2024: 'e66a6ff2883fd10b',
    2025: '3133dbe309e6dfd3',
    2026: '4074d61bb5a4c3f0',
    2027: '16c4435193243d3e',
    2028: '3ceeb6bcf76f42a9',
    2029: 'd5f97a27febe3a35',
    2030: '4fd3022f3b90c248',
    2031: '31605a5990cd67be',
    2032: 'be1f0080f7cda1dc',
    2033: '85c38dae9175c9e4',
    2034: 'cfe143b865a87c60',
    2035: '20d05121147e25e5',
  },
  'America/Los_Angeles': {
    2022: '27ab77563f16394a',
    2023: '2ba67fcc4932e4d9',
    2024: '5869fc27aaa499ef',
    2025: '162b7a9c4d05c4f0',
    2026: 'e48e951fad287da9',
    2027: '2d250bab4e3c3ffe',
    2028: '040c4ac6156b476c',
    2029: 'd6fac404f33b8f27',
    2030: 'f4e05f872fa3f15c',
    2031: '776cb6bc17a4f448',
    2032: '516355118368d9fc',
    2033: 'fd75b5a7665ef999',
    2034: '25e7e16b9c0e1d63',
    2035: '6c8e8e2ea75141f6',
  },
  'Asia/Kolkata': {
    2022: '43a929ccf44a1b31',
    2023: '93f22774d2c081a8',
    2024: '818d28015b7d196a',
    2025: 'dd77e0ddb3a25932',
    2026: 'd403ab0badfd2363',
    2027: '93ffc4c58bfa2919',
    2028: '83ea4b5ada63414d',
    2029: 'dcff40d3ab20381d',
    2030: '0d12a41a358b8357',
    2031: '81a2bb51517ed1ef',
    2032: '48196ea6e5501acb',
    2033: '08af9cae5268a5a0',
    2034: '57cc4b3682c19789',
    2035: 'ba425320512f3aba',
  },
  'Pacific/Auckland': {
    2022: 'fe1cdbb772e5734a',
    2023: '5185c1ea4ed14821',
    2024: '9258b3d26a91825c',
    2025: 'f81f8716d24d492b',
    2026: '7afab2931a84a30b',
    2027: '2f670c4d00c762b0',
    2028: '62f195db17eb7002',
    2029: '8803f749169efaa8',
    2030: 'c9863235fe748193',
    2031: 'de5b4db1714a6abd',
    2032: '1f0a33f3a09ba7bf',
    2033: 'c3298277daafffe6',
    2034: '7b73cad2bfc6b785',
    2035: '0b9a5e54298c1e44',
  },
  'Africa/Nairobi': {
    2022: '124e0f5318b24cc4',
    2023: '5d57d2f5457f98af',
    2024: '5fda9a327031e33d',
    2025: '6f7310576b6e783a',
    2026: 'f91de00a9aa8471f',
    2027: 'b27a8e2f34ab54b7',
    2028: 'e96f2601190d60f1',
    2029: '792737f3bc3296f1',
    2030: 'dde87b13e3619cad',
    2031: '55287e52fa4f6699',
    2032: '7b9ecde059d7b890',
    2033: '6056599e1c18f6d0',
    2034: '7e9e96d5d7a79fbf',
    2035: '6b5df957770db2dc',
  },
}

const TIMES: [number, number][] = [
  [0, 30],
  [12, 0],
  [23, 30],
]
const pad = (n: number) => String(n).padStart(2, '0')

// Must stay byte-for-byte compatible with the generator that produced the
// golden hashes above.
const computeYear = (year: number) => {
  const lines: string[] = []
  const noon: Record<string, string> = {}
  for (
    let d = new Date(year, 0, 1, 12);
    d.getFullYear() === year;
    d.setDate(d.getDate() + 1)
  ) {
    for (const [h, m] of TIMES) {
      vi.setSystemTime(
        new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime()
      )
      const { solution, solutionIndex, tomorrow } = getWordOfDay()
      const key = `${year}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(h)}:${pad(m)}`
      lines.push(`${key} ${solution} ${solutionIndex} ${tomorrow}`)
      if (h === 12) noon[key.slice(0, 10)] = `${solution} ${solutionIndex}`
    }
  }
  const hash = createHash('sha256')
    .update(lines.join('\n'))
    .digest('hex')
    .slice(0, 16)
  return { hash, noon }
}

describe('word of the day is unchanged', () => {
  const originalTZ = process.env.TZ

  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
  })

  afterAll(() => {
    vi.useRealTimers()
    process.env.TZ = originalTZ
  })

  test('word list contents and order are unchanged', () => {
    expect(WORDS.length).toBe(WORDS_COUNT)
    expect(createHash('sha256').update(WORDS.join('\n')).digest('hex')).toBe(
      WORDS_SHA256
    )
  })

  for (const tz of Object.keys(YEAR_HASHES)) {
    test(`same words, puzzle numbers and countdown in ${tz} (2022-2035)`, () => {
      process.env.TZ = tz
      const noon: Record<string, string> = {}
      const actual: Record<number, string> = {}
      for (const year of Object.keys(YEAR_HASHES[tz]).map(Number)) {
        const result = computeYear(year)
        actual[year] = result.hash
        Object.assign(noon, result.noon)
      }
      for (const [date, expected] of Object.entries(NOON_SAMPLES)) {
        expect(`${date} ${noon[date]}`).toBe(`${date} ${expected}`)
      }
      expect(actual).toEqual(YEAR_HASHES[tz])
    })
  }
})
