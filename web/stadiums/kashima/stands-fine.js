import { albedo } from '../../src/detail/shade.js'
import { stadium, upperFloor } from './geometry.js'
import { decks, point } from './pen.js'
import { light } from './stands.js'

const TIER = 50, STAIR = 51, WALK = 52, WALL = 53, PANEL = 54, FLANK = 55, CAP = 56, LED = 57, SOFFIT = 58, RIBS = 59, DARK = 60, MOUTH = 61, PANE = 62, OPEN = 63, SMOOTH = 64, HOOD = 65, BEAM = 66, PAVED = 67, LEDGE = 68

const { drain, walks, vip } = stadium.shell.stands
const dull = (name, kind, lit = 1) => [name, [albedo(light[name], lit), kind]]
export const looks = Object.fromEntries([
  ...['step_tier_lower', 'step_tier_corner', 'step_tier_upper'].map(name => dull(name, TIER, 0.75)), ...['step_aisle_lower', 'step_aisle_upper', 'step_front_platform'].map(name => dull(name, STAIR, 1.1)),
  ...['step_walk_lower', 'step_walk_upper', 'side_main_passage', 'seat_wheelchair_floor', 'step_corner_landing'].map(name => dull(name, WALK, 0.9)), dull('step_front_back', PAVED), dull('wall_front_back_inner', PAVED), dull('wall_front_back_top', PAVED), dull('seat_wheelchair_curb', SMOOTH, 0.9), dull('step_press', OPEN, 0.75), dull('screen_side_steps', LEDGE, 1.3), dull('step_aisle_upper_end', SMOOTH, 1.5),
  ...['wall_front_main', 'wall_front_back', 'wall_front_back_low', 'wall_front_north', 'wall_front_south'].map(name => dull(name, WALL, 0.84)), ...['side_corner_seat_backwall', 'side_corner_front_wall', 'wall_lower_back', 'gate_main_center'].map(name => dull(name, PANEL, 0.85)), dull('wall_main_vip_front', PANEL, 1.55), dull('roof_back_parapet', PANEL, 1.6),
  dull('side_stand_flank', FLANK, 0.88), ...['side_corner_seat_sidewall', 'wall_main_exec_end'].map(name => dull(name, FLANK, 1.25)), dull('wall_upper_cap', CAP, 2.1), dull('wall_upper_foot', SMOOTH, 3.6), dull('wall_upper_led', LED, 2.1), dull('wall_upper_soffit', SOFFIT, 0.163), dull('step_upper_under', SMOOTH, 0.6), dull('wall_main_white_infill', RIBS),
  dull('gate_mid_mouth', MOUTH), dull('gate_upper_mouth', MOUTH, 0.8), dull('gate_main_vip', HOOD), dull('step_riser_upper', BEAM), dull('step_riser_shade', SMOOTH, 0.5), dull('step_landing_upper', SMOOTH), ...['gate_mid_door', 'gate_upper_door', 'gate_upper_panel', 'gate_main_side', 'wall_end_box', 'wall_end_door', 'wall_main_blind'].map(name => dull(name, SMOOTH)), dull('gate_dark', DARK), dull('wall_main_window', PANE)
])

export const kinds = `if (kind == ${TIER}) {
  float stain = fbm(vec2(u.x * .55, vP.z * 2.1 + .3)), away = smoothstep(16., 55., far); c *= .66 + .62 * stain;
  if (n.z > .5) { c *= 1. + .3 * band(u.y - .04, .07) * noise(vec2(u.x * 2.3, vP.z)); shade = mix(.72, .3, smoothstep(.1, .75, u.y)); sunny = mix(.75, .18, smoothstep(.3, .75, u.y)); }
  else { c *= .92 - .3 * grimeRun(u.x, 1. - u.y); shade = .42; sunny = .3; }
  c = mix(c, c * vec3(.62, .6, .57), away); shade = mix(shade, .55, away);
}
else if (kind == ${OPEN}) {
  float stain = fbm(vec2(u.x * .5, vP.z * 1.7)); c *= .7 + .55 * stain; if (n.z > .5) c *= 1. + .22 * band(u.y - .03, .06); else { c *= .95 - .35 * grimeRun(u.x, 1. - u.y); shade = .8; }
}
else if (kind == ${LEDGE}) { float edge = band(u.y - (n.z > .5 ? .05 : .95), .09); c *= (.62 + .35 * fbm(vec2(u.x * .22, vP.z * 3.1))) * (n.z > .5 ? .9 : .55) * (1. + 1.6 * edge) * vec3(.96, 1., 1.02); }
else if (kind == ${STAIR}) {
  float stain = fbm(vec2(u.x * 1.3, vP.z * 2.7)); c *= .74 + .5 * stain;
  if (n.z > .5) { c *= 1.1 + .34 * band(u.y - .07, .13) - .5 * smoothstep(.45, 1., u.y); shade = 1.; } else { c *= .72 - .2 * grimeRun(u.x, 1. - u.y) + .34 * smoothstep(.72, .95, u.y); shade = .95; }
}
else if (kind == ${WALK}) { float stain = fbm(vP.xy * .8), spot = noise(vP.xy * 3.1); c *= .74 + .42 * stain + .1 * spot; c *= 1. - .3 * band(fract(u.x / 3.2) - .5, .006); if (n.z < .5) c *= .8; else shade = .85; }
else if (kind == ${WALL}) {
  if (abs(n.z) < .5) indirect = .72;
  float run = grimeRun(u.x, 1.88 - vP.z), x = mod(u.x, 4.5), seam = band(x - .65, .025) + band(x - 3.85, .025);
  c *= .84 + .3 * fbm(vec2(u.x * .5, vP.z * 1.1)); if (n.z > .5) c *= vP.z > 1.5 ? .8 : 1.22; else c *= (1. - .42 * run) * (1. - .45 * min(seam, 1.)) * (1. - .22 * smoothstep(.5, -.1, vP.z));
}
else if (kind == ${PANEL}) {
  float run = grimeRun(u.x, (1. - u.y) * 1.6), seam = band(fract(u.x / 3.2) - .5, .008); c *= .86 + .26 * fbm(vec2(u.x * .6, vP.z)); if (n.z > .5) c *= .9; else c *= (1. - .24 * run) * (1. - .4 * min(seam, 1.));
}
else if (kind == ${FLANK}) {
  float run = grimeRun(u.x, (1. - u.y) * 1.8), x = mod(u.x, 2.4), hole = far < 45. ? smoothstep(.045, .03, length(vec2(mod(x, 1.2) - .6, mod(vP.z, .9) - .45))) : 0.;
  c *= .8 + .36 * fbm(vec2(u.x * .7, vP.z * .9)); if (n.z > .35) c *= 1.18; else c *= (1. - .38 * run) * (1. - .4 * min(band(x - .02, .025), 1.)) * (1. - .45 * hole);
}
else if (kind == ${CAP}) { float seam = band(fract(u.x / 5.8) - .5, .0035), run = grimeRun(u.x, 20.1 - vP.z); c *= (.92 + .14 * fbm(vec2(u.x * .4, vP.z * 2.))) * (1. - .16 * run) * (1. - .45 * min(seam, 1.)); if (n.z > .5) c *= .86; }
else if (kind == ${LED}) { float seam = band(fract(u.x / .96) - .5, .012) + band(fract(u.y * 1.4) - .5, .02); c *= .9 + .2 * hash(vec2(floor(u.x / .96 + .5), 3.)); c *= 1. - .35 * min(seam, 1.) * smoothstep(60., 20., far); add = uSky * .009 * smoothstep(0., 1., u.y); if (uFlood > .05) add = vec3(.2, .33, .43) * min(1., uFlood * 3.) * (1. - .12 * min(seam, 1.)); }
else if (kind == ${SOFFIT}) { c *= (.9 + .2 * fbm(vP.xy * .35)) * (1. - .28 * band(fract(u.x / .6) - .5, .04) * smoothstep(90., 30., far)); shade = mix(.85, .45, u.y); sunny = 0.; }
else if (kind == ${RIBS}) { c *= 1. - .22 * band(fract(u.x / .32) - .5, .1) * smoothstep(140., 40., far); }
else if (kind == ${DARK}) { shade = .12; sunny = 0.; }
else if (kind == ${MOUTH}) {
  float run = grimeRun(u.x, (1. - u.y) * 1.3); c *= .82 + .34 * fbm(vec2(u.x * 1.1, vP.z * 1.2)); if (n.z > .5) c *= 1.1 + .25 * noise(vP.xy * 9.); else { c *= 1. - .5 * run; shade = .8; }
}
else if (kind == ${PANE}) { vec3 v = normalize(uEye - vP); add = mix(uLow * .16, uSky * .05, u.y) * (.08 + .9 * pow(1. - abs(dot(n, v)), 3.)); sunny = .1; }
else if (kind == ${HOOD}) { c *= .9 + .18 * fbm(vec2(u.x * .9, vP.z * 1.3)); if (abs(n.y) > .5 && abs(vP.y) > ${(vip.canopy.s + 0.3).toFixed(2)} && vP.z < ${vip.canopy.z[0].toFixed(2)}) { c *= .72; shade = .5; sunny = 0.; } if (n.z < -.5) { c *= .7; shade = .4; } }
else if (kind == ${BEAM}) {
  float down = (1. - u.y) * ${(upperFloor(stadium.upper.front_rows + 1) - walks.upper.floor).toFixed(2)}; c *= (.84 + .24 * fbm(vec2(u.x * .7, vP.z * 1.6))) * (1. - .45 * band(down - .18, .018)); if (down < .17) c *= .96;
}
else if (kind == ${PAVED}) { vec2 q = n.z > .5 ? vP.xy * vec2(1.1, 2.6) : vec2(vP.x, vP.z * 3.); c *= .7 + .5 * fbm(q) + .2 * noise(q * 14.) * smoothstep(20., 6., far); }
else if (kind == ${SMOOTH}) { c *= .93 + .13 * fbm(vec2(u.x * .8, vP.z * 1.5)); }`

export const head = `float grimeRun(float x, float down) { float wide = noise(vec2(x * 1.7, down * .3)), thin = noise(vec2(x * 7.3, down * .5 + 5.)); return smoothstep(.35, .85, wide * .6 + thin * .4) * exp(-max(down, 0.) * .9) + .35 * smoothstep(.55, .9, thin) * exp(-max(down, 0.) * .35); }`

export const pieces = {
  seat_wheelchair_drain({ mesh }) {
    const [wide, deep] = drain.size, { floor, ramp: [flat] } = walks.front.back, z = floor + 0.006, n = Math.floor(flat / drain.every), grey = albedo(0x2a2b2c), rim = albedo(0x6d6f70)
    for (let i = -n; i <= n; i++) {
      const u = i * drain.every, p = (a, s, up = 0) => point(decks.back, u + a, drain.s + s, z + up), quad = (a, b, s, t, colour, up) => mesh.quad(p(a, s, up), p(b, s, up), p(b, t, up), p(a, t, up), colour, DARK, [0, 0, 1, 0, 1, 1, 0, 1])
      quad(-wide / 2 - 0.02, wide / 2 + 0.02, -0.02, deep + 0.02, rim, 0); quad(-wide / 2, wide / 2, 0, deep, grey, 0.003); for (let k = 1; k < 8; k++) quad(-wide / 2, wide / 2, deep * k / 8 - 0.008, deep * k / 8 + 0.008, rim, 0.006)
    }
  }
}
