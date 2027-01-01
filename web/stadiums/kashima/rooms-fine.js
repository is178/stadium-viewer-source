import { bayEdges, lap, lowerFloor, stadium } from './geometry.js'
import { decks, flat, mix, onto, p3, pairs, trace } from './pen.js'
import { bayLeg, canopy, corners, cosy, deckZ, desks, doorsAt, gateOf, legOf, light, shelters, trio } from './rooms.js'
import { benches } from './rows.js'
import { EXTRA } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { posts, rail } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'
import { PITCH } from '../../src/field.js'

const R = stadium.shell.rooms, both = [1, -1], { upper } = decks, SUN = 1.9, DIM = 0.6
const K = { round: 70, panel: 71, glass: 72, dark: 73, under: 74, trees: 75, outside: 76, far: 77, turf: 78, screen: 79, sheet: 80, wood: 81, weave: 82, louver: 83, concrete: 84, cloth: 85 }
const paint = (list, kind, power) => list.map(name => [name, [albedo(light[name], power), kind]])
export const looks = Object.fromEntries([
  ...paint(['side_concourse_floor', 'side_concourse_soffit', 'side_concourse_ceiling', 'side_concourse_wall', 'side_stair_out', 'room_main_floor', 'room_main_recess', 'room_main_door', 'wall_end_recess'], K.under, DIM),
  ...paint(['side_concourse_column'], K.round, 0.52), ...paint(['wall_end_column', 'side_corner_column'], K.round, 1.05), ...paint(['side_corner_pier_back', 'side_corner_strut'], K.concrete, 1.3), ...paint(['side_corner_beam', 'side_corner_open', 'side_concourse_edge'], K.concrete, 0.85), ...paint(['seat_comfortable_step', 'room_main_vip_wall', 'side_corner_locker_base'], K.concrete, SUN), ...paint(['gate_corner_floor', 'side_board_back_strip_top', 'side_board_back_strip_rear'], K.concrete, 0.8), ...paint(['gate_corner_flank'], K.concrete, 0.9),
  ...paint(['wall_end_dark', 'wall_end_pale', 'side_corner_blank'], K.panel, DIM), ...paint(['wall_back_panel'], K.panel, 0.27), ...paint(['wall_main_panel'], K.panel, 0.43), ...paint(['room_main_wall', 'room_main_box'], K.panel, 0.65),
  ...paint(['room_main_box_window', 'room_main_box_bright'], K.glass, SUN), ...paint(['room_back_glass'], K.glass, 0.42), ...paint(['room_main_glass'], K.glass, 0.27), ...paint(['room_corner_window'], K.glass, 0.5), ...paint(['gate_corner_opening'], K.dark, SUN), ...paint(['seat_comfortable_floor'], K.turf, DIM),
  ...paint(['side_concourse_brace', 'wall_back_doors', 'room_corner_window_door'], KIND.plain, DIM), ...paint(['seat_comfortable_curb', 'seat_comfortable_screen', 'room_main_box_board', 'room_main_camera_deck', 'room_main_camera_roof', 'room_main_camera_box', 'gate_corner_door', 'gate_corner_inner'], KIND.plain, SUN), ...paint(['seat_press_desk'], KIND.plain, 1), ...paint(['seat_comfortable_red_back', 'seat_comfortable_seat', 'seat_comfortable_cushion'], KIND.plain, 0.8), ...paint(['room_bench_long', 'room_bench_short', 'room_bench_official'], KIND.plain, 0.65),
  ...paint(['seat_comfortable_table', 'room_bench_wood'], K.wood, SUN), ...paint(['seat_comfortable_sofa', 'seat_comfortable_sofa_table'], K.weave, SUN), ...paint(['room_bench_tent', 'gate_main_tunnel'], K.cloth, SUN), ...paint(['side_corner_locker'], K.louver, SUN), ...paint(['room_bench_roof'], EXTRA.pane, SUN),
  ...paint(['side_board_back_led', 'side_board_back_strip'], K.screen, SUN), ...paint(['side_board_goal_low'], K.sheet, SUN), ...paint(['far_ground'], K.outside, SUN), ...paint(['far_corner_woods'], K.trees, SUN), ...paint(['far_hill_blue'], K.far, SUN)
])

const white = albedo(0xf2f2f0), silver = albedo(0xb4b8ba), steel = albedo(0x8d9294), black = albedo(0x26272a), grey = albedo(0x5b5e60), wood = albedo(0xa98458), green = albedo(0x5a906b), glow = 0xfff4e0
const cube = (mesh, [x0, x1], [y0, y1], [z0, z1], colour, kind = 0) => mesh.box([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, (z1 - z0) / 2], colour, kind)
const frame = (mesh, at, cuts, highs, thick, colour) => { const [a, b] = [cuts[0], cuts.at(-1)], [low, high] = [highs[0], highs.at(-1)]; for (const u of cuts) mesh.beam(at(u, low), at(u, high), thick, colour); for (const z of highs) mesh.beam(at(a, z), at(b, z), thick, colour) }
const main = (x, y, z) => [x, -y, z], range = (from, to, count) => Array.from({ length: count + 1 }, (_, i) => mix(from, to, i / count))

const { concourse: C } = R, openings = [[1, -1, C.open.main], [1, 1, C.open.back], [-1, 1, C.open.back], [-1, -1, C.open.main]].map(([sx, sy, x]) => {
  const spot = (x, y) => onto(upper, p3(sx * x, sy * y, 0)).u, [a, b] = [spot(x, 80), spot(99, C.open.end)]
  return [Math.min(a, b), Math.max(a, b)].map(u => u - (Math.abs(a - b) > lap / 2 && u > lap / 2 ? lap : 0)).sort((p, q) => p - q)
})
const executives = () => {
  const { bays, single } = stadium.lower.stands.main.executive, groups = Map.groupBy(benches.flatMap(b => b.kinds.flatMap((kind, i) => kind === 'executive' ? [{ b, u: b.middle(i) }] : [])), ({ b }) => b.row)
  const alone = single.map(i => bayEdges('main', i))
  return [...groups.values()].flatMap(list => pairs(list.sort((p, q) => p.u - q.u)).filter(([p, q]) => q.u - p.u > 0.7 && q.u - p.u < 1.1 && !alone.some(([a, z]) => p.u > a && p.u < z)).map(([p, q]) => ({ b: p.b, u: (p.u + q.u) / 2 })))
}

export const pieces = {
  seat_executive_table({ mesh }) { for (const { b, u } of executives()) { const [x, y] = b.at(u, 0, 0); cube(mesh, [x - 0.11, x + 0.11], [y - 0.2, y + 0.25], [b.z, b.z + 0.55], black) } },
  seat_comfortable_arms({ mesh }) {
    const { y: near, high: [seat, top] } = R.back.seats, y = near + 0.55, arm = deckZ + seat + 0.14
    for (const at of cosy) for (const [off, wide] of trio) for (const s of both) { const x = at + off + s * (wide / 2 - 0.03); cube(mesh, [x - 0.03, x + 0.03], [y + 0.02, y + 0.6], [arm, arm + 0.04], wood); for (const back of [0.05, 0.55]) mesh.beam([x, y + back, deckZ], [x, y + back, arm], 0.04, grey) }
    for (const at of cosy) for (const x of [at - 1.4, at - 0.6]) for (const back of [-0.08, 0.34]) mesh.beam([x, near + back, deckZ], [x, near + back, deckZ + seat], 0.04, grey)
  },
  seat_press_chair({ mesh }) {
    const { gap, back } = R.press.chair
    for (const { x: [a, b], s, z } of desks) for (const x of range(a + 0.35, b - 0.35, Math.round((b - a - 0.7) / gap))) {
      const { y } = upper.at(x, s + back), rear = y - 0.23; cube(mesh, [x - 0.21, x + 0.21], [y - 0.21, y + 0.21], [z + 0.41, z + 0.46], black)
      mesh.quad([x - 0.2, rear, z + 0.5], [x + 0.2, rear, z + 0.5], [x + 0.2, rear - 0.04, z + 0.84], [x - 0.2, rear - 0.04, z + 0.84], black)
    }
  },
  seat_press_leg({ mesh }) { for (const { x: [a, b], s, z } of desks) for (const x of range(a + 0.1, b - 0.1, Math.round((b - a) / 1.8))) { const { y } = upper.at(x, s + 0.08); mesh.beam([x, y, z], [x, y, z + R.press.panel[0] + 0.02], 0.05, steel); mesh.beam([x, y - 0.34, z], [x, y - 0.34, z + 0.76], 0.05, steel) } },
  seat_press_box({ mesh }) {
    const { gap, size: [wide, high], runs } = R.press.box, middle = R.press.runs.slice(0, runs).map(([from]) => from)
    for (const { x: [a, b], s, z } of desks.filter(({ x }) => middle.includes(x[0]))) for (let x = a + gap / 2; x < b; x += gap) { const { y } = upper.at(x, s); cube(mesh, [x - wide / 2, x + wide / 2], [y, y + 0.08], [z - high - 0.04, z - 0.04], albedo(0xc3c4c2)) }
  },

  room_back_frame({ mesh }) { const { wall, glass, sill } = R.back; frame(mesh, (x, z) => [x, wall - 0.02, z], glass, [sill[0], sill[1]], 0.12, white); mesh.beam([glass[0], wall - 0.02, sill[1] - 0.42], [glass.at(-1), wall - 0.02, sill[1] - 0.42], 0.05, white) },
  wall_back_handle({ mesh }) { const { wall, doors, door: [wide, tall] } = R.back, y = wall - 0.06; for (const s of both) for (const x of doors) { frame(mesh, (u, z) => [s * x + u, y, z], [-wide / 2, wide / 2], [deckZ + 0.02, deckZ + tall], 0.06, grey); cube(mesh, [s * x + wide / 2 - 0.16, s * x + wide / 2 - 0.12], [y - 0.05, y], [deckZ + 0.95, deckZ + 1.12], silver) } },
  side_concourse_rail({ mesh }) { const [s, high] = C.rail, z = C.slab[3]; for (const [a, b] of openings) { const foot = trace(upper, a, b, s, z); for (const h of [0.4, 0.75, high]) rail(mesh, foot, h, 0.05, white); posts(mesh, foot, 1.9, [0, high], 0.06, white) } },
  side_concourse_pipe_light({ mesh }) {
    const { wall, glass } = R.back
    for (const s of both) for (const [k, thick] of [[0.08, 0.07], [0.17, 0.045]]) mesh.tube([s * (glass.at(-1) + 0.3), wall - k, 16.82], [s * (C.open.back - 0.2), wall - k, 16.82], thick / 2, silver, KIND.plain, 6)
  },
  side_concourse_gear({ mesh }) {
    const { back, main } = R, unit = (x, wall, side, top) => { const y = d => wall - side * d; cube(mesh, [x - 0.15, x + 0.15], [y(0.34), y(0.24)].sort((a, b) => a - b), [top - 0.25, top], silver); mesh.beam([x, y(0.2), top - 0.5], [x, y(0.2), top - 0.1], 0.07, black); mesh.beam([x, y(0), top - 0.45], [x, y(0.2), top - 0.45], 0.1, black) }
    for (const x of [-42.7, -41.35, -28.8, 15.5, 18.8, 28.8, 43.4]) unit(x, back.wall, 1, 16.78)
    for (const s of both) for (const [x, top] of [[47.9, 17.05], [61.8, 17.2], [63.05, 17.25], [63.05, 16.9]]) unit(s * x, -main.wall, -1, top)
  },
  side_stair_rail({ mesh }) {
    const { straight: [X, Y], radius } = stadium.upper.ring, { s: [s0, s1], turn: [a, b], thick } = C.stair, rad = Math.PI / 180
    for (const [sx, sy] of C.stair.at.map(where => corners[where])) for (const s of [s0, s1]) { const at = (k, h) => { const w = mix(a, b, k) * rad; return [sx * (X + (radius + s) * Math.cos(w)), sy * (Y + (radius + s) * Math.sin(w)), mix(C.slab[3], C.ceiling[1], k) + thick + h] }; mesh.beam(at(0, 1), at(0.9, 1), 0.06, steel, KIND.steel); for (const k of [0, 0.3, 0.6, 0.9]) mesh.beam(at(k, 0), at(k, 1), 0.05, steel, KIND.steel) }
  },

  room_main_frame({ mesh }) {
    const { wall, z: [sill, top], glass } = R.main
    for (const [x0, x1, kind, deep, panes] of glass) {
      const y = wall + 0.05 + deep
      if (kind === 'glass') frame(mesh, (x, z) => main(x, y, z), range(x0, x1, panes), [sill + 0.05, top - 0.14], 0.1, silver)
      if (kind === 'long') frame(mesh, (x, z) => main(x, y, z), range(x0 + 1.6, x1 - 1.6, panes), [sill + 0.05, top - 0.14], 0.1, silver)
      if (kind === 'doors') { const m = (x0 + x1) / 2; frame(mesh, (x, z) => main(x, y - 0.05, z), [m - 1.1, m, m + 1.1], [sill + 0.1, top - 0.35], 0.07, white); for (const x of doorsAt([x0, x1])) frame(mesh, (u, z) => main(x + u, y - 0.05, z), [-0.45, 0.45], [R.main.band[0] + 0.07, R.main.band[0] + 2.1], 0.07, silver) }
    }
  },
  room_main_box_frame({ mesh }) {
    const { bend: [bx, by], z: [low, sill, head, top], recess, windows, bay } = R.box
    for (const [x0, x1, bright, panes] of windows) frame(mesh, (x, z) => main(x, by + recess - 0.04, z), range(x0, x1, panes), [sill + 0.04, head - 0.04], bright ? 0.09 : 0.06, bright ? white : silver)
    for (let x = -Math.floor(bx / bay) * bay; x <= bx; x += bay) for (const z of [[low + 0.02, sill], [head, top]]) mesh.beam(main(x, by - 0.005, z[0]), main(x, by - 0.005, z[1]), 0.025, steel)
  },
  room_main_box_lamp({ mesh }) { const { bend: [, y], lamps, z: [low] } = R.box; for (const x of lamps) { cube(mesh, [x - 0.12, x + 0.12], [-y, -y + 0.16], [low + 0.42, low + 0.58], glow, EXTRA.lit); cube(mesh, [x - 0.15, x + 0.15], [-y, -y + 0.12], [low + 0.58, low + 0.66], grey) } },
  room_main_camera_rail({ mesh }) {
    const { roof: [a, b, thick], s: [s0, s1], z: [, z], rail: high } = R.camera_deck, line = [[a, s1], [a, s0 - 0.1], [b, s0 - 0.1], [b, s1]].map(([x, s]) => flat({ ...upper.at(x, s), z: z + thick }))
    for (const h of [0.4, 0.72, high]) rail(mesh, line, h, 0.05, black); posts(mesh, line, 1.6, [0, high], 0.06, black)
  },
  mast_main_cameras({ mesh }) {
    const { roof: [, , thick], s: [s0], z: [, top], cameras } = R.camera_deck, foot = top + thick
    for (const x of cameras) {
      const { y } = upper.at(x, s0 + 0.9), high = foot + 1.45
      for (const [dx, dy] of [[0, 0.42], [0.38, -0.25], [-0.38, -0.25]]) mesh.beam([x + dx, y + dy, foot], [x, y, high], 0.05, black)
      cube(mesh, [x - 0.14, x + 0.14], [y - 0.35, y + 0.25], [high, high + 0.32], black); mesh.tube([x, y + 0.25, high + 0.17], [x, y + 0.7, high + 0.17], 0.12, black); cube(mesh, [x - 0.05, x + 0.05], [y - 0.28, y - 0.02], [high + 0.32, high + 0.46], black); mesh.beam([x + 0.1, y - 0.2, high], [x + 0.25, y - 0.85, high - 0.2], 0.03, black)
    }
  },

  room_bench_frame({ mesh }) {
    const { y: [back] } = R.bench
    for (const [, x0, x1, count, , high] of shelters) {
      const line = canopy(high), bar = (s, z, thick) => mesh.beam([x0, back + s, z], [x1, back + s, z], thick, white)
      for (const x of range(x0, x1, count)) {
        for (const [[s0, z0], [s1, z1]] of pairs(line)) mesh.tube([x, back + s0, z0], [x, back + s1, z1], 0.03, white, KIND.plain, 6)
        mesh.tube([x, back, high - 0.6], [x, back + 0.2, 0.1], 0.035, white, KIND.plain, 6); mesh.beam([x, back - 0.05, 0.06], [x, back + 0.95, 0.06], 0.07, white); mesh.beam([x, back + 0.62, 0.06], [x, back + 0.62, 0.4], 0.05, white); mesh.beam([x, back + 0.3, 0.42], [x, back + 0.86, 0.38], 0.05, white)
      }
      bar(1.4, high, 0.06); bar(0.03, 0.86, 0.05); bar(0.7, 0.08, 0.06); bar(0.02, high - 0.18, 0.04)
    }
  },
  room_bench_board({ mesh }) { const { y: [back], board: [a, b] } = R.bench; for (const [, x0, x1, count, wood, high] of shelters) if (wood) for (const [p, q] of pairs(range(x0, x1, count))) cube(mesh, [mix(p, q, a), mix(p, q, b)], [back + 0.08, back + 0.1], [high - 0.53, high - 0.21], albedo(0x24304c)) },
  room_bench_tent_frame({ mesh }) {
    const { x: [a, b], y: [y0, y1], high } = R.bench.tent
    for (const x of [a, b]) { for (const y of [y0, y1]) mesh.beam([x, y, 0], [x, y, high], 0.07, white); mesh.beam([x, y0, high], [x, y1, high], 0.07, white) }
    for (const y of [y0, y1]) mesh.beam([a, y, high], [b, y, high], 0.07, white); mesh.beam([a, y0, 0.96], [b, y0, 0.96], 0.06, white); for (const x of [mix(a, b, 0.33), mix(a, b, 0.66)]) mesh.beam([x, y0, 0.96], [x, y0, high], 0.05, silver); mesh.beam([mix(a, b, 0.5), y0, 0], [mix(a, b, 0.5), y0, 0.96], 0.05, white)
  },

  room_corner_window_frame({ mesh }) { cornerBays((at, long, bay, west) => { const pane = R.corner.windows.find(([i]) => i === bay); if (!west || !pane) return; const [, wide, shift] = pane, [z0, z1] = R.corner.window, m = long / 2 + shift; frame(mesh, (u, z) => at(u, -0.02, z), [m - wide / 2, m + wide / 2], [z0, z1], R.corner.frame, white) }) },
  room_corner_window_fence({ mesh }) { cornerBays((at, long, bay, west) => { if (!west || bay !== 2) return; const z = R.corner.lower[1], r = R.corner.radius, line = [at(r, -0.3, z), at(long - r, -0.3, z)]; for (const h of range(0.12, R.corner.rail, 3)) rail(mesh, line, h, 0.04, silver); for (const p of range(0, 1, 2)) { const [x, y] = at(mix(r, long - r, p), -0.3, z); mesh.beam([x, y, z], [x, y, z + R.corner.rail], 0.05, silver, KIND.steel) } }) },
  side_corner_rail({ mesh }) { cornerBays((at, long, bay, west) => { if (west || !bay) return; const z = R.corner.sill, line = [at(0.4, -0.22, z), at(long - 0.4, -0.22, z)]; rail(mesh, line, 0.32, 0.045, silver); posts(mesh, line, 2, [0, 0.32], 0.045, silver) }) },
  side_corner_ladder({ mesh }) {
    const { columns, ladder, radius: r, foot, top } = R.corner
    for (const [where, i] of Object.entries(ladder)) {
      const [sx, sy] = corners[where], [cx, cy] = columns[i], l = Math.hypot(cx, cy), [nx, ny] = [-cx / l, -cy / l], at = (side, z) => [sx * (cx + nx * (r + 0.12) - ny * side), sy * (cy + ny * (r + 0.12) + nx * side), z], low = i === columns.length - 1 ? 6 : foot
      for (const side of [-0.15, 0.15]) mesh.beam(at(side, low), at(side, top), 0.05, silver); for (let z = low + 0.3; z < top; z += 0.4) mesh.beam(at(-0.15, z), at(0.15, z), 0.035, silver)
    }
  },
  side_corner_locker_fan({ mesh }) {
    const { bay, at, off, size: [w], z: [, z] } = R.corner.locker
    for (const [where, list] of Object.entries(at)) { const line = legOf(...bayLeg(corners[where], bay)); for (const u of list) for (const s of both) { const c = h => flat(line.at(u + s * w / 4, off, z + h)); mesh.tube(c(0), c(0.18), 0.4, silver, KIND.plain, 14); mesh.beam(flat(line.at(u + s * w / 4 - 0.4, off, z + 0.18)), flat(line.at(u + s * w / 4 + 0.4, off, z + 0.18)), 0.04, grey) } }
  },

  gate_corner_bar({ mesh }) { const { bar } = R.gate; for (const signs of Object.values(corners)) { const { sideFlank, goalFlank } = gateOf(signs), [p, q] = [sideFlank, goalFlank].map((v, i) => [mix(v[0], [goalFlank, sideFlank][i][0], 0.03), mix(v[1], [goalFlank, sideFlank][i][1], 0.03)]); mesh.tube([...p, bar], [...q, bar], 0.06, silver); for (const v of [p, q]) mesh.tube([...v, 0], [...v, bar], 0.06, silver) } },
  gate_corner_door_frame({ mesh }) {
    const { door, brace, closed } = R.gate
    for (const where of closed) { const { sideFlank, goalFlank } = gateOf(corners[where]), line = legOf(sideFlank, goalFlank); for (const s of [-0.06, 0.06]) for (const [a, b, way] of [[0.06, 0.49, 0], [0.51, 0.94, 1]].map(([a, b, way]) => [a * line.long, b * line.long, way])) { const at = (u, z) => flat(line.at(u, s, z)); frame(mesh, at, [a, b], [0.1, brace, door], 0.06, grey); mesh.beam(at(way ? b : a, door), at(way ? a : b, brace), 0.045, grey) } }
  },

  side_board_legs({ mesh }) {
    const { led, goal } = R.boards
    for (const x of range(led.x[0] + 0.4, led.x[1] - 0.4, Math.round((led.x[1] - led.x[0]) / led.sheet / 2))) { const y = led.y + led.thick; mesh.beam([x, y, led.z[1] - 0.15], [x, y + 0.5, 0.1], 0.05, black); mesh.beam([x, y - 0.1, 0.06], [x, y + 0.55, 0.06], 0.06, black); mesh.tube([x - 0.03, y + 0.5, 0.06], [x + 0.03, y + 0.5, 0.06], 0.06, black, KIND.plain, 8) }
    for (const s of both) for (const y of range(-goal.y + 0.3, goal.y - 0.3, Math.round(2 * goal.y / goal.sheet))) { const x = goal.x + goal.thick; mesh.beam([s * (x + goal.lean), y, goal.z[1] - 0.06], [s * (x + 0.55), y, 0], 0.045, steel); mesh.beam([s * x, y, 0.03], [s * (x + 0.55), y, 0.03], 0.045, steel) }
  },
  side_goal_post_green({ mesh }) { const { at: [x, y], top, pad: [r, high] } = R.nets.green; for (const sx of both) for (const sy of both) { const p = [sx * x, sy * y]; mesh.tube([...p, 0], [...p, top], 0.04, grey); mesh.tube([...p, 0.02], [...p, high], r, green, KIND.plain, 12); for (const z of [0.4, 1, 1.6]) mesh.tube([...p, z], [...p, z + 0.05], r + 0.008, albedo(0x24402c), KIND.plain, 12) } },
  side_goal_post_thin({ mesh }) { const { at: [x, y], top } = R.nets.thin; for (const sx of both) for (const sy of both) mesh.tube([sx * x, sy * y, 0], [sx * x, sy * y, top], 0.04, grey) },
  side_goal_rope({ mesh }) { const { green: { at: [gx, gy], top }, thin, tie } = R.nets, deep = PITCH.length / 2 + PITCH.goal.depth - 0.1, post = PITCH.goal.width / 2; for (const sx of both) for (const sy of both) { mesh.beam([sx * gx, sy * gy, top - 0.03], [sx * deep, sy * post, tie], 0.01, white); mesh.beam([sx * thin.at[0], sy * thin.at[1], thin.top - 0.03], [sx * deep, sy * post, tie], 0.01, white) } }
}
function cornerBays(draw) { for (const signs of Object.values(corners)) for (let bay = 0; bay < R.corner.columns.length - 1; bay++) { const line = legOf(...bayLeg(signs, bay)); draw((u, s, z) => flat(line.at(u, s, z)), line.long, bay, signs[1] < 0) } }

const night = 'uFlood > .5'
export const kinds = `if (kind == ${K.round}) { n = vec3(cos(u.x), sin(u.x), 0.); c *= .84 + .3 * fbm(vec2(u.x * 1.6, vP.z * .5)) + .1 * noise(vec2(u.x * 9., vP.z * .3)); c *= 1. - .25 * band(fract(vP.z / 1.8) - .5, .015); }
else if (kind == ${K.concrete}) { c *= .82 + .3 * fbm(vec2(dot(vP.xy, vec2(.6, .8)) * .8, vP.z * 1.6)); if (n.z < .5) c *= 1. - .22 * noise(vec2(dot(vP.xy, vec2(.8, .6)) * 5., vP.z * .4)) * smoothstep(.3, 1., u.y); else if (n.z > .9) c *= .92; }
else if (kind == ${K.panel}) { float seam = band(fract(u.x / .96) - .5, .016); c *= (.95 + .08 * hash(vec2(floor(u.x / .96 + .5), 3.))) * (1. - .28 * seam * smoothstep(90., 20., far)) * (.94 + .1 * fbm(vP.xy * .4 + vP.z)); }
else if (kind == ${K.glass}) {
  float room = hash(vec2(floor(dot(vP.xy, vec2(.31, .29))), 5.)), up = clamp(u.y, 0., 1.); vec3 v = normalize(uEye - vP); float edge = pow(1. - abs(dot(n, v)), 3.);
  add = ${night} ? mix(vec3(.10, .11, .10), vec3(.34, .28, .18), step(.45, room)) * (.35 + .65 * smoothstep(.0, .9, up)) : (mix(uBounce * vec3(.8, .95, .7), mix(uLow, vec3(dot(uLow, vec3(.3, .59, .11))), .6), smoothstep(.1, .95, up)) * (.05 + .3 * edge)) * (.75 + .5 * noise(vec2(u.x * .9, up * 2.)));
  c *= ${night} ? .15 : .62; shade = .8; sunny = .3; }
else if (kind == ${K.dark}) { c *= .5; shade = .3; sunny = 0.; }
else if (kind == ${K.under}) { c *= .84 + .3 * fbm(vP.xy * .5 + vP.z * .7); shade = .62; sunny = .8; if (${night}) { shade = .25; add = c * vec3(.16, .13, .09); } }
else if (kind == ${K.trees}) {
  float close = smoothstep(700., 220., far), body = noise(vec2(u.x * .16, vP.z * .22 + length(vP.xy) * .05)), tree = hash(vec2(floor(u.x / 6.5 + body), 4.)); vec2 g = vec2(u.x, vP.z * 1.1 + length(vP.xy) * .16);
  float clump = noise(g * .5 + body * 2.), leaf = noise(g * 1.4), gap = smoothstep(.2, .55, clump * .6 + leaf * .4);
  c *= mix(vec3(.72, .86, .66), vec3(1.3, 1.08, .84), tree * .5 + .5 * smoothstep(.3, .7, body)) * (.5 + .6 * smoothstep(0., .9, u.y)) * mix(1., .3 + .75 * gap + .3 * leaf, close);
  n = normalize(vec3(-normalize(vP.xy) * .45 + (vec2(clump, leaf) - .5) * 1.4, .8)); shade = ${night} ? .12 : .85; }
else if (kind == ${K.outside}) { float park = smoothstep(.45, .55, noise(vP.xy * .035)) * smoothstep(52., 64., length(max(abs(vP.xy) - vec2(51.3, 32.), 0.))); c = mix(c, vec3(.09, .12, .045), park) * (.8 + .4 * fbm(vP.xy * .3)); shade = ${night} ? .2 : 1.; }
else if (kind == ${K.far}) { c *= .92 + .16 * noise(vP.xy * .03); shade = ${night} ? .15 : 1.; }
else if (kind == ${K.turf}) { c *= .8 + .35 * fbm(vP.xy * 1.4) + .25 * (noise(vP.xy * 38.) - .5) * smoothstep(18., 5., far); shade = .7; }
else if (kind == ${K.screen}) { float seam = band(fract(u.x / 1.6) - .5, .02); c *= 1. - .5 * seam; vec3 v = normalize(uEye - vP); add = gloss(vP, normalize(n + vec3(0., 0., .2)), v) * .35 * step(n.z, .5); }
else if (kind == ${K.sheet}) { c *= (.95 + .07 * hash(vec2(floor(u.x / 2.4 + .5), 7.))) * (1. - .4 * band(fract(u.x / 2.4) - .5, .015)); }
else if (kind == ${K.wood}) { c *= .78 + .4 * noise(vec2(u.x * 1.2, vP.z * 22.)) * smoothstep(40., 8., far) + .2 * noise(vec2(u.x * .7, 2.)); }
else if (kind == ${K.weave}) { float fine = smoothstep(14., 4., far); c *= 1. - fine * .35 * step(.5, fract((vP.x + vP.y) * 11.)) * step(.5, fract(vP.z * 14.)); }
else if (kind == ${K.louver}) { if (abs(n.z) < .5) c *= 1. - .45 * smoothstep(60., 25., far) * step(.55, fract(vP.z * 9.)) * step(.14, fract(u.x * 1.25)); }
else if (kind == ${K.cloth}) { c *= .8 + .4 * noise(vec2(u.x * 5., vP.z * 1.6)) * smoothstep(60., 12., far) + .1 * noise(vP.xy * 3.); }`
export const head = ''

const G = R.ground, f = v => v.toFixed(3), colour = (hex, power) => { const v = albedo(parseInt(hex.slice(1), 16), power); return `vec3(${[16, 8, 0].map(k => f(((v >> k & 255) / 255) ** 2.2))})` }
const { lawn: L, cut: [[ax, ay], [bx, by]], drain, lid, dash } = G, wall = { x: stadium.lower.stands.north.wall, y: stadium.lower.stands.main.wall }, slant = Math.hypot(bx - ax, by - ay), { ends } = stadium.shell.stands.front_wall, gate = [ends.side, wall.y], post = [wall.x, ends.goal[1]], span = Math.hypot(post[0] - gate[0], post[1] - gate[1])
export const floor = {
  size: [140, 100], edge: G.edge, stripe: 5.25, tint: 'vec3(1.)',
  paint: `
vec3 clay = ${colour(G.clay, SUN)} * (.86 + .22 * mottle + .14 * (fbm(p * .9) - .5)) * grain, stone = ${colour(G.concrete, SUN)} * vec3(1.75, 1.3, 1.2) * (.84 + .3 * fbm(p * .7)) * (1. + (grain - 1.) * .5);
c = clay;
float side = max(box(p, vec2(0., ${f((L.back - L.main) / 2)}), vec2(${f(L.end)}, ${f((L.back + L.main) / 2)})), dot(vec2(q.x, -p.y) - vec2(${f(bx)}, ${f(by)}), vec2(${f((ay - by) / slant)}, ${f((bx - ax) / slant)})));
side = max(side, dot(vec2(q.x, -p.y) - vec2(${f(ax)}, ${f(ay)}), vec2(.7071)));
side += (noise(p * 2.3) - .5) * .06; lawn = inside(side); c *= 1. - .22 * smoothstep(.5, 0., side) * (1. - lawn);
float d = ${f(wall.x)} - q.x, ends = step(q.y, 42.3);
c = mix(c, stone, ends * inside(d - ${f(drain.wide)})); c = mix(c, ${colour(G.groove, SUN)}, ends * .75 * max(band(d - ${f(drain.line)}, .06), band(fract(p.y / ${f(drain.slot)}) - .5, .09) * step(.1, d) * step(d, .42) * smoothstep(.12, .7, fine)));
float mouth = dot(q - vec2(${gate.map(f)}), vec2(${f((gate[1] - post[1]) / span)}, ${f((post[0] - gate[0]) / span)})) + ${f(G.gate)};
float sill = ${f(G.east.y)} - ${f(G.east.lean)} * max(q.x - ${f(G.east.x)}, 0.) - p.y;
c = mix(c, stone, (p.y < 0. ? inside(-mouth) : inside(sill)) * (1. - lawn));
${lid.map(([x, y, wide]) => `{ float r = length(p - vec2(${f(x)}, ${f(y)})); c = mix(c, c * .45, band(r - ${f(wide / 2)}, .035)); }`).join('\n')}
c *= 1. - .25 * smoothstep(.35, 0., min(d, ${f(wall.y)} - q.y)) * (1. - lawn);
spread = mix(1., .55, smoothstep(4., 9., max(q.x - 52.5, q.y - 34.)));`,
  marks: `if (p.y < -34.) {
  float along = -p.y - ${f(dash.y[1])}, turn = q.x - ${f(dash.x[0])}, tick = ${f(dash.long + dash.gap)}, part = ${f(dash.long)};
  float deep = max(band(turn, ${f(dash.wide)}), band(q.x - ${f(dash.x[1])}, ${f(dash.wide)})) * step(0., along) * step(-p.y, ${f(dash.y[0])}) * inside(abs(mod(along, tick) - part * .5) - part * .5);
  float wide = band(along, ${f(dash.wide)}) * step(0., turn) * step(q.x, ${f(dash.x[1])}) * inside(abs(mod(turn, tick) - part * .5) - part * .5);
  line = max(line, max(deep, wide) * .85); }`
}
