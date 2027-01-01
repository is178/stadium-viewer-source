import { stadium, blocks, blockOf, across, eyeHeight, nearestChair, placeOf, toDeck, toPitch, widthOf, UNIVERSAL, WHEEL } from './geometry.js'
import { kit } from './support.js'

const scale = { 1: 1, 2: 1.08, 3: 1.2 }
function draw(b, u, s) {
  const p = toPitch(b.deck, u, s), k = -scale[b.tier]
  return [p.x * k, p.y * k]
}

function shape(b) {
  const rows = b.rows.map(row => b.lines.get(row))
  const edge = side => rows.flatMap(({ front, back, runs }, i) => {
    const u = side === 1 ? Math.max(...runs.map(r => r.left + r.pitch / 2)) : Math.min(...runs.map(r => r.right - r.pitch / 2))
    const before = rows[i - 1], after = rows[i + 1]
    const from = before && front - before.back > 1 ? (before.back + front) / 2 + 0.18 : front
    const to = after && after.front - back > 1 ? (back + after.front) / 2 - 0.18 : back
    return [draw(b, u, from), draw(b, u, to)]
  })
  const line = [...edge(1), ...edge(-1).reverse()].filter((p, i, a) => {
    const prev = a.at(i - 1), next = a[(i + 1) % a.length]
    return Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 0.001 && Math.hypot(p[0] - next[0], p[1] - next[1]) > 0.001
  })
  const { at, runs } = rows[Math.floor(rows.length / 2)], middle = draw(b, (runs[0].left + runs.at(-1).right) / 2, at)
  return { code: b.code, tier: b.tier, line, middle }
}
const shapes = blocks.map(shape)
const size = [0, 1].map(i => Math.ceil(Math.max(...shapes.flatMap(s => s.line.map(p => Math.abs(p[i]))))) + 2)

function lineOf({ block, row, t }) {
  const b = blockOf(block)
  const r = b.lines.has(row) ? row : b.rows.reduce((a, z) => Math.abs(a - row) < Math.abs(z - row) ? a : z)
  return { b, line: b.lines.get(r), chair: nearestChair(b, r, across(b, t)) }
}
function place(seat) {
  const { b, line, chair } = lineOf(seat)
  return draw(b, chair.u, line.at)
}
function at([px, py], loose) {
  let best, least = loose ? Infinity : 2
  for (const b of blocks) {
    const k = scale[b.tier], { u, s } = toDeck(b.deck, { x: -px / k, y: -py / k })
    if (Math.max(b.right - u, u - b.left, b.lines.get(b.rows[0]).at - s, s - b.lines.get(b.rows.at(-1)).at) * k > least) continue
    for (const row of b.rows) {
      const depth = Math.abs(b.lines.get(row).at - s)
      if (depth * k > least) continue
      const chair = nearestChair(b, row, u), off = Math.hypot(chair.off, depth) * k
      if (off < least) { least = off; best = { block: b.code, row, t: placeOf(b, chair.u) } }
    }
  }
  return best ?? null
}

function rows(code, t) {
  const b = blockOf(code), u = across(b, t)
  const near = b.rows.filter(row => nearestChair(b, row, u).off <= 1.6)
  return near.length ? near : b.rows
}
const instead = Object.fromEntries([[18, 'A1 A19 C1 C19'], [3, 'VB1 VB2 VB3 VB4 VB5 VB6 VB7 VB8 VB9 VB10'], [28, 'D1-4F D11-4F'], [9, 'D24 D25 D26 D27 D28']].flatMap(([row, codes]) => codes.split(' ').map(code => [code, row])))
function openRow(code) {
  const b = blockOf(code), want = instead[code] ?? (b.tier === 2 ? (b.stand === 'north' ? 29 : 2) : b.tier === 3 ? 11 : 15)
  return rows(code, 0.5).reduce((a, z) => Math.abs(a - want) < Math.abs(z - want) ? a : z)
}
const rings = [1, 2, 3].map(tier => blocks.filter(b => b.tier === tier).map(b => b.code))
function beside(code, way) {
  const ring = rings[blockOf(code).tier - 1]
  return ring.at((ring.indexOf(code) - way) % ring.length)
}
function seatNumber(seat) {
  const { chair } = lineOf(seat)
  return seat.row === WHEEL ? 'ABCDEFGH'[chair.number - 1] : chair.number
}

export default {
  id: 'suita',
  name: stadium.names.shown,
  tag: 'パナソニックスタジアム吹田',
  stands: { main: 'メイン', back: 'バック', north: '北サイド', south: '南サイド' },
  tiers: { 1: '下層', 2: '中層', 3: '上層' },
  blocks: blocks.map(({ code, name = `${code}ブロック`, label, stand, tier }) => ({ code, name, slug: code.toLowerCase(), label, stand, tier, restarts: true })),
  areas: stadium.ticket_areas.items,
  first: { block: 'A10', row: 16 },
  cover: { block: 'C32', row: 9 },
  rows, openRow, beside, seatNumber,
  rowName: row => ({ [WHEEL]: '車いす', [UNIVERSAL]: 'ユニバーサル' })[row] ?? String(row),
  eye(seat) {
    const { b, line, chair } = lineOf(seat)
    return { ...toPitch(b.deck, chair.u, line.at), z: line.floor + eyeHeight(b.code, seat.row) }
  },
  width: code => widthOf(blockOf(code)),
  map: {
    size, shapes, text: 0, at, place,
    labels: [{ text: 'メイン', at: [0, 27] }, { text: 'バック', at: [0, -27] }, { text: '北', at: [-44, 0] }, { text: '南', at: [44, 0] }]
  },
  kit,
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
