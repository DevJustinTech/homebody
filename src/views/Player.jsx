import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Pause,
  Play,
  Plus,
  SkipForward,
  SpeakerHigh,
  SpeakerSlash,
  Trophy,
  X,
} from '@phosphor-icons/react'
import CustomExerciseFigure from '../components/CustomExerciseFigure.jsx'
import ClipFigure from '../rig/ClipFigure.jsx'
import ExerciseFigure from '../rig/ExerciseFigure.jsx'
import { clipFor } from '../rig/clips.js'
import { findExercise, EQUIPMENT } from '../data/exercises.js'
import { programById, sessionExercises } from '../data/programs.js'
import { quickById } from '../data/quick.js'
import { Link, navigate } from '../lib/router.jsx'
import {
  bestSet,
  exerciseHistory,
  exerciseSummary,
  formatSet,
  formatSuggestion,
  nextSetSuggestion,
  setScore,
  targetSeconds,
} from '../lib/stats.js'
import { toKg, unitLabel, weightValue } from '../lib/units.js'
import { logWorkout, markRecent, setSettings, useStore } from '../lib/store.js'
import { beep } from '../lib/sound.js'

function formatClock(total) {
  const safe = Math.max(0, Math.round(total))
  const minutes = Math.floor(safe / 60)
  const seconds = String(safe % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

function targetReps(reps) {
  const match = String(reps).match(/\d+/)
  return match ? Number(match[0]) : 0
}

function resolvePlayable(mode, param, sub, routines, customExercises) {
  if (mode === 'program') {
    const program = programById[param]
    const session = program?.sessions.find(item => item.id === sub)
    if (!program || !session) return null
    return {
      title: session.name,
      context: program.name,
      session,
      backTo: `/program/${program.id}`,
      backLabel: program.name,
      programId: program.id,
      sessionId: session.id,
      routineId: null,
    }
  }
  if (mode === 'routine') {
    const routine = routines.find(item => item.id === param)
    if (!routine) return null
    return {
      title: routine.name,
      context: 'My routine',
      session: { id: routine.id, name: routine.name, exercises: routine.exercises },
      backTo: '/plan',
      backLabel: 'Plan',
      programId: null,
      sessionId: null,
      routineId: routine.id,
    }
  }
  if (mode === 'quick') {
    const session = quickById[param]
    if (!session) return null
    return {
      title: session.name,
      context: 'Quick session',
      session,
      backTo: '/',
      backLabel: 'Home',
      programId: null,
      sessionId: session.id,
      routineId: null,
    }
  }
  if (mode === 'single') {
    const exercise = findExercise(param, customExercises)
    if (!exercise) return null
    return {
      title: exercise.name,
      context: 'Single exercise',
      session: {
        id: `single-${exercise.id}`,
        name: exercise.name,
        exercises: [{ id: exercise.id, sets: 1 }],
      },
      backTo: `/exercise/${exercise.id}`,
      backLabel: exercise.name,
      programId: null,
      sessionId: null,
      routineId: null,
    }
  }
  return null
}

export default function Player({ mode, param, sub }) {
  const { settings, routines, logs, customExercises } = useStore()
  const playable = useMemo(
    () => resolvePlayable(mode, param, sub, routines, customExercises),
    [mode, param, sub, routines, customExercises],
  )
  const items = useMemo(
    () => (playable ? sessionExercises(playable.session, customExercises) : []),
    [playable, customExercises],
  )
  const totalSets = useMemo(() => items.reduce((n, item) => n + item.sets, 0), [items])

  const [index, setIndex] = useState(0)
  const [set, setSet] = useState(1)
  const [phase, setPhase] = useState('work')
  const [remaining, setRemaining] = useState(items[0]?.work ?? 30)
  const [paused, setPaused] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [actualReps, setActualReps] = useState(() => String(targetReps(items[0]?.reps)))
  const [actualLoad, setActualLoad] = useState('')
  const [loggedEntries, setLoggedEntries] = useState([])
  const [newBests, setNewBests] = useState([])
  const doneHeadingRef = useRef(null)
  const endButtonRef = useRef(null)
  const modalRef = useRef(null)
  const keepGoingRef = useRef(null)
  const elapsedRef = useRef(0)
  const finishedRef = useRef(false)
  const entriesRef = useRef([])

  const current = items[index]
  const next = items[index + 1]
  const totalExercises = items.length
  const done = phase === 'done'
  const isTimed = targetSeconds(current?.reps) > 0
  const lastTime = current ? exerciseSummary(logs, current.id).last : null
  const suggestion = current
    ? nextSetSuggestion(logs, current.id, {
        reps: current.reps,
        work: current.work,
      })
    : null

  // Each new work set starts from the target. The load field is prefilled from
  // the last set only as a suggestion; the routine's own target is untouched.
  useEffect(() => {
    if (phase !== 'work' || !current) return
    setActualReps(
      suggestion?.suggestedReps > 0 && targetSeconds(current.reps) === 0
        ? String(suggestion.suggestedReps)
        : String(targetReps(current.reps)),
    )
    setActualLoad(
      suggestion?.suggestedLoad > 0
        ? weightValue(suggestion.suggestedLoad, settings.units)
        : '',
    )
  }, [
    index,
    set,
    phase,
    current,
    suggestion?.suggestedLoad,
    suggestion?.suggestedReps,
    settings.units,
  ])

  const recordSet = useCallback(() => {
    if (!current) return
    const timed = targetSeconds(current.reps) > 0
    const entry = entriesRef.current.find(item => item.exerciseId === current.id) || {
      exerciseId: current.id,
      name: current.name,
      sets: [],
    }
    entry.sets.push({
      reps: timed ? 0 : Math.max(0, Number(actualReps) || targetReps(current.reps)),
      seconds: timed ? Math.max(1, Math.round(current.work)) : 0,
      load: Math.max(0, Math.round(toKg(actualLoad, settings.units) * 100) / 100),
    })
    if (!entriesRef.current.includes(entry)) entriesRef.current.push(entry)
  }, [current, actualReps, actualLoad, settings.units])

  const finish = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    setPhase('done')
    setPaused(true)
    setLoggedEntries(entriesRef.current.map(entry => ({ ...entry, sets: [...entry.sets] })))
    // Compare this session against the log as it was before this workout was
    // written. A first-ever set is a starting point, not a "new" best; the
    // block only appears when a real previous mark has been beaten.
    const bests = entriesRef.current.flatMap(entry => {
      const sessionBest = entry.sets.reduce(
        (top, set) => (!top || setScore(set) > setScore(top) ? set : top),
        null,
      )
      const previous = sessionBest
        ? bestSet(exerciseHistory(logs, entry.exerciseId))
        : null
      if (!sessionBest || !previous || setScore(sessionBest) <= setScore(previous.set)) {
        return []
      }
      return [{
        exerciseId: entry.exerciseId,
        name: entry.name,
        set: sessionBest,
        previous: previous.set,
      }]
    })
    setNewBests(bests)
    if (settings.sound) beep('done')
    const minutes = Math.max(1, Math.round(elapsedRef.current / 60))
    const uniqueExercises = [...new Set(items.map(item => item.id))]
    logWorkout({
      name: playable?.title || 'Session',
      context: playable?.context || '',
      programId: playable?.programId || null,
      sessionId: playable?.sessionId || null,
      routineId: playable?.routineId || null,
      minutes,
      seconds: elapsedRef.current,
      sets: totalSets,
      exerciseIds: uniqueExercises,
      exerciseNames: items.map(item => item.name),
      entries: entriesRef.current,
    })
    uniqueExercises.slice(0, 6).forEach(id => markRecent(id))
  }, [items, logs, playable, settings.sound, totalSets])

  // The finished screen replaces the live session without a route change, so
  // move focus to its heading to make the result land for keyboard and screen
  // reader users too.
  useEffect(() => {
    if (phase !== 'done') return
    doneHeadingRef.current?.focus({ preventScroll: true })
  }, [phase])

  // The end-session dialog takes focus, keeps Tab inside it, closes on Escape
  // and returns focus to the button that opened it.
  useEffect(() => {
    if (!confirmEnd) return
    const previous = document.activeElement
    const endButton = endButtonRef.current
    keepGoingRef.current?.focus()

    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setConfirmEnd(false)
        return
      }
      if (event.key !== 'Tab') return
      const focusable = [
        ...(modalRef.current?.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? []),
      ]
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      const restoreTo = endButton ?? previous
      if (restoreTo instanceof HTMLElement) restoreTo.focus({ preventScroll: true })
    }
  }, [confirmEnd])

  // One-second heartbeat. Everything else reacts to `remaining` reaching zero.
  // The clock stops while the end-session dialog is open, so the set cannot
  // advance while the person is deciding whether to stop.
  useEffect(() => {
    if (paused || phase === 'done' || confirmEnd) return
    const timer = setInterval(() => {
      elapsedRef.current += 1
      setElapsed(elapsedRef.current)
      setRemaining(value => value - 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [paused, phase, confirmEnd])

  // Phase changes happen outside the timer so they can also be triggered by Skip.
  useEffect(() => {
    if (confirmEnd || remaining > 0 || phase === 'done' || !current) return

    if (phase === 'work') {
      recordSet()
      if (set < current.sets) {
        setPhase('rest')
        setRemaining(current.rest)
        if (settings.sound) beep('rest')
      } else if (next) {
        setPhase('rest')
        setRemaining(current.rest)
        if (settings.sound) beep('rest')
      } else {
        finish()
      }
      return
    }

    if (phase === 'rest') {
      if (set < current.sets) {
        setSet(value => value + 1)
        setPhase('work')
        setRemaining(current.work)
        if (settings.sound) beep('work')
      } else if (next) {
        setIndex(value => value + 1)
        setSet(1)
        setPhase('work')
        setRemaining(next.work)
        if (settings.sound) beep('work')
      } else {
        finish()
      }
    }
  }, [remaining, phase, current, next, set, finish, settings.sound, recordSet, confirmEnd])

  const togglePause = useCallback(() => {
    if (phase === 'done') return
    setPaused(value => !value)
  }, [phase])

  const skip = useCallback(() => {
    if (phase === 'done') return
    setPaused(false)
    setRemaining(0)
  }, [phase])

  const addTime = useCallback(() => {
    setRemaining(value => value + 10)
  }, [])

  const previous = useCallback(() => {
    if (phase === 'done') return
    const target = Math.max(0, index - 1)
    setIndex(target)
    setSet(1)
    setPhase('work')
    setRemaining(items[target].work)
    setPaused(false)
  }, [index, items, phase])

  const reset = useCallback(() => {
    setIndex(0)
    setSet(1)
    setPhase('work')
    setRemaining(items[0]?.work ?? 30)
    setPaused(false)
    elapsedRef.current = 0
    setElapsed(0)
    finishedRef.current = false
    entriesRef.current = []
    setLoggedEntries([])
    setNewBests([])
    const first = items[0]
    const firstSuggestion = first
      ? nextSetSuggestion(logs, first.id, { reps: first.reps, work: first.work })
      : null
    setActualReps(
      firstSuggestion?.suggestedReps > 0 && targetSeconds(first?.reps) === 0
        ? String(firstSuggestion.suggestedReps)
        : String(targetReps(first?.reps)),
    )
    setActualLoad(
      firstSuggestion?.suggestedLoad > 0
        ? weightValue(firstSuggestion.suggestedLoad, settings.units)
        : '',
    )
  }, [items, logs, settings.units])

  // Keyboard controls. Ignore them while typing.
  useEffect(() => {
    const onKey = event => {
      const tag = event.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return
      if (event.code === 'Space') {
        event.preventDefault()
        togglePause()
      }
      if (event.code === 'ArrowRight') skip()
      if (event.code === 'ArrowLeft') previous()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [togglePause, skip, previous])

  // Keep the screen awake while a session is running, when the browser allows it.
  useEffect(() => {
    let lock = null
    let cancelled = false
    if ('wakeLock' in navigator && !done) {
      navigator.wakeLock
        .request('screen')
        .then(value => {
          if (cancelled) value.release?.()
          else lock = value
        })
        .catch(() => {})
    }
    return () => {
      cancelled = true
      lock?.release?.()
    }
  }, [done])

  if (!playable || items.length === 0) {
    return (
      <div className="page empty-state">
        <h1>Session not found.</h1>
        <p>It may have been renamed. Pick a program and start from there.</p>
        <Link to="/programs" className="btn btn-primary">All programs</Link>
      </div>
    )
  }

  if (phase === 'done') {
    return (
      <div className="player player-done">
        <div className="player-top page">
          <Link to={playable.backTo} className="icon-btn" aria-label={`Back to ${playable.backLabel}`}>
            <X size={20} />
          </Link>
          <span className="player-context">{playable.context}</span>
          <span />
        </div>
        <div className="page done-panel">
          <div className="done-mark"><Check size={30} weight="bold" /></div>
          <p className="eyebrow">Session complete</p>
          <h1 ref={doneHeadingRef} tabIndex={-1}>Done. That counts.</h1>
          <p className="done-copy">
            Saved on this device: {playable.title}. Nothing was uploaded anywhere.
          </p>
          <div className="done-stats">
            <div><strong>{formatClock(elapsed)}</strong><span>time</span></div>
            <div><strong>{totalSets}</strong><span>{totalSets === 1 ? 'set' : 'sets'}</span></div>
            <div>
              <strong>{totalExercises}</strong>
              <span>{totalExercises === 1 ? 'exercise' : 'exercises'}</span>
            </div>
          </div>
          {newBests.length > 0 && (
            <div className="done-bests">
              <p className="eyebrow">
                <Trophy size={14} weight="fill" aria-hidden="true" />
                {newBests.length === 1 ? 'New personal best' : 'New personal bests'}
              </p>
              <ul>
                {newBests.map(item => (
                  <li key={item.exerciseId}>
                    <span className="done-best-name">{item.name}</span>
                    <span className="done-best-figure">
                      <strong>{formatSet(item.set, settings.units)}</strong>
                      <span>was {formatSet(item.previous, settings.units)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {loggedEntries.length > 0 && (
            <div className="done-log">
              <p className="eyebrow">Logged sets</p>
              <ul>
                {loggedEntries.map(entry => (
                  <li key={entry.exerciseId}>
                    <strong>{entry.name}</strong>
                    <span>{entry.sets.map(set => formatSet(set, settings.units)).join(' · ')}</span>
                  </li>
                ))}
              </ul>
              <p className="done-log-note">
                This is what the progress page and each exercise&apos;s history will use.
              </p>
            </div>
          )}
          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={reset}>
              Repeat session <Play size={16} weight="fill" />
            </button>
            <Link to={playable.backTo} className="btn btn-quiet">
              Back to {playable.backLabel}
            </Link>
            <Link to="/progress" className="btn btn-quiet">
              See progress <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const preview = phase === 'rest' && next && set >= current.sets ? next : current
  const isRest = phase === 'rest'
  const doneSets =
    items.slice(0, index).reduce((n, item) => n + item.sets, 0) +
    (isRest ? set : Math.max(0, set - 1))
  const progress = totalSets ? Math.min(1, doneSets / totalSets) : 0
  const nextLabel = isRest
    ? set < current.sets
      ? `Next: ${current.name}, set ${set + 1} of ${current.sets}`
      : next
        ? `Next: ${next.name}`
        : 'Last set — finish strong'
    : next
      ? `Then: ${next.name}`
      : 'Final exercise'

  return (
    <div className={'player' + (paused ? ' is-paused' : '')}>
      <div className="player-top page">
        <div className="player-title">
          <span>{playable.context}</span>
          <strong>{playable.title}</strong>
        </div>
        <div className="player-top-right">
          <span className="player-clock"><Clock size={15} /> {formatClock(elapsed)}</span>
          <button
            type="button"
            className="icon-btn"
            aria-label={settings.sound ? 'Mute cues' : 'Enable cues'}
            onClick={() => setSettings({ sound: !settings.sound })}
          >
            {settings.sound ? <SpeakerHigh size={18} /> : <SpeakerSlash size={18} />}
          </button>
          <button ref={endButtonRef} type="button" className="icon-btn" aria-label="End session" onClick={() => setConfirmEnd(true)}>
            <X size={19} />
          </button>
        </div>
      </div>

      <div className="player-progress page">
        <div
          className="player-progress-bar"
          role="progressbar"
          aria-label="Session progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <span style={{ width: `${progress * 100}%` }} />
        </div>
        <div className="player-progress-meta">
          <span>{doneSets} of {totalSets} {totalSets === 1 ? 'set' : 'sets'}</span>
          <span>{Math.round(progress * 100)}%</span>
        </div>
      </div>

      <div className="page player-grid">
        <div className={'player-figure' + (isRest ? ' is-resting' : '')}>
          <div className="player-figure-head">
            <span className="eyebrow">
              {isRest ? 'Rest' : `Exercise ${index + 1} of ${totalExercises}`}
            </span>
            <span className="player-set">Set {set} / {current.sets}</span>
          </div>
          {preview.custom ? (
            <CustomExerciseFigure exercise={preview} />
          ) : clipFor(preview) ? (
            <ClipFigure exercise={preview} playing={!paused} />
          ) : (
            <ExerciseFigure exercise={preview} playing={!paused} mat={false} />
          )}
          <div className="player-figure-foot">
            <span>{preview.focus.slice(0, 2).join(' · ')}</span>
            <span>{preview.equipment.length ? preview.equipment.map(key => EQUIPMENT[key]).join(', ') : 'No equipment'}</span>
          </div>
        </div>

        <div className="player-panel">
          {isRest ? (
            <>
              <p className="eyebrow" aria-live="polite">Rest</p>
              <h1>Breathe.</h1>
              <p className="player-rest-next">{nextLabel}</p>
            </>
          ) : (
            <>
              <p className="eyebrow" aria-live="polite">Work · set {set} of {current.sets}</p>
              <h1>{current.name}</h1>
              <p className="player-reps">{isTimed ? `${current.work} sec` : current.reps}</p>
              {lastTime?.entry?.sets?.length > 0 && (
                <p className="player-last">
                  Last time: {lastTime.entry.sets.map(set => formatSet(set, settings.units)).join(' · ')}
                  {suggestion && (
                    <strong> · Next: {formatSuggestion(suggestion, settings.units)}</strong>
                  )}
                </p>
              )}
              <div className="set-log">
                {isTimed ? (
                  <span className="set-log-timed">Timed set · {current.work}s</span>
                ) : (
                  <label>
                    <span>Reps</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={actualReps}
                      onChange={event => setActualReps(event.target.value)}
                      aria-label="Reps completed this set"
                    />
                  </label>
                )}
                <label>
                  <span>Added load</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step={settings.units === 'imperial' ? '1' : '0.5'}
                    value={actualLoad}
                    onChange={event => setActualLoad(event.target.value)}
                    placeholder="0"
                    aria-label={`Added load in ${unitLabel(settings.units)}`}
                  />
                  <em>{unitLabel(settings.units)}</em>
                </label>
              </div>
            </>
          )}

          <div className="player-timer" aria-label={`${remaining} seconds remaining`}>
            <span className="player-time">{formatClock(remaining)}</span>
            <span className="player-phase">{isRest ? 'until next set' : paused ? 'paused' : 'remaining'}</span>
          </div>

          <div className="player-controls">
            <button type="button" className="btn btn-primary btn-play" onClick={togglePause}>
              {paused ? <Play size={18} weight="fill" /> : <Pause size={18} weight="fill" />}
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button type="button" className="btn btn-quiet" onClick={addTime} aria-label="Add ten seconds">
              <Plus size={16} /> 10s
            </button>
            <button type="button" className="btn btn-quiet" onClick={skip}>
              <SkipForward size={16} /> {isRest ? 'Skip rest' : 'Skip set'}
            </button>
            {index > 0 && (
              <button type="button" className="btn btn-quiet btn-icon-only" onClick={previous} aria-label="Previous exercise">
                <ArrowLeft size={17} />
              </button>
            )}
          </div>

          {!isRest && (
            <ul className="player-cues">
              {current.cues.slice(0, 3).map(cue => <li key={cue}>{cue}</li>)}
            </ul>
          )}

          <div className="player-next">
            <span className="eyebrow">Up next</span>
            <p>{nextLabel}</p>
          </div>

          <p className="player-hint">Space to pause · → to skip · ← to go back</p>
        </div>
      </div>

      {confirmEnd && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="end-title" aria-describedby="end-copy">
          <div className="modal" ref={modalRef}>
            <p className="eyebrow">End session</p>
            <h2 id="end-title">Stop here?</h2>
            <p id="end-copy">This session will not be saved to your progress. You can start it again any time.</p>
            <div className="modal-actions">
              <button ref={keepGoingRef} type="button" className="btn btn-quiet" onClick={() => setConfirmEnd(false)}>
                Keep going
              </button>
              <button type="button" className="btn btn-primary" onClick={() => navigate(playable.backTo)}>
                End session
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
