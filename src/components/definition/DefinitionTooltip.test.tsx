import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { CompletedRow } from '../grid/CompletedRow'
import { WordDefinition } from '../../lib/definitions'

const aaron: WordDefinition = {
  word: 'aaron',
  title: 'Aaron',
  definition: 'Aaron was the older brother of Moses.',
  reference: 'Exodus 4:14',
  verse: 'Is not Aaron the Levite your brother?',
  source: 'stepbible',
}

const fetch = vi.fn(async (url: string) =>
  url === '/definitions/aaron.json'
    ? new Response(JSON.stringify(aaron))
    : new Response('', { status: 404 })
)

beforeEach(() => {
  vi.stubGlobal('fetch', fetch)
})

afterEach(() => {
  fetch.mockClear()
  vi.unstubAllGlobals()
})

const guess = () => screen.getByLabelText('aaron')

test('hovering over a guess does nothing until it is clicked', async () => {
  render(<CompletedRow guess="AARON" />)

  fireEvent.pointerEnter(guess(), { pointerType: 'mouse' })
  fireEvent.pointerMove(guess(), { pointerType: 'mouse' })
  await act(async () => {})
  expect(fetch).not.toHaveBeenCalled()
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()

  fireEvent.click(guess())
  const popup = await screen.findByRole('tooltip')
  expect(popup).toHaveTextContent('Aaron was the older brother of Moses.')
  expect(popup).toHaveTextContent('Exodus 4:14')
  expect(screen.getByText('Aaron', { selector: 'strong' })).toBeInTheDocument()
  expect(popup).toHaveTextContent('Definition: STEP Bible, CC BY 4.0.')
  expect(guess()).toHaveAttribute('aria-describedby', popup.id)

  // it stays open when the mouse moves away
  fireEvent.pointerLeave(guess(), { pointerType: 'mouse' })
  expect(screen.getByRole('tooltip')).toBeInTheDocument()
})

test('clicking the guess again, clicking elsewhere or Escape closes it', async () => {
  render(
    <>
      <CompletedRow guess="AARON" />
      <button>elsewhere</button>
    </>
  )
  const open = async () => {
    fireEvent.pointerDown(guess())
    fireEvent.click(guess())
    expect(await screen.findByRole('tooltip')).toBeInTheDocument()
  }

  await open()
  fireEvent.pointerDown(guess())
  fireEvent.click(guess())
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()

  await open()
  fireEvent.pointerDown(screen.getByText('elsewhere'))
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()

  await open()
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
})

test('each word is fetched only once', async () => {
  render(<CompletedRow guess="AARON" />)

  for (let i = 0; i < 3; i++) {
    fireEvent.click(guess())
    await screen.findByRole('tooltip')
    fireEvent.click(guess())
  }
  expect(fetch).toHaveBeenCalledTimes(1)
})

test('shows nothing for a word without a definition', async () => {
  render(<CompletedRow guess="ZZZZZ" />)

  fireEvent.click(screen.getByLabelText('zzzzz'))
  await act(async () => {})
  expect(fetch).toHaveBeenCalledWith('/definitions/zzzzz.json')
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
})
