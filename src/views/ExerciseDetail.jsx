import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  Pause,
  PencilSimple,
  Play,
  Plus,
  SpeakerHigh,
  SpeakerSlash,
} from '@phosphor-icons/react'
import BodyMap from '../components/BodyMap.jsx'
import CustomExerciseFigure from '../components/CustomExerciseFigure.jsx'
import ClipFigure from '../rig/ClipFigure.jsx'
import ExerciseFigure from '../rig/ExerciseFigure.jsx'
import { clipFor } from '../rig/clips.js'
import ExerciseCard from '../components/ExerciseCard.jsx'
import {
  EQUIPMENT,
  LEVELS,
  findExercise,
  mergeExercises,
} from '../data/exercises.js'
import { musclesFor } from '../data/muscles.js'
import {
  exerciseSummary,
  formatSet,
  formatSuggestion,
  nextSetSuggestion,
} from '../lib/stats.js'
import { Link } from '../lib/router.jsx'
import {
  addExerciseToRoutine,
  markRecent,
  toggleFavorite,
  useStore,
} from '../lib/store.js'

export default function ExerciseDetail({ id }) {
  const { favorites, routines, logs, settings, customExercises } = useStore()
  const exercise = findExercise(id, customExercises)
  const catalogue = mergeExercises(customExercises)
  const [playing, setPlaying] = useState(true)
  const [routineTarget, setRoutineTarget] = useState(() => routines[0]?.id || '')
  const [added, setAdded] = useState(false)

  if (!exercise) {
    return (
      <div className="page empty-state">
        <h1>Exercise not found.</h1>
        <p>That movement may have moved. The library is the best place to look.</p>
        <Link to="/library" className="btn btn-primary">Back to the library</Link>
      </div>
    )
  }

  const saved = favorites.includes(exercise.id)
  const units = settings.units
  const related = catalogue
    .filter(item => item.id !== exercise.id && item.focus.some(f => exercise.focus.includes(f)))
    .slice(0, 4)
  const equipment = exercise.equipment.length
    ? exercise.equipment.map(key => EQUIPMENT[key])
    : ['No equipment']
  const muscles = musclesFor(exercise)
  const history = exerciseSummary(logs, exercise.id)
  const suggestion = nextSetSuggestion(logs, exercise.id, {
    reps: exercise.reps,
    work: exercise.work,
  })
  const targetId = routines.some(item => item.id === routineTarget)
    ? routineTarget
    : routines[0]?.id || ''

  function addToRoutine() {
    if (!targetId) return
    addExerciseToRoutine(targetId, exercise)
    setAdded(true)
    window.setTimeout(() => setAdded(false), 2200)
  }

  return (
    <div className="page exercise-page">
      <Link to="/library" className="back-link">
        <ArrowLeft size={16} /> Library
      </Link>

      <div className="exercise-layout">
        <div className="exercise-figure-panel">
          <div className="exercise-figure-head">
            <span className="eyebrow">{exercise.category}</span>
            <div className="figure-controls">
              <button
                type="button"
                className="icon-btn"
                onClick={() => setPlaying(p => !p)}
                aria-label={playing ? 'Pause animation' : 'Play animation'}
              >
                {playing ? <Pause size={17} /> : <Play size={17} />}
              </button>
            </div>
          </div>
          {exercise.custom ? (
            <CustomExerciseFigure exercise={exercise} />
          ) : clipFor(exercise) ? (
            <ClipFigure exercise={exercise} playing={playing} />
          ) : (
            <ExerciseFigure exercise={exercise} playing={playing} mat={false} />
          )}
          <div className="figure-caption">
            <span className="figure-caption-text">
              {exercise.custom
                ? 'Custom exercise · no demo animation'
                : playing
                  ? 'Playing on a loop'
                  : 'Paused on the clearest frame'}
            </span>
            <span className="figure-caption-meta">{exercise.position}</span>
          </div>
        </div>

        <div className="exercise-info">
          <p className="eyebrow">{LEVELS[exercise.level - 1]} · {exercise.impact} impact</p>
          <h1>{exercise.name}</h1>
          <p className="exercise-focus">{exercise.focus.join(' · ')}</p>

          <div className="exercise-actions">
            <Link
              to={`/play/single/${exercise.id}`}
              className="btn btn-primary"
              onClick={() => markRecent(exercise.id)}
            >
              Do it now <ArrowRight size={17} />
            </Link>
            <button
              type="button"
              className={'btn btn-quiet' + (saved ? ' is-saved' : '')}
              onClick={() => toggleFavorite(exercise.id)}
              aria-pressed={saved}
            >
              <Heart size={17} weight={saved ? 'fill' : 'regular'} />
              {saved ? 'Saved' : 'Save'}
            </button>
            {exercise.custom && (
              <Link to={`/library/custom/${exercise.id}`} className="btn btn-quiet">
                <PencilSimple size={16} /> Edit
              </Link>
            )}
          </div>

          {routines.length > 0 ? (
            <div className="add-routine">
              <label>
                <span className="sr-only">Routine to add {exercise.name} to</span>
                <select value={targetId} onChange={event => setRoutineTarget(event.target.value)}>
                  {routines.map(routine => (
                    <option key={routine.id} value={routine.id}>{routine.name}</option>
                  ))}
                </select>
              </label>
              <button type="button" className="btn btn-quiet btn-small" onClick={addToRoutine}>
                {added ? <Check size={14} /> : <Plus size={14} />}
                {added ? 'Added' : 'Add to routine'}
              </button>
            </div>
          ) : (
            <p className="add-routine-empty">
              Want this in a session? <Link to="/plan/routine/new">Build a routine</Link>.
            </p>
          )}

          <dl className="fact-list">
            <div>
              <dt>Suggested</dt>
              <dd>
                {exercise.sets} {exercise.sets === 1 ? 'set' : 'sets'} · {exercise.reps}
              </dd>
            </div>
            {suggestion && (
              <div>
                <dt>Next time</dt>
                <dd>{formatSuggestion(suggestion, units)}</dd>
              </div>
            )}
            <div>
              <dt>Work / rest</dt>
              <dd>{exercise.work}s / {exercise.rest}s</dd>
            </div>
            <div>
              <dt>Equipment</dt>
              <dd>{equipment.join(', ')}</dd>
            </div>
            <div>
              <dt>Space</dt>
              <dd>{exercise.space === 'small' ? 'A mat-sized space' : 'A few steps of room'}</dd>
            </div>
            <div>
              <dt>Noise</dt>
              <dd>
                {exercise.quiet ? (
                  <><SpeakerSlash size={15} /> Quiet</>
                ) : (
                  <><SpeakerHigh size={15} /> Has impact</>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="how-grid">
        <section>
          <p className="eyebrow">Set up</p>
          <p>{exercise.setup}</p>
        </section>
        <section>
          <p className="eyebrow">Move</p>
          <p>{exercise.move}</p>
        </section>
        <section>
          <p className="eyebrow">Breathe</p>
          <p>{exercise.breathe}</p>
        </section>
      </div>

      <div className="detail-columns">
        <section className="detail-block">
          <h2>Keep in mind</h2>
          <ul className="cue-list">
            {exercise.cues.map(cue => <li key={cue}>{cue}</li>)}
          </ul>
          {exercise.avoid && (
            <p className="avoid"><strong>Avoid:</strong> {exercise.avoid}</p>
          )}
        </section>
        <section className="detail-block">
          <h2>Make it yours</h2>
          <div className="adjust">
            <p className="eyebrow">Easier</p>
            <p>{exercise.easier}</p>
          </div>
          <div className="adjust">
            <p className="eyebrow">Harder</p>
            <p>{exercise.harder}</p>
          </div>
        </section>
      </div>

      <section className="exercise-muscles">
        <div className="exercise-muscles-copy">
          <p className="eyebrow">Muscles worked</p>
          <h2>What is moving.</h2>
          <p>
            Darker regions carry more of the load; lighter ones help. Use it to
            spot a week that is all push and no pull.
          </p>
        </div>
        <BodyMap values={muscles} />
      </section>

      <section className="exercise-history">
        <div className="section-head">
          <div>
            <p className="eyebrow">Your history</p>
            <h2>{history.sessions ? 'The work so far.' : 'No sets logged yet.'}</h2>
          </div>
          {history.sessions > 0 && (
            <span className="section-side">
              {history.sessions} {history.sessions === 1 ? 'session' : 'sessions'}
            </span>
          )}
        </div>

        {history.sessions > 0 ? (
          <div className="history-layout">
            <div className="history-best">
              <p className="eyebrow">Best set</p>
              <strong>{formatSet(history.best?.set, units)}</strong>
              <span>
                {history.best
                  ? new Date(history.best.log.date).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : ''}
              </span>
              {suggestion && (
                <span className="history-next">
                  Last: {formatSet(suggestion.last.set, units)} · Next:{' '}
                  {formatSuggestion(suggestion, units)}
                </span>
              )}
            </div>
            <ul className="history-list">
              {history.history.slice(0, 6).map(({ log, entry }) => (
                <li key={log.id}>
                  <span className="history-date">
                    {new Date(log.date).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  <strong>
                    {entry?.sets?.length
                      ? entry.sets.map(set => formatSet(set, units)).join(' · ')
                      : `${log.sets || '—'} ${log.sets === 1 ? 'set' : 'sets'}`}
                  </strong>
                  <em>{log.name}</em>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="history-empty">
            Do this exercise as part of a routine or a single set, and every set
            you log will show up here. Nothing leaves this device.
          </p>
        )}
      </section>

      {exercise.tags.length > 0 && (
        <div className="tag-row">
          {exercise.tags.map(tag => <span key={tag} className="tag">#{tag}</span>)}
        </div>
      )}

      {related.length > 0 && (
        <section className="related">
          <div className="section-head">
            <div>
              <p className="eyebrow">Keep moving</p>
              <h2>Related exercises</h2>
            </div>
            <Link to="/library" className="text-link">All exercises <ArrowRight size={16} /></Link>
          </div>
          <div className="ex-grid ex-grid-four">
            {related.map(item => <ExerciseCard key={item.id} exercise={item} compact />)}
          </div>
        </section>
      )}
    </div>
  )
}
