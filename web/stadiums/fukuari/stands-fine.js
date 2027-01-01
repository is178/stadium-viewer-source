import { light } from './stands.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const ROW = 50, AISLE = 51, WALK = 52, WALL = 53
const kindOf = name => /_front_wall(_rest)?$/.test(name) ? KIND.concrete : /^main_(front_wall|corner_ramp)_low$/.test(name) ? KIND.plain : /_(tread|riser)$/.test(name) ? ROW : /aisle/.test(name) ? AISLE : /stairs(_rest)?$/.test(name) ? KIND.steel : /^(entrance|corner_passage_inside)$/.test(name) ? KIND.plain : /walkway|rear_wall|rear_platform/.test(name) ? WALK : WALL
const shaded = name => /walkway|rear_wall|inside|_end$/.test(name)
const divide = { back_walkway: 2.76, south_walkway: 0.88, main_front_wall_low: 5, main_corner_ramp_low: 5 }
const lightOf = name => divide[name] ?? (/_upper_wall_(low|rest)$/.test(name) ? 1.15 : /aisle/.test(name) ? 4.0 : /_stairs/.test(name) ? 3.5 : shaded(name) ? 0.6 : 1.9)
export const looks = Object.fromEntries(Object.entries(light).map(([name, colour]) => [name, [albedo(colour, lightOf(name)), kindOf(name)]]))
export const pieces = {}

export const head = `
float fkDrip(float x, float down) { return smoothstep(.45, .95, noise(vec2(x * 5.3, 1.7)) * .6 + noise(vec2(x * 1.7, 4.1)) * .5) * smoothstep(2.4, 0., down) * smoothstep(-.02, .06, down); }
float fkAlong(vec3 n, vec3 p) { return abs(n.x) > abs(n.y) ? p.y : p.x; }`

// 共通の打ち放しの粒（surface.js の kind 1・14・120 と同じ。番号を変えると付かなくなるので、ここで付ける）。
const grain = `{ vec2 plane = abs(n.z) > .5 ? vP.xy : vec2(fkAlong(n, vP), vP.z), fp = fwidth(plane); float size = max(fp.x, fp.y);
    if (size < .35) { float rinse = pore(plane * vec2(.92, .45)) - .5, stone = pore(plane * 8.3) - .5, sand = pore(plane * 61.) - .5, grit = pore(plane * 329.) - .5, dust = 1. - smoothstep(.005, .025, size);
      c *= 1. + .13 * rinse + .133 * stone + .24 * sand + .35 * grit; c *= 1. - .145 * dust * smoothstep(.25, .47, grit + stone * .2); c *= mix(vec3(1.), vec3(1.041, 1., .94), smoothstep(.05, .43, rinse)); } }`
// 段の明るさは kinds.js の KIND.step と同じ（遠くでは同じ色に寄せる）。そこに、鼻の線、奥の目地、横の目地、汚れ、上がる面の垂れを足す。
export const kinds = `if (kind == ${ROW}) {
  bool tread = n.z > .5, night = uFlood > .5; float away = smoothstep(14., 45., far), near = smoothstep(32., 6., far);
  shade = tread ? mix(night ? .62 : .8, night ? .4 : .5, smoothstep(.1, .8, u.y)) : .5; sunny = tread ? mix(.6, .3, smoothstep(.45, .8, u.y)) : .3; if (uSunCol.r > 0.) { shade *= .42; sunny *= 1.12; }
  c *= .65 * (.8 + .3 * fbm(vec2(u.x * .7, vP.z * 1.3))); ${grain}
  if (tread) {
    c *= 1. + .18 * band(u.y - .02, .035) * near; c *= 1. - .32 * band(u.y - .975, .025) * near; c *= 1. - .22 * band(fract(u.x / 4.8) - .5, .0035) * near;
    c *= 1. - .14 * smoothstep(.5, .85, fbm(vec2(u.x * 1.9, u.y * 2.4 + vP.z * 3.))) * near;
  } else { c *= 1. - .24 * fkDrip(u.x, (1. - u.y) * .45); c *= 1. - .25 * band(u.y - .96, .06) * near; }
  c = mix(c, night ? vec3(.05, .055, .06) : vec3(.15, .155, .16), away * (tread ? .55 : .9)); shade = night ? shade * mix(1., .6, away) : mix(shade, .65, away);
}
else if (kind == ${AISLE}) {
  bool tread = n.z > .5, night = uFlood > .5; float away = smoothstep(14., 45., far), near = smoothstep(30., 5., far);
  c *= .86 + .3 * fbm(vec2(u.x * .7, vP.z * 1.3 + u.x * .1)); shade = night ? .75 : .8; ${grain}
  if (tread) {
    float d = u.y * .8, ribs = band(d - .045, .018) + band(d - .085, .018) + band(d - .125, .018);
    c *= 1. - .42 * ribs * near; c *= 1. + .1 * band(d - .17, .02) * near; c *= 1. + .12 * band(u.y - .01, .02) * near;
    float x = abs(fract(u.x / 1.1) - .5) * 1.1, plate = step(.55, hash(vec2(floor(vP.z * 2.6), floor(u.x / 1.1)))) * near;
    c *= 1. - .3 * plate * (band(x - .26, .012) * step(d, .66) * step(.3, d) + (band(d - .3, .012) + band(d - .66, .012)) * step(x, .26));
    c *= 1. - .12 * smoothstep(.55, .9, fbm(vec2(u.x * 2.1, d * 3. + vP.z * 2.))) * near;
  } else { shade *= .8; c *= 1. - .2 * fkDrip(u.x, (1. - u.y) * .45); c *= 1. - .22 * band(u.y - .95, .08) * near; }
  if (night) c = mix(c, vec3(.06), away * .5);
}
else if (kind == ${WALK}) {
  float near = smoothstep(40., 8., far), x = fkAlong(n, vP); c *= .8 + .3 * fbm(vP.xy * .8) + .07 * noise(vP.xy * 3.1); ${grain}
  if (n.z > .5) { c *= 1. - .26 * band(fract(u.x / 3.6) - .5, .004) * near; c *= 1. - .12 * smoothstep(.55, .85, fbm(vP.xy * 1.7)) * near; shade = .9; }
  else { c *= .9 - .2 * fkDrip(x, (1. - u.y) * .6); shade = .85; }
}
else if (kind == ${WALL}) {
  float x = fkAlong(n, vP), near = smoothstep(120., 30., far); c *= .85 + .26 * fbm(vec2(x * .55, vP.z * 1.2)); ${grain}
  if (n.z < .5) { c *= 1. - .3 * band(fract(x / 3.6) - .5, .0045) * near; c *= 1. - .18 * fkDrip(x, fract(vP.z / 3.3) * 1.6); c *= 1. - .14 * smoothstep(.6, -.1, vP.z); }
  else c *= .96 + .14 * noise(vP.xy * 6.);
}`
