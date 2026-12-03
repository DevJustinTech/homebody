// Muscle groups used by the body map, routine previews and progress stats.
//
// The library describes each movement with a handful of focus labels. This
// file turns those labels into weighted muscle credits so one exercise can
// light up a primary muscle at full strength and its helpers at 0.4.

export const MUSCLES = {
  chest: { label: 'Chest', side: 'front' },
  shoulders: { label: 'Shoulders', side: 'both' },
  biceps: { label: 'Biceps', side: 'front' },
  triceps: { label: 'Triceps', side: 'back' },
  forearms: { label: 'Forearms', side: 'both' },
  core: { label: 'Core', side: 'front' },
  obliques: { label: 'Obliques', side: 'front' },
  lowerBack: { label: 'Lower back', side: 'back' },
  back: { label: 'Upper back', side: 'back' },
  glutes: { label: 'Glutes', side: 'back' },
  quads: { label: 'Quads', side: 'front' },
  hamstrings: { label: 'Hamstrings', side: 'back' },
  adductors: { label: 'Adductors', side: 'front' },
  hipFlexors: { label: 'Hip flexors', side: 'front' },
  calves: { label: 'Calves', side: 'both' },
  neck: { label: 'Neck', side: 'both' },
}

export const MUSCLE_ORDER = Object.keys(MUSCLES)

// Focus label -> [muscle, credit]. A credit of 1 is the prime mover; 0.4 is a
// meaningful helper. Keeping this table in one place means the library does
// not need a second hand-written muscle field on all 125 exercises.
const FOCUS_MUSCLES = {
  'Full body': [
    ['chest', 0.5], ['back', 0.5], ['shoulders', 0.5], ['quads', 0.6],
    ['glutes', 0.6], ['hamstrings', 0.4], ['core', 0.6],
  ],
  Quads: [['quads', 1], ['glutes', 0.4], ['calves', 0.2]],
  Hamstrings: [['hamstrings', 1], ['glutes', 0.5], ['lowerBack', 0.2]],
  Glutes: [['glutes', 1], ['hamstrings', 0.4]],
  Calves: [['calves', 1]],
  Chest: [['chest', 1], ['triceps', 0.4], ['shoulders', 0.4]],
  Back: [['back', 1], ['biceps', 0.4], ['lowerBack', 0.3]],
  Shoulders: [['shoulders', 1], ['triceps', 0.3]],
  Biceps: [['biceps', 1], ['forearms', 0.4]],
  Triceps: [['triceps', 1], ['shoulders', 0.2]],
  Core: [['core', 1], ['obliques', 0.4]],
  Obliques: [['obliques', 1], ['core', 0.6]],
  'Lower back': [['lowerBack', 1], ['glutes', 0.4], ['hamstrings', 0.2]],
  'Hip flexors': [['hipFlexors', 1], ['quads', 0.3]],
  Adductors: [['adductors', 1], ['quads', 0.3]],
  Neck: [['neck', 1], ['shoulders', 0.2]],
  Cardio: [['calves', 0.3], ['quads', 0.3], ['core', 0.2]],
  Balance: [['core', 0.5], ['glutes', 0.4], ['calves', 0.3]],
}

export function musclesFor(exercise) {
  const credits = {}
  for (const focus of exercise.focus || []) {
    for (const [muscle, credit] of FOCUS_MUSCLES[focus] || []) {
      credits[muscle] = Math.max(credits[muscle] || 0, credit)
    }
  }
  return credits
}

export function muscleLabel(id) {
  return MUSCLES[id]?.label || id
}

// The muscles an exercise hits hardest, in descending order.
export function topMuscles(exercise, limit = 3) {
  return Object.entries(musclesFor(exercise))
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id]) => id)
}

// Merge several exercise credit maps into one set of 0..1 values.
export function accumulateMuscles(exercises) {
  const totals = {}
  for (const exercise of exercises) {
    for (const [muscle, credit] of Object.entries(musclesFor(exercise))) {
      totals[muscle] = (totals[muscle] || 0) + credit
    }
  }
  const peak = Math.max(1, ...Object.values(totals))
  return Object.fromEntries(
    Object.entries(totals).map(([muscle, value]) => [muscle, value / peak]),
  )
}
