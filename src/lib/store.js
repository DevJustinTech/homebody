// Local-first state. Everything lives in one localStorage key, so the app keeps
// working offline and there is nothing to sign up for.
//
// v2 adds the training loop: your own routines, a weekday plan, per-set workout
// entries and bodyweight. A v1 store is migrated on first load.

import { useSyncExternalStore } from 'react'
import { dayKey } from './stats.js'
import { normalizeCustomExercise } from './customExercises.js'

const KEY = 'homebody.v2'
const LEGACY_KEY = 'homebody.v1'

const defaults = {
  version: 2,
  settings: {
    theme: 'system',
    sound: true,
    reduceMotion: false,
    units: 'metric',
    weekStart: 1,
  },
  profile: { name: '' },
  favorites: [],
  recent: [],
  routines: [],
  weekPlan: {},
  logs: [],
  bodyweight: [],
  bodyweightGoal: null,
  customExercises: [],
}

function normalize(parsed) {
  return {
    ...defaults,
    ...parsed,
    version: 2,
    settings: {
      ...defaults.settings,
      ...(parsed.settings || {}),
      units: parsed.settings?.units === 'imperial' ? 'imperial' : 'metric',
      weekStart: [1, 2, 3, 4, 5, 6, 7].includes(Number(parsed.settings?.weekStart))
        ? Number(parsed.settings.weekStart)
        : 1,
    },
    profile: { ...defaults.profile, ...(parsed.profile || {}) },
    favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
    recent: Array.isArray(parsed.recent) ? parsed.recent : [],
    routines: Array.isArray(parsed.routines) ? parsed.routines : [],
    weekPlan:
      parsed.weekPlan && typeof parsed.weekPlan === 'object' ? parsed.weekPlan : {},
    logs: Array.isArray(parsed.logs)
      ? parsed.logs.map(log => ({
          ...log,
          entries: Array.isArray(log.entries) ? log.entries : [],
        }))
      : [],
    bodyweight: Array.isArray(parsed.bodyweight) ? parsed.bodyweight : [],
    bodyweightGoal:
      Number.isFinite(Number(parsed.bodyweightGoal)) && Number(parsed.bodyweightGoal) > 0
        ? Number(parsed.bodyweightGoal)
        : null,
    customExercises: Array.isArray(parsed.customExercises)
      ? parsed.customExercises
          .map(normalizeCustomExercise)
          .filter(exercise => exercise.name)
      : [],
  }
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return normalize(JSON.parse(raw))
    const legacy = localStorage.getItem(LEGACY_KEY)
    if (legacy) return normalize(JSON.parse(legacy))
  } catch {
    // A broken or blocked store should not stop the app from opening.
  }
  return normalize(defaults)
}

let state = load()
const listeners = new Set()

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Storage can be full or blocked. The session still works in memory.
  }
}

function emit() {
  for (const fn of listeners) fn()
}

export function getState() {
  return state
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function update(updater) {
  state = typeof updater === 'function' ? updater(state) : { ...state, ...updater }
  persist()
  emit()
}

export function useStore() {
  return useSyncExternalStore(subscribe, getState, getState)
}

export function setSettings(patch) {
  update(s => ({ ...s, settings: { ...s.settings, ...patch } }))
}

export function setProfile(patch) {
  update(s => ({ ...s, profile: { ...s.profile, ...patch } }))
}

export function toggleFavorite(id) {
  update(s => ({
    ...s,
    favorites: s.favorites.includes(id)
      ? s.favorites.filter(x => x !== id)
      : [id, ...s.favorites],
  }))
}

export function markRecent(id) {
  update(s => ({ ...s, recent: [id, ...s.recent.filter(x => x !== id)].slice(0, 12) }))
}

export function logWorkout(entry) {
  const log = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: new Date().toISOString(),
    ...entry,
    entries: Array.isArray(entry.entries) ? entry.entries : [],
  }
  update(s => ({ ...s, logs: [log, ...s.logs].slice(0, 300) }))
  return log
}

export function removeLog(id) {
  update(s => ({ ...s, logs: s.logs.filter(log => log.id !== id) }))
}

export function clearHistory() {
  update(s => ({ ...s, logs: [] }))
}

export function saveRoutine(input) {
  const now = new Date().toISOString()
  const routine = {
    ...input,
    id: input.id || `routine-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: input.createdAt || now,
    updatedAt: now,
  }
  update(s => {
    const exists = s.routines.some(item => item.id === routine.id)
    return {
      ...s,
      routines: exists
        ? s.routines.map(item => (item.id === routine.id ? routine : item))
        : [routine, ...s.routines],
    }
  })
  return routine
}

export function deleteRoutine(id) {
  update(s => ({
    ...s,
    routines: s.routines.filter(routine => routine.id !== id),
    weekPlan: Object.fromEntries(
      Object.entries(s.weekPlan).filter(([, routineId]) => routineId !== id),
    ),
  }))
}

export function saveCustomExercise(input) {
  const now = new Date().toISOString()
  const exercise = normalizeCustomExercise({
    ...input,
    id: input.id || `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: input.createdAt || now,
    updatedAt: now,
  })
  update(s => {
    const exists = s.customExercises.some(item => item.id === exercise.id)
    return {
      ...s,
      customExercises: exists
        ? s.customExercises.map(item => (item.id === exercise.id ? exercise : item))
        : [exercise, ...s.customExercises],
    }
  })
  return exercise
}

export function deleteCustomExercise(id) {
  update(s => ({
    ...s,
    customExercises: s.customExercises.filter(exercise => exercise.id !== id),
    routines: s.routines.map(routine => ({
      ...routine,
      exercises: routine.exercises.filter(item => item.id !== id),
    })),
    favorites: s.favorites.filter(exerciseId => exerciseId !== id),
    recent: s.recent.filter(exerciseId => exerciseId !== id),
  }))
}

export function addExerciseToRoutine(routineId, exercise) {
  update(s => ({
    ...s,
    routines: s.routines.map(routine =>
      routine.id === routineId
        ? {
            ...routine,
            exercises: [
              ...routine.exercises,
              {
                id: exercise.id,
                sets: exercise.sets,
                reps: exercise.reps,
                work: exercise.work,
                rest: exercise.rest,
              },
            ],
            updatedAt: new Date().toISOString(),
          }
        : routine,
    ),
  }))
}

export function setWeekDay(day, routineId) {
  update(s => {
    const weekPlan = { ...s.weekPlan }
    if (routineId) weekPlan[day] = routineId
    else delete weekPlan[day]
    return { ...s, weekPlan }
  })
}

export function replaceWeekPlan(plan) {
  update(s => ({ ...s, weekPlan: { ...plan } }))
}

export function logBodyweight(kg, date = new Date().toISOString()) {
  const value = Number(kg)
  if (!Number.isFinite(value) || value <= 0) return null
  const key = dayKey(date)
  const entry = {
    id: `bw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date,
    kg: value,
  }
  update(s => {
    const rest = s.bodyweight.filter(item => dayKey(item.date) !== key)
    return {
      ...s,
      bodyweight: [entry, ...rest].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      ),
    }
  })
  return entry
}

export function removeBodyweight(id) {
  update(s => ({
    ...s,
    bodyweight: s.bodyweight.filter(item => item.id !== id),
  }))
}

// A goal is optional and only ever used for the chart line and a neutral
// difference. It is stored in kilograms like every other weight.
export function setBodyweightGoal(kg) {
  const value = kg === null || kg === '' ? null : Number(kg)
  update(s => ({
    ...s,
    bodyweightGoal: Number.isFinite(value) && value > 0 ? value : null,
  }))
}

export function exportData() {
  return JSON.stringify(state, null, 2)
}

export function importData(raw) {
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false
  const looksLikeHomebody = [
    'version',
    'settings',
    'profile',
    'favorites',
    'recent',
    'routines',
    'weekPlan',
    'logs',
    'bodyweight',
    'bodyweightGoal',
    'customExercises',
  ].some(key => key in parsed)
  if (!looksLikeHomebody) return false
  update(() => normalize(parsed))
  return true
}
