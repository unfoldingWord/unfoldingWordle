import { fireEvent, render, screen } from '@testing-library/react'
import { afterAll, expect, test, vi } from 'vitest'
import { WORDS } from './constants/wordlistULT'
import { solution as wordOfTheDay } from './lib/words'

// A word from the list that isn't today's, played with ?word= (preview mode).
const word = WORDS.find((w) => w.toUpperCase() !== wordOfTheDay)!.toUpperCase()

const savedGame = JSON.stringify({ guesses: ['OLDER'], solution: wordOfTheDay })
const savedStats = JSON.stringify({
  winDistribution: [0, 1, 2, 0, 0, 0],
  gamesFailed: 1,
  currentStreak: 2,
  bestStreak: 3,
  totalGames: 4,
  successRate: 75,
})

afterAll(() => {
  localStorage.clear()
  window.history.replaceState({}, '', '/')
  vi.unstubAllGlobals()
})

const type = (letters: string) => {
  for (const key of letters) {
    fireEvent.keyUp(window, { key, code: `Key${key}` })
  }
  fireEvent.keyUp(window, { key: 'Enter', code: 'Enter' })
}

test('a preview game shows the definition but leaves the saved game and stats alone', async () => {
  localStorage.setItem('gameState', savedGame)
  localStorage.setItem('gameStats', savedStats)
  const fetch = vi.fn(async () => new Response('', { status: 404 }))
  vi.stubGlobal('fetch', fetch)
  // the URL is read when the game's modules load
  window.history.replaceState({}, '', `/?word=${word.toLowerCase()}`)
  const { default: App } = await import('./App')

  render(<App />)
  expect(screen.getByText(/this game isn’t saved/)).toBeInTheDocument()
  type(word)

  expect(fetch).toHaveBeenCalledWith(
    `/definitions/${word.toLowerCase()}.json`,
    expect.anything()
  )
  expect(localStorage.getItem('gameState')).toBe(savedGame)
  expect(localStorage.getItem('gameStats')).toBe(savedStats)
})
