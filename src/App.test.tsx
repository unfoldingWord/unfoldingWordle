import { render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import App from './App'
import { solution } from './lib/words'

const savedGame = () => JSON.parse(localStorage.getItem('gameState') || 'null')

afterEach(() => {
  localStorage.clear()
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
