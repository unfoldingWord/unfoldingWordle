import {
  ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { DEFINITION_CREDITS, VERSE_CREDIT } from './credits'
import { Highlighted } from './Highlighted'
import { useDefinition } from './useDefinition'

type Props = {
  word: string
  children: ReactNode
}

// Where the popup is anchored, and whether a click or tap opened it (rather
// than the keyboard).
type Spot = { x: number; y: number; clicked: boolean }

// Wraps a guess on the board. Clicking or tapping it, or tabbing to it with the
// keyboard, shows what the word means, beside the pointer (or below the guess,
// for the keyboard). The mouse pointer becomes a question mark over a guess,
// but hovering alone doesn't open it.
export const DefinitionTooltip = ({ word, children }: Props) => {
  const [spot, setSpot] = useState<Spot | null>(null)
  const trigger = useRef<HTMLDivElement>(null)
  const id = useId()
  const lowerWord = word.toLowerCase()

  useEffect(() => {
    if (!spot) {
      return
    }
    const close = () => setSpot(null)
    // a click on this guess toggles it in onClick instead
    const closeIfElsewhere = (e: PointerEvent) => {
      if (!trigger.current?.contains(e.target as Node)) {
        close()
      }
    }
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close()
      }
    }
    // the popup is placed relative to the window, so scrolling would leave it
    // behind
    window.addEventListener('scroll', close, true)
    document.addEventListener('pointerdown', closeIfElsewhere)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      window.removeEventListener('scroll', close, true)
      document.removeEventListener('pointerdown', closeIfElsewhere)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [spot])

  return (
    <div
      ref={trigger}
      tabIndex={0}
      aria-label={lowerWord}
      aria-describedby={spot ? id : undefined}
      className="flex cursor-help rounded-sm focus:outline-hidden focus-visible:ring-2 focus-visible:ring-indigo-500"
      onClick={(e) => {
        setSpot(spot ? null : { x: e.clientX, y: e.clientY, clicked: true })
      }}
      onFocus={(e) => {
        if (focusedByKeyboard(e.currentTarget)) {
          const box = e.currentTarget.getBoundingClientRect()
          setSpot({
            x: box.left + box.width / 2,
            y: box.bottom,
            clicked: false,
          })
        }
      }}
      onBlur={() => {
        if (spot && !spot.clicked) {
          setSpot(null)
        }
      }}
    >
      {children}
      {spot &&
        createPortal(
          <DefinitionPopup id={id} word={lowerWord} x={spot.x} y={spot.y} />,
          document.body
        )}
    </div>
  )
}

const focusedByKeyboard = (element: Element) => {
  try {
    return element.matches(':focus-visible')
  } catch {
    return false // :focus-visible isn't supported
  }
}

const OFFSET = 14 // from the pointer
const MARGIN = 8 // from the edges of the window

type PopupProps = { id: string; word: string; x: number; y: number }

const DefinitionPopup = ({ id, word, x, y }: PopupProps) => {
  const definition = useDefinition(word)
  const popup = useRef<HTMLDivElement>(null)

  // Below and to the right of where it was clicked, or above or to the left
  // when there isn't room, always inside the window.
  useLayoutEffect(() => {
    const element = popup.current
    if (!element) {
      return
    }
    const { width, height } = element.getBoundingClientRect()
    const place = (at: number, size: number, room: number) => {
      const after = at + OFFSET
      const before = at - OFFSET - size
      const best = after + size <= room - MARGIN ? after : before
      return Math.max(MARGIN, Math.min(best, room - MARGIN - size))
    }
    element.style.left = `${place(x, width, window.innerWidth)}px`
    element.style.top = `${place(y, height, window.innerHeight)}px`
    element.style.visibility = 'visible'
  }, [x, y, definition])

  if (!definition) {
    return null
  }
  const definitionCredit = DEFINITION_CREDITS[definition.source]

  return (
    <div
      ref={popup}
      id={id}
      role="tooltip"
      // hidden until it has been placed, so it never flashes in the wrong spot
      style={{ visibility: 'hidden' }}
      className="pointer-events-none fixed left-0 top-0 z-30 w-72 max-w-[calc(100vw-16px)] rounded-md border border-gray-200 bg-white p-3 text-left shadow-lg"
    >
      <p className="font-bold text-gray-900">
        {definition.title}
        {definition.partOfSpeech && (
          <span className="ml-2 text-sm font-normal italic text-gray-500">
            {definition.partOfSpeech}
          </span>
        )}
      </p>
      <p className="mt-1 text-sm text-gray-900">{definition.definition}</p>
      {definition.notes?.map((note) => (
        <p key={note} className="mt-1 text-xs italic text-gray-500">
          {note}
        </p>
      ))}
      {definition.verse && (
        <div className="mt-2 border-l-4 border-gray-200 pl-2">
          <p className="text-xs text-gray-900">
            <Highlighted text={definition.verse} word={definition.word} />
          </p>
          {definition.reference && (
            <p className="mt-0.5 text-xs text-gray-500">
              {definition.reference}
            </p>
          )}
        </div>
      )}
      <p className="mt-2 text-[10px] leading-snug text-gray-500">
        {definition.verse &&
          `Verse: ${VERSE_CREDIT.name}, ${VERSE_CREDIT.license}.`}
        {definitionCredit &&
          ` Definition: ${definitionCredit.name}, ${definitionCredit.license}.`}
      </p>
    </div>
  )
}
