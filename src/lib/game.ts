import { WORDS } from '../constants/wordlistULT'
import { solution as wordOfTheDay } from './words'

// Preview mode lets a developer play any word from the list, to see how it
// looks once the puzzle is over: run `npm start` and open
// http://localhost:3000/?word=abiud. A preview game is never saved, doesn't
// change stats and can't be shared, so today's real game is left alone.
// Production builds ignore ?word, so players never see it.
export const getPreviewWord = (
  search: string,
  enabled: boolean = import.meta.env.DEV
): string | null => {
  if (!enabled) {
    return null
  }
  const word = new URLSearchParams(search).get('word')?.toLowerCase()
  return word && WORDS.includes(word) ? word.toUpperCase() : null
}

export const previewWord = getPreviewWord(window.location.search)

export const isPreview = previewWord !== null

// The word being played: today's word, unless this is a preview.
export const solution = previewWord ?? wordOfTheDay
