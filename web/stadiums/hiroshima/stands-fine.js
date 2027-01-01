import { stadium } from './geometry.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const CAST = 50, PRE = 51, FLOOR = 52, RIB = 53, HOLE = 54, LIT = 55, WOOD = 56, BOARD = 57, TILE = 58, DOOR = 59, STAIR = 60, NOSE = 61, FORM = 62, OVER = 63, SMOOTH = 64, night = 'uFlood > .5', { z: holeZ, gap: holeGap, panel, seam } = stadium.shell.stands.vip.holes, { seam: joint } = stadium.shell.stands.tunnel
const pale = albedo(0xd0d0c9, 1.65), wall = albedo(0xc6cac9), box = albedo(0xd6d7d4), step = albedo(0xc9ccce), shaded = albedo(0xa9adb0, 1.1), upper = albedo(0xb5b4b0, 1.47), smooth = albedo(0xc4c7c8, 0.92), gate = albedo(0xcbcecc, 0.9)

export const looks = {
  step_terrace: [step, KIND.step], step_riser: [step, KIND.step], step_side: [step, CAST], step_aisle: [step, STAIR], step_bare: [step, FLOOR], step_stair: [step, STAIR], step_nosing: [step, NOSE], step_crossaisle: [step, FLOOR], step_tactile: [albedo(0xa4a8aa), TILE], seat_wheelchair: [albedo(0xbfc2c3), FLOOR],
  step_balcony: [albedo(0xb9b1a5, 1.2), FLOOR], step_movable: [albedo(0x8e9398), KIND.step], step_movable_curtain: [albedo(0x1a1b1f, 1), KIND.plain], step_upper_terrace: [upper, FLOOR],
  wall_front_long: [pale, PRE], wall_front_end: [pale, PRE], wall_bench_recess: [pale, PRE], wall_front_gate: [albedo(0xb4b7b5), DOOR], door_pitch_stair: [albedo(0xb4b7b5), DOOR], wall_gate_side: [wall, CAST], wall_se_gate_side: [gate, CAST], wall_gate_beam: [gate, CAST], wall_se_landing: [gate, CAST],
  door_corner_gate: [shaded, CAST], door_se_gate: [shaded, CAST], door_player_tunnel: [albedo(0x24262a, 1), HOLE], wall_tunnel_top: [box, OVER], wall_tunnel_side: [box, CAST], wall_pitch_stair: [step, STAIR],
  room_vip_box: [box, CAST], wall_vip_front: [box, FORM], wall_vip_top: [box, PRE], door_vip: [albedo(0x5d4a3a, 1), WOOD], wall_slab_3f: [wall, PRE], room_3f_board: [albedo(0x4a62b4, 1.2), KIND.plain], wall_3f_low: [box, PRE], wall_corner_view: [wall, CAST],
  wall_ribbon_board: [albedo(0x15171c, 1), BOARD], wall_terrace_lip: [albedo(0xb1b2b0, 0.85), CAST], wall_terrace_panel: [albedo(0x9da4ad, 1.2), RIB],
  door_back_vomitory: [smooth, SMOOTH], wall_back_vomitory_box: [box, SMOOTH], wall_mouth_side: [smooth, SMOOTH], door_south_lower: [albedo(0x6b625a, 1), HOLE], door_north_vomitory: [albedo(0x8a6848, 1), HOLE], door_south_upper: [albedo(0xcfc4b0, 1), LIT], door_upper_vomitory: [albedo(0xd2d2ce, 1), LIT], wall_north_vomitory_board: [box, SMOOTH],
  wall_upper_front: [albedo(0x9aa1a8, 1.2), RIB], wall_upper_side: [wall, CAST], wall_south_cross: [step, CAST], wall_south_back: [wall, CAST], wall_south_end: [wall, CAST]
}

export const pieces = {}

export const head = `
float standsDirt(float x, float z) { return (.84 + .3 * fbm(vec2(x * .55, z * .9 + x * .07))) * (1. - .16 * smoothstep(.55, .85, noise(vec2(x * 5.3, z * .45 + 3.)))); }
float standsStain(vec2 q, float amount, float far) { float near = smoothstep(30., 8., far); return near > 0. ? 1. + near * amount * (.55 * noise(q * 5.) + .35 * noise(q * 14.) - .45 + .35 * smoothstep(14., 5., far) * (noise(q * 47.) - .5)) : 1.; }
float standsStreak(float x, float z, float far) { float near = smoothstep(30., 8., far); return near > 0. ? 1. + near * .16 * (noise(vec2(x * 13., z * .8)) - .5) : 1.; }
float standsTone(float x, float each, float amount) { return 1. + amount * (hash(vec2(floor(x / each), 7.)) - .5); }
#define standsLine(x, each, wide) band((fract((x) / (each)) - .5) * (each), wide)`

export const kinds = `if (kind == ${CAST}) {
  c *= standsDirt(u.x, vP.z) * standsStain(vec2(u.x, vP.z), .8, far);
  if (n.z < .5) {
    float close = smoothstep(45., 12., far); vec2 q = (fract(vec2(u.x / .45, vP.z / .45 + .5)) - .5) * .45;
    c *= 1. - .3 * close * max(standsLine(u.x, 1.8, .014), standsLine(vP.z, .9, .01)); c *= 1. - .6 * smoothstep(20., 7., far) * smoothstep(.02, .012, length(q)); shade = .92;
  }
}
else if (kind == ${FORM}) {
  c *= standsDirt(u.x, vP.z) * standsStain(vec2(u.x, vP.z), .8, far);
  if (n.z < .5) { float x = abs(u.x) - ${seam.toFixed(3)}; vec2 q = vec2((fract(x / ${holeGap.toFixed(4)}) - .5) * ${holeGap.toFixed(4)}, vP.z - ${holeZ.toFixed(3)}); c *= 1. - .4 * smoothstep(45., 12., far) * standsLine(x + ${(panel / 2).toFixed(3)}, ${panel.toFixed(3)}, .014); c *= 1. - .75 * smoothstep(20., 7., far) * smoothstep(.019, .012, length(q)); shade = .92; }
}
else if (kind == ${PRE} || kind == ${OVER}) {
  float close = smoothstep(70., 25., far), seam = kind == ${OVER} ? band(abs(u.x) - ${joint.toFixed(3)}, .022) : standsLine(u.x, 2.5, .022); c *= (.55 + .5 * standsDirt(u.x, vP.z)) * standsStain(vec2(u.x, vP.z * 1.4), n.z < .5 ? .6 : .4, far) * (n.z < .5 ? standsStreak(u.x, vP.z, far) : 1.) * standsTone(u.x + 1.25, 2.5, .1);
  c *= 1. - .5 * seam * mix(.35, 1., close); if (n.z < .5) { c *= 1. - .16 * smoothstep(.3, .0, vP.z); vec2 q = vec2((fract(u.x / 1.25 + .1) - .5) * 1.25, (fract(vP.z / .62) - .5) * .62); c *= 1. - .5 * smoothstep(20., 7., far) * smoothstep(.025, .015, length(q)); }
}
else if (kind == ${FLOOR}) {
  c *= (.8 + .3 * fbm(vP.xy * .8)) * standsStain(vP.xy, .3, far) * standsTone(u.x + 1.5, 3., .08); c *= 1. - .3 * smoothstep(50., 15., far) * standsLine(u.x, 3., .015); shade = .92;
}
else if (kind == ${RIB}) { float t = abs(fract(u.x / .25) - .5) * 2., clear = clamp(1.5 - fwidth(u.x) / .12, 0., 1.); if (n.z < .5) c *= mix(.86, .62 + .5 * smoothstep(.25, .45, t), clear); c *= .92 + .16 * fbm(vec2(u.x * .8, vP.z * 1.5)); c *= 1. - .35 * standsLine(u.x, 3., .02) * smoothstep(60., 25., far); }
else if (kind == ${HOLE}) { c *= .8 + .4 * fbm(vec2(u.x, vP.z)); bool warm = c.r > c.b * 1.6; shade = warm ? .6 : u.x > 50. ? .42 : .5; sunny = 0.; if (warm) add = c * .22; }
else if (kind == ${LIT}) {
  bool south = c.b < c.r * .95; shade = .7; sunny = 0.; c *= .9 + .2 * fbm(vec2(u.x, vP.z)); if (south && u.x > 50. && u.y < .55) c = vec3(.5, .33, .17);
  if (u.x > 50. && !south) {
    float x = u.x - 100., side = min(x - .2, 1.6 - x), door = smoothstep(.0, .03, min(side, .84 - u.y)), frame = smoothstep(.0, .03, min(side + .07, .88 - u.y));
    c = mix(c, vec3(.05), frame); add = (${night} ? vec3(.5, .42, .3) : (uSunCol * .67 + uSky) * .42 * vec3(.95, .97, 1.) * (.75 + .4 * u.y)) * door; c *= 1. - door;
  }
  add += c * (${night} ? .25 : south ? .55 : .3);
}
else if (kind == ${WOOD}) {
  shade = .22; sunny = 0.; c *= (.82 + .3 * hash(vec2(floor(u.x / .45), 3.))) * (1. - .5 * standsLine(u.x, .45, .012));
  if (u.x > 50.) { float x = u.x - 100., glass = step(1.4, x) * step(x, 6.3) * step(u.y, .78) * (1. - max(standsLine(x - 1.4, .98, .07), band(u.y - .4, .015))); add = vec3(.75, .52, .28) * glass * (${night} ? .5 : .34) * (.55 + .6 * noise(vec2(x * 1.7, u.y * 2.))); }
}
else if (kind == ${BOARD}) {
  float seam = standsLine(u.x, .96, .012), close = smoothstep(40., 10., far); if (n.z < .5) c *= 1. + .5 * seam * close;
  if (n.z < .5) { float tile = floor(u.x / 11.52), k = fract(u.x / 11.52); add = mix(${night} ? uTeam * .9 : vec3(.21, .18, .72), vec3(.75), step(.62, hash(vec2(tile, 5.))) * smoothstep(.0, .06, k - u.y * .06) * smoothstep(.0, .06, .55 - k + u.y * .06)) * (${night} ? .5 : uSunCol.r > 0. ? 1.2 : .6) * (1. - .25 * seam); c = vec3(.015); }
}
else if (kind == ${TILE}) { vec2 q = (fract(vP.xy / .06) - .5) * .06; float close = smoothstep(14., 4., far); c *= mix(.92, .78 + .4 * smoothstep(.02, .014, length(q)), close); }
else if (kind == ${STAIR}) { c *= (.55 + .5 * standsDirt(u.x * 1.6, vP.z * 1.3)) * standsStain(n.z > .5 ? vP.xy : vec2(u.x, vP.z), .4, far); shade = n.z > .5 ? .97 : .82; }
else if (kind == ${NOSE}) { c *= mix(.42, .95, smoothstep(8., 40., far)); }
else if (kind == ${SMOOTH}) { c *= (.72 + .36 * standsDirt(u.x * .8, vP.z * .8)) * standsStain(vec2(u.x, vP.z), .5, far); if (n.z < .5) { c *= 1. - .22 * smoothstep(45., 12., far) * standsLine(u.x, 1.8, .008); shade = .95; } }
else if (kind == ${DOOR}) { c *= .92 + .12 * fbm(vec2(u.x * 2., vP.z * 3.)); if (n.z < .5) shade = .85; }`
