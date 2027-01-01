import { blocks, stadium } from './geometry.js'
import { belts, mix, pairs, point } from './pen.js'
import { adPanels, benchRoof, bigPanes, both, boxDesks, clear, curtains, deepNorth, light, mainDesks, paneMid, pressDesks, rooms as R, smallPanes, spread, windowPosts } from './rooms.js'
import { linear } from '../../src/detail/assemble.js'
import { EXTRA, planks } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { grille, posts, rail } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'
import { PITCH } from '../../src/field.js'

const { center: C, south: S, north: N, ground: G, boards: A, back: B, outside: O } = R
const OWN = { room: 70, lounge: 71, led: 72, drape: 73, building: 74, frost: 82, leaves: 75, hill: 76, panel: 77, smooth: 78, wood: 79, land: 80, seam: 81, lit: 83, blind: 84, leather: 85, booth: 86, bench: 87, ad: KIND.mat }
const seen = (names, kind, k = 1) => Object.fromEntries(names.map(name => [name, [albedo(light[name], k), kind]]))
export const looks = {
  ...seen(Object.keys(light), OWN.smooth),
  ...seen(['room_booth_window', 'room_south_glass'], OWN.room), ...seen(['room_north_glass'], OWN.lit), room_lounge_glass: [albedo(light.room_lounge_glass, 1), OWN.lounge],
  ...seen(['room_north_wall', 'room_north_block', 'room_north_side', 'room_south_shutter', 'room_south_beam', 'room_north_roof', 'room_booth'], OWN.seam),
  ...seen(['room_center_band'], OWN.booth), ...seen(['room_booth_blind'], OWN.blind), ...seen(['side_bench', 'side_va_deck'], OWN.bench),
  ...seen(['side_ad_back', 'side_ad_north', 'side_ad_south', 'side_ad_tri', 'side_ad_red', 'side_ad_teal', 'side_ad_back_wall', 'side_ad_rear'], OWN.ad), ...seen(['side_va_board', 'side_pitch_box_front', 'side_pitch_box_side', 'side_pitch_box_band', 'side_bench_band'], OWN.panel),
  ...seen(['seat_box_curtain', 'seat_press_front', 'seat_box_main_front', 'seat_box_main_violet', 'step_south_drape'], OWN.drape),
  ...seen(['side_corner_wall', 'side_screen_base', 'side_north_stair', 'far_window_sill', 'room_north_terrace'], KIND.concrete), side_camera_stand: [albedo(light.side_camera_stand, 1), OWN.wood],
  side_back_led: [albedo(light.side_back_led, 1), OWN.led], ...seen(Object.keys(light).filter(name => name.startsWith('far_street')), OWN.building), far_back_glass: [albedo(light.far_back_glass, 1), OWN.frost], far_trees: [albedo(light.far_trees, 1), OWN.leaves], far_hill: [albedo(light.far_hill, 1), OWN.hill], far_ground: [albedo(light.far_ground, 1), OWN.land],
  ...seen(clear, EXTRA.pane, 0.8)
}

export const head = `
vec3 roomReflection(vec3 p, vec3 n, float rough) {
  vec3 r = reflect(normalize(p - uEye), n);
  vec2 q = p.xz + r.xz * (66. - p.y) / max(.28, r.y);
  float sky = smoothstep(25., 35., q.y), row = smoothstep(.24, .76, fbm(q * vec2(.084, .4)));
  float field = 1. - smoothstep(-3., 1., q.y);
  vec3 stand = mix(uBounce * vec3(.18, .23, .22), uLow * .25 + uBounce * .36, row);
  vec3 scene = mix(stand, (uSky + uBounce) * vec3(.28, .35, .18), field);
  return mix(scene, uLow, sky) * mix(1., .46, rough);
}`
const night = 'uFlood > .5'
export const kinds = `if (kind == ${OWN.room}) {
  float id = floor((vP.x - ${C.pane[0].toFixed(2)}) / ${((C.pane[1] - C.pane[0]) / C.window).toFixed(3)}), lit = hash(vec2(id, 3.));
  float incidence = 1. - abs(dot(n, normalize(uEye - vP))), upper = step(${C.small[0].toFixed(2)}, vP.z);
  float blind = smoothstep(.04, .22, u.y) * (1. - smoothstep(.66, .99, u.y));
  float shadow = .5 + .5 * smoothstep(.01, .38, u.y) * (1. - smoothstep(.72, .98, u.y));
  float desk = noise(vec2(vP.x * 3., vP.z * 2.3)), interior = mix(.22, 1., smoothstep(.26, .7, desk + u.y * .23));
  float lamps = smoothstep(.57, .93, lit) * (.24 + .85 * blind) * (1. - upper * .63);
  sunny = .025; shade = .4;
  add = roomReflection(vP, n, .55) * (.12 + .32 * incidence) * (.45 + lit);
  add += vec3(.91, .87, .77) * (${night} ? .46 : .029) * lamps * interior;
  under = shadow;
} else if (kind == ${OWN.lounge}) {
  float a = (vP.x - ${C.lounge.x[0].toFixed(2)}) / ${C.lounge.step.toFixed(2)}, id = floor(a), lit = hash(vec2(id, 6.));
  float door = step(${C.lounge.door[0].toFixed(2)}, vP.x) * step(vP.x, ${C.lounge.door[1].toFixed(2)});
  float interior = fbm(vec2(vP.x * 2.4, vP.z * 1.25)), glow = smoothstep(.19, .65, u.y) * (.14 + .86 * lit);
  float lamp = smoothstep(.7, .93, noise(vec2(vP.x * 2.7, vP.z * 3.4))) * band(u.y - .63, .34);
  vec3 warm = mix(vec3(.83, .51, .29), vec3(.99, .32, .1), lit);
  add = roomReflection(vP, n, .2) * .13 + (warm * glow * interior * .42 + vec3(.91, .73, .55) * lamp) * (${night} ? 1.16 : .047);
  add *= 1. - .74 * smoothstep(.71, 1., u.y);
  shade = .35; sunny = .01; under = (1. - .68 * door) * (.46 + .54 * smoothstep(.08, .32, u.y));
} else if (kind == ${OWN.lit}) {
  float bay = (vP.x - ${N.block.x[1].toFixed(2)}) / ${N.step.toFixed(2)}, tone = hash(vec2(floor(bay), 4.)), ripple = fbm(vec2(vP.x * 1.1, vP.z * 1.8));
  float shadeTop = 1. - .54 * smoothstep(.65, .98, u.y);
  float light = smoothstep(.38, .75, ripple + (tone - .5) * .42);
  vec3 glass = roomReflection(vP, n, .15);
  vec3 warm = mix(vec3(.23, .14, .082), vec3(.81, .69, .52), tone);
  c *= .38; sunny = .05; shade = .4;
  add = glass * (.38 + .36 * tone) + warm * (.12 + .88 * light) * (${night} ? .27 : .107);
  under = shadeTop * (.52 + .48 * smoothstep(.05, .39, u.y));
} else if (kind == ${OWN.booth}) {
  float panel = band(vP.x - .5, 9.) * step(.5, n.y);
  float edge = band(abs(vP.x - .5) - 4.5, .045);
  c *= 1. + .34 * panel - .41 * edge;
  shade = .68 + .27 * smoothstep(.02, .18, u.y) * (1. - smoothstep(.76, 1., u.y));
  add = vec3(.96, 1., .95) * panel * (${night} ? .21 : .06);
} else if (kind == ${OWN.blind}) {
  float y = vP.z * 16.;
  c *= .84 + .1 * sin(y * 6.283) * (1. - smoothstep(.15, .55, fwidth(y)));
  shade = .78 - .36 * smoothstep(.64, 1., u.y);
  add = uLow * .04;
} else if (kind == ${OWN.bench}) {
  float seat = smoothstep(.78, 0., abs(vP.y + ${R.bench.seat_at.toFixed(2)}));
  c *= .82 + .28 * fbm(vP.xy * 2.);
  shade = .86 - .44 * seat; sunny = 1. - seat * .8;
} else if (kind == ${OWN.leather}) {
  vec3 view = normalize(uEye - vP);
  c *= .9 + .18 * smoothstep(.03, .64, u.y);
  shade = .73 + .26 * max(n.z, 0.);
  add = gloss(vP, n, view) * .34;
} else if (kind == ${EXTRA.pane}) {
  vec3 view = normalize(uEye - vP), r = reflect(-view, n);
  float edge = pow(1. - abs(dot(n, view)), 3.);
  add = gloss(vP, n, view) * .49 + mix(uBounce * .13, uLow * .17, smoothstep(.08, .8, r.z)) * (.53 + edge);
  sunny = .31;
} else if (kind == ${OWN.led}) {
  float panel = u.x / ${B.led.panel.toFixed(3)}, cell = panel / 9.;
  float seam = band(fract(panel) - .5, .015), part = hash(vec2(floor(cell), sign(vP.x)));
  vec3 face = part < .45 ? vec3(.5, .52, .55) : part < .75 ? mix(uTeam, vec3(.3, .015, .04), .6) : vec3(.02, .17, .17);
  vec3 led = lettering(face, vec2(cell, u.y), 10.16, 8. + mod(floor(cell) * 5. + 1., 16.));
  c = vec3(.02); sunny = .3; shade = .8;
  add = led * (.85 + .15 * noise(vec2(u.x * 2., u.y * 6.))) * (1. - .5 * seam) * (${night} ? .75 : .55) * uBanner;
} else if (kind == ${OWN.drape}) {
  float fold = .5 + .5 * sin(u.x * 11. + 1.6 * noise(vec2(u.x * 1.3, 2.))); c *= .72 + .42 * fold * mix(1., .55, smoothstep(.5, 1., u.y)) + .1 * fbm(vec2(u.x, vP.z * 2.)); c *= mix(.8, 1., u.y) + .45 * smoothstep(.92, .97, u.y); add = c * uLow * .35;
} else if (kind == ${OWN.building}) {
  float along = abs(n.x) > .5 ? vP.y : vP.x, strip = step(c.r, c.b) * step(vP.z, 17.), storey = vP.z / ${O.floor.toFixed(2)}, wide = 3.1, hole = band(fract(storey) - .52, .5) * mix(band(fract(along / wide) - .5, .56), 1., strip), lamp = step(.6, hash(vec2(floor(along / wide), floor(storey))));
  c *= 1.8; c = mix(c * (1. - .18 * band(fract(storey) - .1, .1)), mix(c * .36, c * vec3(.5, .66, .72), strip), hole * step(.5, abs(n.x) + abs(n.y))); sunny = 1.; shade = 1.; add = uLow * .1 + (${night} ? vec3(.5, .4, .24) * hole * lamp : vec3(0.));
} else if (kind == ${OWN.leaves}) {
  float clump = fbm(vec2(u.x * .7, vP.z * .8)), leaf = fbm(vec2(u.x * 3., vP.z * 3.2)); c = mix(c * vec3(.5, .62, .55), c * vec3(1.25, 1.15, .8), smoothstep(.3, .75, clump)) * (.6 + .8 * leaf) * (${night} ? .12 : 1.); add = uLow * .05;
} else if (kind == ${OWN.hill}) {
  float ridge = fbm(vec2(u.x * .9, vP.z * .09)); c *= .35; sunny = .2; shade = .3; add = uLow * mix(vec3(.27, .32, .36), vec3(.38, .43, .47), ridge) * (${night} ? .4 : 1.);
} else if (kind == ${OWN.frost}) {
  c *= .25; sunny = 0.; shade = .3; add = uLow * vec3(.86, .8, .68) * (.82 + .16 * fbm(vec2(vP.x * .5, vP.z * .4))) * (${night} ? .5 : 1.);
} else if (kind == ${OWN.land}) {
  c *= .7 + .6 * fbm(vP.xy * .05); shade = .8;
} else if (kind == ${OWN.panel} || kind == ${OWN.ad}) {
  if (kind == ${OWN.ad} && uBanner < .5) discard;
  if (kind == ${OWN.ad} && u.y > 1.5) {
    float index = floor(u.x * .5), wide = u.y > 3.5 ? 4.1 : 6.9;
    u.y -= u.y > 3.5 ? 4. : 2.;
    c = lettering(c, u, wide, 8. + mod(index * 7. + 3., 16.));
  }
  float dirt = fbm(vec2(u.x * .8, vP.z * 2.)); c *= .9 + .14 * dirt - .14 * band(fract(u.x / 1.2) - .5, .012) - .1 * band(u.y - .985, .03);
} else if (kind == ${OWN.smooth}) {
  c *= .92 + .14 * fbm(vec2(u.x * .6, vP.z * 1.1));
} else if (kind == ${OWN.wood}) {
  c *= (.75 + .4 * hash(vec2(floor(vP.y / .18), 1.))) * (1. - .5 * band(fract(vP.y / .18) - .5, .06)) * (.9 + .2 * noise(vec2(vP.x * 2., vP.y * 20.)));
} else if (kind == ${OWN.seam}) {
  c *= (.93 + .12 * fbm(vec2(u.x * .5, vP.z * .9))) * (1. - .16 * band(fract(u.x / 1.8) - .5, .012)) * (1. - .1 * smoothstep(.2, 0., u.y));
}`

const f = v => v.toFixed(3), hex = text => parseInt(text.slice(1), 16), on = key => `vec3(${linear(albedo(hex(G.colour[key]), G.light)).map(f)})`, { front: { back_at: wall }, back_center: gate } = stadium.shell.stands
const [LX, LOW, HIGH] = G.turf, { goal_line: L, tech: K } = G, [dashX, dashY] = [K.dash.x, K.dash.y].map(([on, off]) => on + off)
export const floor = {
  size: [190, 130], edge: 13,
  paint: `float close = min(1., fine * 1.6), weave = .86 + .28 * noise(p * vec2(19., 27.)) * close + .14 * (1. - close), speck = .93 + .14 * noise(p * 6.) * close;
lawn = inside(box(p, vec2(0., ${f((LOW + HIGH) / 2)}), vec2(${f(LX)}, ${f((HIGH - LOW) / 2)})));
c = ${on('turf')} * (.88 + .18 * mottle + .1 * fbm(p * vec2(.35, 2.2))) * weave * grain;
c = mix(c, ${on('north')} * (.9 + .18 * mottle) * weave, step(${f(G.north)}, p.x) * step(q.y, ${f(G.north_y)}));
float edge = step(${f(G.corner[0])}, q.x) * step(${f(G.corner[1])}, q.y), hard = max(step(p.y, ${f(G.main)}), edge);
if (p.y > ${f(wall)} && q.x < ${f(G.door)}) {
  c *= vec3(.51, 1.1, .84) * (1. - .62 * smoothstep(${f(gate.beam[0] - 1)}, ${f(gate.door_at)}, p.y));
  c *= 1. - .4 * smoothstep(${f(gate.side - .75)}, ${f(gate.side)}, q.x);
}
c = mix(c, ${on('main')} * (.86 + .3 * fbm(p * vec2(.5, 1.3))) * speck, hard); c = mix(c, ${on('corner')} * (.9 + .2 * fbm(p * .7)) * speck, edge * step(0., p.y)); c = mix(c, c * 1.35, band(p.y - ${f(G.main)}, .07));
c = mix(c, ${on('curb')} * speck, step(${f(deepNorth - G.curb)}, p.x) * step(q.y, ${f(G.curb_y)}));
spread = mix(1., .9, hard); wet = mix(.35, .6, hard);`,
  marks: `line = max(line, max(band(q.x - ${f(L.x)}, ${f(L.wide)}) * step(q.y, ${f(L.y)}), band(q.y - ${f(L.y - L.wide / 2)}, ${f(L.wide)}) * step(${f(L.fold)}, q.x) * step(q.x, ${f(L.x)})));
line = max(line, band(p.y - ${f(K.y[1])}, ${f(K.wide)}) * step(${f(K.x[0])}, q.x) * step(q.x, ${f(K.x[1])}) * step(mod(q.x - ${f(K.x[0])}, ${f(dashX)}), ${f(K.dash.x[0])}));
line = max(line, max(band(q.x - ${f(K.x[0])}, ${f(K.wide)}), band(q.x - ${f(K.x[1])}, ${f(K.wide)})) * step(${f(K.y[0])}, p.y) * step(p.y, ${f(K.y[1])}) * step(mod(${f(K.y[1])} - p.y, ${f(dashY)}), ${f(K.dash.y[0])}));`
}

const wine = albedo(0x7a2836, 1), black = albedo(0x1f2124, 1), slate = albedo(0x3c4044, 1), silver = 0xc3c8ca, cream = albedo(0xd9d8d0, 1), pale = albedo(0xb9bcba, 1), leather = albedo(0x4a2c31, 1), maroon = albedo(0x6e3138, 1)
const cube = (mesh, [x0, x1], [y0, y1], [z0, z1], colour, kind) => mesh.box([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, (z1 - z0) / 2], colour, kind)
function chair(mesh, x, y, z, { half = 0.24, seat = 0.42, high = 0.9, deep = 0.44, leg = black }, colour) {
  cube(mesh, [x - half, x + half], [y - deep / 2, y + deep / 2], [z + seat - 0.09, z + seat], colour); mesh.box([x, y - deep / 2 - 0.04, z + (seat + high) / 2], [half, 0, 0], [0, 0.035, 0.008], [0, -0.06, (high - seat) / 2], colour)
  mesh.beam([x, y, z], [x, y, z + seat - 0.09], 0.1, leg)
}
function pitchChair(mesh, x, y, z, bench) {
  const half = bench ? 0.27 : 0.25, high = bench ? 1.05 : 0.9, seat = bench ? 0.44 : 0.42, deep = bench ? 0.25 : 0.22
  const color = bench ? wine : maroon, front = y - deep
  const section = (wide, at, h) => [-1, -0.7, 0.7, 1].map(k => [x + k * wide, front + at + 0.052 * k * k, z + h])
  const back = [section(half * 0.91, 0.038, seat - 0.07), section(half, 0, seat + 0.12), section(half, -0.06, high - 0.16), section(half * 0.8, -0.086, high - 0.034), section(half * 0.66, -0.09, high)]
  const behind = p => [p[0], p[1] - 0.073, p[2]]
  for (const [p, q] of pairs(back)) {
    for (let i = 0; i < 3; i++) {
      mesh.quad(p[i], p[i + 1], q[i + 1], q[i], color, OWN.leather)
      mesh.quad(...[p[i], p[i + 1], q[i + 1], q[i]].map(behind), black)
    }
    for (const i of [0, 3]) mesh.quad(p[i], behind(p[i]), behind(q[i]), q[i], leather, OWN.leather)
  }
  for (const [p, q] of pairs(back.at(-1))) mesh.quad(p, q, behind(q), behind(p), color, OWN.leather)
  if (bench) mesh.box([x, front - 0.049, z + high - 0.108], [0.12, 0, 0], [0, 0.012, 0], [0, -0.01, 0.045], cream)
  cube(mesh, [x - half, x + half], [front, y + deep], [z + seat - 0.09, z + seat], color, OWN.leather)
  mesh.beam([x, y, z], [x, y, z + seat - 0.09], 0.1, black)
}
const row = (a, b, pitch) => { const n = Math.floor((b - a) / pitch); return Array.from({ length: n }, (_, i) => a + (b - a) * (i + 0.5) / n) }
const strut = (mesh, points, thick, colour, kind) => { for (const [p, q] of pairs(points)) mesh.beam(p, q, thick, colour, kind) }
const disc = (mesh, at, r, colour, n = 10) => { for (let i = 0; i < n; i += 2) { const p = k => { const a = (i + k) / n * Math.PI * 2; return at(r * Math.cos(a), r * Math.sin(a)) }; mesh.quad(at(0, 0), p(0), p(1), p(2), colour) } }

export const pieces = {
  room_booth_ledge({ mesh }) {
    const [a, b] = C.x, y = -C.at, [left, right] = C.pane
    mesh.beam([a, y + 0.2, C.band[1]], [b, y + 0.2, C.band[1]], 0.12, cream, 0, 0.05)
    for (const [pane, [low, high], half] of [[bigPanes, C.big, 0.07], [smallPanes, C.small, 0.06]]) {
      for (const z of [low, high]) mesh.beam([left, y - 0.15, z], [right, y - 0.15, z], 0.25, slate, 0, 0.055)
      for (const [p, q] of pairs(pane)) for (const x of [p + half, q - half]) mesh.beam([x, y - 0.245, low], [x, y - 0.245, high], 0.044, slate, 0, 0.06)
    }
  },
  room_lounge_frame({ mesh }) {
    const { lounge: L } = C, y = -L.at + 0.1, [a, b] = L.x, foot = L.z[0] - 0.3, n = Math.round((b - a) / L.step); for (const [i, x] of spread(a, b, n).entries()) mesh.beam([x, y, foot], [x, y, L.z[1]], 0.08, i % 3 ? slate : leather, 0, 0.1)
    mesh.beam([a, y, foot + 0.1], [b, y, foot + 0.1], 0.08, slate, 0, 0.14); for (const x of L.door) mesh.beam([x, y + 0.02, foot], [x, y + 0.02, L.z[1]], 0.12, black)
  },
  room_south_frame({ mesh }) {
    const y = -S.at - 0.1, [z0, z1] = S.glass, [d0, d1] = S.door_z; for (const { pane, door } of S.room) for (const [i, [a, b]] of pane.entries()) {
      const [low, high] = door.includes(i) ? [d0, d1] : [z0, z1]; for (const x of [a, b]) mesh.beam([x, y, low], [x, y, high], 0.05, black, 0, 0.08); for (const z of [low + 0.03, high - 0.03]) mesh.beam([a, y, z], [b, y, z], 0.07, black, 0, 0.06)
    }
  },
  room_south_device({ mesh }) {
    for (const x of S.device) { cube(mesh, [x - 0.14, x + 0.14], [-S.at + 0.3, -S.at + 0.52], S.device_z, cream) }
    const [x, y, z] = C.device; cube(mesh, [x - 0.18, x + 0.18], [y - 0.05, y + 0.4], [z - 0.16, z + 0.16], cream); mesh.beam([x, y + 0.1, z - 0.16], [x, y + 0.1, z - 0.6], 0.07, slate); mesh.beam([x, y + 0.1, z - 0.6], [x + 0.9, y + 0.1, z - 0.6], 0.07, slate)
  },
  room_north_frame({ mesh }) {
    const y = -N.glass_at + 0.05, z0 = N.wall[1] - 0.9, a = N.block.x[1], b = N.x[1], n = Math.round((b - a) / N.step); for (const [i, x] of spread(a, b, n * 2).entries()) mesh.beam([x, y, z0], [x, y, N.glass[1]], i % 2 ? 0.05 : 0.11, black, 0, 0.1)
    for (const z of [z0 + 0.1, N.glass[1] - 0.05]) mesh.beam([a, y, z], [b, y, z], 0.1, black, 0, 0.08)
  },
  room_north_rail({ mesh, bars }) { const [a, b] = N.x, line = [[a, -N.at - 0.07, N.wall[1]], [b, -N.at - 0.07, N.wall[1]]], high = N.rail - N.wall[1]; grille(bars, line, [0.05, high], { gap: 0.13, bar: 0.02, post: 1.3, width: 0.05 }, albedo(0x34373a, 1)); rail(mesh, line, high, 0.05, slate) },
  room_north_chair({ mesh }) { const [a, b] = [N.block.x[1] + 0.4, N.x[1] - 0.4]; for (const [y, z] of N.chair) for (const [i, x] of row(a, b, N.pitch).entries()) if (i % 9) chair(mesh, x, -y, z, { half: 0.26 }, leather) },
  room_south_chair({ mesh }) {
    const [n, at] = S.group; for (const { x: [a, b] } of S.room) for (const [y, z] of S.chair) for (const k of b - a > 8 ? at : [0.27, 0.77]) { const count = b - a > 8 ? n : 4; for (let i = 0; i < count; i++) chair(mesh, mix(a, b, k) + (i - (count - 1) / 2) * S.pitch, -y, z, { half: 0.27, high: 0.92, deep: 0.5 }, maroon) }
  },

  seat_vip_table({ mesh }) {
    const { wide, deep, high, hole } = R.vip_table; for (const b of blocks.filter(b => b.code.startsWith('V'))) for (const { at, floor, runs } of b.lines.values()) for (const r of runs) for (let i = 0; i < r.count - 1; i += 2) {
      const x = r.left - (i + 0.5) * r.pitch, y = -at + 0.08, z = floor + high; cube(mesh, [x - wide / 2, x + wide / 2], [y - deep / 2, y + deep / 2], [z - 0.16, z], black); for (const k of both) disc(mesh, (i, j) => [x + k * 0.048 + i, y + 0.05 + j, z + 0.003], hole, 0x08090a, 12)
    }
  },
  seat_press_chair({ mesh }) { for (const { u: [a, b], s, z } of pressDesks) { const n = Math.max(1, Math.round((b - a) / 0.72)); for (let i = 0; i < n; i++) chair(mesh, a + (i + 0.5) * (b - a) / n, -s, z, { half: 0.2, high: 0.82, deep: 0.38 }, black) } },
  seat_press_desk_edge({ mesh }) { const { before, depth, high, thick } = R.booth_press; for (const { u: [a, b], s, z } of [...pressDesks, ...mainDesks]) { const y = -(s - before - depth / 2) + 0.01; mesh.beam([a, y, z + high - thick / 2], [b, y, z + high - thick / 2], 0.02, cream, 0, thick + 0.01); for (const x of [a + 0.05, b - 0.05]) mesh.beam([x, y - depth + 0.06, z], [x, y - depth + 0.06, z + high - thick], 0.04, black) } },
  seat_box_desk_leg({ mesh }) {
    const D = R.box_desk, deck = belts.E2; for (const { u, s, z } of boxDesks) {
      const at = (x, y, h) => point(deck, u + x, s - D.before + y, z + h), out = D.long / 2 - 0.12; for (const k of both) { for (const y of [0.06, D.depth - 0.06]) mesh.beam(at(k * out, y, -0.25), at(k * out, y, D.high - D.thick), D.leg, black); mesh.beam(at(k * out, 0.06, 0.06), at(k * out, D.depth - 0.06, 0.06), D.leg, black) }
      mesh.beam(at(-out, 0.06, D.high - 0.09), at(out, 0.06, D.high - 0.09), 0.04, black, 0, 0.06); mesh.beam(at(-D.long / 2, D.depth / 2, D.high + D.screen / 2), at(-D.long / 2, D.depth / 2 + 0.16, D.high + D.screen / 2), 0.03, black, 0, D.screen)
    }
  },
  seat_box_curtain_pipe({ mesh }) {
    const D = R.box_desk, deck = belts.E2, foot = albedo(0x4a4644, 1); for (const { u: [a, b], s, z } of curtains) for (const u of spread(a, b, Math.round((b - a) / D.foot))) mesh.beam(point(deck, u, s + D.curtain_back, z), point(deck, u, s + D.curtain_back, z + D.rear[0] + 0.04), 0.045, foot)
  },
  seat_box_bench({ mesh }) {
    const { long, bench } = R.box_desk, deck = belts.E2, grey = albedo(0x2a2c30, 1); for (const { u, s, z } of boxDesks) {
      const at = (x, back, h) => point(deck, x, s + back, z + h), ends = [u - long / 2, u + long / 2]; planks(mesh, at, ends, [[-0.2, 0.36], [-0.21, 0.42], [0.17, 0.4], [0.28, bench], [0.31, bench - 0.01], [0.24, 0.34], [-0.2, 0.36]], grey)
      for (const x of ends) mesh.quad(at(x, -0.2, 0.36), at(x, 0.2, 0.36), at(x, 0.17, 0.41), at(x, -0.21, 0.42), grey); for (const x of [ends[0] + 0.25, ends[1] - 0.25]) mesh.beam(at(x, 0, 0), at(x, 0, 0.37), 0.06, black, 0, 0.3)
    }
  },
  seat_premium_table({ mesh }) {
    const { wide, deep, high, before, hole } = R.premium_table, top = albedo(0x8a3346, 1), n = 10; for (const b of blocks.filter(b => b.lines.has(38))) { const { at: s, floor, runs } = b.lines.get(38); for (const r of runs) {
      const x = (r.left + r.right) / 2, y = -(s - before), z = floor + high, rim = Array.from({ length: n + 1 }, (_, i) => [x + wide / 2 * Math.cos(Math.PI * i / n), y - deep * Math.sin(Math.PI * i / n)]), up = ([p, q], h) => [p, q, h]
      for (let i = 0; i < n; i++) { mesh.quad([x, y, z], up(rim[i], z), up(rim[i + 1], z), up(rim[i + 1], z), top); mesh.quad(up(rim[i], z - 0.05), up(rim[i + 1], z - 0.05), up(rim[i + 1], z), up(rim[i], z), top) }
      mesh.quad([x - wide / 2, y, z - 0.05], [x + wide / 2, y, z - 0.05], [x + wide / 2, y, z], [x - wide / 2, y, z], top); mesh.tube([x, y - deep * 0.42, floor], [x, y - deep * 0.42, z - 0.05], 0.05, wine, 0, 8); mesh.tube([x, y - deep * 0.42, floor], [x, y - deep * 0.42, floor + 0.04], 0.26, wine, 0, 10); disc(mesh, (i, j) => [x + i, y - deep * 0.42 + j, floor + 0.04], 0.26, wine)
      for (const k of [-0.48, -0.16, 0.16, 0.48]) disc(mesh, (i, j) => [x + k + i, y - 0.09 + j, z + 0.003], hole, 0x08090a, 8)
    } }
  },

  side_va_chair({ mesh }) { for (const [a, b] of R.va.x) for (const [y, z] of R.va.chair) { const n = Math.floor((b - a - 0.3) / R.va.pitch); for (let i = 0; i < n; i++) pitchChair(mesh, a + (b - a) / 2 + (i - (n - 1) / 2) * R.va.pitch, -y, z, false) } },
  side_bench_rib({ mesh }) {
    const { x: list, roof, rib, front, step } = R.bench, zinc = albedo(0xadaaa2, 1); for (const [a, b] of list) {
      for (const x of spread(a, b, rib - 1)) strut(mesh, benchRoof.map(([s, h]) => [x, -s, h]), 0.07, zinc)
      for (const [s, h] of [roof[1], roof[3], roof.at(-2), roof.at(-1)]) mesh.beam([a, -s, h], [b, -s, h], 0.07, zinc, 0, 0.09)
      for (const x of [a, b]) mesh.beam([x, -front - 0.4, step], [x, -front - 0.4, roof.at(-1)[1] - 0.02], 0.06, zinc)
      mesh.beam([a, -front + 0.02, step], [b, -front + 0.02, step], 0.06, wine, 0, 0.1)
    }
  },
  side_bench_seat({ mesh }) { const { x: list, seat, seat_at: y, step } = R.bench; for (const [a, b] of list) for (let i = 0; i < seat; i++) pitchChair(mesh, mix(a + 0.42, b - 0.42, i / (seat - 1)), -y, step, true) },
  side_goal_net_post({ mesh }) {
    const { north, south, high, tie } = G.net_post, { length, goal } = PITCH, dark = albedo(0x1b1d1f, 1); for (const [x, ys] of [north, south]) for (const [i, y] of ys.entries()) { mesh.beam([x, y, 0], [x, y, high], 0.07, dark); mesh.beam([x, y, tie], [Math.sign(x) * (length / 2 + goal.depth - 0.1), (i ? 1 : -1) * goal.width / 2, goal.height - 0.12], 0.012, 0xd8dada); cube(mesh, [x - 0.18, x + 0.18], [y - 0.18, y + 0.18], [0, 0.05], dark) }
  },
  side_ad_brace({ mesh }) {
    const steel = albedo(0x6f7478, 1); for (const { from: [x0, y0], to: [x1, y1], way: [wx, wy] } of adPanels) for (const k of [0.17, 0.5, 0.83]) {
      const x = mix(x0, x1, k) - wx * (A.thick + 0.02), y = mix(y0, y1, k) - wy * (A.thick + 0.02), foot = [x - wx * A.foot, y - wy * A.foot, 0.03]; mesh.beam([x, y, 0.03], [x, y, A.high - 0.05], 0.04, steel, OWN.ad); mesh.beam([x, y, A.high - 0.12], foot, 0.035, steel, OWN.ad); mesh.beam([x, y, 0.03], foot, 0.04, steel, OWN.ad)
    }
  },
  side_camera_leg({ mesh }) {
    const { camera } = R.corner, steel = albedo(0xa3a8aa, 1); for (const { x: [a, b], y: [c, d], z } of camera) { const xs = [a + 0.08, b - 0.08], ys = spread(c + 0.08, d - 0.08, Math.max(1, Math.round((d - c) / 1.8))); for (const x of xs) { for (const y of ys) { mesh.beam([x, y, 0], [x, y, z + 0.95], 0.05, steel, KIND.steel) } for (const h of [0.35, 1.2, z + 0.5, z + 0.93]) mesh.beam([x, ys[0], h], [x, ys.at(-1), h], 0.045, steel, KIND.steel); for (const [p, q] of pairs(ys)) mesh.beam([x, p, 0.35], [x, q, z - 0.15], 0.04, steel, KIND.steel) } for (const y of ys) mesh.beam([xs[0], y, z - 0.16], [xs[1], y, z - 0.16], 0.05, steel, KIND.steel) }
  },
  side_back_led_edge({ mesh }) { const y = wall - B.led.thick - 0.03, [z0, z1] = B.led.z; for (const k of both) { for (const z of [z0 - 0.03, z1 + 0.03]) mesh.beam([k * B.led.x[0], y, z], [k * B.led.x[1], y, z], 0.05, slate, 0, 0.05); for (const x of spread(...B.led.x, 45)) mesh.beam([k * x, y + 0.012, z0], [k * x, y + 0.012, z1], 0.015, black) } },

  far_wall_vent({ mesh }) {
    const { at, size: [wide, high], gap, below } = R.windows.vent, plate = albedo(0x8d8f8c, 1), slat = albedo(0x6b6e6d, 1);
    for (const [key, list] of Object.entries(windowPosts)) for (const s of at.flatMap(s => [-s, s])) for (const k of both) {
      const want = s + k * gap / 2, i = list.findIndex(p => p.s >= want), [p, q] = [list[i - 1], list[i]], t = (want - p.s) / (q.s - p.s), [x, y, z] = [0, 1, 2].map(n => mix(p.wall[n], q.wall[n], t)), long = Math.hypot(q.wall[0] - p.wall[0], q.wall[1] - p.wall[1]), way = [(q.wall[0] - p.wall[0]) / long, (q.wall[1] - p.wall[1]) / long], turn = way[1] * x - way[0] * y > 0 ? -1 : 1, n = [way[1] * turn, -way[0] * turn]
      const o = [x + n[0] * 0.03, y + n[1] * 0.03, z - below], half = way.map(v => v * wide / 2); mesh.box(o, [...half, 0], [n[0] * 0.03, n[1] * 0.03, 0], [0, 0, high / 2], plate)
      for (let i = 0; i < 5; i++) { const h = z - below + high * ((i + 0.5) / 5 - 0.5), at = [o[0] + n[0] * 0.035, o[1] + n[1] * 0.035]; mesh.beam([at[0] - half[0] * 0.88, at[1] - half[1] * 0.88, h], [at[0] + half[0] * 0.88, at[1] + half[1] * 0.88, h], 0.02, slat, 0, 0.1) }
    }
  },
  far_window_open({ mesh }) {
    const { open, half } = R.windows; for (const [key, list] of Object.entries(windowPosts)) for (const s of open.flatMap(s => [-s, s])) {
      const way = key === 'main' ? 1 : -1, i = list.findIndex(p => p.s > s), [p, q] = [list[i - 1], list[i]], mid = paneMid(s), at = (e, h, off) => [e.x, e.y + way * off, h]
      strut(mesh, [at(p, mid - half, 0.3), at(q, mid - half, 0.3), at(q, mid + half, 0.14), at(p, mid + half, 0.14), at(p, mid - half, 0.3)], 0.09, slate)
    }
  }
}
