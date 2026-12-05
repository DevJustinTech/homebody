// Weights are stored in kilograms. This file is the only place that converts
// them for display or accepts a display value back into the store.

const KG_PER_LB = 0.45359237

export function unitLabel(units = 'metric') {
  return units === 'imperial' ? 'lb' : 'kg'
}

export function fromKg(kg, units = 'metric') {
  const value = Number(kg) || 0
  return units === 'imperial' ? value / KG_PER_LB : value
}

export function toKg(value, units = 'metric') {
  const number = Number(value) || 0
  return units === 'imperial' ? number * KG_PER_LB : number
}

function round(value, digits = 1) {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

export function formatWeight(kg, units = 'metric') {
  const value = round(fromKg(kg, units), 1)
  return `${value.toLocaleString(undefined, { maximumFractionDigits: 1 })} ${unitLabel(units)}`
}

// A plain dotted decimal for <input type="number">, without a unit or grouping.
export function weightValue(kg, units = 'metric') {
  return String(round(fromKg(kg, units), 1))
}

export function bodyweightRange(units = 'metric') {
  return units === 'imperial'
    ? { min: 44, max: 880, step: 0.1 }
    : { min: 20, max: 400, step: 0.1 }
}
