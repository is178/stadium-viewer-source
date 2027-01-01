import { d, floorOf, stadium } from './geometry.js'
import { mix, path, point, sAt, shift } from './pen.js'
import { benchCover, benchLeg, benchRib, benchSeats, curbs, R, rampEnds } from './rooms-front.js'
import { light, signNames } from './rooms.js'
import { EXTRA } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { grille } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'
import { pairs } from '../../src/pen.js'
export { floor } from './rooms-floor.js'

const { curb: C, bay: B, benches: S, upper_rooms: U, lower_rooms: L, concourse: hall } = R, SUN = 1.9, DIM = 0.6, WEAK = 0.27
const K = { concrete: 70, facade: 71, doors: 72, dark: 73, under: 74, trees: 75, land: 76, sign: 77, column: 78, tiles: 79, cloth: 80, louver: 81, wall: 82, window: 83, bands: 84, stripes: 85, blind: 86, paint: 87, holes: 88, inside: 89, sash: 105, end: 106, recess: 107, hallLamp: 108, gateFloor: 114 }
const paint = (kind, list) => Object.entries(list).map(([name, [hex, power = SUN]]) => [name, [albedo(hex, power), kind]])
export const looks = Object.fromEntries([
  ...paint(K.concrete, { front_curb: [0xd9ccb6], main_walk_curb: [0x86837c, 0.85], 'main_walk_curb:end': [0xb9bfc4, DIM], 'player_ramps:edge': [0x8c9290, DIM], 'player_ramps:side': [0x565c5d, DIM], ramp_end_walls: [0x33383b, DIM], 'ramp_end_walls:beam': [0x8c9290, DIM], main_undercroft_columns: [0x59626a, 4.9], 'main_undercroft:panel': [0x6e7a86, 4.4], 'main_undercroft:dim': [0x454a4c, 4], screen_base_walls: [0xb2ae9d, 0.7], 'screen_base_walls:south': [0xa9ada8, 0.9], screen_side_walls: [0xb4a891, 1.5], 'screen_side_walls:top': [0xbfb093, 1], 'concourse_back_wall:edge': [0x3b3e36, DIM], concourse_stairs: [0x171918, DIM] }),
  ...paint(K.gateFloor, { 'gate_floors:in': [0x2b3f39, DIM] }),
  ...paint(K.paint, { 'gate_floors:raised': [0x5f8a77, 1.7], player_ramps: [0x263d39, DIM] }),
  ...paint(K.dark, { 'screen_side_walls:slot': [0x17181a, 1], 'main_undercroft_doors:way': [0x15181a, 1], main_room_gaps: [0x14171a, 0.13], 'main_room_doors:dark': [0x14181c, 0.2], 'main_upper_facade:under': [0x41484b, DIM], 'main_room_centre:window': [0x55656a, DIM] }),
  ...paint(K.under, { front_gutter: [0x8f8b7e], 'main_undercroft:lid': [0x2f3336, DIM], concourse_floor: [0x3a3a36, DIM], concourse_ceiling: [0x24261f, DIM], 'concourse_ceiling:beam': [0x2a2c26, DIM], concourse_back_wall: [0x1f1f1b, 2] }),
  ...paint(K.hallLamp, { 'main_concourse_windows:lamp': [0x94755f, DIM] }),
  ...paint(K.column, { concourse_columns: [0x4a4b3e, DIM] }), ...paint(K.doors, { main_undercroft_doors: [0x222c2a, 1.8] }),
  ...paint(KIND.plain, { front_white_boards: [0xf6f5f3, 1.7], 'concourse_windows:bar': [0x2a2d28, DIM], 'concourse_big_windows:bar': [0x30342f, DIM], 'main_concourse_windows:bar': [0x2a2d28, DIM], concourse_doors: [0x383f45, DIM], main_room_dividers: [0x7f8a94, 0.37], 'main_room_dividers:back': [0x2e3338, 0.3], main_room_doors: [0xa6afb8, .4], 'main_room_glass:frame': [0x7f8587, .42], 'main_room_centre:post': [0x7c8484, DIM], 'main_upper_windows:post': [0xa3acae, DIM], 'main_upper_end_windows:post': [0xa3acae, DIM], rear_light_panels: [0xb6b7b8, 0.4], 'rear_light_panels:frame': [0x8a8f92, 0.8], back_name_sign: [0x6f7a78, 0.137], 'back_name_sign:text': [0x6c2527, 0.137], 'back_name_sign:edge': [0x6c6d6c, DIM], ...Object.fromEntries(Object.keys(light).filter(name => /(signs|board)_?\w*:edge$/.test(name) && name !== 'back_name_sign:edge').map(name => [name, [0x8b8d90, 1]])) }),
  ...paint(K.cloth, { player_canopy: [0xd9e0da, 1.2], 'player_canopy:in': [0xc8bfa8, 1.3] }), ...paint(K.louver, { concourse_vents: [0x2e342f, DIM] }), ...paint(K.wall, { main_room_wall: [0x858b8f, 0.37], 'main_room_wall:cap': [0x9a9fa2, 0.37], 'main_room_wall:floor': [0x55585a, DIM], main_room_centre: [0x767976, 0.42], main_upper_recess: [0x4d5558, 0.18] }), ...paint(K.tiles, { main_room_tile_walls: [0xa3adb8, 0.36] }),
  ...paint(K.facade, { main_upper_facade: [0x7c817e, WEAK], 'main_upper_facade:top': [0x7c817e, WEAK], 'main_upper_facade:sill': [0x959a96, WEAK] }),
  ...paint(K.end, { main_upper_end_walls: [0x818992, WEAK], 'main_upper_end_walls:top': [0x818992, WEAK] }),
  ...paint(K.sash, { 'main_upper_windows:frame': [0x928278, 0.3] }), ...paint(K.recess, { 'main_upper_windows:open': [0x34424b, DIM] }),
  ...paint(K.window, { main_upper_windows: [0x7f8f8a, 0.31], main_upper_end_windows: [0x7f8f8a, DIM] }), ...paint(K.blind, { 'main_upper_windows:blind': [0xa3b0ad, DIM] }), ...paint(K.inside, { 'main_room_glass:in': [0x66604b, 0.38] }),
  ...paint(EXTRA.pane, { concourse_windows: [0x3a4444], concourse_big_windows: [0x3a4444], concourse_slits: [0x3a4444], main_concourse_windows: [0x3a4444], main_room_glass: [0x4c5559], 'rear_light_panels:pane': [0xb9c8d0] }),
  ...paint(K.sign, { ...Object.fromEntries(signNames.map(([name, hex]) => [name, [hex, name.startsWith('main_low') ? 0.84 : name.startsWith('main') ? 0.46 : 1.1]])), }),
  ...paint(K.trees, { outside_trees: [0x39431f] }), ...paint(K.land, { outside_ground: [0xa5a296] }), ...paint(K.concrete, { outside_arena: [0xdcebf0] }), ...paint(K.bands, { 'outside_arena:window': [0x58718e] }), ...paint(K.stripes, { outside_building_east: [0xc4ac97] })
])

const steel = albedo(0xcfcac0), silver = albedo(0xbec3ca), black = albedo(0x1d1e20), dim = albedo(0x3a3d40), grey = albedo(0x6b6e70), pane = 0xb4cddd
const range = (from, to, count) => Array.from({ length: count + 1 }, (_, i) => mix(from, to, i / count))
const cube = (mesh, [x0, x1], [y0, y1], [z0, z1], colour, kind = 0) => mesh.box([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, (z1 - z0) / 2], colour, kind)
const hose = (pipes, points, r, colour) => { const turn = i => { const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(...b.map((v, k) => v - a[k])); return b.map((v, k) => (v - a[k]) / l) }; for (let i = 1; i < points.length; i++) pipes.add(points[i - 1], points[i], r, colour, { ways: [turn(i - 1), turn(i)], round: [+(i === 1), +(i === points.length - 1)] }) }

const sheet = benchRib.map(([y, z], i) => {
  const a = benchRib[Math.max(0, i - 1)], b = benchRib[Math.min(benchRib.length - 1, i + 1)]
  return { at: [y + .03, z - .03], tilt: Math.atan2(b[0] - a[0], b[1] - a[1]) }
})
const seats = { black: albedo(0x2a2b2e, 1), sky: albedo(0x2c86bc, 1), blue: albedo(0x1d4ac6, 1) }, deck = [albedo(0x33363a), albedo(0x7d8083)]
function bench({ mesh, glass }, set) {
  const { x: [x0, x1], bays, colour } = set
  const { pipes } = mesh, ribs = range(x0, x1, bays), middle = bays > 4 ? [(x0 + x1) / 2] : [], at = x => ([y, z]) => [x, y, z], [rearY] = S.rear, [frontY] = S.foot
  for (const x of [...ribs, ...middle.map(x => x + .09)]) hose(pipes, benchRib.map(at(x)), 0.04, silver)
  for (const x of [x0, x1, ...middle]) { hose(pipes, benchLeg.map(at(x)), 0.032, silver); pipes.add([x, ...S.rail], [x, S.tip[0] - 0.16, S.rail[1]], 0.035, silver) }
  for (const [y, z] of [S.rear, S.rail, S.tip, [rearY, 0.1]]) pipes.add([x0, y, z], [x1, y, z], 0.04, silver)
  for (const x of [x0, x1, ...middle]) { pipes.add([x, rearY, 0.1], [x, frontY, 0.1], 0.04, silver); pipes.add([x, rearY, 0.1], [x, ...S.rear], 0.04, silver); for (const y of [rearY + 0.12, frontY - 0.12]) mesh.tube([x - 0.03, y, 0.075], [x + 0.03, y, 0.075], 0.075, black, KIND.plain, 8) }
  for (const [y0, y1, tint] of [[rearY, S.seat_y - 0.12, deck[1]], [S.seat_y - 0.12, S.seat_y + 0.36, deck[0]]]) mesh.quad([x0, y0, 0.115], [x1, y0, 0.115], [x1, y1, 0.115], [x0, y1, 0.115], tint)
  pipes.add([x0, S.seat_y + 0.36, 0.1], [x1, S.seat_y + 0.36, 0.1], 0.03, grey)
  for (const [a, b] of pairs(ribs)) for (const [p, q] of pairs(sheet))
    glass.quad([a, ...p.at], [b, ...p.at], [b, ...q.at], [a, ...q.at], pane, 0, [0, p.tilt, 1, p.tilt, 1, q.tilt, 0, q.tilt])
  const y = S.seat_y, tint = seats[colour]
  for (const { from: a, to: b, seats: places } of benchSeats(set)) { for (const x of places) { const w = 0.225
    cube(mesh, [x - w, x + w], [y + 0.02, y + 0.46], [0.5, 0.56], tint); const [low, high] = [[y + 0.05, 0.56], [y - 0.06, S.seat_top]], back = 0.05
    for (const o of [0, back]) mesh.quad([x - w, low[0] - o, low[1]], [x + w, low[0] - o, low[1]], [x + w * 0.9, high[0] - o, high[1]], [x - w * 0.9, high[0] - o, high[1]], tint); mesh.quad([x - w * 0.9, high[0], high[1]], [x + w * 0.9, high[0], high[1]], [x + w * 0.9, high[0] - back, high[1]], [x - w * 0.9, high[0] - back, high[1]], tint)
    for (const s of [-1, 1]) mesh.quad([x + s * w, low[0], low[1]], [x + s * w, low[0] - back, low[1]], [x + s * w * 0.9, high[0] - back, high[1]], [x + s * w * 0.9, high[0], high[1]], tint)
  } pipes.add([a, y + 0.24, 0.46], [b, y + 0.24, 0.46], 0.025, grey); for (const x of range(a + 0.2, b - 0.2, Math.max(1, Math.round((b - a) / 1.6)))) pipes.add([x, y + 0.24, 0.13], [x, y + 0.24, 0.46], 0.022, grey) }
}

const { frame, boards } = C, gaps = boards.map(range => range.map(x => sAt(x, frame.far, false)).sort((a, b) => a - b))
export const frames = curbs.flatMap(([from, to]) => { const cuts = [from + 0.3, ...gaps.filter(([a, b]) => a > from && b < to).sort((p, q) => p[0] - q[0]).flat(), to - 0.3]; return cuts.flatMap((a, i) => i % 2 ? [] : [[a, cuts[i + 1]]]) })
export const pieces = {
  front_board_frame({ bars }) {
    const up = ([x, y], z) => [x, y, z], [low, second] = frame.bars, gap = second - low, code = Math.round(gap * 100) + 100 * 35 + 1e4 * 10 + 1e6 * 4, lift = gap / 2 - low
    for (const [a, b] of frames) {
      const foot = path(a, b, frame.far, 0); grille(bars, foot.map(p => up(p, 0)), [0, frame.top], { gap: 0.99, bar: 0, post: frame.gap, width: 0.05 }, steel)
      for (const [p, q] of pairs(foot)) { const long = Math.hypot(q[0] - p[0], q[1] - p[1]); bars.quad(up(q, 0.02), up(q, 0.99), up(p, 0.99), up(p, 0.02), steel, code, [0.02 + lift, long, 0.99 + lift, long, 0.99 + lift, 0, 0.02 + lift, 0]) }
    }
  },
  ramp_bridge_rails({ mesh }) {
    const { outer: [o0], inner, beam, rail: high } = B.ramp, tint = albedo(0x9aa0a0, 1.1)
    for (const { shut, way } of rampEnds) { const x = shut + way * 0.14, y = far => point(sAt(x, far), far, 0)[1], [a, b] = [y(o0), y(inner)], long = Math.abs(b - a); for (const o of [-0.03, 0.03]) mesh.quad([x + o, a, beam], [x + o, b, beam], [x + o, b, high], [x + o, a, high], tint, K.holes, [0, 0, long, 0, long, high - beam, 0, high - beam]); cube(mesh, [x - 0.05, x + 0.05], [Math.min(a, b), Math.max(a, b)], [high, high + 0.04], tint) }
  },
  bench_south(to) { bench(to, S.south) },
  bench_fourth(to) { bench(to, S.fourth) },
  bench_north(to) { bench(to, S.north) },
  main_upper_gear({ mesh }) {
    const { rods, dishes, boxes } = U.gear, { front, z: [, high] } = U, far = front - 0.12, dish = 0.18
    for (const [s, top] of rods) { const [x, y] = point(s, far, 0); mesh.pipes.add([x, y, high - 0.3], [x, y, top], 0.03, black); cube(mesh, [x - 0.09, x + 0.09], [y - 0.09, y + 0.09], [top - 0.25, top], black) }
    for (const [s, z] of dishes) { const a = point(s, far - 0.05, z), b = point(s, far + 0.1, z), [x, y] = point(s, far + 0.1, 0); mesh.tube(a, b, dish, black, KIND.plain, 12); const c = point(s, far - 0.05, z); for (let i = 0; i < 6; i++) { const [p, q] = [i, i + 1].map(k => { const w = k / 6 * Math.PI * 2, [px, py] = point(shift(s, dish * Math.cos(w), far), far - 0.05, 0); return [px, py, z + dish * Math.sin(w)] }); mesh.quad(c, p, q, c, dim) } mesh.pipes.add([x, y, high - 0.3], [x, y, z], 0.03, black) }
    for (const [s, z] of boxes) { const [x, y] = point(s, far, 0); cube(mesh, [x - 0.17, x + 0.17], [y - 0.14, y + 0.14], [z - 0.32, z], black); mesh.pipes.add([x, y, high - 0.2], [x, y, z - 0.4], 0.035, black) }
  }
}

const night = 'uFlood > .5', f = n => n.toFixed(3)
const { side, end } = stadium.ring, { windows } = stadium.shell.roof, { trim } = U
export const head = `
float canopyVeil = .3;
// 反射した視線と、各階の窓を通る楕円のもう一方の交点で、対面のどこが映るかを近似する。
vec3 roomReflection(vec3 p, vec3 n, bool high) {
  vec3 r = reflect(normalize(p - uEye), n);
  vec2 radius = vec2(${f(end.offset + end.radius)}, ${f(side.radius - side.offset)}) + ringOf(p.xy);
  vec2 ray = r.xy / radius;
  float t = max(0., -2. * dot((p.xy - MIDDLE) / radius, ray) / max(dot(ray, ray), 1.e-7));
  vec3 q = p + r * t;
  float aisle = smoothstep(.1, 1.2, abs(q.z - LID)), upper = smoothstep(LID, BROW, q.z);
  vec3 rows = mix(vec3(.38, .44, .56), vec3(.44, .4, .34), upper) * (uSky * .28 + uBounce + uFlood * .085);
  rows *= (.35 + .65 * aisle) * (.8 + .36 * noise(q.xz * vec2(.45, 1.3)));
  if (!high) {
    float clear = 1. - smoothstep(LID - .4, LID + .1, p.z + r.z * max(ringOf(p.xy) - DECK, 0.) / max(dot(r.xy, inward(p.xy)), .1));
    return rows * clear + uBounce * .05;
  }
  vec3 roof = roofGlow(q.xy, clothOf(q.xy, 8.)) * .65 + uFlood * vec3(.07, .065, .052);
  vec3 sky = skyAt(clamp(r.z, 0., 1.));
  float glass = smoothstep(${f(windows.low - .8)}, ${f(windows.low + .8)}, q.z);
  float covered = smoothstep(${f(windows.top - .6)}, ${f(windows.top + .6)}, q.z);
  return mix(mix(mix(rows, sky * .52, glass), roof, covered), sky, opening(p, r));
}`
export const kinds = `if (kind == ${K.concrete}) { c *= .84 + .26 * fbm(vec2(u.x * .7, vP.z * 1.4)) + .06 * noise(vec2(u.x * 5., vP.z * 9.)); if (n.z < .5) c *= .9 + .1 * smoothstep(0., .5, u.y); if (vP.z < 1.87 && bowl(vP.xy) > 3.6) { shade = .42; sunny = 0.; } }
else if (kind == ${K.facade} || kind == ${K.end}) {
  bool endWall = kind == ${K.end};
  float z = vP.z, facing = abs(dot(n.xy, inward(vP.xy))), x = u.x * .25;
  float panel = .91 + .15 * noise(vec2(floor(x + .5), 8.)) + .09 * (fbm(vec2(u.x * .5, z * .8)) - .5);
  float edge = band(fract(x) - .5, .012) * facing;
  float groove = band(z - ${f((trim.groove[1] + trim.groove[0]) / 2)}, ${f(trim.groove[1] - trim.groove[0])});
  float lip = band(z - ${f(trim.groove[1])}, .046) + band(z - ${f(trim.skirt)}, .06);
  float cap = smoothstep(${f(trim.cap - .035)}, ${f(trim.cap + .035)}, z);
  float ribs = cos(u.x * 34.) * (1. - smoothstep(.025, .105, length(vec2(ux.x, uy.x))));
  c *= panel * (1. - .24 * edge) * (1. - .42 * cap);
  if (endWall) {
    float inset = smoothstep(${f(U.end_far + .05)}, ${f(U.end_far + U.inset - .05)}, ringOf(vP.xy));
    c *= 1. - .21 * smoothstep(${f(U.end_window[1])}, ${f(U.end_window[1] + .16)}, z);
    c *= (1. - .45 * band(z - ${f(trim.end_seam)}, .08)) * (1. - .43 * inset);
  } else {
    vec3 skirt = mix(vec3(1.5, 1.75, 2.08), vec3(1.18, 1.18, 1.2), smoothstep(${f(trim.skirt - .06)}, ${f(trim.skirt + .04)}, z));
    vec3 head = mix(vec3(1.19, 1.1, .98), vec3(1.02, 1.08, 1.16) * (1. + .12 * ribs), smoothstep(${f(trim.groove[0])}, ${f(trim.groove[1])}, z));
    c *= (z < ${f(U.window[0])} ? skirt : head) * (1. - .65 * groove) * (1. - .39 * lip);
  }
  float direct = smoothstep(.46, .96, dot(n, normalize(uEye - vP)));
  shade = (.6 + .4 * facing) * mix(.46, .95, direct);
  add = c * uSky * (.012 + .033 * direct) * facing;
}
else if (kind == ${K.doors}) {
  float x = u.x / 1.15, bar = min(1., band(fract(x) - .5, .06) + band(u.y - .95, .05) + .6 * band(fract(x) - .56, .02)), pale = hash(vec2(floor(x + .5), 6.));
  float reveal = .48 + .52 * smoothstep(.04, .52, 1. - u.y);
  float view = 1. - smoothstep(.025, .13, normalize(uEye - vP).z);
  c = mix(c * (.34 + .56 * pale), vec3(.079, .088, .087), bar) * reveal;
  shade = .47; sunny = 0.;
  add = (1. - bar) * uBounce * vec3(.032, .053, .034) * (.4 + .86 * pale) * reveal * view;
  if (${night}) add += (1. - bar) * vec3(.05, .05, .042) * (.3 + pale);
}
else if (kind == ${K.gateFloor}) {
  float lightIn = gateLight(vP, mix(.6, GATE_DEPTH, u.y));
  c *= (.82 + .34 * fbm(vP.xy * .88)) * vec3(.7, 1.1, 1.);
  shade = .45 * lightIn; sunny = 0.;
  add = c * (uSky * .076 + uBounce * .28) * lightIn;
}
else if (kind == ${K.dark}) {
  shade = .3; sunny = 0.;
  float depth = ringOf(vP.xy);
  if (depth > ${f(L.front)} && vP.y < 0. && abs(vP.x) < 45.) {
    float sky = 1. - smoothstep(${f(L.front)}, ${f(L.back)}, depth);
    if (vP.z > LOFT) sky = 1. - smoothstep(${f(U.front)}, ${f(U.recess)}, depth);
    c *= .54 + 1.16 * sky;
    add = (uSky * .007 + uBounce * .02) * sky;
  }
}
else if (kind == ${K.under}) {
  float d = ringOf(vP.xy), t = smoothstep(DECK, ${f(hall.back)}, d);
  float wall = 1. - abs(n.z), edge = smoothstep(0., .7, min(vP.z - ${f(d.concourse_floor - .02)}, ${f(hall.ceiling)} - vP.z));
  float grain = fbm(vP.xy * .45 + vP.z * .8);
  c *= (.81 + .34 * grain) * mix(1., .57 + .43 * edge, wall);
  shade = mix(.57, .24, t); sunny = 0.;
  if (d > DECK) {
    float pillar = abs(d - ${f(hall.column[0])}), rear = max(0., ${f(hall.back)} - d);
    vec2 lightIn = hallLight(vP.xy, max(.6, rear * .72));
    float bay = lightIn.x * (.28 + .72 * t), side = 1. - .78 * lightIn.y * (1. - smoothstep(.2, 4., pillar));
    vec3 outside = uSky * (.013 * (1. - t) + .072 * bay) * (.32 + .68 * abs(n.z));
    vec3 inside = uIndoor * vec3(.021, .017, .011) * (.18 + uFlood * .6) * (.16 + .8 * bay + .22 * grain);
    add = (inside + outside) * side * mix(1., .42 + .45 * edge, wall);
    c *= side * (1. - .41 * wall * t);
  }
}
else if (kind == ${K.column}) {
  float w = abs(fract(u.x / 1.3) - .5), turn = dot(n.xy, inward(vP.xy));
  float ends = smoothstep(0., .8, min(vP.z - ${f(d.concourse_floor - .02)}, ${f(hall.ceiling)} - vP.z));
  float box = inside(abs(vP.z - 12.3) - 1.05) * step(.7, abs(turn));
  c *= (.85 + .25 * fbm(vec2(u.x * .8, vP.z))) * (1. - .55 * box * step(w, .2)) * (.6 + .4 * ends);
  float window = hallLight(vP.xy, 5.).x;
  vec3 spill = uSky * vec3(.033, .03, .016) * (.16 + 1.52 * window) + uIndoor * vec3(.018, .016, .011) * (.08 + uFlood * .65);
  add = spill * (.55 + .45 * turn) * (.46 + .54 * ends) * (1. - .65 * box * step(w, .2));
  shade = .53 + .25 * turn; sunny = .25;
}
else if (kind == ${K.hallLamp}) { add = vec3(.37, .2, .066) * uIndoor * (.8 + .2 * uFlood); }
else if (kind == ${K.tiles}) { float grid = min(1., band(fract(u.x) - .5, .05) + band(fract(vP.z * 1.) - .5, .05)); c = mix(c * (.94 + .1 * hash(floor(vec2(u.x, vP.z) + .5))), c * .55, grid * .8); shade = .85; sunny = .4; }
else if (kind == ${K.cloth}) { float k = (u.x - ${B.canopy.flat[0].toFixed(2)}) / ${((B.canopy.y[0] - B.canopy.y[1] - B.canopy.flat[0] - B.canopy.flat[1]) / B.canopy.folds).toFixed(4)}; c *= (.9 + .12 * noise(vec2(u.x * 7., vP.z * .7)) + .06 * fbm(vP.xy * 2.)) * (1. - .45 * step(0., k) * step(k, ${B.canopy.folds.toFixed(1)}) * smoothstep(.75, .1, abs(fract(k) - .5) * 2.)); if (n.z < .5) c *= 1. - .6 * step(0., k) * step(k, ${B.canopy.folds.toFixed(1)}) * smoothstep(.5, .15, abs(fract(k) - .5) * 2.) * smoothstep(.02, .06, ${B.canopy.shoulder.toFixed(2)} - vP.z) * smoothstep(.28, .16, ${B.canopy.shoulder.toFixed(2)} - vP.z); shade = 1.; add = c * (uSky * .3 + uBounce) * (.45 + .55 * max(n.z, 0.)); }
else if (kind == ${EXTRA.pane} && bowl(vP.xy) < -1.) {
  float tilt = u.y + .025 * (noise(vP.xz * vec2(4., 2.)) - .5);
  vec3 m = vec3(0., -cos(tilt), sin(tilt)), v = normalize(uEye - vP), r = reflect(-v, m);
  Around field = around(vP);
  float daylight = 1. - smoothstep(.13, .7, uFlood);
  float reach = (RIM - vP.z) / max(r.z, .05);
  float skyEdge = (EDGE - ringOf(vP.xy + reach * r.xy)) / reach;
  float clearSky = smoothstep(-.18, .25, skyEdge) * smoothstep(.04, .29, r.z) * daylight;
  float mirror = .065 + .77 * pow(1. - clamp(abs(dot(m, v)), 0., 1.), 2.2);
  mirror += (.14 + .44 * clearSky) * (1. - mirror) * smoothstep(.08, .71, r.z) * daylight;
  float rim = 1. - smoothstep(.035, .1, min(u.x, 1. - u.x));
  vec3 seen = scenery(vP, r, field) + uFlood * (.05 + .28 * smoothstep(.14, .35, r.z)) * vec3(.76, .85, .94);
  seen = mix(seen, vec3(.34, .41, .56) * skyAt(clamp(r.z, 0., 1.)) + .17 * uSky, clearSky * .84);
  vec3 dust = vec3(.84, .94, 1.) * (uSunCol * uSun.z * .014 * field.sun + uSky * .024 + uFlood * .006);
  canopyVeil = 1. - (1. - mirror) * (.88 - .1 * rim);
  add = (seen * 1.32 * mirror + dust * (.9 + .2 * noise(vP.xz * 6.))) / canopyVeil;
  canopyVeil *= inside(max(${f(benchCover.bottom)} - vP.z, vP.y - ${f(benchCover.front)}));
  c = vec3(0.);
}
else if (kind == ${K.louver}) { c *= .7 + .6 * smoothstep(.2, .6, fract(vP.z * 8.)); shade = .7; sunny = 0.; }
else if (kind == ${K.wall}) {
  float x = u.x / 3.9, joint = fract(x) - .5, top = vP.x > ${f(L.middle[0])} && vP.x < ${f(L.middle[1])} ? ${f(L.middle_top)} : ${f(L.wing_top)};
  float panel = .9 + .2 * hash(vec2(floor(x + .5), 5.)), seam = band(joint, .015);
  c *= panel * (1. - .44 * seam + .2 * band(joint - .013, .01)) * (.93 + .13 * fbm(vec2(u.x * .4, vP.z)));
  float high = smoothstep(LOFT, ${f(U.z[0])}, vP.z);
  float gap = mix(${f(L.ceiling)}, ${f(U.z[0])}, high) - vP.z;
  float lightIn = smoothstep(.02, 1.6, gap);
  shade = .53 + .47 * lightIn; sunny = n.z > .5 ? 0. : .4;
  c *= 1. + .3 * band(vP.z - top, .1);
  add = c * uSky * (.018 + .057 * lightIn) * (1. - .5 * high);
}
else if (kind == ${K.sash}) {
  float face = abs(dot(n.xy, inward(vP.xy)));
  shade = .52 + .48 * face; sunny = 0.;
  add = uSky * (.025 * face + .012 * max(n.z, 0.));
}
else if (kind == ${K.recess}) {
  float depth = smoothstep(${f(U.front + U.inset)}, ${f(U.front + U.inset + 1.6)}, ringOf(vP.xy));
  float up = smoothstep(${f(U.window[0])}, ${f(U.window[1])}, vP.z);
  float visible = (1. - .65 * depth) * (1. - .76 * up);
  c *= .65 + .5 * noise(vec2(u.x * 1.25, vP.z));
  shade = .23 + .5 * visible; sunny = 0.;
  add = uSky * vec3(.028, .034, .04) * visible + uIndoor * uFlood * vec3(.028, .021, .012) * depth * (.25 + .75 * noise(vP.xy * .65));
}
else if (kind == ${K.window} || kind == ${K.blind}) {
  float id = floor(u.x * .5), x = u.x - id * 2., cell = hash(vec2(id, 7.));
  float edge = min(x, 1. - x), rim = min(edge, .65 * min(u.y, 1. - u.y));
  float reveal = (.51 + .49 * smoothstep(0., .052, rim)) * (1. - .42 * smoothstep(.7, 1., u.y));
  vec3 v = normalize(uEye - vP);
  float face = clamp(dot(n, v), 0., 1.), mirror = .051 + .14 * pow(1. - face, 3.);
  vec3 seen = roomReflection(vP, n, true);
  bool blind = kind == ${K.blind};
  float folds = noise(vec2(x * 12., id)), raised = smoothstep(-.085, .005, v.z);
  c *= mix(vec3(.43, .74, .84), vec3(1.23, 1.29, 1.32), cell) * reveal;
  if (blind) c *= 1.02 + .86 * folds;
  c *= (.56 + .44 * smoothstep(.42, .91, face)) * (.85 + .39 * raised);
  shade = .82; sunny = .12;
  add = reveal * (.58 + .42 * smoothstep(.44, .9, face)) * (mirror * seen * (blind ? .62 : 1.) + uSky * vec3(.003, .009, .017));
  add += uBounce * vec3(.26, .22, .13) * raised * reveal * face * (.2 + .8 * folds);
  add += uIndoor * uFlood * vec3(.085, .064, .04) * reveal * (.18 + .82 * cell) * (blind ? .46 : 1.);
}
else if (kind == ${EXTRA.pane} && vP.y < 0. && abs(ringOf(vP.xy) - ${f(L.glass)}) < .18 && vP.z < LOFT) {
  vec3 v = normalize(uEye - vP);
  float face = clamp(dot(n, v), 0., 1.), high = smoothstep(-.015, .048, v.z) * smoothstep(.48, .92, face), grazing = pow(1. - face, 3.);
  float aperture = .6 + .4 * smoothstep(.02, .48, 1. - u.y);
  canopyVeil = .27 + .32 * grazing + .15 * high;
  vec3 reflection = roomReflection(vP, n, false) * (.036 + .1 * grazing + .13 * high);
  vec3 warm = uBounce * vec3(.46, .4, .26) * high * (.6 + .76 * noise(vec2(u.x * 1.58, vP.z)));
  add = aperture * (warm + reflection) / canopyVeil;
  c *= .2;
}
else if (kind == ${K.inside}) {
  float depth = smoothstep(${f(L.glass)}, ${f(L.back)}, ringOf(vP.xy));
  float well = smoothstep(.04, .75, min(vP.z - ${f(L.floor)}, ${f(L.ceiling)} - vP.z));
  float wall = (1. - abs(n.z)) * well, grain = fbm(vec2(u.x * .55, vP.z * .9));
  c *= (.37 + .94 * grain) * (1. - .53 * depth) * (.65 + .35 * wall);
  shade = .32; sunny = 0.;
  add = vec3(1., .82, .59) * uIndoor * (.003 + uFlood * .06) * (.32 + .68 * wall) * (.26 + .9 * grain);
}
else if (kind == ${K.paint}) { c *= .84 + .3 * fbm(vP.xy * .8) + .1 * (noise(vP.xy * 6.) - .5); }
else if (kind == ${K.holes}) { float x = abs(fract(u.x / .54) - .5) * .54; c *= 1. - .85 * inside(u.y > .18 ? length(vec2(x, u.y - .18)) - .17 : x - .17); }
else if (kind == ${K.sign}) {
  float id = floor(u.x * .5), x = u.x - id * 2.;
  float aspect = signAspect(vP, ux, uy);
  float repeat = max(1., floor(aspect / 9. + .5));
  float message = 8. + mod(7. * id + 3. * floor(x * repeat), 16.);
  c = lettering(c, vec2(x * repeat, u.y), aspect / repeat, message) * (.92 + .14 * u.y);
  c *= 1. - .23 * (1. - inside(max((abs(x - .5) - .5) * 6., abs(u.y - .5) - .47)));
  if (${night}) add = c * .03;
}
else if (kind == ${K.trees}) {
  float fine = length(vec2(ux.x, uy.x)), body = noise(vec2(u.x * .15, vP.z * .2)), clump = noise(vec2(u.x, vP.z) * .7 + body * 3.), leaf = mix(noise(vec2(u.x, vP.z) * 2.1), .5, smoothstep(.08, .3, fine)), haze = .25 * smoothstep(200., 500., far), lit = smoothstep(.42, .7, clump * .6 + leaf * .4), hole = smoothstep(.7, .78, noise(vec2(u.x, vP.z) * 2.7 + 40.)) * smoothstep(.5, .85, u.y) * smoothstep(.2, .06, fine);
  c *= mix(vec3(.6, .7, .6), vec3(1.6, 1.5, .9), smoothstep(.35, .75, body)) * (.08 + .2 * u.y + 1.3 * lit) * (1. - hole); add = uLow * (hole * .35 + haze * .12); c *= 1. - haze; n = normalize(vec3(inward(vP.xy) * .5 + (vec2(clump, leaf) - .5), .9)); shade = ${night} ? .12 : .9; }
else if (kind == ${K.land}) { float r = length(vP.xy), green = smoothstep(.42, .55, noise(vP.xy * .05)) * smoothstep(105., 125., r); c = mix(c * (.85 + .3 * fbm(vP.xy * .2)), vec3(.075, .1, .04), green); c = mix(c, vec3(.03, .037, .024) * (.5 + fbm(vP.xy * .4)), smoothstep(70., 60., bowl(vP.xy))); shade = ${night} ? .15 : .95; }
else if (kind == ${K.bands}) { c *= 1. - .35 * band(fract(u.x / 1.5) - .5, .12); shade = ${night} ? .2 : 1.; }
else if (kind == ${K.stripes}) { float row = fract(vP.z / 1.15); c = mix(c, vec3(.13, .115, .095), smoothstep(.5, .58, row) * smoothstep(1., .94, row)); c *= .92 + .14 * noise(vec2(u.x * .4, floor(vP.z / 1.15))); shade = ${night} ? .15 : 1.; }`
