import { stadium, d, tiers, blocks, blockOf, nearestChair, ring, rounds, rowFloor, rowRadius, rowsOf, seatRuns, steps, unring, widthOf } from './geometry.js'

const mapGapBetweenTiers = 3, mapStart = { 1: tiers[1].r - tiers[1].depth / 2 }
for (const n of [2, 3]) mapStart[n] = mapStart[n - 1] + tiers[n - 1].rows * tiers[n - 1].depth + mapGapBetweenTiers
const mapRadius = (b, row) => mapStart[b.tier] + (row - 0.5) * steps(b).depth
const mapPoint = (bearing, r) => { const p = ring(bearing, r); return [-p.x, -p.y] }
const mapEdge = mapStart[3] + tiers[3].rows * tiers[3].depth + 2

function rowGroups(b) {
  const halfRow = steps(b).depth / 2, toBlockEdge = 2
  return b.rows.map(([first, last]) => {
    const w = widthOf(b, first)
    return { inner: mapRadius(b, first) - halfRow, outer: mapRadius(b, last) + halfRow, sides: seatRuns(b, first).map(({ right, left }) => [right < toBlockEdge ? 0 : right / w, w - left < toBlockEdge ? 1 : left / w]) }
  })
}
const bearingAt = (b, t) => b.span[0] + t * (b.span[1] - b.span[0])
const arc = (b, t0, t1, r) => Array.from({ length: 7 }, (_, i) => mapPoint(bearingAt(b, t0 + (t1 - t0) * i / 6), r))

function outline(b, groups) {
  const right = [], left = [], notch = []
  for (const { inner, outer, sides } of groups) {
    right.push(mapPoint(bearingAt(b, sides[0][0]), inner), mapPoint(bearingAt(b, sides[0][0]), outer)); left.push(mapPoint(bearingAt(b, sides.at(-1)[1]), inner), mapPoint(bearingAt(b, sides.at(-1)[1]), outer))
    if (sides.length > 1 && inner === groups[0].inner) notch.push(...arc(b, sides[0][0], sides[0][1], inner), ...arc(b, sides[0][1], sides[1][0], outer), ...arc(b, sides[1][0], sides[1][1], inner))
  }
  const [first, last] = [groups[0], groups.at(-1)]
  return [...(notch.length ? notch : arc(b, first.sides[0][0], first.sides[0][1], first.inner)), ...left, ...arc(b, last.sides.at(-1)[1], last.sides[0][0], last.outer), ...right.reverse()]
}
// 形の、面積の真ん中。
function centre(line) {
  let area = 0, x = 0, y = 0
  line.forEach(([bx, by], i) => { const [ax, ay] = line.at(i - 1), k = ax * by - bx * ay; area += k; x += (ax + bx) * k; y += (ay + by) * k })
  return [x / area / 3, y / area / 3]
}
const shapes = blocks.map(b => { const line = outline(b, rowGroups(b)); return { code: b.code, tier: b.tier, middle: centre(line), line } })

const tapSlack = 2
function at([px, py], loose) {
  const { bearing, r } = unring({ x: -px, y: -py }), n = r > mapStart[3] - mapGapBetweenTiers / 2 ? 3 : r > mapStart[2] - mapGapBetweenTiers / 2 ? 2 : 1
  const turn = a => ((a % 360) + 360) % 360, b = rounds[n].find(o => turn(bearing - o.span[0]) <= o.span[1] - o.span[0]) ?? rounds[n].at(-1)
  const t = Math.min(1, turn(bearing - b.span[0]) / (b.span[1] - b.span[0])), tapped = Math.floor((r - mapStart[n]) / steps(b).depth) + 1
  const row = nearestTo(tapped, rowsOf(b)), chair = nearestChair(b, row, t)
  if (!loose && (Math.abs(row - tapped) * steps(b).depth > tapSlack || chair.outside > tapSlack)) return null
  return { block: b.code, row, t: chair.t }
}
const nearestTo = (wanted, rows) => rows.reduce((best, o) => Math.abs(o - wanted) < Math.abs(best - wanted) ? o : best)

const rowClearOfRailsAndWalls = { 1: 16, 2: 5, 3: 13 }
function openRow(code) {
  const b = blockOf(code), withMiddleChair = rowsOf(b).filter(row => nearestChair(b, row, 0.5).outside <= 1)
  return nearestTo(rowClearOfRailsAndWalls[b.tier], withMiddleChair)
}

export default {
  id: 'kokuritsu',
  name: stadium.names.shown,
  tag: '国立競技場',
  stands: { main: 'メイン', back: 'バック', north: '北サイド', south: '南サイド' },
  tiers: { 1: '1層', 2: '2層', 3: '3層' },
  blocks: blocks.map(({ code, stand, tier }) => ({ code, slug: code, name: code + 'ブロック', stand, tier })),
  areas: stadium.ticket_areas.items.map(({ name, blocks }) => ({ name, blocks })),
  areaWords: { label: '席の区分' },
  first: { block: '108', row: 16 },
  kit: { home: 0x1b2f7d, away: 0xa8222a, shirts: 0x1f3787 },   // 日本代表の青
  openRow,
  rows: code => rowsOf(blockOf(code)),
  eye({ block, row, t }) {
    const b = blockOf(block)
    return { ...ring(nearestChair(b, row, t).bearing, rowRadius(b, row)), z: rowFloor(b, row) + d.eye_height_seated }
  },
  width: (code, row) => widthOf(blockOf(code), row),
  beside(code, way) { const b = blockOf(code), round = rounds[b.tier]; return round[(round.indexOf(b) + way + round.length) % round.length].code },
  map: {
    size: [mapPoint(180, mapEdge)[0], mapPoint(270, mapEdge)[1]],
    text: 7.5,
    shapes,
    labels: [['メイン', 270], ['バック', 90], ['北', 0], ['南', 180]].map(([text, bearing]) => ({ text, at: mapPoint(bearing, 50) })),
    place({ block, row, t }) { const b = blockOf(block); return mapPoint(nearestChair(b, row, t).bearing, mapRadius(b, row)) },
    at
  },
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
