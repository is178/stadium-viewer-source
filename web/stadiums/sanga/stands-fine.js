import { blocks, d, decks, stadium } from './geometry.js'
import { point } from './pen.js'
import { ledFace } from './rooms-fine.js'
import { letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const S = stadium.shell.stands, { front: FRONT, led: LED, mouth: MOUTH, tunnel: TUN, rear: { back: REAR } } = S, f = v => v.toFixed(3), night = 'uFlood > .5'
const CAST = 50, BEAM = 51, LOW = 52, FLOOR = 53, STAIR = 54, SMOOTH = 55, PANEL = 56, WAVE = 57, SLAT = 58, SHUTTER = 59, DARK = 60, LED_FACE = 61, WINDOW = 62, CEILING = 63, GLOW = 64, BARE = 65, WET = 66, ROOM = 67, FLAT = 68, STEP = 69, CASE = 87

const step = albedo(0xccccc8, 1.6), tread = albedo(0xc6c5be, 1.25), bare = albedo(0xb8b8b4, 1.6), raw = albedo(0xb4b3ad, 1.45), wall = albedo(0xc6c4be, 1.45), low = albedo(0xcfcdc8, 1.45), smooth = albedo(0xb0b0ac, 1.45), floor = albedo(0xa8a8a2, 1.5), paint = albedo(0xb8b8b7, 1.45), plate = albedo(0xa6acb0, 1.6), zinc = albedo(0xd2d4d4, 1.45), boxes = albedo(0x929396, 0.72), ends = albedo(0x949392, 0.55)

export const looks = {
  step_terrace: [step, STEP], step_riser: [step, STEP], step_side: [step, CAST], step_aisle: [tread, STAIR], step_aisle_double: [tread, STAIR], step_bare: [bare, BARE], step_balcony_side: [tread, STAIR], step_balcony_mid: [tread, STAIR], step_cross: [bare, WET], step_landing: [tread, STAIR], step_walk_lower: [floor, FLOOR], step_walk_upper: [bare, WET], step_premium: [bare, BARE], step_skybox: [bare, BARE], step_press: [bare, BARE], step_camera: [bare, BARE], seat_wheelchair: [floor, FLOOR],
  wall_front: [wall, BEAM], wall_front_lower: [low, LOW], wall_front_inside: [raw, CAST], wall_front_louver: [zinc, SLAT], wall_front_door: [plate, FLAT], wall_led_back: [0x0e1315, LED_FACE], wall_led_back_case: [0x15181a, CASE],
  wall_balcony_fascia: [raw, BEAM], wall_balcony_under: [paint, PANEL], wall_balcony_soffit: [albedo(0x6f7174, 1), CEILING], wall_balcony_sidewalls: [raw, CAST], wall_upper_fascia: [raw, BEAM], wall_upper_soffit: [albedo(0x5a5a58, 1), CEILING],
  gate_corner: [raw, CAST], gate_corner_inside: [paint, ROOM], gate_corner_dark: [0x2b2e33, DARK], gate_corner_floor: [floor, FLOOR], gate_corner_shutter: [albedo(0x8f9396, 1.3), SHUTTER], gate_corner_window: [0x2c3233, WINDOW], gate_tunnel: [raw, CAST], gate_tunnel_inside: [0x5a4d3e, GLOW], gate_tunnel_floor: [albedo(0x8a8478, 1.3), FLOOR],
  gate_upper_back: [smooth, SMOOTH], gate_upper_ends: [smooth, SMOOTH], gate_upper_inside: [0x7a6a50, GLOW], gate_upper_floor: [floor, FLOOR],
  wall_back_rear: [albedo(0xb4b5b7, 1.3), PANEL], wall_back_rear_cap: [albedo(0x74797d, 1.3), FLAT], wall_back_rear_glass: [0x9aa7a3, WINDOW], wall_back_rear_glass_n: [0x9aa7a3, WINDOW], wall_back_rear_windows: [0x3a4447, WINDOW], wall_ends_rear: [raw, CAST], wall_ends_rear_dark: [0x24272b, DARK],
  wall_vip_front: [albedo(0xb4b3ad, 0.8), CAST], wall_vip_ceiling_band: [albedo(0x83827f, 1.1), PANEL], wall_main3_fascia: [raw, BEAM], wall_main3_centre: [albedo(0x9b9a9b, 0.5), PANEL], wall_main3_walkway: [floor, FLOOR], wall_main4_eave: [albedo(0x72716f, 0.9), PANEL], wall_main4_eave_end: [albedo(0x6a6a6b, 1), WAVE], wall_main4_lip: [raw, BEAM], wall_main4_under: [albedo(0x4a4b4d, 0.7), CEILING], wall_main4_rear: [boxes, PANEL], wall_main4_cap: [albedo(0x74797d, 1), FLAT], wall_main4_end_boxes: [ends, PANEL], wall_main4_end_balcony: [raw, CAST], wall_main2_end_stairs: [bare, BARE], wall_screen_side_steps: [bare, BARE]
}

export const head = `
float standsDirt(float x, float z) { return (.86 + .26 * fbm(vec2(x * .55, z * .9 + x * .07))) * (1. - .1 * smoothstep(.55, .85, noise(vec2(x * 5.3, z * .45 + 3.)))); }
float standsStain(vec2 q, float amount, float far) { float near = smoothstep(30., 8., far); return near > 0. ? 1. + near * amount * (.55 * noise(q * 5.) + .35 * noise(q * 14.) - .45 + .35 * smoothstep(14., 5., far) * (noise(q * 47.) - .5)) : 1.; }
float standsStreak(float x, float z, float far) { float near = smoothstep(45., 10., far); return near > 0. ? 1. + near * .2 * (noise(vec2(x * 13., z * .8)) * .6 + noise(vec2(x * 3.7, z * .3 + 5.)) * .6 - .6) : 1.; }
float standsTone(float x, float each, float amount) { return 1. + amount * (hash(vec2(floor(x / each), 7.)) - .5); }
float standsWet(vec2 p) { return smoothstep(.52, .66, fbm(p * .9) + .25 * noise(p * 5.) - .1); }
#define standsLine(x, each, wide) band((fract((x) / (each)) - .5) * (each), wide)`

const [upper, under] = FRONT.joint, mark = (z, wide) => `band(vP.z - ${f(z)}, ${wide})`
export const kinds = `if (kind == ${CAST} || kind == ${SMOOTH}) {
  float amount = kind == ${CAST} ? 1. : .5, close = smoothstep(45., 12., far); c *= mix(1., standsDirt(u.x, vP.z), amount) * standsStain(n.z > .5 ? vP.xy : vec2(u.x, vP.z), .8 * amount, far);
  if (n.z < .5) { vec2 q = (fract(vec2(u.x / .9 + .25, vP.z / .6)) - .5) * vec2(.9, .6); c *= standsStreak(u.x, vP.z, far) * (1. - .3 * close * amount * max(standsLine(u.x, 1.8, .012), standsLine(vP.z + .15, .9, .01))); c *= 1. - .5 * smoothstep(20., 7., far) * smoothstep(.022, .014, length(q)); shade = .92; }
}
else if (kind == ${STEP}) {
  float away = smoothstep(14., 45., far); c *= (.62 + .42 * standsDirt(u.x, vP.z * 1.3)) * standsStain(n.z > .5 ? vP.xy : vec2(u.x, vP.z), .4, far);
  if (n.z > .5) { shade = mix(.5, .31, smoothstep(.1, .8, u.y)); sunny = mix(.72, .33, smoothstep(.45, .8, u.y)) * mix(.62, 1., smoothstep(35., 90., far)); } else { shade = .56; sunny = .35; c *= standsStreak(u.x, vP.z, far); }
  c = mix(c, uSunCol.r > 0. ? vec3(.075, .08, .09) : vec3(.05, .055, .06), away * (n.z > .5 ? .3 : .55)); if (uSunCol.r > 0.) shade = mix(shade, .6, away); else shade *= mix(1., .6, away);
}
else if (kind == ${BEAM}) {
  float close = smoothstep(90., 25., far); c *= (.6 + .44 * standsDirt(u.x, vP.z)) * standsStain(vec2(u.x, vP.z * 1.4), .5, far) * standsTone(u.x + ${f(upper / 2)}, ${f(upper)}, .1);
  if (n.z < .5) c *= standsStreak(u.x, vP.z, far) * (1. - .55 * standsLine(u.x, ${f(upper)}, .03) * mix(.4, 1., close)); shade = .95;
}
else if (kind == ${LOW}) {
  float close = smoothstep(80., 25., far); c *= (.62 + .42 * standsDirt(u.x, vP.z * 2.)) * standsStain(vec2(u.x, vP.z), .55, far) * standsTone(u.x + ${f(under / 2)}, ${f(under)}, .09);
  if (n.z < .5) { vec2 q = vec2((fract(u.x / ${f(under / 4)}) - .5) * ${f(under / 4)}, vP.z - .62); c *= standsStreak(u.x, vP.z, far) * (1. - .42 * standsLine(u.x, ${f(under)}, .016) * mix(.35, 1., close)) * (1. - .2 * close * ${mark(0.3, '.008')}) * (1. - .14 * smoothstep(.22, .0, vP.z)); c *= 1. - .45 * smoothstep(20., 7., far) * smoothstep(.022, .014, length(q)); shade = mix(.94, .6, smoothstep(.88, .96, vP.z)); }
}
else if (kind == ${FLOOR}) { c *= (.8 + .3 * fbm(vP.xy * .8)) * standsStain(vP.xy, .35, far) * standsTone(u.x + 1.5, 3., .08); c *= 1. - .3 * smoothstep(50., 15., far) * max(standsLine(vP.x, 3., .015), standsLine(vP.y, 3., .015)); shade = .92; }
else if (kind == ${WET}) {
  float wet = standsWet(vP.xy) * smoothstep(70., 12., far); c *= (.82 + .28 * fbm(vP.xy * .9)) * standsStain(vP.xy, .45, far) * (1. - .3 * wet);
  if (n.z > .5) c *= 1. - .4 * smoothstep(50., 12., far) * max(standsLine(u.x, 2.83, .014), band(u.y - .52, .01)); else { c *= standsStreak(u.x, vP.z, far); shade = .85; }
}
else if (kind == ${BARE}) {
  c *= (.6 + .44 * standsDirt(u.x, vP.z * 1.2)) * standsStain(n.z > .5 ? vP.xy : vec2(u.x, vP.z), .5, far) * (1. - .35 * smoothstep(40., 12., far) * standsLine(u.x, 4.25, .014));
  if (n.z > .5) { shade = mix(.74, .97, smoothstep(.95, .55, u.y)); c *= 1. - .16 * standsWet(vP.xy); } else { c *= standsStreak(u.x, vP.z, far); shade = mix(.46, .8, smoothstep(.02, .4, u.y)); }
}
else if (kind == ${STAIR}) {
  c *= (.58 + .46 * standsDirt(u.x * 1.6, vP.z * 1.3)) * standsStain(n.z > .5 ? vP.xy : vec2(u.x, vP.z), .4, far);
  if (n.z > .5) { shade = .96; c *= 1. - .35 * smoothstep(16., 5., far) * max(band(u.y - .12, .03), band(u.y - .22, .03)); } else { shade = .68; c *= standsStreak(u.x, vP.z, far); }
}
else if (kind == ${PANEL}) {
  float close = smoothstep(110., 30., far); c *= (.9 + .16 * fbm(vec2(u.x * .4, vP.z * .7))) * standsTone(u.x, .95, .025) * (.96 + .08 * smoothstep(30., 6., far) * (noise(vec2(u.x * 9., vP.z * 1.2)) - .5));
  if (n.z < .5) shade = .95;
  if (vP.y > ${f(REAR.y - 0.01)} && vP.z > 15.) {
    float top = ${f(REAR.top - REAR.cap)} - vP.z, edge = abs(fract(vP.x / 8.5) - .5) * 8.5;
    float post = 1. - smoothstep(.08, .74, edge + .48 * top);
    float lip = smoothstep(.0, .17, top);
    c *= mix(.55, 1., lip) * (1. - .46 * post);
    c *= 1. - .24 * standsLine(vP.x, ${f(REAR.joint)}, .01) + .08 * standsLine(vP.x + .021, ${f(REAR.joint)}, .012);
    shade *= mix(.49, .97, smoothstep(.0, 1.95, top)) * mix(.7, 1., smoothstep(15.7, 17.1, vP.z));
    if (${night}) add += c * vec3(.008, .008, .01);
  } else if (n.z < .5) c *= 1. - .22 * standsLine(u.x, .95, .014) * mix(.3, 1., close);
}
else if (kind == ${WAVE}) { float t = abs(fract(u.x / .12) - .5) * 2., clear = clamp(1.5 - fwidth(u.x) / .06, 0., 1.); if (n.z < .5) c *= mix(.86, .55 + .6 * smoothstep(.2, .5, t), clear); c *= .92 + .14 * fbm(vec2(u.x * .8, vP.z * 1.5)); shade = .8; }
else if (kind == ${SLAT}) {
  float t = fract((vP.z - .03) / ${f(FRONT.louver.blade - 0.0155)}), clear = clamp(1.4 - fwidth(vP.z) / .04, 0., 1.), blade = smoothstep(.0, .1, t) * smoothstep(.78, .62, t); c = mix(c * .74, mix(c * .4, c * (1.1 - .28 * t), blade), clear); c *= .92 + .14 * noise(vec2(floor(u.x / ${f(FRONT.louver.bay)}), 3.)); shade = .9;
}
else if (kind == ${SHUTTER}) { float t = fract(vP.z / .09), clear = clamp(1.5 - fwidth(vP.z) / .045, 0., 1.); c *= mix(.85, .62 + .5 * smoothstep(.0, .55, t) * smoothstep(1., .85, t), clear); c *= .9 + .18 * fbm(vec2(u.x, vP.z * .8)); shade = .6; sunny = .2; }
else if (kind == ${DARK}) { c *= .7 + .5 * fbm(vec2(u.x, vP.z)); shade = .5; sunny = 0.; }
else if (kind == ${ROOM}) {
  float deep = u.x < 0. ? -u.x * 5. : u.x; c *= (.9 + .16 * fbm(vec2(u.x * .4, vP.z * .7))) * (1. - .25 * standsLine(u.x, .67, .014)); shade = mix(.85, .2, smoothstep(.4, 6.5, deep)); sunny = .25; }
else if (kind == ${CEILING}) { c *= .86 + .2 * fbm(vP.xy * .7); c *= 1. - .3 * smoothstep(50., 15., far) * max(standsLine(vP.x, 1.8, .015), standsLine(vP.y, 1.8, .015)); shade = .75; }
else if (kind == ${GLOW}) { c *= .75 + .4 * fbm(vec2(u.x, vP.z)); shade = .45; sunny = 0.; add = c * (${night} ? vec3(.5, .42, .28) : vec3(.05)); }
else if (kind == ${LED_FACE}) { if (dot(inward(vP.xy), uEye.xy - vP.xy) > 0.) {
${ledFace}
} c *= 1. + .6 * standsLine(u.x + .96, 1.92, .012) * smoothstep(40., 10., far); }
else if (kind == ${WINDOW} && vP.y > ${f(REAR.y)}) {
  vec3 view = normalize(uEye - vP), ray = reflect(-view, n);
  bool narrow = c.b > c.r * 1.25;
  float depth = clamp(.32 / max(.12, -view.y), .32, 2.);
  float curtain = 1. - smoothstep(.05, .62, abs(vP.x) - 4.5);
  float folds = .93 + .12 * noise(vec2((vP.x + ray.x * depth) * 11., 1.));
  float rim = smoothstep(.02, .19, 1. - u.y) * smoothstep(0., .09, u.y);
  vec2 projected = vP.xy + ray.xy * (HOLE.z - vP.z) / max(ray.z, .04);
  float sky = (1. - smoothstep(-11., 11., pastHole(projected))) * smoothstep(.04, .2, ray.z);
  float oblique = pow(1. - clamp(dot(view, n), 0., 1.), 2.);
  vec3 reflected = mix(uBounce * (.08 + .2 * (1. - smoothstep(-.15, .14, ray.z))), uLow * .19, sky);
  c *= (narrow ? .65 : mix(.53, .35, curtain) * folds) * (.74 + .26 * rim);
  add = reflected * (.43 + 1.8 * oblique) + vec3(.003, .005, .004) * rim;
  if (${night}) add += vec3(.006, .007, .006) * (1. - curtain);
  shade = .82; sunny = .55;
}
else if (kind == ${WINDOW}) {
  bool small = c.b > c.r * 1.25; float each = small ? 1.2 : 1.06, frame = max(standsLine(u.x + each * .5, each, .07), max(band(u.y, .05), band(u.y - 1., .05))); vec3 v = normalize(uEye - vP);
  vec3 seen = c * (.55 + .5 * noise(vec2(floor(u.x / each), 9.))) * (small ? .7 : 1.); c = mix(seen, vec3(.028, .034, .038), clamp(frame, 0., 1.)); add = (1. - frame) * (uBounce * .22 * pow(1. - abs(dot(n, v)), 2.) + (${night} ? (small ? vec3(.02) : vec3(.009, .011, .01)) : uSky * .04)); shade = .8;
}
else if (kind == ${CASE}) { if (n.z > .5) { float close = smoothstep(45., 8., far), x = (fract(u.x / .96) - .5) * .96, bolt = smoothstep(.016, .01, length(vec2(abs(x) - .4, (abs(u.y - .5) - .3) * .18))); c = vec3(.05, .052, .062) * (.85 + .3 * noise(vec2(u.x * 3., u.y * 2.))); c *= 1. - close * (.75 * band(x, .008) + .5 * band(abs(u.y - .5) - .42, .03)) + close * .9 * bolt; } }
else if (kind == ${FLAT}) { c *= .92 + .12 * fbm(vec2(u.x * 2., vP.z * 3.)); if (n.z < .5) shade = .88; }`

const range = n => Array.from({ length: n }, (_, i) => i), [north, south] = ['north', 'south'].map(name => decks[name]), steel = albedo(0xa4a8ab, 1.5), black = 0x191b1d
const crate = (mesh, deck, [u0, u1], [s0, s1], [z0, z1], colour, kind = KIND.plain) => {
  const o = point(deck, (u0 + u1) / 2, (s0 + s1) / 2, (z0 + z1) / 2), at = (u, s) => point(deck, (u0 + u1) / 2 + u, (s0 + s1) / 2 + s, (z0 + z1) / 2).map((v, i) => v - o[i])
  mesh.box(o, at((u1 - u0) / 2, 0), at(0, (s1 - s0) / 2), [0, 0, (z1 - z0) / 2], colour, kind)
}
const exit = (mesh, deck, u, s, z, size) => { const corner = (du, dz) => point(deck, u + du * size / 2, s - 0.035, z + dz * size / 2); crate(mesh, deck, [u - size / 2 - 0.02, u + size / 2 + 0.02], [s - 0.03, s], [z - size / 2 - 0.02, z + size / 2 + 0.02], 0x2f6d55); letters(mesh, '>', [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], 0x0f8a5a, { glow: true }) }
const mouths = ['back', 'north', 'south'].flatMap(name => MOUTH[`${name}_upper`].map(u => ({ deck: decks[`${name}_upper`], u, code: blocks.find(b => b.deck.name === `${name}_upper` && b.right < u && b.left > u)?.code })))

export const pieces = {
  wall_back_rear_frame({ mesh }) {
    const { y, posts, frame: { bar, head, post, recess }, glass, glass_z, door, windows, window_z } = REAR
    const box = (a, b, z0, z1, depth, colour) => crate(mesh, decks.back_upper, [-b, -a], [y + recess - depth, y + recess + .01], [z0, z1], colour, FLAT)
    const frame = ([x0, x1], [z0, z1], bars, lintel = bar) => {
      box(x0, x1, z1 - lintel, z1, recess, 0x2e3437)
      box(x0, x1, z0, z0 + bar, recess, 0x444c51)
      box(x0, x1, z0 - .025, z0, recess + .05, 0x697074)
      for (const x of [x0 + bar / 2, x1 - bar / 2, ...bars.map(f => x0 + f * (x1 - x0))]) {
        box(x - bar / 2, x + bar / 2, z0 + bar, z1 - lintel, recess * .8, 0x272e33)
      }
    }
    for (const [i, [left, right]] of glass.entries()) {
      const columns = posts[i].toSorted((a, b) => a - b).map(x => [x - post / 2, x + post / 2])
      for (const [a, b] of columns) box(a, b, ...glass_z, recess, 0x42484a)
      const spans = [left, ...columns.flat(), right]
      for (let j = 0; j < spans.length; j += 2) {
        const x0 = spans[j], x1 = spans[j + 1]
        const bars = x1 - x0 < 6 ? [1 / 6, 2 / 6, 4 / 6, 5 / 6] : [.25, .5, .75]
        frame([x0, x1], glass_z, bars, head)
      }
    }
    frame(door.slice(0, 2), door.slice(2), [.5], head)
    for (const span of windows) frame(span, window_z, [.5])
  },
  wall_front_louver_frame({ mesh }) {
    const { z: [z0, z1], bay } = FRONT.louver
    for (const [deck, [a, b]] of [[north, FRONT.louver.north], [south, FRONT.louver.south.map(v => -v).reverse()]]) {
      const s = deck.rows.get(1).at - FRONT.out + FRONT.back, n = Math.round((b - a) / bay), step = (b - a) / n, box = (u, wide, out, z) => crate(mesh, deck, [u - wide / 2, u + wide / 2], [s - out, s + 0.03], z, zinc, FLAT)
      for (const i of range(n + 1)) box(a + i * step, i % 2 ? 0.035 : 0.09, i % 2 ? 0.012 : 0.03, [z0, z1 - 0.005])
      crate(mesh, deck, [a, b], [s - 0.02, s + 0.03], [z1 - 0.06, z1 - 0.005], zinc, FLAT)
    }
  },
  wall_led_back_bracket({ mesh }) { const { x, y, bracket: { z, count } } = LED, wall = d.front_wall_back + FRONT.back; for (const i of range(count)) { const u = -x + 2 * x * i / (count - 1); crate(mesh, decks.back, [u - 0.04, u + 0.04], [wall - 0.05, wall], [z[0], z[1] + 0.25], steel, KIND.steel); crate(mesh, decks.back, [u - 0.03, u + 0.03], [y + 0.05, wall], [z[1] - 0.08, z[1]], steel, KIND.steel) } },
  wall_front_box({ mesh }) {
    const wall = d.front_wall_back + FRONT.back, { z, size: [wide, deep], x } = LED.box
    for (const v of x) { crate(mesh, decks.back, [-v - wide / 2, -v + wide / 2], [wall - deep, wall], z, albedo(0xf0f2f2, 1.7)); crate(mesh, decks.back, [-v - 0.2, -v + 0.2], [wall - 0.14, wall], [0, z[0]], albedo(0x9b9d9c, 1.7)); crate(mesh, decks.back, [-v + wide / 2 - 0.05, -v + wide / 2 - 0.03], [wall - deep - 0.01, wall - deep], [z[0] + 0.22, z[0] + 0.3], black) }
    const { x: at, wide: thin, z: [z0, z1] } = LED.pipe, main = d.front_wall_main + FRONT.back; crate(mesh, decks.main, [at - thin / 2, at + thin / 2], [main - 0.1, main], [z0, z1], albedo(0x8f918c, 1.3)); crate(mesh, decks.main, [at - thin / 2 - 0.02, at - 0.01], [main - 0.09, main], [0, z0], 0x2f2a24)
  },
  gate_upper_beam_mark({ mesh }) {
    const s = MOUTH.beam[0], [z0, z1] = MOUTH.beam_z
    for (const { deck, u, code } of mouths) {
      const front = deck.rows.get(5).at + stadium.shell.chairs.riser_behind + s, corner = (du, z) => point(deck, u + du, front - 0.012, z), high = 0.26, wide = 0.27 * code.length, top = z1 - 0.12
      letters(mesh, code, [corner(-wide / 2, top - high), corner(wide / 2, top - high), corner(wide / 2, top), corner(-wide / 2, top)], smooth, { dark: true }); exit(mesh, deck, u, front, z0 + 0.22, 0.3)
    }
  },
  gate_tunnel_fittings({ mesh }) {
    const { half, back, case: [z0, z1], high, lintel } = TUN, D = decks.main; exit(mesh, D, 0, back, (high + lintel) / 2 + 0.03, 0.34)
    crate(mesh, D, [-half, half], [back - 0.02, back + 0.25], [z0, z1], 0x55575a)
    for (const k of [-1, 1]) for (const i of range(4)) { const u = k * (half - 0.05 - i * 0.09); crate(mesh, D, [u - 0.03, u + 0.03], [back + 0.02, back + 0.2], [0, z0], zinc, KIND.steel) }
  }
}
