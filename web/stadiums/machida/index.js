import { stadium, blocks, blockOf, d, point, across, bands, band, chairAt, isEnd, nearest } from './geometry.js'

const tiers = {}
for (const b of blocks) (tiers[b.stand + b.tier] ??= []).push(b)
for (const ring of Object.values(tiers)) ring.sort((a, b) => a.span[0] - b.span[0])
const beside = (code, way) => {
  const b = blockOf(code), ring = tiers[b.stand + b.tier]
  return ring[ring.indexOf(b) + way]?.code ?? null
}

function rows(code, t) {
  const list = bands(blockOf(code))
  const available = list.filter(({ seats, width }) => Math.abs(nearest(seats, t).t - t) * width <= 1.65)
  return (available.length ? available : list).map(o => o.row)
}
function openRow(code) {
  const rs = rows(code, .5)
  return rs[Math.floor(rs.length / 2)]
}
const mapLevel = b => isEnd(b) ? 0 : b.stand === 'main' ? b.tier === 2 ? 65 : 76 : [0, 56, 70, 79][b.tier]
function mapPoint(b, t, row) {
  const [x, y] = point(b.stand, across(b, t), mapLevel(b) + row - bands(b)[0].row, 0)
  return [-x, -y]
}
const shapes = blocks.map(b => {
  const samples = Array.from({ length: 9 }, (_, i) => i / 8)
  const front = bands(b)[0].row - .5, rear = bands(b).at(-1).row + .5
  return { code: b.code, tier: b.tier, middle: mapPoint(b, .5, (front + rear) / 2),
    line: [...samples.map(t => mapPoint(b, t, front)), ...samples.reverse().map(t => mapPoint(b, t, rear))] }
})
const strips = blocks.flatMap(b => bands(b).map(({ row, seats }) => {
  const points = seats.map(({ t }) => mapPoint(b, t, row))
  const xs = points.map(p => p[0]), ys = points.map(p => p[1])
  return { block: b.code, row, seats, points, minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) }
}))
function at([x, y], loose) {
  // 通路や欠番では、隣のブロックの椅子のほうが近いことがある。
  const hit = shapes.find(({ line }) => {
    let inside = false
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const [a, b] = line[i], [c, d] = line[j]
      if ((b > y) !== (d > y) && x < a + (y - b) * (c - a) / (d - b)) inside = !inside
    }
    return inside
  })
  let limit = hit || loose ? Infinity : 2.5, answer = null
  for (const s of strips) {
    if (hit && s.block !== hit.code) continue
    if (x < s.minX - limit || x > s.maxX + limit || y < s.minY - limit || y > s.maxY + limit) continue
    for (const [i, [px, py]] of s.points.entries()) {
      const dist = Math.hypot(x - px, y - py)
      if (dist < limit) { limit = dist; answer = { block: s.block, row: s.row, t: s.seats[i].t } }
    }
  }
  return answer
}

export default {
  id: 'machida', name: stadium.names.shown, tag: stadium.names.short,
  stands: { main: 'メイン', back: 'バック', south: '東ゴール裏', north: '西ゴール裏' },
  blocks: blocks.map(({ code, label, slug, stand, tier }) => ({ code, slug, stand, tier, name: label ?? code + 'ブロック' })),
  areas: stadium.ticket_areas.items,
  areaWords: { label: '席種' },
  first: { block: 'ZD', row: 9 }, kit: { home: 0x0744a0, away: 0xbb2731, shirts: 0x163ca2 },
  openRow, rows, beside, width: (code, row) => band(blockOf(code), row).width,
  eye(seat) { const { x, y, floor } = chairAt(seat); return { x, y, z: floor + d.eye_height_seated } },
  map: {
    size: [110, 101], text: 5, shapes, at,
    labels: [{ text: 'メイン', at: [0, 49] }, { text: 'バック', at: [0, -45] }, { text: '西', at: [-75, 0] }, { text: '東', at: [75, 0] }],
    place(seat) { return mapPoint(blockOf(seat.block), chairAt(seat).t, seat.row) }
  },
  light: () => import('./light.js'), detail: () => import('./detail.js')
}
