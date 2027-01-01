import { stadium, d, alongAt, blocks, blockOf, nearestChair, onPitch, inStand, placeOf, onRing, radiusOf, ringOf, rowFloor, fromRing, widthOf } from './geometry.js'

const lift = 13, halfRow = d.row_depth / 2, raised = b => b.tier === 1 ? 0 : lift
const mapPoint = (stand, uv) => { const { x, y } = onPitch(stand, uv); return [-x, -y] }
const onMap = (b, row, q, out = 0) => mapPoint(b.stand, onRing(ringOf(b.stand, b.partOf(row)), radiusOf(b.stand, b.partOf(row), row) + raised(b) + out, q))
const along = (b, row, from, to, out) => { const n = Math.max(1, Math.ceil(Math.abs(to - from) / 4)); return Array.from({ length: n + 1 }, (_, i) => onMap(b, row, from + (to - from) * i / n, out)) }

function outline(b) {
  const list = b.rows.map(row => ({ row, right: b.lines.get(row)[0].right, left: b.lines.get(row).at(-1).left }))
  const filled = (key, wider, narrower) => list.map((line, i) => wider(line[key], narrower(wider(...list.slice(0, i + 1).map(l => l[key])), wider(...list.slice(i).map(l => l[key])))))
  const edge = ends => list.flatMap(({ row }, i) => [...i ? along(b, row, ends[i - 1], ends[i], -halfRow) : [onMap(b, row, ends[i], -halfRow)], onMap(b, row, ends[i], halfRow)])
  const right = filled('right', Math.max, Math.min), left = filled('left', Math.min, Math.max), [first, last] = [b.rows[0], b.rows.at(-1)]
  return [...along(b, first, right[0], left[0], -halfRow), ...edge(left), ...along(b, last, left.at(-1), right.at(-1), halfRow), ...edge(right).reverse()]
}
function centre(line) {
  let area = 0, x = 0, y = 0
  line.forEach(([bx, by], i) => { const [ax, ay] = line.at(i - 1), k = ax * by - bx * ay; area += k; x += (ax + bx) * k; y += (ay + by) * k })
  return [x / area / 3, y / area / 3]
}
const shapes = blocks.map(b => { const line = outline(b); return { code: b.code, tier: b.tier, middle: centre(line), line } })

const tapSlack = 2, nearest = (list, far) => list.reduce((best, one) => far(one) < far(best) ? one : best)
function seatPoint(b, row, { uv }) {
  const { q, radius } = fromRing(ringOf(b.stand, b.partOf(row)), uv)
  return mapPoint(b.stand, onRing(ringOf(b.stand, b.partOf(row)), radius + raised(b), q))
}
function at([px, py], loose) {
  let best
  for (const b of blocks) {
    const uv = inStand(b.stand, { x: -px, y: -py }), away = row => Math.abs(fromRing(ringOf(b.stand, b.partOf(row)), uv).radius - raised(b) - radiusOf(b.stand, b.partOf(row), row)), row = nearest(b.rows, away)
    for (const near of b.rows.filter(r => Math.abs(r - row) <= 4)) {
      const chair = nearestChair(b, near, fromRing(ringOf(b.stand, b.partOf(near)), uv).q), [x, y] = seatPoint(b, near, chair), off = Math.hypot(x - px, y - py)
      if (!best || off < best.off) best = { off, seat: { block: b.code, row: near, t: placeOf(b, chair.q) } }
    }
  }
  return best.off > tapSlack && !loose ? null : best.seat
}

const reach = 6, rows = (code, t) => { const b = blockOf(code), q = alongAt(b, t); return b.rows.filter(row => nearestChair(b, row, q).off <= reach) }
// 2階から上は列ごとに手すりがあり、まとまりの前の方の列では、ピッチの上を横切る。まとまりの最初の列ごとに、横切らない列を選ぶ。
const besideAisle = 1.2, clearOfRail = { 29: row => row === 32 || row === 33 || row > 40, 36: row => row > 40, 44: row => row > 49, 53: row => row > 59 }
const rowOnSelect = { N24: 33 }
function openRow(code) {
  if (rowOnSelect[code]) return rowOnSelect[code]
  const b = blockOf(code), middle = alongAt(b, 0.5), wanted = b.tier === 1 ? 17 : b.rows[Math.floor(b.rows.length * 0.45)]
  return nearest(rows(code, 0.5).filter(clearOfRail[b.rows[0]] ?? (() => true)), row => Math.abs(row - wanted) + 20 * Math.max(0, nearestChair(b, row, middle).off - besideAisle))
}

const chains = [...Map.groupBy(blocks, b => [b.stand, Object.keys(stadium.blocks.items.find(i => i.code === b.code).seats).at(-1)].join()).values()]
  .flatMap(list => list[0].stand === 'main' && list[0].tier === 2 ? [list.slice(0, 3), list.slice(3)] : [list]).map(list => list.map(b => b.code))
function beside(code, way) { const list = chains.find(l => l.includes(code)); return list[list.indexOf(code) - way] ?? null }

export default {
  id: 'toyota',
  name: stadium.names.shown,
  stands: { main: 'メイン', back: 'バック', north: '北サイド', south: '南サイド' },
  tiers: { 1: '1F', 2: '2F', 3: '3F', 4: '4F', main: { 2: '3F前方', 3: '3F後方' } },
  blocks: blocks.map(({ code, name, label, stand, tier }) => ({ code, slug: code.toLowerCase(), name, label, stand, tier })),
  areas: stadium.ticket_areas.items.map(({ name, blocks }) => ({ name, blocks })),
  areaWords: { label: '席の区分' },
  first: { block: 'E14', row: 17 },
  kit: { home: 0xd7152b, away: 0x2450a0, shirts: 0xb81426 },
  openRow,
  rowOnSelect,
  rows,
  eye({ block, row, t }) {
    const b = blockOf(block)
    return { ...onPitch(b.stand, nearestChair(b, row, alongAt(b, t)).uv), z: rowFloor(b, row) + d.eye_height_seated }
  },
  width: (code, row) => widthOf(blockOf(code), row),
  seatNumber({ block, row, t }) { const b = blockOf(block); return nearestChair(b, row, alongAt(b, t)).number },
  beside,
  far: 3600,
  map: {
    size: [0, 1].map(k => Math.max(...shapes.flatMap(s => s.line.map(p => Math.abs(p[k])))) + 2),
    text: 6,
    shapes,
    labels: [['メイン', 'main', 40], ['バック', 'back', 40], ['北', 'north', 62], ['南', 'south', 62]].map(([text, stand, v]) => ({ text, at: mapPoint(stand, [0, v]) })),
    place({ block, row, t }) { const b = blockOf(block); return seatPoint(b, row, nearestChair(b, row, alongAt(b, t))) },
    at
  },
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
