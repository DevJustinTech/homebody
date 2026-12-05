// Session finding, kept separate from the view so the ranking rules are easy
// to read and the same candidate list can be reused elsewhere later.

import { programProgress, routineItems, routineMinutes } from './stats.js'
import { programs, sessionExercises, sessionMinutes } from '../data/programs.js'
import { quickSessions } from '../data/quick.js'

const IMPACT_RANK = { low: 1, medium: 2, high: 3 }

// Everything a reasonable home already has. A band, a rope or a pull-up bar
// should only be offered when the person says they have more than the basics.
const HOME_EQUIPMENT = new Set([
  'chair',
  'wall',
  'table',
  'towel',
  'cushion',
  'step',
  'doorway',
  'backpack',
  'bottles',
])

export const TIME_CHOICES = [
  { value: 10, label: '10 min' },
  { value: 20, label: '20 min' },
  { value: 30, label: '30 min' },
  { value: 45, label: '45 min' },
]

export const ENERGY_CHOICES = [
  { value: 'low', label: 'Low', hint: 'Gentle' },
  { value: 'medium', label: 'Medium', hint: 'Steady' },
  { value: 'high', label: 'High', hint: 'Push' },
]

export const EQUIPMENT_CHOICES = [
  { value: 'none', label: 'Nothing' },
  { value: 'home', label: 'Home basics' },
  { value: 'any', label: 'Anything' },
]

function summarize(items) {
  const equipment = [...new Set(items.flatMap(item => item.equipment || []))]
  const level = Math.max(1, ...items.map(item => Number(item.level) || 1))
  const impact = items.reduce(
    (worst, item) =>
      (IMPACT_RANK[item.impact] || 1) > (IMPACT_RANK[worst] || 1) ? item.impact : worst,
    'low',
  )
  return {
    equipment,
    level,
    impact,
    quiet: items.every(item => item.quiet),
  }
}

function exerciseCount(items) {
  return `${items.length} ${items.length === 1 ? 'exercise' : 'exercises'}`
}

export function sessionCandidates({ routines = [], customExercises = [], logs = [] }) {
  const candidates = []

  for (const routine of routines) {
    const items = routineItems(routine, customExercises)
    if (!items.length) continue
    const summary = summarize(items)
    candidates.push({
      id: `routine:${routine.id}`,
      kind: 'routine',
      title: routine.name,
      source: 'Your routine',
      blurb: routine.notes || `${exerciseCount(items)} you saved`,
      minutes: routineMinutes(routine, customExercises),
      href: `/play/routine/${routine.id}`,
      ...summary,
    })
  }

  for (const quick of quickSessions) {
    const items = sessionExercises(quick, customExercises)
    if (!items.length) continue
    candidates.push({
      id: `quick:${quick.id}`,
      kind: 'quick',
      title: quick.name,
      source: `Quick session · ${quick.focus}`,
      blurb: quick.blurb,
      minutes: sessionMinutes(quick, customExercises),
      href: `/quick/${quick.id}`,
      ...summarize(items),
    })
  }

  for (const program of programs) {
    const progress = programProgress(program, logs)
    program.sessions.forEach((session, index) => {
      const items = sessionExercises(session, customExercises)
      if (!items.length) return
      candidates.push({
        id: `program:${program.id}:${session.id}`,
        kind: 'program',
        title: session.name,
        source: `${program.name} · ${index + 1} of ${program.sessions.length}`,
        blurb:
          items
            .slice(0, 3)
            .map(item => item.name)
            .join(' · ') || program.tagline,
        minutes: sessionMinutes(session, customExercises),
        href: `/play/program/${program.id}/${session.id}`,
        // Only call it "next" once the program is actually under way. Every
        // untouched program has a first session; labelling all of them next
        // would make the shortlist noisy and less honest.
        next: progress.started && progress.next?.id === session.id && !progress.complete,
        done: progress.done.has(session.id),
        ...summarize(items),
      })
    })
  }

  return candidates
}

function fitsEquipment(candidate, choice) {
  if (choice === 'any') return true
  if (choice === 'none') return candidate.equipment.length === 0
  return candidate.equipment.every(key => HOME_EQUIPMENT.has(key))
}

function scoreCandidate(candidate, minutes, energy) {
  let score = 0

  // Prefer a session that uses the time the person actually has, without
  // rewarding something that runs over it.
  score += (candidate.minutes / Math.max(1, minutes)) * 8
  if (candidate.minutes > minutes) score -= (candidate.minutes - minutes) * 3

  if (candidate.kind === 'routine') score += 3
  if (candidate.kind === 'quick') score += 1
  if (candidate.kind === 'program' && candidate.next) score += 6
  if (candidate.kind === 'program' && candidate.done) score -= 8

  if (energy === 'low') {
    score += candidate.level === 1 ? 4 : -(candidate.level - 1) * 5
    score += candidate.impact === 'low' ? 2 : candidate.impact === 'medium' ? -2 : -6
  } else if (energy === 'medium') {
    score += candidate.level === 2 ? 4 : candidate.level === 1 ? 2 : -2
    score += candidate.impact === 'high' ? -4 : candidate.impact === 'medium' ? 2 : 1
  } else {
    score += candidate.level === 3 ? 4 : candidate.level === 2 ? 2 : 0
    score += candidate.impact === 'high' ? 3 : candidate.impact === 'medium' ? 1 : 0
  }

  return score
}

export function recommendSessions({
  minutes = 20,
  energy = 'medium',
  equipment = 'home',
  routines = [],
  customExercises = [],
  logs = [],
  limit = 5,
} = {}) {
  const all = sessionCandidates({ routines, customExercises, logs })
  return all
    .filter(
      candidate =>
        candidate.minutes <= minutes + 2 && fitsEquipment(candidate, equipment),
    )
    .map(candidate => ({
      ...candidate,
      score: scoreCandidate(candidate, minutes, energy),
    }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.minutes - b.minutes ||
        a.title.localeCompare(b.title),
    )
    .slice(0, limit)
}
