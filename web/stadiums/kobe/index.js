import { stadium, across, blocks, blockOf, eyeHeight, nearestChair, placeOf, toDeck, toPitch, widthOf } from './geometry.js'

const half = 0.39, lift = { 1: 0, 2: 1.5, 3: 3 }, extra = { south: { 1: 0, 2: 1.2, 3: 2.4 }, north: { 1: 0, 2: 1.2 } }
const outward = b => (extra[b.stand] ?? lift)[b.tier]
const mapPoint = (b, u, s) => { const p = toPitch(b.deck, u, s + outward(b)); return [-p.x, -p.y] }

function outline(b) {
  const list = b.rows.map(row => { const { at, runs } = b.lines.get(row); return { front: at - half, back: at + half, right: Math.min(...runs.map(r => r.right - r.pitch / 2)), left: Math.max(...runs.map(r => r.left + r.pitch / 2)) } }).sort((p, q) => p.front - q.front)
  const filled = (key, wide, narrow) => list.map((line, i) => wide(line[key], narrow(wide(...list.slice(0, i + 1).map(l => l[key])), wide(...list.slice(i).map(l => l[key])))))
  const right = filled('right', Math.min, Math.max), left = filled('left', Math.max, Math.min)
  const edge = ends => list.flatMap(({ front, back }, i) => [mapPoint(b, ends[i], front), mapPoint(b, ends[i], back)])
  return [...edge(left), ...edge(right).reverse()].filter((p, i, all) => { const q = all.at(i - 1); return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01 })
}
function centre(line) {
  let area = 0, x = 0, y = 0
  line.forEach(([bx, by], i) => { const [ax, ay] = line.at(i - 1), k = ax * by - bx * ay; area += k; x += (ax + bx) * k; y += (ay + by) * k })
  return [x / area / 3, y / area / 3]
}
const shapes = blocks.map(b => { const line = outline(b); return { code: b.code, tier: b.tier, middle: centre(line), line } })

const tapSlack = 2, lineOf = ({ block, row, t }) => { const b = blockOf(block), kept = b.lines.has(row) ? row : b.rows.reduce((best, r) => Math.abs(r - row) < Math.abs(best - row) ? r : best); return { b, row: kept, line: b.lines.get(kept), chair: nearestChair(b, kept, across(b, t)) } }
function place(seat) { const { b, line, chair } = lineOf(seat); return mapPoint(b, chair.u, line.at) }
function at([px, py], loose) {
  let best
  for (const b of blocks) {
    const spot = toDeck(b.deck, { x: -px, y: -py }), u = spot.u, s = spot.s - outward(b), aside = Math.max(0, b.right - u, u - b.left)
    if (best && aside > best.off) continue
    for (const row of b.rows) {
      const deep = Math.abs(b.lines.get(row).at - s); if (best && deep > best.off) continue
      const chair = nearestChair(b, row, u), off = Math.hypot(chair.off, deep)
      if (!best || off < best.off) best = { off, seat: { block: b.code, row, t: placeOf(b, chair.u) } }
    }
  }
  return best.off > tapSlack && !loose ? null : best.seat
}

const hair = 1e-3, reach = 1.6
function rows(code, t) {
  const b = blockOf(code), u = across(b, t), near = b.rows.map(row => [row, nearestChair(b, row, u).off]), found = near.filter(([, off]) => off <= reach)
  if (found.length) return found.map(([row]) => row)
  const least = Math.min(...near.map(([, off]) => off))
  return near.filter(([, off]) => off < least + 0.1).map(([row]) => row)
}
const instead = { 'W3-64': 53, 'W3-331': 53, 'S1-31': 106, 'S1-171': 106 }
const openRow = code => { const list = rows(code, 0.5); return list.includes(instead[code]) ? instead[code] : list[list.length >> 1] }

const named = (letter, tier) => blocks.filter(b => b.code.startsWith(`${letter}${tier}-`)).map(b => b.code).sort((a, b) => b.split('-')[1] - a.split('-')[1])
const between = (list, before, extra) => { const i = list.indexOf(before); return [...list.slice(0, i), ...extra, ...list.slice(i)] }
const chains = [
  { ring: true, list: [...between(named('W', 1), 'W1-151', ['VD']), ...named('N', 1), ...named('E', 1), ...named('S', 2)] },
  { ring: true, list: [...between(named('W', 2), 'W2-91', ['VE', 'VC', 'VB', 'VA', 'VF']), ...named('N', 2), ...named('E', 2), ...named('S', 3)] },
  { list: named('W', 3) }, { list: named('E', 3) }, { list: named('S', 1) }
]
function beside(code, way) {
  const { ring, list } = chains.find(c => c.list.includes(code)) ?? { list: [code] }, i = list.indexOf(code) + way
  return list[ring ? (i + list.length) % list.length : i] ?? null
}

const rowNames = {
  38: 'プレミアム4', '-6': 'ボックス8の前', '-5': 'ボックス8の後ろ', '-4': 'ボックス4の3', '-3': 'ボックス4の4', '-2': 'ボックス4の5', '-1': 'ボックス4の6', '-7': 'ボックス4の7', 80: 'ボックス4の8', 81: 'ボックス4の9',
  91: '外側の前', 92: '前', 93: '外側の後ろ', 94: '後ろ', ...Object.fromEntries([...'FGHJKLMNO'].map((letter, i) => [101 + i, letter]))
}
const seatNumber = seat => { const { chair } = lineOf(seat), { label } = chair.run; return label ? `${label}-${chair.number}` : chair.number }

export default {
  id: 'kobe',
  name: stadium.names.shown,
  tag: 'ノエビアスタジアム神戸',
  stands: stadium.stands,
  tiers: stadium.tiers,
  blocks: blocks.map(({ code, name, label, stand, tier }) => ({ code, slug: code.toLowerCase(), name, label, stand, tier, restarts: code.startsWith('V') })),
  areas: stadium.ticket_areas.items.map(({ name, blocks }) => ({ name, blocks })),
  first: { block: 'E1-181', row: 11 },
  openRow, rows, beside, seatNumber,
  rowName: row => rowNames[row] ?? String(row),
  rowWord: '段',
  eye: seat => { const { b, row, line, chair } = lineOf(seat); return { ...toPitch(b.deck, chair.u + (seat.t - 0.5) * hair, line.at), z: line.floor + eyeHeight(b.code, row, chair.number) } },
  width: code => widthOf(blockOf(code)),
  map: {
    size: [94, 102], shapes, place, at,
    text: 0,
    labels: [{ text: 'メイン', at: [0, 27] }, { text: 'バック', at: [0, -27] }, { text: '北', at: [-44, 0] }, { text: '南', at: [44, 0] }]
  },
  kit: { home: 0x86142c, away: 0xf1f1ee, shirts: 0x721024 },
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
