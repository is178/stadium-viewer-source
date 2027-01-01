import { d, stadium } from './geometry.js'
import { mix, pairs } from './pen.js'
import { hang, home } from './fabric.js'
import { at, beneath, braces, corners, deckAt, facing, knees, lamps, loop, lowAt, mids, on, onScreen, ring, stands, walkway } from './roof.js'
import { EXTRA, letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { along } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const { roof } = stadium.shell, { axis_y: axis, half, corner: C, reach, rim: K, truss: T, beam: B, fold, masts: M, window: W, walk: P, lamps: L, screens: S, small: G } = roof
const sides = [-1, 1], range = (n, make = i => i) => Array.from({ length: n }, (_, i) => make(i)), sum = (p, q, k) => p.map((v, i) => mix(v, q[i], k)), up = ([x, y, z], v) => [x, y, z + v], f = v => v.toFixed(3)
const OWN = { deck: 90, bone: 91, zinc: 92, cover: 93, band: 94, view: 95, lamp: 96, clock: 97, floor: 98, stone: 99, dark: 100, sill: 101, beam: 102, small: 103, splice: 104, fan: 105, bar: 106 }

const HILLS = [[-35, 0.6], [-23.6, 1], [-21, 1.5], [-10, 3], [0, 3.7], [27, 8.2], [32, 9.3], [37, 8.2], [61, 7.4], [89, 4.4], [97, 5.9], [100, 6.5], [103, 5.5], [131, 5], [138, 5.5], [150, 3], [180, 1.5]]

const steel = [albedo(0x43474b, 1), OWN.beam], bone = [albedo(0x43474b, 1), OWN.bone], zinc = [albedo(0x8d959a, 1), OWN.zinc], dull = [albedo(0x7c868b, 1), OWN.bone], black = [albedo(0x24282b, 1), OWN.bone], white = [albedo(0xc4c9cc, 1), OWN.zinc], shy = [albedo(0x5f686d, 1), OWN.bone]
export const looks = {
  roof_edge_cover: [0x74808f, OWN.cover], roof_edge_gutter: [albedo(0x1a1d1f, 1), OWN.bone], roof_edge_arm: steel, roof_edge_corner_band: [albedo(0xa9b0b4, 1), OWN.band], roof_deck_metal: [albedo(0x242222, 1), OWN.deck], roof_deck_glass: [0xc3dad0, EXTRA.pane], roof_glass_bar: [albedo(0x52565a, 1), OWN.bar], roof_slope_back: [albedo(0x191c1f, 1), OWN.dark], roof_gap: [albedo(0x121518, 1), OWN.dark],
  roof_truss_ns: steel, roof_truss_mb: steel, roof_truss_fold: [albedo(0x585b5f, 1), OWN.beam], roof_mid_beam: steel, roof_purlin: [albedo(0x33383d, 1), OWN.beam], roof_back_beam: steel, roof_corner_hip: steel, roof_corner_rib: steel, roof_corner_purlin: steel, roof_slope_frame: bone,
  mast_ns_head: [albedo(0x77797a, 1), OWN.stone], mast_main: bone, mast_main_base: [albedo(0xa3a5a4, 1), OWN.stone], mast_back: [albedo(0x5a6063, 1), OWN.bone], mast_corner: bone, mast_corner_base: [albedo(0xa3a5a4, 1), OWN.stone], mast_corner_thin: [albedo(0x5b666d, 1), OWN.bone],
  roof_corner_view: [0xffffff, OWN.view], roof_corner_window: [albedo(0x20282d, 1), OWN.bone], roof_corner_beam: [albedo(0x4a5459, 1), OWN.beam], roof_corner_band: [0xd2d7da, OWN.band], roof_corner_sill: [albedo(0x414d5b, 1), OWN.sill], roof_walk_rail: [albedo(0xc0c8cd, 1), OWN.zinc], roof_walk_post: [albedo(0x7e888d, 1), OWN.zinc],
  lamp_face: [0xd9d8c8, OWN.lamp], screen_ne_case: [0x1b1f24, 0], screen_sw_case: [0x1b1f24, 0], screen_trim: [albedo(0x909aa3, 1), OWN.bone], screen_ne_board: [0x20262e, OWN.clock], screen_back: black, screen_base: black
}

export const head = `
vec2 roofPlace(vec2 p) { vec2 q = abs(vec2(p.x, p.y - ${f(axis)})); return vec2(q.x + q.y - ${f(C.sum)}, q.x - q.y - ${f((half.mb + reach.node) / 2 - (half.ns + reach.node - 21) / 2)}) * .70711; }
float roofGlass(vec2 p) {
  if (p.x > 0.) return 0.; vec2 q = abs(vec2(p.x, p.y - ${f(axis)})), c = roofPlace(p); if (q.y < ${f(half.ns)}) return smoothstep(${f(K.r - 1)}, ${f(K.r)}, q.x) * smoothstep(${f(reach.bend + 0.5)}, ${f(reach.bend - 0.5)}, q.x);
  return q.x < ${f(half.mb)} ? 0. : smoothstep(-.5, .5, c.x) * smoothstep(${f(C.fold + 0.5)}, ${f(C.fold - 0.5)}, c.x) * smoothstep(-.5, .5, c.y + ${f(C.hip)} * (1. - c.x / ${f(C.fold)}));
}
float roofDeep(vec2 p) { vec2 q = abs(vec2(p.x, p.y - ${f(axis)})); return max(max(q.x - ${f(K.r)}, q.y - ${f(K.r - 21)}), roofPlace(p).x); }
float roofSun(vec3 p) {
  if (uSun.z < .05) return 0.; vec2 q = p.xy + uSun.xy * (${f(K.top)} - p.z) / uSun.z; return max(smoothstep(.15, -.15, roofDeep(q)), roofGlass(q));
}
vec3 roofGlow(vec3 p, vec3 n) {
  float glass = roofGlass(p.xy), deep = clamp(roofDeep(p.xy) / 30., 0., 1.), face = max(dot(n.xy, inward(p.xy)), 0.), low = max(-n.z, 0.);
  float side = 1. - smoothstep(${f(half.ns - 1)}, ${f(half.ns + 1)}, abs(p.y - ${f(axis)}));
  float behind = 1. - smoothstep(.0, ${f(reach.end - reach.bend)}, abs(p.x + ${f(reach.bend)}));
  glass = max(glass, .72 * side * behind);
  float level = uSunCol.r > 0. ? .42 : uFlood < .2 ? .36 : uFlood < .6 ? .36 : uFlood < 1. ? .15 : .24;
  vec3 tint = uSunCol.r > 0. ? mix(vec3(1., .98, .98), vec3(.96, 1., 1.06), glass) : uFlood > .6 ? vec3(.95, 1., 1.03) : vec3(1.);
  float through = uSunCol.r > 0. ? 2.6 : mix(-.34, .7, smoothstep(.08, .86, uSky.g));
  return tint * level * (.32 + .7 * face + .45 * low) * mix(1.25, .6, deep) * (1. + glass * through);
}
float roofLines(float x, float wide) { float e = max(.001, fwidth(x)), w = abs(fract(x) - .5); return mix(1. - smoothstep(wide - e, wide + e, w), 2. * wide, smoothstep(.35, .9, e)); }
vec3 roofReflection(vec3 p, vec3 n) {
  vec3 ray = reflect(normalize(p - uEye), n);
  vec2 grass = abs(p.xy + ray.xy * p.z / max(.25, -ray.z)) - vec2(52.5, 34.);
  float below = smoothstep(.05, .6, -ray.z), field = 1. - smoothstep(-8., 10., max(grass.x, grass.y));
  float day = uSunCol.r > 0. ? 1. : 0.;
  vec3 tint = mix(vec3(1.17, .98, 1.06), vec3(1.04, 1.2, .84), field);
  return mix(vec3(1.), tint, below * (.26 + .6 * day)) * (1. + below * day * (.15 + .52 * field));
}`

const lit = 'add = c * roofGlow(vP, n); shade = 0.; sunny = 1.6 * roofSun(vP);', night = 'uFlood > .6'
export const kinds = `if (kind == ${EXTRA.pane} && vP.z > 23.) {
  vec3 ray = normalize(vP - uEye);
  float slant = 1. - clamp(-dot(ray, n), 0., 1.);
  float edge = roofLines(u.x / ${f(roof.glass.across)} + .5, ${f(roof.glass.gap / roof.glass.across)});
  vec3 sky = mix(uLow, uTop, smoothstep(.08, .77, ray.z));
  bool clear = uSunCol.r > 0.;
  paneAlpha = (clear ? .19 : .38) + .29 * slant;
  vec3 transmission = mix(vec3(.84, .97, .97), vec3(.45, .76, .67), slant);
  c = vec3(0.); shade = 0.; sunny = 0.;
  add = (clear ? sky : mix(sky, uCloud.rgb, min(1., uCloud.a)) * .43) * transmission * (1. - .13 * edge);
}
else if (kind == ${OWN.bar}) {
  vec3 ray = reflect(normalize(vP - uEye), n);
  float side = smoothstep(.04, .5, ray.z);
  c *= vec3(.69, .79, .77);
  ${lit}
  if (uSunCol.r > 0.) add += mix(uLow, uTop, side * .65) * (.065 + .23 * side);
  else add *= .58 + .26 * side;
}
else if (kind == ${OWN.deck}) {
  float x = u.x / ${f(roof.deck.rib)}, trough = roofLines(x, .24), bevel = roofLines(x + .28, .055);
  float rib = roofLines(x - .26, .023);
  c *= (.97 + .13 * noise(vP.xy * .35)) * (1.17 - 1.02 * trough + .64 * bevel + .24 * rib);
  c *= roofReflection(vP, n); ${lit}
}
else if (kind == ${OWN.beam}) {
  float web = smoothstep(.01, .06, u.y) * (1. - smoothstep(.94, .99, u.y));
  float gap = min(u.y, 1. - u.y), occlusion = mix(.31, .87, smoothstep(.0, .38, gap));
  float gain = u.y < -.5 ? .56 : u.y > 1.5 ? 1.66 : mix(1.15, occlusion, web);
  vec3 view = normalize(uEye - vP);
  c *= gain * mix(vec3(1.), roofReflection(vP, n), .5); ${lit}
  add *= 1. + .65 * pow(1. - clamp(dot(view, n), 0., 1.), 3.);
}
else if (kind == ${OWN.splice}) {
  vec2 grid = u * vec2(6., 3.), delta = fract(grid) - .5;
  float aa = max(.02, length(fwidth(grid))), r = length(delta);
  float bolt = (1. - smoothstep(.19 - aa, .19 + aa, r)) * (1. - smoothstep(.35, .95, aa));
  c *= mix(1., .22 + .76 * smoothstep(.02, .18, delta.y), bolt) * (.52 + .48 * smoothstep(0., .065, min(min(u.x, 1. - u.x), min(u.y, 1. - u.y))));
  ${lit}
}
else if (kind == ${OWN.fan}) {
  float r = length(u - .5), e = max(.002, length(fwidth(u))), vent = 1. - smoothstep(.425 - e, .425 + e, r);
  c *= mix(1., mix(.52, .11 + .21 * roofLines(r * 19., .18), smoothstep(.07, .11, r)), vent);
  ${lit}
}
else if (kind == ${OWN.bone}) { ${lit} }
else if (kind == ${OWN.zinc}) { ${lit} add *= (.8 + .35 * noise(vP.xy * .7 + vP.z)) * (n.z < -.5 ? .45 : 1.) * (1. - .72 * roofGlass(vP.xy)); }
else if (kind == ${OWN.dark}) { float w = roofLines(u.x / ${f(roof.deck.rib)}, .25); c *= mix(1.15, .7, w); ${lit} sunny = 0.; }
else if (kind == ${OWN.cover}) {
  c *= (1. - .5 * band(fract(u.x / ${f(K.joint)}) - .5, .012)) * (.97 + .06 * hash(vec2(floor(u.x / ${f(K.joint)} + .5), 3.))); float tilt = smoothstep(0., ${f(K.tall)}, u.y);
  add = c * (${night} ? vec3(.022, .024, .026) : mix(uSky, vec3(dot(uSky, vec3(.33))), .45) * (uSunCol.r > 0. ? .32 : .3) * mix(.6, 1.1, tilt)); shade = 0.; sunny = 1.25 * (n.z < -.5 ? 0. : 1.);
}
else if (kind == ${OWN.band}) {
  if (vP.z > 22.) { float rib = roofLines(u.x / ${f(K.band.rib)}, .06), edge = max(smoothstep(.14, .1, u.y), smoothstep(.86, .9, u.y)); c *= mix(.4, .8, max(rib, edge)); ${lit} }
  else { float bar = u.y < .15 || u.y > .85 ? 0. : roofLines(u.y * 3. + .5, .05); add = c * (dot(uLow, vec3(.33)) * .5 + (${night} ? .045 : 0.)) * mix(1., .35, bar) * (.85 + .3 * noise(vec2(u.x * .4, floor(u.y * 3.)))); shade = 0.; }
  sunny = 0.;
}
else if (kind == ${OWN.view}) {
  vec3 w = normalize(vP - uEye), low = vec3(dot(uLow, vec3(.33))); float a = degrees(atan(w.y, w.x)), e = degrees(asin(w.z)), ridge = ${f(HILLS[0][1])}; ${pairs(HILLS).map(([[a, v], [b, h]]) => `ridge = mix(ridge, ${f(h)}, clamp((a - ${f(a)}) / ${f(b - a)}, 0., 1.));`).join(' ')}
  float tree = smoothstep(.3, .72, fbm(vec2(a * 1.6, e * 2.6))), haze = mix(mix(.8, .12, smoothstep(5., 20., a)), .5, smoothstep(65., 90., a)); vec3 sky = mix(uLow, low, .55) * 1.25, land = mix(mix(vec3(.05, .08, .035), vec3(.3, .37, .17), tree), vec3(.6, .72, .84), haze); ridge += .3 * (noise(vec2(a * 3., 1.)) - .5);
  if (a < -30. || a > 165.) { float lot = floor(a / 1.3); ridge = .7 + 1.5 * hash(vec2(lot, 7.)) * step(.4, hash(vec2(lot, 9.))); land = mix(vec3(.4, .42, .44), vec3(.8), hash(vec2(lot, 3.))) * (1. - .25 * step(.55, fract(e * 5.)) * step(.35, fract(a * 2.3))); }
  c = vec3(0.); add = mix(sky, land * low * 1.1, smoothstep(.06, -.06, e - ridge)); shade = 0.; sunny = 0.;
}
else if (kind == ${OWN.lamp}) { float on = smoothstep(.02, .3, uFlood); c *= .75 + .3 * roofLines(u.x * 4., .4); add = mix(c * uBounce * 2.6, vec3(2.4, 2.45, 2.3) * (${night} ? 1. : .8), on); shade = 0.; sunny = 0.; }
else if (kind == ${OWN.small}) {
  vec2 d = abs(u * 2. - 1.);
  float bulb = 1. - smoothstep(.7, .88, max(d.x, d.y));
  add = mix(c * roofGlow(vP, n), ${night} ? vec3(1.9, 1.95, 1.9) : c * uBounce * 1.8, bulb); shade = 0.; sunny = 0.;
}
else if (kind == ${OWN.clock}) {
  if (u.x < -1.5) add = vec3(1.1, .5, .04) * (${night} ? .8 : .55); else if (u.x < 0.) add = c * (${night} ? vec3(.55) : uSky * .55 + uBounce); else { c *= .95 + .1 * noise(u * .7); add = c * (${night} ? vec3(.12) : uSky * .5); } shade = .3; sunny = 0.;
}
else if (kind == ${OWN.floor}) { float mesh_ = max(roofLines(u.x / .1, .1), roofLines(u.y / .1, .1)); c *= .75 + .5 * mesh_; ${lit} add *= n.z < -.5 ? .5 : 1.; }
else if (kind == ${OWN.stone}) { c *= .86 + .28 * fbm(vec2(vP.x + vP.y, vP.z) * 1.4); ${lit} }
else if (kind == ${OWN.sill}) { c *= mix(1.15, .6, roofLines(u.x / .2, .22)); ${lit} sunny = 0.; }`

const line = (mesh, points, w, look, h = w) => { for (const [p, q] of pairs(points)) mesh.beam(p, q, w, ...look, h) }
const lift = (points, v) => points.map(p => up(p, v)), closed = points => [...points, points[0]]
const cage = (mesh, put, us, zs, bs, w, look) => {
  for (const u of us) for (const b of [bs[0], bs.at(-1)]) mesh.beam(put(u, zs[0], b), put(u, zs.at(-1), b), w, ...look)
  for (const z of zs) { for (const b of [bs[0], bs.at(-1)]) mesh.beam(put(us[0], z, b), put(us.at(-1), z, b), w, ...look); for (const u of [us[0], us.at(-1)]) mesh.beam(put(u, z, bs[0]), put(u, z, bs.at(-1)), w, ...look) }
}
const byStand = (k, t, r) => (u, z, b = 0) => on(k, t + u, r + b, z), byCorner = (key, s, d) => (u, z, b = 0) => at(corners[key], s + u, d + b, z)
const crate = (mesh, put, [w, deep, tall], z, look, turn = 0) => { const o = put(0, z), [x, y] = [put(1, z), put(0, z, 1)].map(p => p.map((v, i) => v - o[i])), [c, s] = [Math.cos(turn), Math.sin(turn)], a = x.map((v, i) => v * c + y[i] * s), b = x.map((v, i) => -v * s + y[i] * c); mesh.box(o, a.map(v => v * w / 2), b.map(v => v * deep / 2), [0, 0, tall / 2], ...look) }
const ladder = (mesh, p, q, wide, look, step, rung = 0.06) => {
  const v = q.map((c, i) => c - p[i]), l = Math.hypot(v[0], v[1]), side = [-v[1] / l * wide / 2, v[0] / l * wide / 2, 0], edge = s => [p, q].map(e => e.map((c, i) => c + side[i] * s)), [a, b] = [edge(-1), edge(1)], n = Math.max(1, Math.round(l / step))
  for (const [m, e] of [a, b]) mesh.beam(m, e, 0.08, ...look, 0.18); const run = v.map(c => c / l * rung / 2)
  for (let i = 0; i <= n; i++) { const [m, e] = [a, b].map(s => sum(...s, i / n)), go = (o, k) => o.map((c, j) => c + run[j] * k); mesh.quad(go(m, -1), go(e, -1), go(e, 1), go(m, 1), ...look) }
}

const bodies = pick => ({ mesh }) => {
  for (const one of lamps.filter(({ row }) => pick(row))) {
    const { w, r, u } = facing(one), [wide, tall, deep] = L.size, go = (a, b, c) => one.at.map((v, i) => v + r[i] * a + u[i] * b + w[i] * c), half = (v, k) => v.map(c => c * k / 2)
    mesh.box(go(0, 0, -deep / 2), half(r, wide), half(u, tall), half(w, deep - 0.02), ...black); mesh.tube(go(0, 0, -deep), go(0, 0, -deep - 0.12), 0.16, ...dull, 7)
    const foot = go(0, 0, -deep / 2); mesh.beam([foot[0], foot[1], foot[2] - tall / 2 - 0.28], foot, 0.07, ...dull)
  }
}
const strokes = (mesh, put) => {
  const stroke = ([x0, z0], [x1, z1], wide, mark = -1, colour = 0xe6ecf0, near = 0) => { const [dx, dz] = [x1 - x0, z1 - z0], l = Math.hypot(dx, dz), [a, b] = [-dz / l * wide / 2, dx / l * wide / 2]; mesh.quad(put(x0 - a, z0 - b, near), put(x1 - a, z1 - b, near), put(x1 + a, z1 + b, near), put(x0 + a, z0 + b, near), colour, OWN.clock, [mark, 0, mark, 0, mark, 1, mark, 1]) }
  return { stroke, spoke: ([x, z], turn, from, to, wide) => { const [c, s] = [Math.sin(turn * Math.PI * 2), Math.cos(turn * Math.PI * 2)]; stroke([x + c * from, z + s * from], [x + c * to, z + s * to], wide) } }
}
const { clock, z: [z0, z1] } = S.ne, face = (u, z, near = 0) => onScreen.ne.put(u - clock, z, -0.05 - near), middle = clock / 2, dial = { top: z1 - 1.35, low: z1 - 3.65, digit: z1 - 5.55 }
const SEGMENTS = [[0, 1, 1, 1], [1, 1, 1, 0.5], [1, 0.5, 1, 0], [0, 0, 1, 0], [0, 0, 0, 0.5], [0, 0.5, 0, 1], [0, 0.5, 1, 0.5]]
const speaker = (mesh, put, turn = 0) => { const [w, deep, tall] = G.speakers.size; crate(mesh, put, [w, deep, tall], G.speakers.z, black, turn); mesh.beam(put(0, G.speakers.z + tall / 2), beneath(put(0, 0), 0.2), 0.06, ...dull) }
const [inner, outer, high] = [walkway.inner, walkway.outer, walkway.high], tray = ring(P.tray.r, P.tray.d, P.tray.z)

export const pieces = {
  roof_splice({ mesh }) {
    const plate = (put, a, b) => {
      const corners = depth => [put(a, -1, depth), put(b, -1, depth), put(b, 1, depth), put(a, 1, depth)]
      const top = corners(T.flange), base = corners(0)
      mesh.quad(...top, albedo(0x565c61, 1), OWN.splice)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        mesh.quad(base[i], base[j], top[j], top[i], ...bone)
      }
    }
    const half = T.lower.tall * Math.hypot(1, T.lower.slope) / 2
    for (const [k, { line, nodes }] of Object.entries(stands)) for (const t of line) {
      for (const side of sides) {
        for (const r of nodes) {
          const z = deckAt(...on(k, t, r)) - T.upper.tall
          plate((h, s, d) => on(k, t + side * d, r + s * (T.web / 2 - T.flange), z - h), 0.04, 0.48)
        }
        for (const i of [2, 5]) {
          const r = (nodes[i] + nodes[i + 1]) / 2
          plate((u, s, d) => on(k, t + side * d, u, lowAt(u) + s * (half - T.flange)), r - .31, r + .31)
          plate((u, s, d) => on(k, t + s * T.lower.wide / 2, u, lowAt(u) + side * (half + d)), r - .31, r + .31)
        }
      }
    }
  },
  roof_edge_loop({ mesh }) {
    const { long, side, size } = roof.loops, spots = [...sides.flatMap(e => [['m', e * long], ['b', e * long], ['n', e * side], ['s', e * side]])]
    for (const [k, t] of spots) for (const u of [-0.12, 0, 0.12]) { const ringed = range(15, i => { const a = i / 14 * Math.PI * 2; return on(k, t + u, K.r + 0.35 + Math.cos(a) * size / 2, K.top - 0.35 + Math.sin(a) * size / 2) }); for (const [p, q] of pairs(ringed)) mesh.pipes.add(p, q, 0.03, 0x14171a); mesh.beam(on(k, t + u, K.r + 0.6, K.top - 1), on(k, t + u, P.r[0], P.high), 0.04, ...black) }
  },
  roof_brace({ mesh }) {
    for (const [p, q] of braces) mesh.tube(p, q, B.brace, ...bone, 6)
    const plate = p => { const [x, y, z] = p, z2 = z - B.brace, w = B.plate / 2; mesh.quad([x - w, y, z2], [x, y - w, z2], [x + w, y, z2], [x, y + w, z2], ...black) }
    for (const [k, { line: list, nodes }] of Object.entries(stands)) {
      for (const [i, r] of nodes.entries()) for (const t of i % 2 ? list : mids(list)) plate(beneath(on(k, t, r), B.purlin / 2))
      const r = mix(reach.bend, reach.end, B.slope.rows[1])
      for (const t of mids(list)) {
        const p = (a, b) => beneath(on(k, t + B.plate / 2 * a, r + B.plate / 2 * b), B.slope.depth + B.brace + T.flange)
        mesh.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), ...bone)
      }
    }
  },
  roof_knee({ mesh }) { for (const [p, q] of knees) mesh.tube(p, q, B.knee, ...bone, 5) },
  roof_corner_band_strut({ mesh }) { const n = Math.floor(W.reach / W.post); for (const q of Object.values(corners)) for (let i = -n; i < n; i++) { const [p, e] = [i, i + 1].map(k => at(q, (k + (k > i ? -0.12 : 0.12)) * W.post, W.d - 0.15, W.band[k % 2 ? 0 : 1])); mesh.beam(p, e, 0.12, ...bone) } },
  roof_corner_tray({ mesh }) { for (const q of Object.values(corners)) ladder(mesh, at(q, -W.reach + 2, W.d - 0.75, W.band[0]), at(q, W.reach - 2, W.d - 0.75, W.band[0]), 0.4, dull, 0.3, 0.04) },
  roof_walk_floor({ mesh }) {
    for (const [i, [p, q]] of loop(inner).entries()) { const [a, b] = loop(outer)[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 1.1); mesh.quad(up(p, 0.02), up(q, 0.02), up(b, 0.02), up(a, 0.02), albedo(0x4a5357, 1), OWN.floor, [0, 0, l, 0, l, 1, 0, 1]); for (let k = 0; k <= n; k++) mesh.beam(sum(p, q, k / n), sum(a, b, k / n), 0.1, ...zinc, 0.12) }
  },
  roof_walk_handrail({ mesh }) { for (const side of [inner, outer]) { line(mesh, closed(lift(side, P.rail + 0.1)), 0.05, shy); line(mesh, closed(lift(side, 0.65)), 0.035, shy); for (const p of along(closed(side), 1)) mesh.beam(p, up(p, P.rail + 0.1), 0.045, ...shy) } },
  roof_walk_tray({ mesh }) { for (const [p, q] of loop(tray)) { ladder(mesh, p, q, P.tray.wide, dull, 0.45, 0.05); for (const e of [-0.1, 0.05]) mesh.beam(up(p, 0.06 + e / 4), up(q, 0.06 + e / 4), 0.05, ...black) } },
  roof_walk_cross({ mesh }) {
    const { at: list, end, z, slope } = P.cross, start = P.r[1], floor = (k, t, r, v = 0) => on(k, t, r, z - slope * (r - start) + v)
    for (const [k, t] of list) {
      ladder(mesh, floor(k, t, start), floor(k, t, end), 1, dull, 1.1); ladder(mesh, floor(k, t, start, 1), floor(k, t, end, 1), 0.45, dull, 0.45, 0.05)
      for (const e of [-0.5, 0.5]) { for (const v of [0.55, P.rail]) mesh.beam(floor(k, t + e, start, v), floor(k, t + e, end, v), 0.05, ...dull); for (const r of stands[k].nodes.filter(r => r > start && r < end)) mesh.beam(floor(k, t + e, r), beneath(on(k, t + e, r), 0.2), 0.08, ...dull) }
    }
  },
  roof_walk_back({ mesh }) { const { x, y, z } = P.back; cage(mesh, (u, h, b) => [u, y + b, h], [x[0], (x[0] + x[1]) / 2, x[1]], [z[0], (z[0] + z[1]) / 2, z[1]], [0, 1], 0.09, zinc); ladder(mesh, [x[0], y + 0.5, z[0]], [x[1], y + 0.5, z[0]], 1, dull, 1.1); for (const u of [...x, 0]) mesh.beam([u, y, z[1]], beneath([u, y], 0.2), 0.08, ...dull) },
  roof_flag({ mesh }) {
    const { y, z, flags: { x, size: [width, height], drop } } = P.back
    for (const [i, centre] of x.entries()) {
      const top = offset => [centre + offset, y + 0.5, z[0] - drop]
      const rod = (a, b, thick) => mesh.beam(a, b, thick, 0x757b80, KIND.cloth)
      for (const s of sides) rod([centre + s * width / 3, y, z[0]], top(s * width / 3), 0.02)
      rod(top(-width / 2 - 0.08), top(width / 2 + 0.08), 0.045)
      hang(mesh, top(-width / 2), top(width / 2), height, [0xc6d1e0, 0xeebc22, 0xf0eee1, home][i])
    }
  },
  roof_walk_ramp({ mesh }) {
    const { s, d: deep, z } = P.ramp; for (const q of Object.values(corners)) { const [p, e] = [0, 1].map(i => at(q, s[i], deep[i], z[i])); ladder(mesh, p, e, 1, zinc, 1.1, 0.12); const side = v => { const [a, b] = [e[0] - p[0], e[1] - p[1]], l = Math.hypot(a, b); return [-b / l * v, a / l * v, 0] }; for (const v of [-0.5, 0.5]) { const [a, b] = [p, e].map(c => c.map((x, i) => x + side(v)[i])); mesh.beam(up(a, 1.1), up(b, 1.1), 0.06, ...zinc); for (const k of range(9, i => i / 8)) mesh.beam(sum(a, b, k), up(sum(a, b, k), 1.1), 0.05, ...zinc) } }
  },
  lamp_main: bodies(row => row === 'main'), lamp_back: bodies(row => row === 'back'), lamp_corner: bodies(row => row in corners),
  lamp_panel({ mesh }) { const { wide, tall, r, z } = G.panel; for (const k of ['m', 'b']) for (const t of mids(T.mb.slice(1, -1))) crate(mesh, byStand(k, t, r), [wide, 0.2, tall], z + tall / 2, dull) },
  lamp_cage({ mesh }) {
    const { d: deep, s: [a, b], z, deep: wide } = L.cage, us = range(5, i => mix(a, b, i / 4))
    for (const key of Object.keys(corners)) { const put = byCorner(key, 0, deep - wide / 2); cage(mesh, put, us, z, [0, wide], 0.12, zinc); for (const u of us) for (const e of [0, wide]) { const p = put(u, z.at(-1), e); mesh.beam(p, beneath(p, 0.2), 0.12, ...dull) } mesh.quad(put(a, z[0], 0), put(b, z[0], 0), put(b, z[0], wide), put(a, z[0], wide), albedo(0x596266, 1), OWN.floor, [0, 0, b - a, 0, b - a, wide, 0, wide]) }
  },
  lamp_small({ mesh }) {
    const { ns, back, corner, size } = G.lamps
    const fit = (put, z, base) => {
      const face = (i, j) => put(i * size / 2, z + j * size / 2, -size * .36)
      mesh.beam(base, put(0, z, .04), .045, ...dull)
      crate(mesh, put, [size, size * .6, size], z, shy)
      mesh.quad(face(-1, -1), face(1, -1), face(1, 1), face(-1, 1), 0xd8dcdc, OWN.small)
    }
    for (const k of ['n', 's']) for (const t of ns.t) fit(byStand(k, t, ns.r), ns.z, on(k, t, B.back.r, B.back.z))
    for (const t of T.mb) fit(byStand('b', t + .5, back.r), back.z, [t, M.back.y, back.z])
    for (const [key, q] of Object.entries(corners)) for (const s of corner.s) fit(byCorner(key, s, corner.d), corner.z, at(q, s, W.d, corner.z))
  },
  roof_hanger_front({ mesh }) { const { x, y, z, wide, deep } = roof.hangers.front; for (const [i, u] of x.entries()) { const put = (a, h, b) => [u + a, y - b, h]; cage(mesh, put, [-wide / 2, wide / 2], [z[0]], [0, deep], 0.12, zinc); for (const a of sides) for (const b of [0, deep]) mesh.beam(put(a * wide / 2, z[0], b), put(a * wide / 2, z[1], b), 0.12, ...zinc); mesh.beam(put(-wide / 2, z[0], deep), put(wide / 2, z[1], deep), 0.06, ...zinc); mesh.beam(put(wide / 2, z[0], deep), put(-wide / 2, z[1], deep), 0.06, ...zinc); if (i < 3) for (const a of [-0.5, 0, 0.5]) mesh.beam(put(a, z[0], 0), put(a, z[0] + 0.9, 0), 0.07, ...zinc) } },
  roof_speaker_hanger({ mesh }) { const { x, y, z } = roof.hangers.front, { at: i, size } = G.speakers.hanger; crate(mesh, (u, h, b = 0) => [x[i] + u, y + 0.5 - b, h], size, z[0] + 0.6, black) },
  roof_hanger_rear({ mesh }) {
    const { at: list, r, low, wide, deep } = roof.hangers.rear
    for (const [k, t] of list) {
      const spot = (e, i, z = low) => on(k, t + e * wide / 2, r + i * deep / 3, z), top = (e, i) => beneath(spot(e, i), 0.3)
      for (const i of range(4)) { for (const e of i ? sides : [-1, -0.35, 1]) mesh.beam(spot(e, i), top(e, i), i ? 0.08 : 0.13, ...(i ? bone : zinc)); mesh.beam(spot(-1, i), spot(1, i), i ? 0.08 : 0.14, ...(i ? bone : zinc)) }
      for (const e of sides) for (const v of [0, 1.1]) mesh.beam(spot(e, 0, low + v), spot(e, 3, low + v), 0.08, ...bone)
    }
  },
  roof_speaker_edge({ mesh }) { for (const [k, t] of G.speakers.edge) for (const e of sides) speaker(mesh, byStand(k, t + e * 0.35, G.speakers.r), e * 0.45) },
  roof_speaker_corner({ mesh }) { for (const key of G.speakers.corner.on) for (const s of G.speakers.corner.s) speaker(mesh, byCorner(key, s, G.speakers.corner.d)) },
  roof_speaker_column({ mesh }) { const { x, z, size } = G.speakers.column; for (const t of T.mb.filter(t => Math.abs(t) <= x)) for (const e of sides) crate(mesh, (u, h, b = 0) => [t + e * 0.52 + u, M.main.y + 0.35 - b, h], size, z, black, e * 0.7) },
  roof_array({ mesh }) { const { at: spots, r, z, wide, tall } = G.arrays; for (const [k, t] of spots) for (const e of sides) { const put = byStand(k, t + e * wide / 4, r); for (const o of [-0.22, 0.22]) crate(mesh, (u, h, b = 0) => put(u + o, h, b), [0.3, 0.12, tall], z, white, e * 0.5); mesh.beam(put(0, z - tall / 2 - 0.6, 0.1), put(0, z, 0.1), 0.07, ...dull) } },
  roof_box_end({ mesh }) { const { end: list, tall, r, z } = G.boxes; for (const k of ['m', 'b']) for (const e of sides) for (const [t, wide] of list) crate(mesh, byStand(k, e * t, r), [wide, 0.4, tall], z + tall / 2, dull) },
  roof_box_ns({ mesh }) { const { north, south, side, ns_z: z } = G.boxes; for (const [k, list] of [['n', north], ['s', south]]) for (const [i, y] of list.entries()) crate(mesh, byStand(k, y - axis, P.top.r), [side * (i % 2 ? 0.7 : 1.1), 0.3, side], z + side / 2, white) },
  roof_camera_dome({ mesh }) { const { size, tall, z } = G.domes; for (const p of [...Object.keys(stands).map(k => on(k, 0, P.r[0], z)), ...Object.values(corners).map(q => at(q, 0, P.d[0], z))]) { mesh.tube(p, up(p, -tall * 0.55), size / 2, ...white, 8); mesh.tube(up(p, -tall * 0.55), up(p, -tall * 0.85), size * 0.4, ...black, 8) } },
  roof_camera_screen({ mesh }) { const { from_right: gap, tall } = G.screen_camera; for (const key of ['ne', 'sw']) { const { wide, put } = onScreen[key], base = S[key].z[1] + S.rim, spot = (u, z, b = 0) => put(wide - gap + u, z, 0.2 + b); crate(mesh, spot, [0.5, 0.3, 0.1], base + 0.05, white); crate(mesh, spot, [0.18, 0.4, 0.16], base + tall - 0.08, dull) } },
  roof_plate_main({ mesh }) { const { at: [t, r], z, side } = G.plate, w = side * 0.707, spot = (e, h) => on('m', t + 0.2, r + e, z + h); mesh.quad(spot(-w, 0), spot(0, -w), spot(w, 0), spot(0, w), ...white) },
  roof_pipe({ mesh }) { for (const t of T.mb.filter(t => Math.abs(t) < half.ns + 1)) for (const [o, w, look] of [[0.3, 0.045, zinc], [0.42, 0.025, dull], [0.48, 0.025, dull]]) { const low = r => on('m', t + o, r, lowAt(r) - T.lower.tall / 2 - 0.05), foot = axis - M.main.y + 21; mesh.tube(low(stands.m.nodes[0] + 1), low(foot), w, ...look, 5); mesh.tube(low(foot), up([...low(foot).slice(0, 2), 0], M.main.floor + 3), w, ...look, 5) } },
  roof_ac_unit({ mesh }) {
    const { y, z, large, small, tall, low } = G.coolers, paint = albedo(0x868b8e, 1)
    const unit = (x, [w, deep, h]) => mesh.box([x, y, z + h / 2], [w / 2, 0, 0], [0, deep / 2, 0], [0, 0, h / 2], paint, OWN.bone)
    const fan = (x, h) => {
      const p = (a, b) => [x + a * .27, y - .216, z + h + b * .27]
      mesh.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), paint, OWN.fan)
    }
    for (const x of large) { unit(x, [0.9, 0.4, 1.3]); fan(x, 0.36); fan(x, 0.92) } for (const x of small) { unit(x, [0.9, 0.4, 0.6]); fan(x, 0.3) } for (const x of tall) unit(x, [0.7, 0.4, 1.6]); for (const x of low) unit(x, [2, 0.4, 0.4])
  },
  roof_north_frame({ mesh }) { const { r, wide, tall, z, stage } = G.north_frame, put = byStand('n', 0, r); for (const e of [-1, 0, 1]) mesh.beam(put(e * wide / 2, z), put(e * wide / 2, z + tall), 0.09, ...white); for (const h of [0, 0.5, 1]) mesh.beam(put(-wide / 2, z + h * tall), put(wide / 2, z + h * tall), 0.09, ...white); for (const h of [0.45, 0.9]) mesh.beam(put(-stage / 2, z + h, -0.4), put(stage / 2, z + h, -0.4), 0.05, ...white); for (const e of range(6, i => i / 5 - 0.5)) mesh.beam(put(e * stage, z, -0.4), put(e * stage, z + 0.9, -0.4), 0.05, ...white) },
  screen_ne_clock({ mesh }) { const { spoke } = strokes(mesh, face), o = [middle, dial.top]; for (let i = 0; i < 12; i++) spoke(o, i / 12, 0.72, 1, 0.09); spoke(o, 0.31, -0.15, 0.62, 0.1); spoke(o, 0.05, -0.15, 0.9, 0.07) },
  screen_ne_clock45({ mesh }) {
    const { stroke, spoke } = strokes(mesh, face), o = [middle, dial.low], on = i => { const a = i / 40 * Math.PI * 2; return [o[0] + Math.sin(a) * 0.92, o[1] + Math.cos(a) * 0.92] }
    for (let i = 0; i <= 45; i++) spoke(o, i / 60, i % 5 ? 0.84 : 0.7, 0.98, i % 5 ? 0.035 : 0.06); for (let i = 0; i < 30; i++) stroke(on(i), on(i + 1), 0.04); spoke(o, 0, 0, 0.9, 0.06); letters(mesh, '45', [[-1.2, 0.3], [-0.5, 0.3], [-0.5, 0.85], [-1.2, 0.85]].map(([x, z]) => face(o[0] + x, o[1] + z)), 0x20262e)
  },
  screen_ne_digital({ mesh }) { const { stroke } = strokes(mesh, face); stroke([middle - 0.85, dial.digit], [middle + 0.85, dial.digit], 0.64, -1, 0x0c0e11); for (const x of [-0.72, -0.02, 0.4]) for (const [a, b, c, e] of SEGMENTS.slice(0, 6)) stroke([middle + x + a * 0.28, dial.digit - 0.2 + b * 0.4], [middle + x + c * 0.28, dial.digit - 0.2 + e * 0.4], 0.06, -2, 0xffa030, 0.04); for (const z of [-0.1, 0.1]) stroke([middle - 0.25, dial.digit + z], [middle - 0.18, dial.digit + z], 0.07, -2, 0xffa030, 0.04) },
  screen_back_rail({ mesh }) {
    for (const key of ['ne', 'sw']) {
      const { wide, put } = onScreen[key], left = -S[key].clock, [deep, rear] = S.deep, back = 0.35 + deep + rear, [low, top] = S[key].z, ends = [left + 0.6, wide - 0.6]
      for (const z of [low + 0.1, (low + top) / 2]) { for (const h of [0.55, 1.1]) mesh.beam(put(ends[0], z + h, back), put(ends[1], z + h, back), 0.05, ...zinc); for (const u of range(Math.round((ends[1] - ends[0]) / 0.5) + 1, i => mix(...ends, i / Math.round((ends[1] - ends[0]) / 0.5)))) mesh.beam(put(u, z, back), put(u, z + 1.1, back), 0.03, ...zinc) }
      const n = key === 'ne' ? 5 : 4; for (const i of range(n)) { const [a, b] = [i, i + 1].map(k => mix(...ends, k / n)); mesh.beam(put(a, low, 0.35 + deep), put(b, top - 0.4, 0.35 + deep), 0.08, ...black); mesh.beam(put(b, low, 0.35 + deep), put(a, top - 0.4, 0.35 + deep), 0.08, ...black) }
      for (const u of [mix(...ends, 0.35), mix(...ends, 0.62)]) crate(mesh, (a, z, b = 0) => put(u + a, z, 0.75 + b), [0.8, 0.3, 1.6], low + 0.95, [albedo(0xcfc8b2, 1), OWN.bone])
    }
  }
}
