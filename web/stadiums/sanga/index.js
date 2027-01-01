import { stadium, d, across, blocks, blockOf, nearestChair, placeOf, toDeck, toPitch, widthOf } from './geometry.js'

const half = 0.42, upperOut = { side: 6, corner: 8.5 }
const outOnMap = deck => !deck.name.endsWith('_upper') ? 0 : /^[ns][ew]_/.test(deck.name) ? upperOut.corner : upperOut.side
const mapPoint = (deck, u, s) => { const p = toPitch(deck, u, s + outOnMap(deck)); return [-p.x, -p.y] }

function outline(b) {
  const list = b.rows.map(row => { const { at, runs } = b.lines.get(row); return { front: at - half, back: at + half, right: Math.min(...runs.map(r => r.right - r.pitch / 2)), left: Math.max(...runs.map(r => r.left + r.pitch / 2)) } })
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
const shapes = blocks.map(b => { const line = outline(b); return { code: b.code, tier: b.tier, middle: centre(line), line } })

const tapSlack = 2, lineOf = ({ block, row, t }) => { const b = blockOf(block), kept = b.lines.has(row) ? row : b.rows.reduce((best, r) => Math.abs(r - row) < Math.abs(best - row) ? r : best); return { b, line: b.lines.get(kept), chair: nearestChair(b, kept, across(b, t)) } }
function place(seat) { const { b, line, chair } = lineOf(seat); return mapPoint(b.deck, chair.u, line.at) }
function at([px, py], loose) {
  let best
  for (const b of blocks) {
    const { u, s } = toDeck(b.deck, { x: -px, y: -py }), aside = Math.max(0, b.right - u, u - b.left)
    if (best && aside > best.off) continue
    for (const row of b.rows) {
      const deep = Math.abs(b.lines.get(row).at + outOnMap(b.deck) - s); if (best && deep > best.off) continue
      const chair = nearestChair(b, row, u), off = Math.hypot(chair.off, deep)
      if (!best || off < best.off) best = { off, seat: { block: b.code, row, t: placeOf(b, chair.u) } }
    }
  }
  return best.off > tapSlack && !loose ? null : best.seat
}

const reach = 1.6
function rows(code, t) {
  const b = blockOf(code), u = across(b, t), near = b.rows.map(row => [row, nearestChair(b, row, u).off]), least = Math.min(...near.map(([, off]) => off))
  return near.filter(([, off]) => off <= Math.max(reach, least + 0.1)).map(([row]) => row)
}
const clear = { 1: 12, 2: 8 }, instead = { S21: 4, N34: 4, E23: 11, E37: 11 }
const openRow = code => { const want = instead[code] ?? clear[blockOf(code).tier]; return rows(code, 0.5).reduce((best, row) => Math.abs(row - want) < Math.abs(best - want) ? row : best) }

const codes = (head, a, z) => Array.from({ length: z - a + 1 }, (_, i) => `${head}${a + i}`)
const chains = [
  ...['W', 'E'].map(head => codes(head, 3, 15)), ...['S', 'N'].map(head => codes(head, 3, 11)),
  ['N12', 'N13', 'W1', 'W2'], ['W16', 'W17', 'S1', 'S2'], ['S12', 'S13', 'E1', 'E2'], ['E16', 'E17', 'N1', 'N2'],
  [...codes('S', 21, 34), ...codes('E', 21, 39), ...codes('N', 21, 34)]
]
function beside(code, way) {
  const chain = chains.find(list => list.includes(code))
  return chain[chain.indexOf(code) - way] ?? null
}

const hair = 1e-3

export default {
  id: 'sanga',
  name: stadium.names.shown,
  tag: 'サンガスタジアム',
  stands: { main: 'メイン', back: 'バック', north: '北サイド', south: '南サイド', balcony: 'バルコニー', corner: 'コーナー' },
  tiers: { 1: '下層', 2: '上層' },
  blocks: blocks.map(({ code, stand, tier }) => ({ code, slug: code.toLowerCase(), name: `${code}ブロック`, stand, tier, restarts: true })),
  areas: stadium.ticket_areas.items.map(({ name, blocks }) => ({ name, blocks })),
  first: { block: 'W9', row: 10 },
  cover: { block: 'E30', row: 8 },
  openRow, rows, beside,
  seatNumber: seat => lineOf(seat).chair.number,
  eye: seat => { const { b, line, chair } = lineOf(seat); return { ...toPitch(b.deck, chair.u + (seat.t - 0.5) * hair, line.at), z: line.floor + d.eye_height_seated } },
  width: code => widthOf(blockOf(code)),
  map: {
    size: [98, 74], shapes, place, at,
    labels: [{ text: 'メイン', at: [0, 27] }, { text: 'バック', at: [0, -27] }, { text: '北', at: [-44, 0] }, { text: '南', at: [44, 0] }]
  },
  kit: { home: 0x5a2482, away: 0x23418f },
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
