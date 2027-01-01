import { stadium } from './geometry.js'
import { mix, pairs } from './pen.js'
import { beamsUnder, cornerFrames, deckAt, lamps, paths, tubes } from './roof.js'
import { letters } from '../../src/detail/extras.js'
import { along } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const { roof } = stadium.shell, { screens: boards, keel, south_keel: rear, north_ribs: beams, walks, edge } = roof, sides = [-1, 1], range = (n, make = i => i) => Array.from({ length: n }, (_, i) => make(i))
const DECK = 90, WALL = 91, PANEL = 92, CANOPY = 93, BAR = 94, LAMP = 95, RACK = 96, CLOCK = 97, GUTTER = 98, BEAM = 99, SLIM = 100
const paint = { bone: albedo(0xcfcdc5, 1.1), pale: albedo(0xd6d6d0, 1.2), zinc: 0x747a7c, dark: 0x3c4144, black: 0x17191c }
const bone = [paint.bone, BEAM], thin = [paint.bone, SLIM], pale = [paint.pale, BAR]
export const looks = {
  roof_wing_deck: [albedo(0xb8b7ac, 1.1), DECK], roof_north_deck: [albedo(0xbab8ac, 1.15), DECK], roof_south_wall: [albedo(0xa6abad, 1.1), WALL], roof_north_wall: [albedo(0xa2a8ab, 1.1), PANEL], roof_corner_wall: [albedo(0x9aa4ab, 1.1), PANEL], roof_south_canopy: [0xe6eef4, CANOPY],
  roof_wing_edge: [0xe6eaec, BAR], roof_north_edge: [0xe6eaec, BAR], roof_south_edge: [0xf0f3f5, BAR], roof_rear_edge: [paint.bone, BAR], roof_corner_trim: [paint.bone, BAR],
  roof_wing_rafter: bone, roof_wing_purlin: thin, roof_rear_girder: bone, roof_keel: pale, roof_keel_box: [0xc4c7c0, BAR], roof_north_rafter: bone, roof_north_purlin: thin,
  roof_south_rafter: pale, roof_south_purlin: pale, roof_south_gutter: [0x7f8a92, GUTTER], roof_south_keel: pale, roof_south_rib: pale, roof_south_girt: pale, roof_south_string: [0xeef1f3, BAR], mast_south_head: pale,
  screen_clock: [0x1f3a63, CLOCK], screen_back: [0x24282c, RACK], screen_north_floor: [0x9aa2a6, RACK], screen_north_frame: [0x8d959a, BAR], screen_south_frame: [0x8d959a, BAR], lamp_face: [0xe9ead8, LAMP],
  roof_speaker_wing: [paint.black, 0], roof_speaker_north: [paint.black, 0], roof_speaker_south: [paint.black, 0]
}

const COLOURS = { roof_string: 0xc9ced1, roof_north_pipe: 0xb4babd, roof_north_strut: paint.pale, mast_north: paint.pale, mast_south: paint.pale, roof_south_strut: paint.pale, roof_south_brace: paint.pale, roof_south_keel_web: paint.pale, roof_keel_web: paint.pale, roof_strut: paint.pale, roof_south_wall_brace: paint.pale }
const pipes = Object.fromEntries(Object.entries(tubes).map(([name, list]) => [name === 'roof_strut' ? 'roof_strut' : name, ({ mesh }) => { for (const [p, q, r] of list) mesh.tube(p, q, r, COLOURS[name] ?? paint.bone, BAR, r > 0.3 ? 14 : r > 0.15 ? 10 : r > 0.08 ? 6 : 5) }]))

const shift = (p, q, d) => { const [x, y] = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(x, y) || 1; return [-y / l * d, x / l * d, 0] }, moved = (p, v) => p.map((c, i) => c + v[i])
function walk({ mesh, bars }, { line, wide, hang, steps }, colour, gap = 1.5) {
  const [first, last] = [line[0], line.at(-1)], edges = sides.map(s => line.map(p => moved(p, shift(first, last, s * wide / 2))))
  const [left, right] = edges; for (const [i, [p, q]] of pairs(left).entries()) { const [a, b] = [right[i], right[i + 1]]; if (steps) for (const [c, e] of [[left, right]]) { const n = Math.max(1, Math.round(Math.hypot(...q.map((v, k) => v - p[k])) / 0.3)); for (let k = 0; k < n; k++) { const at = (u, v, t) => u.map((c, j) => mix(c, v[j], t)), t = (k + 0.5) / n; mesh.beam(at(p, q, t), at(a, b, t), 0.16, colour, BAR, 0.03) } } else { const l = Math.hypot(...q.map((v, k) => v - p[k])); mesh.quad(p, q, b, a, colour, RACK, [0, 0, l, 0, l, 1, 0, 1]) } }
  for (const side of edges) { for (const [p, q] of pairs(side)) mesh.beam(p, q, 0.05, colour, BAR, 0.16); for (const h of [0.55, 1.1]) for (const [p, q] of pairs(side)) mesh.beam(moved(p, [0, 0, h]), moved(q, [0, 0, h]), 0.04, colour, BAR); for (const p of along(side, gap)) mesh.beam(p, moved(p, [0, 0, 1.1]), 0.04, colour, BAR) }
  if (hang) for (const side of edges) for (const p of along(side, 2.1)) mesh.beam(p, [p[0], p[1], deckAt(p[0], p[1]) - 0.3], 0.05, colour, BAR)
}
const walkways = Object.fromEntries(Object.entries(paths).map(([name, list]) => [name, to => { for (const path of list) walk(to, path, name === 'roof_ladder' || name === 'roof_walk_corner' ? paint.dark : paint.zinc, name === 'roof_walk_keel' ? 2.25 : 1.8) }]))

const bodies = (name, own, foot) => ({ [name]({ mesh }) {
  for (const { at, aim } of lamps.filter(({ row }) => row.startsWith(own))) {
    const v = aim.map((c, i) => c - at[i]), l = Math.hypot(...v), w = v.map(c => c / l), level = Math.hypot(w[0], w[1]), r = [-w[1] / level, w[0] / level, 0], u = [w[1] * r[2] - w[2] * r[1], w[2] * r[0] - w[0] * r[2], w[0] * r[1] - w[1] * r[0]]
    for (const h of [-0.3, 0, 0.3]) mesh.box(at.map((c, i) => c + u[i] * h - w[i] * 0.05), r.map(c => c * 0.46), u.map(c => c * 0.13), w.map(c => c * 0.09), paint.black, 0)
    const back = at.map((c, i) => c - w[i] * 0.22); mesh.beam(back.map((c, i) => c - u[i] * 0.4), back.map((c, i) => c + u[i] * 0.4), 0.3, paint.black, 0, 0.08); mesh.beam(back, [back[0], back[1], foot(at)], 0.08, paint.dark, 0)
  }
} })
const event = [...sides.flatMap(s => [-52, -38.5, -24, -9, 6, 21].map(x => { const { chord } = keel, i = chord.findIndex(([v]) => v > x); return [x, s * (keel.y - 0.55), mix(chord[i - 1][1], chord[i][1], (x - chord[i - 1][0]) / (chord[i][0] - chord[i - 1][0])) + 0.45] })), ...sides.map(s => [walks.north.x, s * 20, walks.north.z + 0.1])]

const { south: S } = boards, clockWide = S.clock[1] - S.clock[0], tall = S.z[1] - S.z[0]
const onClock = (x, z, out = 0.04) => [S.x + out, S.clock[1] - x, S.z[0] + z], ink = 0xe8eef2
const stroke = (mesh, [x0, z0], [x1, z1], wide, colour = ink, out) => { const [dx, dz] = [x1 - x0, z1 - z0], l = Math.hypot(dx, dz), [a, b] = [-dz / l * wide / 2, dx / l * wide / 2]; mesh.quad(onClock(x0 - a, z0 - b, out), onClock(x1 - a, z1 - b, out), onClock(x1 + a, z1 + b, out), onClock(x0 + a, z0 + b, out), colour, CLOCK, [-1, 0, -1, 0, -1, 1, -1, 1]) }
const spoke = (mesh, [x, z], angle, from, to, wide) => { const [c, s] = [Math.sin(angle), Math.cos(angle)]; stroke(mesh, [x + c * from, z + s * from], [x + c * to, z + s * to], wide) }, turn = Math.PI * 2

export const pieces = {
  ...pipes, ...walkways,
  ...bodies('lamp_wing_front', 'front', ([x, , z]) => z - 0.25), ...bodies('lamp_wing_keel', 'keel', ([, , z]) => z - 0.55), ...bodies('lamp_corner_south', 'south', () => 33.1), ...bodies('lamp_corner_north', 'north', () => walks.north.z),
  lamp_corner_frame({ mesh }) { for (const [p, q] of cornerFrames) mesh.beam(p, q, 0.07, paint.dark, BAR) },
  lamp_event({ mesh }) { for (const [x, y, z] of event) { mesh.box([x, y, z + 0.55], [0.22, 0, 0], [0, 0.22, 0], [0, 0, 0.35], paint.black, 0); mesh.box([x, y, z + 0.12], [0.26, 0, 0], [0, 0.2, 0], [0, 0, 0.1], paint.black, 0) } },
  roof_edge_bracket({ mesh }) {
    for (const { at: [x, y, z], along: [ax, ay] } of beamsUnder) mesh.box([x, y, z + 0.08], [ax * 0.28, ay * 0.28, 0], [ay * 0.2, ax * 0.2, 0], [0, 0, 0.14], 0xeef1f2, BAR)
  },
  roof_south_rung({ mesh }) { const y0 = roof.canopy.y; for (let y = -y0 + 0.25; y < y0; y += 0.5) mesh.beam([edge.x[0], y, edge.south_z + 0.22], [edge.x[0] - 0.58, y, edge.south_z + 0.12], 0.14, 0xf0f3f5, BAR, 0.05) },
  roof_string_clamp({ mesh }) { for (const s of sides) for (const [x, z] of keel.clamps) for (const k of [-0.28, 0.28]) mesh.box([x, s * keel.y + k, z + 0.05], [0.75, 0, 0], [0, 0.16, 0], [0, 0, 0.24], 0xe6eaec, BAR) },
  roof_strut_foot({ mesh }) { for (const s of sides) for (const [x, z] of keel.struts) { mesh.box([x, s * keel.y, z - 0.05], [0.34, 0, 0], [0, 0.42, 0], [0, 0, 0.18], paint.pale, BAR); mesh.tube([x, s * keel.y, z - 0.35], [x, s * keel.y, z + 0.2], 0.2, paint.pale, BAR, 10) } },
  roof_head_fork({ mesh }) { const [x, y] = rear.head; for (const s of sides) for (const k of [-0.62, 0.62]) { mesh.beam([x + 0.3, s * (y + 0.5) + k * 0.6, 33], [x + 1.6, s * (keel.y) + k, 34.6], 0.2, paint.pale, BAR, 0.5); mesh.tube([x + 1.1, s * keel.y + k, 34.2], [x + 2.2, s * keel.y + k * 0.7, 34.1], 0.13, 0xc2c8cb, BAR, 8) } },
  roof_node_box({ mesh }) { const ys = pairs([...beams.y.slice(0, 6).map(y => -y).reverse(), ...beams.y.slice(0, 6)]).map(([a, b]) => (a + b) / 2).filter(y => Math.abs(y) < 43); for (const y of ys) mesh.box([74.7, y, deckAt(74.7, y) - 0.78], [0.15, 0, 0], [0, 0.17, 0], [0, 0, 0.13], paint.black, 0) },
  roof_south_receiver({ mesh }) { const { step } = roof.south_ribs, [x0, x1] = roof.canopy.x; for (let i = -8; i <= 8; i += 2) for (let x = x0 + 0.6; x < x1 - 0.8; x += 0.9) mesh.box([x, i * step + 0.38, deckAt(x, 0) - 0.48], [0.09, 0, 0], [0, 0.2, 0], [0, 0, 0.07], 0x5c666d, BAR) },
  roof_wall_fence({ mesh }) { const { x, until } = roof.north_wall; for (let y = -until + 0.7; y < until; y += 1.42) mesh.beam([x - 0.3, y, 14.9], [x - 0.3, y, 16.05], 0.035, 0xa9afb2, BAR) },
  screen_clock_marks({ mesh }) {
    const top = [clockWide / 2, tall - 2.05], low = [clockWide / 2, tall - 5.15]
    for (let i = 0; i < 12; i++) spoke(mesh, top, i / 12 * turn, 0.72, 1.02, 0.1)
    spoke(mesh, top, 0.035 * turn, -0.12, 0.85, 0.07); spoke(mesh, top, 0.17 * turn, -0.12, 0.55, 0.1)
    for (let i = 0; i <= 45; i++) spoke(mesh, low, i / 60 * turn, i % 5 ? 0.84 : 0.72, 0.98, i % 5 ? 0.035 : 0.06)
    for (let i = 0; i < 30; i++) { const at = k => { const a = k / 40 * turn; return [low[0] + Math.sin(a) * 1.02, low[1] + Math.cos(a) * 1.02] }; stroke(mesh, at(i), at(i + 1), 0.05) }
    spoke(mesh, low, 0, -0.1, 0.9, 0.05); spoke(mesh, low, 0.75 * turn, 0, 1.0, 0.05)
    letters(mesh, '45', [[-1.12, 0.32], [-0.42, 0.32], [-0.42, 0.92], [-1.12, 0.92]].map(([x, z]) => onClock(low[0] + x, low[1] + z)), 0x1f3a63)
    for (let i = 0; i < 6; i++) { const x = 0.5 + i * 0.46 + Math.floor(i / 2) * 0.14; stroke(mesh, [x, 1.5], [x + 0.4, 1.5], 0.75, 0x14202f) }
  }
}

export const head = `
float roofFold(float x, float wide) { float e = fwidth(x), w = abs(fract(x) - .5); return mix(smoothstep(wide + e, wide - e, w), 2. * wide, smoothstep(.35, .9, e)); }
vec4 roofDay(vec3 p) {
  float q = abs(p.y), facing = .5 + .5 * clamp(sign(p.y) * uSun.y * 6., -1., 1.);
  if (p.x > ${edge.x[1].toFixed(2)} && q < ${roof.north_wall.side.toFixed(1)}) {
    float warm = mix(1. - .8 * smoothstep(50., 62., q), 1. - smoothstep(30., 48., q), facing);
    return vec4(mix(vec3(.82, 1., 1.05), vec3(1.25, 1., .88), warm), mix(mix(1.15, 2.05, smoothstep(5., 44., q)) - 1.2 * smoothstep(50., 62., q), 1.25 - .75 * smoothstep(30., 55., q), facing));
  }
  float rear = clamp((q - 62.) / 26., 0., 1.);
  return vec4(mix(vec3(.92, 1., 1.), vec3(1.45, 1., .78), rear * mix(.6, 1., facing)), .66 - .24 * smoothstep(44., 53., q) * smoothstep(63., 56., q) + mix(.14 * smoothstep(56., 63., q) + .75 * rear, 3.6 * rear * rear, facing));
}`
export const kinds = `if (kind == ${DECK}) { float w = roofFold(u.x / .5, .13); c *= mix(1.06, .62, w) * (.95 + .1 * noise(vP.xy * .35)); if (uSunCol.r > 0.) {
  vec4 d = roofDay(vP); c *= d.rgb; shade *= d.w * mix(1.1, .6, w);
  if (vP.x < ${edge.x[1].toFixed(2)}) shade *= mix(.5, 1.25, smoothstep(.1, 1.3, abs(mod(vP.x - ${roof.wing.first.toFixed(1)} + ${(roof.wing.step / 2).toFixed(2)}, ${roof.wing.step.toFixed(1)}) - ${(roof.wing.step / 2).toFixed(2)})));
} }
else if (kind == ${WALL}) { float lap = roofFold(u.y / .92, .035), seam = roofFold(u.x / .53, .06); if (uSunCol.r > 0.) shade *= mix(1.22, .75, lap); c *= (1. - .28 * lap) * (1. - .2 * seam) * (.94 + .12 * noise(vec2(floor(u.x / .53) * .37, floor(u.y / .92)))); }
else if (kind == ${PANEL}) { c *= (1. - .16 * roofFold(u.x, .02)) * (.95 + .09 * noise(vP.xz * .4 + vP.y * .3)); }
else if (kind == ${CANOPY}) {
  float line = roofFold(u.y, .03), sheet = roofFold(u.x / 4.25 + .5, .02); vec3 v = normalize(vP - uEye);
  vec3 sky = mix(uLow, uTop, smoothstep(.05, .9, v.z)); add = (mix(sky, vec3(dot(sky, vec3(.33))), .35) * .62 + uSky * .3 + uSunCol * .05) * (1. - .3 * line) * (1. - .1 * sheet); c *= .25; shade = .8;
}
else if (kind == ${BAR}) { shade = .95; }
else if (kind == ${BEAM} || kind == ${SLIM}) { float flat2 = smoothstep(.4, .8, abs(n.z)); c *= mix(mix(.5, 1., u.y), 1., flat2) * (kind == ${BEAM} ? mix(1.12, 1.5, flat2) : 1.); shade = .95; if (uSunCol.r > 0.) { vec4 d = roofDay(vP); c *= d.rgb; shade *= d.w * mix(mix(.6, 1., u.y), 1.25, flat2) * (kind == ${BEAM} ? 1.2 : .9); } }
else if (kind == ${LAMP}) { float on = smoothstep(.02, .3, uFlood); c *= .9; add = vec3(1.5, 1.52, 1.4) * on * (uFlood > .5 ? 1.6 : .9) + c * uSky * .2; }
else if (kind == ${RACK}) { float grid = max(roofFold(u.x / .5, .06), roofFold(vP.y / .5, .06)); c *= mix(1., .55, grid); shade = .8; }
else if (kind == ${CLOCK}) { shade = .9; if (u.x < -.5) add = c * (uFlood > .5 ? .5 : .1); else { vec2 p = u; c *= .95 + .1 * noise(p * .7); } }
else if (kind == ${GUTTER}) { c *= .8 + .3 * step(.4, fract(u.x / .9)); }`
