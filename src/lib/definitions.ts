// Each word's definition is a small JSON file in public/definitions/, built by
// scripts/definitions/build-definitions.mjs. The game fetches a word's file
// only when it is needed: after the game is over (the day's word), or when a
// player hovers over or taps a guess.

export type DefinitionSource = 'tw' | 'stepbible' | 'drafted' | 'manual'

export type WordDefinition = {
  word: string
  title: string
  partOfSpeech?: string
  definition: string
  notes?: string[]
  reference?: string
  verse?: string
  source: DefinitionSource
}

export const definitionUrl = (word: string) =>
  `${import.meta.env.BASE_URL}definitions/${word.toLowerCase()}.json`

// Each word is fetched once per page load; a failed fetch is tried again
// next time.
const cache = new Map<string, Promise<WordDefinition>>()

export const loadDefinition = (word: string): Promise<WordDefinition> => {
  const key = word.toLowerCase()
  let definition = cache.get(key)
  if (!definition) {
    definition = fetch(definitionUrl(key)).then((response) => {
      if (!response.ok) {
        throw new Error(`No definition for ${key}: HTTP ${response.status}`)
      }
      return response.json() as Promise<WordDefinition>
    })
    definition.catch(() => cache.delete(key))
    cache.set(key, definition)
  }
  return definition
}

// For tests.
export const clearDefinitionCache = () => cache.clear()
