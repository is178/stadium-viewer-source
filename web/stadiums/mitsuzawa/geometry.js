import data from '../../../data/mitsuzawa.json' with { type: 'json' }

export { data }
export const d = Object.fromEntries(Object.entries(data.dims).map(([key, { value }]) => [key, value]))
export const blocks = data.blocks.items
const rad = Math.PI / 180, slice = 22.5 * rad, seatsOf = data.layout.seats

// 客席の面。どれもピッチを向いた平らな面で、横の位置 u（m。座って左が正）と、いちばん前の壁の面からの距離 s（m）で場所を表す。
// (x, y) は面の基準の点、angle はピッチから離れる向き（度）。
// 四隅は、向きを 22.5 度ずつ変えた4つの面が扇形に並ぶ（1〜4 が東、5〜8 が西）。段は、となりの辺の段の続きより corner_out だけ外にあり、lift だけ高い。
export const half = { x: d.pitch_length / 2, y: d.pitch_width / 2 }
export const front = { main: -half.y - d.touchline_to_front_main, back: half.y + d.touchline_to_front_back, east: half.x + d.goal_line_to_front_east, west: -half.x - d.goal_line_to_front_west }
const face = (x, y, angle) => ({ x, y, lift: 0, out: [Math.cos(angle * rad), Math.sin(angle * rad)] })
export const faces = { main: face(0, front.main, -90), back: face(0, front.back, 90), east: face(front.east, 0, 0), west: face(front.west, 0, 180) }
const corner = (key, way) => { const [x, y] = [d[`corner_${key}_x`], d[`corner_${key}_y`]]; return { x: front[key] + way * x, y: front.back + y, base: (x + y) / 2 - d.corner_out, lift: d[`corner_${key}_lift`] } }
export const corners = { east: corner('east', 1), west: corner('west', -1) }
for (let k = 1; k <= 8; k++) { const { x, y, ...own } = corners[k < 5 ? 'east' : 'west']; faces[k] = { ...face(x, y, (k - 0.5) * 22.5), wedge: k, ...own } }

export function place({ x, y, wedge, base, out: [a, b] }, u, s, z = 0) {
  const r = wedge ? (s - base) * Math.cos(slice / 2) : s
  return { x: x + a * r - b * u, y: y + b * r + a * u, z }
}
export function locate({ x, y, wedge, base, out: [a, b] }, p) {
  const r = a * (p.x - x) + b * (p.y - y)
  return { u: a * (p.y - y) - b * (p.x - x), s: wedge ? r / Math.cos(slice / 2) + base : r }
}
// 四隅の面の、横幅の半分。
export const spread = ({ base }, s) => (s - base) * Math.sin(slice / 2)

// 段。first は、いちばん前の列の番号。後段の列の番号は、バックと両サイドでは前段の続き（G 列から）、メインでは A 列に戻る。
const tier = (first, rows, key) => ({ first, last: first + rows - 1, setback: d[key + '_setback'], height: d[key + '_height'], riser: d[key + '_riser'] })
export const tiers = { main1: tier(1, d.main1_rows, 'main1'), main2: tier(1, d.main2_rows, 'main2'), bowl1: tier(1, d.bowl1_rows, 'bowl1'), bowl2: tier(d.bowl1_rows + 1, d.bowl2_rows, 'bowl2') }
export const tierOf = ({ stand, tier }) => tiers[(stand === 'main' ? 'main' : 'bowl') + tier]
export const faceOf = ({ stand, wedge }) => faces[wedge ?? stand]
// 列の椅子の中心までの距離と、足もとの床の高さ。
export const rowS = (t, row) => t.setback + (row - t.first) * d.row_depth
export const rowZ = (t, row) => t.height + (row - t.first) * t.riser
// 列の番号とチケットの列の文字。
export const letter = row => 'ABCDEFGHJKLMNPQRSTU'[row - 1]

// 席の番号と、横の位置。番号は、座って右へ行くほど大きい。
const layOf = ({ stand, tier, wedge }) => seatsOf[wedge === 4 || wedge === 5 ? 'corner_back' : wedge ? 'corner' : stand === 'main' ? 'main' + tier : stand]
const countOf = (block, row) => layOf(block).counts[row - tiers.bowl2.first]
// 椅子1つ分の幅。隅では列ごとに違い、面の幅から通路を引いた残りを、椅子の数で等分する。
export const pitchOf = (block, row) => block.wedge ? (2 * spread(faceOf(block), rowS(tierOf(block), row)) - layOf(block).aisle) / countOf(block, row) : layOf(block).pitch
export function seatU(lay, n) {
  const passed = v => lay.starts.filter(first => first <= v).length
  return lay.at - (n - lay.seat) * lay.pitch - (passed(n) - passed(lay.seat)) * lay.aisle
}
export const uOf = (block, n) => seatU(layOf(block), n)
export const POST = 2.49
export const rearPosts = way => { const out = [], end = Math.abs(mainEnd(way, d.main_rear_setback)); for (let x = way > 0 ? 16.19 : 16.05; x < end; x += POST) out.push(way * x); return out }
// メインの両端の斜めの壁の、距離 s での x。
export const mainEnd = (way, s) => { const key = way > 0 ? 'east' : 'west', a = d['main_side_front_' + key], b = d['main_side_rear_' + key]; return a + (b - a) * s / d.main_rear_setback }

// 1つの列に並ぶ席。左から順に { n: 番号, u: 横の位置, cut: 出入口などで席が無いか }。
const kept = new Map()
export function slots(block, row) {
  const key = block.code + '/' + row
  if (kept.has(key)) return kept.get(key)
  const { from, to, wedge, cuts = [] } = block, lay = layOf(block), s = rowS(tierOf(block), row), out = []
  // 隅の通路は、どの面でもバックの側にある（バックの隣の面では、通路はバックの中）。左の端は、東では通路の手前、西では面の端。
  const pitch = pitchOf(block, row), half = wedge && spread(faceOf(block), s), left = wedge < 5 ? half - lay.aisle : half
  for (let n = from; n <= (wedge ? from + countOf(block, row) - 1 : to); n++) {
    const u = wedge ? left - (n - from + 0.5) * pitch : seatU(lay, n)
    if (block.stand === 'main' && (u > mainEnd(1, s) - d.main_side_gap || u < mainEnd(-1, s) + d.main_side_gap)) continue
    out.push({ n, u, cut: cuts.some(c => n >= c.seats[0] && n <= c.seats[1] && row >= c.rows[0] && row <= c.rows[1]) })
  }
  kept.set(key, out)
  return out
}
export const width = (block, row) => slots(block, row).length * pitchOf(block, row)

// 位置 t（右の端が 0、左の端が 1）の席。席が無い所なら、同じ列でいちばん近い席。
const index = (list, t) => Math.min(list.length - 1, Math.max(0, Math.floor((1 - t) * list.length)))
export function seatAt({ block, row, t }) {
  const list = slots(block, row), i = index(list, t)
  if (!list[i].cut) return list[i]
  const near = list.map((seat, k) => ({ seat, far: Math.abs(k - i) })).filter(({ seat }) => !seat.cut).sort((a, b) => a.far - b.far)[0]
  return near?.seat ?? list[i]
}
export const tOf = (block, row, u) => { const list = slots(block, row), p = pitchOf(block, row); return (u - list.at(-1).u + p / 2) / (list.length * p) }

// 位置 t に席がある列。
export function rows(block, t = 0.5) {
  const out = []
  for (let row = block.rows[0]; row <= block.rows[1]; row++) { const list = slots(block, row); if (!list[index(list, t)].cut) out.push(row) }
  return out
}
export const seatPoint = (block, row, u, up = 0) => { const t = tierOf(block), f = faceOf(block); return place(f, u, rowS(t, row), rowZ(t, row) + f.lift + up) }
export const eye = seat => seatPoint(seat.block, seat.row, seatAt(seat).u, d.eye_height_seated)

// となりのブロック。左へ行くほど番号が小さい。バックと両サイドの後段は、東の端から西の端まで隅を回ってつながる。
const order = (stand, tier) => blocks.filter(b => b.stand === stand && b.tier === tier).sort((a, b) => b.from - a.from)
const chains = [order('main', 1), order('main', 2), order('east', 1), order('back', 1), order('west', 1), [...order('east', 2), ...order('back', 2), ...order('west', 2)]]
export function beside(block, way) {
  const chain = chains.find(list => list.includes(block))
  return chain[chain.indexOf(block) + way] ?? null
}
