import { blocks, decks, stadium } from './geometry.js'
import { block, mix, p3, pairs, spot, tread, walksOf } from './pen.js'
import { PITCH } from '../../src/field.js'

const S = stadium.shell.rooms, { building: B, ground_floor: G, bench: N, press: P, sides: D, gaps: C, balcony: E, boards: A, ground: F, far: O } = S
export const hex = text => parseInt(text.slice(1), 16), panel = colour => `panel_${colour.slice(1)}`
export const odd = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v) }
const both = [-1, 1], sorted = list => [...new Set(list)].sort((a, b) => a - b)

const cut = (from, to, colours) => colours.map((colour, i) => [mix(from, to, i / colours.length), mix(from, to, (i + 1) / colours.length), colour])
export const backBoards = [...A.back.blocks.toReversed().flatMap(([a, b], i) => cut(b, a, A.back_colours.slice([0, 4, 10, 14][i], [4, 8, 14, 18][i]))), ...cut(A.back.middle[1], A.back.middle[0], A.back_colours.slice(8, 10))]
export const boardDepth = 0.05, backBays = length => Math.round(length / 0.6)
export const homeBoards = cut(...A.home.y, A.home_colours), awayBoards = cut(...A.away.y, A.away_colours), mainBoards = A.main.x.map(([a, b], i) => [a, b, A.main.colours[i]])
export const colours = sorted([...G.signs, ...backBoards, ...homeBoards, ...awayBoards, ...mainBoards].map(board => board[2]))

// ベンチの屋根の断面 [y, z]。後ろの足もとから、前の縁まで。
export const benchArc = n => Array.from({ length: n + 1 }, (_, i) => { const t = N.arc.turn * i / n; return [N.arc.y + N.arc.r * (1 - Math.cos(t)), N.arc.z + N.arc.r * Math.sin(t)] })

const runsOf = (deck, row) => blocks.filter(b => b.deck === deck && b.lines.has(row)).flatMap(b => b.lines.get(row).runs.map(r => [r.right - r.pitch / 2, r.left + r.pitch / 2])).sort((a, b) => a[0] - b[0])
const breaks = (deck, row) => pairs(runsOf(deck, row)).map(([p, q]) => [p[1], q[0]])
export const pressRows = [19, 20].map(row => ({ ...tread(decks.ss, row), span: P.span }))
const eighth = runsOf(decks.sunrise, 8)
export const gates = breaks(decks.sunrise, 8).filter(([a, b]) => b - a > 3).map(([a, b]) => -(a + b) / 2)
export function brim(deck, from, to, cap) {
  const walks = walksOf(deck), line = []; let first = from
  for (let row = from; row <= to; row++) {
    const walk = walks.find(w => w.after === row), t = tread(deck, row); if (row < to && !walk) continue
    const a = tread(deck, first), rise = row > first ? (t.floor - a.floor) / (t.front - a.front) : 0
    line.push([a.front, a.floor + cap], [t.back, t.floor + rise * (t.back - t.front) + cap]); if (walk && row < to) line.push([walk.front + 0.01, walk.z[0] + cap], [walk.back - 0.01, walk.z[1] + cap]); first = row + 1
  }
  return line
}

const from = { back: [0, 60.5], away: [66, 45.4], ss: [-10.5, -57.7] }
const heading = (eye, [x, y], away) => { const [ex, ey] = from[eye], l = Math.hypot(x - ex, y - ey); return { at: [ex + (x - ex) / l * away, ey + (y - ey) / l * away], side: [-(y - ey) / l, (x - ex) / l] } }
export const radio = heading('back', O.radio.towards, O.radio.away), red = heading('ss', O.red_tower.towards, O.red_tower.away)
const along = (line, u) => { let left = u; for (const [p, q] of pairs(line)) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (left <= l) return p.map((v, k) => mix(v, q[k], left / l)); left -= l } return line.at(-1) }
const long = line => pairs(line).reduce((sum, [p, q]) => sum + Math.hypot(q[0] - p[0], q[1] - p[1]), 0)
const crowns = ({ line, top: [low, high], wide }, seed) => { const all = long(line), n = Math.max(2, Math.round(all / wide / 0.62)); return Array.from({ length: n }, (_, i) => { const u = (i + 0.5 + 0.7 * (odd(seed + i * 3) - 0.5)) * all / n; return { u, r: wide * (0.42 + 0.3 * odd(seed + i * 7)), top: mix(low, high, odd(seed + i * 11)) * along(line, u)[2], id: seed + i, spire: odd(seed + i * 13) > 0.78 } }) }
export const roundTrees = [...['far_cherry', 'far_trees_home'].flatMap((name, k) => O.belts[name].flatMap((belt, i) => crowns(belt, 40 * i + 200 * k + 4).map(({ u, r, top, id }) => ({ name, at: along(belt.line, u), r, top, id }))))]

export const styles = [['#e6e6e1', 'flats'], ['#e0d4b6', 'flats'], ['#2f3a4a', 'office'], ['#e4e3dd', 'shop'], ['#d3bfa6', 'hall'], ['#c9ccce', 'windows'], ['#e2e2de', 'windows'], ['#9fa8b0', 'windows'], ['#b7bcc2', 'windows'], ['#d8d8d4', 'blank'], ['#55585c', 'blank'], ['#ded1a1', 'blank'], ['#818886', 'blank']]
export const flatStorey = 2.7, flatBay = 4.1
export const STYLE_STEP = 400, GROVE_STEP = 1000

export const light = {
  ss_rear_wall: 0xc9c7bc, side_ss_building: 0xcfcec8, side_ss_landing: 0xa9aaa8, room_ss_glass: 0x74888f, room_ss_open: 0xe6eef0, room_ss_inner: 0x3a4144, room_ss_ceiling: 0x4a5052, room_ss_broadcast: 0x3a3a34, room_ss_dark_slot: 0x1c1f20, room_ss_blank: 0xdad9d2, room_ss_low_door: 0x9da3a4, room_ss_low_windows: 0x3b4243, room_ss_low_recess: 0x9d9c94, room_ss_wheelchair: 0x3c3c38, room_ss_post: 0x57534a, room_ss_sill: 0xd9d7ce,
  press_floor: 0xa9a7a3, press_riser: 0x8f8d8a, press_boards: 0xf0f0ee, press_desks: 0xe2e2df, press_camera_deck: 0x8c8f90,
  ss_front_fascia: 0xe6e5df, ss_front_signs: 0xc8cacb, room_ss_ground: 0xb9b9b2, room_ss_ground_soffit: 0x77766f, room_ss_ground_glass: 0x4a5558, room_ss_ground_door: 0x33383a, gate_players: 0x141616, gate_players_canopy: 0xd9951a, gate_ss_side_left: 0x1a1b1a, gate_ss_side_right: 0x1a1b1a,
  bench_home: 0x4a5057, bench_away: 0x4a5057, bench_fourth: 0x7b8184,
  side_ss_left: 0xa3a19b, side_ss_right: 0xa9a7a1, side_ss_stair: 0xe3e2dc, side_mr_corner: 0x9c9a95, side_mr_corner_low: 0xe2b21c, side_mr_ss_low: 0xe2b21c, side_mr_ss_high: 0x9c9a95, under_mr_front: 0xd9a918, gap_mr_ss: 0x24262a,
  side_vd_ss: 0xe2b21c, side_vd_goal: 0xe2b21c, gap_vd_goal: 0x1e201f, gap_ss_vd: 0x1e201f, side_back_home: 0xdcae1c, side_back_away: 0xdcae1c,
  side_ss_scaffold: 0x9ca0a2, gap_vd_away_floor: 0xe6b51a, gate_away_v2: 0xe2b21c, gate_away_v2_panel: 0xdcdcd4, gap_vd_away_back: 0xd6d6d0, away_camera_deck: 0x8c8878, away_yellow_box: 0xe2b21c, away_steps_back: 0xe2b21c,
  terrace_scaffold: 0x2a2a2a, corner_bridge_board: 0xe9eaea, terrace_side_cloth: 0xe0c020,
  side_sun_back: 0xdedfdd, side_sun_main: 0xdedfdd, side_sun_pier: 0xe6bd22, side_sun_low: 0xb5b5b0, side_sun_eaves: 0xb9b9b4, side_sun_sign: 0xd6c22a,
  sun_balcony_edge: 0xa9a8a3, sun_balcony_drape: 0xe3c21e, sun_balcony_checks: 0x8a761c, gate_sun_cloths: 0x8a761c, stair_sun_center: 0xc9c8c3,
  ad_back: 0xb9b9b4, ad_back_backs: 0xe4e3dd, ad_goal_home: 0xb9b9b4, ad_goal_away: 0xb9b9b4, ad_goal_cloth_home: 0x2f7d62, ad_goal_cloth_away: 0x2f7d62, ad_goal_white_home: 0xdfe2e2, ad_main: 0xb9b9b4,
  ...Object.fromEntries(colours.map(colour => [panel(colour), hex(colour)])),
  floor_grass_margin: 0x599748, floor_goal_gap: hex(F.surround), ...Object.fromEntries(F.zones.map(({ name, colour }) => [name, hex(colour)])), far_ground: hex(O.ground.colour),
  far_trees_field: 0x55682f, far_cherry: 0x5b7034, far_forest_east: 0x46592c, far_forest_main: 0x4a5d2d, far_trees_home: 0x4c6030,
  far_danchi_east: 0xdcdcd6, far_danchi_west: 0xdccfae, far_office_dark: 0x2f3a4a, far_office_white: 0xd9d8d2, far_arena: 0xcdb9a0, far_buildings_back: 0xc9ccce, far_apartment_home: 0xdedfdb, far_towers_north: 0x9fa8b0
}
export const clear = ['room_ss_glass']
export const ground = ['floor_grass_margin', 'floor_goal_gap', ...F.zones.map(zone => zone.name)]

export function build(add, fine) {
  const box = (name, x, y, z, skip) => block(add, name, x, y, z, skip)
  const wall = (name, [x0, y0], [x1, y1], [z0, z1], u0 = 0) => { const u1 = u0 + Math.hypot(x1 - x0, y1 - y0); add(name, [p3(x0, y0, z0), p3(x1, y1, z0), p3(x1, y1, z1), p3(x0, y0, z1)], [u0, 0, u1, 0, u1, 1, u0, 1]) }
  const tile = (name, [x0, x1], [y0, y1], z) => add(name, [p3(x0, y0, z), p3(x1, y0, z), p3(x1, y1, z), p3(x0, y1, z)], [x0, y0, x1, y0, x1, y1, x0, y1])
  const pierced = (name, at, [u0, u1], [z0, z1], holes) => {
    const us = sorted([u0, u1, ...holes.flatMap(h => h.slice(0, 2))].filter(u => u >= u0 && u <= u1)), zs = sorted([z0, z1, ...holes.flatMap(h => h.slice(2))].filter(z => z >= z0 && z <= z1))
    for (const [a, b] of pairs(zs)) {
      const open = (p, q) => holes.some(([l, r, low, high]) => l < (p + q) / 2 && r > (p + q) / 2 && low < (a + b) / 2 && high > (a + b) / 2); let start = null
      for (const [p, q] of [...pairs(us), [u1, null]]) { if (q !== null && !open(p, q)) { start ??= p; continue } if (start !== null) add(name, [at(start, a), at(p, a), at(p, b), at(start, b)], [start, 0, p, 0, p, 1, start, 1]); start = null }
    }
  }
  const cave = (name, [x0, x1, z0, z1], y, deep, { back = name, over = name } = {}) => {
    const r = y - deep; wall(back, [x0, r], [x1, r], [z0, z1], x0); for (const x of [x0, x1]) wall(name, [x, y], [x, r], [z0, z1]); tile(name, [x0, x1], [r, y], z0); tile(over, [x0, x1], [r, y], z1)
  }

  const [left, right] = B.x, [front, rear] = B.y, top = B.z[1], [main, ...small] = B.glass, wrap = front - B.wrap, deep = B.deep
  pierced('ss_rear_wall', (x, z) => p3(x, front, z), [left, right], [B.floor, B.front_top], [...B.glass, B.slot, ...B.broadcast, B.panel, B.door, ...B.windows, B.dark_door, B.recess, B.wheelchair])
  pierced('side_ss_building', (y, z) => p3(left, y, z), [rear, front], [0, top], [[wrap, front, main[2], main[3]]])
  wall('side_ss_building', [right, front], [right, rear], [0, top]); wall('side_ss_building', [left, rear], [right, rear], [0, top], left)
  { const { x, y, z } = B.landing; box('side_ss_landing', x, y, [z - 0.18, z], ['high_x']); add('side_ss_landing', [p3(x[0] + 0.2, y[0], 5), p3(x[1], y[0], 5), p3(x[1], y[0], z - 0.18), p3(x[0] + 0.2, y[0], z - 0.18)], [0, 0, 1, 0, 1, 1, 0, 1]) }
  for (const [x0, x1, z0, z1] of [main, ...small]) wall('room_ss_glass', [x0, front - 0.06], [x1, front - 0.06], [z0, z1], x0); wall('room_ss_glass', [left + 0.03, wrap], [left + 0.03, front - 0.06], main.slice(2))
  for (const x of B.open_panes) wall('room_ss_open', [x - 0.42, front - 0.02], [x + 0.42, front - 0.02], [main[2] + 0.12, main[3] - 0.1])
  if (fine) {
    const back = front - deep.glass; wall('room_ss_inner', [left, back], [main[1], back], [main[2] - 0.6, main[3]], left); wall('room_ss_inner', [main[1], front], [main[1], back], [main[2] - 0.6, main[3]]); wall('room_ss_inner', [left + 0.02, wrap], [left + 0.02, back], [main[2] - 0.6, main[3]])
    tile('room_ss_inner', [left, main[1]], [back, front], main[2] - 0.6); tile('room_ss_ceiling', [left, main[1]], [back, front], main[3]); for (const [x0, x1, z0, z1] of small) cave('room_ss_inner', [x0, x1, z0, z1], front, 2)
    box('room_ss_sill', [left, main[1]], [front, front + 0.06], [main[2] - 0.08, main[2]], ['low_y']); box('room_ss_sill', [left, right], [front, front + 0.05], [main[3] + 0.02, main[3] + 0.1], ['low_y'])
    for (const x of B.posts) box('room_ss_post', [x - 0.09, x + 0.09], [front, front + 0.07], [B.sill[3], B.bands[2]], ['bottom', 'low_y'])
    for (const x of [main[1] + 0.09, ...small[0].slice(0, 2)]) box('room_ss_sill', [x - 0.07, x + 0.07], [front, front + 0.05], [main[2], main[3]], ['bottom', 'low_y'])
  }
  { const [x0, x1, z0, z1] = B.sill; box('room_ss_sill', [x0, x1], [front, front + 0.16], [z0, z1], ['low_y']) }
  cave('room_ss_dark_slot', B.slot, front, deep.slot); for (const mouth of B.broadcast) cave('room_ss_broadcast', mouth, front, deep.broadcast); cave('room_ss_blank', B.panel, front, 0.06)
  cave('room_ss_low_door', B.door, front, 0.1); cave('room_ss_dark_slot', B.dark_door, front, 0.5); for (const pane of B.windows) cave('room_ss_low_windows', pane, front, 0.09)
  cave('room_ss_low_recess', B.recess, front, deep.recess); cave('room_ss_wheelchair', B.wheelchair, front, deep.wheelchair)

  const { ss, mr, visitor, back: bk, sunrise } = decks, on = (name, deck, s0, z0, s1, z1, u0, u1) => add(name, [spot(deck, u0, s0, z0), spot(deck, u1, s0, z0), spot(deck, u1, s1, z1), spot(deck, u0, s1, z1)], [u0, 0, u1, 0, u1, 1, u0, 1])
  for (const { front: s0, back: s1, floor, below, span: [a, b] } of pressRows) {
    on('press_riser', ss, s0, below, s0, floor, a, b); on('press_floor', ss, s0, floor, s1, floor, a, b)
    for (const [x0, x1] of P.boards) { const y = -s0 - 0.02, z = [floor + 0.05, floor + 0.05 + P.high]; box('press_boards', [x0, x1], [y - P.thick, y], z, ['bottom', 'low_y']); if (fine) box('press_desks', [x0, x1], [y - P.desk, y - P.thick], [z[1] - 0.05, z[1]], ['high_y']) }
  }
  const last = pressRows[1]; on('press_floor', ss, last.back, last.floor, -front, last.floor, D.ss.right, D.ss.left)
  { const { x, y, z } = P.deck; box('press_camera_deck', x, y, [last.floor, z], ['bottom']) }

  const [face, inner] = G.y, [g0, g1] = G.x, [e0, e1] = G.edge, first = tread(ss, 1)
  box('ss_front_fascia', [g0, g1], [face - 0.14, face], [e0, e1], ['bottom']); on('ss_front_fascia', ss, -face + 0.14, e1, first.front, e1, g0, g1)
  for (const [x0, x1] of [G.box, [g0 - 0.25, g0 + 0.9]]) box('ss_front_fascia', [x0, x1], [face - 0.1, face + 0.1], [e0, G.box_top], ['bottom'])
  for (const [i, [x0, x1, colour]] of G.signs.entries()) { const [z0, z1] = G.signs_z, y = face + 0.13, u = 20 * (i + 40); add(panel(colour), [p3(x0, y, z0), p3(x1, y, z0), p3(x1, y, z1), p3(x0, y, z1)], [u, 0, u + 10, 0, u + 10, 1, u, 1]); box('ss_front_signs', [x0, x1], [y - 0.07, y - 0.005], [z0, z1], ['high_y']) }
  tile('room_ss_ground_soffit', [g0, g1], [inner, face], e0 - 0.02)
  const panes = G.glass.map(([a, b]) => [a, b, ...G.glass_z]), doors = G.doors.map(([a, b]) => [a, b, 0, 1.55]), mouths = G.ends.map(([a, b]) => [a, b, 0, e0 - 0.02]), way = [...G.gate_door, 0, 1.62]
  pierced('room_ss_ground', (x, z) => p3(x, inner, z), [g0, g1], [0, e0], [...panes, ...doors, ...mouths, way])
  for (const pane of panes) cave('room_ss_ground_glass', pane, inner, 0.08); for (const door of doors) cave('room_ss_ground_door', door, inner, 0.12); cave('gate_players', way, inner, 5)
  mouths.forEach((mouth, i) => cave(['gate_ss_side_left', 'gate_ss_side_right'][i], mouth, inner, 9))
  { const { x, y, z: [z0, z1] } = G.canopy; box('gate_players_canopy', x, [face, y], [z0, z1], ['low_y']) }
  for (const [name, [a, b]] of [['bench_home', N.home], ['bench_away', N.away]]) { const line = benchArc(fine ? 8 : 4); pairs(line).forEach(([[y0, z0], [y1, z1]], i) => add(name, [p3(a, y0, z0), p3(b, y0, z0), p3(b, y1, z1), p3(a, y1, z1)], [a, i / (line.length - 1), b, i / (line.length - 1), b, (i + 1) / (line.length - 1), a, (i + 1) / (line.length - 1)])) }
  { const { x: [a, b], y: [y0, y1], z: [z0, z1] } = N.fourth; add('bench_fourth', [p3(a, y0, z0), p3(b, y0, z0), p3(b, y1, z1), p3(a, y1, z1)]) }

  const side = (name, deck, u, line, foot = () => 0, thick = 0.1) => {
    const inside = u - Math.sign(u - runsOf(deck, 1)[0][0] - 1) * thick
    for (const [[s0, z0], [s1, z1]] of pairs(line)) {
      if (s1 - s0 < 0.02) continue
      for (const [v, low] of [[u, foot], [inside, z => Math.max(foot(z), z - 0.75)]]) add(name, [spot(deck, v, s0, low(z0)), spot(deck, v, s1, low(z1)), spot(deck, v, s1, z1), spot(deck, v, s0, z0)], [s0, 0, s1, 0, s1, 1, s0, 1])
      add(name, [spot(deck, u, s0, z0), spot(deck, inside, s0, z0), spot(deck, inside, s1, z1), spot(deck, u, s1, z1)], [s0, 0, s0, 1, s1, 1, s1, 0])
    }
    const [s, z] = line[0], low = foot(z); add(name, [spot(deck, u, s, low), spot(deck, inside, s, low), spot(deck, inside, s, z), spot(deck, u, s, z)])
  }
  const flat = (line, s, z = line.at(-1)[1]) => [...line, [s, z]], raised = brim(ss, 1, 20, D.ss.cap); raised.unshift([-face, first.floor + 0.8], [first.front - 0.01, first.floor + 0.8])
  side('side_ss_left', ss, D.ss.right, flat(raised, -front, last.floor + D.ss.cap)); side('side_ss_right', ss, D.ss.left, flat(raised, -front, last.floor + D.ss.cap))
  {
    const { x: [x0, x1], y: [y0, y1, y2], z: z1, steps: count } = C.ss_stair, z0 = last.floor, n = fine ? count : 1, thick = 0.3
    for (const x of [x0, x1]) add('side_ss_stair', [p3(x, y0, z0), p3(x, y1, z1 - thick), p3(x, y1, z1 + 0.05), p3(x, y0, z0 + 0.3)], [0, 0, 5, 0, 5, 1, 0, 1])
    for (let i = 0; i < n; i++) { const [a, b] = [i / n, (i + 1) / n], y = [mix(y0, y1, a), mix(y0, y1, b)], z = mix(z0, z1, b); tile('side_ss_stair', [x0, x1], [y[1], y[0]], z); wall('side_ss_stair', [x0, y[0]], [x1, y[0]], [mix(z0, z1, a), z]) }
    add('side_ss_stair', [p3(x0, y0, z0), p3(x1, y0, z0), p3(x1, y1, z1 - thick), p3(x0, y1, z1 - thick)], [0, 0, 1, 0, 1, 3, 0, 3])
    box('side_ss_stair', [right, x1], [y2, y1], [z1 - thick, z1], ['low_x'])
  }
  const wall15 = [[54, 5.8 + D.mr.cap], ...brim(mr, 16, 29, D.mr.cap)], low = brim(mr, 1, 15, D.visitor.cap)
  for (const [name, k, u, line] of [['side_mr_corner_low', 'low', 0, low], ['side_mr_ss_low', 'low', 1, low], ['side_mr_corner', 'high', 0, wall15], ['side_mr_ss_high', 'high', 1, wall15]]) side(name, mr, D.mr[k][u], k === 'high' ? line : [[40.42, low[0][1]], ...line])
  on('under_mr_front', mr, 40.42, 0, 40.42, tread(mr, 1).floor, ...D.mr.low); on('under_mr_front', mr, 40.42, tread(mr, 1).floor, tread(mr, 1).front, tread(mr, 1).floor, ...D.mr.low)
  wall('gap_mr_ss', [D.mr.low[1], -52], [D.ss.right, -52], [0, 5.4])
  const seats = brim(visitor, 1, 15, D.visitor.cap); for (const [name, u, thick, foot] of [['side_vd_ss', D.visitor.right, D.visitor.ledge, () => 0], ['side_vd_goal', D.visitor.left, 0.06, z => z - D.visitor.edge]]) side(name, visitor, u, [[40.42, seats[0][1]], ...flat(seats, 54)], foot, thick)
  { const u = D.visitor.left - D.visitor.inset, line = flat(seats, 54); add('gap_vd_goal', [spot(visitor, u, line[0][0], 0), spot(visitor, u, 54, 0), spot(visitor, u, 54, line.at(-1)[1] - D.visitor.edge), spot(visitor, u, line[0][0], line[0][1] - D.visitor.edge)], [0, 0, 13, 0, 13, 1, 0, 1]) }
  wall('gap_ss_vd', [D.ss.left, -52], [D.visitor.right, -52], [0, 5])
  const upper = flat(brim(bk, 8, 24, D.back.cap), 61); side('side_back_home', bk, D.back.high[1], upper); side('side_back_away', bk, D.back.high[0], upper)

  { const { x, y, z } = C.scaffold; box('side_ss_scaffold', x, y, [z - 0.08, z], []) }
  {
    const { x: [narrow, wide, out], y: [near, turn, beyond, end], z } = C.ramp, at = y => mix(z[0], z[1], (y - near) / (end - near)), name = 'gap_vd_away_floor'
    const sheet = (x, [y0, y1], along) => add(name, [p3(x, y1, at(y1)), p3(out, y1, at(y1)), p3(out, y0, at(y0)), p3(x, y0, at(y0))], along ? [x, 0, out, 0, out, 1, x, 1] : [y1, 0, y1, 1, y0, 1, y0, 0])
    const skirt = (x, [y0, y1]) => add(name, [p3(x, y0, 0), p3(x, y1, 0), p3(x, y1, at(y1)), p3(x, y0, at(y0))], [y0, 0, y1, 0, y1, 1, y0, 1])
    sheet(narrow, [near, turn], true); sheet(narrow, [turn, beyond]); sheet(wide, [beyond, end]); skirt(out, [near, end]); skirt(narrow, [near, beyond]); wall(name, [narrow, near], [out, near], [0, z[0]])
  }
  {
    const { foot, rise, flights, last, panel } = C.steps, climb = (x, [y0, y1], [z0, z1], n) => { for (let k = 0; k < n; k++) { const y = [mix(y0, y1, k / n), mix(y0, y1, (k + 1) / n)], z = [mix(z0, z1, k / n), mix(z0, z1, (k + 1) / n)]; tile('gate_away_v2', x, y, z[1]); if (fine) wall('gate_away_v2', [x[0], y[0]], [x[1], y[0]], z) } }
    for (const { x, head, top, reach } of flights) { climb(x, [foot, head], [0, top], Math.round(top / rise)); for (const e of x) add('gate_away_v2', [p3(e, foot, 0), p3(e, head, 0), p3(e, head, top), p3(e, foot, 0.12)]); box('gate_away_v2', x, [head, reach], [top - 0.12, top], []) }
    climb(last.x, last.y, last.z, last.count); for (const e of last.x) add('gate_away_v2', [p3(e, last.y[0], last.z[0] - 0.12), p3(e, last.y[1], last.z[1] - 0.3), p3(e, last.y[1], last.z[1]), p3(e, last.y[0], last.z[0])])
    pairs(panel.line).forEach(([[a, za], [b, zb]], i) => add('gate_away_v2_panel', [p3(panel.x, a, panel.foot[i]), p3(panel.x, b, panel.foot[i + 1]), p3(panel.x, b, zb), p3(panel.x, a, za)]))
  }
  { const [x, y, z] = C.hut; box('gap_vd_away_back', x, y, [0, z], ['top', 'bottom']); box('gap_vd_away_back', [x[0] - 0.25, x[1] + 0.25], [y[0] - 0.25, y[1] + 0.25], [z, z + 0.15], []) }
  { const { x, y, z } = C.camera; box('away_camera_deck', x, y, [z - 0.12, z], []); box('away_yellow_box', C.box.x, C.box.y, C.box.z, []) }
  {
    const { x: [x0, x1], y: [y0, y1], z: [z0, z1], landing, far } = C.steps_back, n = 15; box('away_steps_back', [x0, far], landing, [z0 - 0.15, z0], [])
    for (let i = 0; i < n; i++) { const y = [mix(y0, y1, i / n), mix(y0, y1, (i + 1) / n)], z = [mix(z0, z1, i / n), mix(z0, z1, (i + 1) / n)]; tile('away_steps_back', [x0, x1], y, z[1]); if (fine) wall('away_steps_back', [x0, y[0]], [x1, y[0]], [z[1], z[0]]) }
    for (const x of [x0, x1]) add('away_steps_back', [p3(x, y0, z0 - 0.35), p3(x, y1, z1), p3(x, y1, z1 + 0.12), p3(x, y0, z0 + 0.05)], [0, 0, 6, 0, 6, 1, 0, 1])
  }
  { const { x, y, z } = C.scaffold_home; box('terrace_scaffold', x, y, [z - 0.1, z], []) }
  { const { x, y, z, top: high } = C.bridge; box('corner_bridge_board', [x[0] + 0.6, x[1] - 0.3], [y[1] + 0.05, y[1] + 0.12], [z + 0.1, high - 0.05], []) }
  {
    const { x, y: [y0, y1], z } = C.cloth, folds = fine ? 12 : 1, at = k => [x + 0.06 * Math.sin(k * 2.4), mix(y0, y1, k / folds)]
    for (let i = 0; i < folds; i++) wall('terrace_side_cloth', at(i), at(i + 1), z, (y1 - y0) * i / folds)
  }

  for (const [name, y, out] of [['side_sun_back', D.sunrise.y[0], 1], ['side_sun_main', D.sunrise.y[1], -1]]) {
    const { edge, thick, stripe, eaves } = D.sunrise, [z0, z1] = eaves.z, inside = y - out * thick, far = edge[0][0], near = edge.at(-1)[0]
    for (const [[x0, h0], [x1, h1]] of pairs(edge)) { for (const at of [y, inside]) add(name, [p3(x0, at, z1), p3(x1, at, z1), p3(x1, at, h1), p3(x0, at, h0)], [x0, 0, x1, 0, x1, 1, x0, 1]); add(name, [p3(x0, y, h0), p3(x1, y, h1), p3(x1, inside, h1), p3(x0, inside, h0)], [x0, 0, x1, 0, x1, 1, x0, 1]) }
    wall(name, [near, y], [near, inside], [z1, edge.at(-1)[1]]); box('side_sun_pier', [far - 0.35, far + stripe], sorted([y - out * (thick + 0.03), y + out * 0.12]), [0, D.sunrise.pier_top])
    box('side_sun_eaves', [far + stripe, near + 0.3], sorted([y, y + out * eaves.out]), eaves.z, []); wall('side_sun_low', [far, y + out * 0.05], [near + 0.6, y + out * 0.05], [0, z0])
  }
  { const { x: [x0, x1], z } = D.sunrise.sign, y = D.sunrise.y[1]; box('side_sun_sign', [x0, x1], [y - 0.1, y - 0.02], z, ['high_y']) }
  const { edge: Q, names: M, checks: K, centre: H } = E, ends = D.sunrise.y, hang = (name, line, [z0, z1], from) => { let u = from; for (const [p, q] of pairs(line)) { const v = u + Math.hypot(q[0] - p[0], q[1] - p[1]); add(name, [p3(...p, z0), p3(...q, z0), p3(...q, z1), p3(...p, z1)], [u, z0, v, z0, v, z1, u, z1]); u = v } }
  wall('sun_balcony_edge', [Q.x, ends[1]], [Q.x, ends[0]], Q.z); tile('sun_balcony_edge', [Q.x - 0.75, Q.x], [ends[1], ends[0]], Q.z[1]); tile('sun_balcony_edge', [Q.x - 3, Q.x], [ends[1], ends[0]], Q.z[0])
  { const waves = fine ? 120 : 6, at = (range, k) => mix(range[0], range[1], k / waves), sway = k => fine ? 0.05 * Math.sin(k * 1.9) + 0.03 * Math.sin(k * 5.3) : 0
    for (let k = 0; k < waves; k++) { const [a, b] = [at(M.y, k), at(M.y, k + 1)]; add('sun_balcony_drape', [p3(M.x[1] + sway(k), a, M.z[0]), p3(M.x[1] + sway(k + 1), b, M.z[0]), p3(M.x[0], b, M.z[1]), p3(M.x[0], a, M.z[1])], [a, 0, b, 0, b, 1, a, 1]); const [c, e] = [at(K.y, k), at(K.y, k + 1)]; add('sun_balcony_checks', [p3(K.x + sway(k + 3), c, K.z[0]), p3(K.x + sway(k + 4), e, K.z[0]), p3(K.x, e, K.z[1]), p3(K.x, c, K.z[1])], [c, K.z[0], e, K.z[0], e, K.z[1], c, K.z[1]]) } }
  for (const [u0, u1] of eighth) if (u1 - u0 > 1.2) hang('gate_sun_cloths', [[-E.cloth_s, -u1 + 0.1], [-E.cloth_s, -u0 - 0.1]], E.cloth_z, 0)
  for (const y of gates) { const { s, z, wide } = E.over; hang('gate_sun_cloths', [[-s, y - wide / 2], [-s, y + wide / 2]], z, 0); const [s0, s1] = E.slant.s, [[a0, a1], [b0, b1]] = E.slant.z, at = y - wide / 2 + 0.02; add('gate_sun_cloths', [p3(-s0, at, a0), p3(-s1, at, b0), p3(-s1, at, b1), p3(-s0, at, a1)], [0, a0, 2.1, b0, 2.1, b1, 0, a1]) }
  for (const y of H.walls) { const [s0, s1] = H.s, line = [tread(sunrise, 11).floor + 0.55, tread(sunrise, 15).floor + 1.1]; for (const at of [y - 0.1, y + 0.1]) add('stair_sun_center', [p3(-s0, at, line[0] - 1.6), p3(-s1, at, line[1] - 1.6), p3(-s1, at, line[1]), p3(-s0, at, line[0])], [0, 0, 4, 0, 4, 1, 0, 1]); add('stair_sun_center', [p3(-s0, y - 0.1, line[0]), p3(-s0, y + 0.1, line[0]), p3(-s1, y + 0.1, line[1]), p3(-s1, y - 0.1, line[1])]) }

  const board = (name, place, list, high, thick, lean = 0) => list.forEach(([a, b, colour], i) => {
    const u = 20 * (i + 1), tall = (d, z) => [d + lean * z / high, z]; const at = (v, d, z) => place(v, ...tall(d, z)), ring = [[0, 0.02], [0, high], [thick, high], [thick, 0.02]]
    add(panel(colour), [at(a, ...ring[0]), at(b, ...ring[0]), at(b, ...ring[1]), at(a, ...ring[1])], [u, 0, u + 10, 0, u + 10, 1, u, 1])
    const back = name === 'ad_back', run = back ? backBays(a - b) : Math.abs(b - a)
    add(back ? 'ad_back_backs' : name, [at(a, ...ring[3]), at(b, ...ring[3]), at(b, ...ring[2]), at(a, ...ring[2])], [0, 0, run, 0, run, 1, 0, 1])
    if (fine) { add(name, [at(a, ...ring[1]), at(b, ...ring[1]), at(b, ...ring[2]), at(a, ...ring[2])], [0, 0, run, 0, run, 1, 0, 1]); for (const v of [a, b]) add(name, ring.map(p => at(v, ...p))) }
  })
  board('ad_back', (x, d, z) => p3(x, A.back.y + d, z), backBoards, A.back.top, boardDepth)
  board('ad_goal_home', (y, d, z) => p3(A.home.x - d, y, z), homeBoards, A.home.top, 0.06)
  board('ad_goal_away', (y, d, z) => p3(A.away.x + d, y, z), awayBoards, A.away.top, 0.06)
  board('ad_main', (x, d, z) => p3(x, A.main.x.find(([, b]) => x < b + 0.1)[2] - d, z), mainBoards, A.main.tall, boardDepth, A.main.lean)
  for (const [name, x, [y0, y1], high, way] of [['ad_goal_cloth_home', A.home.x, A.home.cloth, 0.8, -1], ['ad_goal_cloth_away', A.away.x, A.away.cloth, 0.8, 1], ['ad_goal_white_home', A.home.x, A.home.white, A.home.top, -1]]) { const n = fine && name.includes('cloth') ? 24 : 1, at = k => [x + way * (n > 1 ? 0.05 * Math.sin(k * 1.7) : 0), mix(y0, y1, k / n)]; for (let k = 0; k < n; k++) wall(name, at(k), at(k + 1), [0.02, high], Math.abs(y1 - y0) * k / n) }

  { const x = PITCH.length / 2, y = PITCH.width / 2, [low0, high0] = F.lawn, [long0, wide0] = F.size, ring = (name, a, b, [x0, y0], [x1, y1], z) => { for (const [p, q] of [[a, [x0, b[1]]], [[x1, a[1]], b], [[x0, a[1]], [x1, y0]], [[x0, y1], [x1, b[1]]]]) tile(name, [p[0], q[0]], [p[1], q[1]], z) }
    ring('floor_grass_margin', low0, high0, [-x, -y], [x, y], 0); ring('floor_goal_gap', [-long0 / 2, -wide0 / 2], [long0 / 2, wide0 / 2], low0, high0, -0.02); for (const [i, { name, from: a, to: b }] of F.zones.entries()) tile(name, [a[0], b[0]], [a[1], b[1]], i ? -0.004 : -0.01)
    const r = O.ground.reach; ring('far_ground', [-r, -r], [r, r], [-long0 / 2, -wide0 / 2], [long0 / 2, wide0 / 2], -0.03) }

  const facade = (name, id, a, b, [z0, z1], u = 0) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = id * STYLE_STEP + u; add(name, [p3(...a, z0), p3(...b, z0), p3(...b, z1), p3(...a, z1)], [k, z0, k + l, z0, k + l, z1, k, z1]) }
  const house = (name, id, [x0, x1], [y0, y1], high, cap = 9) => { const line = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]; for (const [a, b] of pairs(line)) facade(name, id, a, b, [0, high]); const k = cap * STYLE_STEP; add(name, [p3(x0, y0, high), p3(x1, y0, high), p3(x1, y1, high), p3(x0, y1, high)], [k, 0, k, 0, k, 0, k, 0]) }
  const parapet = (name, x, y, z, over = 0.35, high = 0.35) => { const k = 9 * STYLE_STEP, w = [x[0] - over, x[1] + over, y[0] - over, y[1] + over]; for (const [a, b] of pairs([[w[0], w[2]], [w[1], w[2]], [w[1], w[3]], [w[0], w[3]], [w[0], w[2]]])) add(name, [p3(...a, z - high), p3(...b, z - high), p3(...b, z), p3(...a, z)], [k, 0, k, 0, k, 0, k, 0]); add(name, [p3(w[0], w[2], z), p3(w[1], w[2], z), p3(w[1], w[3], z), p3(w[0], w[3], z)], [k, 0, k, 0, k, 0, k, 0]) }
  for (const [name, id] of [['far_danchi_east', 0], ['far_danchi_west', 1], ['far_office_dark', 2], ['far_office_white', 3], ['far_arena', 4], ['far_buildings_back', 5]]) { const { x, y, top: high } = O.boxes[name]; house(name, id, x, y, high); parapet(name, x, y, high + 0.1, name === 'far_arena' ? 0.8 : 0.35, name === 'far_arena' ? 1.1 : 0.35) }
  {
    const name = 'far_danchi_east', { x: [left, right], y: [, front], top } = O.boxes[name]
    const [x, y, high] = O.tank, base = high - 1.55, foot = top + .1
    const face = (style, ...points) => add(name, points.map(q => p3(...q)), [style * STYLE_STEP, 0, style * STYLE_STEP, 0, style * STYLE_STEP, 0, style * STYLE_STEP, 0])
    const ring = [[x - 1, y - 1], [x + 1, y - 1], [x + 1, y + 1], [x - 1, y + 1]]
    for (const [a, b] of pairs([...ring, ring[0]])) {
      face(11, [...a, base], [...b, base], [...b, high], [...a, high])
      if (!fine) continue
      const dx = (b[0] - a[0]) * .032, dy = (b[1] - a[1]) * .032
      const edge = (at, d, z) => [at[0] + dx * d, at[1] + dy * d, z]
      for (const p of [a, b]) face(12, edge(p, -1, foot), edge(p, 1, foot), edge(p, 1, base), edge(p, -1, base))
      for (const [p, q] of [[a, b], [b, a]]) face(12, edge(p, -1, foot), edge(p, 1, foot), edge(q, 1, base), edge(q, -1, base))
    }
    face(9, ...ring.map(p => [...p, high]))
    if (fine) {
      face(10, ...ring.map(p => [...p, base]))
      for (let i = 1; i <= 3; i++) {
        const z = foot - i * flatStorey, lip = front + .35, low = z - .28
        face(9, [left, lip, low], [right, lip, low], [right, lip, z], [left, lip, z])
        face(10, [left, front, low], [right, front, low], [right, lip, low], [left, lip, low])
        face(9, [left, front, z], [right, front, z], [right, lip, z], [left, lip, z])
        for (const side of [left, right]) face(9, [side, front, low], [side, lip, low], [side, lip, z], [side, front, z])
      }
    }
  }
  {
    const { towards, away, wide, top: high, end, tank, behind } = O.apartment, { at: [x, y], side: [sx, sy] } = heading('back', towards, away), p = (t, d) => [x + sx * t - sy * d, y + sy * t + sx * d], line = [p(-wide / 2, 0), p(wide / 2, 0), p(wide / 2, 10), p(-wide / 2, 10)]
    for (const [a, b] of pairs([...line, line[0]])) facade('far_apartment_home', 6, a, b, [0, high]); add('far_apartment_home', line.map(q => p3(...q, high)), Array(8).fill(9 * STYLE_STEP)); facade('far_apartment_home', 9, p(end[0], -0.3), p(end[1], -0.3), [0, end[2]])
    facade('far_apartment_home', 9, p(tank[0], 2), p(tank[1], 2), [tank[2], tank[3]]); for (const t of [tank[0], tank[1] - 0.25]) facade('far_apartment_home', 9, p(t, 2), p(t + 0.25, 2), [high, tank[2]]); facade('far_apartment_home', 10, behind[0], behind[1], [0, behind[2]])
  }
  { const { towards, away, list } = O.towers, { at: [x, y], side: [sx, sy] } = heading('away', towards, away); list.forEach(([t, wide, high], i) => { const p = (a, d) => [x + sx * a - sy * d, y + sy * a + sx * d], line = [p(t - wide / 2, 0), p(t + wide / 2, 0), p(t + wide / 2, 25), p(t - wide / 2, 25)]; for (const [a, b] of pairs([...line, line[0]])) facade('far_towers_north', 7 + i % 2, a, b, [0, high]) }) }

}

export function groves(add, fine) {
  for (const [name, belts] of Object.entries(O.belts)) if (!roundTrees.some(tree => tree.name === name)) belts.forEach((belt, k) => {
    const list = crowns(belt, 60 * k + name.length * 7), all = long(belt.line), n = Math.round(all / (fine ? 0.55 : 2)), kind = (name.length * 7 + k) % 60 * GROVE_STEP, at = i => {
      const u = all * i / n; const [x, y, tall] = along(belt.line, u); let high = tall * 0.8
      for (const c of list) { const t = Math.abs(u - c.u) / c.r; if (t < 1) high = Math.max(high, c.spire ? c.top + 0.9 - 4.6 * t : c.top - c.r * 0.55 * (1 - Math.sqrt(1 - t * t))) }
      return { u, high: high * Math.min(1, 0.5 + 0.5 * Math.min(u, all - u) / belt.wide) + (fine ? 0.6 * (odd(i * 3 + k) - 0.5) + 0.7 * (odd(Math.floor(i / 3) * 5 + k) - 0.5) : 0), xy: [x, y] }
    }
    for (let i = 0, a = at(0); i < n; i++) { const b = at(i + 1); add(name, [p3(...a.xy, 0), p3(...b.xy, 0), p3(...b.xy, b.high), p3(...a.xy, a.high)], [kind + a.u, 0, kind + b.u, 0, kind + b.u, 1, kind + a.u, 1]); a = b }
  })
  const ball = (name, [x, y], [z0, z1], r, id, [n, m]) => {
    const u = (id % 60) * GROVE_STEP, middle = (z0 + z1) / 2, at = (i, j) => { const up = (j / m - 0.5) * Math.PI, a = (i % n) / n * 2 * Math.PI, end = j === 0 || j === m, q = end ? 0 : r * Math.cos(up) * (0.82 + 0.36 * odd(id * 31 + (i % n) * 7 + j * 13)); return p3(x + q * Math.cos(a), y + q * Math.sin(a), middle + (z1 - z0) / 2 * Math.sin(up) + (end ? 0 : 0.2 * r * (odd(id * 17 + i % n + j * 5) - 0.5))) }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const [p, q, v, w] = [i / n * 2 * Math.PI, (i + 1) / n * 2 * Math.PI, 2 + j / m, 2 + (j + 1) / m]; add(name, [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], [u + p, v, u + q, v, u + q, w, u + p, w]) }
  }
  for (const { name, at: [x, y], r, top: high, id } of roundTrees) {
    const foot = high * (name === 'far_cherry' ? 0.34 : 0.22); if (!fine) { ball(name, [x, y], [foot, high], r, id, [7, 4]); continue }
    ball(name, [x, y], [foot + 0.6, high * 0.93], r * 0.8, id, [11, 6])
    for (let k = 0; k < 6; k++) { const a = 6.28 * (k / 6 + 0.14 * odd(id * 5 + k)), out = r * 0.62, size = r * (0.38 + 0.18 * odd(id + k * 9)), crest = foot + (high - foot) * (0.55 + 0.45 * odd(id * 3 + k * 7)); ball(name, [x + out * Math.cos(a), y + out * Math.sin(a)], [Math.max(foot, crest - 1.7 * size), crest], size, id + k + 1, [9, 6]) }
  }
  for (const [i, [x, y, high]] of O.cedars.entries()) {
    const n = fine ? 16 : 6, tiers = fine ? 19 : 2, name = y < -120 ? 'far_forest_main' : 'far_forest_east', u = (i + 50) * GROVE_STEP
    const at = (j, k) => {
      if (k === tiers) return p3(x, y, high)
      const key = i * 221 + k * 37 + j % n, t = k / tiers, a = j % n * 2 * Math.PI / n + .13 * Math.sin(k * 3.5)
      const r = 3.4 * (1 - t) ** .64 * (.71 + .46 * odd(key))
      const z = high * (.25 + .75 * t) + (fine ? .71 * (odd(key + 17) - .5) : 0)
      return p3(x + r * Math.cos(a), y + r * Math.sin(a), z)
    }
    for (let k = 0; k < tiers; k++) for (let j = 0; j < n; j++) {
      const a = u + j * 2 * Math.PI / n, b = u + (j + 1) * 2 * Math.PI / n, v = 4 + k / tiers, w = 4 + (k + 1) / tiers
      add(name, [at(j, k), at(j + 1, k), at(j + 1, k + 1), at(j, k + 1)], [a, v, b, v, b, w, a, w])
    }
  }
}
