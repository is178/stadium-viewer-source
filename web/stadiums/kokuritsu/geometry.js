import stadium from '../../../data/kokuritsu.json' with { type: 'json' }

export { stadium }
export const d = Object.fromEntries(Object.entries(stadium.dims).map(([key, dim]) => [key, dim.value]))
const { layout } = stadium, rad = Math.PI / 180

const endCentre = d.ring_end_centre, sideCentre = d.ring_side_centre, centresApart = Math.hypot(endCentre, sideCentre), sideHalfAngle = Math.atan2(endCentre, sideCentre) / rad
const onSide = bearing => Math.abs((bearing % 180 + 180) % 180 - 90) <= sideHalfAngle

export function ring(bearing, r) {
  const c = Math.cos(bearing * rad), s = Math.sin(bearing * rad)
  return onSide(bearing) ? { x: (r + centresApart) * c, y: (r + centresApart) * s - Math.sign(s) * sideCentre + d.stand_centre } : { x: r * c + Math.sign(c) * endCentre, y: r * s + d.stand_centre }
}
export function unring({ x, y }) {
  const up = y - d.stand_centre, out = sideCentre + Math.abs(up), a = Math.atan2(x, out) / rad
  if (Math.abs(a) <= sideHalfAngle) return { bearing: up > 0 ? 90 - a : 270 + a, r: Math.hypot(x, out) - centresApart }
  const dx = x - Math.sign(x) * endCentre
  return { bearing: (Math.atan2(up, dx) / rad + 360) % 360, r: Math.hypot(dx, up) }
}
const arcRadius = (bearing, r) => onSide(bearing) ? r + centresApart : r
export const degreesFor = (metres, bearing, r) => metres / rad / arcRadius(bearing, r)
export const metresFor = (degrees, bearing, r) => degrees * rad * arcRadius(bearing, r)

// 半径 80 m の輪に沿って、北から何 m か。面の模様を、輪の継ぎ目なしに続けるための横の位置。
export function alongRing(bearing) {
  const half = Math.floor(bearing / 180), a = bearing - half * 180, corner = 90 - sideHalfAngle, quarter = a => (Math.min(a, corner) * 80 + Math.max(0, a - corner) * (80 + centresApart)) * rad, whole = 2 * quarter(90)
  return half * whole + (a <= 90 ? quarter(a) : whole - quarter(180 - a))
}

const tier = (n, rows, name = 'tier' + n) => ({ rows, r: d[name + '_radius'], depth: d[name + '_row_depth'], floor: d[name + '_floor'], riser: d[name + '_riser'], runs: layout.runs[n], chair: d.chair_width })
export const tiers = { 1: tier(1, 24), 2: tier(2, 17), 3: tier(3, 22) }
const lounge = { ...tiers[2], rows: 11, depth: d.lounge_row_depth, riser: d.lounge_riser, runs: layout.runs.lounge, chair: d.chair_width_lounge }
const mainTier1 = { ...tiers[1], chair: d.chair_width_main }

export const blocks = stadium.blocks.items
const byCode = new Map(blocks.map(b => [b.code, b]))
export const blockOf = code => byCode.get(code)
export const steps = b => b.tier === 2 && b.code >= layout.lounge[0] && b.code <= layout.lounge[1] ? lounge : b.tier === 1 && b.stand === 'main' ? mainTier1 : tiers[b.tier]
export const rowRadius = (b, row) => { const s = steps(b); return s.r + (row - 1) * s.depth }
export const rowFloor = (b, row) => { const s = steps(b); return s.floor + (row - 1) * s.riser }
export const widthOf = (b, row) => metresFor(b.span[1] - b.span[0], (b.span[0] + b.span[1]) / 2, rowRadius(b, row))
const within = (list, row) => list.find(([a, z]) => row >= a && row <= z)
export const hasRow = (b, row) => !!within(b.rows, row)
export const rowsOf = b => b.rows.flatMap(([a, z]) => Array.from({ length: z - a + 1 }, (_, i) => a + i))

const noAisle = 0.03
export function seatRuns(b, row) {
  const part = within(b.rows, row)
  if (!part) return []
  const w = widthOf(b, row), own = part[2]
  return (own ?? within(steps(b).runs, row)[2]).map(([f0, d0, f1, d1]) => ({ right: f0 * w + (!own && b.join === 'right' ? noAisle : d0), left: f1 * w + (!own && b.join === 'left' ? -noAisle : d1) }))
}
export function nearestChair(b, row, t) {
  const w = widthOf(b, row), at = t * w
  let best
  for (const { right, left } of seatRuns(b, row)) {
    const n = Math.max(1, Math.round((left - right) / steps(b).chair)), size = (left - right) / n
    const fromRight = right + (Math.min(n - 1, Math.max(0, Math.floor((at - right) / size))) + 0.5) * size
    if (!best || Math.abs(fromRight - at) < Math.abs(best.fromRight - at)) best = { fromRight, outside: Math.max(0, right - at, at - left) }
  }
  return best && { outside: best.outside, t: best.fromRight / w, bearing: b.span[0] + best.fromRight / w * (b.span[1] - b.span[0]) }
}

export const rounds = Object.fromEntries([1, 2, 3].map(n => [n, blocks.filter(b => b.tier === n).sort((a, b) => a.span[0] - b.span[0])]))
const widestAisle = 2.1
export function cells(n, row) {
  const out = []
  for (const b of rounds[n]) {
    const w = widthOf(b, row), bearing = metres => b.span[0] + metres / w * (b.span[1] - b.span[0]), add = (kind, right, left) => { if (left - right > 0.01) out.push({ b, kind, from: bearing(right), to: bearing(left) }) }
    const space = (right, left) => add(left - right > widestAisle ? 'gap' : 'aisle', right, left)
    if (!hasRow(b, row)) { add('gap', 0, w); continue }
    let done = 0
    for (const { right, left } of seatRuns(b, row)) { space(done, right); add('seat', right, left); done = left }
    space(done, w)
  }
  return out
}
