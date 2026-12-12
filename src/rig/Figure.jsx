import { BODY, STAGE, add, joints, upDir } from './geometry.js'

const INK = 'var(--fig-ink)'
const LIMB = 'var(--fig-limb)'
const FAR = 'var(--fig-far)'
const PAPER = 'var(--fig-paper)'
const LINE = 'var(--fig-line)'
const SOFT = 'var(--fig-soft)'

const mul = (v, k) => ({ x: v.x * k, y: v.y * k })
const perp = v => ({ x: -v.y, y: v.x })

// A tapered capsule between two joints: a quadrilateral with rounded ends.
// Wider at the root, narrower at the far joint, which is what makes a limb
// read as a limb instead of a pipe.
function Capsule({ a, b, wa, wb = wa, fill, opacity = 1 }) {
  const ux = b.x - a.x
  const uy = b.y - a.y
  const len = Math.hypot(ux, uy) || 1
  const nx = -uy / len
  const ny = ux / len
  const d = `M ${a.x + (nx * wa) / 2} ${a.y + (ny * wa) / 2}
    L ${b.x + (nx * wb) / 2} ${b.y + (ny * wb) / 2}
    L ${b.x - (nx * wb) / 2} ${b.y - (ny * wb) / 2}
    L ${a.x - (nx * wa) / 2} ${a.y - (ny * wa) / 2} Z`
  return (
    <g fill={fill} opacity={opacity}>
      <path d={d} />
      <circle cx={a.x} cy={a.y} r={wa / 2} />
      <circle cx={b.x} cy={b.y} r={wb / 2} />
    </g>
  )
}

// Catmull-Rom through the points, as a closed cubic path. Gives the torso and
// other soft masses an organic outline without hand-writing every curve.
function smoothClosed(pts) {
  const n = pts.length
  let d = `M ${pts[0].x} ${pts[0].y} `
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }
    d += `C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${p2.x} ${p2.y} `
  }
  return d + 'Z'
}

function Torso({ p, j }) {
  const f = p.facing || 1
  const front = p.view === 'front'
  const upU = upDir(p.torso + (p.curl || 0))
  const upL = upDir(p.torso)
  const sideU = front ? perp(upU) : upDir(p.torso + (p.curl || 0) + 90 * f)
  const sideL = front ? perp(upL) : upDir(p.torso + 90 * f)

  // Front-back depth in a side view, half-width in a front view. The chest is
  // deeper in front than the back, the pelvis deeper behind than in front.
  const chest = front ? [20, 20] : [18, 12.5]
  const waist = front ? [13.5, 13.5] : [11, 10]
  const hips = front ? [16, 16] : [12, 13.5]

  const cF = add(j.chest, mul(sideU, chest[0]))
  const cB = add(j.chest, mul(sideU, -chest[1]))
  const wF = add(j.waist, mul(sideL, waist[0]))
  const wB = add(j.waist, mul(sideL, -waist[1]))
  const hF = add(j.pelvis, mul(sideL, hips[0]))
  const hB = add(j.pelvis, mul(sideL, -hips[1]))
  const top = add(j.chest, mul(upU, 3))
  const crotch = add(j.pelvis, mul(upL, -4))

  const outline = smoothClosed([cB, wB, hB, crotch, hF, wF, cF, top])
  return (
    <g>
      <path d={outline} fill={INK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path
        d={`M ${hF.x} ${hF.y} Q ${j.pelvis.x} ${j.pelvis.y - 1} ${hB.x} ${hB.y}`}
        stroke={PAPER}
        strokeWidth="2"
        opacity="0.85"
        strokeLinecap="round"
        fill="none"
      />
      {front ? (
        <g fill="none" stroke={PAPER} strokeLinecap="round" opacity="0.5">
          <path d={`M ${j.chest.x - 12} ${j.chest.y + 3} Q ${j.chest.x - 6} ${j.chest.y + 8} ${j.chest.x - 1} ${j.chest.y + 4}`} strokeWidth="1.6" />
          <path d={`M ${j.chest.x + 12} ${j.chest.y + 3} Q ${j.chest.x + 6} ${j.chest.y + 8} ${j.chest.x + 1} ${j.chest.y + 4}`} strokeWidth="1.6" />
          <path d={`M ${j.waist.x} ${j.waist.y - 1} L ${j.waist.x} ${j.waist.y + 5}`} strokeWidth="1.3" opacity="0.6" />
        </g>
      ) : (
        <path
          d={`M ${add(j.chest, mul(sideU, chest[0] * 0.4)).x} ${add(j.chest, mul(sideU, chest[0] * 0.4)).y} Q ${j.chest.x} ${j.chest.y + 8} ${add(j.chest, mul(upU, -6)).x} ${add(j.chest, mul(upU, -6)).y}`}
          fill="none"
          stroke={PAPER}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.35"
        />
      )}
    </g>
  )
}

function Head({ p, j }) {
  const f = p.facing || 1
  const angle = p.torso + (p.curl || 0) + p.head
  const nd = upDir(angle)
  const fd = upDir(angle + 90 * f)
  const base = j.head
  const front = p.view === 'front'
  const side = front ? perp(nd) : fd
  const P = (a, b) => ({
    x: base.x + side.x * a + nd.x * b,
    y: base.y + side.y * a + nd.y * b,
  })

  const neckTop = add(base, mul(nd, -BODY.head * 0.45))
  const eye = P(4.2, 3.6)

  const profile = [
    P(5.6, 8.6),
    P(0.6, 12.4),
    P(-7.8, 9.2),
    P(-10.2, 2.2),
    P(-8.2, -4.8),
    P(-4.6, -9.2),
    P(1.2, -11.4),
    P(4.8, -8.6),
    P(4.8, -5.2),
    P(4.2, -3.2),
    P(8.4, -0.6),
    P(5.4, 1.4),
    P(6.0, 4.4),
  ]

  const oval = [
    P(0, 12.8),
    P(7.4, 9.6),
    P(9.6, 2.2),
    P(8.0, -5.6),
    P(4.2, -10.8),
    P(0, -12.2),
    P(-4.2, -10.8),
    P(-8.0, -5.6),
    P(-9.6, 2.2),
    P(-7.4, 9.6),
  ]

  return (
    <g>
      <Capsule a={add(j.chest, mul(nd, 1))} b={neckTop} wa={11.5} wb={8} fill={INK} />
      <path
        d={front ? smoothClosed(oval) : smoothClosed(profile)}
        fill={INK}
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {front ? (
        <g>
          <circle cx={P(4.6, 2).x} cy={P(4.6, 2).y} r="1.5" fill={PAPER} />
          <circle cx={P(-4.6, 2).x} cy={P(-4.6, 2).y} r="1.5" fill={PAPER} />
          <path
            d={`M ${P(-2.2, -5.2).x} ${P(-2.2, -5.2).y} Q ${P(0, -6.4).x} ${P(0, -6.4).y} ${P(2.2, -5.2).x} ${P(2.2, -5.2).y}`}
            fill="none"
            stroke={PAPER}
            strokeWidth="1.3"
            strokeLinecap="round"
            opacity="0.75"
          />
          <ellipse cx={P(9.8, 0).x} cy={P(9.8, 0).y} rx="2" ry="3.2" fill="none" stroke={PAPER} strokeWidth="1.1" opacity="0.6" />
          <ellipse cx={P(-9.8, 0).x} cy={P(-9.8, 0).y} rx="2" ry="3.2" fill="none" stroke={PAPER} strokeWidth="1.1" opacity="0.6" />
        </g>
      ) : (
        <g>
          <circle cx={eye.x} cy={eye.y} r="1.5" fill={PAPER} />
          <ellipse
            cx={P(-7, 0.4).x}
            cy={P(-7, 0.4).y}
            rx="2.1"
            ry="3"
            fill="none"
            stroke={PAPER}
            strokeWidth="1.1"
            opacity="0.6"
            transform={`rotate(${-(angle + 90 * f)} ${P(-7, 0.4).x} ${P(-7, 0.4).y})`}
          />
        </g>
      )}
    </g>
  )
}

function Arm({ side, j, far }) {
  const shoulder = side === 'A' ? j.shoulderA : j.shoulderB
  const elbow = side === 'A' ? j.elbowA : j.elbowB
  const hand = side === 'A' ? j.handA : j.handB
  const fill = far ? FAR : LIMB
  const k = far ? 0.92 : 1
  const ux = hand.x - elbow.x
  const uy = hand.y - elbow.y
  const len = Math.hypot(ux, uy) || 1
  const u = { x: ux / len, y: uy / len }
  const n = perp(u)
  const thumb = { x: hand.x + u.x * 1.5 + n.x * 3.4, y: hand.y + u.y * 1.5 + n.y * 3.4 }
  return (
    <g>
      <Capsule a={shoulder} b={elbow} wa={11 * k} wb={8 * k} fill={fill} />
      <Capsule a={elbow} b={hand} wa={8 * k} wb={6 * k} fill={fill} />
      <ellipse
        cx={hand.x}
        cy={hand.y}
        rx={4.8 * k}
        ry={3.3 * k}
        fill={fill}
        transform={`rotate(${(Math.atan2(u.y, u.x) * 180) / Math.PI} ${hand.x} ${hand.y})`}
      />
      <circle cx={thumb.x} cy={thumb.y} r={1.9 * k} fill={fill} />
    </g>
  )
}

function Leg({ side, p, j, far }) {
  const hip = side === 'A' ? j.hipA : j.hipB
  const knee = side === 'A' ? j.kneeA : j.kneeB
  const ankle = side === 'A' ? j.ankleA : j.ankleB
  const toe = side === 'A' ? j.toeA : j.toeB
  const fill = far ? FAR : LIMB
  const k = far ? 0.94 : 1
  const lift = (side === 'A' ? p.liftA : p.liftB) || 0
  const fu = { x: toe.x - ankle.x, y: toe.y - ankle.y }
  const flen = Math.hypot(fu.x, fu.y) || 1
  const heel = { x: ankle.x - (fu.x / flen) * 4.5, y: ankle.y - (fu.y / flen) * 4.5 }
  return (
    <g transform={lift ? `translate(0 ${-lift})` : undefined}>
      <Capsule a={hip} b={knee} wa={15.5 * k} wb={11 * k} fill={fill} />
      <Capsule a={knee} b={ankle} wa={11.5 * k} wb={7 * k} fill={fill} />
      {p.view === 'side' ? (
        <Capsule a={heel} b={toe} wa={7.5 * k} wb={4.5 * k} fill={fill} />
      ) : (
        <ellipse cx={ankle.x} cy={ankle.y + 2.5} rx={6.4 * k} ry={3.5 * k} fill={fill} />
      )}
    </g>
  )
}

function Chair({ x = 282, seatY = 200, facing = -1, width = 56, height = 54, ground = BODY.ground }) {
  const backX = x + facing * (width / 2)
  const frontX = x - facing * (width / 2)
  return (
    <g fill="none" stroke={LINE} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M ${frontX} ${seatY} L ${backX} ${seatY} L ${backX} ${seatY - height}`} />
      <path d={`M ${backX - facing * 8} ${seatY - height} L ${backX} ${seatY - height} L ${backX} ${seatY - height + 8}`} />
      <path d={`M ${frontX} ${seatY} L ${frontX} ${ground}`} />
      <path d={`M ${backX} ${seatY} L ${backX} ${ground}`} />
      <path d={`M ${frontX + 4} ${seatY + 2} L ${backX - 4} ${seatY + 2}`} opacity="0.5" />
    </g>
  )
}

function Wall({ x = 324, facing = -1 }) {
  return (
    <g stroke={LINE} strokeWidth="2" fill="none" strokeLinecap="round">
      <path d={`M ${x} 36 L ${x} ${BODY.ground}`} />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M ${x} ${64 + i * 25} l ${facing * 12} 12`} opacity="0.55" />
      ))}
    </g>
  )
}

function Table({ x = 280, topY = 160, width = 110, ground = BODY.ground }) {
  return (
    <g fill="none" stroke={LINE} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M ${x - width / 2} ${topY} L ${x + width / 2} ${topY}`} />
      <path d={`M ${x - width / 2 + 8} ${topY} L ${x - width / 2 + 8} ${ground}`} />
      <path d={`M ${x + width / 2 - 8} ${topY} L ${x + width / 2 - 8} ${ground}`} />
      <path d={`M ${x - width / 2} ${topY + 7} L ${x + width / 2} ${topY + 7}`} opacity="0.45" />
    </g>
  )
}

function Bar({ y = 48, left = 118, right = 282, ground = BODY.ground }) {
  return (
    <g fill="none" stroke={LINE} strokeWidth="2.2" strokeLinecap="round">
      <path d={`M ${left} ${y} L ${right} ${y}`} />
      <path d={`M ${left} ${y} L ${left} ${ground}`} />
      <path d={`M ${right} ${y} L ${right} ${ground}`} />
      <path d={`M ${left - 8} ${y - 3} L ${left - 8} ${y + 3}`} />
      <path d={`M ${right + 8} ${y - 3} L ${right + 8} ${y + 3}`} />
    </g>
  )
}

function Backpack({ p, j }) {
  const f = p.facing || 1
  const center = add(add(j.chest, { x: -f * 18, y: 0 }), { x: 0, y: 18 })
  return (
    <g transform={`translate(${center.x} ${center.y}) rotate(${-p.torso})`}>
      <rect x="-17" y="-22" width="34" height="44" rx="8" fill="none" stroke={LINE} strokeWidth="2.2" />
      <path d="M -12 -14 Q 0 -20 12 -14" fill="none" stroke={LINE} strokeWidth="2" />
      <path d="M -17 -8 L -22 -2" stroke={LINE} strokeWidth="2" strokeLinecap="round" />
      <path d="M 17 -8 L 22 -2" stroke={LINE} strokeWidth="2" strokeLinecap="round" />
    </g>
  )
}

function Band({ j, between = 'hands', color = 'var(--fig-band)' }) {
  const a = between === 'ankles' ? j.ankleA : j.handA
  const b = between === 'ankles' ? j.ankleB : j.handB
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2 + (between === 'ankles' ? 10 : 12)
  return (
    <path
      d={`M ${a.x} ${a.y} Q ${mx} ${my}, ${b.x} ${b.y}`}
      fill="none"
      stroke={color}
      strokeWidth="3"
      strokeLinecap="round"
      strokeDasharray="0"
    />
  )
}

function Towel({ j }) {
  const a = j.handA
  const b = j.handB
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2 + 6
  return (
    <path
      d={`M ${a.x} ${a.y} Q ${mx} ${my + 5}, ${b.x} ${b.y}`}
      fill="none"
      stroke={LINE}
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeDasharray="5 4"
    />
  )
}

function Bottles({ j }) {
  return (
    <g fill="none" stroke={LINE} strokeWidth="2">
      {[j.handA, j.handB].map((h, i) => (
        <g key={i}>
          <rect x={h.x - 5} y={h.y + 2} width="10" height="18" rx="3" fill={SOFT} />
          <path d={`M ${h.x - 3} ${h.y + 2} L ${h.x - 3} ${h.y - 2} L ${h.x + 3} ${h.y - 2} L ${h.x + 3} ${h.y + 2}`} />
        </g>
      ))}
    </g>
  )
}

function Cushion({ x = 200, y = 250, w = 64, h = 12 }) {
  return <rect x={x - w / 2} y={y - h} width={w} height={h} rx="6" fill={SOFT} stroke={LINE} strokeWidth="1.6" />
}

function Steps({ x = 292 }) {
  return (
    <g fill="none" stroke={LINE} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M ${x - 30} ${BODY.ground} L ${x - 30} 232 L ${x + 2} 232 L ${x + 2} 210 L ${x + 34} 210 L ${x + 34} ${BODY.ground}`} />
      <path d={`M ${x - 30} 238 L ${x + 2} 238`} opacity="0.5" />
      <path d={`M ${x + 2} 216 L ${x + 34} 216`} opacity="0.5" />
    </g>
  )
}

function Doorway({ x = 292 }) {
  return (
    <g fill="none" stroke={LINE} strokeWidth="2" strokeLinecap="round">
      <path d={`M ${x} 60 L ${x} ${BODY.ground}`} />
      <path d={`M ${x + 46} 60 L ${x + 46} ${BODY.ground}`} />
      <path d={`M ${x} 60 L ${x + 46} 60`} />
    </g>
  )
}

function Prop({ kind, j, p, ...opts }) {
  switch (kind) {
    case 'chair':
      return <Chair {...opts} />
    case 'wall':
      return <Wall {...opts} />
    case 'table':
      return <Table {...opts} />
    case 'bar':
      return <Bar {...opts} />
    case 'backpack':
      return <Backpack p={p} j={j} />
    case 'band':
      return <Band j={j} between={opts.between} />
    case 'towel':
      return <Towel j={j} />
    case 'bottles':
      return <Bottles j={j} />
    case 'cushion':
      return <Cushion {...opts} />
    case 'steps':
      return <Steps {...opts} />
    case 'doorway':
      return <Doorway {...opts} />
    case 'rope':
      return <Rope j={j} />
    default:
      return null
  }
}

export default function Figure({
  pose,
  props = [],
  className = '',
  showFloor = true,
  mat = true,
  preserve = 'xMidYMid meet',
  viewBox = `0 0 ${STAGE.w} ${STAGE.h}`,
  title,
}) {
  const j = joints(pose)
  const behind = props.filter(x => x.behind !== false)
  const front = props.filter(x => x.behind === false)
  return (
    <svg
      className={'figure ' + className}
      viewBox={viewBox}
      preserveAspectRatio={preserve}
      role="img"
      aria-label={title || 'Exercise demonstration'}
    >
      {title && <title>{title}</title>}
      {showFloor && (
        <g>
          <path d={`M 26 ${BODY.ground} L 374 ${BODY.ground}`} stroke={LINE} strokeWidth="1.4" />
          {mat && <rect x="112" y={BODY.ground - 7} width="176" height="7" rx="3.5" fill={SOFT} />}
        </g>
      )}
      {behind.map((pr, i) => <Prop key={i} kind={pr.kind} j={j} p={pose} {...pr} />)}
      <Arm side="B" j={j} far />
      <Leg side="B" p={pose} j={j} far />
      <Torso p={pose} j={j} />
      <Head p={pose} j={j} />
      <Leg side="A" p={pose} j={j} />
      <Arm side="A" j={j} />
      {front.map((pr, i) => <Prop key={i} kind={pr.kind} j={j} p={pose} {...pr} />)}
    </svg>
  )
}

function Rope({ j }) {
  const a = j.handA
  const b = j.handB
  const low = BODY.ground - 4
  return (
    <path
      d={`M ${a.x} ${a.y} Q ${a.x - 22} ${low}, ${(a.x + b.x) / 2} ${low} Q ${b.x + 22} ${low}, ${b.x} ${b.y}`}
      fill="none"
      stroke={LINE}
      strokeWidth="2"
      strokeLinecap="round"
      strokeDasharray="3 5"
      opacity="0.75"
    />
  )
}
