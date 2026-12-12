import { useMemo, useRef } from 'react'
import {
  ArrowRight,
  CalendarBlank,
  Check,
  Compass,
  Heart,
  MoonStars,
  Play,
  Plus,
  Ruler,
  WifiSlash,
} from '@phosphor-icons/react'
import BodyMap, { MuscleLegend } from '../components/BodyMap.jsx'
import ExerciseFigure from '../rig/ExerciseFigure.jsx'
import ExerciseCard from '../components/ExerciseCard.jsx'
import ProgramCard from '../components/ProgramCard.jsx'
import {
  findExercise,
  mergeExercises,
} from '../data/exercises.js'
import { accumulateMuscles } from '../data/muscles.js'
import { programById, programs, sessionMinutes } from '../data/programs.js'
import { quickSessions } from '../data/quick.js'
import { Link } from '../lib/router.jsx'
import {
  dayKey,
  isoWeekday,
  nextPlannedDay,
  programProgress,
  routineItems,
  routineMinutes,
  routineSets,
  weekSummary,
} from '../lib/stats.js'
import { setWeekDay, useStore } from '../lib/store.js'
import { useHomeMotion } from '../lib/useHomeMotion.js'

const heroExercise = findExercise('bodyweight-squat')

export default function Home() {
  const homeRef = useRef(null)
  useHomeMotion(homeRef)
  const {
    logs,
    favorites,
    profile,
    routines,
    weekPlan,
    settings,
    customExercises,
  } = useStore()
  const catalogue = useMemo(() => mergeExercises(customExercises), [customExercises])
  const startPrograms = ['first-steps', 'strong-where-you-are', 'mobility-reset']
    .map(id => programById[id])
    .filter(Boolean)
  const womenPrograms = ['pilates-foundations', 'pelvic-core', 'strong-for-women']
    .map(id => programById[id])
    .filter(Boolean)
  const saved = favorites
    .map(id => findExercise(id, customExercises))
    .filter(Boolean)
    .slice(0, 4)
  const recent = logs[0]
  const featured = recent?.exerciseIds?.length
    ? findExercise(recent.exerciseIds[0], customExercises)
    : findExercise('reverse-lunge', customExercises)
  const activeProgram = useMemo(() => {
    return (
      programs
        .map(program => ({ program, progress: programProgress(program, logs) }))
        .filter(item => item.progress.started && !item.progress.complete)
        .sort(
          (a, b) =>
            new Date(b.progress.lastDate || 0) - new Date(a.progress.lastDate || 0),
        )[0] || null
    )
  }, [logs])

  const todayId = isoWeekday()
  const week = weekSummary(logs, settings.weekStart)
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
  const returning = logs.length > 0 || routines.length > 0 || favorites.length > 0
  const TodayHeading = returning ? 'h1' : 'h2'

  const statItems = returning
    ? [
        [week.workouts, week.workouts === 1 ? 'session this week' : 'sessions this week'],
        [week.minutes, 'minutes this week'],
        [logs.length, logs.length === 1 ? 'session logged' : 'sessions logged'],
        [routines.length, routines.length === 1 ? 'routine' : 'routines'],
      ]
    : [
        [catalogue.length, 'exercises'],
        [programs.length, 'programs'],
        [programs.reduce((n, p) => n + p.sessions.length, 0), 'guided sessions'],
        [week.workouts, 'sessions this week'],
      ]

  const todayHome = (
    <section className={'page home-section today-home' + (returning ? ' is-focus' : '')}>
      <div className="section-head">
        <div>
          <p className="label">
            <CalendarBlank size={14} />{' '}
            {today?.date.toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })}
          </p>
          <TodayHeading>
            {todayRoutine
              ? todayRoutine.name
              : routines.length
                ? 'Rest day.'
                : 'Make the library yours.'}
          </TodayHeading>
        </div>
        <Link to="/plan" className="text-link">
          Open the plan <ArrowRight size={16} />
        </Link>
      </div>

      {todayRoutine ? (
        <div className="today-home-card">
          <div className="today-home-copy">
            <p className="today-meta">
              {todayItems.length} {todayItems.length === 1 ? 'exercise' : 'exercises'},{' '}
              {todaySets} {todaySets === 1 ? 'set' : 'sets'}, {todayMinutes} min
            </p>
            <p className="today-ex">
              {todayItems.slice(0, 4).map(item => item.name).join(', ')}
              {todayItems.length > 4 ? `, +${todayItems.length - 4} more` : ''}
            </p>
            {todayDone && <p className="today-done">Logged today. A second round still counts.</p>}
            <div className="hero-actions">
              <Link to={`/play/routine/${todayRoutine.id}`} className="btn btn-primary">
                <Play size={16} weight="fill" /> {todayDone ? 'Repeat today' : 'Start today'}
              </Link>
              <Link to="/plan" className="btn btn-quiet">Change the week</Link>
            </div>
          </div>
          <div className="today-home-map">
            <BodyMap values={accumulateMuscles(todayItems)} compact />
            <MuscleLegend values={accumulateMuscles(todayItems)} />
          </div>
        </div>
      ) : routines.length > 0 ? (
        <div className="today-home-card is-rest">
          <div className="today-home-copy">
            <p className="today-meta">
              {next
                ? `Nothing planned today. Next up: ${next.routine.name} on ${nextDay?.name}.`
                : 'No days are assigned yet.'}
            </p>
            <p className="today-ex">
              Pick a routine for today, or keep the rest day and let the week stand.
            </p>
            <div className="hero-actions">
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
              <Link to="/plan" className="btn btn-quiet">Plan the week</Link>
            </div>
          </div>
          <div className="today-home-side">
            <strong>{week.workouts}</strong>
            <span>{week.workouts === 1 ? 'session this week' : 'sessions this week'}</span>
            <p>{week.minutes} {week.minutes === 1 ? 'minute' : 'minutes'} moved</p>
          </div>
        </div>
      ) : (
        <div className="today-home-card plan-promo">
          <div className="today-home-copy">
            <p className="today-meta">
              The library is the ingredients. The plan is the meal.
            </p>
            <p className="today-ex">
              Build a routine once, give it a weekday, and open the app knowing
              what to do. Sets, reps and rest are yours to set.
            </p>
            <div className="hero-actions">
              <Link to="/plan/routine/new" className="btn btn-primary">
                <Plus size={16} /> Build a routine
              </Link>
              <Link to="/plan" className="btn btn-quiet">See the plan</Link>
            </div>
          </div>
          <div className="today-home-map">
            <BodyMap
              values={{ quads: 0.8, glutes: 0.6, core: 0.5, chest: 0.4, back: 0.4, shoulders: 0.3 }}
              compact
            />
          </div>
        </div>
      )}

      {routines.length > 0 && (
        <div className="home-week-strip" aria-label="This week">
          {week.days.map(day => {
            const routine = routines.find(item => item.id === weekPlan[day.id])
            return (
              <div key={day.id} className={'home-week-day' + (day.isToday ? ' is-today' : '')}>
                <span>{day.short}</span>
                <strong>{day.date.getDate()}</strong>
                <em>{routine ? routine.name : 'Rest'}</em>
                <i
                  className={'home-week-dot' + (routine ? ' is-planned' : '')}
                  aria-hidden="true"
                />
              </div>
            )
          })}
        </div>
      )}
    </section>
  )

  return (
    <div className="home" ref={homeRef}>
      {returning && todayHome}

      {!returning && (
        <section className="hero page" data-motion-hero>
          <div className="hero-copy">
            <h1>
              <span className="motion-line-mask"><span className="motion-line">Strong</span></span>{' '}
              <span className="motion-line-mask"><span className="motion-line">where you are.</span></span>
            </h1>
            <p className="hero-lede" data-motion-lede>
              A complete training library for <span className="mark">the room you already have</span>. No
              equipment, no account, no audience.
            </p>
            <div className="hero-actions" data-motion-actions>
              <Link to="/program/first-steps" className="btn btn-primary" data-magnetic>
                Start with First Steps <ArrowRight size={18} />
              </Link>
              <Link to="/find" className="btn btn-quiet">
                <Compass size={17} /> Find a workout
              </Link>
            </div>
            <ul className="hero-facts" data-motion-facts>
              <li><Check size={15} /> Free, local, offline</li>
              <li><Check size={15} /> Quiet and small-space options</li>
              <li><Check size={15} /> Nothing to sign up for</li>
            </ul>
          </div>

          <div className="hero-figure" data-motion-parallax>
            <div className="hero-figure-panel" data-motion-figure data-depth="0.06">
              <ExerciseFigure exercise={heroExercise} mat={false} />
            </div>
            <div className="hero-figure-caption" data-motion-caption data-depth="0.02">
              <span className="pulse-dot" aria-hidden="true" />
              Bodyweight squat, drawn from scratch, joint by joint.
            </div>
          </div>
        </section>
      )}

      <section className="stat-strip" aria-label={returning ? 'Your week at a glance' : 'Library at a glance'}>
        <div className="page stat-strip-inner">
          {statItems.map(([value, label]) => (
            <div key={label}><strong>{value}</strong><span>{label}</span></div>
          ))}
        </div>
      </section>

      {!returning && todayHome}

      {activeProgram?.progress.next && (
        <section className="page home-section continue-home-section">
          <div className="continue-card">
            <div className="continue-copy">
              <h2 data-motion-heading>{activeProgram.program.name}</h2>
              <p>
                {activeProgram.progress.count} of {activeProgram.progress.total} sessions
                done. Next: {activeProgram.progress.next.name},{' '}
                {sessionMinutes(activeProgram.progress.next)} min.
              </p>
            </div>
            <Link
              to={`/play/program/${activeProgram.program.id}/${activeProgram.progress.next.id}`}
              className="btn btn-primary"
            >
              <Play size={16} weight="fill" /> Continue session
            </Link>
          </div>
        </section>
      )}

      {recent && (
        <section className="page home-section resume-section">
          <div className="resume-card">
            <div>
              <h2 data-motion-heading>{recent.name}</h2>
              <p>
                {new Date(recent.date).toLocaleDateString(undefined, {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                })}
                {recent.minutes ? `, ${recent.minutes} min` : ''}
                {recent.exerciseIds?.length
                  ? `, ${recent.exerciseIds.length} ${
                      recent.exerciseIds.length === 1 ? 'exercise' : 'exercises'
                    }`
                  : ''}
              </p>
            </div>
            {featured && (
              <div className="resume-figure">
                <ExerciseFigure exercise={featured} mat={false} />
              </div>
            )}
            <Link to="/progress" className="btn btn-quiet">
              See progress <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      )}

      <section className="page home-section" data-motion-section>
        <div className="section-head">
          <div>
            <h2 data-motion-heading>Programs that go somewhere.</h2>
          </div>
          <Link to="/programs" className="text-link">
            All programs <ArrowRight size={16} />
          </Link>
        </div>
        <div className="program-grid" data-motion-group>
          {startPrograms.map(program => (
            <ProgramCard key={program.id} program={program} featured={program.id === 'first-steps'} />
          ))}
        </div>
      </section>

      <section className="page home-section" data-motion-section>
        <div className="section-head">
          <div>
            <h2 data-motion-heading>Ten minutes or less.</h2>
          </div>
        </div>
        <div className="quick-grid" data-motion-group>
          {quickSessions.map(session => (
            <Link key={session.id} to={`/quick/${session.id}`} className="quick-card">
              <div className="quick-card-top">
                <span className="quick-icon"><Play size={16} weight="fill" /></span>
              </div>
              <h3>{session.name}</h3>
              <p>{session.blurb}</p>
              <span className="quick-focus">{sessionMinutes(session)} min, {session.focus}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="page home-section" data-motion-section>
        <div className="section-head">
          <div>
            <h2 data-motion-heading>For women.</h2>
            <p className="section-sub">
              Pilates, pelvic floor and the strength that keeps bones strong. Same
              rules as anyone: two strength days a week, a pelvic floor for life,
              and no cycle-syncing required.
            </p>
          </div>
          <Link to="/programs" className="text-link">
            All programs <ArrowRight size={16} />
          </Link>
        </div>
        <div className="program-grid" data-motion-group>
          {womenPrograms.map(program => (
            <ProgramCard key={program.id} program={program} />
          ))}
        </div>
        <p className="section-note">
          General education, not medical advice. If you are pregnant or recently
          gave birth, ask your midwife or a women&apos;s health physiotherapist what
          suits you.
        </p>
      </section>

      <section className="page home-section" data-motion-section>
        <div className="section-head">
          <div>
            <h2 data-motion-heading>Every part of a strong body.</h2>
          </div>
          <Link to="/library" className="text-link">
            Open the library <ArrowRight size={16} />
          </Link>
        </div>
        <div className="home-ex-grid" data-motion-group>
          {['pushup', 'reverse-lunge', 'towel-row', 'dead-bug'].map(id => {
            const exercise = findExercise(id, customExercises)
            return exercise ? <ExerciseCard key={id} exercise={exercise} compact /> : null
          })}
        </div>
      </section>

      {saved.length > 0 && (
        <section className="page home-section" data-motion-section>
          <div className="section-head">
            <div>
              <h2 data-motion-heading>Your saved shortlist.</h2>
            </div>
            <Link to="/progress" className="text-link">
              All saved <ArrowRight size={16} />
            </Link>
          </div>
          <div className="home-ex-grid" data-motion-group>
            {saved.map(exercise => (
              <ExerciseCard key={exercise.id} exercise={exercise} compact />
            ))}
          </div>
        </section>
      )}

      {!returning && (
        <>
          <section className="page home-section principles" data-motion-section>
            <div className="section-head">
              <div>
                <h2 data-motion-heading>Made for real rooms.</h2>
              </div>
            </div>
            <div className="principle-grid" data-motion-group>
              <article>
                <MoonStars size={24} />
                <h3>Quiet by default</h3>
                <p>Filter out jumps and thumps. Every noisy movement has a silent alternative.</p>
              </article>
              <article>
                <Ruler size={24} />
                <h3>Small-space ready</h3>
                <p>Know before you start whether a movement needs a step, a wall, or a full mat.</p>
              </article>
              <article>
                <WifiSlash size={24} />
                <h3>Yours, offline</h3>
                <p>Progress lives on this device. Install it once and train without a connection.</p>
              </article>
              <article>
                <Heart size={24} />
                <h3>Free to keep</h3>
                <p>No subscription, no ads, no tracking. A contribution, not a funnel.</p>
              </article>
            </div>
          </section>

          <section className="page closing" data-motion-section>
            <div className="closing-inner">
              <h2 data-motion-heading>You need a first set, not more equipment.</h2>
              <div className="hero-actions">
                <Link to="/program/first-steps" className="btn btn-primary">
                  Begin First Steps <ArrowRight size={18} />
                </Link>
                <Link to="/library" className="btn btn-quiet">
                  Find one exercise
                </Link>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
