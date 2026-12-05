import { useState } from 'react'
import { ArrowLeft, Check, Trash } from '@phosphor-icons/react'
import BodyMap, { MuscleLegend } from '../components/BodyMap.jsx'
import CustomExerciseFigure from '../components/CustomExerciseFigure.jsx'
import {
  CATEGORIES,
  EQUIPMENT,
  FOCUS_AREAS,
  LEVELS,
} from '../data/exercises.js'
import { accumulateMuscles } from '../data/muscles.js'
import { Link, navigate } from '../lib/router.jsx'
import { targetSeconds } from '../lib/stats.js'
import {
  newCustomExercise,
  validateCustomExercise,
} from '../lib/customExercises.js'
import {
  deleteCustomExercise,
  saveCustomExercise,
  useStore,
} from '../lib/store.js'

const IMPACTS = ['low', 'medium', 'high']
const SPACES = ['small', 'medium']
const POSITIONS = ['standing', 'floor', 'wall', 'hanging']

export default function CustomExerciseEditor({ id }) {
  const { customExercises } = useStore()
  const existing =
    id && id !== 'new'
      ? customExercises.find(exercise => exercise.id === id)
      : null
  const [draft, setDraft] = useState(() => ({
    ...(existing || newCustomExercise()),
  }))
  const [cuesText, setCuesText] = useState(() => (existing?.cues || []).join('\n'))
  const [errors, setErrors] = useState([])
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (id && id !== 'new' && !existing) {
    return (
      <div className="page empty-state">
        <h1>Exercise not found.</h1>
        <p>It may have been deleted. Build a new one from the library.</p>
        <Link to="/library" className="btn btn-primary">Back to the library</Link>
      </div>
    )
  }

  const muscles = accumulateMuscles([draft])
  const preview = { ...draft, name: draft.name.trim() || 'Your exercise' }

  function setField(patch) {
    setDraft(current => ({ ...current, ...patch }))
  }

  function toggleFocus(area) {
    setDraft(current => ({
      ...current,
      focus: current.focus.includes(area)
        ? current.focus.filter(item => item !== area)
        : [...current.focus, area],
    }))
  }

  function toggleEquipment(key) {
    setDraft(current => ({
      ...current,
      equipment: current.equipment.includes(key)
        ? current.equipment.filter(item => item !== key)
        : [...current.equipment, key],
    }))
  }

  function setTarget(reps) {
    const seconds = targetSeconds(reps)
    setField(seconds ? { reps, work: Math.max(5, Math.min(600, seconds)) } : { reps })
  }

  function save() {
    const issues = validateCustomExercise(draft)
    setErrors(issues)
    if (issues.length) return
    const saved = saveCustomExercise({
      ...draft,
      cues: cuesText.split('\n').map(cue => cue.trim()).filter(Boolean),
    })
    navigate(`/exercise/${saved.id}`)
  }

  function remove() {
    if (existing) deleteCustomExercise(existing.id)
    navigate('/library')
  }

  return (
    <div className="page custom-editor">
      <Link to="/library" className="back-link">
        <ArrowLeft size={16} /> Library
      </Link>

      <header className="editor-head">
        <div className="editor-head-copy">
          <p className="eyebrow">{existing ? 'Edit exercise' : 'New exercise'}</p>
          <h1>{draft.name.trim() || 'Name your movement.'}</h1>
          <label className="editor-name">
            <span>Exercise name</span>
            <input
              type="text"
              value={draft.name}
              onChange={event => setField({ name: event.target.value })}
              placeholder="Towel row, slow squat, my warm-up…"
              maxLength={60}
              autoFocus={!existing}
            />
          </label>
          <p className="editor-summary">
            {draft.focus.join(' · ') || 'Choose a body part'} ·{' '}
            {draft.sets} {draft.sets === 1 ? 'set' : 'sets'} · {draft.reps}
          </p>
        </div>
        <div className="editor-map">
          <BodyMap values={muscles} compact />
          <MuscleLegend values={muscles} limit={5} />
        </div>
      </header>

      <div className="editor-grid">
        <section className="editor-list">
          <div className="custom-form-section">
            <div className="section-head">
              <div>
                <p className="eyebrow">The basics</p>
                <h2>What is it, and what does it train?</h2>
              </div>
            </div>

            <div className="custom-form-grid">
              <label className="field">
                <span>Type</span>
                <select
                  value={draft.category}
                  onChange={event => setField({ category: event.target.value })}
                >
                  {CATEGORIES.map(item => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Level</span>
                <select
                  value={draft.level}
                  onChange={event => setField({ level: Number(event.target.value) })}
                >
                  {LEVELS.map((label, index) => (
                    <option key={label} value={index + 1}>{label}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Impact</span>
                <select
                  value={draft.impact}
                  onChange={event => setField({ impact: event.target.value })}
                >
                  {IMPACTS.map(item => (
                    <option key={item} value={item}>
                      {item[0].toUpperCase() + item.slice(1)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Space</span>
                <select
                  value={draft.space}
                  onChange={event => setField({ space: event.target.value })}
                >
                  {SPACES.map(item => (
                    <option key={item} value={item}>
                      {item[0].toUpperCase() + item.slice(1)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Position</span>
                <select
                  value={draft.position}
                  onChange={event => setField({ position: event.target.value })}
                >
                  {POSITIONS.map(item => (
                    <option key={item} value={item}>
                      {item[0].toUpperCase() + item.slice(1)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="check custom-check">
                <input
                  type="checkbox"
                  checked={draft.quiet}
                  onChange={event => setField({ quiet: event.target.checked })}
                />
                <span>Quiet enough for an apartment</span>
              </label>
            </div>

            <div className="custom-chip-block">
              <span className="filter-label">Body parts</span>
              <div className="chip-row">
                {FOCUS_AREAS.map(area => (
                  <button
                    key={area}
                    type="button"
                    className={'chip' + (draft.focus.includes(area) ? ' is-on' : '')}
                    aria-pressed={draft.focus.includes(area)}
                    onClick={() => toggleFocus(area)}
                  >
                    {area}
                  </button>
                ))}
              </div>
            </div>

            <div className="custom-chip-block">
              <span className="filter-label">Equipment</span>
              <div className="chip-row">
                {Object.entries(EQUIPMENT).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={'chip' + (draft.equipment.includes(key) ? ' is-on' : '')}
                    aria-pressed={draft.equipment.includes(key)}
                    onClick={() => toggleEquipment(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="custom-form-section">
            <div className="section-head">
              <div>
                <p className="eyebrow">The set</p>
                <h2>How much, and for how long?</h2>
              </div>
            </div>
            <div className="custom-form-grid custom-form-grid-four">
              <label className="field">
                <span>Sets</span>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={draft.sets}
                  onChange={event => setField({ sets: Number(event.target.value) || 1 })}
                />
              </label>
              <label className="field">
                <span>Target</span>
                <input
                  type="text"
                  value={draft.reps}
                  onChange={event => setTarget(event.target.value)}
                  placeholder="8–12 or 40 sec"
                />
              </label>
              <label className="field">
                <span>Work (s)</span>
                <input
                  type="number"
                  min="5"
                  max="600"
                  value={draft.work}
                  onChange={event => setField({ work: Number(event.target.value) || 5 })}
                />
              </label>
              <label className="field">
                <span>Rest (s)</span>
                <input
                  type="number"
                  min="0"
                  max="300"
                  value={draft.rest}
                  onChange={event => setField({ rest: Number(event.target.value) || 0 })}
                />
              </label>
            </div>
          </div>

          <div className="custom-form-section">
            <div className="section-head">
              <div>
                <p className="eyebrow">The words</p>
                <h2>What should future-you remember?</h2>
              </div>
            </div>

            <div className="custom-text-grid">
              <label className="field">
                <span>Set up</span>
                <textarea
                  rows={3}
                  value={draft.setup}
                  onChange={event => setField({ setup: event.target.value })}
                  placeholder="Where do you stand, sit or lie? What is stable?"
                />
              </label>
              <label className="field">
                <span>Move</span>
                <textarea
                  rows={3}
                  value={draft.move}
                  onChange={event => setField({ move: event.target.value })}
                  placeholder="Describe the movement in one or two clear sentences."
                />
              </label>
              <label className="field">
                <span>Breathe</span>
                <textarea
                  rows={3}
                  value={draft.breathe}
                  onChange={event => setField({ breathe: event.target.value })}
                  placeholder="When to inhale and exhale."
                />
              </label>
              <label className="field">
                <span>Cues, one per line</span>
                <textarea
                  rows={4}
                  value={cuesText}
                  onChange={event => setCuesText(event.target.value)}
                  placeholder={'Keep the ribs stacked\nStop before the range feels sharp'}
                />
              </label>
              <label className="field">
                <span>Easier</span>
                <textarea
                  rows={3}
                  value={draft.easier}
                  onChange={event => setField({ easier: event.target.value })}
                  placeholder="A smaller range, less load, or more support."
                />
              </label>
              <label className="field">
                <span>Harder</span>
                <textarea
                  rows={3}
                  value={draft.harder}
                  onChange={event => setField({ harder: event.target.value })}
                  placeholder="A slower tempo, a pause, or a little load."
                />
              </label>
            </div>

            <label className="field custom-avoid">
              <span>Keep in mind (optional)</span>
              <input
                type="text"
                value={draft.avoid}
                onChange={event => setField({ avoid: event.target.value })}
                placeholder="The one thing not to do."
              />
            </label>
          </div>
        </section>

        <aside className="editor-side">
          <div className="custom-preview">
            <CustomExerciseFigure exercise={preview} />
            <div className="custom-preview-body">
              <p className="eyebrow">
                {draft.category} · Level {draft.level}
              </p>
              <h3>{preview.name}</h3>
              <p>{draft.focus.join(' · ') || 'Choose a body part'}</p>
              <dl>
                <div><dt>Target</dt><dd>{draft.sets} × {draft.reps}</dd></div>
                <div><dt>Work / rest</dt><dd>{draft.work}s / {draft.rest}s</dd></div>
                <div>
                  <dt>Equipment</dt>
                  <dd>
                    {draft.equipment.length
                      ? draft.equipment.map(key => EQUIPMENT[key]).join(', ')
                      : 'None'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="editor-save">
            {errors.length > 0 && (
              <ul className="custom-errors" role="alert">
                {errors.map(error => <li key={error}>{error}</li>)}
              </ul>
            )}
            <button type="button" className="btn btn-primary" onClick={save}>
              <Check size={16} /> {existing ? 'Save changes' : 'Create exercise'}
            </button>
            <Link to="/library" className="btn btn-quiet">Cancel</Link>
            {existing && (
              <div className="editor-delete">
                {confirmDelete ? (
                  <span className="inline-confirm">
                    <button type="button" className="text-btn" onClick={remove}>
                      Delete exercise
                    </button>
                    <button type="button" className="text-btn" onClick={() => setConfirmDelete(false)}>
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button type="button" className="text-btn" onClick={() => setConfirmDelete(true)}>
                    <Trash size={14} /> Delete this exercise
                  </button>
                )}
              </div>
            )}
            <p className="editor-hint">
              Custom exercises stay on this device. They appear in the library, routines,
              the player and your history, but they have no demo animation.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
