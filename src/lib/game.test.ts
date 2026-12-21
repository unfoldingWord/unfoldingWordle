import { expect, test } from 'vitest'
import { getPreviewWord, isPreview, solution } from './game'
import { solution as wordOfTheDay } from './words'

test("without ?word, the game plays today's word", () => {
  expect(isPreview).toBe(false)
  expect(solution).toBe(wordOfTheDay)
})

test('?word picks any word from the list, in any case', () => {
  expect(getPreviewWord('?word=abiud', true)).toBe('ABIUD')
  expect(getPreviewWord('?word=Abiud', true)).toBe('ABIUD')
})

test('?word is ignored for words not in the list', () => {
  expect(getPreviewWord('?word=zzzzz', true)).toBeNull()
  expect(getPreviewWord('?word=', true)).toBeNull()
  expect(getPreviewWord('', true)).toBeNull()
})

test('production builds ignore ?word', () => {
  expect(getPreviewWord('?word=abiud', false)).toBeNull()
})
