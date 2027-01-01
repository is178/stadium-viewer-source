import { stadium } from './geometry.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const CAST = 50, TREAD = 51, STAIR = 52, HALF = 53, RISE = 54, FLOOR = 55, PAINT = 56, HOLE = 57, DAY = 58, METAL = 59, FRAME = 60, WOOD = 61, WHEEL = 62, SHUT = 63, REAR = 64, EDGE = 65, CLOTH = 66, LANDING = 67, DOOR = 68
const night = 'uFlood > .5', { step: { half } } = stadium.shell.stands, deep = stadium.dims.row_depth.value
const shaded = hex => albedo(hex, 0.75), step = albedo(0x8f877a, 0.9), wall = albedo(0xc0beb6, 1.3), red = albedo(0x9a4b4c, 1), dark = albedo(0x222326, 1)

export const looks = {
  step_rows: [step, KIND.step], step_bare: [albedo(0x9e968a, 0.29), TREAD], step_side: [wall, CAST], step_aisle: [albedo(0xa79b91, 0.62), STAIR], step_aisle_half: [albedo(0xa99b93, 0.68), HALF], step_aisle_riser: [albedo(0x66343a, 1), RISE], step_aisle_grey: [albedo(0x9b9083, 1), RISE], step_crosswalk: [albedo(0x968e82, 0.6), FLOOR], step_landing: [albedo(0xa4a19a, 0.81), LANDING], step_deck_front: [albedo(0xa3a8ab, 1.2), PAINT], step_box_deck: [albedo(0xa08a79, 1.2), WOOD], step_box_edge: [albedo(0x83605b, 1.2), PAINT],
  seat_wheelchair_deck: [albedo(0xadb0b0, 0.75), WHEEL], seat_wheelchair_box: [albedo(0x8d9294, 1.2), KIND.steel], step_premium_deck: [albedo(0xb4b5b2, 1.2), FLOOR], seat_terrace_band: [red, PAINT],
  step_south_added: [albedo(0x969599, 0.52), METAL], step_south_side: [albedo(0x9fb1b6, 1), FRAME], step_south_stair: [albedo(0xa9afb2, 1.3), METAL],
  step_mouth_dark: [dark, HOLE], step_mouth_floor: [albedo(0x55585a, 1), HOLE], step_mouth_day: [albedo(0xcfd6da, 1), DAY],
  gate_back_low: [albedo(0x2c7a34, 0.5), PAINT], gate_back_up: [albedo(0x438e4a, 0.75), PAINT], gate_main_low: [albedo(0x6d60b1, 1.1), PAINT], gate_main_up: [albedo(0x343a68, 1.1), PAINT], gate_north: [albedo(0xd9a050, 1.3), PAINT], gate_south: [albedo(0x8e3a42, 0.53), PAINT], gate_back_curb: [albedo(0xc8c6bd, 1.3), CAST], gate_main_pitch: [albedo(0x9c7472, 1.1), PAINT],
  gate_player: [albedo(0x8a3240, 1), PAINT], gate_player_edge: [albedo(0xe2ded5, 1.06), EDGE], gate_player_roof: [albedo(0xb57a84, 2.6), CLOTH], gate_player_cut: [red, PAINT],
  wall_main_front: [albedo(0x734349, 1.2), PAINT], wall_main_mid: [albedo(0x6d3a47, 1.2), PAINT], wall_main_inner: [albedo(0xdcc6bd, 1.3), CAST], wall_front_top: [albedo(0xcbc2ae, 1.6), EDGE], wall_back_front: [albedo(0xbdbdb7, 1.08), CAST], gate_back_center: [albedo(0xb5b5ae, 1.3), CAST], gate_back_center_door: [albedo(0x5b1b22, 1.24), DOOR], gate_back_center_beam: [albedo(0xe4e4de, 3.41), PAINT],
  wall_north_parapet: [albedo(0xd9ceb0, 1.6), CAST], wall_north_recess: [albedo(0x8d8e86, 0.8), PAINT], wall_north_pillar: [albedo(0x87949b, 0.9), CAST], wall_north_door: [albedo(0xdcddd9, 1.2), PAINT], wall_north_hole: [dark, HOLE], wall_north_panel: [albedo(0xcbcfcc, 1.3), KIND.plain], wall_north_end: [wall, CAST],
  wall_south_old: [albedo(0xb6b5ae, 0.93), CAST], wall_south_stage: [dark, FRAME], wall_south_lip: [albedo(0xdadcdb, 1.5), KIND.plain], gate_south_door: [albedo(0x2a2c2f, 1), PAINT],
  wall_upper_center: [albedo(0xbac1ba, 0.85), CAST], wall_upper_wing: [albedo(0xa4a7a6, 1.1), CAST], wall_main_end: [shaded(0x84888a), REAR], far_back_wall: [shaded(0x7d7b74), REAR], far_main_wall: [shaded(0xa3a29f), REAR], far_main_box: [shaded(0x7c7974), CAST], far_main_cloth: [shaded(0x7b4a50), PAINT], far_end_wall: [albedo(0xc6c6c0, 1.2), REAR], far_end_blank: [albedo(0xcfcfc9, 1.2), CAST], far_corner_wall: [shaded(0xaeadaf), CAST],
  gate_corner_beam_ne: [albedo(0x98a3aa, 1), CAST], gate_corner_beam_se: [albedo(0x98a3aa, 1), CAST], gate_corner_beam_nw: [albedo(0x7a3f46, 0.9), PAINT], gate_corner_beam_sw: [albedo(0x7a3f46, 0.9), PAINT], gate_corner_fence: [albedo(0xa8a8a2, 0.71), CAST], gate_corner_fence_red: [albedo(0x82595c, 1.43), PAINT], gate_corner_tri: [albedo(0xcdccc4, 1.4), CAST], gate_corner_door: [albedo(0x8d8f8c, 1), PAINT], gate_corner_side: [shaded(0x8f9294), CAST], gate_corner_shutter: [albedo(0x8b9093, 1), SHUT], gate_corner_dark: [dark, HOLE]
}
export const pieces = {}

export const head = `
float standsDirt(float x, float z) { return (.84 + .3 * fbm(vec2(x * .5, z * .9 + x * .07))) * (1. - .18 * smoothstep(.52, .85, noise(vec2(x * 4.7, z * .4 + 3.)))); }
float standsStain(vec2 q, float amount, float far) { float near = smoothstep(32., 8., far); return near > 0. ? 1. + near * amount * (.55 * noise(q * 5.) + .35 * noise(q * 14.) - .45 + .35 * smoothstep(14., 5., far) * (noise(q * 47.) - .5)) : 1.; }
float standsStreak(float x, float z, float far) { float near = smoothstep(40., 10., far); return near > 0. ? 1. + near * .16 * (noise(vec2(x * 12., z * .8)) - .5) : 1.; }
#define standsLine(x, each, wide) band((fract((x) / (each)) - .5) * (each), wide)`

export const kinds = `if (kind == ${CAST}) {
  vec2 q = vec2(u.x, vP.z); c *= standsDirt(u.x, vP.z) * standsStain(q, .7, far) * (n.z < .5 ? standsStreak(u.x, vP.z, far) : 1.);
  if (n.z < .5) { float close = smoothstep(80., 20., far); c *= 1. - .38 * mix(.4, 1., close) * standsLine(u.x, 3.6, .022); c *= 1. - .22 * close * standsLine(vP.z + .45, .9, .01); vec2 p = (fract(vec2(u.x / .6, vP.z / .45 + .25)) - .5) * vec2(.6, .45); c *= 1. - .5 * smoothstep(18., 7., far) * smoothstep(.02, .012, length(p)); shade = .92; }
  else c *= 1. - .25 * smoothstep(50., 15., far) * standsLine(u.x, 3.6, .02);
}
else if (kind == ${TREAD}) {
  c *= (.8 + .32 * fbm(vP.xy * .8)) * standsStain(n.z > .5 ? vP.xy : vec2(u.x, vP.z), .4, far);
  if (n.z > .5) { float near = smoothstep(40., 10., far); c *= mix(vec3(1.), vec3(.86, .78, .68), near * smoothstep(.07, .0, u.y) * smoothstep(.35, .75, noise(vec2(u.x * 9., 2.)))); c *= 1. - .16 * smoothstep(.75, 1., u.y); shade = .85; } else shade = .72;
}
else if (kind == ${STAIR} || kind == ${HALF} || kind == ${LANDING}) {
  vec2 q = n.z > .5 ? vP.xy : vec2(u.x, vP.z);
  c *= (.8 + .38 * fbm(q * 1.6)) * standsStain(q, .58, far);
  if (n.z > .5) {
    bool side = kind == ${LANDING};
    float y = side ? u.y : u.y * (kind == ${HALF} ? ${half.toFixed(3)} : ${deep.toFixed(3)}), clear = 1. - smoothstep(.008, .055, fwidth(y));
    if (!side) c = mix(c, vec3(.36, .15, .061), (.55 + .23 * noise(q * 12.)) * band(y - .029, .052));
    if (kind == ${STAIR}) c *= 1. - .62 * band(u.x, .035) * band(y - .225, .25);
    else {
      float d = side ? .024 : .05, start = side ? .031 : .107, offset = y - start, line = offset - clamp(floor(offset / d + .5), 0., side ? 2. : 4.) * d;
      c *= 1. + clear * (.27 * band(line - .006, .004) - .74 * band(line, side ? .007 : .011));
    }
    float back = side ? 1. : 1. - .36 * smoothstep(.76, 1., y / (kind == ${HALF} ? ${half.toFixed(3)} : ${(deep - half).toFixed(3)}));
    shade = .9 * back; c *= 1. + .4 * band(y, .012);
    add = gloss(vP, n, normalize(uEye - vP)) * (.15 + .22 * noise(q * 2.)) * smoothstep(25., 7., far);
  } else shade = .53 + .24 * smoothstep(.06, .95, u.y);
}
else if (kind == ${RISE}) { c *= (.72 + .5 * fbm(vec2(u.x * 2.1, vP.z * 1.7))) * standsStain(vec2(u.x, vP.z), .5, far); shade = .54 + .32 * smoothstep(.02, .8, u.y); }
else if (kind == ${FLOOR}) {
  c *= (.76 + .4 * fbm(vP.xy * .55)) * standsStain(vP.xy, .55, far); if (n.z > .5) { c *= 1. - .33 * smoothstep(60., 15., far) * standsLine(u.x, 3.9, .02); c *= 1. - .22 * smoothstep(.12, .0, min(u.y, 1. - u.y)); shade = .9; add = gloss(vP, n, normalize(uEye - vP)) * smoothstep(30., 7., far) * (.33 + .42 * noise(vP.xy * 2.)); } else shade = .8;
}
else if (kind == ${PAINT}) {
  c *= (.86 + .24 * fbm(vec2(u.x * .6, vP.z * 1.1))) * standsStain(vec2(u.x, vP.z), .28, far) * (n.z < .5 ? standsStreak(u.x, vP.z, far) : 1.);
  float near = smoothstep(25., 5., far);
  if (n.z < .5) { c *= 1. - .26 * smoothstep(70., 18., far) * standsLine(u.x, 1.8, .014); c *= 1. - .38 * smoothstep(.16, .0, u.y); shade = .92; c += near * .07 * band(u.y - 1., .02); }
  else { add = gloss(vP, n, normalize(uEye - vP)) * near * .48; c *= 1.15; }
}
else if (kind == ${HOLE}) { c *= .75 + .4 * fbm(vec2(u.x, vP.z)); shade = .34; sunny = 0.; }
else if (kind == ${DAY}) { c *= .8 + .3 * noise(vec2(u.x * 1.4, u.y * 3.)); shade = .3; sunny = 0.; add = ${night} ? c * .16 : (uSunCol * .3 + uSky) * c * .55; }
else if (kind == ${METAL}) {
  c *= .9 + .16 * fbm(vP.xy * 1.6); if (n.z > .5) { float clear = smoothstep(22., 7., far); c *= 1. - .3 * clear * standsLine(u.y * ${deep.toFixed(2)}, .05, .012); c *= 1. - .4 * smoothstep(40., 12., far) * standsLine(u.x, 1.95, .02); c = mix(c, vec3(.62, .45, .04), 0.); shade = .88; } else shade = .5;
}
else if (kind == ${FRAME}) {
  float x = fract(u.x / 1.3) - .5, z = fract(vP.z / .95) - .5; float pole = max(max(band(x * 1.3, .06), band(z * .95, .05)), band((abs(x) - abs(z)) * .8, .035)); c = mix(vec3(.012), c * 1.1, pole * mix(.45, 1., smoothstep(90., 25., far))); shade = mix(.35, .75, pole); sunny = pole * .5;
}
else if (kind == ${WOOD}) { c *= (.8 + .34 * hash(vec2(floor(u.y * 6.), 3.))) * (.9 + .2 * noise(vec2(u.x * 3., u.y * 40.))); c *= 1. - .5 * smoothstep(40., 10., far) * band((fract(u.y * 6.) - .5) * .124, .008); shade = .8; }
else if (kind == ${WHEEL}) {
  c *= (.84 + .26 * fbm(vP.xy * .8)) * standsStain(vP.xy, .25, far); if (n.z > .5) { float line = standsLine(u.x, .92, .05); c = mix(c, vec3(.72), .8 * line * smoothstep(90., 30., far)); shade = .9; } else shade = .85;
}
else if (kind == ${SHUT}) { c *= .75 + .4 * smoothstep(.1, .5, abs(fract(vP.z / .1) - .5)) * smoothstep(60., 15., far); shade = .7; }
else if (kind == ${REAR}) {
  c *= standsDirt(u.x * .8, vP.z * .7) * standsStain(vec2(u.x, vP.z), .4, far); if (n.z < .5) { float close = smoothstep(120., 30., far); c *= 1. + .16 * band((fract(u.x / 6.9) - .5) * 6.9, .55); c *= 1. - .3 * close * (band((fract(u.x / 6.9) - .5) * 6.9 - .28, .03) + band((fract(u.x / 6.9) - .5) * 6.9 + .28, .03)); c *= 1. - .22 * close * standsLine(vP.z, 1.2, .015); shade = .9; }
}
else if (kind == ${EDGE}) { c *= (.82 + .3 * fbm(vP.xy * 1.2)) * standsStain(vP.xy, .5, far); c *= 1. - .3 * smoothstep(60., 15., far) * standsLine(u.x, 3.6, .02); }
else if (kind == ${CLOTH}) {
  float close = 1. - smoothstep(12., 45., far);
  c *= .82 + .3 * fbm(vec2(u.x * 1.5, u.y * 2.));
  shade = .54 + .37 * smoothstep(.04, .76, u.y);
  if (close > 0. && n.z > .5) {
    float depth = -vP.y - ${(stadium.shell.stands.player.frame_at + .3).toFixed(2)};
    float ripple = fbm(vec2(depth * 8., u.y * 22.)) - .5;
    float fold = fract((depth + .12 + .025 * ripple) / .475 + .5) - .5;
    float crease = 1. - smoothstep(.0, .15, abs(fold)), side = smoothstep(-.05, .05, fold) * 2. - 1.;
    float hem = 1. - u.y + .008 * ripple;
    n = normalize(n + close * vec3(.16 * ripple, .2 * (2. * fold - side), 0.));
    c *= 1. + close * (.58 * ripple + .19 * crease - .34 * side * crease + .34 * band(hem - .016, .016) - .34 * band(hem, .016));
  }
}
else if (kind == ${DOOR}) {
  float frame = abs(u.x) - 1.6;
  c *= 1. - .74 * max(band(u.x, .028), band(frame, .04));
  c *= 1. - .21 * step(.0, frame);
  sunny = 0.; shade = .68 - .51 * smoothstep(.24, 1., u.y);
}`

export const stepFinish = `if (kind == ${KIND.step} && far < 29.) {
  float near = 1. - smoothstep(8., 29., far);
  if (n.z > .5) {
    shade = mix(shade, mix(.55, .26, smoothstep(.06, .57, u.y)), near);
    c *= 1. - .48 * near * smoothstep(.84, 1., u.y);
    c *= 1. + .28 * near * band(u.y, .027);
    sunny = mix(sunny, mix(.4, .04, smoothstep(.1, .53, u.y)), near);
  } else shade = mix(shade, .29 + .21 * u.y, near);
  c *= standsStain(n.z > .5 ? vP.xy : vec2(u.x, vP.z), .7, far);
}`
