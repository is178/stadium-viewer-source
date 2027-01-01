import stadium from '../../../data/fukuari.json' with { type: 'json' }

export { stadium }
export const d = Object.fromEntries(Object.entries(stadium.dims).map(([key, dim]) => [key, dim.value]))
const TAU = 2 * Math.PI, rad = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// 前の縁。中心から見た向き a（ラジアン）ごとの、中心からの長さ。測った点のうち凸包より内にある点は、同じ向きのまま凸包まで押し出し、なめらかにつなぐ（へこみから列をずらすと、後ろの列が折れ返して重なる。点を凸包の角だけにすると、間が長くて外へふくらむ。へこみの所の席は corners で外す）。
const hull = points => {
  const ps = [...points].sort((p, q) => p[0] - q[0] || p[1] - q[1]), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), side = list => {
    const out = []
    for (const p of list) { while (out.length >= 2 && cross(out.at(-2), out.at(-1), p) <= 0) out.pop(); out.push(p) }
    return out.slice(0, -1)
  }
  return [...side(ps), ...side([...ps].reverse())]
}
const rim = hull(stadium.plan.front)
const reach = a => {
  const dx = Math.cos(a), dy = Math.sin(a)
  let best = 0
  rim.forEach(([px, py], i) => {
    const [qx, qy] = rim[(i + 1) % rim.length], ex = qx - px, ey = qy - py, D = ex * dy - dx * ey
    if (Math.abs(D) < 1e-12) return
    const r = (ex * py - px * ey) / D, u = (dx * py - dy * px) / D
    if (r > 0 && u >= 0 && u <= 1) best = Math.max(best, r)
  })
  return best
}
const knots = stadium.plan.front.map(([x, y]) => { const a = Math.atan2(y, x); return [a, Math.max(Math.hypot(x, y), reach(a))] }).sort((p, q) => p[0] - q[0])
const ring = [...knots.slice(-2).map(([a, r]) => [a - TAU, r]), ...knots, ...knots.slice(0, 2).map(([a, r]) => [a + TAU, r])]
const slope = k => (ring[k + 1][1] - ring[k - 1][1]) / (ring[k + 1][0] - ring[k - 1][0])
function frontRadius(angle) {
  const a = ((angle + Math.PI) % TAU + TAU) % TAU - Math.PI
  let k = 1
  while (ring[k + 1][0] <= a) k++
  const [a0, r0] = ring[k], [a1, r1] = ring[k + 1], h = a1 - a0, t = (a - a0) / h
  return (2 * t ** 3 - 3 * t ** 2 + 1) * r0 + (t ** 3 - 2 * t ** 2 + t) * h * slope(k) + (-2 * t ** 3 + 3 * t ** 2) * r1 + (t ** 3 - t ** 2) * h * slope(k + 1)
}

// 2周分の表。i は向き -π から 3π まで。S は前の縁に沿った長さ、turn は外向きの法線の向き。ずらした線 s に沿った長さは S + s * turn。
const N = 4800, front = [], normal = [], S = [], turn = []
const at = i => { const a = -Math.PI + TAU * i / N, r = frontRadius(a); return [r * Math.cos(a), r * Math.sin(a)] }
for (let i = 0; i <= 2 * N; i++) {
  const p = at(i), [ax, ay] = at(i - 1), [bx, by] = at(i + 1), tx = bx - ax, ty = by - ay, len = Math.hypot(tx, ty)
  front.push(p); normal.push([ty / len, -tx / len])
  const angle = Math.atan2(-tx, ty)
  const step = i ? angle - turn[i - 1] : 0
  turn.push(i ? turn[i - 1] + step - TAU * Math.round(step / TAU) : angle)
  S.push(i ? S[i - 1] + Math.hypot(p[0] - front[i - 1][0], p[1] - front[i - 1][1]) : 0)
}
const along = (i, s) => { const j = clamp(Math.floor(i), 0, 2 * N - 1), k = i - j; return S[j] + (S[j + 1] - S[j]) * k + s * (turn[j] + (turn[j + 1] - turn[j]) * k) }
function indexAt(target, s) {
  let lo = 0, hi = 2 * N
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (along(mid, s) < target) lo = mid; else hi = mid }
  const a = along(lo, s), b = along(hi, s)
  return lo + (b > a ? (target - a) / (b - a) : 0)
}
function pointAt(i, s) {
  const j = clamp(Math.floor(i), 0, 2 * N - 1), k = i - j, [fx, fy] = front[j], [gx, gy] = front[j + 1], [nx, ny] = normal[j], [mx, my] = normal[j + 1]
  const ux = nx + (mx - nx) * k, uy = ny + (my - ny) * k, len = Math.hypot(ux, uy)
  return { x: fx + (gx - fx) * k + s * ux / len, y: fy + (gy - fy) * k + s * uy / len }
}

// 板はスタンド。u は座ってピッチの中央から左への長さ（その s の線に沿って測る）、s は前の縁から後ろへの長さ。
const lap = { main: 270, north: 360, back: 90, south: 180 }
export const decks = Object.fromEntries(Object.keys(stadium.stands.items).map(name => [name, { name, centre: (lap[name] * rad + Math.PI) / TAU * N }]))
export const toPitch = (deck, u, s) => pointAt(indexAt(along(deck.centre, s) + u, s), s)
export function toDeck(deck, { x, y }) {
  let a = Math.atan2(y, x)
  while (a < deck.centre / N * TAU - 2 * Math.PI) a += TAU
  while (a > deck.centre / N * TAU) a -= TAU
  let best = { i: (a + Math.PI) / TAU * N, off: Infinity }
  for (const span of [400, 40, 4, 0.4]) {
    const from = best.i
    for (let i = from - span; i <= from + span; i += span / 20) {
      const j = clamp(i, 0, 2 * N), p = pointAt(j, 0), q = normal[Math.round(j)], dx = x - p.x, dy = y - p.y, off = Math.abs(dx * q[1] - dy * q[0])
      if (off < best.off) best = { i: j, off, s: dx * q[0] + dy * q[1] }
    }
  }
  return { u: along(best.i, best.s) - along(deck.centre, best.s), s: best.s }
}

const [[, lowLast], [upFirst]] = stadium.stands.tiers
// メインだけの値には _main、南だけの値には _south が付く。該当する値が無いときは、接尾辞の無い共通の値を使う。
export const dim = (key, stand) => (stand === 'main' ? d[key + '_main'] : stand === 'south' ? d[key + '_south'] : undefined) ?? d[key]
export const rowLine = (row, stand) => {
  const v = key => dim(key, stand), low = Math.min(row, lowLast) - 1, up = Math.max(0, row - upFirst)
  const s = v('first_row') + low * v('row_depth') + (row >= upFirst ? v('row_depth') + v('tier_walk') + up * v('row_depth_upper') : 0)
  const floor = v('floor_first') + low * v('riser') + (row >= upFirst ? v('tier_rise') + up * v('riser_upper') : 0)
  return { at: s, floor }
}
export const ROWS = Array.from({ length: stadium.stands.tiers.at(-1)[1] }, (_, i) => i + 1)

const spacing = (stand, row) => dim(row >= upFirst ? 'block_upper' : 'block_lower', stand)
const whole = stand => stadium.stands.items[stand].blocks
const half = (stand, row) => whole(stand) * spacing(stand, row) / 2 - d.aisle_width / 2
// 南北の1階のメイン側の端の手すり（plan.end_rails、写真で読んだ平面の線）。列の線と手すりの線が交わる所の u。区画と番号の割り振りは前のまま（手すりで端を動かすと12列目の区画の幅が変わり、1階の番号が全部ずれる）で、chairsOf が、メイン側の端の席の続きの番号で、手すりから gap 手前まで椅子を足す。
const endRails = stadium.plan.end_rails, railMemo = new Map()
function railU(stand, s, row) {
  const line = row <= lowLast && endRails?.[stand === 'south' ? 'sw' : 'nw']
  if (!line) return null
  const key = `${stand}:${s}`
  if (railMemo.has(key)) return railMemo.get(key)
  const [[ax, ay], [bx, by]] = line, at = t => toDeck(decks[stand], { x: ax + (bx - ax) * t, y: ay + (by - ay) * t })
  let lo = -1, hi = 2
  for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (at(mid).s < s) lo = mid; else hi = mid }
  const u = at((lo + hi) / 2).u
  railMemo.set(key, u)
  return u
}
const ends = (stand, s, row) => {
  const base = along(decks[stand].centre, s)
  if (whole(stand)) return [-half(stand, row), half(stand, row)]
  const [rightOf, leftOf] = stand === 'north' ? [['main', 0], ['back', N]] : [['back', 0], ['main', 0]]
  const right = along(decks[rightOf[0]].centre + rightOf[1], s) + half(rightOf[0], row) + d.stand_gap - base
  const left = along(decks[leftOf[0]].centre + leftOf[1], s) - half(leftOf[0], row) - d.stand_gap - base
  return [right, left]
}
function sectionsOf(stand, row) {
  const B = spacing(stand, row), a = d.aisle_width, { at: s } = rowLine(row, stand), [right, left] = ends(stand, s, row), cuts = []
  const spec = stadium.stands.items[stand].aisles?.[row >= upFirst ? 'upper' : 'lower'], [from, to] = stadium.stands.tiers.find(([f, t]) => row >= f && row <= t)
  const fixed = spec?.front ? spec.u.map((u, i) => spec.front[i] + (u - spec.front[i]) * (row - from) / (to - from)) : spec?.u
  if (fixed) for (const u of fixed) { if (u - a / 2 > right && u + a / 2 < left) cuts.push(u) }
  else for (let k = 0; B * (k + 0.5) < Math.max(-right, left); k++) for (const u of [B * (k + 0.5), -B * (k + 0.5)]) if (u - a / 2 > right && u + a / 2 < left) cuts.push(u)
  cuts.sort((p, q) => q - p)
  const edges = [left, ...cuts.flatMap(u => [u + a / 2, u - a / 2]), right], list = []
  for (let i = 0; i < edges.length; i += 2) {
    const hi = edges[i], lo = edges[i + 1], mid = (hi + lo) / 2
    const id = i === 0 && cuts.length ? Math.round(cuts[0] / B + 0.5) : i === edges.length - 2 && cuts.length ? Math.round(cuts.at(-1) / B - 0.5) : Math.round(mid / B)
    if (hi - lo > 0) list.push({ id, hi, lo, span: hi - lo })
  }
  return { s, list }
}
const lastRow = ROWS.at(-1)
const fits = (list, pitch) => list.reduce((n, b) => n + Math.floor(b.span / pitch + 1e-6), 0)
const layout = {}
for (const [stand, { count }] of Object.entries(stadium.stands.items)) for (const [from, to] of stadium.stands.tiers) {
  const ref = sectionsOf(stand, to).list, a = d.aisle_width
  let pitch
  if (whole(stand)) pitch = (spacing(stand, to) - a) / (count / whole(stand))
  else if (to === lastRow) {
    let lo = 0.2, hi = 1.2
    for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if (fits(ref, mid) >= count) lo = mid; else hi = mid }
    pitch = lo
  } else pitch = null
  layout[`${stand}:${to}`] = { ref, pitch, count }
}
for (const [stand] of Object.entries(stadium.stands.items)) for (const [, to] of stadium.stands.tiers) {
  const item = layout[`${stand}:${to}`]
  if (item.pitch === null) item.pitch = layout[`${stand}:${lastRow}`].pitch
  const sizes = item.ref.map(b => Math.floor(b.span / item.pitch + 1e-6)), total = sizes.reduce((x, y) => x + y, 0)
  let seen = 0
  item.first = new Map(item.ref.map((b, i) => { const first = 1 + Math.round(item.count * seen / total); seen += sizes[i]; return [b.id, first] }))
  item.last = new Map(item.ref.map((b, i) => [b.id, i + 1 < item.ref.length ? item.first.get(item.ref[i + 1].id) - 1 : item.count]))
}
const tierEnd = row => stadium.stands.tiers.find(([from, to]) => row >= from && row <= to)[1]
export const pitchOf = Object.fromEntries(Object.keys(stadium.stands.items).map(stand => [stand, layout[`${stand}:${lastRow}`].pitch]))

const notches = Object.values(stadium.plan.corners).map(line => line.map(([x, y]) => [Math.atan2(y, x), Math.hypot(x, y)]).sort((p, q) => p[0] - q[0]))
function inNotch({ x, y }) {
  const a = Math.atan2(y, x), r = Math.hypot(x, y)
  for (const line of notches) {
    if (a < line[0][0] || a > line.at(-1)[0]) continue
    const k = line.findIndex(([b]) => b >= a), [a0, r0] = line[Math.max(0, k - 1)], [a1, r1] = line[k], edge = a1 > a0 ? r0 + (r1 - r0) * (a - a0) / (a1 - a0) : r1
    if (r < edge + d.notch_margin) return true
  }
  return false
}
const within = (v, range) => !range || v >= range[0] && v <= range[1]
// 四隅の1階の口と斜めの壁。plan.cuts の多角形（平面）の中で、rows の列の椅子を置かない。edge（斜めの縁の両端 [x, y, z]）があれば、多角形の中でも、椅子を平面で縁に下ろした所の縁の高さより床が低い椅子だけを置かない。
const cuts = stadium.plan.cuts ?? []
const inside = ([x, y], poly) => poly.reduce((hit, [ax, ay], i) => { const [bx, by] = poly[(i + 1) % poly.length]; return (ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay) ? !hit : hit }, false)
const under = (edge, stand, row, { x, y }) => {
  if (!edge) return true
  const [[ax, ay, az], [bx, by, bz]] = edge, ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)))
  return rowLine(row, stand).floor < az + (bz - az) * t
}
const cutAt = (stand, row, at) => cuts.some(c => within(row, c.rows) && inside([at.x, at.y], c.poly) && under(c.edge, stand, row, at))
const holes = stadium.holes
// 屋根の柱（shell.roof.columns、幅 column_width の四角）は2階の縦の通路の真下に立つが、通路が柱より狭く、端の椅子が柱に入る。入る椅子は置かない。
// 柱の向きはスタンドの向きと隅でずれ、隅では板の u も平面の長さと合わないので、椅子と、座った人の膝の前（席の印の 0.45 m 前まで）を平面に写し、角を落とした四角を外接する円と比べる。
const { columns: posts = [], size: { column_width: postWidth = 0, column_chamfer: postCut = 0 } = {} } = stadium.shell.roof ?? {}
const postsOn = Object.fromEntries(Object.keys(decks).map(stand => [stand, posts.map(c => toDeck(decks[stand], { x: c.top[0], y: c.top[1] }))])), postRadius = Math.hypot(postWidth / 2, postWidth / 2 - postCut)
const toEdge = ([x, y], { x: ax, y: ay }, { x: bx, y: by }) => { const ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey))); return Math.hypot(x - ax - ex * t, y - ay - ey * t) }
const toQuad = (p, q) => q.every((a, i) => { const b = q[(i + 1) % 4]; return (b.x - a.x) * (p[1] - a.y) - (b.y - a.y) * (p[0] - a.x) >= 0 }) || q.every((a, i) => { const b = q[(i + 1) % 4]; return (b.x - a.x) * (p[1] - a.y) - (b.y - a.y) * (p[0] - a.x) <= 0 }) ? 0 : Math.min(...q.map((a, i) => toEdge(p, a, q[(i + 1) % 4])))
function inPost(stand, u, s, pitch) {
  if (!postsOn[stand].some(p => Math.abs(p.s - s) < 2 && Math.abs(p.u - u) < 3)) return false
  const w = pitch / 2 - 0.02, quad = (half, s0, s1) => [[u - half, s0], [u + half, s0], [u + half, s1], [u - half, s1]].map(([a, b]) => toPitch(decks[stand], a, b))
  const chair = quad(w, s - 0.12, s + 0.14), knees = quad(0.2, s - 0.45, s - 0.12)
  return posts.some(c => toQuad(c.top, chair) < postRadius || toQuad(c.top, knees) < postRadius)
}
function open(stand, row, number, u) {
  if (stand === 'main' && within(row, holes.main.rows) && Math.abs(u) < d.press_half) return false
  if (stand === 'main' && holes.main_step && within(row, holes.main_step.rows) && within(u, holes.main_step.u)) return false
  if (stand === 'south' && holes.south?.numbers && within(row, holes.south.rows) && within(number, holes.south.numbers)) return false
  return true
}

// スタンドの1列の椅子。番号は座って左の端が 1。縦の通路は、スタンドの真ん中の区画を挟んで、階ごとの間隔（block_lower・block_upper）でならぶ。stands.items のスタンドに aisles.upper.u（または lower）があれば、写真で1本ずつ測ったその u に置く。front もあれば、u はその階の最後の列、front は最初の列の位置で、間の列は列の番号に比例して動く。メインとバックは通路の間の区画が whole 個で、区画ごとに同じ数の席。南北は、24列目で座席表の数になる間隔で区画に入れ、前の列には同じ間隔で入るだけ入れて、区画の最初の番号から数える。
function chairsOf(stand, row) {
  const item = layout[`${stand}:${tierEnd(row)}`], { pitch } = item, { s, list: sections } = sectionsOf(stand, row), list = []
  for (const b of sections) {
    const first = item.first.get(b.id)
    if (first === undefined) continue
    const fit = Math.min(item.last.get(b.id) - first + 1, Math.floor(b.span / pitch + 1e-6)), start = b.hi - (b.span - fit * pitch) / 2 - pitch / 2
    for (let i = 0; i < fit; i++) {
      const u = start - i * pitch, number = first + i
      const at = toPitch(decks[stand], u, s)
      if (open(stand, row, number, u) && (whole(stand) || !inNotch(at)) && !cutAt(stand, row, at) && !inPost(stand, u, s, pitch)) list.push({ number, u, pitch })
    }
  }
  const rail = railU(stand, s, row)
  if (rail !== null && list.length) {
    const side = stand === 'north' ? -1 : 1, end = list.reduce((p, q) => (q.u - p.u) * side > 0 ? q : p), used = new Set(list.map(c => c.number))
    for (let k = 1; ; k++) {
      const u = end.u + side * k * pitch, number = end.number - side * k
      if ((rail - side * endRails.gap - u) * side < pitch / 2 || number < 1 || used.has(number)) break
      const at = toPitch(decks[stand], u, s)
      if (open(stand, row, number, u) && !cutAt(stand, row, at) && !inPost(stand, u, s, pitch)) list.push({ number, u, pitch })
    }
  }
  return list.sort((p, q) => p.number - q.number)
}

// 箱席（plan.boxes）。区画の item.box の名前の表から、通路の間に椅子を counts 脚ずつ等しい間隔で並べる。番号は列ごとに u の大きい方から。
const boxes = new Map((stadium.plan.boxes?.items ?? []).map(b => [b.name, b]))
function boxChairs(box, row) {
  if (row < box.rows[0] || row > box.rows[1]) return []
  const list = [], last = box.aisles.length - 1
  let number = 1
  box.counts.forEach((n, k) => {
    const a = box.aisles[k] - (k === 0 ? box.end_aisle : box.aisle) / 2, b = box.aisles[k + 1] + (k + 1 === last ? box.end_aisle : box.aisle) / 2, pitch = (a - b) / n
    for (let i = 0; i < n; i++) list.push({ number: number++, u: a - (i + 0.5) * pitch, pitch })
  })
  return list
}

export const blocks = stadium.blocks.items.map(item => {
  const deck = decks[item.stand], [from, to] = stadium.stands.tiers[item.tier - 1], lines = new Map(), box = item.box && boxes.get(item.box)
  for (let row = from; row <= to; row++) {
    const chairs = (box ? boxChairs(box, row) : chairsOf(item.stand, row)).filter(c => c.number >= item.first && c.number <= item.last), runs = []
    for (const c of chairs) {
      const last = runs.at(-1)
      if (last && c.number === last.first + last.count && Math.abs(last.right - c.pitch - c.u) < 1e-6) { last.count++; last.right = c.u } else runs.push({ first: c.number, count: 1, left: c.u, right: c.u, pitch: c.pitch })
    }
    if (runs.length) lines.set(row, { ...rowLine(row, item.stand), runs })
  }
  const rows = [...lines.keys()].sort((a, b) => a - b), all = [...lines.values()].flatMap(l => l.runs)
  return { ...item, deck, lines, rows, right: Math.min(...all.map(r => r.right - r.pitch / 2)), left: Math.max(...all.map(r => r.left + r.pitch / 2)) }
}).filter(b => b.rows.length)
const byCode = new Map(blocks.map(b => [b.code, b]))
export const blockOf = code => byCode.get(code)

export const eyeHeight = () => d.eye_height_seated
export const across = (b, t) => b.right + (b.left - b.right) * t
export const placeOf = (b, u) => (u - b.right) / (b.left - b.right)
export const widthOf = b => b.left - b.right
export function nearestChair(b, row, u) {
  let best
  for (const run of b.lines.get(row).runs) {
    const i = clamp(Math.round((run.left - u) / run.pitch), 0, run.count - 1), at = run.left - i * run.pitch, off = Math.abs(at - u)
    if (!best || off < best.off) best = { number: run.first + i, u: at, off, run }
  }
  return best
}
