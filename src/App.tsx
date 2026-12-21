import { InformationCircleIcon } from '@heroicons/react/24/outline'
import { ChartBarIcon } from '@heroicons/react/24/outline'
import { useState, useEffect } from 'react'
import { Alert } from './components/alerts/Alert'
import { DefinitionPanel } from './components/definition/DefinitionPanel'
import { Grid } from './components/grid/Grid'
import { Keyboard } from './components/keyboard/Keyboard'
import { AboutModal } from './components/modals/AboutModal'
import { InfoModal } from './components/modals/InfoModal'
import { StatsModal } from './components/modals/StatsModal'
import { WIN_MESSAGES } from './constants/strings'
import { isWordInWordList } from './lib/words'
import { isPreview, solution } from './lib/game'
import { addStatsForCompletedGame, loadStats } from './lib/stats'
import {
  loadGameStateFromLocalStorage,
  saveGameStateToLocalStorage,
} from './lib/localStorage'
// import { relative } from 'path/posix'

const ALERT_TIME_MS = 2000

function App() {
  const [currentGuess, setCurrentGuess] = useState('')
  const [isGameWon, setIsGameWon] = useState(false)
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false)
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false)
  const [isNotEnoughLetters, setIsNotEnoughLetters] = useState(false)
  const [isStatsModalOpen, setIsStatsModalOpen] = useState(false)
  const [isWordNotFoundAlertOpen, setIsWordNotFoundAlertOpen] = useState(false)
  const [isGameLost, setIsGameLost] = useState(false)
  const [successAlert, setSuccessAlert] = useState('')
  const [guesses, setGuesses] = useState<string[]>(() => {
    if (isPreview) {
      return []
    }
    const loaded = loadGameStateFromLocalStorage()
    if (loaded?.solution !== solution) {
      return []
    }
    const gameWasWon = loaded.guesses.includes(solution)
    if (gameWasWon) {
      setIsGameWon(true)
    }
    if (loaded.guesses.length === 6 && !gameWasWon) {
      setIsGameLost(true)
    }
    return loaded.guesses
  })

  const [stats, setStats] = useState(() => loadStats())

  useEffect(() => {
    if (!isPreview) {
      saveGameStateToLocalStorage({ guesses, solution })
    }
  }, [guesses])

  useEffect(() => {
    if (isGameWon) {
      setSuccessAlert(
        WIN_MESSAGES[Math.floor(Math.random() * WIN_MESSAGES.length)]
      )
      setTimeout(() => {
        setSuccessAlert('')
        setIsStatsModalOpen(!isPreview)
      }, ALERT_TIME_MS)
    }
    if (isGameLost && !isPreview) {
      setTimeout(() => {
        setIsStatsModalOpen(true)
      }, ALERT_TIME_MS)
    }
  }, [isGameWon, isGameLost])

  const onChar = (value: string) => {
    if (currentGuess.length < 5 && guesses.length < 6 && !isGameWon) {
      setCurrentGuess(`${currentGuess}${value}`)
    }
  }

  const onDelete = () => {
    setCurrentGuess(currentGuess.slice(0, -1))
  }

  const onEnter = () => {
    if (isGameWon || isGameLost) {
      return
    }
    if (!(currentGuess.length === 5)) {
      setIsNotEnoughLetters(true)
      return setTimeout(() => {
        setIsNotEnoughLetters(false)
      }, ALERT_TIME_MS)
    }

    if (!isWordInWordList(currentGuess)) {
      setIsWordNotFoundAlertOpen(true)
      return setTimeout(() => {
        setIsWordNotFoundAlertOpen(false)
      }, ALERT_TIME_MS)
    }

    const winningWord = currentGuess === solution

    if (currentGuess.length === 5 && guesses.length < 6 && !isGameWon) {
      setGuesses([...guesses, currentGuess])
      setCurrentGuess('')

      if (winningWord) {
        if (!isPreview) {
          setStats(addStatsForCompletedGame(stats, guesses.length))
        }
        return setIsGameWon(true)
      }

      if (guesses.length === 5) {
        if (!isPreview) {
          setStats(addStatsForCompletedGame(stats, guesses.length + 1))
        }
        setIsGameLost(true)
      }
    }
  }

  return (
    <div className="py-8 max-w-7xl mx-auto sm:px-6 lg:px-8">
      <div className="flex w-80 mx-auto items-center mb-8">
        <div className="grow" style={{ fontFamily: 'Avenir' }}>
          <a
            href="https://www.unfoldingword.org"
            className=""
            target="_blank"
            rel="noreferrer"
          >
            <img
              src="./logo192.png"
              alt="logo"
              style={{
                width: '50px',
                display: 'inline',
                marginRight: '-2px',
                float: 'left',
              }}
            />
            <h1 className="text-xl leading-7 font-bold">
              <span style={{ fontSize: '1.2em' }}>
                <span style={{ fontWeight: 400 }}>unfolding</span>
                <span style={{ color: '#31ADE3' }}>Word</span>le
                <span
                  style={{
                    fontWeight: 100,
                    fontSize: '0.5em',
                    position: 'relative',
                    top: '-1em',
                  }}
                >
                  ™
                </span>
              </span>
            </h1>
          </a>
          <p
            className="text-sm leading-5 italic tracking-wider grow"
            style={{ fontSize: '0.91em' }}
          >
            A Daily Bible Word Game
          </p>
        </div>
        <InformationCircleIcon
          className="h-6 w-6 cursor-pointer"
          strokeWidth={2}
          onClick={() => setIsInfoModalOpen(true)}
        />
        <ChartBarIcon
          className="h-6 w-6 cursor-pointer"
          strokeWidth={2}
          onClick={() => setIsStatsModalOpen(true)}
        />
      </div>
      {isPreview && (
        <p className="mx-auto mb-4 max-w-sm rounded-md bg-blue-100 px-4 py-2 text-center text-sm text-blue-600">
          Preview of “{solution}”: this game isn’t saved and doesn’t change your
          stats.{' '}
          <a href="./" className="underline">
            Today’s game
          </a>
        </p>
      )}
      <Grid guesses={guesses} currentGuess={currentGuess} />
      {(isGameWon || isGameLost) && <DefinitionPanel word={solution} />}
      <Keyboard
        onChar={onChar}
        onDelete={onDelete}
        onEnter={onEnter}
        guesses={guesses}
      />
      <InfoModal
        isOpen={isInfoModalOpen}
        handleClose={() => setIsInfoModalOpen(false)}
      />
      <StatsModal
        isOpen={isStatsModalOpen}
        handleClose={() => setIsStatsModalOpen(false)}
        guesses={guesses}
        gameStats={stats}
        // a preview game has no result to count down from or share
        isGameLost={isGameLost && !isPreview}
        isGameWon={isGameWon && !isPreview}
        handleShare={() => {
          setSuccessAlert('Game copied to clipboard')
          return setTimeout(() => setSuccessAlert(''), ALERT_TIME_MS)
        }}
      />
      <AboutModal
        isOpen={isAboutModalOpen}
        handleClose={() => setIsAboutModalOpen(false)}
      />

      <button
        type="button"
        className="mx-auto mt-8 flex items-center px-2.5 py-1.5 border border-transparent text-xs font-medium rounded-sm text-indigo-700 bg-indigo-100 hover:bg-indigo-200 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 select-none"
        onClick={() => setIsAboutModalOpen(true)}
      >
        About this game
      </button>

      <Alert message="Not enough letters" isOpen={isNotEnoughLetters} />
      <Alert
        message="Word not found in the unfoldingWord English ULT."
        isOpen={isWordNotFoundAlertOpen}
      />
      <Alert message={`The word was ${solution}`} isOpen={isGameLost} />
      <Alert
        message={successAlert}
        isOpen={successAlert !== ''}
        variant="success"
      />
    </div>
  )
}

export default App
