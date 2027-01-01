import { stadium, d, alongAt, blocks, blockOf, chairLift, edgeOf, farOf, lap, metresAt, nearestChair, placeOf, ring, rings, rowFloor, sOf, stepOf, unring, widthOf } from './geometry.js'

const gap = 3, shift = { 1: 0, 2: edgeOf(1, stadium.rows.lower.length + 1) + gap - d.upper_edge }
const mapPoint = (s, far) => { const p = ring(s, far); return [-p.x, -p.y] }
const seatPoint = (b, row, s) => mapPoint(s, farOf(b, row) + shift[b.tier])
const arc = (from, to, far) => { const [a, z] = [metresAt(from, far), metresAt(to, far)], n = Math.max(1, Math.ceil(Math.abs(z - a) / 4)); return Array.from({ length: n + 1 }, (_, i) => mapPoint(alongAt(a + (z - a) * i / n, far), far)) }

function outline(b) {
  const list = b.rows.map(row => { const runs = b.lines.get(row), front = edgeOf(b.tier, stepOf(b.tier, b.area, row)) + shift[b.tier]; return { front, back: front + d.row_depth, low: Math.min(...runs.map(r => r.low)), high: Math.max(...runs.map(r => r.high)) } })
  const filled = (key, wider, narrower) => list.map((line, i) => wider(line[key], narrower(wider(...list.slice(0, i + 1).map(l => l[key])), wider(...list.slice(i).map(l => l[key])))))
  const edge = ends => list.flatMap(({ front, back }, i) => [...i ? arc(ends[i - 1], ends[i], front) : [mapPoint(ends[i], front)], mapPoint(ends[i], back)])
  const low = filled('low', Math.min, Math.max), high = filled('high', Math.max, Math.min)
  return [...arc(low[0], high[0], list[0].front), ...edge(high), ...arc(high.at(-1), low.at(-1), list.at(-1).back), ...edge(low).reverse()]
}
function centre(line) {
  let area = 0, x = 0, y = 0
  line.forEach(([bx, by], i) => { const [ax, ay] = line.at(i - 1), k = ax * by - bx * ay; area += k; x += (ax + bx) * k; y += (ay + by) * k })
  return [x / area / 3, y / area / 3]
}
const shapes = blocks.map(b => { const line = outline(b); return { code: b.code, tier: b.tier, middle: centre(line), line } })

const tapSlack = 2, nearest = (list, far) => list.reduce((best, one) => far(one) < far(best) ? one : best)
function at([px, py], loose) {
  const { s, far } = unring({ x: -px, y: -py })
  let best
  for (const b of blocks) {
    const wanted = s + Math.round((b.low - s) / lap) * lap, row = nearest(b.rows, row => Math.abs(farOf(b, row) + shift[b.tier] - far))
    for (const near of b.rows.filter(r => Math.abs(r - row) <= 6)) {
      const chair = nearestChair(b, near, wanted), [x, y] = seatPoint(b, near, chair.s), off = Math.hypot(x - px, y - py)
      if (!best || off < best.off) best = { off, seat: { block: b.code, row: near, t: placeOf(b, chair.s) } }
    }
  }
  return best.off > tapSlack && !loose ? null : best.seat
}

const reach = 3, rows = (code, t) => { const b = blockOf(code), s = sOf(b, t); return b.rows.filter(row => nearestChair(b, row, s).off <= reach) }
const clearRow = ({ code, area, first, tier }) => tier === 1 ? (code === '下層N1' ? 16 : 15) : area === 'M' && first > 100 && first < 380 ? 9 : code === '上層S141' || code === '上層S181' ? 7 : 11
const openRow = code => { const want = clearRow(blockOf(code)); return nearest(rows(code, 0.5), row => Math.abs(row - want)) }
const chairAt = ({ block, row, t }) => { const b = blockOf(block); return nearestChair(b, row, sOf(b, t)) }

const stands = { main: 'メイン', back: 'バック', north: '北サイド', south: '南サイド' }, tiers = { 1: '下層', 2: '上層' }, numbers = b => `${b.area}${b.first}〜${b.first + 19}番`
export default {
  id: 'ajinomoto',
  name: stadium.names.shown,
  tag: '味の素スタジアム',
  stands,
  tiers,
  blocks: blocks.map(b => ({ code: b.code, slug: `${b.tier === 1 ? 'lower' : 'upper'}-${b.area.toLowerCase()}${b.first}`, name: `${stands[b.stand]}${tiers[b.tier]} ${numbers(b)}`, stand: b.stand, tier: b.tier, label: numbers(b) })),
  areas: stadium.ticket_areas.items.map(({ name, blocks }) => ({ name, blocks })),
  first: { block: '下層B221', row: 15 },
  kit: { home: 0x22408f, away: 0xb3252f, shorts: 0x22408f },
  openRow,
  rows,
  eye(seat) { const b = blockOf(seat.block); return { ...ring(chairAt(seat).s, farOf(b, seat.row)), z: rowFloor(b, seat.row) + d.eye_height_seated + chairLift(b.tier) } },
  width: (code, row) => widthOf(blockOf(code), row),
  seatNumber: seat => chairAt(seat).number,
  beside(code, way) { const b = blockOf(code), round = rings[b.tier]; return round.at((round.indexOf(b) + way) % round.length).code },
  map: {
    size: [0, 1].map(k => Math.max(...shapes.flatMap(s => s.line.map(p => Math.abs(p[k])))) + 2),
    text: 0,
    shapes,
    labels: [['メイン', 388.25, -9], ['バック', 129.42, -9], ['北', 0, -14], ['南', 258.83, -14]].map(([text, s, far]) => ({ text, at: mapPoint(s, far) })),
    place(seat) { return seatPoint(blockOf(seat.block), seat.row, chairAt(seat).s) },
    at
  },
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
