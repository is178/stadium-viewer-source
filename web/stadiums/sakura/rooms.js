import { d, decks, stadium } from './geometry.js'
import { block, mix, p3, pairs, tread } from './pen.js'
import { PITCH } from '../../src/field.js'

const S = stadium.shell.rooms, { club: C, press: P, players: G, bench: W, back_ground: B, gate_board: T, family: A, back_top: R, ground: F, boards: D, corners: Q, around: O } = S
const hex = v => parseInt(v.slice(1), 16), both = [-1, 1], sorted = list => [...list].sort((a, b) => a - b)
export const span = (from, count, step) => Array.from({ length: count }, (_, i) => from + i * step), even = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)), odd = n => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5; return v - Math.floor(v) }

const low = tread(decks.main, 19), rows = [1, 2, 3].map(row => tread(decks.main_club, row)), upper = tread(decks.main_upper, 21), last = tread(decks.main_upper, 37), desk0 = tread(decks.main_upper, 24), rear = tread(decks.back_upper, 43), mid = tread(decks.back_upper, 20), front6 = tread(decks.back, 6)
export const club = { edge: low.back + 0.02, top: rows[0].floor + C.edge_top, floor: rows[2].floor, rear: rows[2].back, column: rows[2].back + C.column, glass: rows[2].back + C.glass, back: rows[2].back + C.rear, ceiling: upper.floor + C.ceiling, columns: span(C.shift - C.columns * C.column_step, 2 * C.columns + 1, C.column_step), doors: span(C.shift - (C.columns + 0.5) * C.column_step, 2 * C.columns + 2, C.column_step) }
const up = z => last.floor + z, lift = list => list.map(up)
export const press = { front: last.back - P.out, back: last.back + 0.6, z: lift(P.z), window: lift(P.window_z), board: lift(P.board_z), ledge: lift(P.ledge), step: i => ({ y: desk0.front + P.desks.first + i * P.desks.depth, z: desk0.floor + i * P.desks.rise }) }
press.deck = press.step(P.desks.sides); press.deckFront = press.step(P.desks.middle).y
export const desks = P.desks.x.flatMap(([a, b], k) => span(0, k === 1 ? P.desks.middle : P.desks.sides, 1).map(i => ({ x: [a, b], ...press.step(i) })))
export const ground0 = { posts: d.front_wall_back + B.post, glass: d.front_wall_back + B.glass, back: d.front_wall_back + B.deep, x: both.flatMap(s => even(...B.x, B.posts - 1).map(x => s * x)) }
export const terrace = front6.back + A.terrace
export const top = { front: rear.back + R.out, low: rear.floor + R.low, sill: rear.floor + R.sill, window: [rear.floor + R.window_sill, R.top - R.lintel], wall: rear.back + R.recess, boards: span(0, R.boards.count, 1).map(i => { const x = R.boards.first - i * R.boards.step; return [x - R.boards.wide / 2, x + R.boards.wide / 2] }) }

export const light = {
  wall_main_club_edge: 0xd9d8d2, room_main_club_floor: hex(C.floor_colour), wall_main_club_column: hex(C.column_colour), wall_main_club_glass: 0x292c28, wall_main_club_end: 0x9a9891, wall_main_club_soffit: 0x5c5a56, room_main_club_counter: 0xdcdad4, desk_platinum: hex(C.desk_colour),
  room_press: hex(P.colour), room_press_window: 0x23282b, room_press_inner: 0x2c3032, room_press_shutter: 0x84888a, room_press_board: 0xe9eae8, room_press_board_blue: hex(P.boards[2][2]), room_press_under: 0x33363a, room_press_ledge: 0xa9aba8, room_press_terrace: 0x9d9e9c, room_press_desk: hex(P.desks.colour), room_press_penthouse: hex(P.hut.colour), wall_press_recess: hex(P.recess.colour), wall_press_box: hex(P.box.colour),
  gate_players: hex(G.colour), gate_players_inner: 0x2b2220, room_bench: 0xb4b3ae, room_bench_panel: 0xd8d8d2, room_bench_roof: 0xd3dcdc,
  room_back_ground: 0x2a2d2d, room_back_ground_inner: 0x3a3a38, gate_back_center: 0x141512, gate_back_board_under: 0x181a19, wall_back_board: 0xe8e8e6, wall_back_se_fence: hex(B.fence.colour), gate_back_board: 0xe9e9ea,
  room_family: hex(A.blue), room_family_window: 0x35332e, room_family_inner: 0x8b7a66, room_family_roof: 0xe9ebea, room_family_canopy: 0xeef0ef, side_family_terrace: hex(A.floor_colour), side_family_step: 0xa39f97, wall_family_terrace_front: 0x1c4fd0, wall_family_foot: 0xb49f80, wall_family_side: 0x0f2f9e,
  room_back_top: 0x3b4043, room_back_top_glass: 0x59666b, room_back_top_inner: 0x4c5558, room_back_top_board: 0xd2d9de, room_back_top_board_navy: 0x23338c, room_back_top_frame: 0x8d7a58, room_back_top_column: 0xa9a8a3, wall_back_top_recess: 0x7d7564, wall_back_top_foot: 0x6d6e6c,
  side_lawn: 0x599748, side_south_turf: hex(F.turf), side_north_turf: hex(F.turf), side_main_paving: hex(F.paving), side_main_turf: hex(F.main_turf_colour), side_teal_strip: hex(F.teal), side_back_paving: hex(F.pale), side_back_red_paving: hex(F.red), side_back_ground_line: 0xe6e6e2, side_corner_floor: hex(F.corner), side_players_mat: hex(F.mat), side_bench_floor: hex(F.bench),
  side_led_north: hex(D.colour), side_led_south: hex(D.colour), side_led_back: 0x26292a, gate_nw_red: hex(Q.nw_gate.colour), wall_nw_blue: hex(Q.nw_wall.colour), side_nw_canopy: hex(Q.nw_canopy.colour), side_nw_low_buildings: 0xb9babb, gate_ne_panel: hex(Q.ne_gate.colour), wall_ne_retaining: hex(Q.ne_wall.colour), side_se_hedge: 0x3b5226, side_sw_shed: hex(Q.sw_shed.colour), side_ground: hex(O.ground_colour),
  far_apartment_nw: 0xe6e6e6, far_apartment_n_beige: 0xcdbb98, far_tower_n: hex(O.tower_n.colour), far_block_w_brown: 0x8b776b, far_block_w_white: 0xc9cbcc, far_block_w_orange: 0xb96550, far_blocks_nne: 0xc9ccd0, far_apartment_e: 0xcfc5b6, far_blocks_s: 0xc6c7c6, far_block_nw_tall: 0xbcc2c6, far_block_nw_yellow: 0xd8cda0, far_block_nw_station: 0xc6c0b6, far_block_sw_grey: 0xc3c3c4, far_block_sw_white: 0xd6cfc8, far_block_w_beige: 0xd2b896,
  far_viaduct: hex(O.viaduct.colour), far_viaduct_gantry: 0xdedfde, far_athletic_roof: hex(O.athletic.white), far_athletic_wall: hex(O.athletic.wall), far_trees_ne: 0x4e6327, far_trees_se: 0x47592a, far_trees_s: 0x4a5a2a, far_mountains: hex(O.mountains.colour), far_town: 0xc4c4c2, far_lamp_rack: 0x8b9094
}
export const clear = ['room_press_window', 'room_back_ground', 'room_family_window', 'room_back_top_glass']
export const ground = ['side_lawn', 'side_south_turf', 'side_north_turf', 'side_main_paving', 'side_main_turf', 'side_teal_strip', 'side_back_paving', 'side_back_red_paving', 'side_back_ground_line', 'side_corner_floor', 'side_players_mat', 'side_bench_floor']

const V = O.viaduct, N = O.apartment_nw, H = O.athletic
export const styles = [...O.styles, [N.wall, 'blank'], [N.recess, 'blank'], [N.parapet, 'blank'], ['#2c2d30', 'blank'], [O.tower_n.colour, 'windows'], [V.colour, 'blank'], [V.fence_colour, 'slats'], ['#4c4a47', 'shops'], ['#b4aea4', 'blank'], [H.white, 'blank'], ['#a3b3bb', 'portholes'], ['#d23a3f', 'blank'], [H.beige, 'seams'], [H.wall, 'ribs'], ['#d6d5d2', 'windows'], ['#c2b8ab', 'windows'], ['#aeb6bd', 'windows'], ['#dccfb9', 'windows'],
  ['#9faec0', 'blank'], ['#5f7082', 'windows'], ['#b7c1cc', 'blank']]
const EXTRA_AT = O.styles.length, [WALL, RECESS, PARAPET, HOLE, TOWER, BEAM, SLAT, SHOP, PIER, WHITE, PORT, RED, SEAM, RIB, TOWN] = span(EXTRA_AT, 15, 1), WIDE = 400
const [SOUTH_WALL, SOUTH_WINDOW, SOUTH_PARAPET] = span(TOWN + 4, 3, 1)
export const trees = Object.entries(O.trees)

export function build(add, fine) {
  const box = (name, x, y, z, skip) => block(add, name, sorted(x), sorted(y), z, skip)
  const wall = (name, [x0, y0], [x1, y1], [z0, z1], from = 0) => { const l = from + Math.hypot(x1 - x0, y1 - y0); add(name, [p3(x0, y0, z0), p3(x1, y1, z0), p3(x1, y1, z1), p3(x0, y0, z1)], [from, 0, l, 0, l, 1, from, 1]) }
  const slab = (name, points, z) => add(name, points.map(([x, y]) => p3(x, y, z)), points.flat())
  const rect = (name, [x0, x1], [y0, y1], z) => slab(name, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z)
  const cheek = (name, x, corners) => add(name, corners.map(([y, z]) => p3(x, y, z)), corners.flatMap(([y], i) => [y, i >> 1]))
  const pierced = (name, [x0, x1], y, [z0, z1], holes, sink) => {
    const xs = sorted([x0, x1, ...holes.flatMap(([a, b]) => [a, b])])
    for (const [a, b] of pairs(xs)) {
      if (b - a < 1e-3) continue
      const hole = holes.find(([p, q]) => (a + b) / 2 > p && (a + b) / 2 < q)
      if (!hole) { wall(name, [a, y], [b, y], [z0, z1], a); continue }
      const [, , h0, h1] = hole; if (h0 > z0) wall(name, [a, y], [b, y], [z0, h0], a); if (h1 < z1) wall(name, [a, y], [b, y], [h1, z1], a)
      if (fine) { for (const x of [a, b]) wall(name, [x, y], [x, y + sink], [h0, h1]); for (const z of [h0, h1]) rect(name, [a, b], [y, y + sink], z) }
    }
  }

  { const { edge, top: high, floor, rear: back3, column, glass, back, ceiling, columns, doors } = club, [c0, c1] = C.centre, X = [-C.x, C.x], lip = rows[0].front
    const cuts = sorted([...X, ...C.gates.flat()])
    for (const [a, b] of pairs(cuts)) { const gate = C.gates.some(([p]) => p === a); box('wall_main_club_edge', [a, b], [-edge, -lip], [gate ? C.beam_low : low.floor - 0.1, high], gate ? ['low_x', 'high_x'] : ['bottom', 'low_x', 'high_x']) }
    rows.forEach(({ front, back: to, floor: z, below = z }) => { rect('room_main_club_floor', [c0, c1], [-front, -to], z); if (z > below) wall('room_main_club_floor', [c0, -front], [c1, -front], [below, z], c0) })
    for (const x of C.centre) for (const [a, b] of pairs(rows)) wall('room_main_club_floor', [x, -a.front], [x, -b.front], [rows[0].floor - 0.1, a.floor])
    rect('room_main_club_floor', X, [-back3, -back], floor - 0.004)
    for (const x of columns) box('wall_main_club_column', [x - C.column_wide / 2, x + C.column_wide / 2], [-column, -back], [floor, ceiling], ['top', 'bottom', 'low_y'])
    for (const x of X) { cheek('wall_main_club_end', x, [[-edge, low.floor], [-C.end_front, low.floor], [-C.end_front, ceiling], [-edge, high]]); wall('wall_main_club_end', [x, -C.end_front], [x, -back], [low.floor, ceiling]) }
    wall('wall_main_club_glass', [X[0], -glass], [X[1], -glass], [floor, ceiling], X[0])
    rect('wall_main_club_soffit', [-61, 61], [-stadium.shell.stands.main_upper.front[0][0], -back], ceiling)
    const [n0, n1, tall] = C.counter, [t0, t1, high0] = C.desk
    for (const x of doors) if (Math.abs(x) < C.x) box('room_main_club_counter', [x - 0.55, x + 0.55], [-back3 - n0, -back3 - n1], [floor, floor + tall])
    for (const [a, b] of pairs(sorted([...columns, ...doors.filter(x => Math.abs(x) < C.x), ...X]))) { const door = v => doors.includes(v) ? 0.95 : 0.55, side = [a + (Math.abs(a) === C.x ? 0.1 : door(a)), b - (Math.abs(b) === C.x ? 0.1 : door(b))]; if (side[1] - side[0] > 0.5) box('desk_platinum', side, [-back3 - t0, -back3 - t1], [floor, floor + high0]) }
  }

  { const { front, back, z: [z0, z1], window: w, board: [b0, b1], ledge, deck, deckFront, step } = press, x = [-P.x, P.x], y = -front, sink = -P.sill, dark = P.windows, shut = P.shutters, inner = y - 3.4
    pierced('room_press', x, y, [z0, z1], [...dark, ...shut].map(h => [...h, ...w]), sink)
    for (const at of x) wall('room_press', [at, y], [at, -back - 1], [z0, z1])
    rect('room_press', x, [y + 0.12, -back - 1], z1); rect('room_press_under', x, [y, -back], z0)
    for (const [a, b] of dark) wall('room_press_window', [a, y + sink], [b, y + sink], w, a)
    for (const [a, b] of shut) wall('room_press_shutter', [a, y + sink], [b, y + sink], w, a)
    if (fine) for (const [a, b] of [[dark[0][0] - 0.3, dark[2][1] + 0.3], [dark[3][0] - 0.3, dark[4][1] + 0.3]]) { wall('room_press_inner', [a, inner], [b, inner], [z0 + 0.1, z1 - 0.1], a); for (const at of [a, b]) wall('room_press_inner', [at, y + sink], [at, inner], [z0 + 0.1, z1 - 0.1], 0); for (const z of [w[0] - 0.25, z1 - 0.15]) rect('room_press_inner', [a, b], [y + sink, inner], z) }
    P.boards.forEach(([a, b], i) => box(i === 2 ? 'room_press_board_blue' : 'room_press_board', [a, b], [y, y + 0.09], [b0, b1], ['low_y']))
    box('room_press_ledge', [x[0] - 0.3, x[1] + 0.3], [y - 0.2, y + 0.35], ledge, [])
    for (const at of P.posts) box('room_press_ledge', [at - 0.13, at + 0.13], [y - 0.75, y - 0.5], [deck.z, z0], ['top', 'bottom'])
    wall('room_press_under', [x[0], y - P.under], [x[1], y - P.under], [deck.z, z0], x[0]); for (const s of both) { wall('room_press_under', [s * P.x, y - 0.4], [s * P.x, y - P.under], [deck.z, z0]); wall('room_press_ledge', [s * 9.3, y - 1.3], [s * P.x, y - 1.3], [deck.z, z0]) }

    const { sides, middle } = P.desks, m = P.aisles.map(([a, b], i) => i ? a : b), seated = [tread(decks.main_upper, 22), tread(decks.main_upper, 23)], rise = (a, b, at, from, to) => wall('room_press_terrace', [a, -at], [b, -at], [from, to], a), flat = (a, b, from, to, z) => rect('room_press_terrace', [a, b], [-from, -to], z)
    for (const [a, b, wing] of [[x[0], m[0], true], [m[0], m[1], false], [m[1], x[1], true]]) {
      const before = seated[wing ? 0 : 1], foot = step(0).z, n = wing ? sides : middle
      rise(a, b, before.back, before.floor, foot); flat(a, b, before.back, step(0).y, foot)
      for (let i = 0; i < n; i++) { const here = step(i), next = i + 1 < n ? step(i + 1) : deck, end = i + 1 < n || wing ? step(i + 1).y : deckFront; flat(a, b, here.y, end, here.z); rise(a, b, end, here.z, next.z) }
      flat(a, b, wing ? deck.y : deckFront, front + P.under, deck.z)
    }
    for (const at of m) wall('room_press_terrace', [at, -deckFront], [at, -deck.y], [step(middle - 1).z, deck.z])
    for (const s of both) for (let i = 0; i <= sides; i++) { const from = i ? step(i).y : seated[0].back; wall('room_press_terrace', [s * P.x, -from], [s * P.x, -(i < sides ? step(i + 1).y : front + P.under)], [step(i).z - 1.4, step(i).z]) }
    if (fine) for (const [a, b] of P.aisles) for (let i = 1; i <= sides; i++) { const { y: at, z } = step(i); box('room_press_terrace', [a + 0.08, b - 0.08], [-at + 0.34, -at], [z - P.desks.rise, z - P.desks.rise / 2], ['bottom', 'low_y']) }
    for (const { x: [a, b], y: at, z } of desks) { box('room_press_desk', [a, b], [-at - 0.04, -at], [z + 0.06, z + P.desks.high], ['bottom']); box('room_press_desk', [a, b], [-at - P.desks.thick, -at + 0.03], [z + P.desks.high - 0.04, z + P.desks.high], []) }
    { const { x: hx, y: hy, z } = P.hut; box('room_press_penthouse', hx, hy, z, ['bottom', 'low_y']); if (fine) { for (const e of hx) box('room_press_penthouse', [e - 0.14, e + 0.14], [hy[1], hy[1] + 0.14], [z[0], z[1] + 0.12], ['low_y']); box('room_press_penthouse', hx, [hy[1], hy[1] + 0.1], [z[1] - 0.2, z[1] + 0.05], ['low_y']) } }
    for (const s of both) {
      const { x: [a, b], back: into, z } = P.recess, at = -last.back - into, h = lift(z), rim = 0.13
      wall('wall_press_recess', [s * a, at], [s * b, at], h, a); if (fine) for (const [p, q] of [[[a, b], [h[1] - rim, h[1]]], [[a, a + rim], h], [[b - rim, b], h]]) box('wall_press_box', p.map(v => s * v), [at, at + 0.16], q, ['low_y'])
      const { x: c, back: out, z: k } = P.box; box('wall_press_box', c.map(v => s * v), [-last.back - 0.7, -last.back - out], lift(k), ['bottom', 'low_y'])
    }
  }

  { const [y0, h0] = G.front, [y1, h1] = G.rear, t = G.wall, inner = 'gate_players_inner'
    for (const s of both) { const [a, b] = [s * G.half, s * (G.half + t)]; for (const x of [a, b]) cheek('gate_players', x, [[-y0, 0], [-y1, 0], [-y1, h1], [-y0, h0]]); add('gate_players', [p3(a, -y0, h0), p3(b, -y0, h0), p3(b, -y1, h1), p3(a, -y1, h1)]); wall('gate_players', [a, -y0], [b, -y0], [0, h0]); wall(inner, [a, -y1], [a, -G.deep], [-0.1, G.lintel]) }
    box('gate_players', [-G.half - t, G.half + t], [-y1 - 0.25, -y1], [G.lintel, h1], [])
    rect(inner, [-G.half, G.half], [-y1 - 0.25, -G.deep], G.lintel); wall(inner, [-G.half, -G.deep], [G.half, -G.deep], [-0.1, G.lintel], -G.half)
    const [[r0, k0], [r1, k1]] = W.roof
    for (const [a, b] of W.x) {
      const s = Math.sign(a + b), far = s > 0 ? b : a, near = s > 0 ? a : b, w = -W.wall
      box('room_bench', [a, b], [w - 0.18, w], [0, W.wall_top], ['bottom']); for (const [p, q] of pairs(even(near, far - s * 0.3, W.back_panels))) wall('room_bench_panel', [p + s * 0.05, w + 0.03], [q - s * 0.05, w + 0.03], [0.32, W.wall_top - 0.12], p)
      const [[e0, z0], [e1, z1]] = W.end, sideways = [[-e0, 0], [-e1, 0], [-e1, z1], [-e0, z0]]; for (const x of [far, far + s * W.end_thick]) cheek('room_bench', x, sideways); add('room_bench', [p3(far, -e0, z0), p3(far + s * W.end_thick, -e0, z0), p3(far + s * W.end_thick, -e1, z1), p3(far, -e1, z1)]); wall('room_bench', [far, -e1], [far + s * W.end_thick, -e1], [0, z1])
      for (const [p, q] of fine ? pairs(even(a, b, W.panels)) : [[a, b]]) add('room_bench_roof', [p3(p, -r1, k1), p3(q, -r1, k1), p3(q, -r0, k0), p3(p, -r0, k0)], [0, 0, 1, 0, 1, 1, 0, 1])
    }
  }

  { const { posts, glass, back } = ground0, [z0, z1] = B.z, F0 = d.front_wall_back
    for (const s of both) {
      const [a, b] = sorted(B.x.map(x => s * x)), [c0, c1] = sorted(B.side.map(x => s * x)), [m0, m1] = sorted(B.board.x.map(x => s * x)), out = F0 + B.board.out
      if (fine) wall('room_back_ground', [a, glass], [b, glass], [z0, z1], a)
      wall('room_back_ground_inner', [a, fine ? back : glass], [b, fine ? back : glass], [z0, z1], a); if (fine) { for (const x of [a + 0.02, b - 0.02]) wall('room_back_ground_inner', [x, posts], [x, back], [z0, z1]); rect('room_back_ground_inner', [a, b], [glass, back], z0) }
      rect('room_back_ground_inner', [a, b], [F0, back], z1)
      wall('gate_back_board_under', [c0, F0 + 0.9], [c1, F0 + 0.9], [z0, B.side_z + 0.2]); for (const x of [c0, c1]) wall('gate_back_board_under', [x, posts], [x, F0 + 0.9], [z0, B.side_z + 0.2]); rect('gate_back_board_under', [c0, c1], [posts, F0 + 0.9], B.side_z + 0.18)
      box('wall_back_board', [m0, m1], [out, out + 0.08], B.board.z, [])
    }
    const half = B.x[0], end = F0 + B.centre_deep; for (const x of [-half, half]) wall('gate_back_center', [x, posts], [x, end], [z0, B.centre_z]); wall('gate_back_center', [-half, end], [half, end], [z0, B.centre_z]); rect('gate_back_center', [-half, half], [F0, end], B.centre_z)
    const { x: fx, out, high } = B.fence; box('wall_back_se_fence', fx, [F0 + out, F0 + out + 0.07], [0, high])
    for (const s of both) for (const [x, high] of T.at) { const y = mid.front + T.behind, z = mid.floor + high; box('gate_back_board', [s * x - T.wide / 2, s * x + T.wide / 2], [y - 0.07, y], [z, z + T.high], []) }
  }

  { const X = A.x, [c0, c1] = A.curb, [b0, b1] = A.band, back = 'room_family', T0 = terrace, { x: cx, tip: [ty, tz] } = A.canopy, lid = 0.14
    rect('side_family_step', X, [front6.back - 0.02, T0], front6.floor - 0.004); wall('wall_family_foot', [X[0], T0], [X[1], T0], [front6.floor - 0.1, c0], X[0]); box('wall_family_terrace_front', X, [T0 - 0.03, T0 + 0.14], [c0, c1], [])
    rect('side_family_terrace', X, [T0, A.wall], A.floor)
    pierced(back, X, A.wall, [A.floor, b1 - 0.1], [...A.windows.map(([a, b, z]) => [a, b, z, b0 - 0.06]), ...A.openings.map(([a, b]) => [a, b, A.floor, b0 - 0.06])], 0.22)
    for (const [a, b, z] of A.windows) { wall('room_family_window', [a, A.wall + 0.22], [b, A.wall + 0.22], [z, b0 - 0.06], a); if (fine) wall('room_family_inner', [a, A.wall + 0.5], [b, A.wall + 0.5], [z - 0.2, b0], a) }
    if (!fine) for (const [a, b] of A.openings) wall('room_family_window', [a, A.wall + 0.9], [b, A.wall + 0.9], [A.floor, b0], a)
    if (fine) for (const [a, b] of A.openings) {
      const end = A.wall + 2
      wall('room_family_inner', [a, end], [b, end], [A.floor, b0], a)
      for (const x of [a, b]) wall(back, [x, A.wall + .22], [x, end], [A.floor, b0])
      for (const z of [A.floor, b0 - .06]) rect('room_family_inner', [a, b], [A.wall + .22, end], z)
    }
    for (const [a, b] of [[X[0], -cx], [cx, X[1]]]) wall(back, [a, A.front], [b, A.front], [b0, b1], a); wall(back, [-cx, A.front + 0.02], [cx, A.front + 0.02], [b0, b1], -cx)
    rect(back, X, [A.front, A.wall], b0)
    for (const x of X) { cheek(back, x, [[A.front, b0], [A.wall, A.floor - 1], [A.rear, A.floor + 1], [A.rear, b1]]); cheek(back, x, [[A.front, b0], [A.rear, b0], [A.rear, A.rear_top], [A.front, b1]]); for (const e of [0, 0.12]) { const w = x - Math.sign(x) * e; cheek('wall_family_side', w, [[T0, A.floor - 1], [A.wall, A.floor - 1], [A.front, b0], [T0, c1]]) } add('wall_family_side', [p3(x, T0, c1), p3(x - Math.sign(x) * 0.12, T0, c1), p3(x - Math.sign(x) * 0.12, A.front, b0), p3(x, A.front, b0)]) }
    const sheet = (name, x0, x1, [ya, za], [yb, zb], thick) => { add(name, [p3(x0, ya, za), p3(x1, ya, za), p3(x1, yb, zb), p3(x0, yb, zb)], [x0, 0, x1, 0, x1, 1, x0, 1]); add(name, [p3(x0, ya, za - thick), p3(x1, ya, za - thick), p3(x1, yb, zb - thick), p3(x0, yb, zb - thick)]); wall(name, [x0, ya], [x1, ya], [za - thick, za]); for (const x of [x0, x1]) cheek(name, x, [[ya, za - thick], [yb, zb - thick], [yb, zb], [ya, za]]) }
    sheet('room_family_roof', X[0] - 0.02, X[1] + 0.02, [A.front - 0.06, b1 + 0.08], [A.rear, A.rear_top], 0.1); sheet('room_family_canopy', -cx, cx, [ty, tz], [A.front - 0.06, b1 + 0.09], lid)
  }

  { const X = [-R.x, R.x], { front: y, low: z, sill, window: h, wall: into, boards } = top, [g0, g1] = R.glass, face = 'room_back_top', deep = y + R.deep
    pierced(face, [X[0], g0 - 0.1], y, [sill, R.top], R.windows.map(w => [...w, ...h]), 0.2); for (const [a, b] of R.windows) wall('room_back_top_glass', [a, y + 0.2], [b, y + 0.2], h, a)
    wall('room_back_top_glass', [g0, y + 0.06], [g1, y + 0.06], [sill, h[1]], g0); wall(face, [g0 - 0.1, y], [g1 + 0.25, y], [h[1], R.top], 0)
    if (fine) { wall('room_back_top_inner', [X[0], deep], [X[1], deep], [sill, R.top], X[0]); for (const at of [X[0] + 0.02, g0, X[1] - 0.02]) wall('room_back_top_inner', [at, y + 0.1], [at, deep], [sill, R.top]); for (const v of [sill, R.top - 0.05]) rect('room_back_top_inner', X, [y + 0.1, deep], v) }
    wall('room_back_top_frame', [X[0], y], [X[1], y], [z, sill], X[0]); rect('room_back_top_frame', X, [y, into], z); for (const at of X) wall('room_back_top_frame', [at, y], [at, into], [z, R.top])
    boards.forEach(([a, b], i) => box(i === R.boards.navy ? 'room_back_top_board_navy' : 'room_back_top_board', [a, b], [y - R.boards.thick, y], [z + 0.06, sill - 0.06], ['high_y']))
    for (const x of R.columns) box('room_back_top_column', [x - R.column / 2, x + R.column / 2], [y + 0.02, y + 0.02 + R.column], [rear.floor - 0.1, z], ['top', 'bottom'])
    const step = rear.floor + R.floor, half = mix(step, z, 0.45); wall('wall_back_top_recess', [X[0], into], [X[1], into], [half, z], X[0]); wall('wall_back_top_foot', [X[0], into - 0.02], [X[1], into - 0.02], [step - 0.3, half], X[0]); rect('wall_back_top_foot', X, [y, into], step)
  }

  { const [[lx0, ly0], [lx1, ly1]] = F.lawn, x = PITCH.length / 2, y = PITCH.width / 2, zone = (name, [[x0, y0], [x1, y1]], z) => rect(name, [x0, x1], [y0, y1], z)
    zone('side_lawn', [[-lx1, ly0], [-x, ly1]], 0); zone('side_lawn', [[x, ly0], [lx1, ly1]], 0); zone('side_lawn', [[-x, ly0], [x, -y]], 0); zone('side_lawn', [[-x, y], [x, ly1]], 0)
    rect('side_south_turf', F.south_turf, [-38.5, ly1], -0.02); rect('side_north_turf', F.north_turf, [ly0, ly1], 0)
    zone('side_main_paving', F.main_paving, 0); zone('side_main_turf', F.main_turf, 0); zone('side_teal_strip', F.teal_strip, 0)
    const [[p0, q0], [p1, q1]] = F.back_pale, [[r0], [r1]] = F.back_red; zone('side_back_paving', [[p0, q0], [r0, q1]], 0); zone('side_back_paving', [[r1, q0], [p1, q1]], 0); zone('side_back_red_paving', [[r0, q0], [r1, q1]], 0)
    zone('side_corner_floor', F.ne_corner, 0); zone('side_back_paving', F.nw_corner, -0.02); zone('side_back_paving', F.sw_corner, -0.02)
    const [m0, m1] = F.mat_x, [n0, n1] = F.mat_y; rect('side_bench_floor', [-12.4, 12.4], [-G.deep, -39.3], 0.02); slab('side_players_mat', [[-m0, n0], [m0, n0], [m1, n1], [-m1, n1]], 0.04)
    for (const at of F.lines.y) for (const l of F.lines.x) rect('side_back_ground_line', l, [at - F.lines.wide / 2, at + F.lines.wide / 2], 0.03)
  }

  { const turn = { low_x: 'high_x', high_x: 'low_x' }, strip = (name, [at, y0, y1], t, seen) => { const x = sorted([at, at + t * D.thick]); box(name, x, [y0, y1], [0.03, D.high], ['bottom', turn[seen]]); box('side_led_back', x, [y0, y1], [0.03, D.high], ['bottom', 'top', 'low_y', 'high_y', seen]) }
    strip('side_led_north', D.north, 1, 'low_x'); strip('side_led_south', D.south, -1, 'high_x')
  }

  { const { nw_gate: g, nw_wall: w, nw_canopy: c, ne_gate: n, ne_wall: r, se_hedge: h, sw_shed: s } = Q, middle = (g.y[0] + g.y[1]) / 2
    for (const [a, b] of [[g.y[0], middle - 0.02], [middle + 0.02, g.y[1]]]) box('gate_nw_red', [g.x, g.x + 0.06], [a, b], g.z, [])
    wall('wall_nw_blue', [w.x, w.y[0]], [w.x, w.y[1]], [-0.3, w.top]); wall('wall_nw_blue', [w.x, w.y[1]], [w.x + 14, w.y[1]], [-0.3, w.top]); box('side_nw_canopy', c.x, c.y, c.z, [])
    for (const [x, y, z] of Q.nw_huts) box('side_nw_low_buildings', x, y, [-0.5, z])
    box('gate_ne_panel', [n.x, n.x + 0.06], n.y, [-0.05, n.top]); wall('wall_ne_retaining', [r.x, r.y[0]], [r.x, r.y[1]], [-0.5, r.top], r.y[0]); rect('wall_ne_retaining', [r.x, r.x + 9], r.y, r.top)
    for (const [[x0, y0], [x1, y1]] of pairs(h.line)) box('side_se_hedge', [x0 - h.wide, x1], [y0, y1], [-0.4, h.top]); box('side_sw_shed', s.x, s.y, [-0.5, s.top])
  }

  { const inner = [59.5, 45], n = 24, hub = [0, 3], polar = (k, far) => [far * Math.cos(k / n * 2 * Math.PI), hub[1] + far * Math.sin(k / n * 2 * Math.PI)], near = k => { const [x, y] = polar(k, 1).map((v, i) => v - hub[i]), f = Math.min(inner[0] / Math.max(Math.abs(x), 1e-6), (inner[1] - hub[1]) / Math.max(Math.abs(y), 1e-6)); return [x * f, hub[1] + y * f] }
    for (let k = 0; k < n; k++) { slab('side_ground', [near(k), near(k + 1), polar(k + 1, 130), polar(k, 130)], -0.08); slab('side_ground', [polar(k, 130), polar(k + 1, 130), polar(k + 1, 640), polar(k, 640)], -0.08) }
  }

  const Z = O.ground, facade = (name, style, [x0, y0], [x1, y1], [z0, z1], [e0, e1] = [z1, z1], from = 0, base = Z) => { const u = style * WIDE + from, v = u + Math.hypot(x1 - x0, y1 - y0); add(name, [p3(x0, y0, z0), p3(x1, y1, z0), p3(x1, y1, e1), p3(x0, y0, e0)], [u, z0 - base, v, z0 - base, v, e1 - base, u, e0 - base]) }
  const lidded = (name, style, points, z) => { const u = style * WIDE; add(name, points.map(([x, y]) => p3(x, y, z)), points.flatMap(() => [u, 0])) }
  // 南西の長い棟。屋上の塔屋はベランダの手前へ突き抜けない。
  const south = O.blocks.filter(([name]) => name === 'far_blocks_s')
  const length = ([, [[x, y], [u, v]]]) => Math.hypot(u - x, v - y)
  const wing = south.filter(([, , , [style]]) => O.styles[style][1] === 'bands').sort((a, b) => length(b) - length(a))[0]
  for (const building of O.blocks) {
    const [name, corners, high, looks] = building
    if (fine && building === wing) {
      const [a, b] = corners, rise = (high - Z) / 10, depth = 1.48
      const [x, y] = b.map((v, i) => v - a[i]), run = Math.hypot(x, y)
      const at = (t, d) => [a[0] + t * x - d * y / run, a[1] + t * y + d * x / run]
      facade(name, SOUTH_WINDOW, at(0, depth), at(1, depth), [Z, high])
      for (let j = 0; j < 10; j++) {
        const z = Z + j * rise
        facade(name, SOUTH_PARAPET, a, b, [z, z + 1.02])
        lidded(name, SOUTH_WALL, [a, b, at(1, depth), at(0, depth)], z + 1.02)
        lidded(name, SOUTH_WINDOW, [a, b, at(1, depth), at(0, depth)], z)
      }
      for (let j = 0; j <= 10; j++) {
        const t = j / 10
        facade(name, SOUTH_WALL, at(t, .06), at(t, depth), [Z, high])
        facade(name, SOUTH_WALL, at(t, .06), at(t + .31 / run, .06), [Z, high])
      }
      facade(name, SOUTH_WALL, a, b, [high - .62, high])
      continue
    }
    if (fine && wing && name === 'far_blocks_s' && O.styles[looks[0]][1] === 'blank') {
      const [a, b] = corners
      const at = t => a.map((x, i) => mix(x, b[i], t))
      facade(name, SOUTH_WALL, a, b, [wing[2], high - 2.6])
      facade(name, SOUTH_WALL, at(.31), at(.71), [high - 2.6, high])
      continue
    }
    pairs(corners).forEach(([a, b], i) => facade(name, looks[i], a, b, [Z, high]))
    if (corners.length > 2) lidded(name, looks[0], corners.length > 3 ? corners.slice(0, 4) : [...corners, corners[2]], high)
  }
  { const name = 'far_apartment_nw', { x: [x0, x1], y: [y0, y1], top: high, bays, floors, pier, hut } = N, rise = (high - Z) / floors, wide = (y1 - y0 - pier) / bays, back = x0 + 1.5
    facade(name, RECESS, [back, y0], [back, y1], [Z, high])
    for (let i = 0; i <= bays; i++) { const y = y0 + i * wide; facade(name, WALL, [x0, y], [x0, y + pier], [Z, high]); for (const e of [y, y + pier]) facade(name, WALL, [x0, e], [back, e], [Z, high]) }
    for (let k = 0; k < floors; k++) for (let i = 0; i < bays; i++) { const z = Z + k * rise, a = [x0 + 0.05, y0 + pier + i * wide], b = [x0 + 0.05, y0 + (i + 1) * wide]; facade(name, PARAPET, a, b, [z, z + 1.12]); if (fine) { lidded(name, PARAPET, [a, b, [back, b[1]], [back, a[1]]], z - 0.12); facade(name, HOLE, [back - 0.04, a[1] + 0.9], [back - 0.04, a[1] + 2.7], [z + 0.9, z + 2.2]) } }
    facade(name, WALL, [x0, y0 + 0.1], [x0, y1], [high - 0.7, high]); facade(name, WALL, [x0, y1], [x1, y1], [Z, high]); facade(name, WALL, [x0, y0], [x1, y0], [Z, high]); lidded(name, WALL, [[x0, y0], [x0, y1], [x1, y1], [x1, y0]], high)
    for (const x of N.side_windows) for (let k = 1; k < floors; k++) { const z = Z + k * rise + 1.0; facade(name, HOLE, [x, y1 + 0.04], [x + (x === N.side_windows[0] ? 0.7 : 1.5), y1 + 0.04], [z, z + 1.45]) }
    const [[hx0, hx1], [hy0, hy1], hz] = hut; facade(name, WALL, [hx0, hy0], [hx0, hy1], [high, hz]); facade(name, WALL, [hx0, hy1], [hx1, hy1], [high, hz]); lidded(name, WALL, [[hx0, hy0], [hx0, hy1], [hx1, hy1], [hx1, hy0]], hz)
  }
  { const name = 'far_tower_n', { x: [x0, x1], y: [y0, y1], eaves, ridge } = O.tower_n, m = (y0 + y1) / 2; facade(name, TOWER, [x0, y0], [x0, m], [Z, eaves], [eaves, ridge]); facade(name, TOWER, [x0, m], [x0, y1], [Z, eaves], [ridge, eaves], m - y0); for (const y of [y0, y1]) facade(name, TOWER, [x0, y], [x1, y], [Z, eaves]); for (const y of [y0, y1]) { const u = TOWER * WIDE; add(name, [p3(x0, y, eaves), p3(x1, y, eaves), p3(x1, m, ridge), p3(x0, m, ridge)], [u, 0, u, 0, u, 0, u, 0]) } }
  { const name = 'far_viaduct', { front: line, wide, beam: [b0, b1], fence, under, pier, pier_step: step, gantries, gantry_top: high } = V, at = x => { const [[x0, y0], [x1, y1]] = pairs(line).find(([, b]) => x <= b[0]) ?? pairs(line).at(-1); return mix(y0, y1, (x - x0) / (x1 - x0)) }; let from = 0
    for (const [a, b] of pairs(line)) {
      const back = p => [p[0], p[1] - wide], long = Math.hypot(b[0] - a[0], b[1] - a[1])
      facade(name, BEAM, a, b, [b0, b1], undefined, from % 200, b0); facade(name, SLAT, a, b, [b1, fence], undefined, from % 200, b1); facade(name, SLAT, back(a), back(b), [b1, fence - 0.4], undefined, 0, b1); lidded(name, BEAM, [a, b, back(b), back(a)], b1); lidded(name, HOLE, [a, b, back(b), back(a)], b0); from += long
      facade(name, SHOP, [a[0], a[1] - 4.5], [b[0], b[1] - 4.5], [Z, b0], undefined, from % 150)
    }
    for (let x = V.x[0] + 4; x < V.x[1]; x += step) { const y = at(x) - 0.7; facade(name, PIER, [x - pier / 2, y], [x + pier / 2, y], [Z, b0]); for (const e of both) facade(name, PIER, [x + e * pier / 2, y], [x + e * pier / 2, y - 1.6], [Z, b0]) }
    for (const x of gantries) { const y = at(x) - 0.4, bar = (p, q) => box('far_viaduct_gantry', [x - 0.17, x + 0.17], p, q, ['bottom']); for (const e of [y, y - wide + 0.8]) bar([e - 0.17, e + 0.17], [b1, high - 0.6]); bar([y - wide + 1.4, y - 0.6], [high - 0.34, high]); for (const [e, f] of [[y, y - 0.6], [y - wide + 0.8, y - wide + 1.4]]) for (const t of both) add('far_viaduct_gantry', [p3(x + t * 0.17, e - 0.17, high - 0.6), p3(x + t * 0.17, e + 0.17, high - 0.6), p3(x + t * 0.17, f, high), p3(x + t * 0.17, f, high - 0.34)]) }
  }
  { const roof = 'far_athletic_roof', body = 'far_athletic_wall', { line, low: [l0, l1], port: [w0, w1], port_back: deep, lip: [e0, e1], dome, soffit, soffit_back: under } = H
    const out = line.map((p, i) => { const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], t = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...t); return [-t[1] / l, t[0] / l] }), drop = i => line[i][2] ?? 0, at = (i, far, z) => p3(line[i][0] + out[i][0] * far, line[i][1] + out[i][1] * far, z - drop(i))
    const sheet = (name, style, i, [f0, z0], [f1, z1], from) => { const l = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]), u = style * WIDE + from; add(name, [at(i, f0, z0), at(i + 1, f0, z0), at(i + 1, f1, z1), at(i, f1, z1)], [u, z0 - Z, u + l, z0 - Z, u + l, z1 - Z, u, z1 - Z]) }
    let from = 0; for (let i = 0; i < line.length - 1; i++) {
      for (const [p, q] of pairs([[0, e1], ...dome])) sheet(roof, WHITE, i, p, q, from); sheet(roof, WHITE, i, [0, e0], [0, e1], from); sheet(roof, SEAM, i, [0, e0], [deep, w1], from); sheet(roof, PORT, i, [deep, w0], [deep, w1], from)
      sheet(roof, WHITE, i, [0.2, l1], [deep, w0], from); sheet(roof, i === 5 ? RED : WHITE, i, [0.2, l0], [0.2, l1], from)
      sheet(roof, SEAM, i, [0.2, l0], [under, soffit], from); const [a, b] = [i, i + 1].map(k => [line[k][0] + out[k][0] * under, line[k][1] + out[k][1] * under]); facade(body, RIB, a, b, [Z, soffit - drop(i)], [soffit - drop(i), soffit - drop(i + 1)], from); from += Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1])
    }
    const side = pairs(line).map(([a, b], i) => ({ a, b, i })).filter(({ i }) => i < 6)
    for (const { a, b, i } of side) for (const t of [0.15, 0.45, 0.75]) { const [x, y] = [mix(a[0], b[0], t) + out[i][0] * (under - 2.4), mix(a[1], b[1], t) + out[i][1] * (under - 2.4)]; if (x > H.panel[0][0] - 1) continue; facade(body, WHITE, [x - 0.35, y + 0.25], [x + 0.35, y - 0.25], [Z, soffit - drop(i) - 0.3]) }
    pairs(H.panel).forEach(([a, b], i) => facade(body, i ? RIB : WHITE, a, b, [Z, H.panel_top]))
  }

  const ball = (name, [x, y], [z0, z1], r, id, tint, [n, m]) => {
    const u0 = (id * 3 + tint) * 10, middle = (z0 + z1) / 2, at = (i, j) => { const up = (j / m - 0.5) * Math.PI, a = (i % n) / n * 2 * Math.PI, end = j === 0 || j === m, q = end ? 0 : r * Math.cos(up) * (0.84 + 0.32 * odd(id * 31 + (i % n) * 7 + j * 13)); return p3(x + q * Math.cos(a), y + q * Math.sin(a), middle + (z1 - z0) / 2 * Math.sin(up) + (end ? 0 : 0.12 * r * (odd(id * 17 + i % n + j * 5) - 0.5))) }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const [p, q, v, w] = [i / n * 9, (i + 1) / n * 9, j / m, (j + 1) / m]; add(name, [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], [u0 + p, v, u0 + q, v, u0 + q, w, u0 + p, w]) }
  }
  { let id = 0; for (const [name, list] of trees) for (const [x, y, r, high, tint] of list) {
    const low = Math.max(high * 0.16, high - 2.7 * r), tall = high - low; id++
    if (!fine) { ball(name, [x, y], [low - 1, high], r, id, tint, [7, 4]); continue }
    ball(name, [x, y], [low, high * 0.95], r * 0.82, id, tint, [9, 5])
    for (let k = 0; k < 5; k++) { const a = 6.28 * (k / 5 + 0.16 * odd(id * 5 + k)), out = r * (k === 4 ? 0.25 : 0.52), size = r * (0.46 + 0.16 * odd(id + k * 9)), crest = k === 4 ? high : low + tall * (0.5 + 0.42 * odd(id * 3 + k * 7)); ball(name, [x + out * Math.cos(a), y + out * Math.sin(a)], [Math.max(low, crest - 2.1 * size), crest], size, id + 60 * (k + 1), tint, [7, 4]) }
    // 上に伸びる房で樹冠の稜線を崩す。写真で測った最高点は越えない。
    for (let k = 0; k < 8; k++) {
      const seed = id * 89 + k, a = (k + odd(seed) * .55) * Math.PI / 4
      const size = r * (.21 + .13 * odd(seed + 9)), out = r * (.49 + .28 * odd(seed + 31))
      const crest = high - r * (.1 + .57 * odd(seed + 17))
      const center = [x + out * Math.cos(a), y + out * Math.sin(a)]
      ball(name, center, [crest - 2.7 * size, crest], size, id + 60 * (k + 6), tint, [5,3])
    }
    facade(name, 0, [x - 0.25, y], [x + 0.25, y], [Z, low + 1]); facade(name, 0, [x, y - 0.25], [x, y + 0.25], [Z, low + 1])
  } }

  { const { far, line, from: eye } = O.mountains, at = ([deg, tall]) => [far * Math.cos(deg * Math.PI / 180), far * Math.sin(deg * Math.PI / 180), eye + far * Math.tan(tall * Math.PI / 180)]; let u = 0
    for (const [p, q] of pairs(line)) { const [a, b] = [at(p), at(q)], v = u + Math.hypot(b[0] - a[0], b[1] - a[1]); add('far_mountains', [p3(a[0], a[1], Z), p3(b[0], b[1], Z), p3(...b), p3(...a)], [u, 0, v, 0, v, b[2], u, a[2]]); u = v }
  }
  { const { far, low: h0, high: h1 } = O.town; for (let deg = 0, i = 0; deg < 360; i++) { const wide = 1.6 + 2.2 * odd(i * 3 + 1), r = far + 70 * odd(i * 7), high = mix(h0, h1, odd(i * 5 + 2)) * (r / far), at = a => [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)]; facade('far_town', TOWN + i % 4, at(deg), at(deg + wide), [Z, high]); deg += wide * 0.94 } }
  for (const [x, y, w, z0, z1] of O.racks) {
    const name = 'far_lamp_rack', l = Math.hypot(x, y)
    const at = d => [x - y / l * d, y + x / l * d]
    const plate = (a, b, lo, hi) => wall(name, at(a), at(b), [lo, hi])
    const half = w / 2
    for (const k of [-1, 1]) plate(k * w / 4 - .18, k * w / 4 + .18, Z, z0)
    if (!fine) { plate(-half, half, z0, z1); continue }
    // 遠くの照明台。枠の間から空が抜ける。列数と灯具の間隔は推定。
    const rows = Math.round((z1 - z0) / 1.25), count = Math.round(w / 1.08)
    const dx = w / count, dz = (z1 - z0) / rows
    for (let j = 0; j <= rows; j++) {
      const z = z0 + j * dz
      plate(-half, half, z - .08, z + .08)
      if (j === rows) break
      for (let i = 0; i < count; i++) {
        const a = -half + i * dx
        plate(a + .16, a + dx - .16, z + .08, z + dz - .26)
      }
    }
    for (let i = -2; i <= 2; i++) plate(i * w / 4 - .075, i * w / 4 + .075, z0, z1)
    for (const k of [-1,1]) {
      const a = k * w / 4, b = -a, bottom = z0 - w * .45
      add(name, [p3(...at(a - .12), bottom), p3(...at(a + .12), bottom), p3(...at(b + .12), z0), p3(...at(b - .12), z0)])
    }
  }
}
