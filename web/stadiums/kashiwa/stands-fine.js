import { decks, stadium } from './geometry.js'
import { minus, tierOf } from './stands.js'
import { mix, point } from './pen.js'
import { linear } from '../../src/detail/assemble.js'
import { grille } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const PLATE = 50, PLATE_SEAT = 51, SLAB = 52, SLAB_SEAT = 53, CAST = 54, SHEET = 55, CORR = 56, HOLE = 57, RUBBER = 58, PAINT = 59, GROOVE = 60, GREEN_SEAT = 61, GREEN = 62, MESH = 63, STAND = 64, BOX = 65, MR_GATE = 67, END_WALL = 66
const { colours: { items: hex }, visitor_ramp: { pitch } } = stadium.shell.stands, C = (key, light) => albedo(parseInt(hex[key].slice(1), 16), light), vec = key => `vec3(${linear(C(key)).map(v => v.toFixed(4))})`
const plate = C('yellow', 1.7), stand = C('yellow_stand', 1.8), sheet = C('yellow_wall', 1.35), cast = C('cast', 1.5), light = C('cast_light', 1.5), mr = C('mr', 1.8), ss = C('ss', 0.42), box = C('box', 1.7), sun = C('sunrise', 1.6), low = C('back_low', 1.5), corner = C('corner', 1.6), dark = C('dark', 1.4), black = C('black', 1.6)

export const looks = {
  step_ss: [ss, SLAB_SEAT], step_ss_aisle: [ss, SLAB], step_ss_walkway: [ss, SLAB], step_concrete_box: [box, BOX],
  step_mr_lower: [plate, PLATE_SEAT], step_mr_lower_aisle: [plate, PLATE], step_mr_box: [plate, PLATE], step_mr_strip: [black, RUBBER], step_mr_upper: [mr, SLAB_SEAT], step_mr_upper_aisle: [mr, SLAB], step_mr_top: [C('mr_top', 1.7), SLAB], step_mr_walkway_low: [mr, SLAB], step_mr_walkway_mid: [mr, SLAB],
  step_visitor: [plate, PLATE_SEAT], step_visitor_aisle: [plate, PLATE], step_visitor_box: [plate, PLATE], step_visitor_strip: [black, RUBBER], wall_front_board: [sheet, SHEET],
  step_back_lower: [low, GREEN_SEAT], step_back_lower_aisle: [low, GREEN], step_back_front_walk: [C('back_walk', 1.6), SLAB], step_back_walkway: [C('back_walk', 1.6), SLAB], step_back_end: [low, GREEN], wall_back_kerb: [C('grey_wall', 1.2), CAST],
  step_back_upper: [plate, PLATE_SEAT], step_back_aisle: [plate, PLATE], step_back_strip: [black, RUBBER], step_sunrise: [sun, SLAB_SEAT], step_sunrise_aisle: [sun, SLAB], step_sunrise_walkway: [sun, SLAB],
  step_corner: [corner, SLAB_SEAT], step_corner_aisle: [corner, SLAB], step_corner_box: [corner, BOX], step_corner_stair: [corner, SLAB], step_corner_landing: [C('corner_floor', 1.7), GROOVE], corner_deck: [C('corner_floor', 1.7), GROOVE], corner_deck_edge: [C('blue', 1.3), PAINT], corner_deck_board: [C('green', 1.2), PAINT], corner_deck_pillar: [C('pillar', 1.3), PAINT], corner_deck_under: [dark, HOLE], wall_corner_rear: [C('green', 1.2), SHEET],
  stand_home_tread: [stand, STAND], stand_home_box: [stand, PLATE], stand_home_strip: [C('white', 1.8), RUBBER], stand_home_end: [stand, PLATE], stand_home_beam: [sheet, PAINT], stand_home_mesh: [C('mesh', 1.2), MESH], stand_vis_tread: [stand, STAND], stand_vis_aisle: [C('vis_aisle', 1.6), SLAB], stand_vis_strip: [black, RUBBER],
  stand_wall_mr_row15: [cast, CAST], stand_wall_visitor_ramp: [sheet, CORR], wall_back_rear: [sheet, SHEET], wall_vd_rear: [sheet, SHEET], wall_away_rear: [sheet, END_WALL], wall_terrace_rear: [sheet, END_WALL], wall_mr_rear: [cast, CAST], wall_sun_rear: [cast, CAST], gate_vd_v1: [dark, HOLE],
  gate_ss_walls: [C('ss_wall', 0.42), CAST], gate_mr_walls: [cast, MR_GATE], gate_sun_walls: [light, CAST], gate_back_walls: [sheet, SHEET], ...Object.fromEntries(Object.keys(stadium.shell.stands.gates.items).map(name => [name, [dark, HOLE]]))
}

export const pieces = {
  stand_home_front({ mesh, bars }) {
    const { s, low, top, gap, post, bar, pale: [each, thin], colour } = stadium.shell.stands.home_front, { edge, aisles } = tierOf('terrace', 1), tint = albedo(parseInt(colour.slice(1), 16)), at = (u, z) => point(decks.terrace, u, s, z), rail = top - 0.07
    for (const [a, b] of minus([edge], aisles)) {
      const n = Math.round((b - a) / gap)
      for (let i = 0; i <= n; i++) { const u = mix(a, b, i / n); mesh.pipes.add(at(u, 0), at(u, top - post / 2), post / 2, tint, { round: [0, 1] }) }
      for (const z of [low, rail]) mesh.pipes.add(at(a, z), at(b, z), bar / 2, tint)
      grille(bars, [at(a, 0), at(b, 0)], [low, rail], { gap: each, bar: thin }, tint)
    }
  }
}

export const head = `
float standsSoot(vec2 q) { return .82 + .3 * fbm(q * .55) + .1 * (noise(q * vec2(2.3, 5.)) - .5); }
float standsGrit(vec2 q, float far) { float near = smoothstep(26., 6., far); return near > 0. ? 1. + near * (.34 * noise(q * 6.) + .22 * noise(q * 17.) - .28 + .3 * smoothstep(10., 3., far) * (noise(q * 55.) - .5)) : 1.; }
float standsDrip(float x, float z) { return 1. - .22 * smoothstep(.55, .9, noise(vec2(x * 4.7, z * .5 + 3.))) - .1 * smoothstep(.6, .9, noise(vec2(x * 13., z * .9))); }
#define standsJoint(x, each, wide) band((fract((x) / (each)) - .5) * (each), wide)
float standsUnder(float y, float far, float night) { return mix(.62, .3, smoothstep(.15, .75, y)) * mix(mix(.75, 1., smoothstep(10., 28., far)), 1., night); }
vec3 standsYellow(vec3 c, vec2 q, float far, float pale) {
  float worn = smoothstep(.42, .75, fbm(q * .9 + 5.)), rust = smoothstep(.74, .86, noise(q * 3.1)) * .5;
  c *= standsSoot(q) * standsGrit(q, far); c = mix(c, vec3(dot(c, vec3(.4, .5, .1))) * vec3(1., .97, .42), pale * (1. + 2. * worn)); c *= mix(vec3(1.), vec3(.66, .6, .55), rust * smoothstep(60., 10., far));
  float near = smoothstep(9., 2.5, far); if (near > 0.) { vec2 g = q / .034, cell = floor(g), r = fract(g) - .5; r = mod(cell.x + cell.y, 2.) > .5 ? r : r.yx; c *= 1. + near * .28 * (smoothstep(.45, .1, length(r * vec2(1., 2.6))) - .35); }
  return c;
}`

export const kinds = `if (kind == ${PLATE} || kind == ${PLATE_SEAT} || kind == ${STAND}) {
  bool level = n.z > .5; c = standsYellow(c, level ? vP.xy : vec2(u.x, vP.z), far, level ? (kind == ${STAND} ? .13 : .2) : 0.); if (!level) c = max(c, 0.) * vec3(1.12, 1.02, .55); c *= 1. - .45 * smoothstep(70., 15., far) * standsJoint(u.x, 1.82, .012);
  if (level) c *= 1. - .3 * smoothstep(40., 10., far) * band(u.y - .985, .03); else c *= standsDrip(u.x, vP.z);
  if (kind == ${PLATE_SEAT}) { shade = level ? standsUnder(u.y, far, uFlood > .5 ? 1. : 0.) : .42; sunny = level ? mix(.7, .2, smoothstep(.35, .75, u.y)) : .35; }
  else if (kind == ${STAND}) { shade = level ? .85 : .95; sunny = level ? .38 : .45; indirect = uFlood > .5 ? 1. : .65; }
  else shade = level ? .95 : .92;
  if (level) railLight(vP, far, shade);
}
else if (kind == ${SLAB} || kind == ${SLAB_SEAT} || kind == ${BOX} || kind == ${GREEN} || kind == ${GREEN_SEAT}) {
  bool level = n.z > .5, seat = kind == ${SLAB_SEAT} || kind == ${GREEN_SEAT}; vec2 q = level ? vP.xy : vec2(u.x, vP.z); float close = smoothstep(60., 14., far);
  c *= standsSoot(q) * standsGrit(q, far); c *= 1. - .16 * smoothstep(.5, .8, fbm(q * 1.7 + 11.)); if (kind != ${BOX}) c *= 1. - .45 * close * standsJoint(u.x, 3.6, .014);
  if (level) { c *= 1. + .14 * close * band(u.y - .05, .05); c *= 1. - .3 * close * band(u.y - .985, .03); } else c *= standsDrip(u.x, vP.z);
  if ((kind == ${GREEN} || kind == ${GREEN_SEAT}) && level) c = mix(c, ${vec('nose_green')}, (kind == ${GREEN} ? .85 : .7) * smoothstep(.10, .075, u.y) * smoothstep(70., 20., far));
  if (seat) { shade = level ? standsUnder(u.y, far, uFlood > .5 ? 1. : 0.) : .42; sunny = level ? mix(.7, .2, smoothstep(.35, .75, u.y)) : .35; } else shade = level ? .95 : .78;
  if (level) railLight(vP, far, shade);
}
else if (kind == ${CAST} || kind == ${MR_GATE}) {
  if (abs(n.z) < .5) indirect = .72;
  vec2 q = vec2(u.x, vP.z); float close = smoothstep(90., 20., far); c *= standsSoot(q) * standsGrit(q, far);
  if (n.z < .5) {
    c *= standsDrip(u.x, vP.z) * (1. + .08 * (hash(vec2(floor(u.x / .9), 3.)) - .5)); c *= 1. - .34 * close * max(standsJoint(u.x, .9, .012), .7 * standsJoint(vP.z, 1.8, .012));
    vec2 hole = vec2((fract(u.x / .45) - .5) * .45, (fract(vP.z / .6) - .5) * .6); c *= 1. - .5 * smoothstep(18., 5., far) * smoothstep(.02, .012, length(hole)); c *= mix(.8, 1., smoothstep(.0, .25, u.y)); shade = .92;
  }
  if (kind == ${MR_GATE}) {
    // MRの出入口は奥が暗い。外を向く壁は直射を残し、上面だけ日差しを弱める。
    shade *= .16;
    if (n.z > .5) sunny = .24;
    if (uFlood > .5) under *= .5;
  }
}
else if (kind == ${SHEET} || kind == ${END_WALL}) {
  if (kind == ${END_WALL}) { indirect = .65; sunny = .65; }
  vec2 q = vec2(u.x, vP.z); c *= .9 + .16 * fbm(q * .6) + .05 * (hash(vec2(floor(u.x / .91), 5.)) - .5); if (n.z < .5) { c *= standsDrip(u.x, vP.z * .7) * .5 + .5; c *= 1. - .4 * smoothstep(80., 14., far) * standsJoint(u.x, .91, .014); c *= mix(.78, 1., smoothstep(.0, .2, u.y)); shade = .95; }
  c *= 1. + .12 * smoothstep(7., 2., far) * (noise(q * 95.) - .5);
}
else if (kind == ${CORR}) { float t = abs(fract(u.x / ${pitch.toFixed(3)}) - .5) * 2., clear = clamp(1.4 - fwidth(u.x) / ${(pitch / 2).toFixed(3)}, 0., 1.); c *= mix(.86, .58 + .5 * smoothstep(.2, .6, t), n.z < .5 ? clear : 0.) * (.9 + .16 * fbm(vec2(u.x, vP.z))); }
else if (kind == ${HOLE}) { c *= .8 + .4 * fbm(vec2(u.x, vP.z)); shade = mix(.5, .16, clamp(u.y, 0., 1.)); sunny = 0.; }
else if (kind == ${RUBBER}) { c *= .85 + .35 * noise(vP.xy * 7.); if (c.r > .2) c *= mix(.72, 1., smoothstep(.3, .5, fbm(vP.xy * 5.))); shade = .85; }
else if (kind == ${PAINT}) { c *= .88 + .2 * fbm(vec2(u.x * .9, vP.z * 2.)); c *= 1. - .12 * smoothstep(20., 5., far) * noise(vec2(u.x * 9., vP.z * 9.)); }
else if (kind == ${GROOVE}) { c *= standsSoot(vP.xy) * standsGrit(vP.xy, far); float w = (vP.x + vP.y) * .7071; c *= 1. - .35 * smoothstep(40., 10., far) * standsJoint(w, .12, .02) - .3 * smoothstep(60., 20., far) * standsJoint(w, .96, .02); }
else if (kind == ${MESH}) { vec2 g = abs(fract(vec2(u.x + vP.z, u.x - vP.z) / .09) - .5); c *= mix(.42, .3 + .9 * smoothstep(.36, .46, max(g.x, g.y)), smoothstep(22., 6., far)); shade = .5; sunny = .4; }`
