import { stadium, d, blocks, blockOf, chairSpot, lowerFront, nearestChair, ring, rings, standPoint, unring } from './geometry.js'

const gap = 3, deepest = Math.max(...['main', 'north', 'back', 'south'].map(stand => { const p = standPoint(stand, 0, lowerFront(stand, stadium.lower.stands[stand].rows[1]) + d.row_depth); return unring(p).d }))
const shift = { 1: 0, 2: deepest + gap - d.upper_edge }
const drawn = (b, p) => { if (b.tier === 1) return [-p.x, -p.y]; const at = unring(p), q = ring(at.s, at.d + shift[2]); return [-q.x, -q.y] }

function outline(b) {
  const list = b.rows.map(row => { const all = b.lines.get(row).map(c => c.t), side = d.chair_width / 2 / b.width(row); return { row, low: Math.min(...all) - side, high: Math.max(...all) + side } })
  const filled = (key, wider, narrower) => list.map((line, i) => wider(line[key], narrower(wider(...list.slice(0, i + 1).map(l => l[key])), wider(...list.slice(i).map(l => l[key])))))
  const folds = b.corner ? [0.25, 0.5, 0.75] : Array.from({ length: 23 }, (_, i) => (i + 1) / 24)
  const point = (row, t, off) => drawn(b, b.spot(row, t, off))
  const along = (row, from, to, off) => [from, ...(from < to ? folds : folds.toReversed()).filter(t => (t - from) * (t - to) < 0), to].map(t => point(row, t, off))
  const edge = ends => list.flatMap(({ row }, i) => [...i ? along(row, ends[i - 1], ends[i], 0) : [point(row, ends[i], 0)], point(row, ends[i], d.row_depth)])
  const low = filled('low', Math.min, Math.max), high = filled('high', Math.max, Math.min)
  return [...along(list[0].row, low[0], high[0], 0), ...edge(high), ...along(list.at(-1).row, high.at(-1), low.at(-1), d.row_depth), ...edge(low).reverse()]
}
function centre(line) {
  let area = 0, x = 0, y = 0
  line.forEach(([bx, by], i) => { const [ax, ay] = line.at(i - 1), k = ax * by - bx * ay; area += k; x += (ax + bx) * k; y += (ay + by) * k })
  return [x / area / 3, y / area / 3]
}
const shapes = blocks.map(b => { const line = outline(b); return { code: b.code, tier: b.tier, middle: b.corner ? drawn(b, b.spot(4, 0.5, 0)) : centre(line), line } })

const chairAt = ({ block, row, t }) => nearestChair(blockOf(block), row, t), tapSlack = 2
let chairs
function at([px, py], loose) {
  chairs ??= blocks.flatMap(b => b.rows.flatMap(row => b.lines.get(row).map(chair => ({ seat: { block: b.code, row, t: chair.t }, point: drawn(b, chairSpot(b, row, chair)) }))))
  let best, least = Infinity
  for (const chair of chairs) { const x = chair.point[0] - px, y = chair.point[1] - py, off = x * x + y * y; if (off < least) { least = off; best = chair } }
  return least > tapSlack ** 2 && !loose ? null : { ...best.seat }
}

const reach = 3, rows = (code, t) => { const b = blockOf(code); return b.rows.filter(row => nearestChair(b, row, t).off <= reach) }
// 下の層は、出入口の手すりが目の前に来ない列にする。
const clearRow = b => b.corner ? 9 : b.tier === 1 ? 21 : 10, openRow = code => rows(code, 0.5).reduce((best, row) => Math.abs(row - clearRow(blockOf(code))) < Math.abs(best - clearRow(blockOf(code))) ? row : best)

const stands = { main: 'メイン', centre: 'メイン中央', back: 'バック', north: '北サイド', south: '南サイド', corner: 'コーナー' }, tiers = { 1: '下層', 2: '上層' }
const standOf = b => b.corner ? 'corner' : ['下層C', '下層D'].includes(b.code) ? 'centre' : b.stand
const label = b => `${b.letter} ${b.numbers.join('〜')}番`
export default {
  id: 'kashima',
  name: stadium.names.shown,
  tag: 'メルカリスタジアム',
  stands,
  tiers,
  blocks: blocks.map(b => ({ code: b.code, slug: `${b.tier === 1 ? 'lower' : 'upper'}-${b.letter.toLowerCase()}`, name: `${stands[standOf(b)]}${tiers[b.tier]} ${label(b)}`, stand: standOf(b), tier: b.tier, label: label(b), restarts: standOf(b) === 'corner' })),
  areas: stadium.ticket_areas.items.map(({ name, blocks }) => ({ name, blocks })),
  first: { block: '下層Q', row: 21 },
  kit: { home: 0xa3182f, away: 0xf0f0ee, shorts: 0x1d2140 },
  openRow,
  rows,
  eye(seat) { const b = blockOf(seat.block); return { ...chairSpot(b, seat.row, chairAt(seat)), z: b.floor(seat.row) + d.eye_height_seated } },
  width: (code, row) => blockOf(code).width(row),
  seatNumber: seat => chairAt(seat).number,
  beside(code, way) { const b = blockOf(code), round = rings[b.tier]; return round.at((round.indexOf(b) + way) % round.length).code },
  map: {
    size: [0, 1].map(k => Math.max(...shapes.flatMap(s => s.line.map(p => Math.abs(p[k])))) + 2),
    text: 0,
    shapes,
    labels: [['メイン', 'main', 39.5], ['バック', 'back', 39.5], ['北', 'north', 59], ['南', 'south', 59]].map(([text, stand, v]) => { const p = standPoint(stand, 0, v); return { text, at: [-p.x, -p.y] } }),
    place(seat) { const b = blockOf(seat.block); return drawn(b, chairSpot(b, seat.row, chairAt(seat))) },
    at
  },
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
