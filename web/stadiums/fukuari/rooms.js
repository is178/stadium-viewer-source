import { d, decks, rowLine, stadium } from './geometry.js'
import { locate, onDeck, spot } from './pen.js'

const R = stadium.shell.rooms, L = R.lines, B = R.box, main = decks.main
const P = ([x, y, z]) => ({ x, y, z }), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), sub = (a, b) => a.map((v, i) => v - b[i])
const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l) }, step = (p, n, s) => p.map((v, i) => v + n[i] * s)
const quad = (add, name, a, b, c, e, uv) => add(name, [a, b, c, e].map(P), uv)
const box = (add, name, [x0, x1], [y0, y1], [z0, z1], skip = ['bottom']) => {
  const f = (key, ps, a, b) => skip.includes(key) || quad(add, name, ...ps, [a, 0, b, 0, b, 1, a, 1])
  f('low_y', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], x0, x1); f('high_y', [[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], x0, x1)
  f('low_x', [[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], y0, y1); f('high_x', [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], y0, y1)
  f('top', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], x0, x1); f('bottom', [[x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]], x0, x1)
}

export const light = {
  main_rooms: 0xc9cbc9, main_rooms_end: 0xc6c8c6, main_rooms_glass: 0x9fb0b2, main_rooms_glass_teal: 0xc0d4d2, main_rooms_glass_pale: 0xc4d6d5, main_rooms_glass_deep: 0xb5c4c4, main_rooms_inside: 0x2e3236, main_rooms_inside_lit: 0xe0e3e1, main_rooms_body: 0x9b9fa3, main_rooms_lower: 0xbfc1bd, main_rooms_ceiling: 0x8e9295, main_rooms_eave: 0xb9bcbe,
  main_press: 0xc9c6bf, main_bench: 0xaeb3b7, main_bench_north: 0xaeb3b7, main_bench_roof: 0x8a969d, main_bench_sign: 0x15171a, main_bench_floor: 0x4d5a52,
  main_tunnel_inside: 0x1a1b1d,
  apron: 0x8b9b83, corner_apron: 0x8b9b83, pitch_lawn_margin: 0x4f7a34, apron_mat: 0x2f6c45, pitch_grass_edge: 0x8b9b83,
  pitch_boards: 0x1b1d22, pitch_boards_back: 0x6f7275, pitch_boards_frame: 0x55585b, pitch_boards_goal: 0x1b1d22, pitch_boards_goal_back: 0xe2e1db, pitch_boards_goal_frame: 0xd7b22c, pitch_boards_main: 0x1b1d22, pitch_boards_main_back: 0xe2e1db, pitch_boards_main_frame: 0xd7b22c,
  main_wheelchair: 0xc6c8ca, main_wheelchair_sign: 0xe9efe6, north_front_tables: 0xd9d9d6,
  outside_chimneys: 0xe6e3dc, outside_chimneys_band: 0xb5443a, outside_buildings: 0xa4a8a9, outside_tank: 0xb9c4bb, outside_trees: 0x3c4a2e
}
export const clear = ['main_rooms_glass', 'main_bench_roof']
export const ground = ['apron', 'pitch_lawn_margin', 'apron_mat', 'pitch_grass_edge']

// メインの2階の後ろの箱。前の面は、線の上の縁（高い点）と下の縁（低い点）を、x の割合でつなぐ。
const points = Object.values(L.main_rooms).flat(2), edge = high => [...new Map(points.filter(p => p[2] > 15.2 === high).map(p => [p[0].toFixed(2), p])).values()].sort((a, b) => a[0] - b[0])
const top = edge(true), low = edge(false)
const onLine = (line, t) => {
  const x = line[0][0] + (line.at(-1)[0] - line[0][0]) * t, k = Math.min(line.length - 2, Math.max(0, line.findIndex((p, i) => i && p[0] >= x) - 1))
  return mix(line[k], line[k + 1], (x - line[k][0]) / (line[k + 1][0] - line[k][0]))
}
export const face = (t, z) => { const a = onLine(low, t), b = onLine(top, t); return mix(a, b, (z - a[2]) / (b[2] - a[2])) }
const length = Math.hypot(...sub(top.at(-1), top[0]).slice(0, 2))
export const out = t => { const a = face(Math.max(0, t - 0.01), 15), b = face(Math.min(1, t + 0.01), 15), [x, y] = unit(sub(b, a).slice(0, 2)); return [-y, x, 0] }
export const ends = [B.end / length, 1 - B.end / length]
export const bays = B.mullions ? [ends[0], ...B.mullions.map(([s]) => s / length), ends[1]] : Array.from({ length: B.bays + 1 }, (_, i) => ends[0] + (ends[1] - ends[0]) * i / B.bays)
export const widths = B.mullions ? [0.09, ...B.mullions.map(([, w]) => w), 0.09] : bays.map(() => 0.09)
export { length }
const row17 = rowLine(17, 'main'), behind = row17.at + 0.19 + B.behind_row17, bend = rowLine(18, 'main').at - 0.75
const uAt = t => locate(main, P(face(t, 15))).u, flat = (u, s, z) => { const p = spot(main, u, s, z); return [p.x, p.y, z] }
// 箱の後ろの部分は、18列から後ろの席の内の縁（side）より内に収める。台の壁（podium）はその少し内から。
const clampU = u => Math.max(-B.side, Math.min(B.side, u)), backAt = (t, z) => flat(clampU(uAt(t)), B.back, z)
const spans = list => list.slice(1).map((t, i) => [list[i], t])

// 屋上の高さは、屋上の手すりの線（main_rooms_top）の下の端。手すりは rooms-fine.js で線から 1 m 下に足を置く。手すりの線が前の面の上の縁より高く奥にあれば、その線から後ろを一段高くする。
const RAIL = 1, railLine = Object.values(L.main_rooms_top ?? {}).flat(2), railHigh = railLine.length ? railLine.reduce((sum, p) => sum + p[2], 0) / railLine.length - RAIL : B.roof
const railS = railLine.length ? railLine.reduce((sum, p) => sum + locate(main, P(p)).s, 0) / railLine.length : B.back, edgeAt = t => onLine(top, t)[2]
function rooms(add) {
  const [g0, g1] = B.glass, r = -B.recess, deep = -B.inside, at = (t, n, z, s) => step(face(t, z), n, s), roof = Math.max(...top.map(p => p[2]))
  const [L0, L1] = B.band ?? [g0 - 0.16, g0], LIP = B.lip ?? 0.14
  for (const [k, [a, b]] of spans([0, ...bays, 1]).entries()) {
    const uv = [a * length, 0, b * length, 0, b * length, 1, a * length, 1], na = out(a), nb = out(b)
    const lip = (t, n, z, s) => step(face(t, z), n, s)
    quad(add, 'main_rooms_eave', lip(a, na, L0, LIP), lip(b, nb, L0, LIP), lip(b, nb, L1, LIP), lip(a, na, L1, LIP))
    quad(add, 'main_rooms_eave', lip(a, na, L1, LIP), lip(b, nb, L1, LIP), face(b, L1), face(a, L1))
    quad(add, 'main_rooms_eave', face(a, L0), face(b, L0), lip(b, nb, L0, LIP), lip(a, na, L0, LIP))
    if (a < ends[0] || b > ends[1]) { quad(add, 'main_rooms', onLine(low, a), onLine(low, b), onLine(top, b), onLine(top, a), uv); continue }
    quad(add, 'main_rooms', onLine(low, a), onLine(low, b), face(b, g0), face(a, g0), uv)
    quad(add, 'main_rooms', face(a, g1), face(b, g1), onLine(top, b), onLine(top, a), uv)
    const look = B.rooms?.[k - 1] ?? 'd'
    quad(add, 'main_rooms', at(a, na, g0, r), at(b, nb, g0, r), face(b, g0), face(a, g0))
    quad(add, 'main_rooms', face(a, g1), face(b, g1), at(b, nb, g1, r), at(a, na, g1, r))
    const glass = { t: 'main_rooms_glass_teal', p: 'main_rooms_glass_pale', q: 'main_rooms_glass_deep' }[look] ?? 'main_rooms_glass'
    quad(add, glass, at(a, na, g0, r), at(b, nb, g0, r), at(b, nb, g1, r), at(a, na, g1, r), uv)
    quad(add, look === 'l' ? 'main_rooms_inside_lit' : 'main_rooms_inside', at(b, nb, B.floor, deep), at(a, na, B.floor, deep), at(a, na, g1 + 0.3, deep), at(b, nb, g1 + 0.3, deep))
    quad(add, 'main_rooms_inside', at(a, na, B.floor, r), at(b, nb, B.floor, r), at(b, nb, B.floor, deep), at(a, na, B.floor, deep))
    quad(add, 'main_rooms_inside', at(a, na, g1 + 0.3, deep), at(b, nb, g1 + 0.3, deep), at(b, nb, g1 + 0.3, r), at(a, na, g1 + 0.3, r))
    quad(add, 'main_press', at(a, na, B.desk, r - 0.05), at(b, nb, B.desk, r - 0.05), at(b, nb, B.desk, r - 0.65), at(a, na, B.desk, r - 0.65))
    quad(add, 'main_press', at(b, nb, B.floor, r - 0.65), at(a, na, B.floor, r - 0.65), at(a, na, B.desk, r - 0.65), at(b, nb, B.desk, r - 0.65))
  }
  // 窓の両端の奥行きの面。窓の中央を向かせる（南の端は点の順を逆にする）。
  for (const t of ends) { const n = out(t), pts = [face(t, g0), at(t, n, g0, r), at(t, n, g1, r), face(t, g1)]; quad(add, 'main_rooms', ...pts); quad(add, 'main_rooms', ...[...pts].reverse()) }
  // 屋根と庇、下のダウンライトの天井（13〜17列の後ろの席の上に張り出す）、17列の後ろの台の壁、後ろ、両端。
  const body = [0, ...Array.from({ length: 13 }, (_, i) => (i + 0.5) / 13), 1], ceiling = (t, z) => flat(clampU(uAt(t)), behind, z)
  for (const [a, b] of spans(body)) {
    const na = out(a), nb = out(b), [za, zb] = [edgeAt(a), edgeAt(b)], hang = (t, n, z) => at(t, n, z, B.eave), raised = railHigh > roof + 0.05 && railS < B.back
    const railAt = (t, z) => flat(clampU(uAt(t)), railS, z)
    if (raised) { quad(add, 'main_rooms_body', face(a, za), face(b, zb), railAt(b, zb), railAt(a, za)); quad(add, 'main_rooms_body', railAt(a, za), railAt(b, zb), railAt(b, railHigh), railAt(a, railHigh)); quad(add, 'main_rooms_body', railAt(a, railHigh), railAt(b, railHigh), backAt(b, railHigh), backAt(a, railHigh)) }
    else quad(add, 'main_rooms_body', face(a, za), face(b, zb), backAt(b, za), backAt(a, za))
    quad(add, 'main_rooms_eave', hang(a, na, za), hang(b, nb, zb), face(b, zb), face(a, za))
    quad(add, 'main_rooms_eave', hang(a, na, za - 0.25), hang(b, nb, zb - 0.25), hang(b, nb, zb), hang(a, na, za))
    quad(add, 'main_rooms_eave', face(a, za - 0.25), face(b, zb - 0.25), hang(b, nb, zb - 0.25), hang(a, na, za - 0.25))
    const pa = onLine(low, a), pb = onLine(low, b), sa = a * length, sb = b * length
    quad(add, 'main_rooms_ceiling', ceiling(a, pa[2]), ceiling(b, pb[2]), pb, pa, [sa, B.back, sb, B.back, sb, 0, sa, 0])
  }
  const draw = onDeck(add, main), z0 = row17.floor, zc = onLine(low, 0.5)[2], P0 = B.podium, S = B.side, high = Math.max(roof, railHigh)
  draw.band('main_rooms_lower', [behind, z0], [behind, zc], -P0, P0)
  draw.band('main_rooms_body', [B.back, z0], [B.back, high], -P0, P0)
  // 端の縦の面は、北（k が 1）を南の鏡にするため点の順を逆にする（同じ順では北が内向きになった）。
  const fin = (k, u, pts) => { draw.fin('main_rooms_body', u, pts); draw.fin('main_rooms_body', u, [...pts].reverse()) }   // 表と裏
  if (high > roof + 0.05) for (const k of [-1, 1]) fin(k, k * S, [[railS, roof], [B.back, roof], [B.back, high], [railS, high]])
  const both = (name, pts, uv) => { quad(add, name, ...pts, uv); quad(add, name, ...[...pts].reverse(), uv && [6, 7, 4, 5, 2, 3, 0, 1].map(i => uv[i])) }
  const south = (f, b0, zc) => {
    const W = B.south, y1 = W.back + W.round, backY = b0[1]
    const arc = Array.from({ length: 7 }, (_, i) => { const a = Math.PI + Math.PI / 2 * i / 6; return [W.x + W.round + W.round * Math.cos(a), y1 + W.round * Math.sin(a)] })
    const front = [[f[0], f[1]], [W.x, W.y0], [W.x, backY]], rear = [[W.x, backY], ...arc, [W.east, W.back], [W.east, backY]]
    let run = 0
    for (const [line, top] of [[front, roof], [rear, W.top]]) for (const [a, b] of spans(line)) {
      const w = Math.hypot(b[0] - a[0], b[1] - a[1]), h = top - zc
      both('main_rooms_end', [[...a, zc], [...b, zc], [...b, top], [...a, top]], [run, 0, run + w, 0, run + w, h, run, h]); run += w
    }
    both('main_rooms_end', [[W.x, backY, W.top], [b0[0], backY, W.top], [b0[0], backY, roof], [W.x, backY, roof]])
    for (const z of [zc - 0.03, roof + 0.02]) both('main_rooms_body', [[f[0], f[1], z], [W.x, W.y0, z], [W.x, backY, z], [b0[0], b0[1], z]])
    const mid = [(W.x + W.east) / 2, (backY + W.back) / 2, W.top]
    for (const [a, b] of spans([...rear, rear[0]])) both('main_rooms_body', [[...a, W.top], [...b, W.top], mid, mid])

    const wrap = (name, wall, z0, z1, e) => {
      const c = face(0, z1), line = [[c[0], c[1]], ...wall.slice(1)], n0 = out(0),   // 前の面は斜めなので、角は断面の高さでの前の面の端から始める
            nrm = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / d, -(q[0] - p[0]) / d] }
      const ns = spans(line).map(([p, q]) => nrm(p, q)), miter = (m, n) => { const k = e / (1 + m[0] * n[0] + m[1] * n[1]); return [(m[0] + n[0]) * k, (m[1] + n[1]) * k] }
      const offs = [[n0[0] * e, n0[1] * e], miter(n0, ns[0]), ...ns.slice(1).map((n, i) => miter(ns[i], n)), [ns.at(-1)[0] * e, ns.at(-1)[1] * e]], pts = [line[0], ...line]
      for (let i = 0; i + 1 < pts.length; i++) {
        const [p, q, o, w] = [pts[i], pts[i + 1], offs[i], offs[i + 1]], P = (v, d, z) => [v[0] + d[0], v[1] + d[1], z], Z = [0, 0]
        both(name, [P(p, o, z0), P(q, w, z0), P(q, w, z1), P(p, o, z1)]); both(name, [P(p, Z, z1), P(q, Z, z1), P(q, w, z1), P(p, o, z1)]); both(name, [P(p, Z, z0), P(q, Z, z0), P(q, w, z0), P(p, o, z0)])
      }
      const [p, o] = [pts.at(-1), offs.at(-1)]; both(name, [[...p, z0], [p[0] + o[0], p[1] + o[1], z0], [p[0] + o[0], p[1] + o[1], z1], [...p, z1]])
    }
    const [L0, L1] = B.band ?? [B.glass[0] - 0.16, B.glass[0]], za = edgeAt(0)
    wrap('main_rooms_eave', [...front, ...rear.slice(1, -1)], L0, L1, B.lip ?? 0.14)
    wrap('main_rooms_eave', front, za - 0.25, za, B.eave)
  }
  for (const k of [-1, 1]) {
    const [u0, u1] = k < 0 ? [-S, -P0] : [P0, S]
    draw.band('main_rooms_body', [B.back, zc - 0.03], [B.back, high], u0, u1)   // 台の上の面は席の踏み面と同じ高さで重なるので 3 cm 下
    draw.band('main_rooms_body', [behind, zc - 0.03], [B.back, zc - 0.03], u0, u1)
    fin(k, k * P0, [[behind, z0], [B.back, z0], [B.back, zc], [behind, zc]])
    const t = k < 0 ? 0 : 1, f = face(t, zc), { u: uc, s: sc } = locate(main, P(f)), corner = [[uc, sc], [uc, bend], [k * S, bend], [k * S, B.back]]
    const face4 = (name, pts, uv) => { quad(add, name, ...pts, uv); quad(add, name, ...[...pts].reverse(), uv && [6, 7, 4, 5, 2, 3, 0, 1].map(i => uv[i])) }
    const SW = B.south
    if (k < 0 && SW) { south(f, backAt(t, zc), zc); continue }
    let along = 0
    for (const [[ua, s1], [ub, s2]] of spans(corner)) {
      const a = flat(ua, s1, zc), b = flat(ub, s2, zc), w = Math.hypot(b[0] - a[0], b[1] - a[1]), h = roof - zc
      face4('main_rooms_end', [a, b, flat(ub, s2, roof), flat(ua, s1, roof)], [along, 0, along + w, 0, along + w, h, along, h]); along += w
    }
    for (const z of [zc - 0.03, roof + 0.02]) { const cap = [flat(uc, sc, z), flat(uc, bend, z), flat(k * S, bend, z), backAt(t, z)];   // 下のふたは 3 cm 下、上のふたは 2 cm 上（席の踏み面・天井、上げた屋根と同じ高さで重なる）
      quad(add, 'main_rooms_body', ...cap); quad(add, 'main_rooms_body', ...[...cap].reverse()) }
  }
}

// ベンチ。線は、透明な屋根のピッチ側の前の上の縁（間の点）と、両端の縦の角（最初と最後の点が下の端）。後ろは前の壁まで。
export const benches = [...Object.values(L.main_bench).map(([corners]) => corners), ...(L.main_bench.north ? [] : [R.bench.north])].map((corners, k, all) => {
  const line = corners[0][0] < corners.at(-1)[0] ? corners : [...corners].reverse(), lb = line[0], rb = line.at(-1), tops = line.slice(1, -1), y = Math.max(...line.map(p => p[1]))
  return { lb, rb, tops, y, x0: lb[0], x1: rb[0], rear: Math.max(spot(main, (lb[0] + rb[0]) / 2, 0, 0).y + R.bench.rear_gap, y - R.bench.depth), floor: R.bench.floor, frame: !L.main_bench.north && k === all.length - 1 ? 'main_bench_north' : 'main_bench' }
})
export const mats = [...benches.map(({ x0, x1, y }) => [x0 - 1, x1 + 1, y - 3.7, y]), ...R.mats]
export const hoodOf = ({ y, rear, floor }, p) => R.bench.hood.map(([k, dz], i, all) => [p[0], y - (y - rear) * k, i === all.length - 1 ? floor : p[2] + dz])
function bench(add, fine) {
  const T = 0.08, back = p => [p[0], p[1] - T, p[2]]
  for (const b of benches) {
    const { lb, rb, tops, y, x0, x1, rear, frame, floor } = b, lt = tops[0], rt = tops.at(-1)
    for (const [p, q] of spans(tops)) { quad(add, frame, [p[0], p[1], p[2] - T], [q[0], q[1], q[2] - T], q, p); quad(add, frame, p, q, back(q), back(p)) }
    for (const [p, q, w] of [[lb, lt, [T, 0, 0]], [rb, rt, [-T, 0, 0]]]) {
      const foot = [p[0], p[1], floor]
      quad(add, frame, foot, step(foot, w, 1), step(q, w, 1), q)
      quad(add, frame, step(foot, w, 1), step(back(foot), w, 1), step(back(q), w, 1), step(q, w, 1))
    }
    if (fine) {
      // 透ける板の式は、u.x の 1.5 ごとに明るい筋を引く。筋を骨（約 1.2 m おき）に重ね、上の縁の筋（u.y が 1 の所）は出さない。
      const gap = (x1 - x0) / Math.max(2, Math.round((x1 - x0) / R.bench.rib)), u = x => (x - x0) / gap * 1.5 + 0.75, uv = (p, q) => [u(p[0]), 0.5, u(q[0]), 0.5, u(q[0]), 0.5, u(p[0]), 0.5]
      for (const [p, q] of spans(tops)) { const hp = hoodOf(b, p), hq = hoodOf(b, q); for (const [i, j] of spans(hp.map((_, i) => i))) quad(add, 'main_bench_roof', hp[i], hq[i], hq[j], hp[j], uv(p, q)) }
      for (const p of [lt, rt]) { const h = hoodOf(b, p); for (const [m, n] of spans(h)) quad(add, 'main_bench_roof', [p[0], m[1], floor], [p[0], n[1], floor], n, m, [0, 0.5, 0, 0.5, 0, 0.5, 0, 0.5]) }
    }
    // 正面の上の黒い細長い看板（字は描かない）。屋根の前の斜めの所に載せる。
    const [s0, s1] = R.bench.sign, mid = (x0 + x1) / 2, half = Math.min(R.bench.sign_long, (x1 - x0) * 0.4) / 2, on = (x, k) => { const h = hoodOf(b, [x, y, lt[2]]), i = Math.min(h.length - 2, k | 0), t = k - i; return step(mix(h[i], h[i + 1], t), [0, 0.03, 0.03], 1) }
    quad(add, 'main_bench_sign', on(mid - half, s0), on(mid + half, s0), on(mid + half, s1), on(mid - half, s1), [mid - half, 0, mid + half, 0, mid + half, 1, mid - half, 1])
    box(add, 'main_bench_floor', [x0, x1], [rear, y], [0, floor])
  }
}

function pitchside(add, fine) {
  const T = R.tunnel, [lx, ly] = R.lawn.half, z = 0.01
  // 出入口の奥の暗がり。前の壁の厚みの中だけに置き、天井は張らない（張ると、前の壁の上に黒い板が浮いて見えた）。
  box(add, 'main_tunnel_inside', T.x, T.y, [0, T.top], ['high_y', 'bottom', 'top'])
  quad(add, 'main_tunnel_inside', [T.x[0], T.y[0], z + 0.02], [T.x[1], T.y[0], z + 0.02], [T.x[1], T.y[1], z + 0.02], [T.x[0], T.y[1], z + 0.02])   // 床は芝の外の床より 2 cm 上（同じ高さで重なるとちらつく）
  // 芝の外の床（細かい3Dでは floor の絵が描く）。外の端は前の壁の下まで。
  const X = 72, Y = 52
  const tiles = (a, b, n) => Array.from({ length: n }, (_, i) => [a + (b - a) * i / n, a + (b - a) * (i + 1) / n])
  for (const [x0, x1, y0, y1] of [[-X, X, ly, Y], [-X, X, -Y, -ly], [lx, X, -ly, ly], [-X, -lx, -ly, ly]]) for (const [a, b] of tiles(x0, x1, Math.ceil((x1 - x0) / 12))) for (const [c, e] of tiles(y0, y1, Math.ceil((y1 - y0) / 12))) quad(add, 'apron', [a, c, z], [b, c, z], [b, e, z], [a, e, z])
  for (const [x0, x1, y0, y1] of [[-lx, lx, 34, ly], [-lx, lx, -ly, -34], [52.5, lx, -34, 34], [-lx, -52.5, -34, 34]]) for (const [a, b] of tiles(x0, x1, Math.ceil((x1 - x0) / 12))) quad(add, 'pitch_lawn_margin', [a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z])
  // 細かい3Dの床の絵は、前の壁の線（shade.js の bowl）の 0.6 m 外で切れ、四隅の口の前の床が抜けて空が見える。そこへ同じ色の面を、絵より 5 cm 下に敷く。
  // x はスタンドの下の x 80 まで敷く。北東の口の横は、列の端と口の箱の間に幅 0.5 m ほどのすき間があり、口の横の壁の上から段の下を通って、地面の無い所の空が見える。
  if (fine) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const [a, b] of tiles(lx - 12, X + 8, 4)) for (const [c, e] of tiles(ly - 12, Y, 3)) {
    const [x0, x1] = [sx * a, sx * b].sort((m, n) => m - n), [y0, y1] = [sy * c, sy * e].sort((m, n) => m - n)
    quad(add, 'corner_apron', [x0, y0, -0.05], [x1, y0, -0.05], [x1, y1, -0.05], [x0, y1, -0.05])
  }
  // マットは床（z 0.01）と縁（0.03）より 2 cm 以上上に敷き、重なるマットは先のマットの外だけにする（同じ高さで重なるとちらつく）
  const cutOut = (r, [x0, x1, y0, y1]) => r.flatMap(([a, b, c, e]) => x1 <= a || x0 >= b || y1 <= c || y0 >= e ? [[a, b, c, e]] : [[a, x0, c, e], [x1, b, c, e], [Math.max(a, x0), Math.min(b, x1), c, y0], [Math.max(a, x0), Math.min(b, x1), y1, e]].filter(([p, q, m, n]) => q - p > 0.01 && n - m > 0.01))
  mats.forEach((m, i) => { for (const [x0, x1, y0, y1] of mats.slice(0, i).reduce(cutOut, [m])) quad(add, 'apron_mat', [x0, y0, 0.05], [x1, y0, 0.05], [x1, y1, 0.05], [x0, y1, 0.05]) })
  for (const line of L.pitch_grass_edge.sw) for (const [p, q] of spans(line)) {
    const [dx, dy] = unit(sub(q, p).slice(0, 2)), n = [-dy, dx, 0], a = [p[0], p[1], 0.03], b = [q[0], q[1], 0.03]
    quad(add, 'pitch_grass_edge', a, b, step(b, n, 0.3), step(a, n, 0.3))
  }
  // ピッチわきの広告の板。1枚ずつ区切り、表は共通の看板の字（KIND.board。u.x の 5.8 m ごとに1語）、裏と枠は暗い灰。
  //   バックの前は、少し後ろへ傾けた LED の箱（脚は小物）。ゴールの後ろとメインの前は A 型の置き看板。flip は、見る人の左が u.x の小さい側になるように向きを決める。
  const { back, goal: G, main: M } = R.boards
  let word = 0
  const panel = (name, base, along, [ox, oy], from, to, size, [z0, z1], lean, deep, flip) => {
    for (let s = from; s < to - 0.3; s += size) {
      const e = Math.min(to, s + size) - 0.06, at = (k, off, zz) => [base[0] + along[0] * k + ox * off, base[1] + along[1] * k + oy * off, zz], u0 = word * 5.8, u1 = u0 + 5.8
      const [a, c] = flip ? [e, s] : [s, e]
      quad(add, name, at(a, 0, z0), at(c, 0, z0), at(c, lean, z1), at(a, lean, z1), [u0, 0, u1, 0, u1, 1, u0, 1])
      quad(add, `${name}_back`, at(c, deep, z0), at(a, deep, z0), at(a, lean + (deep ? 0.06 : 0), z1), at(c, lean + (deep ? 0.06 : 0), z1), [0, 0, e - s, 0, e - s, 1, 0, 1])
      quad(add, `${name}_back`, at(s, lean, z1), at(e, lean, z1), at(e, lean + (deep ? 0.06 : 0), z1), at(s, lean + (deep ? 0.06 : 0), z1))
      for (const k of [s, e]) quad(add, `${name}_frame`, at(k, 0, z0), at(k, deep, z0), at(k, lean + (deep ? 0.06 : 0), z1), at(k, lean, z1))
      word++
    }
  }
  panel('pitch_boards', [0, back.y], [1, 0], [0, 1], back.x[0], back.x[1], back.panel, back.z, back.lean, back.depth, true)
  for (const sx of [1, -1]) for (const [y0, y1] of G.y) panel('pitch_boards_goal', [sx * G.x, 0], [0, 1], [sx, 0], y0, y1, G.panel, [0, G.high], 0.3, 0.6, sx < 0)
  for (const [x0, x1] of M.x) panel('pitch_boards_main', [0, M.y], [1, 0], [0, -1], x0, x1, M.panel, [0, M.high], 0.3, 0.6, false)
  const N = R.north_tables
  for (const y of N.y) box(add, 'north_front_tables', N.x, [y, y + N.long], [N.top - 0.04, N.top], fine ? ['bottom'] : ['bottom', 'low_x', 'high_x', 'low_y', 'high_y'])
}

// 車いす席の仕切りと札は、メインの車いす席の台（plan.platforms）の上に載せる。仕切りは1か所10席なので、台の幅を10に分けた所ごと。札は台の前の壁の外の面の上の方（字と黄色い幕は描かない）。
function wheelchair(add) {
  const W = R.wheelchair, draw = onDeck(add, main), items = (stadium.plan.platforms?.items ?? []).filter(p => p.stand === 'main')
  for (const p of items) {
    const z = (p.floor ?? d.walk_floor) + 0.02, top = p.top ?? (p.floor ?? d.walk_floor) + 0.25, [u0, u1] = p.u, s0 = p.front_s + 0.4, s1 = s0 + (W.s[1] - W.s[0])
    for (let k = 1; k < 10; k++) { const u = u0 + (u1 - u0) * k / 10; draw.fin('main_wheelchair', u, [[s0, z], [s1, z], [s1, z + W.high], [s0, z + W.high]]) }
    draw.band('main_wheelchair_sign', [p.front_s - 0.03, top - 0.45], [p.front_s - 0.03, top - 0.1], u0 + 2, u1 - 2)
  }
}

// 外に見える物。遠いので、形は箱と筒で、色だけ。
function outside(add, fine) {
  const ring = (n, f) => { for (let i = 0; i < n; i++) f(2 * Math.PI * i / n, 2 * Math.PI * (i + 1) / n) }
  const tube = (name, [x, y], z0, z1, r, n) => ring(n, (a, b) => quad(add, name, [x + r * Math.cos(a), y + r * Math.sin(a), z0], [x + r * Math.cos(b), y + r * Math.sin(b), z0], [x + r * Math.cos(b), y + r * Math.sin(b), z1], [x + r * Math.cos(a), y + r * Math.sin(a), z1]))
  for (const [x, y, h, r] of R.chimneys) for (let k = 0, n = 12; k < n; k++) tube(k % 2 ? 'outside_chimneys' : 'outside_chimneys_band', [x, y], k * h / n, (k + 1) * h / n, r * (1 - 0.25 * k / n), fine ? 10 : 6)
  for (const [x0, x1, y0, y1, h] of R.buildings) box(add, 'outside_buildings', [x0, x1], [y0, y1], [0, h])
  const [tx, ty, h, r] = R.tank, n = fine ? 16 : 8
  tube('outside_tank', [tx, ty], 0, h, r, n)
  ring(n, (a, b) => quad(add, 'outside_tank', [tx + r * Math.cos(a), ty + r * Math.sin(a), h], [tx + r * Math.cos(b), ty + r * Math.sin(b), h], [tx, ty, h + 3], [tx, ty, h + 3]))
  for (const [[x0, y0], [x1, y1], high] of R.trees) {
    const len = Math.hypot(x1 - x0, y1 - y0), count = Math.round(len / (fine ? 4 : 8)), tall = k => high * (0.75 + 0.25 * Math.abs(Math.sin(k * 1.7) + 0.6 * Math.sin(k * 0.53))), p = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]
    for (let k = 0; k < count; k++) {
      const [ax, ay] = p(k / count), [bx, by] = p((k + 1) / count), s = len / count
      quad(add, 'outside_trees', [ax, ay, 0], [bx, by, 0], [bx, by, tall(k + 1)], [ax, ay, tall(k)], [k * s, 0, (k + 1) * s, 0, (k + 1) * s, 1, k * s, 1])
    }
  }
  // 屋根とスタンドのすき間から見える、遠くの町・工場・送電の鉄塔・木の列（shell.rooms.far）。並びは決まった乱数で、向きと距離と高さの範囲だけを写真から決める。
  const F = R.far
  if (!F) return
  const odd = i => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v) }, polar = (a, r) => [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)]
  const both = (name, a, b, c, e) => { quad(add, name, a, b, c, e); quad(add, name, b, a, e, c) }
  F.town.forEach(({ arc: [from, to], range: [near, far], z: [low, high], wide: [w0, w1] }, g) => {
    for (let a = from, i = 0; a < to; i++) {
      const r = near + (far - near) * odd(g * 97 + i), w = w0 + (w1 - w0) * odd(g * 31 + i * 7), h = low + (high - low) * odd(g * 53 + i * 3) ** 2, [x, y] = polar(a, r)
      box(add, 'outside_buildings', [x - w / 2, x + w / 2], [y - w / 2, y + w / 2], [0, h])
      a += w / r * 180 / Math.PI * (fine ? 1.3 : 2.6)
    }
  })
  const { arc: [t0, t1], range, every, high: [h0, h1], foot } = F.towers
  for (let a = t0, i = 0; a <= t1; a += every, i++) {
    const [x, y] = polar(a, range + 40 * (odd(i + 300) - 0.5)), h = h0 + (h1 - h0) * odd(i + 400)
    for (const [dx, dy] of [[1, 1], [1, -1]]) both('outside_buildings', [x - dx * foot, y - dy * foot, 0], [x + dx * foot, y + dy * foot, 0], [x + dx * 0.5, y + dy * 0.5, h], [x - dx * 0.5, y - dy * 0.5, h])
  }
  for (const { arc: [from, to], range: r, high } of F.woods) for (let a = from, i = 0; a < to; a += fine ? 1.5 : 3, i++) {
    const p = polar(a, r), q = polar(a + (fine ? 1.5 : 3), r)
    both('outside_trees', [...p, 0], [...q, 0], [...q, high * (0.8 + 0.4 * odd(i + 701))], [...p, high * (0.8 + 0.4 * odd(i + 700))])
  }
}

export function build(add, fine = true) { rooms(add); bench(add, fine); pitchside(add, fine); wheelchair(add); outside(add, fine) }
