import { stadium, across, blocks, blockOf, eyeHeight, nearestChair, placeOf, toPitch, widthOf } from './geometry.js'

const half = 0.4
const mapPoint = (deck, u, s) => { const p = toPitch(deck, u, s); return [-p.x, -p.y] }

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

const lineOf = ({ block, row, t }) => { const b = blockOf(block), kept = b.lines.has(row) ? row : b.rows.reduce((best, r) => Math.abs(r - row) < Math.abs(best - row) ? r : best); return { b, line: b.lines.get(kept), chair: nearestChair(b, kept, across(b, t)) } }
function place(seat) { const { b, line, chair } = lineOf(seat); return mapPoint(b.deck, chair.u, line.at) }

const cell = 2, grid = new Map()
for (const b of blocks) for (const row of b.rows) {
  const { at } = b.lines.get(row)
  for (const run of b.lines.get(row).runs) for (let i = 0; i < run.count; i++) {
    const u = run.left - i * run.pitch, [x, y] = mapPoint(b.deck, u, at), key = `${Math.floor(x / cell)},${Math.floor(y / cell)}`
    grid.has(key) ? grid.get(key).push({ x, y, b, row, u }) : grid.set(key, [{ x, y, b, row, u }])
  }
}
const tapSlack = 2
function at([px, py], loose) {
  const cx = Math.floor(px / cell), cy = Math.floor(py / cell)
  let best
  for (let reach = 1; reach < 60 && !(best && best.off <= (reach - 1) * cell); reach++) {
    for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== reach && reach > 1) continue
      for (const c of grid.get(`${cx + i},${cy + j}`) ?? []) { const off = Math.hypot(c.x - px, c.y - py); if (!best || off < best.off) best = { off, c } }
    }
    if (!loose && reach * cell > tapSlack + cell) break
  }
  if (!best || best.off > tapSlack && !loose) return null
  const { b, row, u } = best.c
  return { block: b.code, row, t: placeOf(b, u) }
}

const hair = 1e-3, reach = 1.6
function rows(code, t) {
  const b = blockOf(code), u = across(b, t), near = b.rows.map(row => [row, nearestChair(b, row, u).off]), found = near.filter(([, off]) => off <= reach)
  if (found.length) return found.map(([row]) => row)
  const least = Math.min(...near.map(([, off]) => off))
  return near.filter(([, off]) => off < least + 0.1).map(([row]) => row)
}
const clear = { 1: 8, 2: 16 }
const openRow = code => { const want = clear[blockOf(code).tier]; return rows(code, 0.5).reduce((best, row) => Math.abs(row - want) < Math.abs(best - want) ? row : best) }

function beside(code, way) {
  const b = blockOf(code), list = blocks.filter(o => o.stand === b.stand && o.tier === b.tier).sort((p, q) => p.right - q.right)
  return list[list.indexOf(b) + way]?.code ?? null
}

const seatNumber = seat => lineOf(seat).chair.number
const size = ['0', '1'].map(k => Math.ceil(Math.max(...shapes.flatMap(s => s.line.map(p => Math.abs(p[k]))))) + 2)

export default {
  id: 'fukuari',
  name: stadium.names.shown,
  tag: 'フクダ電子アリーナ',
  also: stadium.names.also,
  stands: { main: 'メイン', back: 'バック', north: '北サイド', south: '南サイド' },
  blocks: blocks.map(({ code, name, label, stand, tier, restarts }) => ({ code, slug: code.toLowerCase(), name, label, stand, tier, restarts })),
  areas: stadium.ticket_areas.items.map(({ name, blocks }) => ({ name, blocks })),
  first: { block: 'ML49-104', row: 8 },
  openRow, rows, beside, seatNumber,
  eye: seat => { const { b, line, chair } = lineOf(seat); return { ...toPitch(b.deck, chair.u + (seat.t - 0.5) * hair, line.at), z: line.floor + eyeHeight() } },
  width: code => widthOf(blockOf(code)),
  map: {
    size, shapes, place, at,
    text: 0,
    labels: [{ text: 'メイン', at: [0, 27] }, { text: 'バック', at: [0, -27] }, { text: '北', at: [-44, 0] }, { text: '南', at: [44, 0] }]
  },
  kit: { home: 0xf5d312, away: 0xe9e9e6, shorts: 0x0f6b3b, socks: 0xf5d312 },
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
