import { PersonSimple } from '@phosphor-icons/react'

// Custom exercises have no demonstration animation. Showing a generic loop
// would imply it was the movement, so this panel says plainly what it is.
export default function CustomExerciseFigure({ exercise, compact = false }) {
  return (
    <div className={'custom-figure' + (compact ? ' custom-figure-compact' : '')}>
      <span className="custom-figure-icon" aria-hidden="true">
        <PersonSimple size={compact ? 26 : 44} />
      </span>
      {!compact && <strong>{exercise.name}</strong>}
      <span>{compact ? 'Custom' : 'Custom movement · follow your cues'}</span>
    </div>
  )
}
