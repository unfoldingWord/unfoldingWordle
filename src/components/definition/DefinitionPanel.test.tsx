import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { DefinitionPanel } from './DefinitionPanel'
import { WordDefinition } from '../../lib/definitions'

const abiud: WordDefinition = {
  word: 'abiud',
  title: 'Abiud',
  definition: 'Abiud was the son of Zerubbabel.',
  notes: ['The Bible mentions 1 other person with this name.'],
  reference: 'Matthew 1:13',
  verse:
    'and Zerubbabel became the father of Abiud, and Abiud became the father of Eliakim,',
  source: 'stepbible',
}

const respondWith = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }))

afterEach(() => {
  vi.unstubAllGlobals()
})

test("fetches the word's definition file and shows it with its verse", async () => {
  const fetch = respondWith(abiud)
  vi.stubGlobal('fetch', fetch)

  render(<DefinitionPanel word="ABIUD" />)

  expect(
    await screen.findByText('Abiud was the son of Zerubbabel.')
  ).toBeInTheDocument()
  expect(fetch).toHaveBeenCalledWith('/definitions/abiud.json', {
    signal: expect.any(AbortSignal),
  })
  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Abiud')
  expect(
    screen.getByText('The Bible mentions 1 other person with this name.')
  ).toBeInTheDocument()
  expect(screen.getByText('Matthew 1:13')).toBeInTheDocument()
  // both uses of the word in the verse are bold
  expect(screen.getAllByText('Abiud', { selector: 'strong' })).toHaveLength(2)
  expect(screen.getByRole('link', { name: 'STEP Bible' })).toHaveAttribute(
    'href',
    'https://www.STEPBible.org'
  )
})

test('credits no outside source for a drafted definition', async () => {
  vi.stubGlobal(
    'fetch',
    respondWith({
      word: 'their',
      title: 'their',
      partOfSpeech: 'determiner',
      definition: 'Belonging to them.',
      reference: 'Genesis 1:11',
      verse: 'fruit trees bearing fruit after their kind',
      source: 'drafted',
    })
  )

  render(<DefinitionPanel word="THEIR" />)

  expect(await screen.findByText('Belonging to them.')).toBeInTheDocument()
  expect(screen.getByText('determiner')).toBeInTheDocument()
  expect(screen.queryByText(/Definition:/)).not.toBeInTheDocument()
  expect(screen.getByText(/Verse:/)).toBeInTheDocument()
})

test('shows nothing when the definition cannot be loaded', async () => {
  const fetch = respondWith({}, 404)
  vi.stubGlobal('fetch', fetch)

  const { container } = render(<DefinitionPanel word="ABIUD" />)

  await waitFor(() => expect(fetch).toHaveBeenCalled())
  expect(container).toBeEmptyDOMElement()
})
