import { stadium, across, blocks, blockOf, eyeHeight, nearestChair, placeOf, toDeck, toPitch, widthOf } from './geometry.js'
import { kit } from './support.js'

const half = 0.37
const mapPoint = (deck, u, s) => { const p = toPitch(deck, u, s); return [-p.x, -p.y] }

function outline(b) {
  const list = b.rows.map(row => { const { at, runs } = b.lines.get(row); return { front: at - half, back: at + half, right: Math.min(...runs.map(r => r.right - r.pitch / 2)), left: Math.max(...runs.map(r => r.left + r.pitch / 2)) } })
  const filled = (key, wide, narrow) => list.map((line, i) => wide(line[key], narrow(wide(...list.slice(0, i + 1).map(l => l[key])), wide(...list.slice(i).map(l => l[key])))))
  const right = filled('right', Math.min, Math.max), left = filled('left', Math.max, Math.min)
  const edge = ends => list.flatMap(({ front, back }, i) => [mapPoint(b.deck, ends[i], front), mapPoint(b.deck, ends[i], back)])
  return [...edge(left), ...edge(right).reverse()]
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
const clear = { ss: [10], mr: [10, 20], visitor: [10], back: [5, 16], sunrise: [0, 6], terrace: [6], away: [4, 9], corner: [3] }
const instead = { 'MR41-60': 7, 'V1-20': 12, 'AR12-30': 7 }
const openRow = code => { const { deck, tier } = blockOf(code), want = instead[code] ?? clear[deck.name][tier - 1]; return rows(code, 0.5).reduce((best, row) => Math.abs(row - want) < Math.abs(best - want) ? row : best) }

function beside(code, way) {
  const b = blockOf(code), list = blocks.filter(o => o.stand === b.stand && o.tier === b.tier).sort((p, q) => p.right - q.right)
  return list[list.indexOf(b) + way]?.code ?? null
}

const seatNumber = seat => { const { b, chair } = lineOf(seat); return b.deck.name === 'terrace' ? `右から${chair.number}` : chair.number }
const nameOf = { SS: 'SS指定席', MR: 'MRホーム指定席', V: 'ビジター指定席', CO: 'コーナーシート', AR: 'ARホーム指定席', SD: 'SDホーム指定席', SF: 'SFホーム指定席', AL: 'ALホーム指定席', KN: '柏熱地帯', SR: 'サンライズシート', VG: 'ビジターゴール裏' }

export default {
  id: 'kashiwa',
  name: stadium.names.shown,
  tag: '三協フロンテア柏スタジアム',
  also: stadium.names.also,
  stands: { main: 'メインSS', mr: 'メインMR', visitor: 'ビジター指定席', back: 'バック', home: 'ホーム側', corner: 'コーナーシート', away: 'ビジターゴール裏' },
  tiers: { 1: '前段', 2: '後段', main: { 1: '' }, visitor: { 1: '' }, corner: { 1: '' }, home: { 1: '柏熱地帯', 2: 'サンライズ' } },
  blocks: blocks.map(({ code, letter, label, numbers, stand, tier }) => ({ code, slug: code.toLowerCase(), name: `${nameOf[letter]} ${letter === 'KN' ? '右から' : ''}${numbers.join('〜')}番`, label, stand, tier })),
  areas: stadium.ticket_areas.items.map(({ name, blocks }) => ({ name, blocks })),
  first: { block: 'SF89-114', row: 16 },
  openRow, rows, beside, seatNumber,
  eye: seat => { const { b, line, chair } = lineOf(seat); return { ...toPitch(b.deck, chair.u + (seat.t - 0.5) * hair, line.at), z: line.floor + eyeHeight(b) } },
  width: code => widthOf(blockOf(code)),
  map: {
    size: [88, 74], shapes, place, at,
    text: 0,
    labels: [{ text: 'メイン', at: [0, 27] }, { text: 'バック', at: [0, -27] }, { text: 'ホーム', at: [38, 0] }, { text: 'ビジター', at: [-36, 0] }]
  },
  kit,
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
