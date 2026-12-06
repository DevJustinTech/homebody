import { useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  MagnifyingGlass,
  Plus,
  Printer,
  Trash,
} from '@phosphor-icons/react'
import BodyMap, { MuscleLegend } from '../components/BodyMap.jsx'
import {
  CATEGORIES,
  FOCUS_AREAS,
  mergeExercises,
} from '../data/exercises.js'
import { accumulateMuscles } from '../data/muscles.js'
import { Link, navigate } from '../lib/router.jsx'
import {
  formatSet,
  formatSuggestion,
  nextSetSuggestion,
  routineMinutes,
  routineSets,
  targetSeconds,
} from '../lib/stats.js'
import { deleteRoutine, saveRoutine, useStore } from '../lib/store.js'

const ALL = 'all'

export default function RoutineEditor({ id }) {
  const { routines, customExercises, logs, settings } = useStore()
  const catalogue = useMemo(() => mergeExercises(customExercises), [customExercises])
  const existing = id && id !== 'new' ? routines.find(routine => routine.id === id) : null
  const [draft, setDraft] = useState(() => ({
    id: existing?.id || '',
    name: existing?.name || '',
    notes: existing?.notes || '',
    exercises: existing?.exercises?.map(item => ({ ...item })) || [],
  }))
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(ALL)
  const [focus, setFocus] = useState(ALL)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const chosenIds = new Set(draft.exercises.map(item => item.id))
    return catalogue
      .filter(exercise => {
        if (chosenIds.has(exercise.id)) return false
        if (category !== ALL && exercise.category !== category) return false
        if (focus !== ALL && !exercise.focus.includes(focus)) return false
        if (!q) return true
        return [exercise.name, exercise.category, exercise.focus.join(' '), exercise.tags.join(' ')]
          .join(' ')
          .toLowerCase()
          .includes(q)
      })
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
      .slice(0, 8)
  }, [catalogue, query, category, focus, draft.exercises])

  const items = draft.exercises
    .map(item => catalogue.find(exercise => exercise.id === item.id))
    .filter(Boolean)
  const muscles = accumulateMuscles(items)
  const setCount = routineSets(draft, customExercises)
  const minutes = routineMinutes(draft, customExercises)
  const valid = draft.name.trim().length > 0 && draft.exercises.length > 0

  function setItem(index, patch) {
    setDraft(current => ({
      ...current,
      exercises: current.exercises.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    }))
  }

  // Editing "40 sec" should also move the work timer. Otherwise the target and
  // the countdown disagree, which is exactly the sort of thing people notice
  // halfway through a set.
  function setTarget(index, reps) {
    const seconds = targetSeconds(reps)
    setItem(index, seconds ? { reps, work: Math.max(5, Math.min(600, seconds)) } : { reps })
  }

  function addExercise(exercise) {
    setDraft(current => ({
      ...current,
      exercises: [
        ...current.exercises,
        {
          id: exercise.id,
          sets: exercise.sets,
          reps: exercise.reps,
          work: exercise.work,
          rest: exercise.rest,
        },
      ],
    }))
  }

  function removeExercise(index) {
    setDraft(current => ({
      ...current,
      exercises: current.exercises.filter((_, itemIndex) => itemIndex !== index),
    }))
  }

  function moveExercise(index, delta) {
    setDraft(current => {
      const target = index + delta
      if (target < 0 || target >= current.exercises.length) return current
      const next = [...current.exercises]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return { ...current, exercises: next }
    })
  }

  function save(start = false, print = false) {
    if (!valid) return
    const exercises = draft.exercises.map(item => {
      const seconds = targetSeconds(item.reps)
      return seconds ? { ...item, work: Math.max(5, Math.min(600, seconds)) } : item
    })
    const saved = saveRoutine({ ...draft, name: draft.name.trim(), exercises })
    if (print) navigate(`/print/routine/${saved.id}`)
    else navigate(start ? `/play/routine/${saved.id}` : '/plan')
  }

  function remove() {
    if (existing) deleteRoutine(existing.id)
    navigate('/plan')
  }

  if (id && id !== 'new' && !existing) {
    return (
      <div className="page empty-state">
        <h1>Routine not found.</h1>
        <p>It may have been deleted. Build a new one from the plan page.</p>
        <Link to="/plan" className="btn btn-primary">Back to the plan</Link>
      </div>
    )
  }

  return (
    <div className="page routine-editor">
      <Link to="/plan" className="back-link">
        <ArrowLeft size={16} /> Plan
      </Link>

      <header className="editor-head">
        <div className="editor-head-copy">
          <p className="eyebrow">{existing ? 'Edit routine' : 'New routine'}</p>
          <h1>{draft.name.trim() || 'Name your routine.'}</h1>
          <label className="editor-name">
            <span>Routine name</span>
            <input
              type="text"
              value={draft.name}
              onChange={event => setDraft({ ...draft, name: event.target.value })}
              placeholder="Full body, ten minutes"
              maxLength={60}
              autoFocus={!existing}
            />
          </label>
          <p className="editor-summary">
            {items.length} {items.length === 1 ? 'exercise' : 'exercises'} ·{' '}
            {setCount} {setCount === 1 ? 'set' : 'sets'} · {minutes} min
          </p>
        </div>
        <div className="editor-map">
          <BodyMap values={muscles} compact />
          <MuscleLegend values={muscles} limit={5} />
        </div>
      </header>

      <div className="editor-grid">
        <section className="editor-list">
          <div className="section-head">
            <div>
              <p className="eyebrow">The session</p>
              <h2>What are you doing?</h2>
            </div>
            <span className="section-side">{draft.exercises.length} added</span>
          </div>

          {draft.exercises.length === 0 ? (
            <div className="editor-empty">
              <p>No exercises yet. Add one below and set the work.</p>
            </div>
          ) : (
            <ol className="editor-items">
              {draft.exercises.map((item, index) => {
                const exercise = catalogue.find(ex => ex.id === item.id)
                if (!exercise) return null
                const suggestion = nextSetSuggestion(logs, item.id, {
                  reps: item.reps,
                  work: item.work,
                })
                return (
                  <li key={`${item.id}-${index}`} className="editor-item">
                    <span className="editor-index">{String(index + 1).padStart(2, '0')}</span>
                    <div className="editor-item-copy">
                      <h3>{exercise.name}</h3>
                      <p>{exercise.focus.slice(0, 3).join(' · ')}</p>
                      {suggestion && (
                        <p className="editor-suggestion">
                          Last: {formatSet(suggestion.last.set, settings.units)} · Next:{' '}
                          {formatSuggestion(suggestion, settings.units)}
                        </p>
                      )}
                    </div>
                    <label className="editor-field">
                      <span>Sets</span>
                      <span className="stepper">
                        <button
                          type="button"
                          onClick={() => setItem(index, { sets: Math.max(1, item.sets - 1) })}
                          aria-label={`One fewer set of ${exercise.name}`}
                        >
                          −
                        </button>
                        <strong>{item.sets}</strong>
                        <button
                          type="button"
                          onClick={() => setItem(index, { sets: Math.min(10, item.sets + 1) })}
                          aria-label={`One more set of ${exercise.name}`}
                        >
                          +
                        </button>
                      </span>
                    </label>
                    <label className="editor-field">
                      <span>Target</span>
                      <input
                        type="text"
                        value={item.reps}
                        onChange={event => setTarget(index, event.target.value)}
                        aria-label={`Reps or time for ${exercise.name}`}
                      />
                    </label>
                    <label className="editor-field editor-field-rest">
                      <span>Rest (s)</span>
                      <input
                        type="number"
                        min="0"
                        max="180"
                        value={item.rest}
                        onChange={event => setItem(index, { rest: Number(event.target.value) || 0 })}
                        aria-label={`Rest seconds after ${exercise.name}`}
                      />
                    </label>
                    <div className="editor-item-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => moveExercise(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${exercise.name} earlier`}
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => moveExercise(index, 1)}
                        disabled={index === draft.exercises.length - 1}
                        aria-label={`Move ${exercise.name} later`}
                      >
                        <ArrowDown size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => removeExercise(index)}
                        aria-label={`Remove ${exercise.name}`}
                      >
                        <Trash size={15} />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}

          <div className="exercises-panel">
            <div className="section-head">
              <div>
                <p className="eyebrow">Add an exercise</p>
                <h2>From the library.</h2>
              </div>
            </div>

            <label className="search-box">
              <MagnifyingGlass size={18} />
              <span className="sr-only">Search exercises to add</span>
              <input
                type="search"
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="Search squat, core, quiet…"
              />
            </label>

            <div className="picker-filters">
              <label className="field">
                <span>Type</span>
                <select value={category} onChange={event => setCategory(event.target.value)}>
                  <option value={ALL}>Anything</option>
                  {CATEGORIES.map(item => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Body part</span>
                <select value={focus} onChange={event => setFocus(event.target.value)}>
                  <option value={ALL}>All body parts</option>
                  {FOCUS_AREAS.map(item => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </label>
            </div>

            {results.length > 0 ? (
              <ul className="picker-list">
                {results.map(exercise => (
                  <li key={exercise.id}>
                    <div>
                      <strong>{exercise.name}</strong>
                      <span>{exercise.category} · {exercise.focus.slice(0, 2).join(' · ')}</span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-quiet btn-small"
                      onClick={() => addExercise(exercise)}
                    >
                      <Plus size={14} /> Add
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="picker-empty">No matches. Try a broader filter.</p>
            )}
          </div>
        </section>

        <aside className="editor-side">
          <div className="editor-side-block">
            <p className="eyebrow">Notes</p>
            <textarea
              value={draft.notes}
              onChange={event => setDraft({ ...draft, notes: event.target.value })}
              placeholder="A cue for this session: slower down, two reps left, use the chair…"
              rows={4}
            />
          </div>

          <div className="editor-side-block editor-side-facts">
            <p className="eyebrow">Session at a glance</p>
            <dl>
              <div><dt>Exercises</dt><dd>{items.length}</dd></div>
              <div><dt>Sets</dt><dd>{setCount}</dd></div>
              <div><dt>Time</dt><dd>{minutes} min</dd></div>
              <div><dt>Equipment</dt><dd>{items.flatMap(item => item.equipment).filter((v, i, a) => a.indexOf(v) === i).length || 'None'}</dd></div>
            </dl>
          </div>

          <div className="editor-save">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => save(true)}
              disabled={!valid}
            >
              <Check size={16} /> Save &amp; start
            </button>
            <button
              type="button"
              className="btn btn-quiet"
              onClick={() => save(false)}
              disabled={!valid}
            >
              Save routine
            </button>
            <button
              type="button"
              className="btn btn-quiet"
              onClick={() => save(false, true)}
              disabled={!valid}
            >
              <Printer size={16} /> Save &amp; print
            </button>
            {!valid && (
              <p className="editor-hint">Give it a name and at least one exercise.</p>
            )}
            {existing && (
              <div className="editor-delete">
                {confirmDelete ? (
                  <span className="inline-confirm">
                    <button type="button" className="text-btn" onClick={remove}>Delete routine</button>
                    <button type="button" className="text-btn" onClick={() => setConfirmDelete(false)}>Cancel</button>
                  </span>
                ) : (
                  <button type="button" className="text-btn" onClick={() => setConfirmDelete(true)}>
                    Delete this routine
                  </button>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
