import { useState } from 'react'
import {
  ArrowRight,
  CalendarBlank,
  Clock,
  Compass,
  PencilSimple,
  Play,
  Plus,
  Trash,
} from '@phosphor-icons/react'
import BodyMap, { MuscleLegend } from '../components/BodyMap.jsx'
import ProgramCard from '../components/ProgramCard.jsx'
import { accumulateMuscles } from '../data/muscles.js'
import { programs } from '../data/programs.js'
import { Link } from '../lib/router.jsx'
import {
  dayKey,
  isoWeekday,
  nextPlannedDay,
  routineItems,
  routineMinutes,
  routineSets,
  weekSummary,
} from '../lib/stats.js'
import { deleteRoutine, setWeekDay, useStore } from '../lib/store.js'

const START_PROGRAMS = ['first-steps', 'strong-where-you-are', 'mobility-reset']

function RoutineCard({ routine, onDelete, customExercises }) {
  const items = routineItems(routine, customExercises)
  const muscles = accumulateMuscles(items)
  const sets = routineSets(routine, customExercises)
  const minutes = routineMinutes(routine, customExercises)
  const [confirming, setConfirming] = useState(false)

  return (
    <article className="routine-card">
      <div className="routine-card-top">
        <div>
          <p className="eyebrow">
            {items.length} {items.length === 1 ? 'exercise' : 'exercises'} · {sets}{' '}
            {sets === 1 ? 'set' : 'sets'}
          </p>
          <h3>{routine.name}</h3>
          <p className="routine-card-meta">
            <Clock size={14} /> {minutes} min
          </p>
        </div>
        <BodyMap values={muscles} compact className="routine-map" />
      </div>

      <p className="routine-card-ex">
        {items.slice(0, 4).map(item => item.name).join(' · ')}
        {items.length > 4 ? ` · +${items.length - 4} more` : ''}
      </p>

      <div className="routine-card-actions">
        <Link to={`/play/routine/${routine.id}`} className="btn btn-primary btn-small">
          <Play size={14} weight="fill" /> Start
        </Link>
        <Link to={`/plan/routine/${routine.id}`} className="btn btn-quiet btn-small">
          <PencilSimple size={14} /> Edit
        </Link>
        {confirming ? (
          <span className="inline-confirm">
            <button type="button" className="text-btn" onClick={() => onDelete(routine.id)}>
              Delete
            </button>
            <button type="button" className="text-btn" onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </span>
        ) : (
          <button
            type="button"
            className="icon-btn routine-delete"
            aria-label={`Delete ${routine.name}`}
            onClick={() => setConfirming(true)}
          >
            <Trash size={16} />
          </button>
        )}
      </div>
    </article>
  )
}

export default function Plan() {
  const { routines, weekPlan, logs, settings, customExercises } = useStore()
  const week = weekSummary(logs, settings.weekStart)
  const todayId = isoWeekday()
  const today = week.days.find(day => day.id === todayId)
  const todayRoutine = routines.find(routine => routine.id === weekPlan[todayId])
  const todayItems = todayRoutine
    ? routineItems(todayRoutine, customExercises)
    : []
  const todaySets = todayRoutine ? routineSets(todayRoutine, customExercises) : 0
  const todayMinutes = todayRoutine ? routineMinutes(todayRoutine, customExercises) : 0
  const todayDone =
    todayRoutine &&
    logs.some(
      log => dayKey(log.date) === today?.key && log.routineId === todayRoutine.id,
    )
  const next = nextPlannedDay(weekPlan, routines)
  const nextDay = next ? week.days.find(day => day.id === next.dayId) : null
  const featured = START_PROGRAMS.map(id => programs.find(program => program.id === id)).filter(Boolean)

  return (
    <div className="page plan-page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Plan</p>
          <h1>Your week, not someone else&apos;s.</h1>
          <p className="page-lede">
            Build a routine once, give it a day, and stop deciding what to do while
            you are already on the floor. Every routine is yours to change.
          </p>
        </div>
        <div className="page-head-figure" aria-hidden="true">
          <span className="big-count">{routines.length}</span>
          <span className="count-label">routines saved</span>
        </div>
      </header>

      <section className={'today-panel' + (todayRoutine ? '' : ' is-rest')}>
        <div className="today-copy">
          <p className="eyebrow">
            <CalendarBlank size={14} /> {today?.name} ·{' '}
            {today?.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </p>
          <h2>{todayRoutine ? todayRoutine.name : 'Rest day'}</h2>
          {todayRoutine ? (
            <>
              <p className="today-meta">
                {todayItems.length} {todayItems.length === 1 ? 'exercise' : 'exercises'} ·{' '}
                {todaySets} {todaySets === 1 ? 'set' : 'sets'} · {todayMinutes} min
              </p>
              <p className="today-ex">
                {todayItems
                  .slice(0, 4)
                  .map(item => item.name)
                  .join(' · ')}
                {todayItems.length > 4
                  ? ` · +${todayItems.length - 4} more`
                  : ''}
              </p>
              {todayDone && <p className="today-done">Logged today. A second round still counts.</p>}
            </>
          ) : (
            <p className="today-meta">
              {routines.length === 0
                ? 'No routine yet. Build one below, or start from a guided program.'
                : next
                  ? `Nothing planned. Next up: ${next.routine.name} on ${nextDay?.name}.`
                  : 'Nothing planned. Pick a routine for today or enjoy the rest.'}
            </p>
          )}

          <div className="today-actions">
            {todayRoutine ? (
              <Link to={`/play/routine/${todayRoutine.id}`} className="btn btn-primary">
                <Play size={16} weight="fill" /> {todayDone ? 'Repeat today' : 'Start today'}
              </Link>
            ) : routines.length > 0 ? (
              <label className="today-pick">
                <span className="sr-only">Choose today&apos;s routine</span>
                <select
                  value={weekPlan[todayId] || ''}
                  onChange={event => setWeekDay(todayId, event.target.value)}
                >
                  <option value="">Choose a routine for today</option>
                  {routines.map(routine => (
                    <option key={routine.id} value={routine.id}>{routine.name}</option>
                  ))}
                </select>
              </label>
            ) : (
              <Link to="/plan/routine/new" className="btn btn-primary">
                <Plus size={16} /> Build your first routine
              </Link>
            )}
            {todayRoutine && (
              <Link to={`/plan/routine/${todayRoutine.id}`} className="btn btn-quiet">
                <PencilSimple size={16} /> Edit routine
              </Link>
            )}
            <Link to="/find" className="btn btn-quiet">
              <Compass size={16} /> Find a session
            </Link>
          </div>
        </div>

        <div className="today-map">
          {todayRoutine ? (
            <>
              <BodyMap
                values={accumulateMuscles(todayItems)}
                compact
              />
              <MuscleLegend values={accumulateMuscles(todayItems)} />
            </>
          ) : (
            <div className="today-map-empty">
              <p className="eyebrow">This week</p>
              <strong>{week.workouts}</strong>
              <span>{week.workouts === 1 ? 'session done' : 'sessions done'}</span>
              <p>{week.minutes} {week.minutes === 1 ? 'minute' : 'minutes'} moved</p>
            </div>
          )}
        </div>
      </section>

      <section className="week-board-wrap">
        <div className="section-head">
          <div>
            <p className="eyebrow">The week</p>
            <h2>Give every day a job.</h2>
          </div>
          <p className="section-side">Change a day without touching the routine.</p>
        </div>

        <div className="week-board">
          {week.days.map(day => {
            const routine = routines.find(item => item.id === weekPlan[day.id])
            return (
              <div key={day.id} className={'week-day' + (day.isToday ? ' is-today' : '')}>
                <div className="week-day-head">
                  <span className="week-day-name">{day.short}</span>
                  <span className="week-day-date">{day.date.getDate()}</span>
                </div>
                <select
                  value={routine ? routine.id : ''}
                  onChange={event => setWeekDay(day.id, event.target.value)}
                  aria-label={`Routine for ${day.name}`}
                >
                  <option value="">Rest</option>
                  {routines.map(item => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
                <div className="week-day-foot">
                  {routine ? (
                    <span>{routineMinutes(routine, customExercises)} min</span>
                  ) : (
                    <span className="is-quiet">Recover</span>
                  )}
                  {day.workouts > 0 && <span className="week-day-done">{day.workouts} done</span>}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="plan-section">
        <div className="section-head">
          <div>
            <p className="eyebrow">My routines</p>
            <h2>Reusable sessions.</h2>
          </div>
          <Link to="/plan/routine/new" className="btn btn-primary btn-small">
            <Plus size={15} /> New routine
          </Link>
        </div>

        {routines.length > 0 ? (
          <div className="routine-grid">
            {routines.map(routine => (
              <RoutineCard
                key={routine.id}
                routine={routine}
                onDelete={deleteRoutine}
                customExercises={customExercises}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state empty-inline">
            <h2>No routines yet.</h2>
            <p>
              A routine is a short list of exercises with sets and reps. Build one
              for a busy day, or copy a session from a program and make it yours.
            </p>
            <Link to="/plan/routine/new" className="btn btn-primary">
              Build a routine
            </Link>
          </div>
        )}
      </section>

      <section className="plan-section">
        <div className="section-head">
          <div>
            <p className="eyebrow">Or follow a plan</p>
            <h2>Guided programs, already written.</h2>
          </div>
          <Link to="/programs" className="text-link">
            All programs <ArrowRight size={16} />
          </Link>
        </div>
        <div className="program-grid">
          {featured.map((program, index) => (
            <ProgramCard
              key={program.id}
              program={program}
              featured={index === 0 && routines.length === 0}
            />
          ))}
        </div>
      </section>
    </div>
  )
}
