import stadium from '../../../data/todoroki.json' with { type: 'json' }

export { stadium }
export const d = Object.fromEntries(Object.entries(stadium.dims).map(([key, dim]) => [key, dim.value]))
const rad = Math.PI / 180

function trace({ start, heading, legs, inset }) {
  let [x, y] = start, turn = heading * rad, from = 0
  const out = legs.map(([length, radius]) => {
    const part = { from, to: from + length, x, y, turn, radius, sin: Math.sin(turn), cos: Math.cos(turn) }
    if (radius) {
      Object.assign(part, { cx: x - radius * part.sin, cy: y + radius * part.cos })
      turn += length / radius; x = part.cx + radius * Math.sin(turn); y = part.cy - radius * Math.cos(turn)
    } else { x += length * part.cos; y += length * part.sin }
    from += length
    return part
  })
  return Object.assign(out, { inset, end: from })
}
// w は線に沿った道のり（m。座って左へ行くほど大きい）、s は1階の前の壁から外への距離（m）。線は、前の壁より inset だけ外にある。
export const lines = Object.fromEntries(Object.entries(stadium.lines).map(([key, line]) => [key, trace(line)]))

const partAt = (line, w) => line.find(p => w <= p.to) ?? line.at(-1)
export function place(line, w, s, z = 0) {
  const p = partAt(line, w), along = w - p.from, off = s - line.inset
  if (!p.radius) return { x: p.x + along * p.cos + off * p.sin, y: p.y + along * p.sin - off * p.cos, z }
  const a = p.turn + along / p.radius
  return { x: p.cx + (p.radius + off) * Math.sin(a), y: p.cy - (p.radius + off) * Math.cos(a), z }
}
const wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI))
// 点にいちばん近い、線の上の場所 { w, s }。線の両端の先は、端の形をそのまま延ばす。
export function locate(line, { x, y }) {
  let best
  line.forEach((p, i) => {
    let along, off
    if (p.radius) { const vx = x - p.cx, vy = y - p.cy; off = Math.hypot(vx, vy) - p.radius; along = p.radius * wrap(Math.atan2(vx, -vy) - p.turn) }
    else { const dx = x - p.x, dy = y - p.y; along = dx * p.cos + dy * p.sin; off = dx * p.sin - dy * p.cos }
    const over = Math.max(0, i ? -along : 0, i < line.length - 1 ? along - (p.to - p.from) : 0)
    if (!best || over < best.over || over === best.over && Math.abs(off) < Math.abs(best.s - line.inset)) best = { over, w: p.from + along, s: off + line.inset }
  })
  return best
}
// 線の上の 1 m が、距離 s の所で何 m になるか。
export const stretch = (line, w, s) => { const p = partAt(line, w); return p.radius ? (p.radius + s - line.inset) / p.radius : 1 }
export function metres(line, from, to, s) {
  let sum = 0
  for (const p of line) { const a = Math.max(from, p === line[0] ? -Infinity : p.from), b = Math.min(to, p === line.at(-1) ? Infinity : p.to); if (b > a) sum += (b - a) * stretch(line, (a + b) / 2, s) }
  return sum
}

const { posts } = stadium.voids, postVoids = stadium.shell.bowl.columns.w.map(w => { const half = posts.half / stretch(lines.bowl, w, stadium.shell.bowl.columns.s); return { ...posts, w: [w - half, w + half] } })
const { gates } = stadium.shell.bowl
export const upright = (w, s) => { const { x } = place(lines.bowl, w, gates.s), { cx, radius } = lines.bowl[x > 0 ? 1 : 3], far = radius + s - lines.bowl.inset; return locate(lines.bowl, { x, y: Math.sqrt(far * far - (x - cx) ** 2) }).w }
export const besideGate = side => { const v = gates.stairs.find(v => v.gate === side); return v && (v.straight ? s => upright(v.w, s) : () => v.w) }
const gateVoids = stadium.decks.bowl1.rows.flatMap(([row, s]) => gates.straight.flatMap(i => {
  const [a, b] = gates.w[i], [from, to] = [besideGate(a)(s), besideGate(b)(s)], here = w => ({ deck: 'bowl1', rows: [row, row], w })
  return row < gates.rows_behind ? [here([from, to])] : [here([from, upright(a, s)]), here([upright(b, s), to])]
}))
export const decks = Object.fromEntries(Object.entries(stadium.decks).filter(([, deck]) => deck.rows).map(([key, deck]) => [key, {
  ...deck, key, line: lines[deck.line], eye: d[deck.eye], chair: d[deck.chair], aisle: d[deck.aisle], rows: new Map(deck.rows.map(([row, s, floor]) => [row, { s, floor }])),
  voids: [...stadium.voids.items, ...postVoids, ...gateVoids].filter(v => v.deck === key), desks: stadium.desks.items.filter(v => v.deck === key && !v.press)
}]))
export const blocks = stadium.blocks.items.map(b => ({ ...b, deck: decks[b.deck] }))
// ビジター側の席の範囲（w）。サイドの線は bowl から先（1階南A と、2階の端）、メイン1階は main1 まで（101〜103 ブロック）。
export const visitors = { bowl: 325, main1: 23.2 }
const byCode = new Map(blocks.map(b => [b.code, b]))
export const blockOf = code => byCode.get(code)
export const rowsOf = b => [...b.deck.rows.keys()].filter(row => row >= b.rows[0] && row <= b.rows[1])
export const rowAt = (b, row) => b.deck.rows.get(row)

const kept = new Map()
// 1つの列の、席が続く範囲 [始まり, 終わり]（w）の並び。縦の通路と、席の無い所で切れる。
export function runs(b, row) {
  const key = b.code + '/' + row
  if (kept.has(key)) return kept.get(key)
  const { line, aisles, aisle, voids, desks } = b.deck, { s } = rowAt(b, row), [w0, w1] = b.w, here = v => row >= v.rows[0] && row <= v.rows[1], tables = desks.filter(here)
  const gaps = [...aisles.map(w => { const half = aisle / 2 / stretch(line, w, s); return [w - half, w + half] }), ...voids.filter(here).map(v => v.w), ...tables.map(({ w }) => [w[0][0], w.at(-1)[1]])].sort((a, b) => a[0] - b[0])
  const out = tables.flatMap(({ w }) => w.filter(([a, z]) => a >= w0 && z <= w1))
  let from = w0
  for (const [a, z] of gaps) { const to = Math.min(a, w1); if (to - from > 0.3) out.push([from, to]); from = Math.max(from, z) }
  if (w1 - from > 0.3) out.push([from, w1])
  kept.set(key, out.sort((a, b) => a[0] - b[0]))
  return out
}
// 位置 t（右の端が 0、左の端が 1）にいちばん近い椅子。outside は、t の所から椅子のある範囲までの距離（m）。
export function nearestChair(b, row, t) {
  const { line, chair } = b.deck, { s } = rowAt(b, row), [w0, w1] = b.w, at = w0 + t * (w1 - w0)
  let best = null
  for (const [a, z] of runs(b, row)) {
    const scale = stretch(line, (a + z) / 2, s), n = Math.max(1, Math.round((z - a) * scale / chair)), size = (z - a) / n
    const w = a + (Math.min(n - 1, Math.max(0, Math.floor((at - a) / size))) + 0.5) * size, outside = Math.max(0, a - at, at - z) * scale
    if (!best || outside < best.outside) best = { w, outside, t: (w - w0) / (w1 - w0) }
  }
  return best
}
const toAisle = 0.9
export const rowsAt = (b, t) => rowsOf(b).filter(row => { const chair = nearestChair(b, row, t); return chair && chair.outside <= toAisle })
export const widthOf = (b, row) => metres(b.deck.line, b.w[0], b.w[1], rowAt(b, row).s)
export function eye({ block, row, t }) {
  const b = blockOf(block), { s, floor } = rowAt(b, row)
  return place(b.deck.line, nearestChair(b, row, t).w, s, floor + b.deck.eye)
}

const chainOf = b => b.deck.line === lines.bowl ? 'bowl' + b.tier : b.deck.key
export function beside(b, way) {
  const chain = blocks.filter(o => chainOf(o) === chainOf(b)).sort((a, b) => a.w[0] - b.w[0])
  return chain[chain.indexOf(b) + way] ?? null
}
