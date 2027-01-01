import { ROWS, decks, rowLine, stadium, toDeck } from './geometry.js'

export const roof = stadium.shell.roof
const { centre: [cx, cy], size } = roof, TAU = 2 * Math.PI
// 表（shell.roof.size）に寸法が無いと、形の座標が NaN になって黙って崩れる。足りない名前を出して止める。
const lacking = ['beam_high', 'walk', 'beam_deep', 'sky_bands', 'column_width', 'column_chamfer', 'column_neck', 'rear_floor', 'rail_high', 'zig_band', 'fascia', 'branch_radius', 'lattice_radius', 'rod_radius', 'mast_radius', 'screen_back', 'skylight_through', 'board_drop', 'plate_seam', 'star_high'].filter(key => !Number.isFinite(size[key]))
if (lacking.length) throw Error(`shell.roof.size に無い寸法：${lacking.join('、')}`)
const angleOf = ([x, y]) => Math.atan2(y - cy, x - cx)
const wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI
const mix3 = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t)
const flat = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1])
const gap = (p, q) => Math.hypot(...p.map((v, k) => v - q[k]))

function circle(points) {
  const list = points.map(p => [angleOf(p), p]).sort((p, q) => p[0] - q[0])
  return [[list.at(-1)[0] - TAU, list.at(-1)[1]], ...list, [list[0][0] + TAU, list[0][1]]]
}
function sample(list, a) {
  a = wrap(a)
  let lo = 0, hi = list.length - 1
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (list[mid][0] <= a) lo = mid; else hi = mid }
  const [a0, p] = list[lo], [a1, q] = list[hi]
  return mix3(p, q, a1 > a0 ? (a - a0) / (a1 - a0) : 0)
}

const FRONT = circle(roof.front), OUTER = circle(roof.outer)
export const columns = roof.columns.map(c => ({ ...c, a: angleOf(c.top) }))
export const zig = columns.flatMap((c, i) => [{ p: c.top, lined: roof.zig_lined[2 * i] }, { p: roof.apex[i], lined: roof.zig_lined[2 * i + 1] }]).map(z => ({ ...z, a: angleOf(z.p) }))
const ZIG = circle(zig.map(z => z.p))

export const frontAt = a => sample(FRONT, a)
export const outerAt = a => sample(OUTER, a)
export const rearAt = a => sample(ZIG, a)
const rule = size.lattice
if (!rule || ['s_d', 's_h', 'r_u', 't_u', 'thick', 'ring', 'thin'].some(k => !Number.isFinite(rule[k]))) throw Error('shell.roof.size.lattice に節の決まりが無い')
// 梁の下の奥の端の線の上で、点 p に平面でいちばん近い所の、先の縁の向き（walkAt の引数）
function nearAngle(p) {
  let best = 0, bestD = Infinity
  for (let k = 0; k < 720; k++) { const a = -Math.PI + k * TAU / 720, w = walkAt(a), d = flat(w, p); if (d < bestD) { bestD = d; best = a } }
  let lo = best - TAU / 720, hi = best + TAU / 720
  for (let k = 0; k < 40; k++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (flat(walkAt(m1), p) < flat(walkAt(m2), p)) hi = m2; else lo = m1 }
  return wrap((lo + hi) / 2)
}
let nodeTable = null
export function latticeNodes(i) {
  if (!nodeTable) {
    const n = columns.length, aFc = columns.map(c => nearAngle(c.top))
    nodeTable = columns.map((c0, k) => {
      const c1 = columns[(k + 1) % n], a = c0.top, b = c1.top, A = roof.apex[k], M = mix3(a, b, 0.5), aFs = nearAngle(M), Fs = walkAt(aFs)
      const D = flat(M, Fs), inn = [(Fs[0] - M[0]) / D, (Fs[1] - M[1]) / D], S = [M[0] + inn[0] * D * rule.s_d, M[1] + inn[1] * D * rule.s_d, M[2] + rule.s_h]
      return { C0: a, C1: b, A, aC0: aFc[k], aC1: aFc[(k + 1) % n], aFs, S, T: mix3(S, Fs, rule.t_u), RL: mix3(a, Fs, rule.r_u), RR: mix3(b, Fs, rule.r_u), Fs, Fc0: walkAt(aFc[k]), Fc1: walkAt(aFc[(k + 1) % n]) }
    })
  }
  return nodeTable[i]
}
export function outward(a) {
  const p = frontAt(a - 0.004), q = frontAt(a + 0.004), l = flat(p, q)
  return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]
}
export function walkAt(a) { const f = frontAt(a), [nx, ny] = outward(a); return [f[0] + nx * size.beam_deep, f[1] + ny * size.beam_deep, f[2]] }
// f は屋根の先の縁（0）から外の縁（1）までの割合。
// 屋根の上の面：先の縁から外の縁へ。星の節（柱の頭の平均 + star_high）が上の面より上に出ないよう、後ろの縁の上では星の節の 0.3 m 上を通り、そこから外の縁へ下る。
const PEAK = columns.reduce((t, c) => t + c.top[2], 0) / columns.length + Math.max(size.star_high, size.lattice.s_h) + 0.3
export function topAt(f, a) {
  const p = frontAt(a), o = outerAt(a), base = (p[2] + size.beam_high) * (1 - f) + o[2] * f, fr = Math.min(0.97, shareOf(rearAt(a), a))
  return [p[0] + (o[0] - p[0]) * f, p[1] + (o[1] - p[1]) * f, Math.max(base, f <= fr ? PEAK : PEAK + (o[2] - PEAK) * (f - fr) / (1 - fr))]
}
const shareOf = (p, a) => flat(frontAt(a), p) / flat(frontAt(a), outerAt(a))
export const angleAt = angleOf

const skyLine = Object.values(roof.skylight).flat(), sky = skyLine.length ? (() => {
  const all = skyLine.flat(), share = all.map(p => shareOf(p, angleOf(p))), ys = all.map(p => p[1])
  return { line: skyLine[0], f: [Math.min(...share), Math.max(...share)], y: [Math.min(...ys), Math.max(...ys)] }
})() : null
const inSky = (x, y, f) => Boolean(sky) && x < 0 && y >= sky.y[0] && y <= sky.y[1] && f >= sky.f[0] && f <= sky.f[1]

// 向きの刻み。先の縁の点と、柱と頂点の向きを入れる（線の点が、そのまま面の角になる）。
function grid(fine) {
  const nodes = columns.flatMap((_, i) => { const N = latticeNodes(i); return [N.aC0, N.aFs] })   // 先の縁の節の向き（扇の端と梁の下の面の刻みが同じ点になる）
  const all = [...FRONT.slice(1, -1).map(([a]) => a).filter((_, i) => fine || i % 3 === 0), ...zig.map(z => z.a), ...nodes].map(wrap).sort((p, q) => p - q)
  return all.filter((a, i) => i === 0 || a - all[i - 1] > 1e-5)
}
const middle = (a, b) => wrap(a + wrap(b - a) / 2)

// 屋根が覆う所：(x, y) → { z: 屋根の下の面の高さ, through: 光を通す割合 }。覆わない所は null。
export function cover(x, y) {
  const a = angleOf([x, y]), f = frontAt(a), o = outerAt(a), r = Math.hypot(x - cx, y - cy), rf = Math.hypot(f[0] - cx, f[1] - cy), ro = Math.hypot(o[0] - cx, o[1] - cy)
  if (r < rf || r > ro) return null
  const w = walkAt(a), q = rearAt(a), rw = Math.hypot(w[0] - cx, w[1] - cy), rq = Math.hypot(q[0] - cx, q[1] - cy)
  const z = r <= rw ? f[2] : r <= rq ? f[2] + (q[2] - f[2]) * (r - rw) / Math.max(rq - rw, 1e-6) : q[2] + (o[2] - q[2]) * (r - rq) / Math.max(ro - rq, 1e-6)
  return { z, through: inSky(x, y, (r - rf) / (ro - rf)) ? size.skylight_through : 0 }
}

// line の上の、長さの割合 shares の所。
function atShares(line, shares) {
  const legs = line.slice(1).map((q, i) => gap(q, line[i])), total = legs.reduce((s, l) => s + l, 0)
  return shares.map(t => {
    let left = total * t, k = 0
    while (k < legs.length - 1 && left > legs[k]) left -= legs[k++]
    return mix3(line[k], line[k + 1], legs[k] ? Math.min(1, left / legs[k]) : 0)
  })
}
const sharesOf = line => { const run = line.slice(1).reduce((out, q, i) => [...out, out.at(-1) + gap(q, line[i])], [0]); return run.map(v => v / (run.at(-1) || 1)) }
// line の上に n 個を等しい間隔で（両端を含む）。
export const along = (line, n) => atShares(line, n > 1 ? Array.from({ length: n }, (_, j) => j / (n - 1)) : [0.5])
// 照明：表の列ごとに、線の始まりの灯から終わりの灯まで。向きはピッチの中ほど。
export const lamps = roof.lamps.flatMap(({ line, count, big }, row) => along(line, count).map(at => ({ at, aim: [at[0] * 0.35, at[1] * 0.35, 0], row, power: big ? 1 : 0.6, big })))

export const light = {
  roof_front_beam: 0xeeeeeb, roof_front_beam_sw: 0xeeeeeb, roof_front_beam_ne: 0xeeeeeb, roof_front_beam_under: 0x363832, roof_front_walk: 0xc4c6c2, roof_top_plates: 0xd6d8d4, south_roof_skylight: 0xe4e8da,
  roof_underside: 0x272520, roof_underside_rise: 0x333128, roof_underside_sky: 0x3a372e, roof_underside_rise_sky: 0x474338, roof_underside_seam: 0x38342c, 'south_roof_skylight_under': 0x8e978b, roof_rear_zigzag: 0x56584e, roof_rear_zigzag_more: 0x56584e, roof_rear_face: 0x8a8e89, roof_outer_edge: 0xe2e3e0,
  south_screen: 0x15181c, south_screen_frame: 0x84878a, south_screen_board: 0xf0f0ee, south_screen_back: 0x9a9d9e, south_screen_seam: 0x6e7172,
  rear_column: 0xa9aaa5, rear_column_more: 0xa9aaa5, rear_column_lower: 0xa0a19c
}
export const screens = ['south_screen']

// 先の縁の白い梁は、写真の判定に合格した区間（roof_front_beam）と、判定が食い違って解けない南西の隅（roof_front_beam_sw、推定）、線の表で推定にした北東の隅（roof_front_beam_ne。roof.front_ne は北東の run の両端）で名前を分ける。形は同じ。
const swSpan = (roof.front_sw ?? []).map(p => angleOf(p)), inSw = (a, b) => swSpan.length === 2 && (t => t > 0 && t < wrap(swSpan[1] - swSpan[0]))(wrap(middle(a, b) - swSpan[0]))
const neSpan = (roof.front_ne ?? []).map(p => angleOf(p)), inNe = (a, b) => neSpan.length === 2 && (t => t > 0 && t < wrap(neSpan[1] - neSpan[0]))(wrap(middle(a, b) - neSpan[0]))
export function build(add, fine = true) {
  const quad = (name, a, b, c, d, uv) => add(name, [a, b, c, d].map(([x, y, z]) => ({ x, y, z })), uv)
  const up = (p, h) => [p[0], p[1], p[2] + h], angles = grid(fine), n = angles.length
  for (let i = 0; i < n; i++) {
    const a = angles[i], b = angles[(i + 1) % n], fa = frontAt(a), fb = frontAt(b), wa = walkAt(a), wb = walkAt(b), ra = rearAt(a), rb = rearAt(b), oa = outerAt(a), ob = outerAt(b)
    quad(inSw(a, b) ? 'roof_front_beam_sw' : inNe(a, b) ? 'roof_front_beam_ne' : 'roof_front_beam', fa, fb, up(fb, size.beam_high), up(fa, size.beam_high))
    quad('roof_front_beam_under', fb, fa, wa, wb)
    quad('roof_rear_face', ra, rb, ob, oa)
    quad('roof_outer_edge', ob, oa, up(oa, size.fascia), up(ob, size.fascia))
    const fw = size.walk / flat(fa, oa)
    quad('roof_front_walk', topAt(0, b), topAt(0, a), topAt(fw, a), topAt(fw, b))
    const fr = Math.min(0.97, shareOf(rearAt(a), a)), frb = Math.min(0.97, shareOf(rearAt(b), b))   // 上の面は後ろの縁の上で折る（星の節の上を通る。topAt）
    quad('roof_top_plates', topAt(fw, b), topAt(fw, a), topAt(fr, a), topAt(frb, b)); quad('roof_top_plates', topAt(frb, b), topAt(fr, a), topAt(1, a), topAt(1, b))
  }
  plates(quad, fine, angles)
  if (sky) skylight(quad)
  screen(quad, fine)
  for (const c of columns) column(quad, c)
}

const skyMiddle = sky ? angleOf([-80, (sky.y[0] + sky.y[1]) / 2]) : 0, skySpan = 0.75
function plates(quad, fine, angles) {
  const face = (name, a, b, c, d) => {   // 下を向く順に並べ直す（法線は対角線の外積。mesh.js の quad と同じ）
    const u = c.map((v, k) => v - a[k]), w = d.map((v, k) => v - b[k])
    return u[0] * w[1] - u[1] * w[0] > 0 ? quad(name, a, d, c, b) : quad(name, a, b, c, d)
  }
  const tri = (name, a, b, c) => face(name, a, b, c, c)
  const glass = p => Boolean(sky) && p[0] < 0 && p[1] >= sky.y[0] && p[1] <= sky.y[1]
  // 頂点 p から辺 q–r へ、辺に平行な段に割る。窓（lit）では、段ごとに板（4）と桟（1）。front は辺の側の暗い格子の割合。
  const bands = (name, p, q, r, lit, rows, front = 0) => {
    if (!lit) return tri(name, p, q, r)
    const cuts = [0]
    for (let k = 0; k < rows; k++) { const s0 = k / rows * (1 - front), s1 = (k + 1) / rows * (1 - front); cuts.push(s0 + (s1 - s0) * 0.8, s1) }
    if (front > 0) cuts.push(1)
    for (let k = 1; k < cuts.length; k++) {
      const s0 = cuts[k - 1], s1 = cuts[k], c = [mix3(p, q, s0), mix3(p, r, s0), mix3(p, r, s1), mix3(p, q, s1)], win = k % 2 === 1 && k <= 2 * rows && glass(mix3(c[0], c[2], 0.5))
      const label = win ? 'south_roof_skylight_under' : name
      if (s0 === 0) tri(label, p, c[2], c[3]); else face(label, ...c)
    }
  }
  const seams = (p, edge) => {
    if (!fine) return
    const mid = edge[edge.length >> 1], reach = gap(p, mid), low = v => [v[0], v[1], v[2] - 0.03]
    for (let t = size.plate_seam / reach; t < 0.97; t += size.plate_seam / reach) {
      const line = edge.map(e => mix3(p, e, t)), n = line.length
      for (let j = 1; j < n; j++) {
        const a = j === 1 ? mix3(line[0], line[1], Math.min(0.4, 0.04 * (n - 1))) : line[j - 1], b = j === n - 1 ? mix3(line[n - 1], line[n - 2], Math.min(0.4, 0.04 * (n - 1))) : line[j]
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = [-(b[1] - a[1]) / l * 0.015, (b[0] - a[0]) / l * 0.015, 0]
        face('roof_underside_seam', low(a.map((v, k) => v + w[k])), low(b.map((v, k) => v + w[k])), low(b.map((v, k) => v - w[k])), low(a.map((v, k) => v - w[k])))
      }
    }
  }
  // p から、先の縁の向き a0〜a1 の梁の下の奥の端へ開く扇（先の縁の刻みで割る）
  const fanEdge = (a0, a1) => { const span = wrap(a1 - a0); return [a0, ...angles.filter(a => { const t = wrap(a - a0) / span; return t > 1e-6 && t < 1 - 1e-6 }).sort((x, y) => wrap(x - a0) / span - wrap(y - a0) / span), a1].map(a => walkAt(a)) }
  const fan = (name, p, a0, a1, lit) => {
    const edge = fanEdge(a0, a1)
    edge.slice(1).forEach((e, j) => bands(name, p, edge[j], e, lit, 4, 0.15))
    seams(p, edge)
  }
  const n = columns.length
  const plate = (name, p, q, r) => { tri(name, p, q, r); seams(p, [q, r]) }
  for (let i = 0; i < n; i++) {
    const N = latticeNodes(i), next = latticeNodes((i + 1) % n), { C0, C1, A, S, T, RL, RR, Fs, Fc1 } = N
    const lit = Boolean(sky) && fine && Math.abs(wrap(middle(N.aC0, N.aC1) - skyMiddle)) < skySpan
    const dark = lit ? 'roof_underside_sky' : 'roof_underside', bright = lit ? 'roof_underside_rise_sky' : 'roof_underside_rise'
    const cut = (p, q) => mix3(p, q, Math.min(1, size.zig_band / gap(p, q))), C0b = cut(C0, S), C1b = cut(C1, S), Ab = cut(A, S)
    face(zig[2 * i].lined ? 'roof_rear_zigzag' : 'roof_rear_zigzag_more', C0, A, Ab, C0b)
    face(zig[2 * i + 1].lined ? 'roof_rear_zigzag' : 'roof_rear_zigzag_more', A, C1, C1b, Ab)
    plate(bright, S, C0b, Ab); plate(bright, S, Ab, C1b)
    plate(bright, S, C0, RL); plate(bright, S, RR, C1)
    plate(dark, RL, S, T); plate(dark, RR, T, S)
    plate(bright, Fs, T, RL); plate(bright, Fs, RR, T)
    fan(bright, RL, N.aC0, N.aFs, lit); fan(bright, RR, N.aFs, N.aC1, lit)
    bands(bright, C1, RR, next.RL, lit, 4); seams(C1, [RR, next.RL])
    bands(bright, Fc1, RR, next.RL, lit, 3); seams(Fc1, [RR, next.RL])
  }
}
const standOf = ([x, y]) => Math.abs(x) / 52.5 > Math.abs(y) / 34 ? (x > 0 ? 'north' : 'south') : y > 0 ? 'back' : 'main'
export const footOf = top => rowLine(ROWS.at(-2), standOf(top)).floor
export function columnFrame({ top, a }) {
  const [nx, ny] = outward(a), w = size.column_width / 2, cut = size.column_chamfer
  const ring = [[w, w - cut], [w - cut, w], [cut - w, w], [-w, w - cut], [-w, cut - w], [cut - w, -w], [w - cut, -w], [w, cut - w]]
  return { out: [nx, ny], side: [-ny, nx], ring: ring.map(([o, t]) => [top[0] + nx * o - ny * t, top[1] + ny * o + nx * t]) }
}
function column(quad, c) {
  const { ring, out, side } = columnFrame(c), [x, y, top] = c.top, neck = top - size.column_neck, name = c.lined ? 'rear_column' : 'rear_column_more'
  const prism = (label, z0, z1) => ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; quad(label, [...p, z0], [...q, z0], [...q, z1], [...p, z1]) })
  prism(name, size.rear_floor, neck); prism('rear_column_lower', footOf(c.top), size.rear_floor)
  const head = ring.map(([px, py]) => [x + (px - x) * 0.6, y + (py - y) * 0.6])
  ring.forEach((p, i) => { const j = (i + 1) % ring.length; quad(name, [...p, neck], [...ring[j], neck], [...head[j], top], [...head[i], top]) })
  for (const v of [out, side]) quad(name, [x - v[0] * 0.3, y - v[1] * 0.3, size.rear_floor], [x + v[0] * 0.3, y + v[1] * 0.3, size.rear_floor], [x + v[0] * 0.3, y + v[1] * 0.3, top], [x - v[0] * 0.3, y - v[1] * 0.3, top])
}

// 光を通す板：線（外の境と両端）の点ごとに、ピッチ側の境（先の縁からの割合が線の最小の所）の同じ長さの割合の点とつなぐ。上の面と重ならないよう 5 cm 上。
function skylight(quad) {
  const A = sky.line, start = A[0], end = A.at(-1), a0 = angleOf(start), span = wrap(angleOf(end) - a0)
  const inner = Array.from({ length: 39 }, (_, k) => topAt(sky.f[0], a0 + span * (k + 1) / 40)), B = atShares([start, ...inner, end], sharesOf(A)), lift = p => [p[0], p[1], p[2] + 0.05]
  for (let k = 0; k < A.length - 1; k++) quad('south_roof_skylight', lift(B[k]), lift(B[k + 1]), lift(A[k + 1]), lift(A[k]))
}

function screen(quad, fine) {
  const face = roof.screen.south_screen?.face, frame = roof.screen.south_screen_frame?.frame, board = roof.screen.south_screen_board?.board
  if (!face) return
  const [tl, tr, br, bl] = face[0], back = (p, d) => [p[0] - d, p[1], p[2]], down = (p, h) => [p[0], p[1], p[2] - h], deep = 0.5
  quad('south_screen', bl, br, tr, tl, [1, 0, 0, 0, 0, 1, 1, 1])
  if (frame) {
    const [ftl, ftr, fbr, fbl] = frame[0].map(p => back(p, 0.05)), [itl, itr, ibr, ibl] = [tl, tr, br, bl].map(p => back(p, 0.05))
    for (const [a, b, c, d] of [[ftl, ftr, itr, itl], [itr, ftr, fbr, ibr], [ibl, ibr, fbr, fbl], [ftl, itl, ibl, fbl]]) quad('south_screen_frame', a, b, c, d)
    if (fine) for (const [a, b] of [[ftl, ftr], [ftr, fbr], [fbr, fbl], [fbl, ftl]]) quad('south_screen_frame', b, a, back(a, deep), back(b, deep))
    const low = board ? Math.min(...board[0].map(p => p[2])) - size.board_drop : fbl[2], x0 = ftl[0] - deep
    const c = [[x0, fbl[1], low], [x0, fbr[1], low], [x0, ftr[1], ftr[2]], [x0, ftl[1], ftl[2]]], d = c.map(p => [size.screen_back, p[1], p[2]])
    quad('south_screen_back', d[3], d[2], d[1], d[0]); quad('south_screen_back', c[3], d[3], d[0], c[0]); quad('south_screen_back', d[1], d[2], c[2], c[1]); quad('south_screen_back', c[3], c[2], d[2], d[3])
    if (fine) quad('south_screen_back', c[0], d[0], d[1], c[1])
    if (fine) {
      const mid = [...c, ...d].reduce((m, p) => m.map((v, i) => v + p[i] / 8), [0, 0, 0])
      for (const [a, b, e, f] of [[d[3], d[2], d[1], d[0]], [c[3], d[3], d[0], c[0]], [d[2], c[2], c[1], d[1]]]) {
        // 継ぎ目は面の外向きの法線へ出す（縦は 2 cm、横は 3.5 cm。同じ平面で箱の面や縦横の継ぎ目どうしと重ならない）
        const u = b.map((v, k) => v - a[k]), v2 = f.map((v, k) => v - a[k]), nm = [u[1] * v2[2] - u[2] * v2[1], u[2] * v2[0] - u[0] * v2[2], u[0] * v2[1] - u[1] * v2[0]], ln = Math.hypot(...nm) || 1
        const sign = nm.reduce((t, x, k) => t + x * (a[k] - mid[k]), 0) > 0 ? 1 : -1, off = h => p => p.map((x, k) => x + nm[k] / ln * sign * h)
        let out = off(0.02)
        const nu = Math.max(1, Math.round(gap(a, b) / 1.5)), nv = Math.max(1, Math.round(gap(a, f) / 1.5)), w = 0.05
        for (let i = 1; i < nu; i++) { const t = i / nu, p = mix3(a, b, t), q = mix3(f, e, t), sv = b.map((v, k) => (v - a[k]) / gap(a, b) * w); quad('south_screen_seam', out(p.map((v, k) => v - sv[k])), out(p.map((v, k) => v + sv[k])), out(q.map((v, k) => v + sv[k])), out(q.map((v, k) => v - sv[k]))) }
        out = off(0.035)
        for (let i = 1; i < nv; i++) { const t = i / nv, p = mix3(a, f, t), q = mix3(b, e, t); quad('south_screen_seam', out([p[0], p[1], p[2] + w]), out([q[0], q[1], q[2] + w]), out([q[0], q[1], q[2] - w]), out([p[0], p[1], p[2] - w])) }
      }
    }
  }
  if (board) {
    const [p, q] = board[0]
    quad('south_screen_board', down(p, size.board_drop), down(q, size.board_drop), q, p)
    if (fine) quad('south_screen_board', p, q, back(q, 0.2), back(p, 0.2))
  }
}

export function skyline(add) {
  const quad = (name, a, b, c, d) => add(name, [a, b, c, d].map(([x, y, z]) => ({ x, y, z })))
  for (const { at, big } of lamps) { const [nx, ny] = outward(angleOf(at)), w = (big ? 0.75 : 0.45) / 2; quad('roof_lights', [at[0] + ny * w, at[1] - nx * w, at[2] - w], [at[0] - ny * w, at[1] + nx * w, at[2] - w], [at[0] - ny * w, at[1] + nx * w, at[2] + w], [at[0] + ny * w, at[1] - nx * w, at[2] + w]) }
}
