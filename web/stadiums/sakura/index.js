import { stadium, across, blocks, blockOf, decks, eyeHeight, nearestChair, placeOf, toDeck, toPitch, widthOf } from './geometry.js'
import { kit } from './support.js'

const half = 0.38, shift = { main_club: 1.5, main_upper: 7.5 }
const depthOnMap = (deck, s) => s + (shift[deck.name] ?? 0)
const mapPoint = (deck, u, depth) => { const p = toPitch(deck, u, depth); return [-p.x, -p.y] }

function outline(b) {
  const list = b.rows.map(row => { const { at, runs } = b.lines.get(row); return { front: depthOnMap(b.deck, at - half), back: depthOnMap(b.deck, at + half), right: Math.min(...runs.map(r => r.right - r.pitch / 2)), left: Math.max(...runs.map(r => r.left + r.pitch / 2)) } })
  list.forEach((line, i) => { if (i) line.front = list[i - 1].back })
  const filled = (key, wide, narrow) => list.map((line, i) => wide(line[key], narrow(wide(...list.slice(0, i + 1).map(l => l[key])), wide(...list.slice(i).map(l => l[key])))))
  const right = filled('right', Math.min, Math.max), left = filled('left', Math.max, Math.min)
  const edge = ends => list.flatMap(({ front, back }, i) => [mapPoint(b.deck, ends[i], front), mapPoint(b.deck, ends[i], back)])
  return [...edge(left), ...edge(right).reverse()].filter((p, i, all) => { const q = all.at(i - 1); return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01 })
}
function centre(line) {
  let area = 0, x = 0, y = 0
  line.forEach(([bx, by], i) => { const [ax, ay] = line.at(i - 1), k = ax * by - bx * ay; area += k; x += (ax + bx) * k; y += (ay + by) * k })
  return [x / area / 3, y / area / 3]
}
function nearIn(b, [px, py], most = Infinity) {
  const { u, s } = toDeck(b.deck, { x: -px, y: -py })
  let best
  if (Math.max(b.right - u, u - b.left) > most) return best
  for (const row of b.rows) {
    const deep = Math.abs(depthOnMap(b.deck, b.lines.get(row).at) - s); if (deep > (best?.off ?? most)) continue
    const chair = nearestChair(b, row, u), off = Math.hypot(chair.off, deep)
    if (off < (best?.off ?? most)) best = { off, seat: { block: b.code, row, t: placeOf(b, chair.u) } }
  }
  return best
}
const lineOf = ({ block, row, t }) => { const b = blockOf(block), kept = b.lines.has(row) ? row : b.rows.reduce((best, r) => Math.abs(r - row) < Math.abs(best - row) ? r : best); return { b, line: b.lines.get(kept), chair: nearestChair(b, kept, across(b, t)) } }
function place(seat) { const { b, line, chair } = lineOf(seat); return mapPoint(b.deck, chair.u, depthOnMap(b.deck, line.at)) }
const shapes = blocks.map(b => { const line = outline(b); return { code: b.code, tier: b.tier, middle: place(nearIn(b, centre(line)).seat), line } })

const tapSlack = 2
function at(point, loose) {
  const best = blocks.reduce((best, b) => nearIn(b, point, best?.off) ?? best, undefined)
  return best.off > tapSlack && !loose ? null : best.seat
}

const hair = 1e-3, reach = 1.6
function rows(code, t) {
  const b = blockOf(code), u = across(b, t), near = b.rows.map(row => [row, nearestChair(b, row, u).off]), found = near.filter(([, off]) => off <= reach)
  if (found.length) return found.map(([row]) => row)
  const least = Math.min(...near.map(([, off]) => off))
  return near.filter(([, off]) => off < least + 0.1).map(([row]) => row)
}
const clear = { main: 11, main_club: 1, main_upper: 30, back: 11, back_upper: 30, north: 8, north_upper: 22, south: 10 }
const openRow = code => { const want = clear[blockOf(code).deck.name]; return rows(code, 0.5).reduce((best, row) => Math.abs(row - want) < Math.abs(best - want) ? row : best) }

const aisle = 6, chains = Object.values(decks).map(deck => blocks.filter(b => b.deck === deck).sort((a, b) => a.right - b.right))
function beside(code, way) {
  const b = blockOf(code), list = chains.find(l => l.includes(b)), other = list[list.indexOf(b) + way]
  return other && (way > 0 ? other.right - b.left : b.right - other.left) < aisle ? other.code : null
}

export default {
  id: 'sakura',
  name: stadium.names.shown,
  tag: '長居球技場',
  also: 'ヨドコウ桜スタジアム',
  stands: { main: 'メイン', back: 'バック', north: '北サイド', south: '南サイド' },
  tiers: { 1: '下層', 2: '中層', 3: '上層', back: { 1: '下段', 2: '上段' }, north: { 1: '前段', 2: '後段' }, south: { 1: '' } },
  blocks: blocks.map(({ code, slug, name, label, stand, tier }) => ({ code, slug, name, label, stand, tier })),
  areas: stadium.ticket_areas.items.map(({ name, blocks }) => ({ name, blocks })),
  first: { block: '下層98-109', row: 12 },
  cover: { block: '上層205-221', row: 30 },
  openRow, rows, beside,
  seatNumber: seat => { const { b, chair } = lineOf(seat); return b.letter ? `${b.letter}-${chair.number}` : chair.number },
  eye: seat => { const { b, line, chair } = lineOf(seat); return { ...toPitch(b.deck, chair.u + (seat.t - 0.5) * hair, line.at), z: line.floor + eyeHeight(b.code, seat.row) } },
  width: code => widthOf(blockOf(code)),
  map: {
    size: [96, 81], shapes, place, at,
    text: 0,
    labels: [{ text: 'メイン', at: [0, 27] }, { text: 'バック', at: [0, -27] }, { text: '北', at: [-44, 0] }, { text: '南', at: [44, 0] }]
  },
  kit,
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
