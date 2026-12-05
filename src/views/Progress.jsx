import { useState } from 'react'
import {
  ChartLineUp,
  Clock,
  Flame,
  Heart,
  Plus,
  Scales,
  Trash,
  Trophy,
} from '@phosphor-icons/react'
import BodyMap, { MuscleLegend } from '../components/BodyMap.jsx'
import ExerciseCard from '../components/ExerciseCard.jsx'
import { findExercise } from '../data/exercises.js'
import { muscleLabel } from '../data/muscles.js'
import { Link } from '../lib/router.jsx'
import {
  dayStreak,
  formatSet,
  heatLevel,
  heatmapWeeks,
  muscleVolume,
  personalBests,
  totalMinutes,
  weekSummary,
} from '../lib/stats.js'
import {
  bodyweightRange,
  formatWeight,
  fromKg,
  toKg,
  unitLabel,
  weightValue,
} from '../lib/units.js'
import {
  logBodyweight,
  removeBodyweight,
  removeLog,
  setBodyweightGoal,
  useStore,
} from '../lib/store.js'

function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function formatTime(value) {
  return new Date(value).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function WeightChart({ entries, units, goal }) {
  const points = entries.slice(0, 12).reverse()
  if (points.length === 0) return null
  const values = points.map(entry => fromKg(entry.kg, units))
  const goalValue = goal ? fromKg(goal, units) : null
  const domain = goalValue === null ? values : [...values, goalValue]
  const min = Math.min(...domain) - 1
  const max = Math.max(...domain) + 1
  const width = 320
  const height = 120
  const pad = 12
  const x = index => pad + (index / Math.max(1, points.length - 1)) * (width - pad * 2)
  const y = value => height - pad - ((value - min) / Math.max(1, max - min)) * (height - pad * 2)
  const line = points.map((entry, index) => `${x(index)},${y(fromKg(entry.kg, units))}`).join(' ')
  const goalY = goalValue === null ? null : y(goalValue)

  return (
    <svg
      className="weight-chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Bodyweight from ${formatWeight(points[0].kg, units)} to ${formatWeight(
        points[points.length - 1].kg,
        units,
      )}${goal ? `, goal ${formatWeight(goal, units)}` : ''}`}
    >
      {goalY !== null && (
        <>
          <line
            x1={pad}
            x2={width - pad}
            y1={goalY}
            y2={goalY}
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="4 4"
            opacity="0.45"
          />
          <text
            x={width - pad}
            y={goalY - 5}
            textAnchor="end"
            fontSize="8"
            fill="currentColor"
            opacity="0.65"
          >
            Goal
          </text>
        </>
      )}
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth="1.6" />
      {points.map((entry, index) => (
        <circle
          key={entry.id}
          cx={x(index)}
          cy={y(fromKg(entry.kg, units))}
          r="2.6"
          fill="currentColor"
        >
          <title>
            {new Date(entry.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} ·{' '}
            {formatWeight(entry.kg, units)}
          </title>
        </circle>
      ))}
    </svg>
  )
}

export default function Progress() {
  const { logs, favorites, bodyweight, bodyweightGoal, settings, customExercises } = useStore()
  const units = settings.units
  const [range, setRange] = useState('month')
  const [weight, setWeight] = useState('')
  const [editingGoal, setEditingGoal] = useState(false)
  const [goalDraft, setGoalDraft] = useState('')
  const stats = {
    workouts: logs.length,
    totalMinutes: totalMinutes(logs),
    streak: dayStreak(logs),
  }
  const saved = favorites
    .map(id => findExercise(id, customExercises))
    .filter(Boolean)
  const week = weekSummary(logs, settings.weekStart)
  const maxWeek = Math.max(10, ...week.days.map(day => day.minutes))
  const weekEmpty = week.minutes === 0
  const heat = heatmapWeeks(logs, 20, settings.weekStart)
  const heatMax = Math.max(30, ...heat.flatMap(column => column.days.map(day => day.minutes)))
  const days = range === 'week' ? 7 : range === 'month' ? 30 : 0
  const balance = muscleVolume(logs, { days, customExercises })
  const bests = personalBests(logs, 6, customExercises)
  const latestWeight = bodyweight[0]
  const previousWeight = bodyweight[1]
  const weightDelta =
    latestWeight && previousWeight
      ? fromKg(latestWeight.kg - previousWeight.kg, units)
      : null
  const goalDiff =
    latestWeight && bodyweightGoal
      ? fromKg(latestWeight.kg - bodyweightGoal, units)
      : null
  const goalNote =
    goalDiff === null
      ? null
      : Math.abs(goalDiff) < 0.1
        ? 'At your goal.'
        : `${Math.abs(goalDiff).toFixed(1)} ${unitLabel(units)} ${
            goalDiff > 0 ? 'above' : 'below'
          } your goal.`
  const weightRange = bodyweightRange(units)

  function submitWeight(event) {
    event.preventDefault()
    if (logBodyweight(toKg(weight, units))) setWeight('')
  }

  function openGoal() {
    setGoalDraft(bodyweightGoal ? weightValue(bodyweightGoal, units) : '')
    setEditingGoal(true)
  }

  function submitGoal(event) {
    event.preventDefault()
    const value = Number(goalDraft)
    if (!Number.isFinite(value) || value <= 0) return
    setBodyweightGoal(toKg(value, units))
    setEditingGoal(false)
  }

  function clearGoal() {
    setBodyweightGoal(null)
    setEditingGoal(false)
    setGoalDraft('')
  }

  return (
    <div className="page progress-page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Progress</p>
          <h1>Evidence, not judgement.</h1>
          <p className="page-lede">
            Every finished session is kept on this device. There is no score to
            protect and no streak to lose — just a record of the days you moved,
            the sets you logged and the muscles that did the work.
          </p>
        </div>
        <div className="page-head-figure" aria-hidden="true">
          <span className="big-count">{stats.workouts}</span>
          <span className="count-label">sessions finished</span>
        </div>
      </header>

      <div className="stat-cards">
        <article>
          <ChartLineUp size={22} />
          <strong>{stats.workouts}</strong>
          <span>workouts</span>
        </article>
        <article>
          <Clock size={22} />
          <strong>{stats.totalMinutes}</strong>
          <span>minutes moved</span>
        </article>
        <article>
          <Flame size={22} />
          <strong>{stats.streak}</strong>
          <span>day streak</span>
        </article>
        <article>
          <Heart size={22} />
          <strong>{favorites.length}</strong>
          <span>saved exercises</span>
        </article>
      </div>

      <section className="week-panel">
        <div className="week-head">
          <div>
            <p className="eyebrow">This week</p>
            <h2>{week.minutes} {week.minutes === 1 ? 'minute' : 'minutes'}</h2>
          </div>
          <p className="week-note">
            {weekEmpty
              ? 'No sessions in the last seven days. Rest is part of the plan.'
              : `${week.workouts} ${week.workouts === 1 ? 'session' : 'sessions'} in the last seven days.`}
          </p>
        </div>
        <div className={'week-chart' + (weekEmpty ? ' is-empty' : '')}>
          {week.days.map(day => (
            <div key={day.key} className="week-col">
              <span className="week-value">{day.minutes || ''}</span>
              <div className="week-track">
                <span
                  className={day.minutes ? '' : 'is-zero'}
                  style={{ height: day.minutes ? `${Math.max(6, (day.minutes / maxWeek) * 100)}%` : '2px' }}
                />
              </div>
              <span className="week-label">{day.short}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="heatmap-panel">
        <div className="section-head">
          <div>
            <p className="eyebrow">Consistency</p>
            <h2>Twenty weeks, one square at a time.</h2>
          </div>
          <p className="section-side">Shaded by minutes trained.</p>
        </div>
        <div className="heatmap-scroll">
          <div className="heatmap">
            <div className="heatmap-months" aria-hidden="true">
              {heat.map((column, index) => (
                <span key={index}>{column.monthLabel}</span>
              ))}
            </div>
            <div className="heatmap-grid">
              {heat.map((column, index) => (
                <div key={index} className="heatmap-week">
                  {column.days.map(day => (
                    <span
                      key={day.key}
                      className={
                        'heat-cell' +
                        ` level-${heatLevel(day.minutes, heatMax)}` +
                        (day.isToday ? ' is-today' : '')
                      }
                      title={
                        day.isFuture
                          ? 'Still to come'
                          : `${day.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · ${
                              day.minutes ? `${day.minutes} min` : 'No session'
                            }`
                      }
                    />
                  ))}
                </div>
              ))}
            </div>
            <div className="heatmap-legend" aria-hidden="true">
              <span>Less</span>
              {[0, 1, 2, 3, 4].map(level => (
                <span key={level} className={`heat-cell level-${level}`} />
              ))}
              <span>More</span>
            </div>
          </div>
        </div>
      </section>

      <div className="progress-split">
        <section className="balance-panel">
          <div className="section-head">
            <div>
              <p className="eyebrow">Muscle balance</p>
              <h2>What you have been training.</h2>
            </div>
            <div className="range-toggle" role="group" aria-label="Muscle balance range">
              {[
                ['week', '7 days'],
                ['month', '30 days'],
                ['all', 'All time'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={'chip' + (range === value ? ' is-on' : '')}
                  onClick={() => setRange(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="balance-body">
            <BodyMap values={balance.values} />
            <div className="balance-copy">
              <MuscleLegend values={balance.values} limit={6} />
              {balance.missing.length > 0 ? (
                <p className="balance-note">
                  <strong>Not trained yet:</strong>{' '}
                  {balance.missing.slice(0, 5).map(muscleLabel).join(', ')}
                  {balance.missing.length > 5 ? ` and ${balance.missing.length - 5} more` : ''}.
                </p>
              ) : (
                <p className="balance-note">Every muscle group has had some work in this range.</p>
              )}
            </div>
          </div>
        </section>

        <section className="weight-panel">
          <div className="section-head">
            <div>
              <p className="eyebrow">Bodyweight</p>
              <h2>{latestWeight ? 'The trend, not the day.' : 'One number, one trend.'}</h2>
            </div>
            <Scales size={22} />
          </div>

          {latestWeight ? (
            <>
              <div className="weight-latest">
                <strong>
                  {fromKg(latestWeight.kg, units).toLocaleString(undefined, {
                    maximumFractionDigits: 1,
                  })}
                  <span>{unitLabel(units)}</span>
                </strong>
                {weightDelta !== null && (
                  <span className={'weight-delta' + (weightDelta > 0 ? ' is-up' : ' is-down')}>
                    {weightDelta > 0 ? '+' : ''}{weightDelta.toFixed(1)}{' '}
                    {unitLabel(units)} since last entry
                  </span>
                )}
                {goalNote && <span className="weight-goal-note">{goalNote}</span>}
              </div>
              <WeightChart entries={bodyweight} units={units} goal={bodyweightGoal} />
              <ul className="weight-list">
                {bodyweight.slice(0, 3).map(entry => (
                  <li key={entry.id}>
                    <span>{formatDate(entry.date)}</span>
                    <strong>{formatWeight(entry.kg, units)}</strong>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Remove ${formatWeight(entry.kg, units)} entry`}
                      onClick={() => removeBodyweight(entry.id)}
                    >
                      <Trash size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="weight-empty">
              Add a weigh-in when you want one. It is a data point, not a verdict,
              and it never leaves this device.
            </p>
          )}

          <div className="weight-goal-row">
            {bodyweightGoal ? (
              <>
                <span className="weight-goal-current">
                  Goal {formatWeight(bodyweightGoal, units)}
                </span>
                <button
                  type="button"
                  className="btn btn-quiet btn-small"
                  onClick={openGoal}
                >
                  Edit goal
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-quiet btn-small"
                onClick={openGoal}
              >
                Set a goal
              </button>
            )}
          </div>

          {editingGoal && (
            <form className="weight-goal-form" onSubmit={submitGoal}>
              <label>
                <span>Goal weight</span>
                <span className="weight-goal-input">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={weightRange.min}
                    max={weightRange.max}
                    step={weightRange.step}
                    value={goalDraft}
                    onChange={event => setGoalDraft(event.target.value)}
                    placeholder={unitLabel(units)}
                    autoFocus
                  />
                  <em>{unitLabel(units)}</em>
                </span>
              </label>
              <button
                type="submit"
                className="btn btn-primary btn-small"
                disabled={!goalDraft || Number(goalDraft) <= 0}
              >
                Save
              </button>
              {bodyweightGoal && (
                <button
                  type="button"
                  className="btn btn-quiet btn-small"
                  onClick={clearGoal}
                >
                  Remove
                </button>
              )}
              <button
                type="button"
                className="btn btn-quiet btn-small"
                onClick={() => setEditingGoal(false)}
              >
                Cancel
              </button>
            </form>
          )}

          <form className="weight-form" onSubmit={submitWeight}>
            <label>
              <span className="sr-only">Bodyweight in {unitLabel(units)}</span>
              <input
                type="number"
                inputMode="decimal"
                min={weightRange.min}
                max={weightRange.max}
                step={weightRange.step}
                value={weight}
                onChange={event => setWeight(event.target.value)}
                placeholder={`Today's weight (${unitLabel(units)})`}
              />
              <em>{unitLabel(units)}</em>
            </label>
            <button type="submit" className="btn btn-primary btn-small" disabled={!weight}>
              <Plus size={14} /> Log
            </button>
          </form>
        </section>
      </div>

      <section className="bests-panel">
        <div className="section-head">
          <div>
            <p className="eyebrow">Personal bests</p>
            <h2>The sets worth remembering.</h2>
          </div>
          <Trophy size={24} />
        </div>
        {bests.length > 0 ? (
          <ul className="bests-list">
            {bests.map(({ exercise, best, sessions }) => (
              <li key={exercise.id}>
                <Link to={`/exercise/${exercise.id}`} className="bests-name">
                  <strong>{exercise.name}</strong>
                  <span>{sessions} {sessions === 1 ? 'session' : 'sessions'}</span>
                </Link>
                <span className="bests-set">{formatSet(best.set, units)}</span>
                <span className="bests-date">{formatDate(best.log.date)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state empty-inline">
            <h2>No logged sets yet.</h2>
            <p>
              Finish a routine or a single exercise and the best set for each
              movement will appear here.
            </p>
            <Link to="/library" className="btn btn-quiet">Find an exercise</Link>
          </div>
        )}
      </section>

      <section className="history">
        <div className="section-head">
          <div>
            <p className="eyebrow">History</p>
            <h2>Recent sessions</h2>
          </div>
          {logs.length > 0 && <p className="section-side">{logs.length} total</p>}
        </div>

        {logs.length === 0 ? (
          <div className="empty-state empty-inline">
            <h2>No sessions yet.</h2>
            <p>Finish any session and it will appear here. Ten minutes counts.</p>
            <Link to="/programs" className="btn btn-primary">Choose a program</Link>
          </div>
        ) : (
          <ul className="log-list">
            {logs.map(log => (
              <li key={log.id} className="log-row">
                <div className="log-date">
                  <strong>{formatDate(log.date)}</strong>
                  <span>{formatTime(log.date)}</span>
                </div>
                <div className="log-copy">
                  <h3>{log.name}</h3>
                  <p>
                    {log.context}
                    {log.minutes ? ` · ${log.minutes} min` : ''}
                    {log.sets
                      ? ` · ${log.sets} ${log.sets === 1 ? 'set' : 'sets'}`
                      : ''}
                  </p>
                </div>
                <div className="log-ex">
                  {(log.exerciseNames || []).slice(0, 3).join(' · ')}
                  {(log.exerciseNames?.length || 0) > 3 ? ` · +${log.exerciseNames.length - 3}` : ''}
                </div>
                <button
                  type="button"
                  className="icon-btn log-delete"
                  aria-label={`Delete ${log.name} from history`}
                  onClick={() => removeLog(log.id)}
                >
                  <Trash size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="saved-section">
        <div className="section-head">
          <div>
            <p className="eyebrow">Saved</p>
            <h2>Your exercises</h2>
          </div>
          {saved.length > 0 && <Link to="/library" className="text-link">Find more</Link>}
        </div>
        {saved.length > 0 ? (
          <div className="ex-grid ex-grid-four">
            {saved.map(exercise => <ExerciseCard key={exercise.id} exercise={exercise} compact />)}
          </div>
        ) : (
          <div className="empty-state empty-inline">
            <h2>Nothing saved yet.</h2>
            <p>Tap the heart on any exercise to keep it close.</p>
            <Link to="/library" className="btn btn-quiet">Browse the library</Link>
          </div>
        )}
      </section>
    </div>
  )
}
