import { useEffect, useState } from 'react'
import {
  DefinitionSource,
  loadDefinition,
  WordDefinition,
} from '../../lib/definitions'

type Props = {
  word: string
}

type Credit = { name: string; url: string; license: string; licenseUrl: string }

const CC_BY_SA = {
  license: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
}

const VERSE_CREDIT: Credit = {
  name: 'unfoldingWord® Literal Text (Dec. 2021)',
  url: 'https://www.unfoldingword.org/ult',
  ...CC_BY_SA,
}

const DEFINITION_CREDITS: Partial<Record<DefinitionSource, Credit>> = {
  tw: {
    name: 'unfoldingWord® Translation Words',
    url: 'https://www.unfoldingword.org/utw',
    ...CC_BY_SA,
  },
  stepbible: {
    name: 'STEP Bible',
    url: 'https://www.STEPBible.org',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
}

// Shows the day's word, what it means and the verse it comes from, once the
// game is over. If the definition can't be loaded, it shows nothing.
export const DefinitionPanel = ({ word }: Props) => {
  const [definition, setDefinition] = useState<WordDefinition | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setDefinition(null)
    loadDefinition(word, controller.signal).then(setDefinition, () => {})
    return () => controller.abort()
  }, [word])

  if (!definition) {
    return null
  }

  const definitionCredit = DEFINITION_CREDITS[definition.source]

  return (
    <section
      aria-labelledby="definition-title"
      className="mx-auto mb-6 max-w-sm px-4 text-left"
    >
      <h2 id="definition-title" className="text-lg font-bold text-gray-900">
        {definition.title}
        {definition.partOfSpeech && (
          <span className="ml-2 text-sm font-normal italic text-gray-500">
            {definition.partOfSpeech}
          </span>
        )}
      </h2>
      <p className="mt-1 text-sm text-gray-900">{definition.definition}</p>
      {definition.notes?.map((note) => (
        <p key={note} className="mt-1 text-sm italic text-gray-500">
          {note}
        </p>
      ))}
      {definition.verse && (
        <figure className="mt-3 border-l-4 border-gray-200 pl-3">
          <blockquote className="text-sm text-gray-900">
            <Highlighted text={definition.verse} word={definition.word} />
          </blockquote>
          {definition.reference && (
            <figcaption className="mt-1 text-xs text-gray-500">
              {definition.reference}
            </figcaption>
          )}
        </figure>
      )}
      <p className="mt-3 text-xs text-gray-500">
        {definition.verse && <CreditLine label="Verse" credit={VERSE_CREDIT} />}
        {definitionCredit && (
          <>
            {definition.verse && ' '}
            <CreditLine label="Definition" credit={definitionCredit} />
          </>
        )}
      </p>
    </section>
  )
}

const CreditLine = ({ label, credit }: { label: string; credit: Credit }) => (
  <>
    {label}:{' '}
    <a href={credit.url} target="_blank" rel="noreferrer" className="underline">
      {credit.name}
    </a>
    ,{' '}
    <a
      href={credit.licenseUrl}
      target="_blank"
      rel="noreferrer"
      className="underline"
    >
      {credit.license}
    </a>
    .
  </>
)

// The verse with every whole-word use of the game word in bold.
const Highlighted = ({ text, word }: { text: string; word: string }) => {
  const letters = word.replace(/[^a-z]/gi, '')
  const parts = text.split(new RegExp(`\\b(${letters})\\b`, 'i'))
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? <strong key={i}>{part}</strong> : part
      )}
    </>
  )
}
