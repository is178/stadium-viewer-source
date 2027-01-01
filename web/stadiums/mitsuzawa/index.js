import { beside, blocks, d, data, eye, faceOf, front, half, letter, locate, pitchOf, place, rowS, rows, seatAt, slots, tierOf, tOf, width } from './geometry.js'

// 席は、外とは { block: 番号の文字列, row, t } で受け渡し、中では block にブロックの物そのものを使う。
const byCode = Object.fromEntries(blocks.map(b => [b.code, b])), own = seat => ({ ...seat, block: byCode[seat.block] })

// 座席図の点。真上から見て、メインスタンドを下に置く。
const flat = ({ x, y }) => [-x, -y]
const treads = (block, row) => { const s = rowS(tierOf(block), row) - d.tread_front; return [s, s + d.row_depth] }

// 1つの列の、席のある範囲の左の端と右の端。席が1つも無い列は null。
function extent(block, row) {
  const list = slots(block, row).filter(s => !s.cut), w = pitchOf(block, row) / 2
  return list.length ? [list[0].u + w, list.at(-1).u - w] : null
}

// ブロックの形。端がほぼまっすぐ続く列をひとまとまりにする。出入口で席が欠ける所は、形も欠ける。
function outline(block) {
  const parts = []
  for (let row = block.rows[0]; row <= block.rows[1]; row++) {
    const ends = extent(block, row), [s0, s1] = treads(block, row), last = parts.at(-1)
    if (!ends) continue
    if (last && ends.every((u, i) => Math.abs(u - last.to[i]) < 0.9)) Object.assign(last, { to: ends, s1 }); else parts.push({ from: ends, to: ends, s0, s1 })
  }
  const f = faceOf(block), edge = i => parts.flatMap(p => [[p.from[i], p.s0], [p.to[i], p.s1]]).map(([u, s]) => flat(place(f, u, s)))
  const { from, to, s0, s1 } = parts.reduce((a, b) => b.s1 - b.s0 > a.s1 - a.s0 ? b : a)
  return { code: block.code, tier: block.tier, line: [...edge(0), ...edge(1).reverse()], middle: flat(place(f, (from[0] + from[1] + to[0] + to[1]) / 4, (s0 + s1) / 2)) }
}

// 図の点を席に直す。席が無い所は null。loose なら、いちばん近い席。
function at([x, y], loose = false) {
  let best = null
  for (const block of blocks) {
    const { u, s } = locate(faceOf(block), { x: -x, y: -y }), t = tierOf(block), exact = Math.floor((s - t.setback + d.tread_front) / d.row_depth) + t.first
    for (let row = block.rows[0]; row <= block.rows[1]; row++) {
      if (!loose && row !== exact) continue
      const ends = extent(block, row)
      if (!ends) continue
      const [s0, s1] = treads(block, row), far = Math.hypot(Math.max(0, u - ends[0], ends[1] - u), Math.max(0, s0 - s, s - s1))
      if (far < (best?.far ?? (loose ? Infinity : 0.01))) best = { far, block, row, u }
    }
  }
  if (!best) return null
  const { block, row, u } = best, t = Math.min(1, Math.max(0, tOf(block, row, u)))
  return loose || Math.abs(seatAt({ block, row, t }).u - u) <= pitchOf(block, row) * 0.51 ? { block: block.code, row, t } : null
}

const w = d.pitch_width / 2, [side, back, main] = [d.bowl_rear_setback, front.back + d.bowl_rear_setback, -front.main + d.main_rear_setback]

export default {
  id: 'mitsuzawa',
  name: data.name.value,
  tag: 'ニッパツ三ツ沢球技場',
  stands: { main: 'メイン', back: 'バック', east: '東サイド', west: '西サイド' },
  tiers: { 1: '前段', 2: '後段' },
  blocks: blocks.map(({ code, slug, name, stand, tier, from, to }) => ({ code, slug, name, stand, tier, label: `${from}〜${to}番` })),
  areas: data.ticket_areas.items,
  first: { block: 'メイン前102-122', row: 9 },
  kit: { home: 0x3f9fd8, away: 0xa8222a },
  openRow: code => { const list = rows(byCode[code]); return list[Math.round((list.length - 1) * 0.55)] },
  rows: (code, t) => rows(byCode[code], t),
  // 列は、チケットでは A からの文字（I と O は無い）。バックと両サイドの後段は、前段の続きで G 列から始まる。
  rowName: letter,
  // 全部の席に番号がある。
  seatNumber: seat => seatAt(own(seat)).n,
  eye: seat => eye(own(seat)),
  width: (code, row) => width(byCode[code], row),
  beside: (code, way) => beside(byCode[code], way)?.code ?? null,
  map: {
    size: [front.east + side + 2, main + 9],
    shapes: blocks.map(outline),
    labels: [{ text: 'メイン', at: [0, main + 4.5] }, { text: 'バック', at: [0, -back - 4] }, { text: '東', at: [-(half.x + front.east) / 2, 0] }, { text: '西', at: [(half.x - front.west) / 2, 0] }],
    text: 0,   // ブロックが細かいので、座席図に番号を書かない
    place: seat => flat(eye(own(seat))),
    at,
  },
  // メインの席から、2.9 km 先の横浜ランドマークタワーが、バックスタンドの後ろに見える。
  far: 3500,
  light: () => import('./light.js'),
  detail: () => import('./detail.js'),
}
