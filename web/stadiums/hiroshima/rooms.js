import { d, stadium } from './geometry.js'
import { block, mix, p3, pairs } from './pen.js'
import { PITCH } from '../../src/field.js'

const S = stadium.shell.rooms, { levels: L, columns: C, back3: B3, back4: B4, back2: B2, glass4: G, ceiling: T, broadcast: X, press: P, camera_stand: K, north_doors: N, gates: E, ground: F, boards: D, bench: W, corner_deck: Q, around: O } = S, northWall = stadium.shell.roof.north_wall.x, edge4 = stadium.shell.stands.terrace_4f.corner_north_edge
const hex = v => parseInt(v.slice(1), 16), sides = [[-1, 'main'], [1, 'back']], span = (from, to, step) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step), odd = n => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5; return v - Math.floor(v) }

export const light = {
  room_column: 0x23232b, room_ceiling: 0x3a393c, room_3f_floor: 0x8f8a84, room_4f_floor: 0x9a9793, room_3f_back: 0x74553d, room_3f_oak: 0x9a7145, room_4f_back: 0x7d5c42, room_dark: 0x1f2024, room_2f_floor: 0xb9ac98, room_2f_back: 0xe6e3dc, room_pale: 0xd6b78e, room_low_wall: 0x5f5650, room_door_light: 0xe9ead8, room_4f_glass: 0x6b6253, room_4f_inner: 0x8a5f3c,
  room_broadcast_box: hex(X.colour), room_broadcast_wing: 0x2c2f37, room_broadcast_window: 0x565c66, room_broadcast_sky: 0xc9dcea, room_broadcast_view: 0xbcd6e6, room_press_window: 0x23262c, room_press_view: 0x9db4c2, room_press_wall: 0x24262b, room_camera_stand: hex(K.colour), door_north_4f: 0x1b1d21, door_north_light: 0xe8edf0,
  room_gate_inner: 0x6e757b, room_gate_door: hex(E.door), room_gate_ramp: hex(F.pave), room_gate_light: 0xd9cdb8, room_gate_plate: 0x8e9498, room_gate_post: 0x747b82, room_gate_head: 0x26282b, room_gate_dark: 0x1d1e22, room_south_under: 0x1d1e22, room_corner_floor: 0x9a9da0, room_corner_wall: 0xd2d4d5, out_deck_roof: 0xf2f3f4,
  pitch_kerb: hex(F.kerb_colour), pitch_drain_grate: hex(F.lid_colour), pitch_drain_plate: hex(F.plate_colour), pitch_turf_band: 0x93b765, pitch_lawn_rim: 0x5da548, pitch_gate_floor: hex(F.pave), pitch_tech_area: 0xf4f6f4, pitch_floor_box: 0x8c949c, pitch_led_board: hex(D.colour), pitch_led_back: 0x24282a, pitch_bench_frame: 0x9aa0a4, pitch_bench_roof: 0xc3cfd4,
  out_ground: 0x9a9d92, out_sw_buildings: 0xd9d6d4, out_se_buildings: 0xc9d1d8, out_north_buildings: 0xe6e3e6, out_town: 0xcfccc8, out_se_arch_roof: hex(O.arch.colour), out_sw_trees: 0x8b9366, out_se_trees: 0xa09a5e, out_back_view: 0xa9ab57, out_back_house: hex(O.near_house.colour), out_under_terrace: 0x87905f, out_under_wall: 0xcfbb9f, out_under_column: hex(C.corner_colour), out_sw_hills: 0xb4bfc8, out_nw_hills: 0x8d9c98
}
export const clear = ['room_4f_glass', 'room_broadcast_window', 'room_broadcast_sky', 'room_press_window', 'pitch_bench_roof']
export const ground = ['pitch_kerb', 'pitch_drain_grate', 'pitch_drain_plate', 'pitch_turf_band', 'pitch_lawn_rim', 'pitch_gate_floor', 'pitch_tech_area']

export const houses = [...O.sw, ...O.se, ...O.north]
export const town = ['#dcdcda', '#c9c4bd', '#e4e2de', '#b9bec2', '#d3c3b2']
export const columnsX = span(-C.last, C.last, C.step), columnsY = span(-C.north_last, C.north_last, C.north_step)
const face = C.thick / 2
export const bays = sides.flatMap(([side, key]) => { const g = G[key]; return columnsX.filter(x => x >= g.from && x < g.to).map(x => ({ side, y: side * g.front, rear: side * g.rear, x: [x + face, x + C.step - face], middle: x + C.step / 2, through: g.through?.[0] === x })) })
const both = [-1, 1], plates = both.flatMap(end => both.flatMap(t => span(F.plate_first, F.plate_first + 4 * F.plate_step, F.plate_step).map(y => [end * F.plate_x, t * y])))
// ベンチの前の破線：両端の直角の印と、間の短い線。[x0, x1, y0, y1]
export const dashes = F.tech.x.flatMap(([a, b]) => { const [y0, y1] = F.tech.y, w = 0.1, gap = (b - a - 2 - F.tech.dashes * F.tech.dash) / (F.tech.dashes + 1); return [[a, a + w, y0, y1], [b - w, b, y0, y1], [a, a + 1, y1 - w, y1], [b - 1, b, y1 - w, y1], ...span(0, F.tech.dashes - 1, 1).map(i => { const x = a + 1 + gap + i * (gap + F.tech.dash); return [x, x + F.tech.dash, y1 - w, y1] })] })

export function build(add, fine) {
  const box = (name, x, y, z, skip) => block(add, name, x, y, z, skip)
  const wall = (name, [x0, y0], [x1, y1], [z0, z1], from = 0) => { const l = from + Math.hypot(x1 - x0, y1 - y0); add(name, [p3(x0, y0, z0), p3(x1, y1, z0), p3(x1, y1, z1), p3(x0, y0, z1)], [from, 0, l, 0, l, 1, from, 1]) }
  const slab = (name, points, z) => add(name, points.map(([x, y]) => p3(x, y, z)), points.flatMap(([x, y]) => [x, y]))
  const rect = (name, [x0, x1], [y0, y1], z) => slab(name, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z)

  const seam3 = d.lower_back_long, seam4 = d.lower_back_long + 0.02, lowEnd = -68.9, highEnd = 63
  for (const [side] of sides) {
    for (const x of columnsX) box('room_column', [x - face, x + face], C.side.map(y => side * y).sort((a, b) => a - b), [L.floor3, L.deep4], ['top', 'bottom'])
    for (const x of columnsX.filter(x => side > 0 && B4.runs.some(([a, b, what]) => what === 'open' && x > a - 1 && x < b + 1))) box('room_column', [x - 0.4, x + 0.4], [C.rear - 0.4, C.rear + 0.4], [L.floor3, L.deep4], ['top', 'bottom'])
    const rear = side < 0 ? B3.main : 85
    rect('room_3f_floor', [lowEnd, 85], [side * seam3, side * rear], L.floor3)
    rect('room_4f_floor', [lowEnd, highEnd], [side * seam4, side * (side < 0 ? G.main.rear : L.outer)], L.floor4)
    rect('room_ceiling', [lowEnd, 58], [side * 60.7, side * L.step3], L.soffit3); wall('room_ceiling', [lowEnd, side * L.step3], [77, side * L.step3], [L.soffit3, T.between3]); rect('room_ceiling', [lowEnd, 85], [side * L.step3, side * rear], T.between3)
    rect('room_ceiling', [lowEnd, highEnd], [side * 60.4, side * L.step4], L.soffit4)
    const roomed = side < 0 ? [G.main.from, G.main.to] : [G.back.from, G.back.to], deep = side < 0 ? G.main.rear : L.outer
    for (const [a, b] of [[lowEnd, roomed[0]], [roomed[1], highEnd]]) { wall('room_ceiling', [a, side * L.step4], [b, side * L.step4], [L.soffit4, T.between4]); rect('room_ceiling', [a, b], [side * L.step4, side * deep], T.between4) }
    for (const x of roomed) wall('room_ceiling', [x, side * L.step4], [x, side * (side < 0 ? deep : G.back.rear)], [L.soffit4, T.between4])
    if (fine) for (const x of columnsX) {
      box('room_ceiling', [x - T.beam / 2, x + T.beam / 2], [side * L.step3, side * rear].sort((a, b) => a - b), [L.deep3, T.between3], ['top', 'low_y', 'high_y'])
      if (x < roomed[0] || x > roomed[1]) box('room_ceiling', [x - T.beam / 2, x + T.beam / 2], [side * L.step4, side * deep].sort((a, b) => a - b), [L.deep4, T.between4], ['top', 'low_y', 'high_y'])
    }
  }
  for (const y of columnsY) box('room_column', C.north, [y - face, y + face], [L.floor3, L.deep3], ['top', 'bottom'])
  for (const side of [-1, 1]) rect('room_3f_floor', [d.lower_back_north, B3.north], [side * 47, side * seam3], L.floor3); rect('room_3f_floor', [d.lower_back_north, B3.north3.at[1]], [-47, 47], L.floor3)
  { const { at, back: [k0, k1], doors, door } = B3.north3, cuts = [-47, 47, ...[-1, 1].flatMap(t => [t * k0, t * k1, ...doors.flatMap(v => [t * v, t * (v + door)])])].sort((a, b) => a - b); for (const [a, b] of pairs(cuts)) { if (b - a < 0.02) continue; const m = Math.abs(a + b) / 2, x = at[m > k0 && m < k1 ? 1 : 0], open = doors.some(v => m > v && m < v + door); wall(open ? 'room_dark' : 'room_3f_back', [x + (open ? 0.2 : 0), a], [x + (open ? 0.2 : 0), b], [L.floor3, T.between3], a + 47) } }
  rect('room_4f_floor', [75.86, northWall], [-56, 56], L.floor4)
  rect('room_ceiling', [d.terrace_front_north + 0.1, B3.north], [-L.step3, L.step3], L.soffit3)
  for (const side of [-1, 1]) {
    slab('room_3f_floor', [[58.2, side * seam3], [d.lower_back_north, side * 45.5], [B3.north, side * 45.5], [B3.north, side * seam3]], L.floor3)
    slab('room_ceiling', [[57.3, side * 60.7], [72.9, side * 45.4], [77, side * 45.4], [77, side * L.step3]], L.soffit3)
    const inner = [highEnd, side * seam4], outer = [77, side * 57.5]; slab('room_4f_floor', [...edge4.map(([x, y]) => [x, side * y]), outer, inner], L.floor4); slab('room_4f_floor', [inner, outer, [70, side * 63.8], [highEnd, side * 70.1]], L.floor4)
  }
  const run = (side, at, runs, [z0, z1], wood, low, deep) => {
    for (const [a, b, what] of runs) {
      const y = side * at, back = side * deep
      if (what === 'open') { wall('room_low_wall', [a, back], [b, back], [z0, low], a); for (const x of [a, b]) wall('room_dark', [x, y], [x, back], [z0, z1]) }
      else if (what === 'door' || what === 'glass') { const inner = y + side * 0.35; wall(what === 'door' ? 'room_door_light' : 'room_dark', [a, inner], [b, inner], [z0, z1], a); if (fine) for (const x of [a, b]) wall('room_dark', [x, y], [x, inner], [z0, z1]) }
      else wall({ wood, dark: 'room_dark', pale: 'room_pale' }[what], [a, y], [b, y], [z0, z1], a)
    }
  }
  run(-1, B3.main, B3.main_runs, [L.floor3, T.between3], 'room_3f_oak', 0, L.outer); run(1, B3.back, B3.back_runs, [L.floor3, T.between3], 'room_3f_back', L.floor3 + B3.low, L.outer)
  run(1, B4.at, B4.runs, [L.floor4, T.between4], 'room_4f_back', B4.low, B4.edge); run(-1, S.main4_ends.at, S.main4_ends.runs, [L.floor4, T.between4], 'room_4f_back', 0, L.outer)
  for (const [a, b, what] of B2.runs) wall({ white: 'room_2f_back', wood: 'room_3f_back', dark: 'room_dark', pale: 'room_pale' }[what], [a, B2.at], [b, B2.at], [B2.floor, B2.top], a)
  for (const x of [[B2.runs[0][0], -38.95], [-12.91, -11.8]]) rect('room_2f_floor', x, [60.8, stadium.shell.stands.balcony.floor_end], B2.floor)
  for (const [a, b] of [[B2.runs[0][0], -11.8], [38.9, B2.runs.at(-1)[1]]]) { rect('room_2f_floor', [a, b], [a < 0 ? stadium.shell.stands.balcony.floor_end : 60.8, B2.at], B2.floor); rect('room_ceiling', [a, b], [61, B2.at], B2.top); for (const x of [a, b]) wall('room_dark', [x, 62.7], [x, B2.at], [B2.floor, B2.top]) }
  for (const x of columnsX.filter(x => x > -41 && x < -12)) box('room_column', [x - face, x + face], C.side, [B2.floor, B2.top], ['top', 'bottom'])
  const [vipY, vip0, vip1] = B3.vip; wall('room_dark', [vip0, -vipY], [vip1, -vipY], [L.floor3, T.between3]); for (const x of [vip0, vip1]) wall('room_3f_back', [x, -vipY], [x, -B3.main], [L.floor3, T.between3])
  for (const [side, deep] of [[-1, B3.main], [1, B3.back]]) { const [x0, x1, y] = B3.north3.shutter; wall('room_dark', [x1, side * 47], [x1, side * y], [L.floor3, T.between3]); wall('room_dark', [x0, side * y], [x1, side * y], [L.floor3, T.between3]); wall('room_dark', [x0, side * y], [x0, side * deep], [L.floor3, T.between3]) }
  for (const [x, y0, y1] of [[lowEnd, B3.main, L.outer], [lowEnd, S.main4_ends.at, L.outer]]) wall('room_pale', [x, -y0], [x, -y1], [y0 === B3.main ? L.floor3 : L.floor4, y0 === B3.main ? T.between3 : T.between4])
  wall('room_3f_back', [-69.7, B3.back], [-69.7, L.outer], [L.floor3, T.between3]); wall('room_4f_back', [-69.9, B4.at], [-69.9, L.outer], [L.floor4, T.between4])

  for (const { side, y, rear, x: [a, b], middle, through } of bays) {
    if (!fine) { wall('room_4f_glass', [a, y], [b, y], [L.floor4, L.soffit4], a); continue }
    for (const [p, q] of [[a, middle - G.door[1]], [middle - G.door[1], middle - G.door[0]], [middle + G.door[0], middle + G.door[1]], [middle + G.door[1], b]]) wall('room_4f_glass', [p, y], [q, y], [L.floor4, L.soffit4], p)
    box('room_4f_inner', [middle - G.door[0], middle + G.door[0]], [y, rear].sort((p, q) => p - q), [L.floor4, L.soffit4], ['top', 'bottom', side < 0 ? 'low_y' : 'high_y'])
    wall(through ? 'room_door_light' : 'room_4f_inner', [a - face, rear], [b + face, rear], [L.floor4, L.soffit4], a); rect('room_ceiling', [a - face, b + face], [side * L.step4, rear], L.soffit4)
    if (!through) for (const x of [a - face, b + face]) wall('room_4f_inner', [x, side * L.step4], [x, rear], [L.floor4, L.soffit4])
  }
  for (const x of [G.back.from, G.back.to]) wall('room_4f_back', [x, G.back.rear], [x, B4.at], [L.floor4, T.between4])
  if (!fine) for (const [side, key] of sides) for (const x of [G[key].from, G[key].to]) wall('room_4f_back', [x, side * G[key].front], [x, side * G[key].rear], [L.floor4, L.soffit4])
  const [bx0, bx1] = X.x, [bz0, bz1] = X.z, [wz0, wz1] = X.window, front = -X.front, back = -X.rear, [[c0, c1], [c2, c3]] = X.clear, sill = 0.25
  for (const z of [[bz0, wz0], [wz1, bz1]]) box('room_broadcast_box', X.x, [back, front], z, [])
  for (const x of X.x) wall('room_broadcast_box', [x, front], [x, back], [wz0, wz1])
  for (const [a, b] of X.clear) { wall('room_broadcast_sky', [a, front - sill], [b, front - sill], [wz0, wz1], a); wall('room_broadcast_view', [a, front - 0.9], [b, front - 0.9], [wz0, wz1], a) }
  wall('room_broadcast_window', [c1, front - sill], [c2, front - sill], [wz0, wz1], c1)
  if (fine) { wall('room_dark', [c1, front - 5], [c2, front - 5], [wz0, wz1]); for (const x of [c1, ...X.walls, c2]) wall('room_dark', [x, front - sill], [x, x === c1 || x === c2 ? back : front - 5], [wz0, wz1]) }
  for (const x of X.wings) box('room_broadcast_wing', x, [-X.wing_rear, -X.wing_front], [bz0 - 1.2, X.wing_top], ['bottom'])
  const under = -P.front, [px0, px1] = P.x, [pz0, pz1] = P.z, foot = 21.4
  for (const [x, z] of [[[bx0, bx1], [pz1, bz0]], [[bx0, bx1], [foot, pz0]], [[bx0, px0], [pz0, pz1]], [[px1, bx1], [pz0, pz1]]]) wall('room_press_wall', [x[0], under], [x[1], under], z, x[0])
  wall('room_press_window', [px0, under - 0.12], [px1, under - 0.12], P.z, px0); wall('room_press_view', [px0, under - 0.9], [px1, under - 0.9], P.z, px0); if (fine) { for (const x of P.x) wall('room_dark', [x, under], [x, under - 3], P.z); for (const z of P.z) rect('room_dark', P.x, [under, under - 3], z) }
  for (const x of X.x) wall('room_press_wall', [x, under], [x, back], [foot, bz0])
  box('room_camera_stand', K.x, [-K.y[1], -K.y[0]], [L.soffit4 + 0.4, K.top])
  N.at.forEach((y, i) => {
    const half = N.wide[i] / 2, x = northWall, z = L.floor4, top = z + N.high
    box('door_north_4f', [x - 0.1, x], [y - half, y + half], [z, top], ['high_x', 'bottom']); wall('door_north_light', [x - 0.12, y - half + 0.12], [x - 0.12, y + half - 0.12], [z + 1.55, z + 1.95])
  })

  const [lx, ly] = F.lawn, ex = d.front_wall_side, ey = d.front_wall_long, k = F.kerb
  rect('pitch_turf_band', [-ex, ex], [ly, ey], 0.004); rect('pitch_turf_band', [-ex, ex], [-ey, -ly], 0.004); for (const s of [-1, 1]) { rect('pitch_turf_band', [s * lx, s * ex], [-ly, ly], 0.004); rect('pitch_lawn_rim', [s * PITCH.length / 2, s * lx], [-ly, ly], 0.004); rect('pitch_lawn_rim', [-PITCH.length / 2, PITCH.length / 2], [s * PITCH.width / 2, s * ly], 0.004) }
  for (const s of [-1, 1]) { rect('pitch_kerb', [s * (ex - k), s * ex], [-38.5, 38.5], 0.012); rect('pitch_kerb', [-56, 56], [s * (ey - k), s * ey], 0.012) }
  for (const [x, y] of plates) rect('pitch_drain_plate', [x - F.plate / 2, x + F.plate / 2], [y - F.plate / 2, y + F.plate / 2], 0.02)
  for (const s of [-1, 1]) for (const at of F.lids) { const w = F.lid.map(v => v / 2), x = s * (ex - k / 2), y = s * (ey - k / 2); rect('pitch_drain_grate', [x - w[0], x + w[0]], [at - w[1], at + w[1]], 0.02); rect('pitch_drain_grate', [at - w[1], at + w[1]], [y - w[0], y + w[0]], 0.02) }
  for (const [a, b] of Object.values(E.mouths)) { const s = Math.sign(a[0]), t = Math.sign(a[1]), at = ([x, y], sum) => { const back = (Math.abs(x) + Math.abs(y) - sum) / 2; return [x - s * back, y - t * back] }, [m, n, o, q] = [at(a, ex + ey), at(b, ex + ey), at(b, 97), at(a, 97)]; slab('pitch_gate_floor', [m, n, o, q], 0.008); add('room_gate_ramp', [p3(...m, 0), p3(...n, 0), p3(...b, -E.fall), p3(...a, -E.fall)], [200, 0, 206, 0, 206, 1, 200, 1]) }
  const se = E.se, [west, east] = se.x, [band0, start] = F.se_band
  rect('pitch_kerb', se.x, [band0, start], 0.008); add('room_gate_ramp', [p3(west, start, 0), p3(east, start, 0), p3(east, se.back, -se.fall), p3(west, se.back, -se.fall)], [west, 0, east, 0, east, 1, west, 1])
  for (const s of [-1, 1]) rect('pitch_kerb', [s * F.bay.x[0], s * F.bay.x[1]], [-F.bay.y, -ey], 0.012); slab('pitch_gate_floor', [[-F.tunnel[0], -ey], [F.tunnel[0], -ey], [F.tunnel[1], -F.tunnel[2]], [-F.tunnel[1], -F.tunnel[2]]], 0.008)
  for (const [x0, x1, y0, y1] of dashes) rect('pitch_tech_area', [x0, x1], [y0, y1], 0.016)
  for (const [x, y] of F.boxes) box('pitch_floor_box', [x - F.box[0] / 2, x + F.box[0] / 2], [y - F.box[1] / 2, y + F.box[1] / 2], [0, F.box[2]])
  const lit = { low_x: 'high_x', high_x: 'low_x', low_y: 'high_y', high_y: 'low_y' }, board = (x, y, faceSide) => { const all = Object.keys(lit); box('pitch_led_board', x, y, [0.05, D.high], ['bottom', 'top', ...all.filter(f => f !== faceSide)]); box('pitch_led_back', x, y, [0.05, D.high], ['bottom', faceSide]) }
  board([D.south[0] - D.thick, D.south[0]], D.south.slice(1), 'high_x'); board([D.north[0], D.north[0] + D.thick], D.north.slice(1), 'low_x'); board(D.back.slice(1), [D.back[0], D.back[0] + D.thick], 'low_y')
  for (const s of [-1, 1]) {
    const [a, b] = W.x.map(x => s * x).sort((p, q) => p - q), [y0, y1] = [-W.y[1], -W.y[0]], slope = 0.08
    box('pitch_bench_frame', [a, b], [y0 - 0.3, y0], [0, 0.45]); wall('pitch_bench_frame', [a, y0], [b, y0], [0.45, W.top - 0.05], a); for (const x of [a, b]) wall('pitch_bench_frame', [x, y0], [x, y0 + 1.1], [0, W.top - 0.05])
    if (fine) for (const [p, q] of pairs(span(a, b, (b - a) / W.panels))) add('pitch_bench_roof', [p3(p + 0.03, y0, W.top), p3(q - 0.03, y0, W.top), p3(q - 0.03, y1, W.top + slope), p3(p + 0.03, y1, W.top + slope)], [p, 0, q, 0, q, 1, p, 1])
    else add('pitch_bench_roof', [p3(a, y0, W.top), p3(b, y0, W.top), p3(b, y1, W.top + slope), p3(a, y1, W.top + slope)])
  }
  for (const [name, [a, b]] of Object.entries(E.mouths)) {
    // 口の線の上の長さ l と、奥への長さ far で、場所を決める
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (l, far) => a.map((v, i) => v + (b[i] - v) * l / long + Math.sign(v) * far / Math.SQRT2), z = [-E.fall, E.top], deep = E.deep[name], out = E.outside[name]
    const side = (tag, l, from, to, high = z) => wall(tag, at(l, from), at(l, to), high), face = (tag, from, to, far, high = z) => wall(tag, at(from, far), at(to, far), high), cover = (floor, points) => { const all = points.map(p => at(...p)); slab('room_gate_dark', all, E.top); slab(floor, all, -E.fall) }
    for (const l of [0, long]) side('room_gate_inner', l, 0, deep)
    cover('room_gate_inner', [[0, 0], [long, 0], [long, deep], [0, deep]])
    if (E.post.at.includes(name)) { const { wide, top } = E.post; for (const l of [0, long - wide]) face('room_gate_post', l, l + wide, deep, [-E.fall, top]); face('room_gate_head', 0, long, deep, [top, E.top]) }
    if (name in E.leaf.side) side('room_gate_door', E.leaf.side[name] ? long - 0.02 : 0.02, ...E.leaf.far, E.leaf.z)
    if (!out) { face('room_gate_dark', 0, long, deep + 0.05); continue }
    const { wall: turn, far, left, right, dark, foot } = out, view = [foot, E.top]
    side('room_gate_inner', 0, deep, turn); wall('room_gate_dark', at(0, turn), at(left, far), z); wall('room_gate_dark', at(right, far), at(long, deep), z)
    face('room_gate_light', left, dark[0], far, view); face('room_gate_dark', ...dark, far); face('room_gate_light', dark[1], right, far, view)
    cover('room_gate_head', [[0, deep], [long, deep], [right, far], [0, far]]); cover('room_gate_head', [[0, turn], [left, far], [0, far], [0, far]])
  }
  {
    const foot0 = -se.fall - 0.15, up = [foot0, se.ceiling], [m0, m1] = se.mouth, [d0, d1] = se.doors, [n0, n1] = se.niche.y, { z: hollow, deep: into } = se.niche, across = (name, a, b, z, y = se.back) => wall(name, [a, y], [b, y], z), along = (name, a, b, z, x = west) => wall(name, [x, a], [x, b], z)
    const [[bendX, bendY], [, leanY]] = se.corner; slab('room_south_under', [[east, bendY], [bendX, bendY], [bendX, se.back + 0.1], [east, se.back + 0.1]], se.ceiling); slab('room_south_under', [[bendX, bendY], [west, leanY], [west, se.back + 0.1], [bendX, se.back + 0.1]], se.ceiling)
    along('room_gate_inner', bendY, se.back, up, east); across('room_gate_inner', m1, east, up); across('room_gate_inner', m0, m1, se.shutter, se.back + 0.1); across('room_south_under', m0, m1, [se.shutter[1], se.ceiling], se.back + 0.12)
    box('room_south_under', se.mouth, [se.back, se.back + 3], [foot0, se.shutter[0]], ['low_y']); box('room_gate_inner', se.pillar, [se.back - 0.25, se.back + 0.15], up, ['top', 'bottom'])
    across('room_south_under', d0, d1, up, se.back + 1.5); for (const x of [d0, d1]) along('room_south_under', se.back, se.back + 1.5, up, x); slab('room_south_under', [[d0, se.back], [d1, se.back], [d1, se.back + 1.5], [d0, se.back + 1.5]], -se.fall); across('room_gate_inner', west, d0, up); across('room_gate_inner', d0, d1, [se.door_top, se.ceiling])
    along('room_gate_inner', leanY, n0, up); along('room_gate_inner', n1, se.back, up); along('room_gate_inner', n0, n1, [foot0, hollow[0]]); along('room_gate_inner', n0, n1, [hollow[1], se.ceiling])
    box('room_south_under', [west - into, west], [n0, n1], hollow, ['high_x']); along('room_gate_light', mix(n0, n1, 0.22), mix(n0, n1, 0.78), [mix(...hollow, 0.24), mix(...hollow, 0.97)], west - into * 0.6); along('room_gate_plate', ...se.plate.y, se.plate.z, west + 0.02)
  }
  for (const y of [-24.35, -7.35, 7.35, 24.35]) { const x = [-91, -85.4], w = [y - 1.6, y + 1.6]; for (const v of w) wall('room_south_under', [x[0], v], [x[1], v], [8.13, 10.6]); wall('room_south_under', [x[0], w[0]], [x[0], w[1]], [8.13, 10.6]); rect('room_south_under', x, w, 8.13); rect('room_south_under', x, w, 10.6) }

  const [[fx0, fy0], [fx1, fy1]] = Q.front, [[rx0, ry0], [rx1, ry1]] = Q.rear, { ridge: [north, south], peak, deep, eave, bulge, drop } = Q.roof
  for (const side of [-1, 1]) {
    const flip = ([x, y]) => [x, side * y], deck = [[fx0, fy0], [fx1, fy1], [rx1, ry1], [rx0, ry0]].map(flip)
    slab('room_ceiling', deck, Q.soffit); slab('room_corner_floor', [[fx0 - 2.6, fy0 + 1.9], [fx1 - 2.0, fy1 + 2.6], [rx1, ry1], [rx0, ry0]].map(flip), Q.floor)
    const [p, q] = Q.rear.map(flip); wall('room_corner_wall', p, q, [Q.soffit, Q.low]); wall('room_corner_wall', [rx0, side * ry0], [lowEnd, side * 82], [Q.soffit, Q.low])
    slab('room_3f_floor', [[-59.8, 63.8], [-78.7, 44.9], [-97, 44.9], [-97, 55]].map(flip), L.floor3); slab('room_3f_floor', [[-59.8, 63.8], [-97, 55], [-76, 76], [-59.8, 76]].map(flip), L.floor3)
    const at = ([x, y], far, z) => p3(x + far / Math.SQRT2, side * (y - far / Math.SQRT2), z), roofed = (far, thick = 0) => mix(peak, eave, far / deep) - thick, along = t => [mix(north[0], south[0], t), mix(north[1], south[1], t)], sheet = (name, ...points) => add(name, points.map(([p, far, z]) => at(p, far, z)))
    sheet('out_deck_roof', [north, 0, peak], [south, 0, peak], [south, deep, eave], [north, deep, eave]); sheet('out_deck_roof', [north, 0, peak], [south, 0, peak], [along(0.7), -bulge, peak - drop], [along(0.3), -bulge, peak - drop]); sheet('out_deck_roof', [north, deep, eave], [south, deep, eave], [south, deep, eave - 0.35], [north, deep, eave - 0.35])
    for (const p of [north, south]) { sheet('out_deck_roof', [p, 0, peak], [p, deep, eave], [p, deep, roofed(deep, 0.35)], [p, 0, roofed(0, 0.35)]); sheet('out_deck_roof', [p, 0, roofed(0, 0.35)], [p, 0.7, roofed(0.7, 0.35)], [p, 0.7, Q.soffit], [p, 0, Q.soffit]); sheet(p === south ? 'room_south_under' : 'out_deck_roof', [p, 0.7, roofed(0.7, 0.35)], [p, deep, roofed(deep, 0.35)], [p, deep, Q.soffit], [p, 0.7, Q.soffit]) }
    for (const [x, y] of C.corner) { const r = C.corner_thick / 2, at = i => [x + r * Math.cos(i * Math.PI / 4), side * y + r * Math.sin(i * Math.PI / 4)]; for (let i = 0; i < 8; i++) wall('out_under_column', at(i), at(i + 1), [L.floor3, Q.soffit], i) }
    const [u, v] = Q.rail3.map(flip); wall('out_under_wall', u, v, [L.floor3 - 1, L.floor3 + Q.rail3_low]); const out = ([x, y]) => [x - Q.wall3[0], y + side * Q.wall3[0]]; wall('out_under_wall', out(u), out(v), [O.ground, Q.wall3[1]])
    grove('out_under_terrace', side > 0 ? 200 : 300, 9, i => { const t = (i + 0.5) / 9, x = mix(-54, -97, t); return [x, side * (O.corner_trees.out * Math.SQRT2 + x), 5.4, O.ground, O.corner_trees.top - 1.2 * odd(i + side)] })
    const F = O.corner_house, end = F.x.map(x => [x, side * (F.out * Math.SQRT2 + x)]), long = Math.hypot(end[1][0] - end[0][0], end[1][1] - end[0][1]); add('out_back_house', [p3(...end[0], O.ground), p3(...end[1], O.ground), p3(...end[1], F.top), p3(...end[0], F.top)], [0, 0, long, 0, long, F.top - O.ground, 0, F.top - O.ground])
  }
  function grove(name, id, count, place) {
    for (let i = 0; i < count; i++) {
      const [x, y, r, z0, z1] = place(i), l = Math.hypot(x, y), tx = -y / l * r, ty = x / l * r, h = z1 - z0, n = (id + i) * 10
      for (const [[k0, w0], [k1, w1]] of pairs([[0, 0.9], [0.45, 1], [0.85, 0.85], [1, 0.4]])) add(name, [[-w0, k0], [w0, k0], [w1, k1], [-w1, k1]].map(([w, k]) => p3(x + tx * w, y + ty * w, z0 + h * k)), [n + 5 - w0 * 4, k0, n + 5 + w0 * 4, k0, n + 5 + w1 * 4, k1, n + 5 - w1 * 4, k1])
    }
  }
  const polar = (deg, far) => [far * Math.cos(deg * Math.PI / 180), far * Math.sin(deg * Math.PI / 180)]
  const row = (name, id, [from, to, far, low, high], step) => { const count = Math.round((to - from) / step); grove(name, id, count, i => { const deg = from + (i + 0.5) * step; return [...polar(deg, far + 14 * odd(i * 3 + id)), far * step * Math.PI / 180 * (0.8 + 0.4 * odd(i + id)), O.ground, mix(low, high, odd(i * 7 + id))] }) }
  row('out_sw_trees', 1, O.sw_trees, 1.6); row('out_se_trees', 40, O.se_trees, 1.6)
  const near = O.near_trees, [n0, n1] = near.x; grove('out_back_view', 80, 25, i => [mix(n0, n1, (i + 0.5) / 25), near.at + 1.2 * odd(i + 9), 4.4, O.ground, near.top - 1.8 * odd(i * 5)])
  O.near_house.x.forEach(([a, b]) => { const y = O.near_house.at, tall = O.near_house.top - O.ground; add('out_back_house', [p3(a, y, O.ground), p3(b, y, O.ground), p3(b, y, O.near_house.top), p3(a, y, O.near_house.top)], [0, 0, b - a, 0, b - a, tall, 0, tall]) })
  const tower = (name, id, [[x0, y0], [x1, y1], top, deep]) => {
    const l = Math.hypot(x1 - x0, y1 - y0), mid = [(x0 + x1) / 2, (y0 + y1) / 2], far = Math.hypot(...mid), nx = mid[0] / far * deep, ny = mid[1] / far * deep, u = id * 1000, tall = top - O.ground
    const side = (a, b, from, to) => add(name, [p3(...a, O.ground), p3(...b, O.ground), p3(...b, top), p3(...a, top)], [u + from, 0, u + to, 0, u + to, tall, u + from, tall])
    side([x0, y0], [x1, y1], 0, l); side([x0, y0], [x0 + nx, y0 + ny], 100, 100 + deep); side([x1, y1], [x1 + nx, y1 + ny], 200, 200 + deep); add(name, [p3(x0, y0, top), p3(x1, y1, top), p3(x1 + nx, y1 + ny, top), p3(x0 + nx, y0 + ny, top)], [u + 300, 0, u + 300, 0, u + 300, 0, u + 300, 0])
  }
  let id = 0; for (const [name, list] of [['out_sw_buildings', O.sw], ['out_se_buildings', O.se], ['out_north_buildings', O.north]]) for (const one of list) tower(name, id++, one)
  for (const [from, to] of [[196, 268], [268, 446], [92, 172], [172, 196]]) for (let deg = from, i = 0; deg < to; i++) { const wide = 3 + 3 * odd(i + from), far = 285 + 40 * odd(i * 3 + from); tower('out_town', houses.length + i % town.length, [polar(deg, far), polar(deg + wide * 0.92, far), 7 + 8 * odd(i * 5 + from), 14]); deg += wide }
  const A = O.arch, arch = ([cx, cy], long, wide, top, eave) => { const l = Math.hypot(cx, cy), t = [-cy / l, cx / l], n = [cx / l, cy / l], at = (a, back) => p3(cx + t[0] * long / 2 * Math.cos(a) + n[0] * back, cy + t[1] * long / 2 * Math.cos(a) + n[1] * back, eave + (top - eave) * Math.sin(a)); for (const [a, b] of pairs(span(0, Math.PI, Math.PI / 10))) { add('out_se_arch_roof', [at(a, 0), at(b, 0), at(b, wide), at(a, wide)]); const [p, q] = [at(a, 0.5), at(b, 0.5)]; add('out_se_arch_roof', [p, q, p3(q.x, q.y, O.ground), p3(p.x, p.y, O.ground)]) } }
  arch(A.centre, A.long, A.wide, A.top, A.top - 6); for (const [c, long, top] of A.side) arch(c, long, A.wide, top, A.top - 5)
  const hills = (name, points, from) => { let u = from; for (const [[x0, y0, z0], [x1, y1, z1]] of pairs(points)) { const v = u + Math.hypot(x1 - x0, y1 - y0); add(name, [p3(x0, y0, O.ground), p3(x1, y1, O.ground), p3(x1, y1, z1), p3(x0, y0, z0)], [u, 0, v, 0, v, z1, u, z0]); u = v } }
  hills('out_sw_hills', O.sw_hill, 0); hills('out_nw_hills', O.nw_hill, 0); hills('out_nw_hills', O.nw_hill_far, 2000)
  const rounds = 24, inner = [104, 92]; for (let i = 0; i < rounds; i++) { const [a, b] = [i, i + 1].map(j => j / rounds * 360), near = deg => { const [x, y] = polar(deg, 1), f = Math.min(inner[0] / Math.abs(x), inner[1] / Math.abs(y)); return [x * f, y * f] }; slab('out_ground', [near(a), near(b), polar(b, 610), polar(a, 610)], O.ground) }
}
