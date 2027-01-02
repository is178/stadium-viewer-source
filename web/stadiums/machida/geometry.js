import stadium from '../../../data/machida.json' with { type: 'json' }

export { stadium }
export const d = Object.fromEntries(Object.entries(stadium.dims).map(([k, v]) => [k, v.value]))
export const blocks = stadium.blocks.items
const indexed = new Map(blocks.map(b => [b.code, b]))
export const blockOf = code => indexed.get(code)
export const isEnd = b => b.stand in stadium.ends
export const mix = (a, b, t) => a + (b - a) * t
export const across = (b, t) => mix(...b.span, t)

export function step(b, row) {
  const i = row - 1
  if (isEnd(b)) return { depth: i * d.end_tread, floor: d.end_floor + i * d.end_riser, tread: d.end_tread }
  if (b.stand === 'main') {
    if (b.tier === 2) return { depth: d.main_front + i * .82, floor: 3.76 + i * .476, tread: .82 }
    return { depth: d.main_upper + i * .89, floor: 9.94 + i * .46, tread: .89 }
  }
  if (b.tier === 1) return { depth: d.back_front + i * d.back_tread, floor: .6 + i * d.back_riser, tread: d.back_tread }
  if (b.tier === 2) return { depth: d.upper_front + i * .85, floor: 6.39 + i * .32, tread: .85 }
  const rear = row >= 12
  return { depth: d.upper_front + (row - 7) * d.upper_tread + (rear ? 1.78 : .2), floor: rear ? 13.48 + (row - 12) * d.upper_riser : 10.317 + (row - 7) * d.upper_riser, tread: d.upper_tread }
}

const edges = Object.fromEntries(Object.entries(stadium.ends).map(([stand, points]) => [stand, points.map(([x, y], i) => {
  const [a, b] = points[Math.max(0, i - 1)], [c, e] = points[Math.min(points.length - 1, i + 1)], length = Math.hypot(c - a, e - b)
  return (depth) => [x + depth * (e - b) / length, y - depth * (c - a) / length]
})]))

// 横位置 u は着席して左が正。両端は通路番号＋区画内の割合、長辺は中央からの距離。
export function point(stand, u, depth, z) {
  if (stand === 'main') {
    const a = u / d.main_curve, r = d.main_curve + depth - d.main_front
    return [r * Math.sin(a), d.main_curve - d.main_front - r * Math.cos(a), z]
  }
  if (stand === 'back') {
    const out = Math.abs(u) - d.back_bend
    if (out <= 0) return [-u, depth, z]
    const a = out / 65, r = depth - 3
    return [-Math.sign(u) * (d.back_bend + r * Math.sin(a)), 3 + r * Math.cos(a), z]
  }
  const end = edges[stand], i = Math.max(0, Math.min(end.length - 2, Math.floor(u)))
  const [x, y] = end[i](depth), [a, b] = end[i + 1](depth)
  return [mix(x, a, u - i), mix(y, b, u - i), z]
}

export const distance = (b, depth, a, c) => {
  const [x, y] = point(b.stand, a, depth, 0), [p, q] = point(b.stand, c, depth, 0)
  return Math.hypot(p - x, q - y)
}
const sections = (b, row, count) => {
  if (isEnd(b)) return b.bays.length === 2 ? [Math.floor(count / 2), Math.ceil(count / 2)] : [count]
  if (b.stand === 'back' && b.tier === 1 && b.bays.length === 1) return [count]
  if ((b.code === 'ZB' || b.code === 'ZF') && row <= 11) return [14, 14]
  if (b.code === 'ZA' && row >= 12) return [6, 14, 14, 7]
  if (b.code === 'ZG' && row >= 12) return [9, 14, 14, 6]
  return b.bays
}
function chairs(b, row) {
  const { depth, floor } = step(b, row), [start, end] = b.span, width = distance(b, depth, start, end)
  const ranges = b.rows[row], bays = sections(b, row, ranges.at(-1)[1])
  const reverse = b.stand === 'main' || b.stand === 'back' && b.tier > 1
  const units = bays.map(n => {
    if (isEnd(b)) return 1
    if (b.tier === 3 && b.code === 'ZD') return n === 11 ? 6.1 : 7.05
    return n + 2
  })
  const total = units.reduce((a, v) => a + v, 0), seats = []
  let offset = 0, number = b.code === 'ZB' && row <= 11 ? 2 : 0
  for (const [i, n] of bays.entries()) {
    const share = units[i] / total, gap = Math.min(.56 / (width * share), Math.max(.04, (1 - n * .41 / (width * share)) / 2))
    for (let j = 0; j < n; j++) {
      number++
      if (!ranges.some(([a, c]) => a <= number && number <= c)) continue
      const fraction = offset + share * mix(gap, 1 - gap, (j + .5) / n)
      const f = row < 12 ? fraction : b.code === 'ZG' ? mix(.005, .925, fraction) : b.code === 'ZA' ? mix(.075, .995, fraction) : fraction
      const t = reverse ? 1 - f : f, u = across(b, t), [x, y] = point(b.stand, u, depth, floor)
      seats.push({ number, t, u, x, y, floor, bay: i })
    }
    offset += share
  }
  if (reverse) seats.reverse()
  return { row, width, seats }
}
const tables = new Map(blocks.map(b => [b, Object.keys(b.rows).map(r => chairs(b, +r))]))
export const bands = b => tables.get(b)
export const band = (b, row) => bands(b).find(o => o.row === row) ?? bands(b)[0]
// 等距離なら、ブラウザごとの丸め誤差にかかわらず先の席を選ぶ。
export const nearest = (seats, t) => seats.reduce((a, s) => Math.abs(s.t - t) + 1e-10 < Math.abs(a.t - t) ? s : a)
export const chairAt = ({ block, row, t }) => nearest(band(blockOf(block), row).seats, t)

export const decks = Object.fromEntries(Object.keys(stadium.ends).concat('main', 'back').map(stand => [stand, { stand }]))

export function toDeck(deck, { x, y }) {
  const stand = y < 0 ? 'main' : 'back'
  const rise = d.main_curve - d.main_front - y
  const side = stand === 'main'
    ? { stand, s: Math.hypot(x, rise) - d.main_curve, u: Math.atan2(x, rise) * d.main_curve }
    : { stand, s: Math.hypot(Math.max(0, Math.abs(x) - d.back_bend), y - 3) + 3 - d.back_front, u: -x }
  if (Math.abs(x) < 61) return side
  const end = x > 0 ? 'north' : 'south', edge = stadium.ends[end]
  let nearest = Infinity, along = null
  for (let i = 1; i < edge.length; i++) {
    const [a, b] = edge[i - 1], dx = edge[i][0] - a, dy = edge[i][1] - b, length = Math.hypot(dx, dy)
    const t = Math.min(1, Math.max(0, ((x - a) * dx + (y - b) * dy) / (length * length)))
    const distance = Math.hypot(x - a - t * dx, y - b - t * dy)
    if (distance < nearest) {
      nearest = distance
      along = { stand: end, u: i - 1 + t, s: ((x - a) * dy - (y - b) * dx) / length }
    }
  }
  return nearest < Math.hypot(side.s, Math.max(0, Math.abs(x) - 62)) ? along : side
}
