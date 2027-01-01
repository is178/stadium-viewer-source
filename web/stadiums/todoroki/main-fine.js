import { blocks, place } from './geometry.js'
import { K } from './kinds.js'
import { between, deckLine, END, guestRows, lanes, line, lowLanes, lowRows, lowSpans, lowWallS, mouths, railed, rows1, rows2, size, tables, wallSpans } from './main.js'
import { facets, flat, mix, pairs } from './pen.js'
import { along, foldingChair, grille, letters, posts, rail } from './rails.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const WALL1 = 70, WALL2 = 71, PLATE = 72, FORM = 73, HALL = 74, PANE = 75, SLATS = 76, METAL = 77, DRAPE = 78, WOOD = 79
const open = (hex, light = 0.6) => albedo(hex, light), deep = (hex, light = 0.32) => albedo(hex, light)

export const looks = {
  main_tread: [open(0x8f9393), KIND.step], main_riser: [open(0x85898a), KIND.step], main2_riser: [open(0x8d9088), KIND.step], main_aisle: [open(0x868a8a, 0.7), K.aisle], main2_aisle: [open(0x8f9088, 0.5), K.aisle], main2_glow: [open(0xeceeec), KIND.plain], main2_walk: [open(0x8a8f90), KIND.concrete],
  main_low_seats: [open(0x9a9e9e), KIND.step], main_low_stair: [open(0xd2d0ca), METAL], main_low_front: [open(0xa5a49e), KIND.concrete], main_low_side: [open(0xc8c4bc), PLATE], main_low_under: [open(0x34383a), KIND.concrete], lowgate: [deep(0x2a2f31), KIND.concrete], lowgate_pale: [deep(0xa9aca6), KIND.concrete],
  main1_front_wall: [open(0xb3b9b2, 0.85), WALL1], main_wall_cap: [open(0xc4c8c4), KIND.concrete], main_front_gate: [open(0x8b979b, 0.8), DRAPE], main_end: [open(0xaaaea8, 0.4), KIND.concrete],
  mainrecess: [deep(0x4f534d, 0.444), FORM], maindoor: [deep(0x1b1f26), KIND.plain], maindoor_white: [deep(0xd5d8d2, 0.55), KIND.plain], maindoor_shutter: [deep(0x6b878d, 0.7), DRAPE], maindoor_glass: [deep(0x1a262b, 0.45), PANE], maindoor_curtain: [deep(0x59676a), DRAPE], maindoor_dark: [deep(0x10141a), KIND.plain], tunnel: [deep(0x5c5f4c), FORM],
  mainback1: [open(0xb4b7b0), KIND.concrete], main1_white_panel: [open(0xecf3f6), KIND.plain], main1_wheelchair: [open(0x8b8f8e), KIND.concrete], curvewall: [open(0x9ba298, 0.37), FORM], main1_vip_floor: [open(0x7d8286), KIND.concrete], main1_vip_wall: [open(0xebede7), KIND.concrete],
  glassroom: [open(0x22303a), PANE], glassroom_curtain: [open(0x64685b), DRAPE], glassroom_column: [open(0xa9ada7), KIND.concrete], whitebelt: [open(0xe2e5df), WALL1], upperroom: [deep(0x0f161d, 0.6), PANE], upperroom_column: [deep(0x4f5659), KIND.plain], upperroom_lodge: [deep(0x8f988f, 1), KIND.concrete], louver: [deep(0x24282a), SLATS], louver_wood: [deep(0xa89878, 2), SLATS],
  mainconc: [deep(0x1c2122, 0.5), HALL], mainconc_floor: [deep(0x5f6466), KIND.concrete], greenwall: [deep(0x0e350b, 0.5), KIND.plain], concledge: [0xffffff, K.lit], conclattice: [deep(0x4a3f33, 0.8), SLATS], mainshop: [deep(0xb4b7b0, 1.6), KIND.plain], mainshop_yellow: [deep(0x9aa548, 1.4), KIND.plain], mainshop_mouth: [deep(0x676b5d, 0.8), KIND.plain], main_conc_door: [deep(0x15191c), KIND.plain],
  main_column: [open(0x566165, 1), KIND.concrete], underdeck: [deep(0x262b2c, 0.5), HALL], underdeck_lamp: [0xffffff, K.lit],
  main2_front_wall: [open(0xbcc2bc, 0.65), WALL2], main2_white_panel: [open(0xe9eef0), KIND.plain], main2_number_wall: [open(0x3d4246), KIND.plain], main2_vom: [open(0xa7aba5), KIND.concrete], main2_vom_pale: [open(0xc6c9c3), KIND.concrete], main2_vom_shade: [open(0x5a5f5d), KIND.concrete], main2_vom_dark: [open(0x1a1e20), KIND.plain], main2_vom_lamp: [0xffffff, K.lit], main2_ledge: [open(0xd2d5cf), KIND.concrete], mainback2: [open(0xa7aba5), KIND.concrete],
  main1_desk: [open(0x2d3f54), KIND.plain], main1_desk_top: [open(0xc9cccb), KIND.plain], main2_desk: [open(0x50555a), KIND.plain], main2_desk_top: [open(0x8f9392), KIND.plain],
  main_wood_deck: [open(0xb29f91), WOOD], main_wood_floor: [open(0x8f8a80), KIND.concrete], main_wood_riser: [open(0xb8b9ac), WOOD], main_wood_dark: [albedo(0xc67f55), WOOD], main_ramp: [open(0x4d5355), KIND.concrete]
}

const steel = open(0xa9aca9), dark = open(0x4a4f52), tube = open(0xb9bdb9, 0.85), pipe = open(0xb4b8b6), white = open(0xdfe2df), black = open(0x17191b), blue = open(0x2f6da6)
const { front_wall: wall, main2_front: front2, main2_walkway: walk2, main2_details: upper, low_edge: low, centre_box: box, centre_detail: room, side_walls: sides, under_columns: pillars, concourse: hall, wheelchair } = size
const at = (w, s, z) => flat(place(line, w, s, z)), path = ([a, b], s, z) => facets('main', a, b).map(w => at(w, s, z))
function crate(mesh, [w0, w1], [s0, s1], [z0, z1], colour, kind = KIND.plain) {
  const p = (w, s, z) => at(w, s, z)
  mesh.quad(p(w0, s0, z0), p(w1, s0, z0), p(w1, s0, z1), p(w0, s0, z1), colour, kind); mesh.quad(p(w0, s1, z0), p(w1, s1, z0), p(w1, s1, z1), p(w0, s1, z1), colour, kind); mesh.quad(p(w0, s0, z1), p(w1, s0, z1), p(w1, s1, z1), p(w0, s1, z1), colour, kind)
  for (const w of [w0, w1]) mesh.quad(p(w, s0, z0), p(w, s1, z0), p(w, s1, z1), p(w, s0, z1), colour, kind)
}
function hoop(mesh, a, b, high, thick, colour, cut = 0.09) {
  const up = (p, h) => [p[0], p[1], p[2] + h], l = Math.hypot(...a.map((v, i) => b[i] - v)), k = cut / l, to = (p, q, t) => p.map((v, i) => mix(v, q[i], t)), [p, q] = [up(a, high), up(b, high)]
  const line = [a, up(a, high - cut), to(p, q, k), to(p, q, 1 - k), up(b, high - cut), b]; for (const [m, n] of pairs(line)) mesh.beam(m, n, thick, colour, KIND.steel)
}
const barOn = (mesh, span, s, z, high, gap, thick, colour) => { const points = path(span, s, z); rail(mesh, points, high, thick, colour); posts(mesh, points, gap, [0, high], thick * 0.8, colour, 0.15) }

function lowFence(mesh, bars) {
  const [{ front, floor }] = lowRows, s = front + 0.12, high = low.fence_high, open2 = lowLanes
  for (const span of lowSpans) {
    for (const [a, b] of between(open2, ...span)) { const n = Math.max(1, Math.round((b - a) / 1.35)), long = (b - a) / n; for (let k = 0; k < n; k++) { const ends = [a + long * k + 0.05, a + long * (k + 1) - 0.05].map(w => at(w, s, floor)); hoop(mesh, ...ends, high, 0.035, pipe); grille(bars, ends, [0.02, high - 0.03], { gap: 0.13, bar: 0.014 }, pipe) } }
    for (const [a, b] of open2) if (a > span[0] && b < span[1]) { const ends = [a + 0.03, b - 0.03].map(w => at(w, s, floor)); hoop(mesh, ...ends, high, 0.035, pipe); rail(mesh, ends, high / 2, 0.03, pipe) }
  }
}
function wallPads(mesh) {
  for (const lane of lowLanes) for (const [w, way] of [[lane[0], -1], [lane[1], 1]]) crate(mesh, [Math.min(w, w + way * 0.3), Math.max(w, w + way * 0.3)], [lowWallS - 0.05, lowWallS + 0.18], [wall.top_z - 0.9, wall.top_z + 0.02], black)
}
function blueChair(mesh, w, s, z) {
  const [l, r] = [w - 0.22, w + 0.22], lean = [[l, s + 0.22, z + 0.42], [r, s + 0.22, z + 0.42], [r - 0.03, s + 0.32, z + 0.86], [l + 0.03, s + 0.32, z + 0.86]].map(p => at(...p))
  mesh.quad(...lean, blue); mesh.quad(lean[3], lean[2], at(r - 0.03, s + 0.37, z + 0.85), at(l + 0.03, s + 0.37, z + 0.85), blue); crate(mesh, [l, r], [s - 0.2, s + 0.22], [z + 0.36, z + 0.44], blue); mesh.beam(at(w, s + 0.1, z), at(w, s + 0.1, z + 0.36), 0.06, black, KIND.plain)
}
function foldingChairs(mesh) {
  const z = wheelchair.terrace_floor_z[1], s = sides.south[0][1] - 0.45
  for (const from of [59.4, 97.6]) for (let k = 0; k < 5; k++) foldingChair(mesh, (x, back, high) => at(from + k * 0.95 + x, s + back, z + high), black, dark)
}
function boardRails(mesh, bars) {
  const [s0, s1] = sides.fence_s, z = wheelchair.terrace_floor_z[1]
  for (const w of sides.fence_w) { const points = [at(w, s0, z), at(w, s1, z)]; rail(mesh, points, 1.4, 0.045, steel); posts(mesh, points, 2, [0, 1.4], 0.04, steel); grille(bars, points, [0.05, 1.38], { gap: 0.12, bar: 0.014 }, steel) }
}
function midRail(mesh) {
  const { mid_rail_z: [low2, high] } = upper, z = walk2.floor_z
  for (const span of railed()) { const points = path(span, walk2.rail_s, z); rail(mesh, points, high - z, 0.05, steel); rail(mesh, points, low2 - z, 0.035, steel); posts(mesh, points, 1.7, [0, high - z], 0.045, steel, 0.05) }
}
function numbers(mesh) {
  const spans = railed(), s = walk2.rail_s + 0.015, [z0, z1] = [14.12, 14.3], wide = 0.42
  for (const { code, w: [from, to], deck } of blocks) if (deck.key === 'main2') {
    const own = spans.filter(([a, b]) => a > from - 0.5 && b < to + 0.5); if (!own.length) continue
    for (const left of [own.at(-1)[1] - 0.15, ...own[0][1] - own[0][0] > 1.5 ? [own[0][0] + 0.15 + wide] : []]) letters(mesh, code, [at(left, s, z0), at(left - wide, s, z0), at(left - wide, s, z1), at(left, s, z1)], open(0x3d4246))
  }
}
function aisleHoops(mesh) {
  for (const row of [208]) {
    const step = rows2.find(r => r.row === row), next = rows2.find(r => r.row === row + 1), busy = tables.filter(t => t.deck === 'main2' && row >= t.rows[0] - 1 && row <= 216).map(t => [t.w[0][0] - 1.3, t.w.at(-1)[1] + 1.3])
    for (const [a, b] of lanes('main2', step)) { const w = a + 0.09; if (b - a < 0.5 || busy.some(([p, q]) => b > p && a < q)) continue; hoop(mesh, at(w, step.front + 0.1, step.floor), at(w, next.front + 0.05, next.floor), 0.9, 0.04, steel) }
  }
}
function mouthRails(mesh, bars) {
  const near = rows2.find(r => r.row === 208).front, fence = (points, high = 1.05) => { rail(mesh, points, high, 0.05, steel); posts(mesh, points, 1.6, [0, high], 0.04, steel); grille(bars, points, [0.06, high - 0.02], { gap: 0.12, bar: 0.014 }, steel) }
  for (const { w: [a, b], beam_s: beam, top_z: top } of mouths) for (const w of [a + 0.075, b - 0.075]) {
    const slope = [at(w, near + 0.05, deckLine(near + 0.05) + 0.3), at(w, beam, deckLine(beam) + 0.3)]
    if (top === null) { rail(mesh, slope, 0.55, 0.045, steel); posts(mesh, slope, 1.7, [0, 0.55], 0.04, steel) } else fence(slope)
    if (top !== null && top > 17) fence([at(w, beam, top), at(w, upper.vom_back_s, top)])
  }
  for (const { w, beam_s: beam, top_z: top } of mouths) if (top !== null) fence([at(w[0], beam + 0.05, top), at(w[1], beam + 0.05, top)]); else { const points = [at(w[0], beam + 0.02, 16.82), at(w[1], beam + 0.02, 16.82)]; rail(mesh, points, 0.4, 0.05, steel); rail(mesh, points, 0.2, 0.035, steel); posts(mesh, points, 1.4, [0, 0.4], 0.04, steel) }
}
function braces(mesh) {
  const { s, foot, heads, brace, slim, pipe_w: thin } = pillars, z0 = hall.floor_z, z1 = hall.ceiling_z
  for (const [w, way] of brace) for (const head of heads) mesh.tube(at(w + way * foot, s, z0), at(w + way * head, s, z1), pillars.tube / 2, tube, KIND.plain, 10)
  for (const [w, way] of slim) for (const head of [0.45, 1.9]) mesh.tube(at(w + way * 0.75, s, z0), at(w + way * head, s, z1), 0.08, tube, KIND.plain, 8)
  mesh.tube(at(thin, hall.back_s - 1, z0), at(thin, hall.back_s - 1, z1), 0.08, white, KIND.plain, 8)
}
function deckFence(mesh, glass) {
  const [high, lower] = size.north_platforms, steps = [[{ ...high, w: [high.w[0], wallSpans.north] }, rows1.find(r => r.row === 116).front], [lower, lower.s[1]]]
  for (const [{ w: [a, b], s: [s0], floor_z: z, rail_top_z: top }, s1] of steps) for (const points of [[at(a, s0 + 0.05, z), at(b, s0 + 0.05, z)], [at(a + 0.05, s0, z), at(a + 0.05, s1, z)]]) {
    const tall = top - z; for (const h of [0.08, tall]) rail(mesh, points, h, 0.05, white); posts(mesh, points, 1.6, [0, tall], 0.05, white)
    for (const [p, q] of pairs(along(points, 1.6))) glass.quad([p[0], p[1], p[2] + 0.1], [q[0], q[1], q[2] + 0.1], [q[0], q[1], q[2] + tall - 0.04], [p[0], p[1], p[2] + tall - 0.04], 0x9fb0b4, K.pane, [0, 0, 1.6, 0, 1.6, 1, 0, 1])
  }
}

export const pieces = {
  main1_front_rail: ({ mesh }) => { for (const [span, s] of wallSpans.front) barOn(mesh, span, s, wall.top_z, 0.1, 2, 0.035, steel) },
  main2_front_rail: ({ mesh }) => barOn(mesh, [size.ends.w2[0] + 0.1, END], front2.s + front2.thickness / 2, front2.top_z, upper.bar_above, 2, 0.035, dark),
  main_low_fence: ({ mesh, bars }) => lowFence(mesh, bars),
  main_wall_pad: ({ mesh }) => wallPads(mesh),
  main1_vip: ({ mesh }) => guestRows.vip.flat().forEach(({ w, s, z }) => blueChair(mesh, w, s, z)),
  main1_nook_chair: ({ mesh }) => guestRows.nook.flat().forEach(({ w, s, z }) => blueChair(mesh, w, s, z)),
  main1_folding_chair: ({ mesh }) => foldingChairs(mesh),
  main1_wheelchair_rail: ({ mesh, bars }) => boardRails(mesh, bars),
  whitebelt_rail: ({ mesh }) => barOn(mesh, box.w, box.glass_s + 0.08, room.belt_z[1], 0.15, 2.4, 0.035, dark),
  main2_mid_rail: ({ mesh }) => midRail(mesh),
  main2_number: ({ mesh }) => numbers(mesh),
  main2_aisle_rail: ({ mesh }) => aisleHoops(mesh),
  main2_vom_rail: ({ mesh, bars }) => mouthRails(mesh, bars),
  vcolumn: ({ mesh }) => braces(mesh),
  main_wood_deck_rail: ({ mesh, glass }) => deckFence(mesh, glass)
}

const f = x => x.toFixed(3)
const WARM = '(uFlood > .5 ? vec3(1.24, 1., 1.08) : vec3(1.))'
export const kinds = `if (kind == 70) { c *= ${WARM} * (uFlood > .5 ? vP.z > 4. ? 1.08 : 1.35 : 1.) * (.9 + .2 * fbm(vec2(u.x * .5, vP.z * 1.1))) * (1. - .35 * band(fract(u.x / ${f(wall.joint_every_w)}) - .5, .006)) * (1. - .18 * band(u.y - .25, .02)); }
else if (kind == 71) { float dot2 = band(fract(u.x) - .5, .03) * band(u.y - .86, .035); c *= ${WARM} * (uFlood > .5 ? .88 : 1.) * (.9 + .2 * fbm(vec2(u.x * .35, vP.z * 1.2))) * (1. - .4 * band(fract(u.x / ${f(front2.joint_every_w)}) - .5, .002)) * (1. - .5 * dot2) * (1. + .16 * step(.95, u.y)); }
else if (kind == 72) { c *= mix(1., .72 + .4 * step(.35, fract(u.x / .1)), smoothstep(45., 15., far)) * (.94 + .1 * noise(vec2(u.x * 3., vP.z))); }
else if (kind == 73) { float close = smoothstep(90., 25., far); c *= ${WARM} * (uFlood > .5 ? 1.7 : 1.) * (.86 + .28 * fbm(vec2(u.x * .6, vP.z * .9))) * (1. - close * .22 * max(band(fract(u.x / .9) - .5, .012), band(fract(vP.z / .6) - .5, .016))); if (uFlood > .5 && vP.z < 1.72) add = porchGlow(mainS(vP.xy), u.y); }
else if (kind == 74) { if (uFlood > .5) add = vec3(.0065, .006, .0015); if (abs(n.z) > .5) c *= (.85 + .3 * fbm(vP.xy * .3)) * (1. - .3 * band(fract(u.x / 3.) - .5, .01)); else c *= (.8 + .4 * noise(vec2(floor(u.x / 2.6), 5.))) * (1. - .35 * band(fract(u.x / 2.6) - .5, .02)); }
else if (kind == 75) { float bar = band(fract(u.x / 1.9) - .5, .014), room = hash(vec2(floor(u.x / 3.8), 3.)); c *= .75 + .5 * noise(vec2(u.x * .8, u.y * 2.)); add = (uFlood > .5 ? vP.z > 4.5 && vP.z < 7.3 ? booth(vP.x) * (.7 + .5 * noise(vec2(u.x * 1.3, u.y * 2.))) * smoothstep(1., .8, u.y) : (vP.z < 4. ? vec3(.5, .47, .32) * office(vP.x) : vec3(.022, .02, .015) * (.1 + .9 * room * room)) * (.4 + .6 * u.y) : uLow * .005 * smoothstep(.1, .9, u.y)) * (1. - bar); c = mix(c, vec3(.16), bar * .7); }
else if (kind == 76) { c *= mix(.62, .3 + .9 * step(.45, fract(u.x / .16)), smoothstep(60., 20., far)); }
else if (kind == 77) { if (n.z > .5) c *= mix(.86, (.92 + .1 * noise(vP.xy * 9.)) * (1. - .75 * step(.9, u.y)), smoothstep(80., 25., far)); else c *= .3; }
else if (kind == 78) { c *= .86 + .2 * noise(vec2(u.x * 5., 2.)) - .12 * band(fract(u.x / 1.2) - .5, .02); if (uFlood > .5 && (vP.z > 4. || abs(vP.x - 31.7) < 1.)) add = vec3(.42, .39, .25) * (.8 + .2 * noise(vec2(u.x * 5., 2.))); }
else if (kind == 79) { c *= (.86 + .24 * fbm(vec2(u.x * .8, vP.z * 14.))) * (1. - .3 * smoothstep(70., 20., far) * band(fract(vP.z / .14) - .5, .06)); }`
export const head = `
float office(float x) { return x > 24. && x < 33. ? .9 : x > 18.9 && x < 21.4 ? .7 : x > -23.3 && x < -21.3 ? .3 : x > -28.7 && x < -26.6 ? .8 : x > -32.9 && x < -30.9 ? .4 : .05; }
vec3 porchGlow(float s, float y) { return s < 2.6 ? vec3(0.) : s < 5. ? vec3(.12, .11, .085) * (1. - .75 * y) : vec3(.1, .11, .055) * (1. - .5 * y); }
vec3 booth(float w) { float x = abs(w + .2); return x > 8.2 ? vec3(.01, .062, .078) : x > 5.6 ? vec3(.6, .58, .4) : x > 2.2 ? vec3(.022, .025, .02) : vec3(.52, .5, .35); }
`
