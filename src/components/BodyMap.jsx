// A front/back body map used for exercise filters, routine previews and
// training balance. Regions are deliberately simple shapes: the point is to
// read at a glance, not to be an anatomy plate.
//
// values: { chest: 0.8, quads: 0.4, ... } with 0..1 intensity.
// selected: one muscle id, highlighted with a heavier outline.
// onSelect: makes regions buttons (used as a filter).

import { MUSCLES, muscleLabel } from '../data/muscles.js'

const FRONT = [
  { id: 'shoulders', shape: 'circle', cx: 57, cy: 52, r: 7 },
  { id: 'shoulders', shape: 'circle', cx: 103, cy: 52, r: 7 },
  { id: 'chest', shape: 'ellipse', cx: 72, cy: 58, rx: 8.5, ry: 7 },
  { id: 'chest', shape: 'ellipse', cx: 88, cy: 58, rx: 8.5, ry: 7 },
  { id: 'biceps', shape: 'ellipse', cx: 50, cy: 68, rx: 5.5, ry: 12, rotate: 10 },
  { id: 'biceps', shape: 'ellipse', cx: 110, cy: 68, rx: 5.5, ry: 12, rotate: -10 },
  { id: 'forearms', shape: 'ellipse', cx: 42, cy: 102, rx: 4.5, ry: 13, rotate: 8 },
  { id: 'forearms', shape: 'ellipse', cx: 118, cy: 102, rx: 4.5, ry: 13, rotate: -8 },
  { id: 'core', shape: 'rect', x: 72, y: 70, width: 16, height: 42, rx: 6 },
  { id: 'obliques', shape: 'ellipse', cx: 66, cy: 86, rx: 4.5, ry: 17 },
  { id: 'obliques', shape: 'ellipse', cx: 94, cy: 86, rx: 4.5, ry: 17 },
  { id: 'hipFlexors', shape: 'ellipse', cx: 70, cy: 126, rx: 6, ry: 5.5 },
  { id: 'hipFlexors', shape: 'ellipse', cx: 90, cy: 126, rx: 6, ry: 5.5 },
  { id: 'quads', shape: 'ellipse', cx: 70, cy: 158, rx: 7, ry: 22 },
  { id: 'quads', shape: 'ellipse', cx: 90, cy: 158, rx: 7, ry: 22 },
  { id: 'adductors', shape: 'ellipse', cx: 77, cy: 158, rx: 3.2, ry: 18 },
  { id: 'adductors', shape: 'ellipse', cx: 83, cy: 158, rx: 3.2, ry: 18 },
  { id: 'calves', shape: 'ellipse', cx: 72, cy: 216, rx: 5, ry: 15 },
  { id: 'calves', shape: 'ellipse', cx: 88, cy: 216, rx: 5, ry: 15 },
  { id: 'neck', shape: 'rect', x: 74, y: 34, width: 12, height: 10, rx: 4 },
]

const BACK = [
  { id: 'shoulders', shape: 'circle', cx: 57, cy: 52, r: 7 },
  { id: 'shoulders', shape: 'circle', cx: 103, cy: 52, r: 7 },
  { id: 'back', shape: 'path', d: 'M62 46 Q80 40 98 46 L94 64 Q80 58 66 64 Z' },
  { id: 'back', shape: 'ellipse', cx: 70, cy: 80, rx: 9, ry: 15 },
  { id: 'back', shape: 'ellipse', cx: 90, cy: 80, rx: 9, ry: 15 },
  { id: 'triceps', shape: 'ellipse', cx: 50, cy: 68, rx: 5.5, ry: 12, rotate: 10 },
  { id: 'triceps', shape: 'ellipse', cx: 110, cy: 68, rx: 5.5, ry: 12, rotate: -10 },
  { id: 'forearms', shape: 'ellipse', cx: 42, cy: 102, rx: 4.5, ry: 13, rotate: 8 },
  { id: 'forearms', shape: 'ellipse', cx: 118, cy: 102, rx: 4.5, ry: 13, rotate: -8 },
  { id: 'lowerBack', shape: 'rect', x: 73, y: 99, width: 14, height: 19, rx: 5 },
  { id: 'glutes', shape: 'ellipse', cx: 72, cy: 130, rx: 9, ry: 8.5 },
  { id: 'glutes', shape: 'ellipse', cx: 88, cy: 130, rx: 9, ry: 8.5 },
  { id: 'hamstrings', shape: 'ellipse', cx: 70, cy: 160, rx: 7, ry: 22 },
  { id: 'hamstrings', shape: 'ellipse', cx: 90, cy: 160, rx: 7, ry: 22 },
  { id: 'calves', shape: 'ellipse', cx: 72, cy: 216, rx: 5, ry: 15 },
  { id: 'calves', shape: 'ellipse', cx: 88, cy: 216, rx: 5, ry: 15 },
  { id: 'neck', shape: 'rect', x: 74, y: 34, width: 12, height: 10, rx: 4 },
]

function Region({ part, value, selected, onSelect }) {
  const active = value > 0
  const common = {
    className:
      'body-region' +
      (active ? ' is-on' : '') +
      (selected === part.id ? ' is-selected' : '') +
      (onSelect ? ' is-clickable' : ''),
    style: { '--tone': Math.min(1, value) },
    onClick: onSelect ? () => onSelect(part.id) : undefined,
    role: onSelect ? 'button' : undefined,
    tabIndex: onSelect ? 0 : undefined,
    'aria-pressed': onSelect ? selected === part.id : undefined,
    'aria-label': onSelect ? `Filter by ${muscleLabel(part.id)}` : muscleLabel(part.id),
    onKeyDown: onSelect
      ? event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            onSelect(part.id)
          }
        }
      : undefined,
  }

  if (part.shape === 'circle') {
    return <circle {...common} cx={part.cx} cy={part.cy} r={part.r} />
  }
  if (part.shape === 'rect') {
    return (
      <rect
        {...common}
        x={part.x}
        y={part.y}
        width={part.width}
        height={part.height}
        rx={part.rx}
      />
    )
  }
  if (part.shape === 'path') {
    return <path {...common} d={part.d} />
  }
  return (
    <ellipse
      {...common}
      cx={part.cx}
      cy={part.cy}
      rx={part.rx}
      ry={part.ry}
      transform={part.rotate ? `rotate(${part.rotate} ${part.cx} ${part.cy})` : undefined}
    />
  )
}

function Figure({ side, values, selected, onSelect }) {
  return (
    <figure className="body-figure">
      <svg
        viewBox="0 0 160 262"
        role={onSelect ? 'group' : 'img'}
        aria-label={`${side === 'front' ? 'Front' : 'Back'} body map`}
      >
        <g className="body-silhouette">
          <circle className="body-part" cx="80" cy="22" r="13" />
          <rect className="body-part" x="74" y="34" width="12" height="10" rx="3" />
          <path className="body-part" d="M60 46 Q80 38 100 46 L98 84 Q96 108 94 122 L66 122 Q64 108 62 84 Z" />
          <rect className="body-part" x="62" y="118" width="36" height="23" rx="9" />
          <rect className="body-part" x="45" y="48" width="13" height="38" rx="6.5" transform="rotate(10 51 67)" />
          <rect className="body-part" x="102" y="48" width="13" height="38" rx="6.5" transform="rotate(-10 109 67)" />
          <rect className="body-part" x="38" y="84" width="11" height="38" rx="5.5" transform="rotate(8 43 103)" />
          <rect className="body-part" x="111" y="84" width="11" height="38" rx="5.5" transform="rotate(-8 117 103)" />
          <rect className="body-part" x="65" y="138" width="14" height="58" rx="7" />
          <rect className="body-part" x="81" y="138" width="14" height="58" rx="7" />
          <rect className="body-part" x="67" y="194" width="11" height="52" rx="5.5" />
          <rect className="body-part" x="82" y="194" width="11" height="52" rx="5.5" />
          <ellipse className="body-part" cx="72" cy="250" rx="8" ry="4" />
          <ellipse className="body-part" cx="88" cy="250" rx="8" ry="4" />
        </g>
        <g>
          {(side === 'front' ? FRONT : BACK).map((part, index) => (
            <Region
              key={`${part.id}-${index}`}
              part={part}
              value={values[part.id] || 0}
              selected={selected}
              onSelect={onSelect}
            />
          ))}
        </g>
      </svg>
      <figcaption>{side === 'front' ? 'Front' : 'Back'}</figcaption>
    </figure>
  )
}

export default function BodyMap({
  values = {},
  selected = '',
  onSelect,
  className = '',
  compact = false,
}) {
  return (
    <div
      className={'body-map' + (compact ? ' body-map-compact' : '') + (className ? ` ${className}` : '')}
    >
      <Figure side="front" values={values} selected={selected} onSelect={onSelect} />
      <Figure side="back" values={values} selected={selected} onSelect={onSelect} />
    </div>
  )
}

export function MuscleLegend({ values = {}, limit = 4 }) {
  const entries = Object.entries(values)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
  if (entries.length === 0) return null
  return (
    <ul className="muscle-legend">
      {entries.map(([id, value]) => (
        <li key={id}>
          <span className="muscle-dot" style={{ opacity: 0.35 + value * 0.65 }} />
          {muscleLabel(id)}
        </li>
      ))}
    </ul>
  )
}

export { MUSCLES }
