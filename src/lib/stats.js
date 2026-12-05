// Derived training numbers. Keeping these pure makes the Plan, Progress and
// exercise pages agree with each other, and keeps the store free of business
// rules.

import { exerciseMap } from '../data/exercises.js'
import { MUSCLE_ORDER, musclesFor } from '../data/muscles.js'
import { formatWeight } from './units.js'

export const WEEKDAYS = [
  { id: 1, short: 'Mon', name: 'Monday' },
  { id: 2, short: 'Tue', name: 'Tuesday' },
  { id: 3, short: 'Wed', name: 'Wednesday' },
  { id: 4, short: 'Thu', name: 'Thursday' },
  { id: 5, short: 'Fri', name: 'Friday' },
  { id: 6, short: 'Sat', name: 'Saturday' },
  { id: 7, short: 'Sun', name: 'Sunday' },
]

export function dayKey(value) {
  const d = new Date(value)
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

export function isoWeekday(value = new Date()) {
  const d = new Date(value)
  return d.getDay() || 7
}

// Monday-first by default. `weekStart` is 1 for Monday, 7 for Sunday.
export function startOfWeek(value = new Date(), weekStart = 1) {
  const d = new Date(value)
  d.setHours(0, 0, 0, 0)
  const offset = (isoWeekday(d) - weekStart + 7) % 7
  d.setDate(d.getDate() - offset)
  return d
}

export function weekDates(value = new Date(), weekStart = 1) {
  const start = startOfWeek(value, weekStart)
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    const weekday = WEEKDAYS.find(day => day.id === isoWeekday(date))
    return {
      ...weekday,
      date,
      key: dayKey(date),
      isToday: dayKey(date) === dayKey(new Date()),
    }
  })
}

export function dayStreak(logs) {
  const days = new Set(logs.map(log => dayKey(log.date)))
  let streak = 0
  const cursor = new Date()
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1)
  while (days.has(dayKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function totalMinutes(logs) {
  return logs.reduce((total, log) => total + (log.minutes || 0), 0)
}

export function weekSummary(logs, weekStart = 1) {
  const days = weekDates(new Date(), weekStart)
  const keys = new Set(days.map(day => day.key))
  const weekLogs = logs.filter(log => keys.has(dayKey(log.date)))
  const minutes = weekLogs.reduce((total, log) => total + (log.minutes || 0), 0)
  return {
    days: days.map(day => {
      const dayLogs = logs.filter(log => dayKey(log.date) === day.key)
      return {
        ...day,
        workouts: dayLogs.length,
        minutes: dayLogs.reduce((total, log) => total + (log.minutes || 0), 0),
      }
    }),
    workouts: weekLogs.length,
    minutes,
  }
}

// A column per week, seven days each. Used by the GitHub-style heatmap.
export function heatmapWeeks(logs, weeks = 20, weekStart = 1) {
  const byDay = new Map()
  for (const log of logs) {
    const key = dayKey(log.date)
    const entry = byDay.get(key) || { minutes: 0, sessions: 0 }
    entry.minutes += log.minutes || 0
    entry.sessions += 1
    byDay.set(key, entry)
  }

  const today = dayKey(new Date())
  const end = startOfWeek(new Date(), weekStart)
  const start = new Date(end)
  start.setDate(start.getDate() - (weeks - 1) * 7)

  return Array.from({ length: weeks }, (_, weekIndex) => {
    const days = Array.from({ length: 7 }, (_, dayIndex) => {
      const date = new Date(start)
      date.setDate(start.getDate() + weekIndex * 7 + dayIndex)
      const key = dayKey(date)
      const hit = byDay.get(key) || { minutes: 0, sessions: 0 }
      return {
        key,
        date,
        minutes: hit.minutes,
        sessions: hit.sessions,
        isToday: key === today,
        isFuture: key > today,
      }
    })
    const monthStart = days.find(day => day.date.getDate() === 1)
    return {
      days,
      monthLabel: monthStart
        ? monthStart.date.toLocaleDateString(undefined, { month: 'short' })
        : '',
    }
  })
}

export function heatLevel(minutes, max = 60) {
  if (!minutes) return 0
  return Math.min(4, Math.max(1, Math.ceil((minutes / Math.max(max, 1)) * 4)))
}

// One log might not have per-set entries (older data). Spread its set count
// across the exercises it names so the muscle map still says something true.
export function setsForLog(log) {
  if (log.entries?.length) {
    return log.entries.flatMap(entry =>
      (entry.sets || []).map(set => ({
        exerciseId: entry.exerciseId,
        set,
      })),
    )
  }
  const ids = log.exerciseIds || []
  if (!ids.length) return []
  const total = log.sets || ids.length
  const each = Math.max(1, Math.round(total / ids.length))
  return ids.flatMap(exerciseId =>
    Array.from({ length: each }, () => ({ exerciseId, set: {} })),
  )
}

export function muscleVolume(logs, { days = 30, customExercises = [] } = {}) {
  const since = days > 0 ? Date.now() - days * 86400000 : 0
  const catalogue = exerciseMap(customExercises)
  const totals = {}
  for (const log of logs) {
    if (new Date(log.date).getTime() < since) continue
    for (const { exerciseId } of setsForLog(log)) {
      const exercise = catalogue[exerciseId]
      if (!exercise) continue
      for (const [muscle, credit] of Object.entries(musclesFor(exercise))) {
        totals[muscle] = (totals[muscle] || 0) + credit
      }
    }
  }
  const peak = Math.max(1, ...Object.values(totals))
  const values = Object.fromEntries(
    Object.entries(totals).map(([muscle, value]) => [muscle, value / peak]),
  )
  const ranked = Object.entries(totals).sort((a, b) => b[1] - a[1])
  return {
    totals,
    values,
    ranked,
    trained: ranked.length,
    missing: MUSCLE_ORDER.filter(muscle => !totals[muscle]),
  }
}

export function exerciseHistory(logs, exerciseId) {
  return logs
    .map(log => {
      const entry = (log.entries || []).find(item => item.exerciseId === exerciseId)
      const legacy = (log.exerciseIds || []).includes(exerciseId)
      if (!entry && !legacy) return null
      return { log, entry: entry || null }
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.log.date) - new Date(a.log.date))
}

export function setScore(set) {
  const reps = Number(set.reps) || 0
  const seconds = Number(set.seconds) || 0
  const load = Number(set.load) || 0
  if (seconds) return seconds + load * 10
  return reps * (1 + load)
}

export function bestSet(history) {
  let best = null
  for (const { log, entry } of history) {
    for (const set of entry?.sets || []) {
      if (!best || setScore(set) > setScore(best.set)) {
        best = { set, log }
      }
    }
  }
  return best
}

export function exerciseSummary(logs, exerciseId) {
  const history = exerciseHistory(logs, exerciseId)
  return {
    sessions: history.length,
    last: history[0] || null,
    best: bestSet(history),
    history,
  }
}

export function formatSet(set, units = 'metric') {
  if (!set) return ''
  const load = Number(set.load) || 0
  const reps = Number(set.reps) || 0
  const seconds = Number(set.seconds) || 0
  if (seconds) return `${seconds} sec${load ? ` · ${formatWeight(load, units)}` : ''}`
  if (reps) return `${reps} rep${reps === 1 ? '' : 's'}${load ? ` · ${formatWeight(load, units)}` : ''}`
  return 'Logged set'
}

export function formatLogSets(entry, units = 'metric') {
  if (!entry?.sets?.length) return ''
  return entry.sets.map(set => formatSet(set, units)).join(' · ')
}

export function personalBests(logs, limit = 6, customExercises = []) {
  const catalogue = exerciseMap(customExercises)
  const ids = new Set()
  for (const log of logs) {
    for (const entry of log.entries || []) {
      if (entry.exerciseId) ids.add(entry.exerciseId)
    }
  }
  return [...ids]
    .map(id => {
      const exercise = catalogue[id]
      const summary = exerciseSummary(logs, id)
      return exercise && summary.best ? { exercise, ...summary } : null
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.best.log.date) - new Date(a.best.log.date))
    .slice(0, limit)
}

export function routineItems(routine, customExercises = []) {
  const catalogue = exerciseMap(customExercises)
  return (routine?.exercises || [])
    .map(item => {
      const exercise = catalogue[item.id]
      if (!exercise) return null
      return {
        ...exercise,
        sets: item.sets ?? exercise.sets,
        reps: item.reps ?? exercise.reps,
        work: item.work ?? exercise.work,
        rest: item.rest ?? exercise.rest,
      }
    })
    .filter(Boolean)
}

export function routineMinutes(routine, customExercises = []) {
  const items = routineItems(routine, customExercises)
  if (items.length === 0) return 0
  const seconds = items.reduce(
    (total, exercise) => total + exercise.sets * (exercise.work + exercise.rest),
    0,
  )
  return Math.max(1, Math.round(seconds / 60))
}

export function routineSets(routine, customExercises = []) {
  return routineItems(routine, customExercises).reduce(
    (total, exercise) => total + exercise.sets,
    0,
  )
}

// A target like "40 sec" drives the work timer. This keeps the routine editor
// and the player reading the same number.
export function targetSeconds(reps) {
  if (!/sec/i.test(String(reps || ''))) return 0
  const match = String(reps).match(/\d+/)
  return match ? Number(match[0]) : 0
}

function targetNumbers(reps) {
  const numbers = String(reps ?? '').match(/\d+(?:\.\d+)?/g)
  return numbers ? numbers.map(Number) : []
}

export function lastLoggedSet(logs, exerciseId) {
  for (const { log, entry } of exerciseHistory(logs, exerciseId)) {
    if (entry?.sets?.length) {
      return { log, entry, set: entry.sets[entry.sets.length - 1] }
    }
  }
  return null
}

// A suggestion, never a write. The routine target stays exactly as the person
// set it; the player may prefill the editable load field from this.
export function nextSetSuggestion(logs, exerciseId, target = {}) {
  const last = lastLoggedSet(logs, exerciseId)
  if (!last) return null
  const { set } = last
  const load = Number(set.load) || 0
  const reps = Number(set.reps) || 0
  const seconds = Number(set.seconds) || 0
  const timed = seconds > 0 || targetSeconds(target.reps) > 0

  if (timed) {
    const goal = targetSeconds(target.reps) || seconds
    const beat = seconds >= goal
    const suggestedSeconds = beat ? Math.min(600, seconds + 5) : goal
    return {
      kind: 'time',
      last,
      beat,
      suggestedSeconds,
    }
  }

  if (!reps && !load) return null

  const range = targetNumbers(target.reps)
  const low = range.length ? Math.min(...range) : reps
  const goal = range.length ? Math.max(...range) : reps
  const nextReps = reps < low ? low : Math.min(reps + 1, goal)

  if (load > 0) {
    const beat = reps >= goal
    return {
      kind: 'load',
      last,
      beat,
      suggestedLoad: beat ? Math.round((load + 2.5) * 2) / 2 : load,
      suggestedReps: beat ? low : nextReps,
    }
  }

  const beat = reps >= goal
  return {
    kind: 'reps',
    last,
    beat,
    suggestedLoad: 0,
    suggestedReps: beat ? reps + 1 : nextReps,
  }
}

export function formatSuggestion(suggestion, units = 'metric') {
  if (!suggestion) return ''
  if (suggestion.kind === 'time') return `${suggestion.suggestedSeconds} sec`
  if (suggestion.kind === 'load') {
    return `${formatWeight(suggestion.suggestedLoad, units)} · ${suggestion.suggestedReps} reps`
  }
  return `${suggestion.suggestedReps} reps`
}

export function recentExerciseNames(logs, limit = 3) {
  return logs
    .slice(0, limit)
    .flatMap(log => log.exerciseNames || [])
    .filter(Boolean)
}

export function nextPlannedDay(weekPlan, routines, from = new Date()) {
  const start = isoWeekday(from)
  for (let step = 1; step <= 7; step += 1) {
    const id = ((start - 1 + step) % 7) + 1
    const routine = routines.find(item => item.id === weekPlan[id])
    if (routine) return { dayId: id, routine, inDays: step }
  }
  return null
}

// Program progress is derived from the logs, so it survives a backup/restore
// without a second source of truth. A session counts once it has been finished.
export function programProgress(program, logs) {
  const sessions = program?.sessions || []
  const sessionIds = new Set(sessions.map(session => session.id))
  const done = new Set()
  let lastDate = null

  for (const log of logs) {
    if (log.programId !== program?.id || !sessionIds.has(log.sessionId)) continue
    done.add(log.sessionId)
    if (!lastDate || new Date(log.date) > new Date(lastDate)) lastDate = log.date
  }

  const next = sessions.find(session => !done.has(session.id)) || sessions[0] || null
  return {
    started: done.size > 0,
    complete: sessions.length > 0 && done.size >= sessions.length,
    done,
    count: done.size,
    total: sessions.length,
    next,
    lastDate,
  }
}
