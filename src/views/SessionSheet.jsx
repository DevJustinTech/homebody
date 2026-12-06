import { ArrowLeft, Printer } from '@phosphor-icons/react'
import {
  programById,
  sessionExercises,
  sessionMinutes,
} from '../data/programs.js'
import { Link } from '../lib/router.jsx'
import {
  formatSet,
  lastLoggedSet,
  routineItems,
  routineMinutes,
  routineSets,
} from '../lib/stats.js'
import { useStore } from '../lib/store.js'

function prescription(item) {
  const sets = item.sets || 1
  const target = item.reps || (item.work ? `${item.work} sec` : '')
  return `${sets} ${sets === 1 ? 'set' : 'sets'}${target ? ` × ${target}` : ''}`
}

function SheetExercise({ item, index, logs, units }) {
  const last = lastLoggedSet(logs, item.id)
  return (
    <li className="sheet-ex">
      <div className="sheet-ex-head">
        <span className="sheet-index">{String(index + 1).padStart(2, '0')}</span>
        <div>
          <h2>{item.name}</h2>
          <p className="sheet-ex-meta">
            {item.category} · {item.focus.slice(0, 3).join(' · ')}
          </p>
        </div>
        <div className="sheet-prescription">
          <strong>{prescription(item)}</strong>
          <span>{item.rest ? `${item.rest} sec rest` : 'No set rest'}</span>
        </div>
      </div>

      <div className="sheet-ex-body">
        <div className="sheet-copy">
          <p><strong>Set up.</strong> {item.setup}</p>
          <p><strong>Move.</strong> {item.move}</p>
          <ul className="sheet-cues">
            {(item.cues || []).map(cue => <li key={cue}>{cue}</li>)}
          </ul>
          {item.easier && (
            <p className="sheet-easier"><strong>Easier:</strong> {item.easier}</p>
          )}
          {item.harder && (
            <p className="sheet-harder"><strong>Harder:</strong> {item.harder}</p>
          )}
        </div>

        <div className="sheet-track">
          <div className="sheet-track-row">
            <span>Sets</span>
            {Array.from({ length: item.sets || 1 }, (_, setIndex) => (
              <span key={setIndex} className="sheet-box" aria-hidden="true" />
            ))}
          </div>
          {last?.set && (
            <p className="sheet-last">Last time: {formatSet(last.set, units)}</p>
          )}
          <div className="sheet-track-row">
            <span>Load</span>
            <span className="sheet-line" />
          </div>
          <div className="sheet-track-row">
            <span>Notes</span>
            <span className="sheet-line" />
          </div>
        </div>
      </div>
    </li>
  )
}

export default function SessionSheet({ kind, id, sessionId }) {
  const { routines, customExercises, logs, settings } = useStore()

  let title = ''
  let context = ''
  let notes = ''
  let items = []
  let minutes = 0
  let sets = 0
  let backTo = '/'
  let backLabel = 'Back'

  if (kind === 'routine') {
    const routine = routines.find(item => item.id === id)
    if (routine) {
      title = routine.name
      context = 'Your routine'
      notes = routine.notes || ''
      items = routineItems(routine, customExercises)
      minutes = routineMinutes(routine, customExercises)
      sets = routineSets(routine, customExercises)
      backTo = `/plan/routine/${routine.id}`
      backLabel = 'Back to routine'
    }
  } else if (kind === 'program') {
    const program = programById[id]
    const session = program?.sessions.find(item => item.id === sessionId)
    if (program && session) {
      const index = program.sessions.indexOf(session)
      title = session.name
      context = `${program.name} · Session ${index + 1} of ${program.sessions.length}`
      items = sessionExercises(session, customExercises)
      minutes = sessionMinutes(session, customExercises)
      sets = items.reduce((total, item) => total + (item.sets || 1), 0)
      backTo = `/program/${program.id}`
      backLabel = program.name
    }
  }

  if (!title || items.length === 0) {
    return (
      <div className="page empty-state">
        <p className="eyebrow">Session sheet</p>
        <h1>Nothing to print.</h1>
        <p>The routine or session may have been renamed or deleted.</p>
        <Link to="/plan" className="btn btn-primary">Back to the plan</Link>
      </div>
    )
  }

  return (
    <div className="sheet-wrap">
      <div className="sheet-actions">
        <Link to={backTo} className="btn btn-quiet btn-small">
          <ArrowLeft size={15} /> {backLabel}
        </Link>
        <button
          type="button"
          className="btn btn-primary btn-small"
          onClick={() => window.print()}
        >
          <Printer size={15} /> Print sheet
        </button>
      </div>

      <article className="sheet">
        <header className="sheet-head">
          <div>
            <p className="sheet-brand">homebody</p>
            <p className="sheet-kicker">Session sheet</p>
            <h1>{title}</h1>
            <p className="sheet-context">{context}</p>
          </div>
          <div className="sheet-facts">
            <div><strong>{items.length}</strong><span>exercises</span></div>
            <div><strong>{sets}</strong><span>sets</span></div>
            <div><strong>{minutes}</strong><span>min</span></div>
          </div>
        </header>

        <div className="sheet-meta">
          <span className="sheet-field"><span>Date</span><span className="sheet-line" /></span>
          <span className="sheet-field"><span>How it felt</span><span className="sheet-line" /></span>
        </div>

        {notes && <p className="sheet-notes"><strong>Session notes.</strong> {notes}</p>}
        <p className="sheet-intro">
          Move within a comfortable range. Stop if you feel sharp pain. Tick each set
          when it is done, and use the load and notes lines for what you actually did.
        </p>

        <ol className="sheet-list">
          {items.map((item, index) => (
            <SheetExercise
              key={`${item.id}-${index}`}
              item={item}
              index={index}
              logs={logs}
              units={settings.units}
            />
          ))}
        </ol>

        <section className="sheet-blank">
          <h2>After the session</h2>
          <p>What felt good? What would you change next time?</p>
          <div className="sheet-blank-lines" />
        </section>

        <footer className="sheet-foot">
          <span>homebody · Strong where you are.</span>
          <span>Guidance, not medical advice.</span>
          <span>No account. No tracking.</span>
        </footer>
      </article>
    </div>
  )
}
