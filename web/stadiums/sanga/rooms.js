import { d, stadium } from './geometry.js'
import { block, mix, p3, pairs } from './pen.js'
import { balconyMids } from './rails.js'
import { PITCH } from '../../src/field.js'

const { rooms: S, stands: T } = stadium.shell, { axis_y: axis, concourse: C, corner: Q, vip: V, boxes: X, broadcast: B, press: P, camera_deck: K, windows4: W, bench: H, ground: G, boards: D, around: O, box_wall: N } = S
const hex = v => parseInt(v.slice(1), 16), both = [-1, 1], root = Math.SQRT2, range = (n, make = i => i) => Array.from({ length: n }, (_, i) => make(i)), odd = n => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5; return v - Math.floor(v) }
const { floor_2: low } = d, fourth = T.main4.floor, { colours: tone, ceiling: roof } = C
const [x0, x1] = [Math.min, Math.max].map(pick => pick(...stadium.plan.upper_front.map(([x]) => Math.abs(x)))), [y0, y1] = [Math.min, Math.max].map(pick => pick(...stadium.plan.upper_front.map(([, y]) => Math.abs(y - axis))))

export const light = {
  room_conc_ceiling: hex(tone.ceiling), room_conc_columns: hex(tone.column), room_conc_backwall: 0x7f735c, room_conc_door: 0x74684f, room_conc_niche: hex(tone.niche), room_conc_dark: hex(tone.dark), room_conc_lit: 0xa8946c, room_conc_cove: 0xe8d9ac, room_conc_purple: 0x8f7fae, room_conc_shops: 0x7d5433, room_conc_counter: 0x45285a, room_conc_day: 0xc8d2d2,
  room_conc_corner_glass: 0xa9bac0, room_conc_corner_wall: 0x8f8c84, room_conc_nw_louver: 0xb9b6ac, room_conc_deck: 0x9a9a95,
  room_vip_glass: 0x4a4540, room_vip_inside: hex(V.colours.inside), room_vip_grey_ends: hex(V.colours.end), room_vip_floor: 0x5d554d,
  room_box_glass: 0x3a3f43, room_box_pillar: hex(X.colours.pillar), room_box_inside: hex(X.colours.inside), room_broadcast_windows: 0x3a4146, room_broadcast_inside: 0x2a2c30, room_broadcast_sill: hex(B.post),
  seat_skybox: hex(X.seats.colour), room_press_lower: 0xa3a29c, room_press_counter: 0xd9dbdb, seat_press_desk: hex(P.desk.colour), room_camera_deck: 0xa3a29c, room_camera_floor: 0x9a9993, room_main4_windows: 0x33393d, room_main4_door: 0xb0b1b3, room_main4_end_windows: 0x2d3337, seat_box_wall: 0x9a9993,
  pitch_bench_floor: hex(H.floor), pitch_bench: hex(H.wall.colour), pitch_bench_steps: 0xa3a29c, pitch_bench_roof: 0xc3cfd4,
  pitch_turf: 0x5aa644, pitch_artificial: hex(G.surround), pitch_gutter: hex(G.gutter.colour), pitch_grates: hex(G.grate.colour), pitch_corner_floor: hex(G.corner.colour), pitch_technical_area: 0xf4f6f4,
  pitch_led_end: hex(D.ends.face), pitch_led_end_back: hex(D.ends.frame), pitch_boards_back: 0xe6e7e6, pitch_boards_rear: hex(D.back.back),
  out_ground: 0x8f9384, out_mountain_ne: hex(O.green), out_hills: hex(O.haze), out_town: 0xc9c7c2
}
export const clear = ['room_conc_corner_glass', 'room_vip_glass', 'room_box_glass', 'room_broadcast_windows', 'pitch_bench_roof']
export const ground = ['pitch_turf', 'pitch_artificial', 'pitch_gutter', 'pitch_grates', 'pitch_corner_floor', 'pitch_technical_area', 'pitch_bench_floor']

// 隅の上の場所。sx と sy は隅の符号。s は (|x| − |y − axis|) / √2、dd は (|x| + |y − axis|) / √2。
export const corners = { ne: [1, 1], nw: [1, -1], se: [-1, 1], sw: [-1, -1] }
export const at = ([sx, sy], s, dd) => [sx * (dd + s) / root, axis + sy * (dd - s) / root]
// 奥の壁の5つの面。t は壁に沿う位置（バックは x、南北は y、メインは x の絶対値で、左右に1つずつ）、out は壁の表から奥への長さ。
export const walls = [
  { key: 'back', runs: C.runs.back, at: (t, out) => [t, C.wall.back + out] },
  ...both.map(s => ({ key: 'main', runs: C.runs.main, at: (t, out) => [s * t, -C.wall.main - out] })),
  ...both.map(s => ({ key: 'side', north: s > 0, runs: C.runs.side, at: (t, out) => [s * (C.wall.side + out), t] }))
]
const half = C.columns.size / 2
export const columns = [
  ...C.columns.x.flatMap(x => both.flatMap(s => [[s * x, C.columns.back, [0, -1]], [s * x, -C.columns.main, [0, 1]]])),
  ...C.columns.y.flatMap(y => both.flatMap(s => both.map(t => [t * C.columns.side, axis + s * y, [-t, 0]])))
]
const loose = C.columns.loose.flatMap(([x, y]) => Object.values(corners).map(([sx, sy]) => [sx * x, axis + sy * y]))
// ベンチの前の破線。1本は [x0, x1, y0, y1]。
export const dashes = both.flatMap(s => {
  const { x: [a, b], y: [y0, y1], dash, gap, wide } = G.tech, n = Math.round((b - a + gap) / (dash + gap)), step = (b - a - dash) / (n - 1), m = Math.round((y1 - y0) / (dash + gap)), down = (y1 - y0) / m, flat = (p, q) => [Math.min(s * p, s * q), Math.max(s * p, s * q)]
  return [...range(n, i => [...flat(a + i * step, a + i * step + dash), -y0 - wide, -y0]), ...[a, b - wide].flatMap(x => range(m, i => [...flat(x, x + wide), -y0 - i * down - dash, -y0 - i * down]))]
})
export const grates = [...G.grate.main.map(x => [x, -d.front_wall_main + 0.6]), ...both.flatMap(s => [-40, -20, 0, 20, 40].map(x => [x, d.front_wall_back - 0.6]).filter(() => s > 0))]
// スカイボックスの前の3列。1つは、つながった椅子の x の並び。
export const boxRows = X.seats.runs.map((runs, i) => ({ y: -X.seats.y[i], z: T.main3.floors[i], runs: runs.flatMap(([from, count]) => both.map(s => range(count, k => s * (from + k * X.seats.step)))) }))
export const boards = range(Math.round((D.back.x[1] - D.back.x[0]) / D.back.step), i => i)

export function build(add, fine) {
  const box = (name, x, y, z, skip) => block(add, name, x, y, z, skip), sort = (a, b) => a < b ? [a, b] : [b, a]
  const wall = (name, [x0, y0], [x1, y1], [z0, z1], from = 0) => { const l = from + Math.hypot(x1 - x0, y1 - y0); add(name, [p3(x0, y0, z0), p3(x1, y1, z0), p3(x1, y1, z1), p3(x0, y0, z1)], [from, 0, l, 0, l, 1, from, 1]) }
  const slab = (name, points, z) => add(name, points.map(([x, y]) => p3(x, y, z)), points.flatMap(([x, y]) => [x, y]))
  const rect = (name, [x0, x1], [y0, y1], z) => slab(name, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z)
  const hollow = (name, put, [a, b], [z0, z1], deep, { sides = name, top = name, floor } = {}) => { wall(name, put(a, deep), put(b, deep), [z0, z1], a); for (const [t, u] of [[a, a + 0.006], [b, b - 0.006]]) wall(sides, put(t, 0), put(u, deep), [z0, z1]); const four = [put(a, 0), put(b, 0), put(b, deep), put(a, deep)]; if (top) slab(top, four, z1); if (floor) slab(floor, four, z0) }

  const { front, rear, step } = roof, Y = (s, v) => axis + s * v, mainFront = T.main3.band.y
  for (const [sx, sy] of Object.values(corners)) slab('room_conc_ceiling', [[x0, y1], [x1, y0], [x1 + 11.15, y0], [x0, y1 + 11.15]].map(([x, y]) => [sx * x, Y(sy, y)]), front)
  for (const s of both) { rect('room_conc_ceiling', [s * x1, s * step.side], [Y(-1, y0), Y(1, y0)], front); rect('room_conc_ceiling', [s * step.side, s * (C.wall.side + 0.5)], [Y(-1, y0), Y(1, y0)], rear); wall('room_conc_ceiling', [s * step.side, Y(-1, y0)], [s * step.side, Y(1, y0)], [front, rear]); for (const t of both) wall('room_conc_ceiling', [s * step.side, Y(t, y0)], [s * C.wall.side, Y(t, y0)], [front, rear]) }
  rect('room_conc_ceiling', [-x0, x0], [Y(1, y1), step.back], front); rect('room_conc_ceiling', [-x0, x0], [step.back, C.wall.back + 0.5], rear); wall('room_conc_ceiling', [-x0, step.back], [x0, step.back], [front, rear])
  for (const s of both) {
    const [a, b] = [V.end, x0].map(v => s * v); rect('room_conc_ceiling', [a, b], [-step.main, -C.wall.main - 0.5], rear); wall('room_conc_ceiling', [a, -step.main], [b, -step.main], [front, rear]); wall('room_conc_ceiling', [b, -step.main], [b, -C.wall.main], [front, rear]); wall('room_conc_ceiling', [b, step.back], [b, C.wall.back], [front, rear])
    rect('room_conc_ceiling', [a, s * T.main3.x], [-mainFront, -step.main], front); rect('room_conc_ceiling', [s * T.main3.recess.x, a], [-T.main3.band.centre_y, -mainFront], front); rect('room_conc_ceiling', [s * T.main3.x, b], [Y(-1, y1), -step.main], front)
  }
  rect('room_conc_ceiling', [-V.end, V.end], [-T.main3.band.centre_y, -V.y], front)

  for (const [x, y] of [...columns, ...loose]) box('room_conc_columns', [x - half, x + half], [y - half, y + half], [low, front], ['top', 'bottom'])
  for (const q of Object.values(corners)) for (const s of Q.columns.s) for (const c of Q.columns.d) { const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([i, j]) => at(q, s + i * half, c + j * half)); for (const [p, r] of pairs(ring)) wall('room_conc_columns', p, r, [low, front]) }

  const [c0, c1] = C.cove.z, planks = Math.round((C.recess - low) / C.plank)
  for (const { runs, at: put, key, north } of walls) for (const [a, b, what] of runs) {
    const cove = (from, to, purple) => wall(purple ? 'room_conc_purple' : 'room_conc_cove', put(from, 0), put(to, 0), [c0, c1], from)
    if (what === 'shop') {
      hollow('room_conc_shops', put, [a, b], [low, c1], C.deep.shop, { top: 'room_conc_dark' }); const [p, q] = [put(a, -0.15), put(b, 0.45)]
      box('room_conc_counter', sort(p[0], q[0]), sort(p[1], q[1]), [low, low + 1.05]); wall('room_conc_ceiling', put(a, 0), put(b, 0), [c1, rear + 0.01], a); continue
    }
    if (what === 'glass') { wall('room_conc_day', put(a, C.deep.glass), put(b, C.deep.glass), [low, rear], a); continue }
    if (key === 'side' && what === 'dark') { hollow('room_conc_dark', put, [a, b], [low, rear + 0.01], C.deep.dark); continue }
    if (north && Math.max(Math.abs(a), Math.abs(b)) > C.cove.purple_from) { const cut = Math.sign(a + b) * C.cove.purple_from, inner = cut > a && cut < b; if (inner) { cove(a, cut, a < 0); cove(cut, b, a >= 0 || b > C.cove.purple_from && cut > 0) } else cove(a, b, true) } else cove(a, b)
    wall('room_conc_ceiling', put(a, 0), put(b, 0), [c1, rear + 0.01], a)
    if (what === 'wall' || what === 'door') {
      if (what === 'door' || !fine) { wall(what === 'door' ? 'room_conc_door' : 'room_conc_backwall', put(a, 0), put(b, 0), [low, c0], a); continue }
      wall('room_conc_backwall', put(a, 0.004), put(b, 0.004), [low, c0], a)
      for (const i of range(planks)) { const z0 = mix(low, c0, i / planks), z1 = mix(low, c0, (i + 1) / planks), [p, q, r, s] = [put(a, -0.045), put(b, -0.045), put(b, 0), put(a, 0)]; add('room_conc_backwall', [p3(...p, z0 + 0.03), p3(...q, z0 + 0.03), p3(...r, z1), p3(...s, z1)], [a, 0, b, 0, b, 1, a, 1]); if (i) add('room_conc_door', [p3(...p, z0 + 0.03), p3(...q, z0 + 0.03), p3(...r, z0), p3(...s, z0)], [a, 0, b, 0, b, 0, a, 0]) }
    } else hollow({ niche: 'room_conc_niche', lit: 'room_conc_lit' }[what] ?? 'room_conc_dark', put, [a, b], [low, c0], C.deep[what])
  }

  for (const [name, q] of Object.entries(corners)) {
    const put = (s, c) => at(q, s, c), z = [low, rear + 0.01], end = Q.solid.map((v, i) => v[i]), side = q[0], up = q[1], face = (tag, [a, b], c, h = z) => wall(tag, put(a, c), put(b, c), h, a)
    for (const [i, one] of [...Q.glass_front.map(v => [Q.front, v]), ...Q.glass_rear.map(v => [Q.rear, v])].entries()) {
      const [c, [a, b]] = one, slats = i > 1 && i - 2 === Q.louver[name]
      if (slats) { face('room_conc_nw_louver', [a, b], c, [low, Q.transom]); face('room_conc_corner_glass', [a, b], c, [Q.transom, Q.top]) }
      else if (fine) for (const [p, r] of pairs(range(Q.panes + 1, k => mix(a, b, k / Q.panes)))) face('room_conc_corner_glass', [p, r], c); else face('room_conc_corner_glass', [a, b], c)
    }
    for (const v of up < 0 ? Q.solid.slice(1) : Q.solid) face('room_conc_corner_wall', v, Q.wall)
    for (const [s, t] of [[Q.cross[0], Q.glass_rear[0][1]], [Q.cross[1], Q.glass_rear[1][0]]]) { wall('room_conc_corner_wall', put(s, Q.front), put(s, Q.rear), z); face('room_conc_corner_wall', [s, t], Q.rear) }
    for (const [glass, solid] of [[Q.glass_rear[0][0], Q.solid[0][1]], [Q.glass_rear[1][1], Q.solid[1][0]]]) { face('room_conc_corner_wall', [solid, glass], Q.rear + 0.2); wall('room_conc_corner_wall', put(glass, Q.rear), put(glass, Q.rear + 0.2), z); wall('room_conc_corner_wall', put(solid, Q.rear + 0.2), put(solid, Q.wall), z) }
    const last = side * C.runs.main.at(-1)[1]
    if (up < 0) {
      const W = Q.toilet, near = (s, out) => put(s, W.d + out), stops = [[last, -C.wall.main], ...W.doors.flat().map(s => near(s, 0)), near(W.s, 0)]
      for (let i = 0; i < stops.length; i += 2) wall('room_conc_corner_wall', stops[i], stops[i + 1], z)
      for (const door of W.doors) hollow('room_conc_lit', near, door, z, W.deep)
      wall('room_conc_corner_wall', near(W.s, 0), put(W.s, Q.rear + 0.2), z)
    } else {
      const turn = [side * 57.5, C.wall.back]; wall('room_conc_corner_wall', [last, C.wall.back], turn, z); wall('room_conc_corner_wall', turn, put(end[0], Q.wall), z)
    }
    const flank = [side * C.wall.side, axis + up * 37]; wall('room_conc_corner_wall', put(end[1], Q.wall), flank, z); wall('room_conc_corner_wall', flank, [side * C.wall.side, axis + up * 32.6], z)
    const [s0, s1] = Q.deck.s; slab('room_conc_deck', [put(s0, Q.front), put(s1, Q.front), put(s1, Q.deck.d), put(s0, Q.deck.d)], Q.deck.z); wall('room_conc_deck', put(s0, Q.deck.d), put(s1, Q.deck.d), [Q.deck.z - 0.6, Q.deck.z])
  }

  const pane = -V.y, deep = -V.deep, vz = [low, V.top], bays = V.panes.map(list => [list[0], list.at(-1)])
  for (const list of V.panes) for (const [a, b] of fine ? pairs(list) : [[list[0], list.at(-1)]]) wall('room_vip_glass', [a, pane], [b, pane], vz, a)
  for (const [[, a], [b]] of pairs(bays)) wall('room_vip_grey_ends', [a, pane + 0.02], [b, pane + 0.02], vz, a)
  wall('room_vip_inside', [-V.x, deep], [V.x, deep], vz, -V.x); for (const x of [-V.x, ...V.walls.flatMap(x => [-x, x]), V.x]) wall('room_vip_inside', [x, pane], [x, deep], vz)
  wall('room_conc_ceiling', [-V.end, pane], [V.end, pane], [V.top, front])
  rect('room_vip_floor', [-V.x, V.x], [deep, pane], low + 0.02); rect('room_conc_ceiling', [-V.x, V.x], [deep, pane], V.top)
  for (const s of both) { wall('room_vip_grey_ends', [s * V.x, pane], [s * V.end, pane], vz); wall('room_vip_grey_ends', [s * V.end, pane], [s * V.end, deep], [vz[0], rear + 0.01]) }

  const glassY = -X.y, [b0, b1] = X.z, far = -X.deep
  for (const s of both) {
    const edges = [X.x[0], ...X.pillars.flatMap(x => [x - X.pillar / 2, x + X.pillar / 2]), X.x[1]].map(x => s * x), parts = pairs(edges).filter((_, i) => i % 2 === 0)
    for (const x of X.pillars) box('room_box_pillar', [s * x - X.pillar / 2, s * x + X.pillar / 2], [glassY - 0.3, glassY + 0.12], X.z, ['top', 'bottom', 'low_y'])
    for (const [a, b] of parts) {
      const n = Math.abs(b - a) > 7 ? 2 : 1, cells = range(n + 1, i => mix(a, b, i / n))
      if (!fine) wall('room_box_glass', [a, glassY], [b, glassY], X.z, a); else for (const [p, r] of pairs(cells)) for (const [u, v] of pairs([0, 0.29, 0.58, 0.87 - X.door / 9, 1].map(k => mix(p, r, k)))) wall('room_box_glass', [u, glassY], [v, glassY], X.z, u)
      for (const [i, v] of cells.entries()) { const x = i % n ? v : v + Math.sign((a + b) / 2 - v) * 0.02; wall('room_box_inside', [x, glassY + (i % n ? -0.01 : 0.03)], [x, far], X.z) }
    }
    wall('room_box_inside', [edges[0], far], [edges.at(-1), far], X.z, edges[0]); rect('room_box_inside', [edges[0], edges.at(-1)], [far, glassY + 0.03], b0 + 0.02); wall('room_box_inside', [edges[0], glassY + 0.03], [edges.at(-1), glassY + 0.03], [b0 - 0.01, b0 + 0.02]); rect('room_conc_ceiling', [edges[0], edges.at(-1)], [far, glassY], b1 - 0.03)
  }
  if (!fine) for (const { y, z, runs } of boxRows) for (const xs of runs) { const [a, b] = sort(xs[0], xs.at(-1)); add('seat_skybox', [p3(a - 0.26, y + 0.1, z + 0.42), p3(b + 0.26, y + 0.1, z + 0.42), p3(b + 0.26, y - 0.38, z + 0.9), p3(a - 0.26, y - 0.38, z + 0.9)]) }

  const by = -B.y, bd = -B.deep, half3 = B.north[1], [w0, w1] = B.z, wall3 = T.main3.centre.z[1], under = T.main4.eave.z[0]
  for (const [a, b] of [B.south, B.north]) wall('room_broadcast_windows', [a, by - 0.08], [b, by - 0.08], B.z, a)
  box('room_broadcast_sill', [-half3, half3], [by - 0.15, by + 0.12], [wall3 - 0.02, w0], ['bottom']); box('room_broadcast_sill', [-half3, half3], [by - 0.15, by + 0.02], [w1, under + 0.02], ['top'])
  const posts = [B.south[1], ...B.mouths.flat(), B.north[0]].sort((a, b) => a - b), solid = [[B.south[1], B.mouths[0][0]], ...pairs(B.mouths).map(([p, q]) => [p[1], q[0]]), [B.mouths.at(-1)[1], B.north[0]]].filter(([a, b]) => b - a > 0.05); for (const [a, b] of solid) box('room_broadcast_sill', [a, b], [by - 0.15, by + 0.02], B.z, ['top', 'bottom'])
  wall('room_broadcast_inside', [-half3, bd], [half3, bd], [w0 - 1, w1], -half3); for (const x of [-half3, posts[0], ...solid.slice(1, -1).map(([a, b]) => (a + b) / 2), posts.at(-1), half3]) wall('room_broadcast_inside', [x, by - 0.15], [x, bd], [w0 - 1, w1]); rect('room_broadcast_inside', [-half3, half3], [bd, by - 0.15], w1); rect('room_broadcast_inside', [-half3, half3], [bd, by - 0.15], w0 - 1)

  for (const s of both) {
    const span = P.wall.x.map(x => s * x).sort((a, b) => a - b), depth = [-P.wall.y[1], -P.wall.y[0] + 0.01], [f0, f1] = P.desk.board
    box('room_press_lower', span, depth, P.wall.z)
    const counter = [K.x + 0.05, P.wall.x[1]].map(x => s * x).sort((a, b) => a - b); box('room_press_counter', counter, P.counter.y.map(y => -y).reverse(), [P.counter.z - 0.05, P.counter.z], [])
    for (const c of P.desk.x) { const x = both.map(k => s * c + k * P.desk.long / 2), [near, back] = P.desk.y.map(y => -y); box('seat_press_desk', x, [near - 0.035, near], [f0, f1], []); box('seat_press_desk', x, [back, near - 0.035], [f1 - 0.12, f1 - 0.08], []) }
  }
  { const [near, back] = K.y.map(y => -y), [z0, z1] = K.z; box('room_camera_deck', [-K.x, K.x], [near - K.thick, near], [z0 - 0.45, z1]); for (const s of both) box('room_camera_deck', sort(s * K.x, s * (K.x - K.thick)), [back, near - K.thick], [z0 - 0.45, z1], ['bottom', 'high_y']); rect('room_camera_floor', [-K.x + K.thick, K.x - K.thick], [-59.05, near - K.thick], fourth + 0.02) }
  const { south_y: south, north_y: north } = T.main4.rear, proud = 0.02
  for (const x of W.x) wall('room_main4_windows', [x - W.wide / 2, -south + proud], [x + W.wide / 2, -south + proud], W.z)
  wall('room_main4_door', [W.door.x[0], -south + proud], [W.door.x[1], -south + proud], [fourth, W.door.z[1]]); for (const x of W.door.north) wall('room_main4_door', [x, -north + proud], [x + 0.95, -north + proud], [fourth, fourth + 2.15])
  for (const [a, b] of [W.ends.south, W.ends.north]) wall('room_main4_end_windows', [a, -W.ends.y + proud], [b, -W.ends.y + proud], W.ends.z, a)

  for (const { path } of balconyMids.filter(m => m.wall)) {
    const [front, bend, end] = path, base = front[2] - 0.02, kink = (N.low - 0.02) / (bend[2] - front[2]), line = [front, front.map((v, i) => mix(v, bend[i], kink)), bend, end], l = Math.hypot(bend[0] - front[0], bend[1] - front[1])
    const n = [(front[1] - bend[1]) / l * N.thick / 2, (bend[0] - front[0]) / l * N.thick / 2], p = ([x, y, z], k, top) => p3(x + n[0] * k, y + n[1] * k, top ? z + N.high : Math.max(base, z - N.low)), far = q => Math.hypot(q[0] - front[0], q[1] - front[1])
    for (const [a, b] of pairs(line)) { const [u, v] = [a, b].map(far); for (const k of both) add('seat_box_wall', [p(a, k), p(b, k), p(b, k, 1), p(a, k, 1)], [u, 0, v, 0, v, 1, u, 1]); add('seat_box_wall', [p(a, -1, 1), p(b, -1, 1), p(b, 1, 1), p(a, 1, 1)], [u, 0, v, 0, v, 0.1, u, 0.1]) }
    for (const e of [front, end]) add('seat_box_wall', [p(e, -1), p(e, 1), p(e, 1, 1), p(e, -1, 1)], [0, 0, 0.1, 0, 0.1, 1, 0, 1])
  }

  for (const s of both) {
    const [a, b] = H.x.map(x => s * x).sort((p, q) => p - q), [[yf, zf], [yr, zr]] = [H.roof.front, H.roof.back], n = fine ? H.roof.panels : 1; rect('pitch_bench_floor', sort(s * H.x[0], s * T.pitch_bench.x[1]), [-H.y[1], -H.y[0]], 0.01)
    { const { top, thick } = H.wall, inner = s * H.x[0], outer = s * T.pitch_bench.x[1]; box('pitch_bench', sort(inner, outer), [-H.y[1] - thick, -H.y[1]], [0, top], ['bottom', 'low_y', 'low_x', 'high_x']); wall('pitch_bench', [inner + s * 0.02, -H.y[0]], [inner + s * 0.02, -H.y[1]], [0, top]); wall('pitch_bench', [outer - s * 0.01, -H.y[0]], [outer - s * 0.01, -H.y[1]], [0, top]) }
    for (const [p, q] of pairs(range(n + 1, i => mix(a, b, i / n)))) add('pitch_bench_roof', [p3(p + 0.02, -yf, zf), p3(q - 0.02, -yf, zf), p3(q - 0.02, -yr, zr), p3(p + 0.02, -yr, zr)], [p, 0, q, 0, q, 1, p, 1])
    const { x, y: [near, back], rise, steps } = H.stairs, span = x.map(v => s * v).sort((p, q) => p - q); for (const i of range(steps)) { const y = -mix(near, back, i / steps), z = rise * (i + 1) / steps; wall('pitch_bench_steps', [span[0], y], [span[1], y], [rise * i / steps, z]); rect('pitch_bench_steps', span, [y, -mix(near, back, (i + 1) / steps)], z) }
    const foot = -H.y[0] - T.front.back - 0.01; rect('pitch_bench_steps', span, [-near, foot], 0.012); for (const v of span) wall('pitch_bench_steps', [v, foot], [v, -back], [0, rise])
  }

  const [[tx0, ty0], [tx1, ty1]] = G.turf, ex = d.front_wall_side, ym = -d.front_wall_main, yb = d.front_wall_back, g = G.gutter.wide, line = PITCH.length / 2
  rect('pitch_artificial', [-ex, ex], [ym, ty0], 0.004); rect('pitch_artificial', [-ex, ex], [ty1, yb], 0.004); rect('pitch_artificial', [-ex, tx0], [ty0, ty1], 0.004); rect('pitch_artificial', [tx1, ex], [ty0, ty1], 0.004)
  const py = PITCH.width / 2; rect('pitch_turf', [tx0, tx1], [ty0, -py], 0.004); rect('pitch_turf', [tx0, tx1], [py, ty1], 0.004); rect('pitch_turf', [tx0, -line], [-py, py], 0.004); rect('pitch_turf', [line, tx1], [-py, py], 0.004)
  const front2 = stadium.plan.front_wall; for (const [key, y, t] of [['main', ym, 1], ['back', yb, -1]]) rect('pitch_gutter', front2[key].map(([x]) => x), [y - t * 0.15, y + t * g], 0.03); for (const [key, x, t] of [['north', ex, -1], ['south', -ex, 1]]) rect('pitch_gutter', [x - t * 0.15, x + t * g], front2[key].map(([, y]) => y), 0.03)
  for (const [sx, sy] of Object.values(corners)) { const c = G.corner.from, w = sy > 0 ? yb - axis : axis - ym, p = [[c - w, w], [ex, c - ex], [ex, w - 2.6], [ex - 2.6, w]].map(([x, y]) => [sx * x, axis + sy * y]); slab('pitch_corner_floor', p, 0.018); const [m, n] = [T.gate_corner[(sx > 0 ? 'n' : 's') + (sy > 0 ? 'e' : 'w')].ring].flatMap(r => [r[0], r.at(-1)]); slab('pitch_corner_floor', [[n, 1], [m, 1], [m, -0.1], [n, -0.1]].map(([[x, y], v]) => [x - sx * v, y - sy * v]), 0.018) }
  for (const [x, y] of grates) rect('pitch_grates', [x - G.grate.size[0] / 2, x + G.grate.size[0] / 2], [y - G.grate.size[1] / 2, y + G.grate.size[1] / 2], 0.045)
  for (const [a, b, c, e] of dashes) rect('pitch_technical_area', [a, b], [c, e], 0.02)

  const { x: lx, y: ly, z: lz, thick } = D.ends
  for (const s of both) { wall('pitch_led_end', [s * lx, ly[0]], [s * lx, ly[1]], [0.06, lz], ly[0]); box('pitch_led_end_back', sort(s * (lx + 0.01), s * (lx + thick)), ly, [0.04, lz], ['bottom', s > 0 ? 'low_x' : 'high_x']) }
  const { y: by1, lean, z: bz, step: every } = D.back, wide = (D.back.x[1] - D.back.x[0]) / boards.length
  for (const i of boards) { const a = D.back.x[0] + i * wide, b = a + wide, k = i * 10; add('pitch_boards_back', [p3(a, by1, 0.02), p3(b, by1, 0.02), p3(b, by1 + lean, bz), p3(a, by1 + lean, bz)], [k, 0, k + every, 0, k + every, 1, k, 1]) }
  add('pitch_boards_rear', [p3(D.back.x[0], by1 + 0.05, 0.02), p3(D.back.x[1], by1 + 0.05, 0.02), p3(D.back.x[1], by1 + lean + 0.05, bz), p3(D.back.x[0], by1 + lean + 0.05, bz)], [D.back.x[0], 0, D.back.x[1], 0, D.back.x[1], 1, D.back.x[0], 1])

  const polar = (deg, r) => [r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180)], tall = el => O.eye + Math.tan(el * Math.PI / 180) * (O.far + O.eye_out), hills = [...O.hills, [O.hills[0][0] + 360, O.hills[0][1]]]
  for (const [[a, ea], [b, eb]] of pairs(hills)) { const n = Math.ceil((b - a) / 12), near = a >= O.near_hill[0] && b <= O.near_hill[1]; for (const i of range(n)) { const [p, q] = [i, i + 1].map(k => [mix(a, b, k / n), mix(ea, eb, k / n)]), r = O.far, u = p[0] * r * Math.PI / 180, v = q[0] * r * Math.PI / 180; add(near ? 'out_mountain_ne' : 'out_hills', [p3(...polar(p[0], r), O.ground), p3(...polar(q[0], r), O.ground), p3(...polar(q[0], r), tall(q[1])), p3(...polar(p[0], r), tall(p[1]))], [u, 0, v, 0, v, 1, u, 1]) } }
  const inner = [100, 78]; for (const i of range(24)) { const [a, b] = [i * 15, i * 15 + 15], near = deg => { const [x, y] = polar(deg, 1), f = Math.min(inner[0] / Math.abs(x), inner[1] / Math.abs(y)); return [x * f, y * f] }; slab('out_ground', [near(a), near(b), polar(b, O.far + 10), polar(a, O.far + 10)], O.ground) }
  let id = 0; const house = (deg, r, w, h, back) => {
    const [x, y] = polar(deg, r), n = [x / r, y / r], t = [-n[1], n[0]], turn = (odd(id) - 0.5) * 0.9, c = Math.cos(turn), s = Math.sin(turn), e = [t[0] * c + n[0] * s, t[1] * c + n[1] * s], f = [n[0] * c - t[0] * s, n[1] * c - t[1] * s], spot = (i, j) => [x + e[0] * w / 2 * i + f[0] * back * j, y + e[1] * w / 2 * i + f[1] * back * j], u = id++ * 100, z = O.ground, top = z + h, ridge = top + 1.6 * Math.min(1, w / 14)
    const face = (p, q, from, to) => add('out_town', [p3(...p, z), p3(...q, z), p3(...q, top), p3(...p, top)], [u + from, 0, u + to, 0, u + to, h, u + from, h]); face(spot(-1, 0), spot(1, 0), 0, w); face(spot(1, 0), spot(1, 1), 40, 40 + back); face(spot(-1, 0), spot(-1, 1), 40, 40 + back)
    if (h < 9) for (const [j, k] of [[0, 0.5], [1, 0.5]]) add('out_town', [p3(...spot(-1.06, j * 1.1 - 0.05), top), p3(...spot(1.06, j * 1.1 - 0.05), top), p3(...spot(1.06, k), ridge), p3(...spot(-1.06, k), ridge)], [u + 90, 0, u + 90 + w / 20, 0, u + 90 + w / 20, 1, u + 90, 1]); else slab('out_town', [spot(-1, 0), spot(1, 0), spot(1, 1), spot(-1, 1)], top)
  }
  for (const [r0, r1, size] of [[...O.town.near, 9], [...O.town.mid, 13], ...fine ? [[...O.town.far, 20]] : []]) for (let deg = 0, i = 0; deg < 360; i++) { const r = mix(r0, r1, odd(i * 3 + r0)), w = size * (0.8 + 0.7 * odd(i * 5 + r0)), block2 = odd(i * 11 + r0) > 0.86; house(deg, r, w, block2 ? mix(9, O.town.top[1], odd(i)) : mix(4.8, O.town.top[0], odd(i * 7 + r0)), size * 0.9); deg += (w + 2 + 3 * odd(i * 13)) / r * 180 / Math.PI }
}
