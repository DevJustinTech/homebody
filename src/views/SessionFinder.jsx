import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarBlank,
  Clock,
  Compass,
  Play,
} from '@phosphor-icons/react'
import { EQUIPMENT, LEVELS } from '../data/exercises.js'
import {
  ENERGY_CHOICES,
  EQUIPMENT_CHOICES,
  TIME_CHOICES,
  recommendSessions,
} from '../lib/finder.js'
import { Link } from '../lib/router.jsx'
import { isoWeekday, routineItems, routineMinutes } from '../lib/stats.js'
import { useStore } from '../lib/store.js'

function equipmentLabel(keys) {
  if (!keys.length) return 'No equipment'
  const labels = keys.map(key => EQUIPMENT[key] || key)
  if (labels.length <= 2) return labels.join(' · ')
  return `${labels.slice(0, 2).join(' · ')} +${labels.length - 2}`
}

function energyLabel(value) {
  return ENERGY_CHOICES.find(choice => choice.value === value)?.label || value
}

function equipmentChoiceLabel(value) {
  return EQUIPMENT_CHOICES.find(choice => choice.value === value)?.label || value
}

export default function SessionFinder() {
  const { routines, weekPlan, customExercises, logs } = useStore()
  const [minutes, setMinutes] = useState(20)
  const [energy, setEnergy] = useState('medium')
  const [equipment, setEquipment] = useState('home')

  const todayRoutine = routines.find(routine => routine.id === weekPlan[isoWeekday()])
  const todayItems = todayRoutine
    ? routineItems(todayRoutine, customExercises)
    : []

  const results = useMemo(
    () =>
      recommendSessions({
        minutes,
        energy,
        equipment,
        routines,
        customExercises,
        logs,
      }),
    [minutes, energy, equipment, routines, customExercises, logs],
  )

  return (
    <div className="page finder-page">
      <Link to="/" className="back-link">
        <ArrowLeft size={16} /> Home
      </Link>

      <header className="page-head">
        <div>
          <p className="eyebrow">Find a session</p>
          <h1>What fits today?</h1>
          <p className="page-lede">
            Tell us how much time and energy you have, and what is already in the
            room. The shortlist is built from your routines, the quick sessions and
            the guided programs.
          </p>
        </div>
        <div className="page-head-figure" aria-hidden="true">
          <Compass size={52} />
          <span className="count-label">No quiz, no score</span>
        </div>
      </header>

      <section className="finder-controls" aria-label="Session filters">
        <fieldset>
          <legend>Time</legend>
          <div className="segmented">
            {TIME_CHOICES.map(choice => (
              <button
                key={choice.value}
                type="button"
                className={minutes === choice.value ? 'is-on' : ''}
                aria-pressed={minutes === choice.value}
                onClick={() => setMinutes(choice.value)}
              >
                {choice.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Energy</legend>
          <div className="segmented">
            {ENERGY_CHOICES.map(choice => (
              <button
                key={choice.value}
                type="button"
                className={energy === choice.value ? 'is-on' : ''}
                aria-pressed={energy === choice.value}
                onClick={() => setEnergy(choice.value)}
                title={choice.hint}
              >
                {choice.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Equipment</legend>
          <div className="segmented">
            {EQUIPMENT_CHOICES.map(choice => (
              <button
                key={choice.value}
                type="button"
                className={equipment === choice.value ? 'is-on' : ''}
                aria-pressed={equipment === choice.value}
                onClick={() => setEquipment(choice.value)}
              >
                {choice.label}
              </button>
            ))}
          </div>
        </fieldset>
      </section>

      {todayRoutine && (
        <div className="finder-plan">
          <div>
            <p className="eyebrow">
              <CalendarBlank size={14} /> On your plan today
            </p>
            <strong>{todayRoutine.name}</strong>
            <span>
              {todayItems.length} {todayItems.length === 1 ? 'exercise' : 'exercises'} ·{' '}
              {routineMinutes(todayRoutine, customExercises)} min
            </span>
          </div>
          <Link
            to={`/play/routine/${todayRoutine.id}`}
            className="btn btn-quiet btn-small"
          >
            <Play size={14} weight="fill" /> Start today&apos;s plan
          </Link>
        </div>
      )}

      <section className="finder-results">
        <div className="section-head">
          <div>
            <p className="eyebrow">The shortlist</p>
            <h2>{results.length ? 'Sessions that fit.' : 'Nothing fits all three.'}</h2>
          </div>
          <p className="section-side">
            {minutes} min · {energyLabel(energy)} energy ·{' '}
            {equipmentChoiceLabel(equipment)}
          </p>
        </div>

        {results.length > 0 ? (
          <ol className="finder-list">
            {results.map((candidate, index) => (
              <li
                key={candidate.id}
                className={'finder-card' + (index === 0 ? ' is-best' : '')}
              >
                <span className="finder-rank">
                  {index === 0 ? 'Best fit' : String(index + 1).padStart(2, '0')}
                </span>
                <div className="finder-card-copy">
                  <p className="eyebrow">
                    {candidate.source}
                    {candidate.next && <span className="finder-badge">Next up</span>}
                    {candidate.done && (
                      <span className="finder-badge is-muted">Done</span>
                    )}
                  </p>
                  <h2>{candidate.title}</h2>
                  <p>{candidate.blurb}</p>
                  <p className="finder-meta">
                    <Clock size={14} /> {candidate.minutes} min
                    <span aria-hidden="true">·</span>
                    {LEVELS[candidate.level - 1]}
                    <span aria-hidden="true">·</span>
                    {equipmentLabel(candidate.equipment)}
                    {candidate.quiet && (
                      <>
                        <span aria-hidden="true">·</span>
                        Quiet
                      </>
                    )}
                  </p>
                </div>
                <Link
                  to={candidate.href}
                  className={
                    'btn btn-small ' + (index === 0 ? 'btn-primary' : 'btn-quiet')
                  }
                >
                  <Play size={14} weight="fill" /> Start
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <div className="empty-state empty-inline finder-empty">
            <h2>Try one small change.</h2>
            <p>
              No session fits all three answers. More time or more equipment will
              widen the shortlist.
            </p>
            <div className="hero-actions">
              {minutes < 45 && (
                <button
                  type="button"
                  className="btn btn-primary btn-small"
                  onClick={() => setMinutes(Math.min(45, minutes + 10))}
                >
                  Give me 10 more minutes
                </button>
              )}
              {equipment !== 'any' && (
                <button
                  type="button"
                  className="btn btn-quiet btn-small"
                  onClick={() => setEquipment('any')}
                >
                  Use anything I have
                </button>
              )}
              <button
                type="button"
                className="btn btn-quiet btn-small"
                onClick={() => {
                  setMinutes(20)
                  setEnergy('medium')
                  setEquipment('home')
                }}
              >
                Reset to 20 minutes
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="finder-foot">
        <p>
          Every option plays in the same guided player. Nothing is saved until you
          finish a session, and nothing leaves this device.
        </p>
        <Link to="/library" className="text-link">
          Browse the library instead <ArrowRight size={16} />
        </Link>
      </section>
    </div>
  )
}
