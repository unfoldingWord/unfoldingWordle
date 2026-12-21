import { getGuessStatuses } from '../../lib/statuses'
import { DefinitionTooltip } from '../definition/DefinitionTooltip'
import { Cell } from './Cell'

type Props = {
  guess: string
}

export const CompletedRow = ({ guess }: Props) => {
  const statuses = getGuessStatuses(guess)

  return (
    <div className="flex justify-center mb-1">
      <DefinitionTooltip word={guess}>
        {guess.split('').map((letter, i) => (
          <Cell key={i} value={letter} status={statuses[i]} />
        ))}
      </DefinitionTooltip>
    </div>
  )
}
