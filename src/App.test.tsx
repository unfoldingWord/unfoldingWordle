import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App'
import { solution } from './lib/words'

const savedGame = () => JSON.parse(localStorage.getItem('gameState') || 'null')

const fetch = vi.fn(async (url: string) =>
  url === `/definitions/${solution.toLowerCase()}.json`
    ? new Response(
        JSON.stringify({
          word: solution.toLowerCase(),
          title: solution.toLowerCase(),
          definition: "Today's definition.",
          reference: 'Genesis 1:1',
          verse: 'In the beginning',
          source: 'drafted',
        })
      )
    : new Response('', { status: 404 })
)

beforeEach(() => {
  vi.stubGlobal('fetch', fetch)
})

afterEach(() => {
  localStorage.clear()
  fetch.mockClear()
  vi.unstubAllGlobals()
})

test('renders App component', () => {
  render(<App />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    'unfoldingWordle'
  )
})

test("restores a player's saved game for today's word", () => {
  localStorage.setItem(
    'gameState',
    JSON.stringify({ guesses: [solution], solution })
  )
  render(<App />)
  expect(savedGame()).toEqual({ guesses: [solution], solution })
})

test("discards a saved game from a previous day's word", () => {
  localStorage.setItem(
    'gameState',
    JSON.stringify({ guesses: ['OLDER'], solution: 'OLDER' })
  )
  render(<App />)
  expect(savedGame()).toEqual({ guesses: [], solution })
})

test("shows the word's definition when a player returns to a finished game", async () => {
  localStorage.setItem(
    'gameState',
    JSON.stringify({ guesses: [solution], solution })
  )
  render(<App />)
  expect(await screen.findByText("Today's definition.")).toBeInTheDocument()
})

test("doesn't load the definition while the game is still being played", () => {
  render(<App />)
  expect(fetch).not.toHaveBeenCalled()
})
