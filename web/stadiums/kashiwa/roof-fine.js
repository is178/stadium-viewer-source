import { KIND } from '../../src/detail/mesh.js'
import { along, grille, net, posts, rail } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'
import { decks } from './geometry.js'
import { mix, pairs, tread } from './pen.js'
import { BIG, BOARD_STEP, deckAt, deckTop, facing, frameOut, lampBracket, lamps, light, mastAt, mr as Q, poleRadius, range, roof, sum, visitor as V } from './roof.js'

const { deck: D, ribs: R, front_beam: F, cross: C, rafter: J, rail: E, tripods: T, thin_rods: Z, antenna: A, soffit_lamps: U, soffit_gear: Y, wall: W, masts: M, screen: S, back: K, home: O, vseat: G, corner: N, line_speaker: B } = roof
const X = M.frame
export const KINDS = { deck: 90, bones: 91, pole: 92, lamp: 93, board: 94, dark: 95, under: 96, gable: 97, eave: 98 }

const open = hex => albedo(hex, 1.1), under = hex => albedo(hex, 0.85), shut = hex => albedo(hex, 1.6)
const zinc = open(0xa3a8aa), pale = open(0xd6d7d3), black = open(0x24262a), grey = open(0x74787b), yellow = open(0xe2bd22), beige = open(0xb5a98c), olive = open(0x5a5347), steel = open(0x8d9396), dark = open(0x1a1a1c), scaffold = open(0x35373a), slate = open(0x7f8d99)
const boards = Object.fromEntries(Object.entries(light).filter(([name]) => /^board_|_boards$|^sky_corner_band/.test(name)).map(([name, colour]) => [name, [open(colour), name.startsWith('sky_corner') ? KIND.plain : KINDS.board]]))
export const looks = {
  ...boards, board_back: [open(0xa8acad), KIND.plain], board_edge: [open(0xc9cccd), KIND.plain], corner_band_back: [open(0xb9bcbc), KIND.plain],
  roof_deck: [shut(0x42311f), KINDS.deck], roof_deck_edge: [open(0x383b39), KIND.plain], roof_gable: [open(0xb2b3af), KINDS.gable], roof_ribs: [shut(0x756046), KINDS.under], roof_ribs_web: [shut(0x4a3b2a), KINDS.under], roof_ribs_cap: [open(0xc9c6bf), KIND.plain], roof_front_beam: [under(0x645746), KINDS.eave], roof_cross_beams: [under(0x504335), KINDS.under], roof_rafter: [under(0x4b3e30), KINDS.under],
  roof_rear_support: [open(0xc4c6c4), KINDS.bones], roof_wall_head: [shut(0x5e563f), KINDS.under], roof_penthouse: [open(0xd9dbdb), KIND.plain], roof_penthouse_door: [open(0x2b2e30), KIND.plain],
  mast_poles: [open(0x2e2b2b), KINDS.pole], mast_joints: [open(0x3d3a39), KINDS.pole], mast_bands: [open(0xc96a68), KINDS.pole], mast_bands_rust: [open(0x4c2f28), KINDS.pole], mast_bands_brown: [open(0x7a4638), KINDS.pole], mast_frames: [dark, KINDS.dark], mast_walkways: [open(0x232324), KINDS.dark], mast_lamps: [open(0x938d82), KINDS.lamp], mast_lamps_back: [open(0x3f4142), KINDS.dark],
  screen_band: [open(0x8f1d2c), KIND.plain], screen_case: [open(0xe3e5e6), KIND.plain], screen_side_case: [open(0xe3e5e6), KIND.plain], screen_legs: [steel, KIND.plain]
}

const night = 'uFlood > .5', { rows, columns, box: [lampW, lampH] } = M.lamps, FLAT_ROWS = 2
const mast = name => `vec3(${M.feet[name]}, ${M.low[name] - X.foot})`
const joint = M.joints.map(z => `abs(vP.z - ${z})`).reduce((a, b) => `min(${a}, ${b})`)
const ribGap = R.x.map(x => `abs(vP.x - ${x})`).reduce((a, b) => `min(${a}, ${b})`)
export const kinds = `if (kind == ${KINDS.deck} || kind == ${KINDS.under} || kind == ${KINDS.eave}) {
  bool deck = kind == ${KINDS.deck}, edge = kind == ${KINDS.eave};
  float amber = smoothstep(.18, .5, uFlood) * (1. - smoothstep(.6, .88, uFlood));
  float lip = smoothstep(${C.y}, ${F.y}, vP.y);
  sunny = 0.;
  if (deck) {
    float low = mix(${deckAt(D.y[0]).toFixed(3)}, ${deckAt(D.y[1]).toFixed(3)}, u.y);
    float channel = clamp((vP.z - low) / ${D.deep}, 0., 1.);
    float rib = min(${ribGap} - ${R.flange / 2}, abs(vP.y - ${C.y}) - .1);
    shade = (.59 + .41 * smoothstep(.03, .47, rib)) * (1. - .3 * channel);
    float wear = noise(vP.xy * vec2(1.75, 11.));
    c *= (.78 + .51 * fbm(vP.xy * vec2(2.4, .36))) * (1.29 + .72 * lip);
    c *= 1. + .47 * smoothstep(.76, .89, wear) * (1. - channel);
  } else {
    c *= (.82 + .31 * fbm(vP.xy * vec2(1.1, .6) + vP.z));
    if (edge) c *= 1.38 + 2.1 * max(0., n.y) + .31 * max(-n.z, 0.);
    else c *= mix(.74, 1.14, max(0., -n.z));
  }
  if (uSunCol.r > 0.) c *= vec3(1.11, .99, .72);
  else if (uFlood < .1) c *= vec3(.71, .49, .32);
  add = c * uGlow * amber * (deck ? .94 : edge ? .22 : .88) * (.56 + .62 * lip);
}
else if (kind == ${KINDS.gable}) {
  float seam = 3. * abs(fract((u.x - .91) / 3. + .5) - .5);
  float aa = max(fwidth(u.x), .001), joinery = (1. - smoothstep(.005, .017 + aa * .55, seam)) * min(1., .032 / aa);
  float drip = noise(vP.yz * vec2(6., .83)) * .14 + noise(vP.yz * vec2(38., 1.6)) * .07;
  float fold = 1. - smoothstep(.012, .032 + fwidth(u.y), abs(u.y - .91));
  float cap = smoothstep(.88, .96, u.y);
  if (abs(n.x) > .9) c *= (1.04 + drip) * (1. - .57 * joinery - .28 * fold + .12 * cap);
  float glow = smoothstep(.18, .5, uFlood) * (1. - smoothstep(.6, .88, uFlood));
  add = c * uGlow * vec3(1.62, 1.28, 1.14) * glow * max(dot(n, uSun), 0.);
}
else if (kind == ${KINDS.bones}) { c *= .86 + .28 * fbm(vP.xy * vec2(1.1, .6) + vP.z); }
else if (kind == ${KINDS.pole}) {
  vec3 pole = vP.y > 0. ? (vP.x > 0. ? ${mast('back_away')} : ${mast('back_home')}) : (vP.x > 0. ? ${mast('main_away')} : ${mast('main_home')});
  vec2 p = vP.xy - pole.xy;
  if (abs(n.z) < .5) n = normalize(vec3(normalize(p), ${M.radius[1]}));
  float collar = ${joint}, rise = pole.z - vP.z;
  float seam = 1. - smoothstep(.048, .075 + fwidth(vP.z), collar);
  vec2 grain = vec2(u.x * 72., vP.z * .19);
  c *= (.87 + .22 * noise(grain) + .04 * noise(grain * 3.)) * (1. - .26 * seam);
  shade = .52 + .44 * smoothstep(-.22, 1.7, rise);
  if (uSunCol.r > 0.) {
    vec2 face = normalize(-pole.xy), q = p + uSun.xy * rise / max(.04, uSun.z);
    float depth = dot(q, face), side = abs(dot(q, vec2(face.y, -face.x)));
    float rack = max(side - ${X.wide / 2}, max(depth - ${frameOut(0)}, ${X.back} - depth));
    sunny = rise > 0. ? smoothstep(-.035, .035, rack) : .04;
    if (c.r < .2) c *= .76;
  }
  vec3 eye = normalize(uEye - vP);
  add = gloss(vP, n, eye) * .035;
  if (${night}) {
    float glow = .55 + .28 * max(0., dot(n.xy, normalize(-pole.xy))) + .35 * smoothstep(24., 38., vP.z);
    add += vec3(.012, .012, .015) * glow * uFlood;
    c *= .75;
  }
}
else if (kind == ${KINDS.dark}) { c *= ${night} ? .57 : .87; }
else if (kind == ${KINDS.lamp}) {
  float id = floor(u.x), x = (u.x - id - .5) * ${lampW}, y = (u.y - .5) * ${lampH};
  bool flat_ = mod(id, ${rows * columns}.) > ${(rows - FLAT_ROWS) * columns - .5};
  vec2 d = vec2(abs(abs(x) - .09) - .09, abs(y) - .125), mid = vec2(abs(x) - .09, y);
  if (dot(mid, mid) < dot(d, d)) d = mid;
  float px = max(.003, length(vec2(ux.x, uy.x)) * ${lampW});
  float centre = length(d), lens = 1. - smoothstep(.047 - .45 * px, .047 + .45 * px, centre);
  float rim = max(abs(x) - .253, abs(y) - .182), face = 1. - smoothstep(-.5 * px, .5 * px, rim);
  float lip = 1. - smoothstep(.009, .022 + .24 * px, abs(rim));
  vec3 eye = normalize(uEye - vP);
  float silver = 1. - smoothstep(.008, .022 + px * .18, abs(centre - .049));
  float glint = 1. - smoothstep(.002, .024 + .33 * px, length(d - vec2(-.014, .018)));
  float slat = flat_ ? .93 + .09 * cos(39. * y) : .09 + .98 * lens + .54 * silver;
  c *= mix(.55 + .57 * lip, slat, face);
  add = gloss(vP, n, eye) * .38 + uSky * (flat_ ? .063 : (.023 * silver + .38 * glint)) * face;
  if (uFlood > .05) {
    float on = min(1., uFlood * 3.) * step(hash(vec2(id, 7.)), uLit);
    add += vec3(4.8, 4.87, 4.66) * face * (flat_ ? .93 : .19 + .89 * lens) * on;
  }
}
else if (kind == ${KINDS.board}) {
  float id = floor(u.x / ${BOARD_STEP}.), x = u.x - id * ${BOARD_STEP}. - ${BOARD_STEP / 2}., w = 8. + mod(id * 5., 8.); vec2 k = 1. / (id > ${BIG - 0.5} ? vec2(min(4.6, WIDE[int(w)] * .8), .27) : vec2(min(3.7, WIDE[int(w)] * .5), .5));
  c *= .93 + .14 * fbm(vec2(x * .6 + id, u.y * 1.5)); c = mix(c, dot(c, vec3(.33)) > .2 ? vec3(.012, .02, .06) : vec3(.62), .92 * word(vec2(x, u.y - .5) * k + .5, w, ux * k, uy * k)); c = mix(c, vec3(.42), .7 * band(u.y - .98, .04) + .7 * band(u.y - .02, .04));
}`
export const head = 'uniform float uLit;'

const UP = [0, 0, 1], push = (p, ...moves) => p.map((v, i) => moves.reduce((total, [dir, by]) => total + dir[i] * by, v)), scale = (v, by) => v.map(c => c * by), HOME = [1, 0], AWAY = [-1, 0], BACK = [0, -1], MAIN = [0, 1]
const turn = ([x, y], down = 0) => ({ f: [x * Math.cos(down), y * Math.cos(down), -Math.sin(down)], r: [-y, x, 0], u: [x * Math.sin(down), y * Math.sin(down), Math.cos(down)] })
const crate = (mesh, o, { f, r, u }, [w, d, h], colour, kind = KIND.plain) => mesh.box(o, scale(r, w / 2), scale(f, d / 2), scale(u, h / 2), colour, kind)
const pole = (mesh, [x, y], [low, high], thick, colour = zinc) => mesh.tube([x, y, low], [x, y, high], thick / 2, colour, KIND.plain, 6)
function funnel(mesh, o, { f, r, u }, a, b, deep, colour) {
  const at = ([w, h], i, j, k) => push(o, [r, i * w / 2], [u, j * h / 2], [f, k])
  for (const [[i, j], [i2, j2]] of pairs([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]])) mesh.quad(at(a, i, j, 0), at(a, i2, j2, 0), at(b, i2, j2, -deep), at(b, i, j, -deep), colour, KIND.plain)
}
const horn = (mesh, o, way, down = 0.15) => { const axes = turn(way, down); funnel(mesh, push(o, [axes.f, 0.42]), axes, [0.24, 0.2], [0.1, 0.1], 0.24, beige); crate(mesh, push(o, [axes.f, 0.09]), axes, [0.12, 0.18, 0.12], beige) }
function flood(mesh, o, way, down = 0.6, [w, h] = [0.42, 0.32], colour = pale) {
  const axes = turn(way, down), hub = push(o, [axes.f, 0.16]); mesh.beam(o, hub, 0.05, grey, KIND.plain); crate(mesh, hub, axes, [w, 0.12, h], colour)
  const at = (i, j) => push(hub, [axes.f, 0.065], [axes.r, i * w * 0.43], [axes.u, j * h * 0.4]); mesh.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), open(0x9fa6a8), KIND.plain)
}
function camera(mesh, o, way, arm = 0.45) {
  const { f } = turn(way), hub = push(o, [f, arm]); mesh.beam(o, hub, 0.06, pale, KIND.plain); mesh.tube(push(hub, [UP, 0.02]), push(hub, [UP, -0.14]), 0.1, pale, KIND.plain, 8); mesh.tube(push(hub, [UP, -0.14]), push(hub, [UP, -0.24]), 0.07, black, KIND.plain, 8)
}
function lineSpeaker(mesh, o, way) {
  const { f } = turn(way), [w, h, d] = B.box; let top = push(o, [f, 0.62], [UP, 0.3])
  for (const i of range(4)) {
    const axes = turn(way, B.tilt + i * B.step), front = push(top, [axes.u, -h / 2]), at = (e, j) => push(front, [axes.r, e * w / 2], [axes.u, j * h * 0.47])
    mesh.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), black, KIND.plain); funnel(mesh, front, axes, [w, h * 0.94], [w * 0.62, h * 0.8], d, open(0x8f9497)); top = push(top, [axes.u, -h])
  }
  const axes = turn(way, B.tilt); crate(mesh, push(o, [f, 0.27], [UP, 0.31]), axes, [0.24, 0.16, 0.12], black); crate(mesh, push(o, [f, 0.2], [UP, 0.02]), axes, [0.1, 0.34, 0.3], pale)
}
const speakerPole = (mesh, [x, y], way, z, [foot, top]) => { const { f } = turn(way); pole(mesh, [x, y], [foot, top], 0.14); lineSpeaker(mesh, push([x, y, z], [f, 0.08]), way); horn(mesh, push([x, y, top - 0.12], [f, 0.06]), way) }
const lampPole = (mesh, [x, y], way, [foot, top], thick = 0.09, down) => { pole(mesh, [x, y], [foot, top], thick); flood(mesh, [x, y, top - 0.05], way, down) }
const ring = (points, z) => points.map(([x, y]) => [x, y, z]), closed = list => [...list, list[0]], rectangle = ([x0, x1], [y0, y1]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
function platform(mesh, xs, ys, floor, colour, edge, high = 0.25) { const corners = rectangle(xs, ys); mesh.quad(...ring(corners, floor), colour, KIND.plain); for (const [p, q] of pairs(closed(ring(corners, floor - high / 2 - 0.02)))) mesh.beam(p, q, 0.12, edge, KIND.plain, high) }
function post(mesh, foot, high, radius, colour) {
  const top = push(foot, [UP, high]), at = i => [top[0] + Math.cos(i * Math.PI / 4) * radius, top[1] + Math.sin(i * Math.PI / 4) * radius, top[2]]
  mesh.tube(foot, top, radius, colour, KIND.plain, 8); for (const i of [0, 1, 2]) mesh.quad(at(i), at(i + 1), at(6 - i), at(7 - i), colour, KIND.plain)
}
function railing(mesh, bars, points, high, gap = 1.15) {
  for (const [z, thick] of [[high - 0.04, 0.05], [0.1, 0.04]]) for (const [p, q] of pairs(points)) mesh.tube(push(p, [UP, z]), push(q, [UP, z]), thick / 2, yellow, KIND.plain, 6)
  for (const p of along(points, gap)) post(mesh, push(p, [UP, -0.22]), high + 0.27, 0.048, yellow); grille(bars, points, [0.1, high - 0.05], { gap: 0.12, bar: 0.022 }, yellow)
}

export const pieces = {
  roof_braces({ mesh }) { for (const [a, b] of pairs(R.x)) for (const [x, y] of [[a, F.y - 0.2], [b, F.y - 0.2], [a, W.y + 0.1], [b, W.y + 0.1]]) mesh.tube([x, y, deckAt(y) - J.deep - 0.1], [(a + b) / 2, C.y, C.z[1] - 0.05], J.brace, under(0x4b4037), KINDS.under, 6) },
  roof_rail({ mesh, bars }) {
    const [x0, x1] = E.x, [m0, m1] = E.middle, base = deckTop(E.y), line = (...points) => points.map(([x, y]) => [x, y, base]), [side, middle] = E.top.map(z => z - base)
    for (const [points, high] of [[line([x0, E.back], [x0, E.y], [m0, E.y]), side], [line([m0, E.y], [m1, E.y]), middle], [line([m1, E.y], [x1, E.y], [x1, E.back]), side]]) { rail(mesh, points, high, 0.045, zinc); rail(mesh, points, high / 2, 0.035, zinc); posts(mesh, points, E.gap, [0, high], 0.045, zinc); net(bars, points, [0.08, high], { gap: 0.05, bar: 0.002 }, steel) }
  },
  roof_tripods({ mesh }) { for (const [x, y] of T.at) { const hub = [x, y, T.top - 0.6], base = deckTop(y); for (const a of [0.5, 2.6, 4.7]) mesh.beam(hub, [x + Math.cos(a) * 0.5, y + Math.sin(a) * 0.5, base], 0.045, beige, KIND.plain); funnel(mesh, [x, y, T.top - 0.7], { f: scale(UP, -1), r: [1, 0, 0], u: [0, 1, 0] }, [0.62, 0.5], [0.3, 0.26], 0.7, olive); mesh.quad(...ring(rectangle([x - 0.15, x + 0.15], [y - 0.13, y + 0.13]), T.top), olive, KIND.plain) } },
  roof_thin_rods({ mesh }) { for (const [x, y] of Z.at) { pole(mesh, [x, y], [deckTop(y), Z.top - 0.08], 0.035); crate(mesh, [x, y, Z.top - 0.06], turn(MAIN), [0.12, 0.12, 0.12], pale) } },
  roof_antennas({ mesh }) {
    const [x, y] = A.at; pole(mesh, [x, y], [deckTop(y), A.top], 0.06)
    const [a, b] = A.way, at = (k, side, z) => [x + a * k - b * side, y + b * k + a * side, z]
    for (const [z, long, wide, n] of [[A.boom_z, A.boom, 0.7, 14], [A.top - 0.15, 0.9, 0.4, 5]]) { mesh.beam(at(-long / 2, 0, z), at(long / 2, 0, z), 0.05, zinc, KIND.plain); for (const i of range(n)) { const k = (i / (n - 1) - 0.5) * long; mesh.beam(at(k, -wide / 2, z), at(k, wide / 2, z), 0.03, zinc, KIND.plain) } }
    for (const e of [-0.65, 0.65]) mesh.beam(at(e, 0, A.boom_z), at(0, 0, A.boom_z - 0.75), 0.03, zinc, KIND.plain)
  },
  roof_soffit_lamps({ mesh }) {
    for (const rib of R.x) for (const x of U.offsets.flatMap(d => [rib - d, rib + d]).filter(x => x > Math.min(...R.x) && x < Math.max(...R.x))) { const at = [x, U.y, U.z]; mesh.tube(push(at, [UP, U.high / 2]), push(at, [UP, -U.high / 2]), U.radius, under(0xa8a28c), KINDS.under, 8); mesh.beam(push(at, [UP, U.high / 2]), [at[0], W.y, U.z + 0.3], 0.04, under(0x5d5045), KINDS.under) }
    const [x, z] = U.spot; crate(mesh, [x, U.y, z], turn(MAIN, 0.8), [0.35, 0.16, 0.28], black)
  },
  roof_soffit_gear({ mesh }) { crate(mesh, Y.at, turn(MAIN, 0.35), [0.9, 0.7, 0.22], under(0x8c9092)); mesh.beam(push(Y.at, [UP, 0.1]), push(Y.at, [UP, 0.35]), 0.08, under(0x6b5c4e), KIND.plain) },
  roof_wall_speakers({ mesh }) { for (const x of W.speakers.x) lineSpeaker(mesh, [x, W.y, W.speakers.z], MAIN); for (const x of W.speakers.horns) horn(mesh, [x, W.y, W.speakers.z + 0.3], MAIN) },
  roof_wall_lamps({ mesh }) { for (const x of W.lamps.x) { const hub = [x, W.y + 0.55, W.lamps.z + 0.1]; mesh.beam([x, W.y, W.lamps.z + 0.25], hub, 0.06, pale, KIND.plain); flood(mesh, hub, MAIN, 0.75, [0.3, 0.24], open(0xa9a79c)) } },
  roof_wall_small({ mesh }) {
    for (const x of W.arms) { const tip = [x, W.y + 0.9, W.lamps.z - 0.1]; mesh.beam([x, W.y, W.lamps.z - 0.3], tip, 0.035, black, KIND.plain); crate(mesh, tip, turn(MAIN, 0.3), [0.13, 0.32, 0.13], black) }
    camera(mesh, [W.camera[0], W.y, W.camera[1]], MAIN, 0.4); for (const x of W.boxes.x) crate(mesh, [x, W.y + 0.09, W.boxes.z], turn(MAIN), [0.26, 0.18, 0.22], grey)
  },

  mast_lightning_rods({ mesh }) { for (const [name, [x, y]] of Object.entries(M.feet)) mesh.beam([x, y, M.low[name] + M.walks[2]], [x, y, M.low[name] + M.rod], 0.06, dark, KINDS.dark) },
  mast_frame_rungs({ mesh }) {
    for (const name of Object.keys(M.feet)) {
      const { at, low } = mastAt(name), z = v => low - X.foot + v * X.high, half = X.wide / 2, beam = (p, q, w) => mesh.beam(p, q, w, dark, KINDS.dark), n = 9
      for (const t of [-half, half]) { for (const i of range(n + 1)) beam(at(X.back, t, z(i / n)), at(frameOut(i / n), t, z(i / n)), 0.05); for (const [a, b] of pairs([0, 0.5, 1])) beam(at(X.back, t, z(a)), at(frameOut(b), t, z(b)), 0.06) }
      for (const [t0, t1] of pairs(range(5, i => (i / 4 - 0.5) * X.wide))) beam(at(X.back, t0, z(t0 < 0 ? 0 : 0.5)), at(X.back, t1, z(t0 < 0 ? 0.5 : 0)), 0.05)
      for (const [i, [a, b]] of pairs(range(9, i => (i / 8 - 0.5) * X.wide)).entries()) beam(at(i % 2 ? X.back : frameOut(0), a, z(0)), at(i % 2 ? frameOut(0) : X.back, b, z(0)), 0.08)
      const foot = at(0, 0, z(0)); mesh.tube([foot[0], foot[1], foot[2] - 0.12], [foot[0], foot[1], foot[2] + 0.12], poleRadius(z(0)) + 0.1, dark, KINDS.dark, 12)
    }
  },
  mast_cages({ mesh }) {
    for (const [name, side] of Object.entries(M.cage)) {
      const { at, low } = mastAt(name), s = side === 'right' ? 1 : -1, z = low + M.walks[2], half = X.wide / 2, corner = ([n, t]) => at(n, s * t, z), line = closed([[X.back, half - 1.3], [X.back, half], [frameOut(1), half], [frameOut(1), half - 1.3]].map(corner))
      for (const h of [0.45, M.cage_high]) for (const [p, q] of pairs(line)) mesh.beam(push(p, [UP, h]), push(q, [UP, h]), 0.05, dark, KINDS.dark); for (const p of line.slice(0, 4)) mesh.beam(p, push(p, [UP, M.cage_high]), 0.06, dark, KINDS.dark)
    }
  },
  mast_lamp_arms({ mesh }) {
    const silver = open(0xc9cbc8)
    for (const [i, lamp] of lamps.entries()) {
      const { w, r, u } = facing(lamp), back = push(lamp.at, [w, M.lamps.thick[1] + .006])
      for (const e of [-.24, .24]) mesh.beam(push(back, [r, e], [u, .05]), lampBracket(i, -e * .4), .035, silver, KIND.steel)
    }
  },

  screen_speakers({ mesh }) { const { x, y, z } = S.speakers; for (const at of y) { pole(mesh, [x + 0.35, at], [4, z + 0.6], 0.12, steel); lineSpeaker(mesh, [x + 0.28, at, z], AWAY) } },

  sky_visitor_poles({ mesh }) {
    for (const y of V.speakers.y) speakerPole(mesh, [V.speakers.x, y], AWAY, V.speakers.z, [3, V.speakers.top]); const { x, y, z, tall } = V.lamps
    for (const at of y) lampPole(mesh, [x, at], AWAY, [3, z]); lampPole(mesh, [x, tall[0]], AWAY, [3, tall[1]])
  },
  sky_visitor_board_posts({ mesh }) { const { x, z: [low, high], cuts } = V.boards; for (const [a, b] of pairs(cuts)) for (const k of [0.12, 0.5, 0.88]) mesh.beam([x + 0.16, mix(a, b, k), 4.9], [x + 0.16, mix(a, b, k), high - 0.15], 0.12, pale, KIND.plain) },

  sky_back_speakers({ mesh }) { const { y, x, z, top } = K.speakers; for (const at of x) speakerPole(mesh, [at, y], BACK, z, [6.5, top]) },
  sky_back_lamps({ mesh }) { const { y, x, z } = K.lamps; for (const at of x) lampPole(mesh, [at, y], BACK, [6.5, z]) },
  sky_back_end_poles({ mesh }) {
    const { end_away: { at: a, camera: eye, small, top }, end_home: { at: h, top: high } } = K; pole(mesh, a, [6, top], 0.12); camera(mesh, [...a, eye], HOME.map(v => -v), 0.4); crate(mesh, [a[0], a[1] - 0.1, small], turn(BACK), [0.2, 0.16, 0.2], pale)
    pole(mesh, h, [5.5, high], 0.14); flood(mesh, [...h, high - 0.25], BACK, 0.45, [0.75, 0.55], grey); for (const v of [high - 1.35, high - 1.75]) crate(mesh, [h[0], h[1] - 0.16, v], turn(BACK), [0.32, 0.22, 0.26], v < high - 1.5 ? pale : black)
  },
  sky_back_stair_towers({ mesh, bars }) {
    const { y: depth, levels, inner, outer, flight, rail: high, column, lamps: { pole: foot, top: head, hub, z: spots, way: aim, box } } = K.towers
    for (const end of ['away', 'home']) {
      const [near, far] = K.towers[end], [y0, y1] = depth[end], way = Math.sign(far - near), long = Math.abs(far - near), x = k => near + way * k, half = (y0 + y1) / 2, from = inner, to = long - outer, fence = (points, z) => railing(mesh, bars, points.map(([k, y]) => [x(k), y, z]), high)
      for (const [i, z] of levels.slice(0, -1).entries()) {
        platform(mesh, i % 2 ? [x(to), x(long)] : [x(0), x(from)], [i ? y0 : half, y1], z, yellow, black)
        if (i % 2) { for (const y of [y0, y1]) mesh.beam([x(from), y, z - 0.15], [x(to), y, z - 0.15], 0.12, black, KIND.plain, 0.25); fence([[to, y0], [long, y0], [long, y1], [to, y1]], z) } else if (i) fence([[from, y0], [0, y0], [0, y1], [from, y1]], z); else for (const y of [half, y1]) fence([[0, y], [from, y]], z)
        const lane = i % 2 ? [y0 + 0.1, y0 + 0.1 + flight] : [y1 - 0.1 - flight, y1 - 0.1], [a, b] = i % 2 ? [to, from] : [from, to], low = levels[i + 1], n = Math.round((z - low) / 0.19)
        for (const y of lane) { mesh.beam([x(a), y, z - 0.1], [x(b), y, low - 0.1], 0.05, yellow, KIND.plain, 0.28); railing(mesh, bars, [[x(a), y, z], [x(b), y, low]], high - 0.1) }
        for (const s of range(n - 1, s => s + 1)) { const k = mix(a, b, s / n), z2 = mix(z, low, s / n), d = (b - a) / n / 2; mesh.quad([x(k - d), lane[0], z2], [x(k + d), lane[0], z2], [x(k + d), lane[1], z2], [x(k - d), lane[1], z2], black, KIND.plain) }
      }
      for (const [k, top] of [[from - column, levels[0]], [to + column, levels[1]]]) for (const y of [y0 + 0.12, y1 - 0.12]) mesh.beam([x(k), y, 0], [x(k), y, top - 0.05], column, yellow, KIND.plain)
    }
    const spot = turn(aim, 0.35); pole(mesh, foot, [3.4, head], 0.09)
    for (const z of spots) { crate(mesh, [...hub, z], spot, [box[0], 0.09, box[1]], pale); mesh.beam([...foot, z - 0.2], [mix(hub[0], foot[0], 0.35), mix(hub[1], foot[1], 0.35), z - 0.12], 0.05, zinc, KIND.plain) }
  },

  sky_home_black_panel({ mesh }) { const { y: [a, b], z: [low, high] } = O.panel; mesh.box([O.boards.x, (a + b) / 2, (low + high) / 2], [0.05, 0, 0], [0, (a - b) / 2, 0], [0, 0, (high - low) / 2], black) },
  sky_home_poles({ mesh }) {
    const { x, y, speakers, lamps: spots, camera: eye, bunches, z: [box, lamp, bunch] } = O.poles
    for (const at of y) pole(mesh, [x, at], [13.3, bunches.includes(at) ? bunch : spots.includes(at) || at === eye ? lamp : box + 0.25], 0.09)
    for (const at of speakers) { const axes = turn(HOME, 0.4); crate(mesh, push([x, at, box], [axes.f, 0.24]), axes, [0.36, 0.3, 0.52], black) }
    for (const at of spots) flood(mesh, [x, at, lamp - 0.05], HOME, 0.6, [0.36, 0.28]); camera(mesh, [x, eye, lamp - 0.05], HOME)
    for (const at of bunches) for (const [side, down] of [[-0.35, 0.5], [0.05, 0.9], [0.4, 0.4]]) flood(mesh, [x, at + side, bunch - 0.1 + side * 0.2], [Math.cos(side), Math.sin(side)], down, [0.36, 0.3], grey)
  },
  sky_home_flagpoles({ mesh }) { for (const y of O.flags.y) { pole(mesh, [O.flags.x, y], [13.3, O.flags.top], 0.075, pale); crate(mesh, [O.flags.x, y, O.flags.top], turn(HOME), [0.1, 0.1, 0.1], pale) } },

  sky_mr_lamps({ mesh }) {
    const { x, y, foot, top, thick } = Q.lamps
    for (const at of x) {
      pole(mesh, [at, y], [foot, top], thick); mesh.beam([at + 0.09, y - 0.03, foot - 0.5], [at + 0.09, y - 0.03, top - 0.3], 0.025, zinc, KIND.plain); for (const k of [0.02, 0.24, 0.42]) for (const up of [-0.05, 0.05]) crate(mesh, [at, y - 0.08, mix(foot, top, k) + up], turn(MAIN), [0.2, 0.24, 0.02], zinc)
      const hub = [at, y + 0.36, top - 0.08]; mesh.beam([at, y, top - 0.15], push(hub, [UP, 0.04]), 0.04, zinc, KIND.plain); crate(mesh, hub, turn(MAIN, 1.05), [0.32, 0.13, 0.24], open(0xb9b5a6))
    }
  },
  sky_mr_speakers({ mesh }) { const { x, y, z, top } = Q.speakers; for (const at of x) speakerPole(mesh, [at, y], MAIN, z, [12.9, top]); camera(mesh, [x[1], y, top], MAIN) },
  sky_mr_scaffold({ mesh }) {
    const { x: xs, y: ys, floor, rails, top, foot } = Q.scaffold, [x0, x1] = xs, [y0, y1] = ys, bar = (p, q) => mesh.beam(p, q, 0.05, scaffold, KIND.plain), levels = [-0.06, ...rails].map(h => floor + h)
    for (const x of xs) for (const [i, y] of ys.entries()) { bar([x, y, foot[i]], [x, y, top[i]]); for (const z of levels) crate(mesh, [x, y, z], turn(MAIN), [0.09, 0.09, 0.09], open(0xc9a227)) }
    for (const z of levels) for (const [p, q] of pairs(closed(ring(rectangle(xs, ys), z)))) bar(p, q)
    for (const x of xs) bar([x, y1, foot[1] + 0.1], [x, y0, floor - 0.1]); mesh.box([(x0 + x1) / 2, (y0 + y1) / 2, floor], [(x1 - x0) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, 0.025], open(0x6b6659))
  },

  sky_vseat_platform({ mesh, bars }) {
    const { x: [x0, x1], y: [y0, y1], floor, top, lower: { x: [, end], y: [near, back], floor: low } } = G.platform, fence = (points, z, high) => railing(mesh, bars, ring(points, z), high)
    platform(mesh, [x0, x1], [y0, y1], floor, yellow, yellow); fence(closed(rectangle([x0, x1], [y0, y1])), floor, top - floor)
    platform(mesh, [x0, end], [near, back], low, yellow, yellow); fence([[x0, back], [end, back], [end, near]], low, 1.15)
    for (const x of [x0 + 0.12, x1 - 0.12]) for (const y of [y0 - 0.12, y1 + 0.12]) mesh.beam([x, y, 0], [x, y, floor - 0.05], 0.22, yellow, KIND.plain); for (const y of [y0 - 0.12, y1 + 0.12]) mesh.beam([end - 0.12, y, 0], [end - 0.12, y, low - 0.05], 0.22, yellow, KIND.plain)
  },
  sky_vseat_camera({ mesh }) { const { at: [x, y], top } = G.camera; mesh.beam([x, y, G.platform.floor], [x, y, top], 0.2, yellow, KIND.plain); crate(mesh, [x, y, top], turn(MAIN), [0.5, 0.24, 0.22], pale); camera(mesh, [x + 0.2, y, top], MAIN, 0.5) },
  sky_vseat_tall_lamp({ mesh }) { const { at: [x, y], top } = G.tall_lamp; pole(mesh, [x, y], [0, 7.6], 0.22); pole(mesh, [x, y], [7.6, top], 0.15); crate(mesh, [x, y, 7.6], turn(MAIN), [0.28, 0.28, 0.12], zinc); crate(mesh, [x, y, top], turn(MAIN), [0.42, 0.42, 0.05], zinc); flood(mesh, [x, y, top - 0.35], MAIN, 0.7, [0.5, 0.42]) },
  sky_vseat_small_lamp({ mesh }) { const { at, top } = G.small_lamp; pole(mesh, at, [6, top - 0.15], 0.08); crate(mesh, [...at, top - 0.45], turn(MAIN), [0.16, 0.16, 0.12], zinc); flood(mesh, [at[0], at[1] - 0.1, top - 0.1], MAIN, 0.5, [0.48, 0.32]) },
  sky_vseat_speakers({ mesh }) { const { x, y, z, top } = G.speakers; for (const at of x) speakerPole(mesh, [at, y], MAIN, z, [5, top]) },
  sky_vseat_legs({ mesh }) {
    const { x, y: [y0, y1], under, thick } = G.legs, floors = [...decks.visitor.rows.keys()].map(row => tread(decks.visitor, row)), top = y => floors.findLast(row => row.front <= -y).floor - under
    for (const a of x) { mesh.beam([a, y0, top(y0) - thick / 2], [a, y1, top(y1) - thick / 2], 0.2, slate, KIND.plain, thick); for (const y of [y0, y1]) mesh.beam([a, y, 0], [a, y, top(y) - thick], 0.25, slate, KIND.plain) }
    for (const y of [y0, y1]) mesh.beam([x[0], y, top(y) - thick * 1.5], [x[1], y, top(y) - thick * 1.5], 0.15, slate, KIND.plain)
  },

  sky_corner_trusses({ mesh }) {
    for (const [p, q, low, high] of [N.trusses.away, N.trusses.home]) {
      const at = (k, z, deep = 0) => [...sum(p, q, k).map((v, i) => v + (i ? deep : 0)), z], bar = (a, b, w = 0.06) => mesh.beam(a, b, w, zinc, KIND.plain), n = 8
      for (const [z, deep] of [[low, 0], [high, 0], [high, 0.4], [low, 0.4]]) bar(at(0, z, deep), at(1, z, deep), 0.07); for (const deep of [0, 0.4]) for (const i of range(n)) bar(at(i / n, i % 2 ? low : high, deep), at((i + 1) / n, i % 2 ? high : low, deep), 0.045)
      for (const i of range(n / 2 + 1)) for (const z of [low, high]) bar(at(i * 2 / n, z), at(i * 2 / n, z, 0.4), 0.04); for (const k of [0, 1]) for (const deep of [0, 0.4]) bar(at(k, 0, deep), at(k, high + 0.05, deep), 0.09)
    }
  },
  sky_corner_exit_signs({ mesh }) { for (const [x, y, top] of N.signs.at) { mesh.box([x, y, top - 0.22], [0.3, 0, 0], [0, 0.02, 0], [0, 0, 0.22], pale); for (const e of [-0.24, 0.24]) mesh.beam([x + e, y + 0.04, top - 1.7], [x + e, y + 0.04, top - 0.05], 0.045, pale, KIND.plain) } },
  sky_corner_lamp({ mesh }) { const { at: [x, y], top } = N.lamp, way = [Math.SQRT1_2, Math.SQRT1_2]; pole(mesh, [x, y], [0, top], 0.15); flood(mesh, [x, y, top - 0.1], way, 0.25, [0.5, 0.42], grey); flood(mesh, [x, y, top - 0.75], way, 0.95, [0.5, 0.42], grey) },
  sky_street_lamps({ mesh }) { const { at, top } = N.street_lamp; pole(mesh, at, [0, top - 0.2], 0.1, open(0x5e4a3c)); mesh.tube([...at, top - 0.25], [...at, top - 0.05], 0.14, pale, KIND.plain, 8); crate(mesh, [...at, top], turn(MAIN), [0.5, 0.5, 0.08], pale) }
}
