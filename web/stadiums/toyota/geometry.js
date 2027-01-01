import stadium from '../../../data/toyota.json' with { type: 'json' }

export { stadium }
export const d = Object.fromEntries(Object.entries(stadium.dims).map(([key, dim]) => [key, dim.value]))
const { middle, rings } = stadium.plan, rad = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k, shapeOf = stand => stand === 'main' || stand === 'back' ? 'long' : 'short'

const toPitch = { main: ([right, out]) => [-right, -out], back: ([right, out]) => [right, out], south: ([right, out]) => [-out, right], north: ([right, out]) => [out, -right] }
const toStand = { main: ([x, y]) => [-x, -y], back: ([x, y]) => [x, y], south: ([x, y]) => [y, -x], north: ([x, y]) => [-y, x] }
// スタンドの座標 [right, out]。right は座って右（番号の増える向き）、out は外。原点はスタジアムの中心。左右の向きは、pen.js の u と逆。
export function onPitch(stand, place) { const [x, y] = toPitch[stand](place); return { x: x + middle[0], y: y + middle[1] } }
export const inStand = (stand, { x, y }) => toStand[stand]([x - middle[0], y - middle[1]])

export const ringOf = (stand, part) => rings[shapeOf(stand)][part]
export const halfRow = d.row_depth / 2
export const radiusOf = (stand, part, row) => { const ring = ringOf(stand, part); return ring.radius + (row - ring.first) * d.row_depth }
export function floorOf(stand, part, row) { const { rows: [first, last], floor: [low, high], grow = 0 } = stadium.rows[shapeOf(stand)][part]; return low + (high - low) * (row - first) / (last - first) + grow * (row - first) * (row - last) / 2 }

export const EVEN = 70
// 輪に沿った位置 q（m）。輪の中心より内側はまっすぐで right と同じ、外側は、決まった半径 EVEN で測った円弧の長さ。列が変わっても、同じ q は同じ向きになる。
export function onRing(ring, radius, q) {
  const [c, v] = ring.centre, side = q < 0 ? -1 : 1, bend = Math.max(0, Math.abs(q) - c) / EVEN
  return [side * (Math.min(Math.abs(q), c) + radius * Math.sin(bend)), v + radius * Math.cos(bend)]
}
export function fromRing(ring, [right, w]) {
  const [c, v] = ring.centre, past = Math.abs(right) - c, bend = past > 0 ? Math.atan2(past, w - v) : 0
  return { q: past > 0 ? Math.sign(right) * (c + bend * EVEN) : right, radius: past > 0 ? Math.hypot(past, w - v) : w - v }
}
const lengthAt = (ring, radius, q) => Math.sign(q) * (Math.min(Math.abs(q), ring.centre[0]) + Math.max(0, Math.abs(q) - ring.centre[0]) * radius / EVEN)

function numbers(text, base, last) {
  const [list, end = last] = text.split('/'), marks = list.trim().split(' ').map(mark => mark.split(/[:-]/).map(Number)), out = new Map()
  marks.forEach(([row, high, low = base], i) => { for (let r = row; r <= (marks[i + 1]?.[0] - 1 || +end); r++) out.set(r, { high, low, top: Math.max(...marks.slice(0, i + 1).map(m => m[1])) }) })
  return out
}
function runOf(ring, radius, [angle, side], { high, low, top }, base, ends) {
  const chair = (ends[0] - ends[1]) / (top - base + 1), first = ends[0] - (top - high) * chair, count = high - low + 1, sin = Math.sin(angle * rad), cos = Math.cos(angle * rad), [c, v] = ring.centre
  const place = s => {
    if (!ring.bend) return [side * c + radius * sin + s * cos, v + radius * cos - s * sin]
    const past = (Math.abs(s) - c) / radius
    return past <= 0 ? [s, v + radius] : [Math.sign(s) * (c + radius * Math.sin(past)), v + radius * Math.cos(past)]
  }
  const at = i => place(first - (i + 0.5) * chair), q = i => fromRing(ring, place(first - i * chair)).q
  return { high, count, chair: Math.abs(chair), seat: at, right: q(0), left: q(count) }
}
const lastRow = { '1F前': 9, '1F後': 27, '2F前': 33, '2F後': { long: 43, short: 56 }, '3F': 52, '4F': 77 }
function linesOf(stand, part, [from, to]) {
  const ring = ringOf(stand, part), last = lastRow[part][shapeOf(stand)] ?? lastRow[part], rows = new Map()
  for (const [key, [angle, side, text, edges]] of Object.entries(stadium.seats[stand][part])) {
    const base = +key; if (base < from || base > to) continue
    const table = numbers(text, base, last)
    for (const [row0, row1, high0, high1, low0, low1] of edges) for (let row = row0; row <= row1; row++) {
      const k = row1 > row0 ? (row - row0) / (row1 - row0) : 0, run = runOf(ring, radiusOf(stand, part, row), [angle, side], table.get(row), base, [mix(high0, high1, k), mix(low0, low1, k)])
      rows.set(row, [...rows.get(row) ?? [], run])
    }
  }
  return rows
}

// 選べるブロック。lines は、列ごとの、席のまとまり（座って右から左へ）。span は、右の端と左の端の、輪に沿った位置。
export const blocks = stadium.blocks.items.map(({ seats, ...b }) => {
  const lines = new Map(), parts = new Map()
  for (const [part, range] of Object.entries(seats)) for (const [row, runs] of linesOf(b.stand, part, range)) { lines.set(row, runs.sort((x, y) => y.right - x.right)); parts.set(row, part) }
  const rows = [...lines.keys()].sort((x, y) => x - y), all = [...lines.values()]
  return { ...b, lines, rows, partOf: row => parts.get(row) ?? parts.get(rows.reduce((best, r) => Math.abs(r - row) < Math.abs(best - row) ? r : best)), span: [Math.max(...all.map(runs => runs[0].right)), Math.min(...all.map(runs => runs.at(-1).left))] }
})
const byCode = new Map(blocks.map(b => [b.code, b]))
export const blockOf = code => byCode.get(code)
export const alongAt = (b, t) => mix(...b.span, t), placeOf = (b, q) => (q - b.span[0]) / (b.span[1] - b.span[0])
export const rowFloor = (b, row) => floorOf(b.stand, b.partOf(row), row)
// 席の無い所も含めた、ブロック全体の幅。
export function widthOf(b, row) { const part = b.partOf(row), [right, left] = b.span.map(q => lengthAt(ringOf(b.stand, part), radiusOf(b.stand, part, row), q)); return right - left }
// 列 row の、輪に沿った位置 q にいちばん近い席。off は、そこまでの横の距離（m）。
export function nearestChair(b, row, q) {
  const ring = ringOf(b.stand, b.partOf(row)), radius = radiusOf(b.stand, b.partOf(row), row), here = lengthAt(ring, radius, q)
  let best
  for (const run of b.lines.get(row)) {
    const i = Math.min(run.count - 1, Math.max(0, Math.floor((run.right - q) / (run.right - run.left) * run.count))), uv = run.seat(i), at = fromRing(ring, uv).q, off = Math.abs(lengthAt(ring, radius, at) - here)
    if (!best || off < best.off) best = { number: run.high - i, uv, q: at, off }
  }
  return best
}
