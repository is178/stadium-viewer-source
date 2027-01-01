import { stadium } from './geometry.js'
import { mix, p3, pairs } from './pen.js'

const { roof } = stadium.shell, { axis_y: axis, half, corner: C, reach, deck: D, rim: K, truss: T, beam: B, glass: G, fold, masts: M, window: W, walk: P, lamps: L, screens: S } = roof
const sides = [-1, 1], root = Math.SQRT2, out = 21, range = (n, make = i => i) => Array.from({ length: n }, (_, i) => make(i)), sum = (p, q, k) => p.map((v, i) => mix(v, q[i], k)), up = ([x, y, z], v) => [x, y, z + v]

// スタンドの上の場所。k は n（北）・s（南）・b（バック）・m（メイン）。t は縁に沿う位置。r は南北では |x|、メインとバックでは |y − axis| + out。
export const on = (k, t, r, z) => k === 'n' ? [r, axis + t, z] : k === 's' ? [-r, axis + t, z] : k === 'b' ? [t, axis + r - out, z] : [t, axis + out - r, z]
// 隅の上の場所。q は、南北とメイン・バックの向き（北東なら [1, 1]）。
const across = [(half.mb + reach.node) / 2, (half.ns + reach.node - out) / 2]
export const at = ([a, b], s, d, z) => [a * (across[0] + (d + s) / root), axis + b * (across[1] + (d - s) / root), z]
export const corners = { ne: [1, 1], nw: [1, -1], se: [-1, 1], sw: [-1, -1] }
const metal = T.nodes.metal, short = { half: half.ns, line: T.ns }, long = { half: half.mb, line: T.mb, nodes: metal }
export const stands = { n: { ...short, nodes: metal }, s: { ...short, nodes: T.nodes.glass }, b: long, m: long }
const four = Object.values(corners), reachEnd = reach.end - reach.bend, floorOf = { corner: Math.max(...stadium.decks.ne_upper.rows.map(([, , floor]) => floor)) }
const foldEnd = (reach.bend - across[0] - half.ns + across[1]) / root

const straight = r => r <= reach.bend ? mix(D.node, D.bend, (r - reach.node) / (reach.bend - reach.node)) : mix(D.bend, D.end, (r - reach.bend) / reachEnd)
const plane = ([ax, ay, az], [bx, by, bz], [cx, cy, cz]) => { const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); return (x, y) => { const p = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / det, q = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / det; return az + p * (bz - az) + q * (cz - az) } }
const peak = [across[0] + C.fold / root, across[1] + C.fold / root, D.peak], ns = [reach.node, half.ns, D.node], mb = [half.mb, reach.node - out, D.node]
const middle = plane(ns, mb, peak), flank = { ns: plane(ns, [reach.bend, half.ns, D.bend], peak), mb: plane(mb, [half.mb, reach.bend - out, D.bend], peak) }
const cornerEnd = (stadium.plan.roof_outer.reduce((most, [x, y]) => Math.max(most, Math.abs(x) + Math.abs(y - axis)), 0) - C.sum) / root
const inCorner = (X, Y) => ({ d: (X + Y - C.sum) / root, s: (X - across[0] - Y + across[1]) / root }), hipAt = d => C.hip * (1 - d / C.fold), foldTop = s => mix(D.peak, D.bend, Math.abs(s) / foldEnd)
export function deckAt(x, y) {
  const X = Math.abs(x), Y = Math.abs(y - axis); if (Y <= half.ns) return straight(X); if (X <= half.mb) return straight(Y + out)
  const { d, s } = inCorner(X, Y); if (d > C.fold) return mix(foldTop(s), D.end, (d - C.fold) / (cornerEnd - C.fold))
  return Math.abs(s) <= hipAt(d) ? middle(X, Y) : (s > 0 ? flank.ns : flank.mb)(X, Y)
}

// 南のガラス屋根。隣り合う席でも違う桟の影を、日ざしの表と3Dで同じ断面から作る。
const glassParts = new Set(['roof_truss_ns', 'roof_mid_beam', 'roof_purlin', 'roof_glass_bar',
  'roof_corner_hip', 'roof_corner_rib', 'roof_corner_purlin', 'roof_truss_fold'])
export const glassFrame = (name, points) => glassParts.has(name) && points.every(p => p.x < 0)

const steel = 0x363f43, zinc = 0x9ba1a4, pale = 0xb4babd
export const light = {
  roof_edge_cover: 0x8b939e, roof_edge_gutter: 0x15181a, roof_edge_arm: steel, roof_edge_corner_band: 0x8f9599, roof_deck_metal: 0x23262a, roof_deck_glass: 0xc3dce8, roof_glass_bar: 0x59656c, roof_slope_back: 0x17191b, roof_slope_frame: steel, roof_gap: 0x121416,
  roof_truss_ns: steel, roof_truss_mb: steel, roof_truss_fold: 0x40484d, roof_mid_beam: steel, roof_purlin: steel, roof_back_beam: 0x31383b, roof_corner_hip: steel, roof_corner_rib: steel, roof_corner_purlin: steel,
  mast_ns_head: 0x55585a, mast_main: 0x2f3437, mast_main_base: 0x8b8e8d, mast_back: 0x4c5154, mast_corner: 0x363c40, mast_corner_base: 0x8b8e8d, mast_corner_thin: 0x6b7276,
  roof_corner_view: 0x93a598, roof_corner_window: 0x303e46, roof_corner_beam: 0x5a6165, roof_corner_band: 0xc2c8cb, roof_corner_sill: 0x3c4753, roof_walk_rail: zinc, roof_walk_post: 0x787f82,
  lamp_face: 0xd9d8c8, screen_ne: 0x1c242e, screen_sw: 0x1c242e, screen_ne_case: 0x14171b, screen_sw_case: 0x14171b, screen_trim: 0x909aa3, screen_ne_board: 0x15191f, screen_back: 0x24282b, screen_base: 0x2a2d30
}
export const screens = ['screen_ne', 'screen_sw']
export const clear = ['roof_deck_glass']

// 縁に平行に一周する八角形の、角の並び。r はスタンドの上、d は隅の上の位置。
export function ring(r, d, z) {
  const [X, Y] = [C.sum + d * root - r + out, C.sum + d * root - r]
  return [[r, -Y], [r, Y], [X, r - out], [-X, r - out], [-r, Y], [-r, -Y], [-X, out - r], [X, out - r]].map(([x, y]) => [x, axis + y, z])
}
export const loop = line => pairs([...line, line[0]])

export const mids = line => pairs(line).map(([a, b]) => (a + b) / 2), every = line => [...line, ...mids(line)].sort((a, b) => a - b)
// 点検の通路。inner と outer は床の両側、high は上の桁、posts は吊る縦材の、2本ずつの場所。
export const walkway = { inner: ring(P.r[0], P.d[0], P.low), outer: ring(P.r[1], P.d[1], P.low), high: ring(P.top.r, P.top.d, P.high), posts: [...Object.entries(stands).flatMap(([k, { line }]) => every(line).map(t => P.r.map(r => on(k, t, r)))), ...four.flatMap(q => P.corner_posts.flatMap(s => (s ? sides : [1]).map(e => P.d.map(d => at(q, e * s, d)))))] }
export const lowAt = r => T.lower.at[1] - T.lower.slope * (r - T.lower.at[0]), highAt = r => straight(r) - T.upper.down
export const beneath = ([x, y], v) => [x, y, deckAt(x, y) - v]
export const braces = [
  ...Object.entries(stands).flatMap(([k, { line, nodes }]) => pairs(line).flatMap(([a, b]) => pairs([reach.node, ...nodes]).flatMap((ends, i) => [a, b].map(t => ends.map((r, j) => beneath(on(k, (i + j) % 2 ? (a + b) / 2 : t, r), B.purlin / 2)))))),
  ...four.flatMap(q => { const levels = [0, ...roof.corner_purlins, C.fold]; return sides.flatMap(e => pairs(levels).filter(([a]) => hipAt(a) > 1.5).map(([a, b], i) => [beneath(at(q, i % 2 ? 0 : e * hipAt(a), a), B.purlin / 2), beneath(at(q, i % 2 ? e * hipAt(b) : 0, b), B.purlin / 2)])) })
]
export const knees = Object.entries(stands).flatMap(([k, { line, nodes }]) => line.flatMap(t => mids(line).filter(m => Math.abs(m - t) < 6.5).flatMap(m => [2, 4, 6].map(i => [on(k, t, nodes[i], lowAt(nodes[i])), beneath(on(k, m, nodes[i]), B.mid)]))))

const lamp = (row, from, aim) => ({ at: from, aim, row, power: 1 }), scatter = i => (i * 0.618) % 1 - 0.5
const bays = pairs(T.mb.slice(1, -1)).map(([a, b]) => ({ middle: (a + b) / 2, last: Math.abs(a + b) / 2 > half.ns }))
const rows = [['back', 'b', 1], ['main', 'm', -1]].flatMap(([row, k, way]) => [['high', L.high], ['low', L.low]].flatMap(([key, { r, z }]) => bays.flatMap(({ middle, last }) => (last ? L['end_' + key] : L.middle).map(o => middle + (middle > 0 ? -o : o))).map((t, i) => lamp(row, on(k, t, r, z), [t * 0.85 + scatter(i) * 26, way * (12 - ((i * 0.382) % 1) * 36), 0]))))
const { cage: J } = L, rack = Object.entries(corners).flatMap(([name, q]) => J.z.flatMap((z, i) => J.lit.map((s, j) => lamp(name, at(q, s, J.d - J.deep / 2, z + 0.32), [q[0] * (30 - i * 14 - j * 5), q[1] * (14 - ((i * 4 + j) % 5) * 7), 0]))))
export const lamps = [...rows, ...rack]
// 灯の向き。光の出る方が w、横が r、上が u。
export function facing({ at: p, aim }) {
  const v = aim.map((c, i) => c - p[i]), l = Math.hypot(...v), w = v.map(c => c / l), level = Math.hypot(w[0], w[1]), r = [-w[1] / level, w[0] / level, 0]
  return { w, r, u: [-w[2] * w[0] / level, -w[2] * w[1] / level, level] }
}
// 大型画面の面の上の場所。u はピッチから見て左の端からの長さ、z は高さ、b は裏への長さ。
export const onScreen = Object.fromEntries(['ne', 'sw'].map(key => { const { left: [x0, y0], right: [x1, y1] } = S[key], wide = Math.hypot(x1 - x0, y1 - y0), [ex, ey] = [(x1 - x0) / wide, (y1 - y0) / wide], back = Math.sign(-ey * x0 + ex * y0); return [key, { wide, put: (u, z, b = 0) => [x0 + ex * u - ey * back * b, y0 + ey * u + ex * back * b, z] }] }))

const girders = new Set(['roof_truss_ns', 'roof_truss_mb', 'roof_truss_fold', 'roof_mid_beam', 'roof_purlin', 'roof_back_beam', 'roof_corner_hip', 'roof_corner_rib', 'roof_corner_purlin'])

export function build(add, fine) {
  const face = (name, points, uv) => add(name, points.map(p => p3(...p)), uv)
  const stick = (name, p, q, w, h = w, open = false) => {
    const v = q.map((c, i) => c - p[i]), l = Math.hypot(...v), flat = Math.hypot(v[0], v[1])
    const vertical = flat < l * 1e-3
    const a = vertical ? name === 'roof_truss_ns' ? [0, 1, 0] : [1, 0, 0] : [-v[1] / flat, v[0] / flat, 0]
    const n = [-v[2] * a[1] / l, v[2] * a[0] / l, flat / l]
    const spot = (e, i, j) => e.map((c, k) => c + (a[k] * i * w + n[k] * j * h) / 2)
    const strip = (x, y, r, s, u, t = u) => face(name, [spot(p, x, y), spot(q, x, y), spot(q, r, s), spot(p, r, s)], [0, u, l, u, l, t, 0, t])
    const section = fine && girders.has(name) && (!vertical || w === T.web)
    if (section) {
      const inside = 1 - 2 * T.flange / h
      strip(0, -inside, 0, inside, 0, 1)
      for (const j of sides) {
        strip(-1, j * inside, 1, j * inside, -1)
        for (const i of sides) strip(i, j * inside, i, j, 2)
      }
    } else for (const i of sides) strip(i, -1, i, 1, 0, 1)
    strip(-1, -1, 1, -1, 0)
    if (!open) strip(-1, 1, 1, 1, 1)
  }
  const under = (name, p, q, w, h, down = 0) => stick(name, beneath(p, down + h / 2), beneath(q, down + h / 2), w, h, true), path = (name, line, w, h, open) => { for (const [p, q] of pairs(line)) stick(name, p, q, w, h, open) }
  const crate = (name, put, [u0, u1], [z0, z1], [b0, b1], skip = []) => { const sheet = (key, list, wide, tall) => skip.includes(key) || face(name, list.map(p => put(...p)), [0, 0, wide, 0, wide, tall, 0, tall]), l = u1 - u0, h = z1 - z0, deep = b1 - b0
    sheet('front', [[u0, z0, b0], [u1, z0, b0], [u1, z1, b0], [u0, z1, b0]], l, h); sheet('back', [[u0, z0, b1], [u1, z0, b1], [u1, z1, b1], [u0, z1, b1]], l, h); sheet('left', [[u0, z0, b0], [u0, z0, b1], [u0, z1, b1], [u0, z1, b0]], deep, h); sheet('right', [[u1, z0, b0], [u1, z0, b1], [u1, z1, b1], [u1, z1, b0]], deep, h); sheet('bottom', [[u0, z0, b0], [u1, z0, b0], [u1, z0, b1], [u0, z0, b1]], l, deep); sheet('top', [[u0, z1, b0], [u1, z1, b0], [u1, z1, b1], [u0, z1, b1]], l, deep) }

  const slab = (name, points, along) => face(name, points.map(([x, y]) => beneath([x, y], 0)), points.flatMap(along))
  for (const [k, { half: h }] of Object.entries(stands)) { const name = k === 's' ? 'roof_deck_glass' : 'roof_deck_metal', sheet = (name, a, b) => slab(name, [on(k, -h, a), on(k, h, a), on(k, h, b), on(k, -h, b)], (_, i) => [i === 1 || i === 2 ? h : -h, i > 1 ? b : a]); sheet(name, K.r + 0.1, reach.bend); sheet('roof_slope_back', reach.bend, reach.end) }
  for (const q of four) {
    const glazed = q[0] < 0 ? 'roof_deck_glass' : 'roof_deck_metal', put = ([X, Y]) => [q[0] * X, axis + q[1] * Y], tri = (name, list, along) => slab(name, [...list, list[2]].map(put), along)
    const [a, b, m] = [ns, mb, peak], e = [reach.bend, half.ns], f = [half.mb, reach.bend - out], g = [reach.end, half.ns], h = [half.mb, reach.end - out], limit = C.sum + cornerEnd * root, n = [reach.end, limit - reach.end], o = [limit - reach.end + out, reach.end - out]
    tri(glazed, [a, b, m], ([x, y]) => { const { d, s } = inCorner(Math.abs(x), Math.abs(y - axis)); return [s, d] }); tri(glazed, [a, e, m], ([x, y]) => [y - axis, Math.abs(x)]); tri('roof_deck_metal', [b, f, m], ([x, y]) => [x, Math.abs(y)])
    tri(glazed, [[K.r + 0.1, half.ns], a, [K.r + 0.1, C.sum - K.r - 0.1]], ([x, y]) => [y - axis, Math.abs(x)]); tri('roof_deck_metal', [[half.mb, K.r + 0.1 - out], b, [C.sum - K.r - 0.1 + out, K.r + 0.1 - out]], ([x, y]) => [x, Math.abs(y)])
    const tail = ([x, y]) => { const { d, s } = inCorner(Math.abs(x), Math.abs(y - axis)); return [s, d] }, low = p => [...put(p), D.end], top = p => [...put(p), p === m ? D.peak : D.bend]
    for (const [p, q2, r, s] of [[top(e), top(m), low([(n[0] + o[0]) / 2, (n[1] + o[1]) / 2]), low(n)], [top(m), top(f), low(o), low([(n[0] + o[0]) / 2, (n[1] + o[1]) / 2])], [top(e), low(g), low(n), low(n)], [top(f), low(h), low(o), low(o)]]) face('roof_slope_back', [p, q2, r, s], [p, q2, r, s].flatMap(tail))
    for (const [p, r] of [[g, n], [n, o], [o, h]]) face('roof_gap', [[...put(p), W.sill - 2], [...put(r), W.sill - 2], [...put(r), D.end + 0.05], [...put(p), D.end + 0.05]])
  }
  for (const [k, { half: h }] of Object.entries(stands)) face('roof_gap', [on(k, -h, reach.end, W.sill - 2), on(k, h, reach.end, W.sill - 2), on(k, h, reach.end, D.end + 0.05), on(k, -h, reach.end, D.end + 0.05)])

  const lip = (r, z) => ring(K.r + r, K.d + r, z), wrap = (name, profile) => { for (const [[r, z], [e, h]] of pairs(profile)) { const [a, b] = [lip(r, z), lip(e, h)]; let u = 0; for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, l = Math.hypot(a[j][0] - a[i][0], a[j][1] - a[i][1]); face(name, [a[i], a[j], b[j], b[i]], [-l / 2, z - K.top + K.tall, l / 2, z - K.top + K.tall, l / 2, h - K.top + K.tall, -l / 2, h - K.top + K.tall]); u += l } } }
  const foot = K.top - K.tall; wrap('roof_edge_cover', [[0.3, foot + 0.03], [0.04, foot], [-0.03, foot + 0.2], [-0.03, K.top - 0.2], [0.05, K.top], [0.5, K.top]])
  for (const [p, q] of loop(ring(K.r + 0.42, K.d + 0.42, foot - 0.02))) stick('roof_edge_gutter', p, q, 0.13, 0.13, true)
  for (const [k, { line }] of Object.entries(stands)) for (const t of every(line)) for (const e of sides) { const [p, v] = [on(k, t + e * 0.06, reach.node), on(k, t + e * 0.06, K.r + 0.25)]; face('roof_edge_arm', [beneath(p, K.arm.root), beneath(v, K.arm.tip), beneath(v, 0), beneath(p, 0)], [0, 0, 1.6, 0, 1.6, 1, 0, 1]); if (e > 0) face('roof_edge_arm', [beneath(on(k, t - 0.08, reach.node), K.arm.root), beneath(on(k, t - 0.08, K.r + 0.25), K.arm.tip), beneath(on(k, t + 0.08, K.r + 0.25), K.arm.tip), beneath(on(k, t + 0.08, reach.node), K.arm.root)], [0, 0, 1.6, 0, 1.6, 0, 0, 0]) }
  const fold0 = (K.r - across[0] - (C.sum - K.r) + across[1]) / root
  for (const q of four) face('roof_edge_corner_band', [[-fold0, K.band.low], [fold0, K.band.low], [fold0, foot], [-fold0, foot]].map(([s, z]) => at(q, s, K.d + 0.18, z)), [-fold0, 0, fold0, 0, fold0, 1, -fold0, 1])

  for (const [k, { half: h, line, nodes }] of Object.entries(stands)) {
    const name = k === 'n' || k === 's' ? 'roof_truss_ns' : 'roof_truss_mb'
    for (const t of line) {
      const high = r => on(k, t, r, highAt(r)), low = r => on(k, t, r, lowAt(r)), first = nodes[0]
      stick(name, high(reach.node - 0.1), high(reach.bend), T.upper.wide, T.upper.tall, true); stick(name, low(first - 0.15), low(reach.bend + 0.3), T.lower.wide, T.lower.tall); stick(name, low(first), high(reach.node + 0.15), T.web * 1.1)
      for (const [i, r] of nodes.entries()) { stick(name, low(r), high(r), T.web); if (k === 's' && i < nodes.length - 1) stick(name, low(r), high(nodes[i + 1]), T.web) }
    }
    for (const t of mids(line)) under('roof_mid_beam', on(k, t, reach.node), on(k, t, reach.bend), 0.2, B.mid)
    for (const r of [reach.node, ...nodes]) under('roof_purlin', on(k, -h, r), on(k, h, r), 0.2, B.purlin)
    stick('roof_back_beam', on(k, -h, B.back.r, B.back.z), on(k, h, B.back.r, B.back.z), 0.3, B.back.tall)
    if (fine) {
      const { rows, end, depth } = B.slope
      const atSlope = (t, row) => beneath(on(k, t, reach.bend + reachEnd * row), depth)
      for (const row of rows) stick('roof_slope_frame', atSlope(-h, row), atSlope(h, row), B.brace, row === rows[1] ? 2 * B.brace : B.brace)
      for (const [a, b] of pairs(line)) {
        const t = (a + b) / 2
        for (const [s0, s1] of [[a, b], [b, a], [t, t]]) stick('roof_slope_frame', atSlope(s0, 0), atSlope(s1, end), B.brace, depth)
      }
    }
  }
  { const bar = (p, q) => { const lift = v => [v[0], v[1], deckAt(...v) + 0.02]; stick('roof_glass_bar', lift(p), lift(q), fine ? G.bar : G.bar * 2.5, G.deep, true) }, twin = (t, make) => { for (const e of fine ? [-G.gap, 0, G.gap] : [0]) bar(...make(t + e)) }, rises = pairs([K.r + 0.2, reach.node, ...stands.s.nodes]).slice(1).map(([a, b]) => (a + b) / 2)
    for (let i = -Math.floor(half.ns / G.across); i <= half.ns / G.across; i++) twin(i * G.across, t => [on('s', t, K.r + 0.2), on('s', t, reach.bend)])
    if (fine) for (const r of rises.flatMap(r => [r - 0.1, r + 0.1])) bar(on('s', -half.ns, r), on('s', half.ns, r))
    for (const q of [corners.se, corners.sw]) {
      for (let i = -4; i <= 4; i++) { const s = i * G.across, e = C.fold * (1 - Math.abs(s) / C.hip); if (e > 0.5) twin(s, s => [at(q, s, 0.1), at(q, s, e)]) }
      for (let t = half.ns + G.across; t < peak[1] - 0.5; t += G.across) twin(t, t => [on('s', q[1] * t, Math.max(K.r + 0.2, reach.node + (t - half.ns) * (peak[0] - reach.node) / (peak[1] - half.ns))), on('s', q[1] * t, C.sum + C.fold * root - t)])
      if (fine) for (const [a, b] of pairs([0, ...roof.corner_purlins])) for (const e of [-0.1, 0.1]) { const d = (a + b) / 2 + e; bar(at(q, -hipAt(d), d), at(q, hipAt(d), d)) }
      if (fine) for (const r of rises.slice(1).flatMap(r => [r - 0.1, r + 0.1])) { const deep = peak[1] - half.ns, t = half.ns + deep * Math.min((r - reach.node) / (peak[0] - reach.node), (reach.bend - r) / (reach.bend - peak[0])); if (t > half.ns + 0.3) bar(on('s', q[1] * half.ns, r), on('s', q[1] * t, r)) }
    } }

  for (const q of four) {
    const hang = (name, a, b, w, h) => under(name, at(q, ...a), at(q, ...b), w, h)
    for (const e of sides) hang('roof_corner_hip', [e * C.hip, 0], [0, C.fold], 0.3, 0.6)
    for (const s of roof.corner_ribs) for (const e of s ? sides : [1]) hang('roof_corner_rib', [e * s, Math.max(0, s - C.hip)], [e * s, C.fold], s ? 0.3 : 0.2, s ? 0.7 : 0.3)
    for (const [i, d] of [0, ...roof.corner_purlins].entries()) { const s = hipAt(d); hang('roof_corner_purlin', [-s, d], [s, d], 0.2, B.purlin); if (i) for (const k of sides) { const r = stands[k < 0 ? q[1] > 0 ? 'b' : 'm' : q[0] > 0 ? 'n' : 's'].nodes[i - 1], end = k > 0 ? [q[0] * r, axis + q[1] * half.ns] : [q[0] * half.mb, axis + q[1] * (r - out)]; under('roof_corner_purlin', at(q, k * s, d), end, 0.2, B.purlin) } }
    const high = s => at(q, s, C.fold, foldTop(s) - 0.22), low = s => at(q, s, C.fold, fold.low), name = 'roof_truss_fold', { nodes: list } = fold
    path(name, [list[0], 0, list.at(-1)].map(high), 0.35, fold.tall, true); stick(name, low(list[0]), low(list.at(-1)), 0.35, fold.tall)
    for (const s of list) stick(name, low(s), high(s), T.web)
    for (const [a, b] of pairs(list)) stick(name, a < 0 ? high(a) : low(a), a < 0 ? low(b) : high(b), T.web)
    for (const s of M.corner.s) { const [top, base] = [at(q, s, M.corner.d, M.corner.top), at(q, s, M.corner.d, floorOf.corner)], [size, tall] = M.corner.base, square = (name, [z0, z1], w) => crate(name, (u, z, b) => at(q, s + u, M.corner.d + b, z), [-w / 2, w / 2], [z0, z1], [-w / 2, w / 2], ['back', 'bottom']); square('mast_corner', [base[2] + tall, top[2]], M.corner.wide); square('mast_corner_base', [base[2], base[2] + tall], size); stick(name, at(q, s, C.fold, fold.low), up(top, -0.1), 0.3) }
    if (fine) for (const e of sides) stick(name, low(0), at(q, e * 1.6, C.fold, mix(fold.low, foldTop(0), 0.35)), 0.5, 0.3)
  }

  for (const [k, top] of [['n', M.head.north], ['s', M.head.south]]) for (const t of T.ns) { const [r0, r1] = M.head.r, put = (u, z, b) => on(k, t + u, r0 + b, z); crate('mast_ns_head', put, [-M.head.wide / 2, M.head.wide / 2], [M.head.low, top], [0, r1 - r0], ['bottom']); stick('roof_truss_ns', on(k, t, (r0 + r1) / 2, top), on(k, t, (r0 + r1) / 2, lowAt(r1)), 0.5) }
  for (const x of T.mb) {
    const y = M.main.y, [size, tall] = M.main.base; stick('mast_main', [x, y, M.main.floor], [x, y, lowAt(axis - y + out) - T.lower.tall / 2], M.main.wide); if (Math.abs(x) < half.mb - 1) stick('mast_main_base', [x, y, M.main.floor], [x, y, M.main.floor + tall], size)
    stick('mast_back', [x, M.back.y, M.back.low], [x, M.back.y, lowAt(M.back.y - axis + out) - T.lower.tall / 2], M.back.wide)
  }

  for (const q of four) {
    const far = q[1] < 0 ? -W.reach - W.wing : -W.reach, spans = pairs(q[1] < 0 ? [far, -W.reach, W.reach] : [far, W.reach]), put = (s, d, z) => { const [x, y] = at(q, Math.max(s, -W.reach), d, z); return [x + q[0] * Math.min(0, s + W.reach), y, z] }
    const wall = (name, [z0, z1], d = W.d) => { for (const [a, b] of spans) face(name, [put(a, d, z0), put(b, d, z0), put(b, d, z1), put(a, d, z1)], [a, 0, b, 0, b, 1, a, 1]) }, rod = (name, [z0, z1], d, w) => { for (const [a, b] of spans) stick(name, put(a, d, (z0 + z1) / 2), put(b, d, (z0 + z1) / 2), w, z1 - z0) }
    wall('roof_corner_view', [W.low, W.high], W.d + 0.08)
    wall('roof_corner_sill', [W.sill, W.low], W.d - 0.02); wall('roof_corner_sill', [W.sill - 0.7, W.sill], W.d); wall('roof_corner_band', W.band, W.d); rod('roof_corner_beam', W.beam, W.d - 0.1, 0.3); rod('roof_corner_beam', W.cap, W.d - 0.1, 0.3)
    wall('roof_gap', [W.cap[1], 23], W.d + 0.02)
    if (fine) { rod('roof_corner_window', [W.low - 0.05, W.low + 0.07], W.d - 0.06, 0.3); rod('roof_corner_window', [W.high - 0.1, W.high], W.d, 0.12); const each = (gap, make) => { for (let i = Math.ceil(far / gap); i <= W.reach / gap; i++) make(i) }, bar = (s, w, [z0, z1], d, deep) => crate('roof_corner_window', (u, z, b) => put(s + u, d + b, z), [-w / 2, w / 2], [z0, z1], [0, deep], ['back', 'bottom', 'top']); each(W.bar / 2, i => bar(i * W.bar / 2, i % 2 ? W.thin : W.thick, [W.low, W.high], W.d - (i % 2 ? 0.03 : W.thick), i % 2 ? 0.03 : W.thick)); each(W.post, i => { for (const e of i % 3 ? [0] : [-0.42, 0.42]) bar(i * W.post + e, 0.14, W.band, W.d - 0.22, 0.14) }) }
    for (const s of M.corner.s) stick('mast_corner_thin', at(q, s, W.d - 0.3, W.low), at(q, s, W.d - 0.3, W.high), M.thin)
  }

  const { inner, outer, high, posts } = walkway, rail = ([p, q]) => stick('roof_walk_rail', p, q, 0.15, 0.2)
  for (const line of [inner, outer]) loop(line).forEach(rail)
  loop(high).filter((_, i) => i !== 2 && i !== 6).forEach(rail); for (const k of ['b', 'm']) rail([-1, 1].map(e => on(k, e * P.lamp_beam.half, P.lamp_beam.r, P.lamp_beam.z)))
  if (!fine) for (const [i, p] of inner.entries()) { const j = (i + 1) % 8; face('roof_walk_post', [p, inner[j], outer[j], outer[i]]) }
  for (const pair of posts) for (const [x, y] of fine ? pair : pair.slice(0, 1)) stick('roof_walk_post', [x, y, P.low], beneath([x, y], 0.1), 0.15)

  for (const one of lamps) { const { w, r, u } = facing(one), [wide, tall] = L.size, put = (a, b) => one.at.map((c, i) => c + r[i] * a + u[i] * b + w[i] * 0.02); for (const [b, h] of fine ? [[-tall / 4, tall / 4 - 0.02], [tall / 4, tall / 4 - 0.02]] : [[0, tall / 2]]) face('lamp_face', [put(-wide / 2, b - h), put(wide / 2, b - h), put(wide / 2, b + h), put(-wide / 2, b + h)]) }

  for (const key of ['ne', 'sw']) {
    const { wide, put } = onScreen[key], { z: [z0, z1], clock } = S[key], left = -clock, rim = S.rim, [deep, rear] = S.deep, box = `screen_${key}_case`
    face(`screen_${key}`, [put(0, z0, -0.02), put(wide, z0, -0.02), put(wide, z1, -0.02), put(0, z1, -0.02)])
    if (clock) face('screen_ne_board', [put(left, z0, -0.01), put(0, z0, -0.01), put(0, z1, -0.01), put(left, z1, -0.01)], [0, 0, clock, 0, clock, z1 - z0, 0, z1 - z0])
    crate(box, put, [left, wide], [S.case_low, z1], [0, 0.35]); crate('screen_trim', put, [left - 0.04, wide + rim], [z1, z1 + rim], [-0.05, 0.4]); crate('screen_trim', put, [wide, wide + rim], [S.case_low, z1], [-0.05, 0.4])
    const columns = key === 'ne' ? 6 : 5, ends = [left + 0.6, wide - 0.6], back = 0.35 + deep, list = range(columns, i => mix(...ends, i / (columns - 1)))
    for (const u of list) for (const [b, tall] of [[0.55, z1], [back, z1 - 0.4]]) stick('screen_back', put(u, S.case_low - 1.2, b), put(u, tall, b), 0.2)
    for (const z of [z0 + 0.1, (z0 + z1) / 2]) { face('screen_back', [put(...[ends[0], z, 0.5]), put(ends[1], z, 0.5), put(ends[1], z, back + rear), put(ends[0], z, back + rear)]); stick('screen_back', put(ends[0], z, back), put(ends[1], z, back), 0.15, 0.2) }
    crate('screen_base', put, [left + 0.2, wide - 0.2], [S.case_low - 1.1, S.case_low - 0.25], [0.25, 0.7], ['bottom'])
    for (const u of list) stick('screen_base', put(u, S.case_low - 0.3, 0.45), put(u, S.case_low, 0.45), 0.25)
  }
  if (!fine) for (const [p, q] of braces) stick('roof_mid_beam', p, q, B.brace * 1.8, B.brace * 1.8, true)
}
