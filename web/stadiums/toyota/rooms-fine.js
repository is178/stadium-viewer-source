import { stadium } from './geometry.js'
import { deckOf, mix, pairs, point } from './pen.js'
import { corners, hood, paneLine, paneTop, rooms, sideU, terrace, wings } from './rooms.js'
import { EXTRA, letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { along } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const S = stadium.shell.rooms, { concourse: C, corner: K, main: M, super: B, bench: W, ground: T, carts: J, far: F } = S, { lawn: [lawnX, lawnY], corner, band, stripe, streaks, cross } = stadium.shell.turf
const hex = v => parseInt(v.slice(1), 16), f = v => v.toFixed(3), vec3 = (colour, light) => `vec3(${[16, 8, 0].map(k => f(((albedo(colour, light) >> k & 255) / 255) ** 2.2))})`, spread = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n))
const GLASS = 70, WINDOW = 71, HALL = 72, DAY = 73, HILL = 74, FIELD = 75, LEAF = 76, TOWN = 77, DEEP = 78, FLOOR = 79, HOUSE = 80, OPEN = 81, SLAT = 82, MOUTH = 83, LEDGE = 84, DESK = 85
const wall = colour => [albedo(colour), KIND.concrete], deep = colour => [albedo(colour), DEEP], plain = colour => [albedo(colour), KIND.plain]

export const looks = {
  room_concourse: deep(0x4a4744), room_concourse_wall: [albedo(0x5b554f), HALL], room_concourse_recess: deep(0x3f3d3b), room_concourse_columns: deep(0x6a655f), room_concourse_glass: [0xffffff, DAY], room_concourse_frame: deep(0x1d1e20), room_concourse_panel: deep(0x8a7040), room_concourse_gap: [0xf4f6f4, OPEN], room_concourse_stair: deep(0x1d1c1b), room_concourse_brace: deep(0x3f4042), room_concourse_mouth: [0xdfe6e4, OPEN],
  room_corner_pane: [0xa9bcc0, EXTRA.pane], room_corner_hut: wall(0x5d6063), room_corner_column: wall(0x9b9a97),
  gate_corner_floor: [albedo(hex(T.green), 1.5), FLOOR], gate_corner_tunnels: deep(0x23211f), gate_corner_back: [albedo(0x858785), MOUTH], gate_corner_recess: wall(0x8f938f), gate_corner_wall: wall(0xd0d2cc), gate_corner_beam: wall(0xb4b7b3), gate_corner_piers: wall(0xc3c5bf), gate_corner_signs: plain(hex(K.red)), gate_corner_signs_white: plain(hex(K.white)), gate_corner_door: plain(0x25282a),
  gate_players: [albedo(hex(T.band), 1.5), FLOOR], gate_players_door: [albedo(0x2f3133), SLAT], gate_players_fascia: plain(0xc2cbd0), gate_players_fascia_low: plain(0xb0bdc9), gate_players_walls: wall(0xd0d4d2),
  room_white_box: wall(0xccd1d0), room_lounge_wall: wall(0xc6cccb), room_lounge_floor: wall(0x8b8f8f), room_lounge_glass: [albedo(0x9fb3a2), GLASS], room_lounge_dark: [albedo(0x37312f), WINDOW], room_lounge_grey: [albedo(0x7f8b8c), GLASS], room_lounge_pale: [albedo(0xb5c4c8), GLASS], room_lounge_shade: deep(0x353535), room_lounge: wall(0x55534f),
  room_balcony: wall(0xbabdbf), room_balcony_lip: wall(0xc9cfd2), room_balcony_floor: [albedo(0x9da2a4), LEDGE], room_balcony_under: deep(0x5b5b5a), room_balcony_stair: wall(0x9aa1a4), room_balcony_back: deep(0xb0aca8), room_white_wall: [albedo(0xafb3b5, 1.5), KIND.concrete], room_white_plate: plain(0x5b4d4b),
  room_glass_strip: [albedo(0x0a0c10), WINDOW], room_glass_pale: [albedo(0x9ab4b5), GLASS], room_glass_post: plain(0xb9c0c4), room_glass_eave: [albedo(0x9a9f9f), LEDGE], room_glass_under: wall(0x55595b), room_glass_blank: wall(0x9ba4a9),
  room_top_box: wall(0x9aa0a0), room_top_box_window: [albedo(0x111419), WINDOW], room_top_box_roof: wall(0xa9b1b4),
  room_super: [albedo(0x9fb0a6), GLASS], room_super_door: plain(0xb9beb9), room_super_frame: plain(0x8f9695), room_super_terrace: wall(0x8a8387), room_super_side: wall(0x7c8385),
  seat_p1_p4_table: [albedo(0xa8a3a1), DESK], seat_p1_p4_front: plain(0xa8a1a3), seat_p5_p8_table: [albedo(0xb9b6b4), DESK], seat_p5_p8_front: plain(0xb9b6b9), seat_desk_shade: plain(0x4c4644),
  room_bench_roof: [0xcfe0e4, EXTRA.pane], room_bench_seat: plain(0xb3202c),
  far_deck: [albedo(0xcac6bb, 1), OPEN], far_fields: [0xffffff, FIELD], far_hills_se: [albedo(0x9fbfc3, 1), HILL], far_hills_n: [albedo(0xb2d6ed, 1), HILL], far_town: [albedo(0xcdd8e0, 1), TOWN], far_white_building_ne: [albedo(0xe4e8ea, 1), HOUSE], far_white_building_nw: [albedo(0xc9d2da, 1), HOUSE], far_bridge: [albedo(0xeef2f4, 1), OPEN], far_trees: [0xffffff, LEAF]
}

const night = 'uFlood > .5', [H, R] = T.round
const bands = (at, slow, wide, list, seed) => list.map(([wave, strong], i) => `(noise(vec2(${at} * ${f(1 / wave)}, ${slow} + ${f(i * 9 + seed)})) - .5) * ${f(strong)} * smoothstep(${f(wave * 0.6)}, ${f(wave * 0.2)}, ${wide})`).join(' + ')
const mow = `
float mowing(vec2 p, float to) {
  float side = to; if (uSunCol.r > 0.) { side = mix(mix(-1.1, .65, smoothstep(-.4, .9, to)), mix(-.28, 1., smoothstep(-.9, .9, to)), smoothstep(-3., 3., past(vec3(p, 0.)))); }
  return (smoothstep(-.12, .12, sin(p.x * ${f(Math.PI / stripe)})) * 2. - 1.) * side;
}
float streaks(vec2 p, float to) {
  vec2 w = fwidth(p), slow = p * .012; return ${bands('p.x', 'slow.y', 'w.x', streaks, 3)} + mix(.42, 1., abs(to)) * (${bands('p.y', 'slow.x', 'w.y', cross, 60)});
}`
export const head = `${mow}
vec3 roomsOut() { return (uSunCol * .67 + uSky) * .526; }
float roomsRing(vec2 q, vec2 h, float r) { vec2 k = q - h + r; return min(k.x, k.y) > 0. ? length(k) - r : max(q.x - h.x, q.y - h.y); }
vec3 roomsTurf(vec2 p, float lawn, float blue, float mottle, float grain) {
  vec3 teal = mix(${vec3(hex(T.pale), 1.9)}, ${vec3(hex(T.band), 1.5)}, smoothstep(0., ${f(T.edge * 1.7)}, lawn)) * (.8 + .1 * noise(p * vec2(.35, 2.2)));
  float dirt = smoothstep(.52, .8, fbm(p * vec2(.3, .8) + 7.)), e = max(length(vec2(dFdx(p.y), dFdy(p.y))), 1e-4), y = abs(fract(p.y / ${f(T.seam)}) - .5) * ${f(T.seam)}, joint = clamp((.025 + e * .5 - y) / e, 0., 1.) * min(1., .05 / e);
  vec3 green = mix(${vec3(hex(T.green), 1.5)} * (.88 + .24 * fbm(p * .09 + 3.)), vec3(.30, .28, .22), dirt * .02) * (1. - .16 * joint);
  return mix(green, teal, blue) * (.93 + .14 * mottle) * mix(1., grain, .5) * (uFlood > .5 ? vec3(1.15, .85, .95) : vec3(1.));
}`
export const cut = `(1. + uStripe * 1.1 * mowing(p, normalize(p - uEye.xy).y) * vec3(1.3, 1., 2.1)) / (1. + uStripe * 1.1 * way.y * vec3(1.3, 1., 2.1)) * (1. + streaks(p, normalize(p - uEye.xy).x))`
const { x: [b0, b1], y: [front, rear], dash: [mark, gap], wide } = T.box, middle = (b0 + b1) / 2, half = (b1 - b0) / 2
export const floor = {
  size: [150, 100], edge: 0.6, stripe: 1e6,
  paint: `
float edge = roomsRing(q, vec2(${f(lawnX)}, ${f(lawnY)}), ${f(corner)}); lawn = inside(edge);
c = roomsTurf(p, edge, inside(roomsRing(q, vec2(${f(band)}, ${f(H)}), ${f(R)})), mottle, grain);
if (uSunCol.r > 0. && max(abs(p.x) - 66., abs(p.y) - 40.) > 0.) { float wide = 2.1 * dot(uSun.xy, abs(p.x) * .63 > abs(p.y) ? vec2(sign(p.x), 0.) : vec2(0., sign(p.y))) / max(uSun.z, .1); if (wide > 0. && wide < 3.) c *= mix(.42, 1., smoothstep(-.08, .08, -bowl(p.xy) - wide)); }`,
  marks: `float along = abs(q.x - ${f(middle)}), back = ${f(front)} - p.y; if (p.y < -30.) {
float across = step(abs(fract((q.x - ${f(middle)}) / ${f(gap)}) - .5), ${f(mark / gap / 2)}), down = step(back, ${f(front - rear)}) * step(0., back) * step(fract(back / ${f(gap)}), ${f(mark / gap)});
line = max(line, .8 * max(band(back, ${f(wide)}) * step(along, ${f(half)}) * max(across, step(${f(half - 0.55)}, along)), band(along - ${f(half)}, ${f(wide)}) * down)); }`
}

export const kinds = `if (kind == ${GLASS}) {
  float room = hash(vec2(floor(u.x / 3.2), 5.)), fold = noise(vec2(u.x * 3.1, 2.)); c *= mix(1., .5, smoothstep(.55, 1., u.y)) * (.9 + .16 * fold); vec3 v = normalize(uEye - vP); float flat2 = pow(1. - abs(dot(n, v)), 3.);
  add = ${night} ? c * vec3(1., .86, .62) * (.12 + .5 * room * room) : c * uSky * .1 + uLow * .05 * flat2; shade = .8; sunny = .3;
}
else if (kind == ${WINDOW}) {
  vec3 v = normalize(uEye - vP); float flat2 = .25 + 1.6 * pow(1. - abs(dot(n, v)), 3.), lamp = smoothstep(.72, .8, u.y) * step(.55, noise(vec2(u.x * 1.3, 4.))) * step(u.y, .93);
  add = (${night} ? vec3(.3, .25, .16) * (.12 + .5 * u.y) * (.5 + .7 * noise(vec2(u.x * .9, 1.))) + vec3(.5, .45, .32) * lamp : mix(vec3(.018, .024, .014), uLow * .035, smoothstep(.2, .9, u.y)) * flat2 + vec3(.02, .017, .01) * lamp); shade = .5; sunny = 0.;
}
else if (kind == ${HALL}) {
  c *= (.88 + .2 * hash(vec2(floor(u.x / .9), 5.))) * (1. - .45 * band(fract(u.x / .9) * .9 - .45, .025)); shade = mix(.24, .1, u.y); sunny = 0.;
  float pool = exp(-9. * pow(fract(u.x / 9.) - .5, 2.) * 9.) * smoothstep(.1, 1., u.y); add = c * vec3(1., .78, .45) * (${night} ? .16 + .5 * pool : .03 * pool);
}
else if (kind == ${DEEP}) { c *= (.86 + .28 * fbm(vP.xy * .8 + vP.z)) * (n.z > .5 ? 1.7 : 1.); shade = n.z > .5 ? .8 : .2; sunny = 0.; if (${night}) add = c * vec3(1., .85, .6) * .1; }
else if (kind == ${MOUTH}) { c *= .84 + .34 * fbm(vec2(u.x * .7, vP.z * 1.3 + u.x * .1)); if (uSunCol.r > 0.) shade = sunny = .28; }
else if (kind == ${LEDGE} || kind == ${DESK}) { if (kind == ${LEDGE}) c *= .84 + .34 * fbm(vec2(u.x * .7, vP.z * 1.3 + u.x * .1)); if (n.z > .3) beneath(vP, 1., 4.5, shade, sunny); }
else if (kind == ${DAY}) {
  float roof = .5 + .16 * (hash(vec2(floor(u.x / 6.3), 2.)) - .5) + .08 * abs(fract(u.x / 6.3) - .5); vec3 low = mix(vec3(.12, .17, .05), vec3(.42, .40, .14), fbm(vec2(u.x * 1.2, u.y * 5.))), town = mix(vec3(.24, .28, .33), vec3(.5, .5, .48), hash(vec2(floor(u.x / 6.3), 7.))), sky = vec3(.78, .86, .9);
  vec3 view = mix(mix(low, town, smoothstep(.26, .32, u.y)), sky, smoothstep(roof - .01, roof + .01, u.y)); view = mix(view, low * .7, smoothstep(.55, .62, noise(vec2(u.x * .55, 9.))) * step(u.y, .8)); c = vec3(0.); add = view * roomsOut() * .9 + (${night} ? vec3(.03, .027, .02) : vec3(0.));
}
else if (kind == ${HILL}) { c *= .93 + .14 * fbm(vec2(u.x * 1.7, u.y * 3.)); c = mix(c, vec3(dot(c, vec3(.33))) * vec3(.85, 1., .8), .25 * (1. - u.y)); add = c * roomsOut() + (${night} ? c * .01 : vec3(0.)); c = vec3(0.); }
else if (kind == ${FIELD}) {
  vec2 g = mat2(.94, .34, -.34, .94) * vP.xy, size2 = vec2(74., 46.), cell = floor(g / size2), e = (fract(g / size2) - .5) * size2; float pick = hash(cell), ripple = .92 + .16 * noise(g * vec2(.05, .6)), wide2 = max(fwidth(g.x), fwidth(g.y));
  c = pick < .3 ? vec3(.36, .45, .16) : pick < .5 ? vec3(.17, .30, .08) : pick < .7 ? vec3(.62, .57, .33) : pick < .84 ? vec3(.44, .5, .27) : vec3(.55, .53, .47); c *= ripple * .84;
  float road = max(band(abs(e.x) - size2.x * .5 + 1.6, 3.2), band(abs(e.y) - size2.y * .5 + 1., 2.)), tuft = smoothstep(.62, .7, noise(g * .11 + 4.)) * step(.45, hash(cell + 9.)); c = mix(c, vec3(.62, .60, .55), road * .8); c = mix(c, vec3(.10, .17, .05), tuft * .8); c = mix(c, vec3(.36, .42, .24), smoothstep(300., 2200., far) * .6);
  add = c * roomsOut() + (${night} ? c * .012 : vec3(0.)); c = vec3(0.);
}
else if (kind == ${LEAF}) {
  float id = floor(u.x / 10.), pick = hash(vec2(id, 2.)), clump = fbm(vP.xy * .8 + vP.z * .9 + id), fine2 = noise(vP.xy * 3.3 + vP.z * 2.7 + id); vec3 leaf = mix(vec3(.10, .17, .04), vec3(.24, .31, .07), pick);
  add = leaf * (.4 + 1.1 * clump) * (.65 + .7 * fine2) * (.5 + .7 * u.y) * (.7 + .45 * n.z) * roomsOut() * 1.4 + (${night} ? leaf * .05 : vec3(0.)); c = vec3(0.);
}
else if (kind == ${TOWN}) {
  float id = floor(u.x / 100.), x = u.x - id * 100., pick = hash(vec2(id, 3.)); vec3 one = c * (pick < .4 ? vec3(1.) : pick < .65 ? vec3(.72, .74, .76) : pick < .85 ? vec3(.95, .88, .8) : vec3(.6, .72, .5)); vec2 w = vec2(fract(x / 3.4), fract(u.y / 3.2)); float hole = pick < .85 ? step(.25, w.x) * step(w.x, .75) * step(.3, w.y) * step(w.y, .8) : 0.;
  add = one * (1. - .35 * hole) * roomsOut() + (${night} ? one * .01 + vec3(.5, .4, .24) * hole * step(.7, hash(vec2(floor(x / 3.4) + id * 7., floor(u.y / 3.2)))) * .3 : vec3(0.)); c = vec3(0.);
}
else if (kind == ${HOUSE}) { float line2 = n.z > .5 ? 0. : step(.45, fract((vP.z - .6) / 4.2)) * step(fract((vP.z - .6) / 4.2), .72); add = c * (abs(n.x) > .7 ? .85 : 1.) * (1. - .22 * line2) * roomsOut() + (${night} ? c * .012 + vec3(.4, .36, .26) * line2 * .12 : vec3(0.)); c = vec3(0.); }
else if (kind == ${OPEN}) { add = c * (.92 + .12 * noise(vP.xy * .4)) * roomsOut() + (${night} ? c * vec3(.05, .046, .038) : vec3(0.)); c = vec3(0.); }
else if (kind == ${SLAT}) { float slat = band(fract(u.x / .16) * .16 - .08, .04), post = band(fract(u.x / 1.17) * 1.17 - .02, .09); c = mix(c * (1. - .55 * slat), c * 1.9, post); shade = .7; sunny = .3; }
else if (kind == ${FLOOR}) {
  float fine2 = 1. / (1. + far * .03), mottle = fbm(vP.xy * .16), grain = 1. + ((noise(vP.xy * 7.) - .5) * .3) * min(1., fine2 * 1.8) + (noise(vP.xy * 29.) - .5) * .4 * fine2 * fine2; vec2 q = abs(vP.xy);
  c = roomsTurf(vP.xy, roomsRing(q, vec2(${f(lawnX)}, ${f(lawnY)}), ${f(corner)}), q.x < 10. ? 1. : inside(roomsRing(q, vec2(${f(band)}, ${f(H)}), ${f(R)})), mottle, grain); float into = dot(q - vec2(${f(K.p[0])}, ${f(K.p[1])}), vec2(.661, .75)), inner = q.x < 10. ? smoothstep(45.5, 50.5, q.y) : smoothstep(-.5, 4., into); shade = mix(1., .3, inner); sunny = 1. - inner;
  if (q.x > 10. && uSunCol.r > 0.) { inner = smoothstep(vP.x < 0. && vP.y > 0. ? -1.5 : -6., 1., into); float lip2 = vP.x > 0. ? mix(1., .42, smoothstep(0., 1.2, dot(q - vec2(${f(K.f[0])}, ${f(K.f[1])}), vec2(-.184, .983)))) : 1.; shade = mix(lip2, .12, inner); sunny = (1. - inner) * lip2; }
}`

const black = albedo(0x17181a), dark = albedo(0x2a2c2e), steel = albedo(0xb9bfc2), white = albedo(0xeceeee), lampWhite = 0xfff4e0
const lit = (mesh, [a, b, c, e], power) => mesh.quad(a, b, c, e, lampWhite, EXTRA.lit, [power, 0, power, 0, power, 1, power, 1])
const onWall = (mesh, deck, u, s, z, [wide, thick, tall], colour, kind = KIND.plain) => { const p = point(deck, u, s, z), q = point(deck, u, s + 1, z), v = [q[0] - p[0], q[1] - p[1]]; mesh.box([p[0] + v[0] * thick / 2, p[1] + v[1] * thick / 2, z], [-v[1] * wide / 2, v[0] * wide / 2, 0], [v[0] * thick / 2, v[1] * thick / 2, 0], [0, 0, tall / 2], colour, kind); return { p, v } }
const long = { main: deckOf('main', '1F後'), back: deckOf('back', '1F後') }, { long: { wall: hall, deep: niche }, floor: low, top } = C, tall = 2.1
const lampOn = (mesh, deck, u, s, z, [wide, high], power) => { const at = (a, h) => point(deck, u + a * wide / 2, s, z + h * high / 2); lit(mesh, [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], power) }
const lampUnder = (mesh, deck, u, s, z, size, power) => { const at = (a, b) => point(deck, u + a * size / 2, s + b * size / 2, z); lit(mesh, [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], power) }
const doorAt = (mesh, deck, u, s) => { onWall(mesh, deck, u, s - 0.05, low + tall / 2, [0.96, 0.06, tall], albedo(0x77726c)); onWall(mesh, deck, u, s - 0.09, low + tall / 2 - 0.03, [0.82, 0.05, tall - 0.12], albedo(0x8d8a86)); onWall(mesh, deck, u + 0.32, s - 0.14, low + 1, [0.05, 0.06, 0.16], steel); lampOn(mesh, deck, u, s - 0.02, low + tall + 0.12, [0.7, 0.1], 1.4) }
const sideDoors = [25, 41.4, 53.6].map((x, i) => x - [2.2, 2.4, 2.6][i])

const x = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)]
export const pieces = {
  room_concourse_doors({ mesh }) { for (const x of C.doors) doorAt(mesh, long.back, -x, hall); for (const u of sideDoors) for (const s of sideU) doorAt(mesh, long.main, s * u, hall) },
  room_concourse_lights({ mesh }) {
    for (const [stand, list] of Object.entries(C.lamps)) for (const x of list) { const deck = long[stand], u = stand === 'back' ? -x : x; onWall(mesh, deck, u, 68.9, top - 0.05, [0.5, 0.5, 0.1], white); lampUnder(mesh, deck, u, 69.15, top - 0.105, 0.42, 2.2) }
    for (const deck of Object.values(long)) for (const u of [-53, 53]) { onWall(mesh, deck, u, 69.5, top - 0.42, [1, 0.12, 0.34], dark); const at = (a, h) => point(deck, u + a * 0.47, 69.49, top - 0.42 + h * 0.14); letters(mesh, '><', [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], 0x0f7a45, { glow: true }); for (const a of [-0.35, 0.35]) onWall(mesh, deck, u + a, 69.54, top - 0.12, [0.03, 0.03, 0.25], dark) }
  },
  room_concourse_speakers({ mesh }) { for (const x of C.boxes) { onWall(mesh, long.back, -x, 66.65, 13.12, [0.72, 0.6, 0.86], black); onWall(mesh, long.back, -x, 66.62, 13.12, [0.6, 0.04, 0.74], dark); for (const a of [-0.25, 0.25]) onWall(mesh, long.back, -x + a, 66.95, 13.7, [0.04, 0.04, 0.32], dark) } },
  room_corner_glass({ mesh }) {
    const { z: [z0], gap } = K.glass
    for (const { put, key } of corners) {
      const z1 = paneTop(key), line = paneLine(key).map(p => [...put(p), 0]), up = (p, z) => [p[0], p[1], z]
      for (const [p, q] of pairs(line)) { mesh.beam(up(p, z1), up(q, z1), 0.08, black, 0, 0.12); mesh.beam(up(p, z0 + 0.06), up(q, z0 + 0.06), 0.08, black, 0, 0.12); if (z1 > z0 + 2.3) mesh.beam(up(p, z0 + 2.15), up(q, z0 + 2.15), 0.05, black) }
      for (const p of along(line, gap)) mesh.beam(up(p, z0), up(p, z1), 0.08, black)
    }
  },
  gate_corner_lamp({ mesh }) {
    const { line } = corners.find(c => c.key === K.lamp_at), [t, z] = K.lamp, at = (a, o, h) => [...line.at(t + a, o), z + h], [m, e, g] = [at(0, K.back - 0.16, 0), at(0.2, K.back - 0.16, 0), at(0, K.back, 0)]
    mesh.box(m, [e[0] - m[0], e[1] - m[1], 0], [g[0] - m[0], g[1] - m[1], 0], [0, 0, 0.13], dark); lit(mesh, [at(-0.16, K.back - 0.34, -0.1), at(0.16, K.back - 0.34, -0.1), at(0.16, K.back - 0.34, 0.1), at(-0.16, K.back - 0.34, 0.1)], 1.2)
  },
  side_corner_carts({ mesh }) {
    const [wide, deep, tall] = J.size
    for (const { key, type, line } of corners) for (let i = 0; i < (K.carts[key] ?? 0); i++) {
      const t = (type === 'tunnel' ? 4.1 : 1.1) + i * J.gap, o = type === 'wall' ? -0.9 : 1.5, at = (a, b, z) => [...line.at(t + a * wide, o + b * deep), z], beam = (p, q, w, c = black) => mesh.beam(at(...p), at(...q), w, c)
      const [e, g, m] = [at(0.5, 0, 0), at(0, 0.5, 0), at(0, 0, 0)], ax = [e[0] - m[0], e[1] - m[1], 0], ay = [g[0] - m[0], g[1] - m[1], 0]
      mesh.box(at(0, 0, 0.36), ax, ay, [0, 0, 0.05], black); mesh.box(at(-0.05, 0.1, 0.62), ax.map(v => v * 0.75), ay.map(v => v * 0.62), [0, 0, 0.2], dark)
      for (const a of [-0.48, 0.48]) for (const b of [-0.45, 0.45]) beam([a, b, 0.36], [a, b, a < 0 ? tall : 0.8], 0.045); beam([-0.48, -0.45, tall], [-0.48, 0.45, tall], 0.05); beam([0.48, -0.45, 0.8], [0.48, 0.45, 0.8], 0.045); for (const b of [-0.45, 0.45]) beam([-0.48, b, tall - 0.2], [0.48, b, 0.8], 0.04)
      for (const a of [-0.38, 0.38]) for (const b of [-0.46, 0.46]) mesh.tube(at(a, b - 0.05, 0.17), at(a, b + 0.05, 0.17), 0.17, black, 0, 10)
    }
  },
  gate_players_rail({ mesh }) { const { x: [x0, x1], fascia: [, z], door } = S.gate, y = door + 0.3; for (const h of [0.55, 1.05]) mesh.beam([x0 - 0.4, y, z + h], [x1 + 0.4, y, z + h], 0.045, steel, KIND.steel); for (const p of spread(x0 - 0.4, x1 + 0.4, 5)) mesh.beam([p, y, z], [p, y, z + 1.05], 0.04, steel, KIND.steel) },
  room_lounge_pole({ mesh }) { for (const p of M.lounge.pole) mesh.tube([p, M.lounge_wall.front + 0.35, 10.9], [p, M.lounge_wall.front + 0.35, 13.95], 0.13, albedo(0xd6dada), 0, 12) },
  room_balcony_letters({ mesh }) {
    const { text, x: [x0, x1], z: [z0, z1] } = M.letters, y = M.balcony.front, step = (x1 - x0) / text.length
    for (const [i, glyph] of [...text].entries()) if (glyph !== ' ') strokes(glyph).forEach(points => { for (const [[a, b], [c, e]] of pairs(points)) { const at = ([p, q], d) => [x0 + (i + 0.12 + p * 0.76) * step, y + d, z0 + q * (z1 - z0)]; mesh.beam(at([a, b], 0.05), at([c, e], 0.05), 0.1, albedo(0x3a3d40), 0, 0.13) } })
  },
  room_balcony_lamps({ mesh }) { for (const p of M.balcony.lamps) { mesh.box([p, M.balcony.front - 0.18, 14], [0.2, 0, 0], [0, 0.14, 0], [0, 0, 0.07], white); lit(mesh, [[p - 0.15, M.balcony.front - 0.28, 13.925], [p + 0.15, M.balcony.front - 0.28, 13.925], [p + 0.15, M.balcony.front - 0.08, 13.925], [p - 0.15, M.balcony.front - 0.08, 13.925]], 1.2) } },
  room_balcony_rail({ mesh }) {
    const [[a, za], [c, zc]] = M.stair.slope, y = M.white_wall.y + 1.09; mesh.beam([a, y, za + 1.12], [c, y, zc + 1.12], 0.05, steel, KIND.steel); for (const k of spread(0, 1, 4)) { const p = mix(a, c, k), z = mix(za, zc, k) + 0.92; mesh.beam([p, y, z], [p, y, z + 0.2], 0.035, steel, KIND.steel) }
    const [x0, x1] = M.balcony.x, front = M.balcony.front - 0.13, z = M.balcony.z[1]; mesh.beam([x0 + 0.1, front, z + 0.16], [x1 - 0.1, front, z + 0.16], 0.045, steel, KIND.steel); for (const p of spread(x0 + 0.1, x1 - 0.1, 18)) mesh.beam([p, front, z], [p, front, z + 0.16], 0.03, steel, KIND.steel)
    const [[r0, r1], , [zr]] = M.stair.roof, lip = M.balcony.front - 0.45; for (const h of [0.35, 0.7, 1.05]) mesh.beam([r0, lip, M.stair.floor + h], [r1 + 0.6, lip, M.stair.floor + h], 0.04, steel, KIND.steel); for (const p of [r0 + 0.12, r1 - 0.12]) mesh.beam([p, lip, M.stair.floor], [p, lip, zr], 0.12, albedo(0x8b9194))
  },
  room_super_side_rail({ mesh }) { const deck = deckOf('main', '2F後'), [, z0, z1] = B.fin; for (const [a, b] of wings) { const e = a > 0 ? a : b, u = e - Math.sign(e) * 0.09, at = (k, h) => point(deck, u, mix(B.front - 0.35, B.glass - 0.4, k), mix(z0, z1, k) + h), ends = [0.02, 0.98]; for (const h of [0.35, 0.65, 0.95]) mesh.beam(at(ends[0], h), at(ends[1], h), h > 0.9 ? 0.05 : 0.03, steel, KIND.steel); for (const k of spread(...ends, 4)) mesh.beam(at(k, -0.02), at(k, 0.95), 0.04, steel, KIND.steel) } },
  room_bench({ mesh }) {
    for (const [x0, x1] of W.x) {
      for (const x of spread(x0, x1, W.ribs - 1)) { for (const [[a, za], [b, zb]] of pairs(hood)) mesh.beam([x, W.back + a, za], [x, W.back + b, zb], 0.055, white); mesh.beam([x, W.back, 0.05], [x, W.back + W.deep * 0.8, 0.05], 0.06, white); mesh.beam([x, W.back, 0], [x, W.back, 0.14], 0.07, white) }
      for (const i of [0, 1, 3, hood.length - 1]) { const [a, z] = hood[i]; mesh.beam([x0, W.back + a, z], [x1, W.back + a, z], 0.045, white) }
      const pitch = (x1 - x0 - 0.3) / W.seats
      for (let i = 0; i < W.seats; i++) { const x = x0 + 0.15 + (i + 0.5) * pitch; mesh.box([x, W.back + 0.45, 0.45], [pitch * 0.42, 0, 0], [0, 0.22, 0], [0, 0, 0.035], albedo(0xc4232f)); mesh.box([x, W.back + 0.2, 0.7], [pitch * 0.42, 0, 0], [0, 0.03, 0], [0, 0, 0.23], albedo(0xc4232f)); mesh.beam([x, W.back + 0.45, 0], [x, W.back + 0.45, 0.4], 0.05, dark) }
    }
  },
  far_bridge_hangers({ mesh }) { const { arches, z: [z0, z1], deck, hangers } = F.bridge; for (const [p, q] of arches) for (const k of spread(0.08, 0.92, hangers)) { const at = x(p, q, k), foot = x(p, q, mix(0.5, k, 0.8)); mesh.beam([...foot, deck], [...at, z0 + (z1 - z0) * (1 - (2 * k - 1) ** 2) - 2], 0.35, albedo(0xdfe6ea, 1), OPEN) } }
}

const turn = (cx, cy, rx, ry, from, to) => spread(from, to, 8).map(a => [cx + rx * Math.cos(a * Math.PI / 180), cy + ry * Math.sin(a * Math.PI / 180)])
const strokes = glyph => ({
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]], O: [[...turn(0.5, 0.5, 0.5, 0.5, 0, 180), ...turn(0.5, 0.5, 0.5, 0.5, 180, 360).slice(1)]], Y: [[[0, 1], [0.5, 0.48], [1, 1]], [[0.5, 0.48], [0.5, 0]]], A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.34], [0.8, 0.34]]],
  S: [[[0.95, 0.82], [0.75, 0.98], [0.3, 0.98], [0.06, 0.8], [0.12, 0.6], [0.85, 0.42], [0.95, 0.2], [0.72, 0.02], [0.25, 0.02], [0.04, 0.18]]], D: [[[0, 0], [0, 1], [0.5, 1], [0.86, 0.82], [0.98, 0.5], [0.86, 0.18], [0.5, 0], [0, 0]]], I: [[[0.5, 0], [0.5, 1]]], U: [[[0.04, 1], [0.04, 0.3], [0.25, 0.03], [0.75, 0.03], [0.96, 0.3], [0.96, 1]]], M: [[[0, 0], [0, 1], [0.5, 0.3], [1, 1], [1, 0]]]
})[glyph]
