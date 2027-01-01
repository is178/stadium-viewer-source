import { stadium, d, alongRing, bearingAt, bearingOf, blocks, blockOf, nearestChair, placeOf, ring, rowDistance, rowFloor, unring, widthOf } from './geometry.js'

// 座席図。上の段は、下の段の後ろの列の真上にかぶさっているので、図では外へずらして並べる。34列から後ろ（階 2）は、番号の字が入るように、奥行きだけ広げて描く。
const gap = 3, halfRow = d.row_depth / 2, stretch = 1.4, lines = tier => blocks.filter(b => b.tier === tier).flatMap(b => b.rows.map(row => rowDistance(b.deck, row))), first = { 2: Math.min(...lines(2)), 3: Math.min(...lines(3)) }
const startOf2 = Math.max(...blocks.filter(b => b.tier === 1 && b.rows.at(-1) === 32).map(b => rowDistance(b.deck, 32))) + halfRow + gap, startOf3 = startOf2 + (Math.max(...lines(2)) - first[2] + 2 * halfRow) * stretch + gap
const depthOnMap = (tier, s) => tier === 1 ? s : tier === 2 ? startOf2 + (s - first[2] + halfRow) * stretch : startOf3 + s - first[3] + halfRow
const mapPoint = (bearing, s) => { const p = ring(bearing, s); return [-p.x, -p.y] }
const seatPoint = (b, row, bearing) => mapPoint(bearing, depthOnMap(b.tier, rowDistance(b.deck, row)))
const along = (from, to, s) => { const [a, z] = [alongRing(from, s), alongRing(to, s)], n = Math.max(1, Math.ceil(Math.abs(z - a) / 4)); return Array.from({ length: n + 1 }, (_, i) => mapPoint(bearingOf(a + (z - a) * i / n, s), s)) }

function outline(b) {
  const list = b.rows.map(row => { const runs = b.lines.get(row), s = rowDistance(b.deck, row); return { front: depthOnMap(b.tier, s - halfRow), back: depthOnMap(b.tier, s + halfRow), right: runs[0].right, left: runs.at(-1).left } })
  // 通路の列だけ短い所は、前後の列に合わせて埋める。
  const filled = (key, wider, narrower) => list.map((line, i) => wider(line[key], narrower(wider(...list.slice(0, i + 1).map(l => l[key])), wider(...list.slice(i).map(l => l[key])))))
  // 列ごとの端をつなぐ。端が大きくずれる所は、列に沿って曲がる。
  const edge = ends => list.flatMap(({ front, back }, i) => [...i ? along(ends[i - 1], ends[i], front) : [mapPoint(ends[i], front)], mapPoint(ends[i], back)])
  const right = filled('right', Math.min, Math.max), left = filled('left', Math.max, Math.min)
  return [...along(right[0], left[0], list[0].front), ...edge(left), ...along(left.at(-1), right.at(-1), list.at(-1).back), ...edge(right).reverse()]
}
// 形の、面積の真ん中。
function centre(line) {
  let area = 0, x = 0, y = 0
  line.forEach(([bx, by], i) => { const [ax, ay] = line.at(i - 1), k = ax * by - bx * ay; area += k; x += (ax + bx) * k; y += (ay + by) * k })
  return [x / area / 3, y / area / 3]
}
const shapes = blocks.map(b => { const line = outline(b); return { code: b.code, tier: b.tier, middle: centre(line), line } })

const tapSlack = 2, nearest = (list, far) => list.reduce((best, one) => far(one) < far(best) ? one : best)
function at([px, py], loose) {
  const { bearing, s } = unring({ x: -px, y: -py })
  let best
  for (const b of blocks) {
    const middle = (b.span[0] + b.span[1]) / 2, wanted = middle + ((bearing - middle + 540) % 360 + 360) % 360 - 180, row = nearest(b.rows, row => Math.abs(depthOnMap(b.tier, rowDistance(b.deck, row)) - s))
    for (const near of b.rows.filter(r => Math.abs(r - row) <= 6)) {
      const chair = nearestChair(b, near, wanted), [x, y] = seatPoint(b, near, chair.bearing), off = Math.hypot(x - px, y - py)
      if (!best || off < best.off) best = { off, seat: { block: b.code, row: near, t: placeOf(b, chair.bearing) } }
    }
  }
  return best.off > tapSlack && !loose ? null : best.seat
}

// 選べるのは、その位置から横へ reach（m）までに席がある列。
const reach = 6, rows = (code, t) => { const b = blockOf(code), bearing = bearingAt(b, t); return b.rows.filter(row => nearestChair(b, row, bearing).off <= reach) }
// 前がひらけていて、壁や手すりがすぐ前に来ない列。真ん中が入口の口にかかる列は避ける。
const clearRow = { 1: 12, 2: 37, 3: 20 }, besideMouth = 1.2
function openRow(code) {
  const b = blockOf(code), middle = bearingAt(b, 0.5), off = row => nearestChair(b, row, middle).off
  return nearest(rows(code, 0.5), row => Math.abs(row - clearRow[b.tier]) + 20 * Math.max(0, off(row) - besideMouth))
}

const chain = [[1, ...stadium.blocks.items.filter(b => b.tier === 1).map(b => b.code)], ['301', '302', '303', '304', '305', '306'], ['307', '308', '309', '310', '311', '312', '313', '314'], ['501', '502', '601', '602', '503', '504'], ['505', '603', '604', '506']]
function beside(code, way) {
  const list = chain.find(l => l.includes(code)), closed = list[0] === 1, line = closed ? list.slice(1) : list, i = line.indexOf(code) + way
  return (closed ? line.at(i % line.length) : line[i]) ?? null
}

export default {
  id: 'saitama',
  name: stadium.names.shown,
  stands: { main: 'メイン', back: 'バック', north: '北サイド', south: '南サイド' },
  tiers: { 1: 'ロアー', 2: 'ロアー後方', 3: 'アッパー' },
  blocks: blocks.map(({ code, stand, tier }) => ({ code, slug: code, name: code + '入口', stand, tier })),
  areas: stadium.ticket_areas.items.map(({ name, blocks }) => ({ name, blocks })),
  first: { block: '204', row: 12 },
  kit: { home: 0xc8182b, shirts: 0xa41220, away: 0x2450a0, socks: 0x17181b },
  openRow,
  rows,
  eye({ block, row, t }) {
    const b = blockOf(block)
    return { ...ring(nearestChair(b, row, bearingAt(b, t)).bearing, rowDistance(b.deck, row)), z: rowFloor(b.deck, row) + d.eye_height_seated }
  },
  width: (code, row) => widthOf(blockOf(code), row),
  seatNumber({ block, row, t }) { const b = blockOf(block), { number } = nearestChair(b, row, bearingAt(b, t)); return number > 1000 ? 'S' + (number - 1000) : number },
  beside,
  map: {
    size: [0, 1].map(k => Math.max(...shapes.flatMap(s => s.line.map(p => Math.abs(p[k])))) + 2),
    text: 7,
    shapes,
    labels: [['メイン', 270, -7.3], ['バック', 90, -7.3], ['北', 0, -9.7], ['南', 180, -9.7]].map(([text, bearing, s]) => ({ text, at: mapPoint(bearing, s) })),
    place({ block, row, t }) { const b = blockOf(block); return seatPoint(b, row, nearestChair(b, row, bearingAt(b, t)).bearing) },
    at
  },
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
