import stadium from '../../../data/saitama.json' with { type: 'json' }

export { stadium }
export const d = Object.fromEntries(Object.entries(stadium.dims).map(([key, dim]) => [key, dim.value]))
const { middle, corner, side } = stadium.plan, rad = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k
export const turn = a => ((a % 360) + 360) % 360
const cornerFrom = middle.facet * middle.facets, sideFrom = cornerFrom + corner.facet * corner.facets

// 向きの、円弧の中心、1列目の半径、面の角度、面の真ん中の向き。
export function arcAt(bearing) {
  const b = turn(bearing), axis = b > 180 ? 270 : 90, away = b - axis, q = Math.abs(away), sy = b > 180 ? -1 : 1, sx = b < 90 || b > 270 ? 1 : -1
  const [arc, from, x, y] = q <= cornerFrom ? [middle, 0, 0, -sy * middle.centre] : q <= sideFrom ? [corner, cornerFrom, sx * corner.centre[0], sy * corner.centre[1]] : [side, sideFrom, -sx * side.centre, 0]
  const facet = Math.min(Math.floor((q - from) / arc.facet + 1e-9), arc.facets - 1)
  return { x, y, radius: arc.radius, facet: arc.facet, middle: axis + (away < 0 ? -1 : 1) * (from + (facet + 0.5) * arc.facet) }
}
// 席の輪。s は、1列目の席の真ん中から後ろへの距離。
export function ring(bearing, s) {
  const { x, y, radius, facet, middle } = arcAt(bearing), r = (radius + s) * Math.cos(facet / 2 * rad) / Math.cos((bearing - middle) * rad)
  return { x: x + r * Math.cos(bearing * rad), y: y + r * Math.sin(bearing * rad) }
}
export function unring({ x, y }) {
  const sy = y < 0 ? -1 : 1, sx = x < 0 ? -1 : 1, axis = y < 0 ? 270 : 90, from = (cx, cy) => turn(Math.atan2(y - cy, x - cx) / rad)
  let bearing = from(0, -sy * middle.centre)
  if (Math.abs(bearing - axis) > cornerFrom) bearing = from(-sx * side.centre, 0)
  if (Math.abs(bearing - axis) > cornerFrom && Math.abs(bearing - axis) < sideFrom) bearing = from(sx * corner.centre[0], sy * corner.centre[1])
  const arc = arcAt(bearing)
  return { bearing, s: Math.hypot(x - arc.x, y - arc.y) * Math.cos((bearing - arc.middle) * rad) / Math.cos(arc.facet / 2 * rad) - arc.radius }
}

// 輪に沿った長さ。向き 0 から向き bearing まで、1列目から s 後ろの線の上で測る（m）。円弧の境をまたいでも続いた数になる。
const arcs = [0, 90 - sideFrom, 90 - cornerFrom, 90 + cornerFrom, 90 + sideFrom, 270 - sideFrom, 270 - cornerFrom, 270 + cornerFrom, 270 + sideFrom, 360].slice(0, -1).map((from, i, all) => ({ from, to: all[i + 1] ?? 360, radius: arcAt((from + (all[i + 1] ?? 360)) / 2).radius }))
arcs.reduce((sum, arc) => { arc.before = sum; return sum + (arc.to - arc.from) * rad * arc.radius }, 0)
const lap = arcs.at(-1).before + (360 - arcs.at(-1).from) * rad * arcs.at(-1).radius
export function alongRing(bearing, s) {
  const b = turn(bearing), arc = arcs.find(a => b < a.to)
  return arc.before + (b - arc.from) * rad * arc.radius + (bearing - b) / 360 * lap + bearing * rad * s
}
export function bearingOf(metres, s) {
  const whole = lap + 360 * rad * s, laps = Math.floor(metres / whole), left = metres - laps * whole, start = a => a.before + a.from * rad * s, arc = arcs.findLast(a => start(a) <= left)
  return laps * 360 + arc.from + (left - start(arc)) / rad / (arc.radius + s)
}

// 列の、1列目からの距離と、床の高さ。
const linesOf = deck => stadium.rows[deck] ?? stadium.rows.lower
function between(deck, row, k) {
  const nodes = linesOf(deck), i = Math.max(1, nodes.findIndex(([at]) => at >= row)), [a, b] = [nodes[i - 1], nodes[i]]
  return mix(a[k], b[k], (row - a[0]) / (b[0] - a[0]))
}
export const rowDistance = (deck, row) => between(deck, row, 1), rowFloor = (deck, row) => between(deck, row, 2)

// 席の並び。段（deck）ごと、列ごとに、通路で切れない席のまとまり（run）が、座って右から左へ並ぶ。from と to は端の席の真ん中、right と left は端の席の外側の端の向き。
const nearTo = (bearing, other) => other + turn(bearing - other + 180) - 180, loneSeat = 0.46
export const decks = Object.fromEntries(Object.keys(stadium.seats).filter(key => key.includes('_')).map(deck => [deck, openRuns(deck)]))
function openRuns(deck) {
  const rows = new Map(), middle = deck.startsWith('north') ? 360 : 180
  for (const [row0, row1, first, right0, right1, left0, left1, counts] of stadium.seats[deck]) for (let row = row0; row <= row1; row++) {
    const s = rowDistance(deck, row), end = (a, b) => { if (row0 === row1) return a; const { radius } = arcAt(a), [x0, x1, x] = [rowDistance(deck, row0), rowDistance(deck, row1), s].map(v => 1 / (radius + v)); return a + (nearTo(b, a) - a) * (x - x0) / (x1 - x0) }
    const from = nearTo(end(right0, right1), middle), to = nearTo(end(left0, left1), from), run = seatRun(first, counts[row - row0] ?? counts, from, to, s)
    rows.set(row, [...rows.get(row) ?? [], run])
  }
  for (const runs of rows.values()) runs.sort((a, b) => a.from - b.from)
  return new Map([...rows].sort((a, b) => a[0] - b[0]))
}
function seatRun(first, count, from, to, s) {
  const [a, b] = [alongRing(from, s), alongRing(to, s)], chair = count > 1 ? (b - a) / (count - 1) : loneSeat
  return { first, count, from, to, chair, right: bearingOf(a - chair / 2, s), left: bearingOf(b + chair / 2, s) }
}
const chairBearing = ({ count, from, to }, i) => count > 1 ? mix(from, to, i / (count - 1)) : from

// 選べるブロック（入口）。span は、座って右の端から左の端までの向き。lines は、列ごとの、そのブロックの席のまとまり。
const tableSeat = 1000
export const blocks = stadium.blocks.items.map(b => {
  const deck = `${b.stand}_${b.tier === 3 ? 'upper' : 'lower'}`, ranges = [b.seats, ...b.tables ? [b.tables.map(n => tableSeat + n)] : []], lines = new Map()
  for (const [row, runs] of decks[deck]) if (row >= b.rows[0] && row <= b.rows[1]) {
    const s = rowDistance(deck, row), own = runs.flatMap(run => ranges.flatMap(([low, high]) => {
      const i = Math.max(0, low - run.first), j = Math.min(run.count - 1, high - run.first)
      return i > j ? [] : j - i === run.count - 1 ? [run] : [seatRun(run.first + i, j - i + 1, chairBearing(run, i), chairBearing(run, j), s)]
    }))
    if (own.length) lines.set(row, own)
  }
  const rows = [...lines.keys()], ends = [...lines.values()], middle = rows[rows.length >> 1]
  return { ...b, deck, lines, rows, span: [Math.min(...ends.map(runs => runs[0].right)), Math.max(...ends.map(runs => runs.at(-1).left))], s: rowDistance(deck, middle) }
})
const byCode = new Map(blocks.map(b => [b.code, b]))
export const blockOf = code => byCode.get(code)
// ビジターの応援席（222〜224入口）の、両端の向き。
export const visitors = [(blockOf('221').span[1] + blockOf('222').span[0]) / 2, blockOf('224').span[1]]

export const bearingAt = (b, t) => bearingOf(mix(alongRing(b.span[0], b.s), alongRing(b.span[1], b.s), t), b.s)
export const placeOf = (b, bearing) => { const [from, to] = b.span.map(v => alongRing(v, b.s)); return (alongRing(bearing, b.s) - from) / (to - from) }
// 席の無い所も含めた、ブロック全体の幅。
export const widthOf = (b, row) => { const s = rowDistance(b.deck, row); return alongRing(b.span[1], s) - alongRing(b.span[0], s) }
// 列 row の、向き bearing にいちばん近い席。off は、そこまでの横の距離（m）。
export function nearestChair(b, row, bearing) {
  const s = rowDistance(b.deck, row), at = alongRing(bearing, s)
  let best
  for (const run of b.lines.get(row)) {
    const i = Math.min(run.count - 1, Math.max(0, Math.round((at - alongRing(run.from, s)) / run.chair))), found = chairBearing(run, i), off = Math.abs(alongRing(found, s) - at)
    if (!best || off < best.off) best = { number: run.first + i, bearing: found, off }
  }
  return best
}
