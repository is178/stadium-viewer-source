import { blockAddress, distance, firstRow, hasRow, model, nearestSeat, offsetOf, ringPoint, rowsIn, seatEye, stadium } from './geometry.js'

const { tiers } = model, blocks = stadium.blocks.items, byCode = Object.fromEntries(blocks.map(b => [b.code, b]))
const turn = a => ((a % 360) + 360) % 360, wide = b => turn(b.to - b.from)
const addressOf = ({ block, row, t }) => blockAddress(model, byCode[block], row - 1, t)
// 1周の並び。角度の小さい方から。
const rings = { 1: [], 2: [] }
for (const b of [...blocks].sort((a, b) => a.from - b.from)) rings[b.tier].push(b.code)

// 座席図。1階と2階は、真上から見ると重なるので、間を空けて描く。
const gap = tiers[1].depth * 2, inner = tiers[1].depth * tiers[1].rows, outer = tiers[2].depth * tiers[2].rows
const start = { 1: 0, 2: inner + gap }, end = { 1: inner, 2: inner + gap + outer }
const flat = (angle, r) => { const p = ringPoint(model, angle * Math.PI / 180, r); return [-p.x, -p.y] }
const place = ({ block, row, t }) => { const b = byCode[block]; return flat(b.from + wide(b) * t, start[b.tier] + (row - 0.5) * tiers[b.tier].depth) }
const shapes = blocks.map(b => {
  const arc = r => Array.from({ length: 13 }, (_, i) => flat(b.from + wide(b) * i / 12, r))
  return { code: b.code, tier: b.tier, line: [...arc(start[b.tier]), ...arc(end[b.tier]).reverse()], middle: flat(b.from + wide(b) / 2, (start[b.tier] + end[b.tier]) / 2) }
})
function at([px, py], loose) {
  const x = -px, y = -py, out = offsetOf(model, x, y), tier = out > inner + gap / 2 ? 2 : 1, angle = turn(Math.atan2(y, x) * 180 / Math.PI)
  if (!loose && (out < -4 || out > end[2] + 4)) return null
  const b = blocks.find(b => b.tier === tier && turn(angle - b.from) <= wide(b) + 0.1)
  return { block: b.code, row: Math.max(1, Math.min(tiers[tier].rows, Math.floor((out - start[tier]) / tiers[tier].depth) + 1)), t: Math.min(1, turn(angle - b.from) / wide(b)) }
}

const { ends, main, back, halfLength } = model

export default {
  id: 'nissan',
  name: '日産スタジアム（横浜国際総合競技場）',
  tag: '日産スタジアム',
  stands: { main: 'メイン', back: 'バック', north: '北サイド', south: '南サイド' },
  blocks: blocks.map(({ code, stand, tier }) => ({ code, slug: code.toLowerCase(), name: code + 'ブロック', stand, tier })),
  areas: stadium.ticket_areas.items.map(({ name, blocks }) => ({ name, blocks })),
  first: { block: 'W13', row: 16 },
  cover: { block: 'W25', row: 22 },
  kit: { home: 0x1c3f9c, away: 0xa8222a, shirts: 0x1b3a86, socks: 0xa3222c },
  // 通路の手すりや、出入口の壁が、すぐ前に来ない列。
  openRow: block => byCode[block].tier === 2 || ['N16', 'S11'].includes(block) ? 22 : 16,
  rows(block, t) {
    const b = byCode[block], list = []
    for (let row = firstRow(model, b, t); row <= rowsIn(model, b, t); row++) if (hasRow(model, b, row, t)) list.push(row)
    return list
  },
  eye: seat => seatEye(model, nearestSeat(model, addressOf(seat))),
  width: (block, row) => distance(...[0, 1].map(t => seatEye(model, addressOf({ block, row, t })))),
  beside(block, way) { const ring = rings[byCode[block].tier]; return ring[(ring.indexOf(block) + way + ring.length) % ring.length] },
  map: {
    size: [Math.max(ends.north.a, ends.south.a) + end[2] + 3, Math.max(main, back) + end[2] + 3],
    shapes, place, at,
    labels: [{ text: 'メイン', at: [0, main * 0.8] }, { text: 'バック', at: [0, -back * 0.8] }, { text: '北', at: [-(halfLength + model.a) / 2, 0] }, { text: '南', at: [(halfLength + model.a) / 2, 0] }]
  },
  far: (model.a + tiers[2].setback + outer) * 4,
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
