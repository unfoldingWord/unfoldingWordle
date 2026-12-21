// The verse with every whole-word use of the game word in bold.
export const Highlighted = ({ text, word }: { text: string; word: string }) => {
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
