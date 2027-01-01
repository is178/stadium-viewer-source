import { stadium, across, blocks, blockOf, eyeHeight, nearestChair, placeOf, toDeck, toPitch, widthOf, BALCONY, COMPANION, CORNER, COUNTER, HIGH, SOFA, TABLE, WHEEL } from './geometry.js'

const half = 0.42, away = { main_terrace: [7, 1.7], back_terrace: [7, 1.7], north_terrace: [6, 1.7], nw_terrace: [8, 1.3], ne_terrace: [8, 1.3], sw_terrace: [5, 1.3], se_terrace: [5, 1.3], main_upper: [16.5, 1], back_upper: [16.5, 1] }
const startOf = Object.fromEntries(Object.keys(stadium.decks).map(name => [name, Math.min(...stadium.decks[name].rows.map(([, at]) => at))]))
const depthOnMap = (deck, s) => { const [out, stretch] = away[deck.name] ?? [0, 1]; return startOf[deck.name] + out + (s - startOf[deck.name]) * stretch }
const mapPoint = (deck, u, depth) => { const p = toPitch(deck, u, depth); return [-p.x, -p.y] }

const waists = ['101', '113', '143', '147', '157']
function outline(b) {
  const list = b.rows.map(row => { const { at, runs } = b.lines.get(row); return { front: depthOnMap(b.deck, at - half), back: depthOnMap(b.deck, at + half), right: Math.min(...runs.map(r => r.right - r.pitch / 2)), left: Math.max(...runs.map(r => r.left + r.pitch / 2)) } }).sort((p, q) => p.front - q.front)
  const filled = (key, wide, narrow) => waists.includes(b.code) ? list.map(line => line[key]) : list.map((line, i) => wide(line[key], narrow(wide(...list.slice(0, i + 1).map(l => l[key])), wide(...list.slice(i).map(l => l[key])))))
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
function place(seat) { const { b, line, chair } = lineOf(seat); return mapPoint(b.deck, chair.u, depthOnMap(b.deck, line.at)) }
function at([px, py], loose) {
  let best
  for (const b of blocks) {
    const { u, s } = toDeck(b.deck, { x: -px, y: -py }), aside = Math.max(0, b.right - u, u - b.left)
    if (best && aside > best.off) continue
    for (const row of b.rows) {
      const deep = Math.abs(depthOnMap(b.deck, b.lines.get(row).at) - s); if (best && deep > best.off) continue
      const chair = nearestChair(b, row, u), off = Math.hypot(chair.off, deep)
      if (!best || off < best.off) best = { off, seat: { block: b.code, row, t: placeOf(b, chair.u) } }
    }
  }
  return best.off > tapSlack && !loose ? null : best.seat
}

const hair = 1e-3

const reach = 1.6, wedges = ['101', '113', '131', '143']
function rows(code, t) {
  const b = blockOf(code), u = across(b, t); if (wedges.includes(code)) return b.rows
  const near = b.rows.map(row => [row, nearestChair(b, row, u).off]), found = near.filter(([, off]) => off <= reach)
  if (found.length) return found.map(([row]) => row)
  const least = Math.min(...near.map(([, off]) => off))
  return near.filter(([, off]) => off < least + 0.1).map(([row]) => row)
}
// 2層の6〜11列は、出入口の手すりがピッチの上を横切る。507 と 509 は、その後ろに列が無いので、前の3列目にする。
const clear = { 1: 12, 2: 2, 3: 12 }, clearWedge = 22, clearOfMouth = { 507: 3, 509: 3 }
const openRow = code => { const want = clearOfMouth[code] ?? (wedges.includes(code) ? clearWedge : clear[blockOf(code).tier]); return rows(code, 0.5).reduce((best, row) => Math.abs(row - want) < Math.abs(best - want) ? row : best) }

const span = (a, z) => Array.from({ length: Math.abs(z - a) + 1 }, (_, i) => String(a + (z < a ? -i : i)))
const ring = [...span(160, 101)], known = new Set(blocks.map(b => b.code))
const chains = [['420', ...span(421, 438), ...span(439, 444), ...span(446, 456), ...span(401, 419)].reverse(), span(516, 501), span(536, 521)].map(list => list.filter(code => known.has(code)))
function beside(code, way) {
  const i = ring.indexOf(code)
  if (i >= 0) { let to = i; do to = (to + way + ring.length) % ring.length; while (!known.has(ring[to])); return ring[to] }
  const list = chains.find(l => l.includes(code)); return list?.[list.indexOf(code) + way] ?? null
}

const depths = ['前', '中', '奥'], named = (rows, name) => Object.fromEntries(rows.map((row, i) => [row, name + depths[i]]))
const rowNames = { ...named(TABLE, 'テーブル'), ...named(SOFA, 'ソファ'), ...named(BALCONY, 'テーブル'), [HIGH]: '3', [COUNTER]: 'カウンター', [CORNER]: 'コーナービュー', [WHEEL]: '車いす', [COMPANION]: '思いやり' }, letters = 'ABCDEFGHIJ'
function seatNumber(seat) {
  const { b, chair } = lineOf(seat), row = seat.row, letter = i => letters[i] ?? ''
  if (row === CORNER || row === COMPANION) return letter(chair.number - 1)
  if (b.sets) return `${b.sets[b.lines.get(row).runs.indexOf(chair.run) >> 1]}-${chair.number}`
  if (!TABLE.includes(row)) return chair.number
  const left = b.lines.get(row).runs, table = left.filter(r => r.first === chair.run.first).indexOf(chair.run)
  return left.filter(r => r.first === chair.run.first).length > 1 ? `${letter(table)}${chair.number}` : chair.number
}

export default {
  id: 'hiroshima',
  name: stadium.names.shown,
  tag: 'エディオンピースウイング広島',
  stands: { main: 'メイン', back: 'バック', north: '北サイド', south: '南サイド', corner: 'コーナー' },
  tiers: { 1: '1層', 2: 'テラス・VIP', 3: '2層' },
  blocks: blocks.map(({ code, name = `${code}ブロック`, label, stand, tier, sets }) => ({ code, slug: code.toLowerCase(), name, label, stand, tier, restarts: !sets })),
  areas: stadium.ticket_areas.items.map(({ name, blocks }) => ({ name, blocks })),
  first: { block: '104', row: 12 },
  cover: { block: '529', row: 9 },
  openRow, rows, beside, seatNumber,
  rowName: row => rowNames[row] ?? String(row),
  eye: seat => { const { b, line, chair } = lineOf(seat); return { ...toPitch(b.deck, chair.u + (seat.t - 0.5) * hair, line.at), z: line.floor + eyeHeight(b.code, seat.row) } },
  width: code => widthOf(blockOf(code)),
  map: {
    size: [102, 108], shapes, place, at,
    text: 0,
    labels: [{ text: 'メイン', at: [0, 27] }, { text: 'バック', at: [0, -27] }, { text: '北', at: [-44, 0] }, { text: '南', at: [44, 0] }]
  },
  kit: { home: 0x5b2f91, away: 0xe9e9e6 },
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
