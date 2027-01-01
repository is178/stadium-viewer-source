import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'
import { d, stadium } from './geometry.js'
import { deckOf, lengthTo, point } from './pen.js'
import { endRails, light } from './stands.js'

const ROW = 50, STAIR = 51, TREAD = 52, WALK = 53, WALL = 54, PANEL = 55, PLANK = 56, LOUVRE = 57, SOFFIT = 58, DARK = 59, REAR = 60, BARE = 61, SHUTTER = 62, PANE = 63, DEEP = 64

const { front: F, walls: W, side: Q, ends: { rail: R } } = stadium.shell.stands
const dull = (kind, names, lit = 1.9) => names.map(name => [name, [albedo(light[name], lit), kind]])
export const looks = Object.fromEntries([
  ...dull(ROW, ['step_rows'], 1.6), ...dull(STAIR, ['step_aisle'], 1), ...dull(TREAD, ['step_aisle_half', 'gate_cutout_stairs', 'step_diagonal'], 1), ...dull(BARE, ['step_bare', 'step_empty_screen', 'step_super']),
  ...dull(WALK, ['step_walk_1f', 'step_walk_front', 'step_walk_behind', 'step_corner', 'seat_wheelchair', 'wall_front_deck', 'wall_kerb'], 1.3), ...dull(WALK, ['step_walk_upper'], 0.85), ...dull(WALK, ['wall_kerb_inner'], 0.4),
  ...dull(WALL, ['wall_front_main', 'wall_front_back', 'gate_corner_slopes', 'wall_corner_seam', 'wall_side', 'wall_side_cap', 'wall_rear_diagonal', 'gate_mid_mouths', 'gate_seat_cutouts', 'gate_lower_mouths']), ...dull(WALL, ['wall_end_faces'], 1.45), ...dull(WALL, ['wall_tier_front'], 1), ...dull(WALL, ['wall_mid1'], 0.9), ...dull(WALL, ['wall_mid2', 'wall_mid3'], 0.75),
  ...dull(REAR, ['wall_rear', 'wall_rear_pilasters', 'wall_side_rear'], 1.5), ...dull(PANEL, ['wall_side_panel']), ...dull(PLANK, ['wall_side_planks', 'gate_cutout_boards'], 1.5), ...dull(DEEP, ['gate_inside']), ...dull(LOUVRE, ['wall_side_gaps']), ...dull(SHUTTER, ['room_north_shutter']),
  ...dull(SOFFIT, ['wall_tier_soffit']), ...dull(DARK, ['wall_front_gap', 'wall_end_holes', 'wall_end_shade', 'wall_end_brace']), ...dull(PANE, ['room_south_window'])
])

export const head = `
float drip(float x, float down) { return smoothstep(.45, .95, noise(vec2(x * 5.3, 1.7)) * .6 + noise(vec2(x * 1.7, 4.1)) * .5) * smoothstep(2.4, 0., down) * smoothstep(-.02, .06, down); }
// 晴れの日だけ、屋根の下の面の shade を、1階で low 倍、2階から上で high 倍にする。日の強さは変わらないように sunny を直す。
void beneath(vec3 p, float low, float high, inout float shade, inout float sunny) { if (uSunCol.r <= 0.) return; float was = shade; shade *= mix(1., mix(low, high, clamp((p.z - 12.) * .125, 0., 1.)), roofed(p)); sunny *= mix(was, 1., .55) / mix(shade, 1., .55); }`
const grooves = deep => `(band(u.y * ${deep} - .045, .014) + band(u.y * ${deep} - .095, .014)) * smoothstep(38., 12., far)`

export const kinds = `if (kind == ${ROW}) {
  float stain = fbm(vec2(u.x * .7, vP.z * 1.3)), away = smoothstep(14., 45., far); bool day = uSunCol.r > 0.; c *= .78 + .34 * stain;
  if (n.z > .5) {
    c *= 1. - .5 * ${grooves('.8')}; c *= 1. + .1 * band(u.y - .02, .035);
    shade = mix(.62, .12, smoothstep(.1, .7, u.y)) * (uFlood > .5 ? 1. : mix(.6, 1., smoothstep(12., 30., far))); sunny = u.y > .72 ? .04 : mix(.42, .08, abs(dot(normalize(uSun.xy), inward(vP.xy))));
    if (abs(vP.y) > max(44., abs(vP.x) * .8)) { shade = mix(shade, mix(.17, .85, smoothstep(.34, .44, u.y)), day ? 1. : .5); c *= mix(vec3(.9, .8, .72), vec3(1.4), smoothstep(.34, .44, u.y)); }
  } else { c *= 1. - .25 * drip(u.x, (1. - u.y) * .5); shade = .4; sunny = .25; }
  c = mix(c, day ? vec3(.26, .25, .245) : vec3(.15), away * (n.z > .5 ? .55 : .9)); if (day) shade = mix(shade, vP.y > max(44., abs(vP.x) * .8) ? .6 : n.z > .5 ? .3 : .5, away);
  if (n.z > .5) { beneath(vP, mix(.8, 1., away), mix(2., 2.6, away), shade, sunny); if (day && abs(vP.y) < abs(vP.x) * .69) sunny = mix(mix(.85, .4, smoothstep(.36, .6, u.y)), sunny, away); }
}
else if (kind == ${STAIR}) {
  float stain = fbm(vec2(u.x * 1.3, vP.z * 2.7)); c *= .8 + .36 * stain;
  if (n.z > .5) { c *= 1. - .5 * ${grooves('.8')}; c *= 1. - .42 * smoothstep(.36, .5, u.y); shade = uFlood > .5 ? .8 : .92; beneath(vP, .4, 1.9, shade, sunny); } else { c *= .95 - .12 * drip(u.x, (1. - u.y) * .5); shade = .9; }
}
else if (kind == ${TREAD}) {
  float stain = fbm(vec2(u.x * 1.3, vP.z * 2.7)); c *= .82 + .36 * stain;
  if (n.z > .5) { c *= 1. - .5 * ${grooves('.4')}; c *= 1. - .22 * smoothstep(.6, 1., u.y); shade = uFlood > .5 ? .8 : .92; beneath(vP, .4, 1.9, shade, sunny); } else { c *= .95; shade = .9; }
}
else if (kind == ${BARE}) {
  float stain = fbm(vec2(u.x * .5, vP.z * 1.7)); c *= .74 + .46 * stain;
  if (n.z > .5) { c *= 1. - .45 * ${grooves('.8')}; c *= 1. - .16 * smoothstep(.7, 1., u.y); shade = .92; } else { c *= .84 - .2 * drip(u.x, (1. - u.y) * .5); shade = .85; }
}
else if (kind == ${WALK}) {
  float stain = fbm(vP.xy * .8), spot = noise(vP.xy * 3.1); c *= .78 + .34 * stain + .08 * spot; c *= 1. - .3 * band(fract(u.x / 3.6) - .5, .004);
  if (n.z > .5) { shade = .9; if (uSunCol.r > 0. && vP.z < 3. && far < 40.) c *= 1. - smoothstep(40., 10., far) * (.24 * smoothstep(.4, .75, fbm(vP.xy * 6.)) + .3 * (noise(vP.xy * 27.) - .5)); beneath(vP, 1., 3.2, shade, sunny); } else { c *= .86 - .2 * drip(u.x, (1. - u.y) * .5); shade = .85; if (dot(n.xy, inward(vP.xy)) < -.5) beneath(vP, 3.5, 6., shade, sunny); }
}
else if (kind == ${WALL}) {
  float seam = band(fract(u.x / 3.6) - .5, .0045), run = drip(u.x, (1. - u.y) * 1.4); c *= .84 + .28 * fbm(vec2(u.x * .55, vP.z * 1.2));
  if (n.z > .5) c *= .96 + .16 * noise(vP.xy * 6.); else { c *= (1. - .26 * run) * (1. - .38 * seam * smoothstep(120., 40., far)); c *= 1. - .14 * smoothstep(.6, -.1, vP.z); }
}
else if (kind == ${REAR}) {
  float seam = band(fract(u.x / 2.4) - .5, .006), run = drip(u.x * .8, (1. - u.y) * 2.2); c *= .82 + .3 * fbm(vec2(u.x * .4, vP.z * .8)); if (n.z > .5) c *= 1.05; else c *= (1. - .3 * run) * (1. - .3 * seam * smoothstep(120., 40., far));
}
else if (kind == ${PANEL}) {
  float x = u.x / ${Q.joint.toFixed(3)}, seam = band(fract(x) - .5, .022); c *= (.93 + .12 * hash(vec2(floor(x + .5), 5.))) * (.92 + .14 * fbm(vec2(u.x * .8, vP.z * 1.6)));
  if (n.z < .5) c *= (1. - .45 * seam * smoothstep(110., 30., far)) * (1. - .3 * smoothstep(.35, 0., vP.z)) * (1. - .16 * drip(u.x, ${Q.panel.toFixed(2)} - vP.z));
}
else if (kind == ${PLANK}) { c *= .93 + .12 * fbm(vec2(u.x * .5, vP.z * 5.)); c *= 1. - .35 * band(fract(u.x / 6.2) - .5, .002); if (n.z < .5) { shade = mix(.72, 1., smoothstep(.02, .2, u.y)); c *= 1. - .3 * smoothstep(.9, 1., u.y); } }
else if (kind == ${LOUVRE}) {
  float y = fract(vP.z / .15), post = band(fract(u.x / 2.1) - .5, .04), near = smoothstep(60., 20., far); c *= mix(.86, mix(.5, 1.05, smoothstep(.2, .35, y)) * mix(1., .85, smoothstep(.8, 1., y)), near); c *= 1. - .3 * post; shade = .9;
}
else if (kind == ${SHUTTER}) { c *= (1. - .2 * band(fract(vP.z / .1) - .5, .16) * smoothstep(60., 15., far)) * (.92 + .12 * fbm(vec2(u.x, vP.z * 1.5))); }
else if (kind == ${SOFFIT}) { c *= .84 + .3 * fbm(vP.xy * .35); c *= 1. - .3 * band(fract(u.x / 3.6) - .5, .006); shade = mix(.9, .55, smoothstep(0., 3., length(vP.xy) - 60.)); sunny = 0.; }
else if (kind == ${DARK}) { shade = .16; sunny = 0.; }
else if (kind == ${DEEP}) { c *= .8 + .4 * fbm(vec2(u.x * .8, vP.z)); shade = .55; sunny = 0.; }
else if (kind == ${PANE}) { vec3 v = normalize(uEye - vP); add = mix(uLow * .16, uSky * .06, u.y) * (.08 + .9 * pow(1. - abs(dot(n, v)), 3.)); sunny = .1; }`

const ink = { black: albedo(0x2a2c2e), frame: albedo(0xd9d8d0), slot: albedo(0x1a1b1c), rail: albedo(0x6d7985), pipe: albedo(0x9aa4aa), post: albedo(0x4b5155) }
function onWall(mesh, deck, s, [u0, u1], [z0, z1], out, colour, kind = KIND.steel) {
  const at = (u, o, z) => point(deck, u, s - o, z), [a, b] = [u0, u1]
  mesh.quad(at(a, out, z0), at(b, out, z0), at(b, out, z1), at(a, out, z1), colour, kind); mesh.quad(at(a, out, z1), at(b, out, z1), at(b, 0, z1), at(a, 0, z1), colour, kind)
  for (const u of [a, b]) mesh.quad(at(u, 0, z0), at(u, out, z0), at(u, out, z1), at(u, 0, z1), colour, kind)
}
const front = stand => { const deck = deckOf(stand, '1F前'); return [deck, deck.line(deck.rows[0]).at - W.off['1F前']] }
export const pieces = {
  wall_end_rail({ mesh }) {
    const up = ([x, y, z], h) => [x, y, z + h], mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k)
    for (const line of endRails()) line.slice(1).forEach((q, i) => {
      const p = line[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / R.gap))
      for (const h of [R.high, R.second]) mesh.beam(up(p, h), up(q, h), R.thick, ink.pipe, KIND.steel)
      for (const h of R.bars) mesh.beam(up(p, h), up(q, h), R.bar, ink.rail, KIND.steel)
      if (l > 0.3) for (let k = i ? 1 : 0; k <= n; k++) { const foot = mix(p, q, k / n); mesh.beam(foot, up(foot, R.high), R.post, ink.post, KIND.steel) }
    })
  },
  wall_front_fitting({ mesh }) { const [deck, s] = front('main'), [u, wide, z] = F.fitting; onWall(mesh, deck, s, [u - wide / 2, u + wide / 2], [z - 0.12, z + 0.12], 0.08, ink.black) },
  wall_back_boxes({ mesh }) { const [deck, s] = front('back'), { x, wide, z } = F.boxes; for (const c of x.flatMap(v => [-v, v])) onWall(mesh, deck, s, [c - wide / 2, c + wide / 2], z, 0.1, ink.black) },
  wall_back_vents({ mesh }) {
    const [deck, s] = front('back'), { u: c, wide, z: [z0, z1] } = F.vents, metre = lengthTo(deck, c + 0.5, s) - lengthTo(deck, c - 0.5, s), half = wide / 2 / metre
    for (const sign of [-1, 1]) {
      const m = sign * c; onWall(mesh, deck, s, [m - half, m + half], [z0, z1], 0.03, ink.frame, KIND.concrete)
      for (const col of [0, 1]) for (const row of [0, 1, 2]) { const u = m - half + (0.08 + col * 0.46) * 2 * half, w = 0.38 * 2 * half, z = z0 + 0.07 + row * (z1 - z0 - 0.09) / 3; onWall(mesh, deck, s - 0.02, [u, u + w], [z, z + (z1 - z0) / 3 - 0.08], 0.02, ink.slot, KIND.plain) }
    }
  }
}
