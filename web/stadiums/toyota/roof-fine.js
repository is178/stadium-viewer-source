import { mix, pairs } from './pen.js'
import { between, bridgeRails, follow, gridLamps, lamps, mastAt, roof, skin, spread, walkways } from './roof.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const OWN = { deck: 90, bone: 91, mast: 92, cloth: 93, skirt: 94, fascia: 95, lamp: 96, eave: 97, clock: 98, lattice: 99, board: 100, open: 101, first: 102 }
const bone = (hex, light = 0.8) => [albedo(hex, light), OWN.bone], open = hex => [albedo(hex, 0.8), OWN.open], plain = (hex, light = 1.3) => [albedo(hex, light), KIND.plain], lamp = hex => [albedo(hex, 0.9), OWN.lamp]
export const looks = {
  roof_deck: [albedo(0x655d51, 0.8), OWN.deck], roof_grid: bone(0x1f2023), roof_eave: [albedo(0x3c4046, 0.8), OWN.eave], roof_back_edge: bone(0x2b2e2d), roof_mast_ring: bone(0x303236),
  roof_truss_top: bone(0x84898f, 0.4), roof_truss_low: bone(0x8f959c, 0.4), roof_truss_web: bone(0x868b92, 0.4), roof_truss_back: bone(0x80858b, 0.4), roof_truss_tip: bone(0x9a9fa5, 0.45), roof_second_chord: bone(0x6f747a, 0.45),
  roof_fascia: [albedo(0xe3e8ee, 1.5), OWN.fascia], roof_rail: open(0xc3cad1), roof_rail_post: bone(0x8a9097),
  roof_keel: bone(0x3c3e42), roof_keel_web: bone(0x3a3c40), roof_back_strut: bone(0x292a2c), roof_back_post: bone(0x292a2c), roof_corner_post: bone(0x34363a),
  roof_catwalk_front: bone(0x7b7f84), roof_catwalk_back: bone(0x35373a), roof_catwalk_lamp: bone(0x35373a), roof_box: bone(0xb4b8bb), roof_speaker: bone(0x232426), roof_black_hanger: bone(0x1b1c1e),
  mast_pillar: [albedo(0x8b9096, 1.1), OWN.mast], mast_spire: [albedo(0xa9afb5, 1.1), OWN.mast], mast_collar: [albedo(0x8b9096, 1.1), OWN.mast], mast_cable: open(0x8f9396), mast_stay: open(0x1b1c1e), mast_beam: open(0x28292b), mast_foot: [albedo(0xa9aaa8, 1.3), KIND.concrete], side_corner_link: open(0x8b8d8d),
  roof_fold_skirt: [albedo(0xe2e0da, 1.45), OWN.skirt], roof_fold_top: plain(0xe2dfd6, 1.6), roof_fold_wave: [albedo(0x9d9585, 1), OWN.cloth], roof_fold_first: [albedo(0xcfcbbf, 1), OWN.first], roof_fold_lid: bone(0x121314),
  roof_fold_arm: [albedo(0x222427, 0.8), OWN.lattice], roof_fold_plate: bone(0x44474b), roof_fold_bogie: open(0x2a2c2f), roof_north_truss: bone(0x565b60), roof_north_girder: bone(0x4e5257), roof_north_winch: bone(0x2e3033),
  lamp_front: lamp(0xe4e6e7), lamp_front_cluster: lamp(0xe4e6e7), lamp_back: lamp(0xc4c6c7), lamp_back_small: lamp(0xc4c6c7), lamp_corner: lamp(0x6a6c6e), lamp_rear: lamp(0x8a8c8e), lamp_rim: plain(0x242527),
  screen_north_panel: [albedo(0xdcdedf, 1.4), OWN.board], screen_north_clock: [albedo(0xeceded, 1.4), OWN.clock], screen_north_digit: plain(0x141517), screen_north_frame: plain(0xcfd1d2, 1.4), screen_north_back: [albedo(0xb4b9bc, 0.5), OWN.board], screen_north_walk: plain(0x9a9fa3, 0.35), screen_north_shelf: plain(0x27282b), screen_north_leg: plain(0x74777a), screen_north_brace: plain(0x74777a),
  screen_south_frame: plain(0xc9cbcc, 1.4), screen_south_shelf: plain(0x8e9091), screen_south_wall: [albedo(0xdfe2e5, 1.6), OWN.board], wall_screen_back: [albedo(0xdfe2e5, 1.6), OWN.board]
}

const f = v => v.toFixed(2), [edge0, edgeGap] = [8.5, 17]
export const head = `
const float ROOF_EDGE[7] = float[7](${spread(edge0, edge0 + 6 * edgeGap, 7).map(x => f(follow(roof.fascia.edge, x)))});
float roofSun(vec3 p) {
  float side = p.y < 0. ? -1. : 1., out_ = abs(p.y) - ${f(roof.fascia.y)}; if (out_ < 0. || abs(p.x) > ${f(roof.fascia.foot)}) return 1.; if (uSun.y * side > -.05) return 0.;
  float t = out_ / (-uSun.y * side), k = clamp((abs(p.x + uSun.x * t) - ${f(edge0)}) / ${f(edgeGap)}, 0., 5.99); int i = int(k); return smoothstep(.3, -.3, p.z + uSun.z * t - mix(ROOF_EDGE[i], ROOF_EDGE[i + 1], fract(k)));
}
vec3 bounced() { return uBounce * 5.9 * mix(1., .15, smoothstep(.6, 1., uFlood)); }
float folded(vec3 p) { return mix(1., .14, step(45., abs(p.y)) * smoothstep(50., 70., p.x) * smoothstep(108., 100., p.x)); }
vec3 roofGlow(vec3 p, vec3 n) {
  float deep = clamp((abs(p.y) - 44.) / 60., 0., 1.), face = max(dot(n.xy, inward(p.xy)), 0.), low = .5 - .5 * n.z, open = max(step(abs(p.y), 45.9), step(${f(roof.deck.end)}, abs(p.x)));
  return folded(p) * (bounced() * (p.y > 0. && uSunCol.r > 0. ? 1.8 : 1.) * (.06 + .22 * low + .75 * face) * mix(1., .3, sqrt(deep)) + mix(uSky, vec3(uSky.g), .7) * open * (.06 + .4 * max(n.z, 0.))) + vec3(.97, 1., .9) * uFlood * (.03 + .06 * low + .16 * face) * mix(1., .4, deep);
}`

const bounce = 'add = c * roofGlow(vP, n); shade = 0.;'
export const kinds = `if (kind == ${OWN.deck}) {
  if (n.z > 0.) c = vec3(.02, .032, .075);
  else if (uSunCol.r > 0.) {
    vec2 cell = u * 2., e = abs(fract(cell) - .5), px = fwidth(vP.xy); float y = abs(vP.y), fine = 1. - smoothstep(.1, .3, px.y), blur = clamp(fwidth(cell.y) * .5, 0., .3);
    float across_ = smoothstep(.45, .95, dot(normalize(uEye - vP).xy, inward(vP.xy))), brace = band(abs(fract(cell.x) * 2. - 1.) - fract(cell.y), .09);
    float seen = (1. - smoothstep(.24 - blur, .4 + blur, e.x)) * (1. - smoothstep(.2 - blur, .38 + blur, e.y)) * (1. - .75 * brace) * mix(.45, 1.5, hash(floor(cell))) * mix(.6, 1.4, noise(vP.xy * 1.1)) * mix(1., .45 + 1.1 * band(fract(y / .38) - .5, .5), fine);
    c = mix(vec3(.0007, .0012, .0024), c * 3. * mix(vec3(1., 1., 1.25), vec3(.86, 1.02, 1.55), across_), seen) * mix(.38, vP.y < 0. ? 2.3 : 1.05, across_) * mix(1.1, .35, clamp((y - 50.) / 45., 0., 1.)); ${bounce} sunny = 0.;
  }
  else {
    float rib = 1. - smoothstep(.08, .3, fwidth(vP.x)), bars = max(band(fract(u.x) - .5, .07), max(band(abs(fract(u.x * .5) * 2. - 1.) - fract(u.y * .5), .028), .7 * band(fract(u.y + .5) - .5, .05)));
    c *= (1. - .3 * rib * band(fract(vP.x / .36) - .5, .45)) * (.85 + .3 * fbm(vP.xy * .35)) * mix(1.15, .85, step(.5, fract(u.x))) * mix(1.1, .35, clamp((abs(vP.y) - 50.) / 45., 0., 1.)); c = mix(c, c * .25, bars); ${bounce} sunny = 0.;
  }
}
else if (kind == ${OWN.bone}) { ${bounce} sunny = roofSun(vP); }
else if (kind == ${OWN.mast}) {
  vec2 way = sign(vP.xy); float k = (vP.z - 11.5) / 31.5, m = (vP.z - 43.) / 37.; vec2 axis = vP.z < 43. ? mix(vec2(${mastAt(11.5).slice(0, 2).map(f)}), vec2(${mastAt(43).slice(0, 2).map(f)}), k) : mix(vec2(${mastAt(43).slice(0, 2).map(f)}), vec2(${mastAt(80).slice(0, 2).map(f)}), m);
  if (abs(n.z) < .6) n = normalize(vec3(vP.xy - way * axis, .02)); c *= (.94 + .1 * fbm(vec2(vP.z * .3, atan(n.y, n.x) * 2.))) * (1. - .25 * band(fract(vP.z / 6.2) - .5, .012));
  float under_ = smoothstep(45., 43.5, vP.z) * smoothstep(20., 40., vP.z), face = max(dot(n.xy, inward(vP.xy)), 0.);
  add = c * (bounced() * (.3 + .4 * face) + mix(uSky, vec3(uSky.g), .6) * (vP.z > 45. ? .8 : .3) + vec3(.97, 1., .9) * uFlood * .1) * mix(1., .3 * sqrt(folded(vP)), under_) * (vP.x < 0. ? 1.6 : 1.); shade = 0.; sunny = (vP.z > 45. ? 1. : roofSun(vP)) * 1.4;
}
else if (kind == ${OWN.cloth} || kind == ${OWN.first}) {
  float a = (u.y - .5) * 3.1416, y = abs(vP.y); n = normalize(vec3(sin(a), 0., -cos(a))); float round_ = pow(max(cos(a), 0.), .7), front = smoothstep(108., 56., vP.x);
  if (uSunCol.r > 0.) c *= kind == ${OWN.first} ? vec3(1.33, 1.33, 1.85) : vec3(1.6, 1.58, 1.9);
  c *= (.953+.093*mottled(vP.xy*.5))*(.914+.086*smoothstep(.035,.43,min(u.y,1.-u.y)))*(.976+.046*pore(vP.xy*vec2(5.7,.24))) * (1. - .12 * band(fract(y / 2.9) - .5, .02)) * (1. - .1 * band(u.y - .5, .012));
  add = c * (bounced() + vec3(.97, 1., .9) * uFlood * .11) * mix(.083,1.065,round_) * mix(.59,1.,front) * mix(.8, 1.08, smoothstep(.2, .9, u.x)) * (1. - .25 * sin(a)) * (uSunCol.r > 0. ? 1. : mix(.58, 1.25, smoothstep(.1, .7, uFlood))); c = vec3(0.);
}
else if (kind == ${OWN.skirt}) {
  float a = mix(-.5, 1.5, u.y); n = normalize(vec3(-cos(a), .12 * sign(vP.y) * u.x / 43., sin(a))); c *= (.97 + .05 * fbm(vP.yz * .4)) * (1. - .07 * band(fract(u.x / 3.6) - .5, .012)) * (1. - .3 * band(u.y - .012, .016)) * (.96 + .06 * hash(vec2(floor(u.x / 3.6 + .5), sign(vP.y)))); add = c * (bounced() * .55 + mix(uSky, vec3(uSky.g), .6) * .5 + uFlood * vec3(.97, 1., .9) * .08); shade = 0.; sunny = .7;
}
else if (kind == ${OWN.fascia}) { c *= (.97 + .05 * fbm(u * vec2(.3, 2.))) * (1. - .2 * band(fract(u.x / ${f(roof.fascia.joint)}) - .5, .018)); if (n.z < -.5) c *= .4; if (uFlood > .5) c *= .32; add = c * (bounced() * .74 + mix(uSky, vec3(uSky.g), .5) * .5 + uFlood * vec3(.97, 1., .9) * .05); shade = 0.; sunny = 1.; }
else if (kind == ${OWN.lamp}) { bool on = uFlood > .3; add = on ? vec3(2.2, 2.25, 2.1) * min(1., uFlood) : c * uBounce * 3.4; c = vec3(0.); }
else if (kind == ${OWN.eave}) { c *= mix(.75, 1.3, max(band(fract(u.x / 1.75) - .5, .07), max(band(u.y - .5, .06), .6 * band(fract(u.x / 3.5) - u.y, .06)))); ${bounce} sunny = 0.; }
else if (kind == ${OWN.clock}) {
  bool game = u.x > 1.5; vec2 q = vec2(game ? u.x - 2. : u.x, u.y) * 2. - 1.; float r = length(q), a = atan(q.x, q.y), e = fwidth(r); vec3 face = c, ink = vec3(.05);
  float tick = band(fract(a * 6. / 3.1416 + .5) - .5, .14) * step(.72, r) * step(r, .88), rim = band(r - .95, .07); c = mix(vec3(dot(c, vec3(.33))) * .82, c, smoothstep(1. + e, 1. - e, r)); c = mix(c, ink, max(tick * .8, rim));
  vec2 h = game ? vec2(0., 1.) : vec2(sin(2.), cos(2.)), m = game ? vec2(sin(.0), 1.) : vec2(sin(.9), cos(.9)); float hand = max(band(dot(q, vec2(h.y, -h.x)), .09) * step(0., dot(q, h)) * step(dot(q, h), .45), band(dot(q, vec2(m.y, -m.x)), .06) * step(0., dot(q, m)) * step(dot(q, m), .72)); c = mix(c, game ? vec3(.35, .02, .02) : ink, hand); add = c * uFlood * .3 * step(r, 1.);
}
else if (kind == ${OWN.lattice}) { float k = vP.y / 2.6; c *= mix(.45, 1.6, max(band(abs(fract(k) * 2. - 1.) - u.y, .12), max(band(abs(u.y - .5) - .46, .08), .7 * band(u.y - .55, .06)))) * (.8 + .5 * noise(vP.yz * 1.7)); ${bounce} sunny = roofSun(vP) * .6; }
else if (kind == ${OWN.open}) { add = c * (bounced() * (.25 + .3 * max(dot(n.xy, inward(vP.xy)), 0.)) + mix(uSky, vec3(uSky.g), .75) * (.7 + .5 * n.z)); shade = 0.; sunny = .8 * roofSun(vP); }
else if (kind == ${OWN.board}) { c *= (.95 + .08 * fbm(vec2(u.x * .6, vP.z * .8))) * (1. - .14 * band(fract(u.x / 1.35) - .5, .02)); }`

const steel = (hex, light = 0.8) => albedo(hex, light), white = steel(0xb9bdc0), pale = steel(0x9a9ea2), grey = steel(0x84888d), dark = steel(0x2a2c2f), four = [-1, 1].flatMap(sx => [-1, 1].map(sy => [sx, sy])), sides = [-1, 1], up = ([x, y, z], h) => [x, y, z + h]
const { hung, mast, beam, fold, tip_cable: tip, screen_north: north, screen_south: south, walk, fascia, lamps: lights } = roof
function frame(mesh, [x0, x1], [y0, y1], [z0, z1], thick, colour) {
  for (const a of [0, 1]) for (const b of [0, 1]) {
    const [x, y, z, w] = [[x0, x1][a], [y0, y1][a], [z0, z1][b], [y0, y1][b]]
    mesh.beam([x0, y, z], [x1, y, z], thick, colour, OWN.bone); mesh.beam([x, y0, z], [x, y1, z], thick, colour, OWN.bone); mesh.beam([x, w, z0], [x, w, z1], thick, colour, OWN.bone)
  }
}
const hangRail = (mesh, line, high, gap, thick, colour) => { for (const [p, q] of pairs(line)) for (const h of high) mesh.beam(up(p, h), up(q, h), thick, colour, OWN.bone); for (const p of alongLine(line, gap)) mesh.beam(p, up(p, high[0]), thick, colour, OWN.bone) }
const alongLine = (line, gap) => pairs(line).flatMap(([p, q]) => { const n = Math.max(1, Math.round(Math.hypot(...q.map((v, i) => v - p[i])) / gap)); return Array.from({ length: n }, (_, i) => p.map((v, k) => mix(v, q[k], i / n))) })

export const pieces = {
  roof_tip_cable({ mesh }) { for (const side of sides) mesh.tube(...[tip.top, tip.foot].map(([x, y, z]) => [-x, side * y, z]), tip.wide / 2, dark, OWN.bone, 5) },
  roof_rail_line({ mesh }) { for (const [sx, sy] of four) hangRail(mesh, fascia.edge.map(([x, , z]) => [sx * x, sy * (fascia.y + 0.6), z]), [0.45], 3.2, 0.06, grey) },
  roof_cage({ mesh }) {
    const [wide, deep, tall] = hung.cage, put = (x, side, z) => {
      const y = side * hung.cage_y; frame(mesh, [x - wide / 2, x + wide / 2], [y - deep / 2, y + deep / 2], [z - tall / 2, z + tall / 2], 0.1, pale)
      for (const dx of [-0.5, 0.5]) mesh.tube([x + dx, y - 0.35, z - 0.2], [x + dx, y + 0.35, z - 0.2], 0.32, grey, OWN.bone, 8)
      for (const dx of sides) mesh.beam([x + dx * wide / 2, y, z + tall / 2], [x + dx * wide / 2, y, z + tall / 2 + 1], 0.08, pale, OWN.bone)
    }
    for (const side of sides) { for (const [x, z] of hung.cages) for (const sx of x ? sides : [1]) put(sx * x, side, z); put(hung.south_cage[0], side, hung.south_cage[1]) }
  },
  roof_ladder({ mesh }) { const [x, y, low, high] = hung.arms, r = (high - low) / 2; for (const [sx, sy] of four) for (const dy of [-0.25, 0.25]) for (const [a, b] of pairs(spread(-90, 90, 9).map(v => v * Math.PI / 180))) mesh.beam(...[a, b].map(t => [sx * (x + Math.cos(t) * r - r / 2), sy * (y + dy), low + r + Math.sin(t) * r]), 0.11, white, OWN.bone) },
  roof_catwalk_rail({ mesh }) { for (const { name, line, wide } of walkways) for (const side of sides) hangRail(mesh, line.map(([x, y, z]) => [x, y + side * wide / 2, z]), [1, 0.55], 2.4, 0.05, name === 'roof_catwalk_front' ? grey : dark) },
  roof_catwalk_rod({ mesh }) { for (const { line, name } of walkways) if (name !== 'roof_catwalk_front') for (const [x, y, z] of alongLine(line, 5)) mesh.beam([x, y, z], [x, y, skin(x, y)], 0.07, dark, OWN.bone) },
  mast_ladder({ mesh }) {
    for (const [sx, sy] of four) for (const [from, to, way] of mast.ladders) {
      const at = (z, w) => { const [x, y] = mastAt(z), r = way * (follow(mast.wide, z) / 2 + 0.08); return [sx * (x + r * 0.55 + w * 0.8), sy * (y + r * 0.84 - w * 0.5), z] }, colour = way < 0 ? pale : dark, zs = spread(from, to, 8)
      for (const w of [-0.2, 0.2]) for (const [a, b] of pairs(zs)) mesh.beam(at(a, w), at(b, w), 0.07, colour, OWN.open)
      for (let z = from + 0.5; z < to; z += 1) mesh.beam(at(z, -0.2), at(z, 0.2), 0.05, colour, OWN.open)
    }
  },
  mast_beam_rail({ mesh }) { for (const [sx, sy] of four) for (const h of beam.rail) mesh.beam(...[beam.side, beam.long].map(([x, y, z]) => [sx * x, sy * y, z + beam.wide / 2 + h]), 0.03, grey, OWN.open) },
  mast_beam_hook({ mesh }) {
    for (const [sx, sy] of four) for (const k of beam.hooks) {
      const on = (t, drop) => { const [x, y, z] = between(beam.side, beam.long, t); return [sx * x, sy * y, z - drop] }, low = on(k, beam.wide / 2 + 1)
      for (const t of [k - 0.012, k + 0.012]) mesh.beam(on(t, beam.wide / 2), on(t, beam.wide / 2 + 1), 0.05, dark, OWN.open)
      for (const t of [Math.max(0, k - 0.3), Math.min(1, k + 0.3)]) mesh.beam(low, on(t, beam.wide / 2), 0.03, grey, OWN.open)
    }
  },
  roof_fold_cage({ mesh }) {
    const [x0, x1, y0, y1, z0, z1] = fold.cage, mid = (y0 + y1) / 2
    for (const side of sides) for (const [a, b] of [[y0, mid], [mid, y1]]) { const y = [side * a, side * b].sort((p, q) => p - q); frame(mesh, [x0, x1], y, [z0, z1], 0.22, white); frame(mesh, [x0 + 0.1, x1 - 0.1], [y[0] + 0.8, y[1] - 0.8], [z0 + 0.7, z1 - 0.7], 0.12, white); mesh.beam([x0, y[0], z0], [x0, y[1], z1], 0.12, white, OWN.bone); mesh.quad([x1, y[0], z0], [x1, y[1], z0], [x1, y[1], z1], [x1, y[0], z1], steel(0x8d9194), OWN.lattice) }
  },
  roof_north_rail({ mesh }) { for (const line of bridgeRails) hangRail(mesh, line, [1, 0.5], 2.5, 0.05, grey) },
  roof_north_pole({ mesh }) { const [y, tall] = roof.bridge.pole, x = roof.bridge.x[1], z = follow(roof.bridge.top, Math.abs(y)); mesh.beam([x, y, z], [x, y, z + tall], 0.08, grey, OWN.bone) },
  lamp_body({ mesh }) {
    for (const { at, aim, name } of lamps) { const d = aim.map((v, i) => v - at[i]), long = Math.hypot(...d), end = k => at.map((v, i) => v - d[i] / long * k), r = lights.size / 2 * (name === 'lamp_back_small' ? 0.7 : 1); mesh.tube(end(0.01), end(0.32), r * 0.94, name === 'lamp_corner' || name === 'lamp_rear' ? dark : grey, OWN.bone, 7) }
  },
  lamp_bar({ mesh }) {
    const bar = (a, b, y, z, colour) => { for (const side of sides) mesh.beam([a, side * y, z - 0.42], [b, side * y, z - 0.42], 0.14, colour, OWN.bone) }, { front, cluster, back } = lights, span = ([a, b], z, y, colour) => { for (const sx of sides) bar(sx * (a - 0.4), sx * (b + 0.4), y, z, colour) }
    bar(front.middle[0] - 0.4, front.middle[1] + 0.4, front.y, front.middle[3], white)
    for (const [y, rows] of [[front.y, front.side], [cluster.y, cluster.rows]]) for (const [a, b, , z] of rows) span([a, b], z, y, white)
    for (const [list, table] of [[back.long, back.base], [back.short, back.low]]) for (const [a, b, , dz] of list) for (const [p, q] of pairs(spread(a, b, 3))) for (const side of sides) for (const sx of sides) mesh.beam([sx * p, side * back.y, follow(table, p) + dz - 0.4], [sx * q, side * back.y, follow(table, q) + dz - 0.4], 0.08, dark, OWN.bone)
  },
  lamp_grid_small({ mesh }) { for (const [x, y, z] of gridLamps) { mesh.box([x, y, z], [0.2, 0, 0], [0, 0.2, 0], [0, 0, 0.14], white, OWN.bone); mesh.beam([x, y, z], [x, y, z + 0.9], 0.06, dark, OWN.bone) } },
  lamp_post({ mesh }) {
    for (const [sx, sy] of four) for (const [list, feet, deep] of [[lights.corner, lights.corner_posts, lights.corner_foot], [lights.rear, lights.rear_posts, lights.rear_foot]]) {
      for (const [x, y] of feet) { const near = list.reduce((best, p) => Math.hypot(p[0] - x, p[1] - y) < Math.hypot(best[0] - x, best[1] - y) ? p : best); mesh.beam([sx * x, sy * y, near[2] - 0.8 - deep], [sx * x, sy * y, near[2] + 0.2], 0.12, dark, OWN.bone) }
      for (const down of [0.32, 1.12]) for (const [p, q] of pairs(list)) if (Math.abs(p[2] - q[2]) < 0.2) mesh.beam([sx * p[0], sy * p[1], p[2] - down], [sx * q[0], sy * q[1], q[2] - down], 0.09, dark, OWN.bone)
    }
  },
  screen_north_bones({ mesh }) {
    const { x, panel: [y0, , low, high], frame: [, y1], shelf: [s0, s1, sz, tall, far], back: { bays, levels, deep, thick, walk: { rail, posts, beam: edge } } } = north, face = x + 0.9, out_ = face + deep, end = x + far, top = sz + tall / 2, ys = spread(y0 + thick, y1 - thick, bays + 1), zs = spread(low + thick, high - thick, levels + 1)
    const rod = (p, q, w, colour = steel(0x84888d, 0.35), h = w) => mesh.beam(p, q, w, colour, KIND.plain, h)
    for (const y of ys) rod([out_, y, low], [out_, y, high], thick); for (const z of zs) rod([out_, y0, z], [out_, y1, z], thick)
    for (const i of [0, bays - 1]) for (let k = 0; k < levels; k++) rod([out_, ys[i], zs[k]], [out_, ys[i + 1], zs[k + 1]], thick * 0.7)
    for (const y of spread(s0, s1, posts)) { rod([face, y, top - 0.06 - edge / 2], [end, y, top - 0.06 - edge / 2], 0.08, undefined, edge); rod([end, y, top], [end, y, top + rail], 0.05) }
    rod([end, s0, top - edge / 2], [end, s1, top - edge / 2], 0.08, undefined, edge)
    for (const h of [rail / 2, rail]) { rod([end, s0, top + h], [end, s1, top + h], 0.05); for (const y of [s0, s1]) rod([face, y, top + h], [end, y, top + h], 0.05) }
  },
  screen_south_bones({ mesh }) {
    const { x, y, z: [low, high], shelf: [, foot] } = south
    for (const side of sides) for (const [a, b] of pairs([-6.9, -3.45, 0, 3.45, 6.9])) if (side > 0) { mesh.beam([x - 1.5, a, low], [x - 1.5, b, high], 0.12, grey, OWN.bone); mesh.beam([x - 1.5, a, low], [x - 1.5, a, high], 0.12, grey, OWN.bone) }
    for (const side of sides) for (const [p, q] of pairs(spread(low, high, 4))) { mesh.beam([x - 0.6, side * (y + 0.2), p], [x - 1.5, side * (y + 0.2), q], 0.1, grey, OWN.bone); mesh.beam([x - 1.5, side * (y + 0.2), p], [x - 1.5, side * (y + 0.2), q], 0.12, grey, OWN.bone); mesh.beam([x - 0.6, side * (y + 0.2), q], [x - 1.5, side * (y + 0.2), q], 0.1, grey, OWN.bone) }
    for (const side of sides) for (const v of [2.5, 6.5]) mesh.beam([x - 0.8, side * v, foot], [x - 0.8, side * v, low], 0.2, grey, OWN.bone)
  }
}
