import { useEffect, useState } from 'react'
import { loadDefinition, WordDefinition } from '../../lib/definitions'

// The definition of a word, once it has loaded; null before then, if it can't
// be loaded, or when word is null.
export const useDefinition = (word: string | null) => {
  const [loaded, setLoaded] = useState<{
    word: string
    definition: WordDefinition
  } | null>(null)

  useEffect(() => {
    if (!word) {
      return
    }
    let current = true
    loadDefinition(word).then(
      (definition) => current && setLoaded({ word, definition }),
      () => {}
    )
    return () => {
      current = false
    }
  }, [word])

  return word && loaded?.word === word ? loaded.definition : null
}
