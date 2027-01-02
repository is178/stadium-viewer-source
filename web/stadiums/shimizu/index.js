import { stadium, across, blocks, blockOf, d, nearestChair, placeOf, toDeck, toPitch, widthOf } from './geometry.js'

const half = 0.37
// 座席図では、1階に重なるサイド2階を外へずらし、両方の席を押せるようにする。
const shift = deck => deck.name.endsWith('2') ? 13 : 0
const mapPoint = (deck, u, s) => { const p = toPitch(deck, u, s + shift(deck)); return [-p.x, -p.y] }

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
      const deep = Math.abs(b.lines.get(row).at + shift(b.deck) - s); if (best && deep > best.off) continue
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
const preferred = { AR: 12, BR: 22, CR: 21, SSS: 12, DR: 12, ER: 22, FR: 12 }
const openRow = code => {
  const b = blockOf(code), want = preferred[code] ?? (b.stand === 'main' ? 8 : b.tier === 2 ? 13 : b.stand === 'east' ? 4 : b.stand === 'west' ? 6 : 15)
  return rows(code, 0.5).reduce((best, r) => Math.abs(r - want) < Math.abs(best - want) ? r : best)
}

function beside(code, way) {
  const b = blockOf(code), list = blocks.filter(o => o.stand === b.stand && o.tier === b.tier).sort((p, q) => p.right - q.right)
  return list[list.indexOf(b) + way]?.code ?? null
}

export const kit = { home: 0xe85c10, shirts: 0xd85707, away: 0x14509e, shorts: 0x172438, socks: 0xe67b18 }

export default {
  id: 'shimizu', far: 5700,
  name: stadium.names.shown,
  tag: 'IAIスタジアム日本平',
  also: stadium.names.also,
  stands: { main: 'メイン', back: 'バック', west: '西サイド', east: '東サイド' },
  tiers: { 1: '1階', 2: '2階', main: { 1: '前段', 2: '後段' }, back: { 1: '' } },
  blocks: blocks.map(({ code, label, name, stand, tier }) => ({ code, slug: code.toLowerCase(), name, label, stand, tier })),
  areas: stadium.ticket_areas.items,
  first: { block: 'AR', row: 12 },
  openRow, rows, beside,
  eye: seat => { const { b, line, chair } = lineOf(seat); return { ...toPitch(b.deck, chair.u + (seat.t - 0.5) * hair, line.at), z: line.floor + d.eye_height_seated } },
  width: code => widthOf(blockOf(code)),
  map: {
    // 横持ちの小さな図でも高さ80pxを確保できるように、上下に余白を取る。
    size: [108, 80], shapes, place, at,
    text: 4.2,
    labels: [{ text: 'メイン', at: [0, 27] }, { text: 'バック', at: [0, -27] }, { text: '西', at: [-60, 0] }, { text: '東', at: [60, 0] }]
  },
  kit,
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
