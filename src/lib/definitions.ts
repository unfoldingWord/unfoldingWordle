// Each word's definition is a small JSON file in public/definitions/, built by
// scripts/definitions/build-definitions.mjs. The game fetches only the day's
// word, and only after the game is over.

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

export const loadDefinition = async (
  word: string,
  signal?: AbortSignal
): Promise<WordDefinition> => {
  const response = await fetch(definitionUrl(word), { signal })
  if (!response.ok) {
    throw new Error(`No definition for ${word}: HTTP ${response.status}`)
  }
  return response.json()
}
