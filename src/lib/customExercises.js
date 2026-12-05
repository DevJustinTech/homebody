// Custom exercises are the same shape as the hand-written catalogue, with two
// differences: they carry `custom: true`, and they have no movement animation.
// The neutral figure is supplied by the component layer, never by pretending a
// generic loop demonstrates the user's movement.

import { CATEGORIES, EQUIPMENT, FOCUS_AREAS } from '../data/exercises.js'

const FALLBACK = {
  setup: 'Set up in a position you can hold with control.',
  move: 'Move slowly through a range that feels stable and comfortable.',
  breathe: 'Breathe steadily. Exhale on the effort, inhale on the way back.',
  easier: 'Use a smaller range, take more rest, or remove the load.',
  harder: 'Slow the movement down, add a pause, or add a little load.',
  cues: [
    'Move slowly enough to stay in control',
    'Stop before the range feels sharp',
  ],
}

const IMPACTS = ['low', 'medium', 'high']
const SPACES = ['small', 'medium']
const POSITIONS = ['standing', 'floor', 'wall', 'hanging']

function clampInt(value, min, max, fallback) {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.max(min, Math.min(max, Math.round(number)))
}

function text(value, fallback) {
  const clean = String(value ?? '').trim()
  return clean || fallback
}

function list(value) {
  if (Array.isArray(value)) return value
  return String(value ?? '')
    .split(/[\n,]/)
    .map(item => item.trim())
    .filter(Boolean)
}

function tagsFor(category, focus, tags) {
  const supplied = list(tags)
    .map(tag => tag.replace(/^#/, '').trim().toLowerCase())
    .filter(Boolean)
  if (supplied.length) return [...new Set(supplied)]
  return [...new Set([category, ...focus].map(item => item.toLowerCase()))]
}

export function newCustomExercise() {
  return {
    id: '',
    custom: true,
    name: '',
    category: 'Strength',
    focus: ['Full body'],
    equipment: [],
    level: 1,
    impact: 'low',
    space: 'small',
    quiet: true,
    position: 'standing',
    unilateral: false,
    sets: 3,
    reps: '8–12',
    work: 40,
    rest: 20,
    setup: '',
    move: '',
    breathe: FALLBACK.breathe,
    cues: [...FALLBACK.cues],
    avoid: '',
    easier: '',
    harder: '',
    tags: [],
  }
}

export function normalizeCustomExercise(input = {}) {
  const source = input && typeof input === 'object' ? input : {}
  const base = newCustomExercise()
  const category = CATEGORIES.includes(source.category) ? source.category : base.category
  const focus = list(source.focus).filter(item => FOCUS_AREAS.includes(item))
  const safeFocus = focus.length ? focus : base.focus
  const equipment = list(source.equipment).filter(item => EQUIPMENT[item])
  const cues = list(source.cues)

  return {
    ...base,
    ...source,
    id: typeof source.id === 'string' ? source.id : '',
    custom: true,
    name: String(source.name ?? '').trim(),
    category,
    focus: [...new Set(safeFocus)],
    equipment: [...new Set(equipment)],
    level: [1, 2, 3].includes(Number(source.level)) ? Number(source.level) : base.level,
    impact: IMPACTS.includes(source.impact) ? source.impact : base.impact,
    space: SPACES.includes(source.space) ? source.space : base.space,
    quiet: source.quiet !== false,
    position: POSITIONS.includes(source.position) ? source.position : base.position,
    unilateral: Boolean(source.unilateral),
    sets: clampInt(source.sets, 1, 10, base.sets),
    reps: text(source.reps, base.reps),
    work: clampInt(source.work, 5, 600, base.work),
    rest: clampInt(source.rest, 0, 300, base.rest),
    setup: text(source.setup, FALLBACK.setup),
    move: text(source.move, FALLBACK.move),
    breathe: text(source.breathe, FALLBACK.breathe),
    cues: cues.length ? cues.slice(0, 6) : [...FALLBACK.cues],
    avoid: String(source.avoid ?? '').trim(),
    easier: text(source.easier, FALLBACK.easier),
    harder: text(source.harder, FALLBACK.harder),
    tags: tagsFor(category, safeFocus, source.tags),
    pattern: 'custom',
    anim: {},
    createdAt: source.createdAt || null,
    updatedAt: source.updatedAt || null,
  }
}

export function validateCustomExercise(input = {}) {
  const errors = []
  if (!String(input.name ?? '').trim()) errors.push('Give the exercise a name.')
  if (!list(input.focus).some(item => FOCUS_AREAS.includes(item))) {
    errors.push('Choose at least one body part.')
  }
  if (!CATEGORIES.includes(input.category)) errors.push('Choose a type.')
  if (!String(input.reps ?? '').trim()) errors.push('Add a rep or time target.')
  if (!(Number(input.sets) >= 1)) errors.push('Sets must be at least one.')
  if (!(Number(input.work) >= 5)) errors.push('Work time must be at least five seconds.')
  if (!(Number(input.rest) >= 0)) errors.push('Rest cannot be negative.')
  return errors
}
