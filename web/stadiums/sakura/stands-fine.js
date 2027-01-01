import { d, stadium } from './geometry.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

export const LINER = 69
const CAST = 50, TREAD = 51, STAIR = 52, ROUGH = 53, STONE = 54, FLOOR = 55, HOLE = 56, PAINT = 57, BAND = 58, SOUTH = 59, WHITE = 60, LOUVRE = 61, BLOCK = 62, SHEET = 63, LINE = 64, PLATE = 65, OLD = 66, DOOR = 67, MOUTH = 68
const { seams: J, back: { mouths: gate, walk } } = stadium.shell.stands, f = v => v.toFixed(3)
const shaded = hex => albedo(hex, 0.8), lower = albedo(0xd2d2cc, 1.7), upper = albedo(0xc4c5c0, 1.1), stone = albedo(0xb3ac9b, 1.9), north = albedo(0xc9cac4, 1.6), tan = albedo(0xd4bb97, 1.9), red = albedo(0x943746, 1), pink = albedo(0xd9094f, 1.8), dark = albedo(0x1c1a19, 1), pale = albedo(0xe9e7e0, 1.8), cap = albedo(0xe2e0d8, 1.7)

export const looks = {
  step_main_lower: [lower, STAIR], terrace_main_lower: [albedo(0xc6c7c4, 1.6), KIND.step], walk_main_lower: [lower, FLOOR], step_main_club: [albedo(0xa59c8f, 1.1), STAIR], terrace_main_club: [albedo(0xa59c8f, 1.1), TREAD], step_main_upper: [upper, STAIR], terrace_main_upper: [upper, KIND.step], walk_main_upper: [albedo(0xa5a7a8, 1.3), FLOOR],
  step_back: [stone, STONE], terrace_back: [albedo(0x8d8779, 1.7), ROUGH], walk_back: [albedo(0xa8a395, 1.8), FLOOR], step_north: [north, STAIR], terrace_north: [albedo(0xb4b6b2, 1.5), KIND.step], walk_north: [albedo(0xb4b6b2, 1.5), FLOOR], step_south: [tan, SOUTH], terrace_south: [albedo(0xcfb087, 1.9), SOUTH], walk_south: [tan, FLOOR], step_south_line: [albedo(0xe6b12e, 1.9), LINE],
  wall_main_front: [albedo(0xdcdcd6, 1.7), CAST], wall_main_low_side: [lower, CAST], wall_main_raised: [albedo(0xd2d2cc, 1.4), CAST], gate_main_low_wide: [albedo(0xcdbfa6, 1), CAST], gate_main_low_red: [red, PAINT], gate_main_low_dark: [albedo(0x6a5c4d, 1), HOLE], gate_main_low_end: [albedo(0xb9b2a4, 1), CAST], gate_main_low_end_red: [red, PAINT],
  wall_main_upper_front: [albedo(0xc8cac6, 0.88), CAST], gate_main_upper: [albedo(0xc4c5c0, 1.1), CAST], gate_main_upper_red: [red, PAINT], gate_main_upper_dark: [dark, HOLE], gate_main_upper_line: [albedo(0xd9b340, 1.2), LINE], gate_main_upper_pink: [albedo(0xe4408c, 1.1), PLATE],
  wall_main_rear: [shaded(0x9fa19f), BLOCK], wall_main_rear_pipe: [shaded(0x8b8f91), KIND.steel], wall_main_rear_pedestal: [albedo(0xb8b9b3, 0.95), CAST], wall_main_end_upper: [albedo(0xa6a8a6, 1.1), CAST], wall_main_end_lower: [albedo(0xc4c5c0, 1.4), CAST], wall_main_end_cap: [cap, WHITE], wall_main_end_step: [albedo(0xc4c5c0, 1.4), CAST], wall_main_end_step_dark: [dark, HOLE],
  wall_main_south_outer: [albedo(0xdededa, 1.6), CAST], wall_main_south_door: [albedo(0x26282a, 1.2), DOOR], wall_main_south_louvre: [albedo(0x9a5a48, 1.3), LOUVRE],
  wall_back_front: [albedo(0x171d1d, 1.6), BAND], wall_back_front_inner: [albedo(0xb0ab99, 1.7), OLD], wall_back_front_beam: [albedo(0xe6e6e1, 1.7), WHITE], wall_back_ne_low: [albedo(0xd6c5a6, 1.9), OLD], side_back_ne_ramp: [albedo(0xc2bba9, 1.8), OLD], wall_back_ne_panel: [albedo(0x8f9ba6, 1.6), SHEET], wall_back_ne_roof: [albedo(0xc2c6c7, 1.8), SHEET], wall_back_ne_dark: [dark, HOLE], wall_back_se_low: [albedo(0x7a6a52, 1.4), OLD], side_back_se_steps: [albedo(0xb5ac98, 1.8), OLD],
  wall_back_mid_low: [albedo(0xdcdcd4, 1.7), WHITE], wall_back_upper_front: [albedo(0xa19e92, 1.6), OLD], gate_back: [pink, MOUTH], gate_back_dark: [dark, HOLE], gate_back_end_slab: [albedo(0xd9d9b9, 1.8), WHITE], wall_back_rear: [albedo(0xa09c90, 1.2), OLD], wall_back_end: [albedo(0xbcae93, 1.7), OLD], wall_back_end_cap: [albedo(0xd8d2c0, 1.8), WHITE],
  wall_north_front: [albedo(0xcfd0ca, 1.6), CAST], wall_north_mid: [albedo(0xb4b8b8, 1.3), CAST], gate_north: [albedo(0xd8d9d4, 1.4), CAST], gate_north_red: [red, PAINT], gate_north_dark: [dark, HOLE], wall_north_end: [albedo(0xd8d2c0, 2.6), CAST], wall_north_end_cap: [albedo(0xeeeeea, 1.8), WHITE],
  wall_south_front: [pale, WHITE], wall_south_mid: [pale, WHITE], wall_south_rear: [pale, WHITE], wall_south_side: [albedo(0xe2dfd6, 1.8), WHITE], base_south_front: [pale, WHITE]
}

export const pieces = {}

export const head = `
float standsDirt(float x, float z) { return (.84 + .3 * fbm(vec2(x * .5, z * .9 + x * .07))) * (1. - .17 * smoothstep(.52, .85, noise(vec2(x * 4.7, z * .4 + 3.)))); }
float standsStain(vec2 q, float amount, float far) { float near = smoothstep(34., 8., far); return near > 0. ? 1. + near * amount * (.55 * noise(q * 5.) + .35 * noise(q * 14.) - .45 + .35 * smoothstep(14., 5., far) * (noise(q * 47.) - .5)) : 1.; }
float standsStreak(float x, float z, float far) { float near = smoothstep(45., 10., far); return near > 0. ? 1. + near * .2 * (noise(vec2(x * 12., z * .8)) - .5) : 1.; }
float standsGrit(vec2 q, float far) { float near = smoothstep(12., 3., far); return near > 0. ? 1. + near * .5 * (noise(q * 95.) - .5) : 1.; }
#define standsLine(x, each, wide) band((fract((x) / (each)) - .5) * (each), wide)
float standsTone(float x, float each, float amount) { return 1. + amount * (hash(vec2(floor(x / each + .5), 7.)) - .5); }`

export const kinds = `if (kind == ${LINER}) { if (uFlood < .5) indirect = mix(1., .3, smoothstep(0., -.6, dot(n.xy, inward(vP.xy)))); }
else if (kind == ${CAST}) {
  hollow = 1.; if (uFlood > .5 && vP.y < -${f(d.front_wall_main)} && abs(n.x) > .7 && abs(vP.x) > ${f(stadium.shell.stands.main_upper.end[0] - 1.5)}) c *= .3;
  vec2 q = n.z < .5 ? vec2(u.x, vP.z) : vP.xy; c *= standsDirt(u.x, vP.z) * standsStain(q, .55, far) * standsTone(u.x, ${f(J.form)}, .08);
  if (n.z < .5) { 
    float close = smoothstep(90., 20., far); vec2 hole = (fract(vec2(u.x, vP.z) / ${f(J.hole)} + .25) - .5) * ${f(J.hole)}; c *= standsStreak(u.x, vP.z, far);
    c *= (1. - .34 * mix(.4, 1., close) * standsLine(u.x, ${f(J.form)}, .018)) * (1. - .14 * close * standsLine(vP.z + .3, ${f(J.lift)}, .01)) * (1. - .45 * smoothstep(20., 7., far) * smoothstep(.024, .014, length(hole))); shade = .92;
  } else c *= 1. - .25 * smoothstep(50., 15., far) * standsLine(u.x, ${f(J.form * 2)}, .02);
}
else if (kind == ${TREAD}) {
  c *= (.82 + .3 * fbm(vP.xy * .9)) * standsStain(n.z > .5 ? vP.xy : vec2(u.x, vP.z), .35, far); shade = n.z > .5 ? mix(.8, .55, smoothstep(.2, .9, u.y)) : .5; sunny = .4;
}
else if (kind == ${STAIR}) {
  c *= (.84 + .28 * fbm(vP.xy * 1.1)) * standsStain(n.z > .5 ? vP.xy : vec2(u.x, vP.z), .4, far); shade = n.z > .5 ? .94 : mix(.45, 1., smoothstep(.0, .55, u.y));
  if (vP.y < -${f(d.front_wall_main)}) add += c * (uSky * .38 + uBounce * .85) * (n.z > .5 ? .6 : .85);
  if (n.z > .5) { float clear = smoothstep(70., 14., far); c *= 1. + .16 * clear * smoothstep(.16, .0, u.y); c *= 1. - .2 * clear * smoothstep(.8, 1., u.y); }
}
else if (kind == ${STONE}) {
  vec2 q = n.z > .5 ? vP.xy : vec2(u.x, vP.z); float high = step(60., vP.y); c *= (.72 + .46 * fbm(q * 1.3)) * standsStain(q, .7, far) * standsGrit(q, far) * mix(.92, 1.1, high); shade = n.z > .5 ? .94 : mix(.42, .82, smoothstep(.0, .55, u.y));
  if (n.z < .5) add += c * (uSky * .14 + uBounce * .57);
  if (n.z > .5) { float clear = smoothstep(45., 12., far); c *= 1. + .14 * clear * smoothstep(.16, .0, u.y); c *= 1. - .3 * clear * smoothstep(.75, 1., u.y); }
}
else if (kind == ${ROUGH}) {
  float away = smoothstep(16., 50., far); vec2 q = n.z > .5 ? vP.xy : vec2(u.x, vP.z); c *= (.7 + .5 * fbm(q * 1.2)) * standsStain(q, .8, far) * standsGrit(q, far);
  if (n.z > .5) { shade = mix(.68, .42, smoothstep(.1, .8, u.y)); sunny = mix(.65, .3, smoothstep(.45, .8, u.y)); }
  else { shade = .55; sunny = .3; float strip = step(${f(J.strip[0])}, u.y) * step(u.y, ${f(J.strip[1])}); c = mix(c, vec3(.27, .31, .32) * (.85 + .3 * noise(vec2(u.x * 7., u.y))) * (1. - .5 * standsLine(u.x, 1.8, .008)), strip * smoothstep(40., 12., far)); }
  c = mix(c, uSunCol.r > 0. ? vec3(.085, .075, .068) : vec3(.055, .05, .048), away * (n.z > .5 ? .5 : .85)); if (uSunCol.r > 0.) shade = mix(shade, .6, away); else shade *= mix(1., .6, away);
}
else if (kind == ${FLOOR}) {
  hollow = 1.;
  c *= (.78 + .34 * fbm(vP.xy * .55)) * standsStain(vP.xy, .4, far) * standsTone(u.x, ${f(J.floor)}, .07); if (n.z > .5) { c *= 1. - .3 * smoothstep(60., 15., far) * standsLine(u.x, ${f(J.floor)}, .016); c *= 1. - .22 * smoothstep(.12, .0, min(u.y, 1. - u.y)); shade = .88; } else shade = .75;
}
else if (kind == ${HOLE}) { c *= .75 + .4 * fbm(vec2(u.x, vP.z)); shade = uFlood < .5 && sheltered(vP) ? .11 : .32; sunny = 0.; if (uFlood > .5 && c.r > .03) add = c * vec3(.5, .42, .3); }
else if (kind == ${PAINT}) {
  c *= (.86 + .24 * fbm(vec2(u.x * .7, vP.z * 1.1))) * standsStain(vec2(u.x, vP.z), .25, far); if (n.z < .5) { c *= standsStreak(u.x, vP.z, far) * (1. - .22 * smoothstep(60., 15., far) * standsLine(u.x, ${f(J.form)}, .012)); c *= 1. - .18 * smoothstep(.12, .0, u.y); shade = .9; }
}
else if (kind == ${MOUTH}) {
  float slope = clamp((vP.y - ${f(gate.front)}) / ${f(gate.top[1][0] - gate.front)}, 0., 1.);
  float edge = mix(${f(gate.top[0][1])}, ${f(gate.top[1][1])}, slope) - vP.z;
  float inside = smoothstep(${f(gate.front)}, ${f(gate.beam[1])}, vP.y) * smoothstep(.05, 1.2, edge);
  float foot = smoothstep(0., .75, vP.z - ${f(walk)});
  c *= (.91 + .17 * fbm(vec2(vP.y * .84, vP.z * 1.2))) * (.57 + .43 * foot);
  c *= 1. + .32 * band(edge - .04, .045);
  shade = .82 - .58 * inside; sunny = .82 - .77 * inside;
}
else if (kind == ${BAND}) {
  c *= .8 + .4 * noise(vec2(u.x * .6, u.y * 1.5)); if (n.z < .5) { float close = smoothstep(110., 30., far); c *= standsTone(u.x, ${f(J.band)}, .35); c += .012 * close * standsLine(u.x, ${f(J.band)}, .03); shade = .85; }
}
else if (kind == ${SOUTH}) {
  vec2 q = n.z > .5 ? vP.xy : vec2(u.x, vP.z); c *= (.76 + .4 * fbm(q * .9)) * standsStain(q, .7, far) * standsTone(u.x, ${f(J.south)}, .1); c = mix(c, vec3(dot(c, vec3(.34))) * 1.25, .45 * smoothstep(.55, .8, noise(q * 2.3)));
  float clear = smoothstep(45., 10., far); c *= 1. - .7 * mix(.3, 1., clear) * standsLine(u.x, ${f(J.south)}, .022); c *= 1. - .25 * clear * smoothstep(.86, 1., u.y) * step(.5, n.z); shade = n.z > .5 ? .9 : .75;
}
else if (kind == ${WHITE}) {
  vec2 q = n.z > .5 ? vP.xy : vec2(u.x, vP.z); c *= (.84 + .22 * fbm(q * .7)) * standsStain(q, .3, far); if (n.z < .5) c *= standsStreak(u.x, vP.z, far); c = mix(c, c * vec3(.8, .74, .64), .5 * smoothstep(.62, .82, noise(q * vec2(1.7, 3.1))));
  c *= 1. - .5 * smoothstep(80., 15., far) * standsLine(u.x, ${f(J.white)}, .02);
}
else if (kind == ${LOUVRE}) { c *= .55 + .6 * smoothstep(.1, .5, abs(fract(vP.z / .09) - .5)); shade = .8; }
else if (kind == ${BLOCK}) {
  c *= standsDirt(u.x * .8, vP.z * .8) * standsStain(vec2(u.x, vP.z), .4, far); if (n.z < .5) { vec2 g = ${`vec2(${J.block.map(f)})`}, k = floor(vec2(u.x, vP.z) / g + .5); float close = smoothstep(130., 40., far); c *= 1. + .14 * (hash(k) - .5); c *= 1. - .34 * mix(.35, 1., close) * max(standsLine(u.x, g.x, .022), standsLine(vP.z, g.y, .018)); shade = .85; }
}
else if (kind == ${SHEET}) { float t = abs(fract(u.x / .2) - .5) * 2., clear = clamp(1.5 - fwidth(u.x) / .1, 0., 1.); if (n.z < .5) c *= mix(.9, .72 + .36 * smoothstep(.25, .5, t), clear); c *= .88 + .2 * fbm(vec2(u.x * .7, vP.z * 1.5)); c *= 1. - .35 * standsLine(u.x, 1.8, .02) * smoothstep(70., 25., far); }
else if (kind == ${LINE}) { float wear = noise(vec2(u.x * 9., vP.x * 3.7 + vP.y)) * .6 + noise(vP.xy * 31.) * .4; c = mix(c, vec3(.32, .25, .16), .8 * smoothstep(.58, .78, wear) * smoothstep(45., 10., far)); }
else if (kind == ${PLATE}) { float d = max(abs(fract(u.y) - .5), 0.); c *= .92 + .1 * smoothstep(.5, .3, d); shade = .9; }
else if (kind == ${OLD}) {
  vec2 q = n.z > .5 ? vP.xy : vec2(u.x, vP.z); c *= (.72 + .42 * fbm(q * vec2(.6, 1.1))) * standsStain(q, .9, far) * standsGrit(q, far);
  if (n.z < .5) { c *= standsStreak(u.x, vP.z, far) * standsStreak(u.x * .37, vP.z * .5, far); c = mix(c, c * vec3(.6, .57, .52), .42 * smoothstep(.55, .85, noise(vec2(u.x * 2.6, vP.z * .5)))); c *= 1. - .35 * smoothstep(80., 18., far) * standsLine(u.x, ${f(J.old)}, .02); shade = .9; }
}
else if (kind == ${DOOR}) { c *= .9 + .15 * noise(vec2(u.x * 3., vP.z * 2.)); c = mix(c, vec3(.5), band(u.x - ${f(stadium.shell.stands.main.south_outer.door.slice(0, 2).reduce((a, b) => a + b) / 2)}, .03)); }`
