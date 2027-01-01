import { blocks, d, stadium, toPitch } from './geometry.js'
import { bays, columnsX, columnsY, dashes, houses, town } from './rooms.js'
import { mix, pairs } from './pen.js'
import { EXTRA, letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { grille, posts, rail } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const S = stadium.shell.rooms, { levels: L, columns: C, glass4: G, ceiling: T, broadcast: X, press: P, ground: F, boards: D, bench: W, corner_deck: Q, gates: E } = S
const hex = v => parseInt(v.slice(1), 16), f = v => v.toFixed(3), span = (from, to, step) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step)
const linear = (colour, light) => [16, 8, 0].map(k => ((albedo(colour, light) >> k & 255) / 255) ** 2.2), vec3 = (colour, light) => `vec3(${linear(colour, light).map(f)})`
const ROOM = 70, HALL = 71, FAR = 72, LEAF = 73, HILL = 74, DAY = 75, LED = 76, LEDBACK = 77, SOFFIT = 78, PANEL = 79, DARK = 80, GROUND = 81, SKY = 82, RAMP = 83, DEEP = 84
const inside = colour => albedo(colour, 0.6), black = albedo(0x17181c, 0.7), steel = albedo(0xb9bec2, 0.8), white = albedo(0xeef0f1), warm = albedo(hex(T.line_colour), 0.8)

export const looks = {
  room_column: [inside(0x23232b), KIND.plain], room_ceiling: [inside(hex(T.colour)), SOFFIT], room_3f_floor: [inside(0x8f8a84), KIND.concrete], room_4f_floor: [inside(0x9a9793), KIND.concrete], room_2f_floor: [inside(0xb9ac98), KIND.concrete],
  room_3f_back: [inside(0x74553d), HALL], room_3f_oak: [inside(0x9a7145), HALL], room_4f_back: [inside(0x7d5c42), HALL], room_dark: [inside(0x33353a), DARK], room_pale: [inside(0xd6b78e), KIND.concrete], room_2f_back: [inside(0xe6e3dc), HALL], room_low_wall: [inside(0x5f5650), KIND.concrete], room_door_light: [0xffffff, DAY],
  room_4f_glass: [0x8b9296, EXTRA.pane], room_4f_inner: [inside(0x4b3f2e), ROOM],
  room_broadcast_box: [albedo(hex(X.colour), 0.27), PANEL], room_broadcast_wing: [albedo(0x2c2f37, 0.3), PANEL], room_broadcast_window: [0x8b9296, EXTRA.pane], room_broadcast_sky: [0xb4cfe0, EXTRA.pane], room_broadcast_view: [0xffffff, SKY], room_press_view: [0xb0b8bc, SKY], room_press_window: [0x8b9296, EXTRA.pane], room_press_wall: [inside(0x2a2c31), PANEL], room_camera_stand: [albedo(hex(S.camera_stand.colour)), KIND.concrete], door_north_4f: [inside(0x1b1d21), KIND.plain], door_north_light: [0xe8f0f6, EXTRA.lit],
  room_gate_inner: [inside(0x6e757b), KIND.concrete], room_gate_door: [inside(hex(E.door)), KIND.plain], room_gate_ramp: [albedo(hex(F.pave), 1), RAMP], room_gate_light: [0xa8a8a8, DAY], room_gate_plate: [albedo(0x9da3a8, 0.9), KIND.plain], room_gate_post: [inside(0x747b82), KIND.plain], room_gate_head: [inside(0x26282b), KIND.plain], room_gate_dark: [inside(0x1d1e22), DEEP], room_south_under: [inside(0x1d1e22), DARK], room_corner_floor: [albedo(0x9a9da0), KIND.concrete], room_corner_wall: [albedo(0xd2d4d5, 1.2), KIND.concrete], out_deck_roof: [albedo(0xf2f3f4), KIND.plain],
  pitch_floor_box: [albedo(0x8c949c, 1.2), KIND.plain], pitch_led_board: [albedo(hex(D.colour), 1), LED], pitch_led_back: [albedo(0x24282a, 1), LEDBACK], pitch_bench_frame: [albedo(0x9aa0a4, 1), KIND.concrete], pitch_bench_roof: [0xdfe7ea, EXTRA.pane],
  out_ground: [albedo(0x9a9d92, 1), GROUND], out_town: [0xffffff, FAR], out_sw_buildings: [0xffffff, FAR], out_se_buildings: [0xffffff, FAR], out_north_buildings: [0xffffff, FAR], out_back_house: [albedo(hex(S.around.near_house.colour), 1), FAR], out_se_arch_roof: [albedo(hex(S.around.arch.colour), 1.6), KIND.plain],
  out_sw_trees: [0xffffff, LEAF], out_se_trees: [0xffffff, LEAF], out_back_view: [0xffffff, LEAF], out_under_terrace: [0xffffff, LEAF], out_under_wall: [albedo(0xcfbb9f, 1.2), KIND.concrete], out_under_column: [albedo(hex(C.corner_colour), 1), KIND.concrete], out_sw_hills: [albedo(0xb4bfc8, 1), HILL], out_nw_hills: [albedo(0x8d9c98, 1), HILL]
}

const tints = [...houses.map(([, , , , colour, look]) => [colour, ['flat', 'windows', 'floors', 'fins'].indexOf(look)]), ...town.map(colour => [colour, 1])]
export const head = `
const vec4 TINT[${tints.length}] = vec4[${tints.length}](${tints.map(([colour, look]) => `vec4(${linear(hex(colour), 1).map(f)}, ${look}.)`)});
vec3 outdoor() { return (uSunCol * .67 + uSky) * .526; }
float shown(float wide) { return clamp(1.6 - fwidth(vP.z) / wide, 0., 1.); }`
const night = 'uFlood > .5'
export const kinds = `if (kind == ${ROOM}) {
  float plate = hash(vec2(floor(u.x / .9), 3.)); c *= (.82 + .3 * plate) * (1. - .5 * band(fract(u.x / .9) * .9 - .45, .02)) * (.85 + .3 * fbm(vec2(u.x * 5., u.y * 1.2)));
  add = c * vec3(1.15, .8, .5) * (${night} ? .55 : .3) * (.35 + .65 * smoothstep(.1, 1., u.y)); shade = .55;
}
else if (kind == ${HALL}) {
  c *= (.88 + .2 * hash(vec2(floor(u.x / 1.8), 5.))) * (1. - .45 * band(fract(u.x / 1.8) * 1.8 - .9, .025)) * (.86 + .28 * fbm(vec2(u.x * 4., u.y * 1.5)));
  add = c * vec3(1.1, .78, .48) * (${night} ? .3 : .08) * smoothstep(.15, 1., u.y); shade = .58;
}
else if (kind == ${DARK}) { c *= 1. - .35 * band(fract(u.x / 2.25) * 2.25 - 1.1, .05) + .25 * step(.6, hash(vec2(floor(u.x / 2.25), 7.))); shade = .55; }
else if (kind == ${SOFFIT}) { c *= .78 + .4 * fbm(vP.xy * vec2(.6, .9)); c *= 1. - .25 * band(fract(vP.x / 1.8) * 1.8 - .9, .02); shade = .7; }
else if (kind == ${PANEL}) { float joint = n.z > .5 ? 0. : band(fract(u.x / 1.8) * 1.8 - .9, .03) * smoothstep(120., 40., far); c *= (.92 + .16 * fbm(vec2(u.x * .4, u.y * 2.))) * (1. - .4 * joint); }
else if (kind == ${DEEP}) { add = c * outdoor() * .3; c = vec3(0.); }
else if (kind == ${DAY}) {
  vec3 low = mix(vec3(.10, .13, .06), vec3(.34, .33, .18), fbm(vec2(u.x * 1.4, u.y * 4.))), sky = vec3(.8, .84, .86), view = mix(low, sky, smoothstep(.35, .7, u.y + .25 * (noise(vec2(u.x * .7, 2.)) - .5)));
  float bar = max(band(fract(u.x / 1.5) * 1.5 - .75, .09), max(band(u.y - .04, .08), band(u.y - .8, .03)));
  add = mix(view * outdoor() * .95 + (${night} ? vec3(.12, .1, .07) : vec3(0.)), vec3(.012), bar) * c; c = vec3(0.);
}
else if (kind == ${SKY}) { add = mix(uLow, uTop, .5 + .2 * u.y) * c + (${night} ? vec3(.10, .09, .07) : vec3(0.)); c = vec3(0.); }
else if (kind == ${FAR}) {
  float id = floor(u.x / 1000.); vec4 tint = id < .5 && c.r < .95 ? vec4(c, 1.) : TINT[int(id)]; vec2 w = vec2(mod(u.x, 100.), n.z > .5 ? 0. : u.y); float side = mod(floor(u.x / 100.), 10.), hole = 0., pane = n.z > .5 ? 0. : step(.28, fract(w.x / 3.4)) * step(fract(w.x / 3.4), .74) * step(.32, fract(w.y / 3.3)) * step(fract(w.y / 3.3), .78);
  if (n.z < .5) { if (tint.a > .5 && tint.a < 1.5) hole = pane; else if (tint.a > 1.5 && tint.a < 2.5) hole = step(.42, fract(w.y / 3.3)) * step(fract(w.y / 3.3), .82) * step(.06, fract(w.x / 7.)); else if (tint.a > 2.5) hole = step(.45, fract(w.x / 4.6)); }
  float clear = shown(1.8), lamp = step(.62, hash(vec2(floor(w.x / 3.4) + id * 7., floor(w.y / 3.3)))); c = vec3(0.);
  vec3 wall = tint.rgb * (side > .5 && side < 2.5 ? .74 : 1.) * (.95 + .1 * noise(w * .2));
  add = mix(wall, wall * vec3(.5, .55, .6), hole * mix(.35, 1., clear) * .8) * outdoor() + (${night} ? wall * .012 + vec3(.5, .42, .28) * step(.5, tint.a) * pane * lamp * .16 : vec3(0.));
}
else if (kind == ${LEAF}) {
  float id = floor(u.x / 10.), x = u.x - id * 10., pick = hash(vec2(id, 2.)), clump = fbm(vec2(u.x * .9, vP.z * .55) + id), fine = fbm(vec2(u.x * 3.1, vP.z * 2.) + id);
  vec3 leaf = pick < .45 ? vec3(.058, .075, .032) : pick < .75 ? vec3(.13, .115, .04) : vec3(.15, .092, .042); if (id > 79. && id < 110.) leaf *= vec3(1.7, 1.7, 1.25);
  c = vec3(0.); add = leaf * (.35 + 1.1 * clump) * (.6 + .8 * fine) * (.55 + .6 * u.y) * (outdoor() * 1.5 + (${night} ? vec3(.03) : vec3(0.)));
  add = mix(add, vec3(.42, .45, .46) * outdoor(), .3 * smoothstep(90., 420., far));
}
else if (kind == ${HILL}) {
  float fold = fbm(vec2(u.x * .012, vP.z * .02 + u.x * .006)), wood = fbm(vec2(u.x * .06, vP.z * .09)); bool near = c.r < c.b * .95 && c.g > c.b * .98;
  vec3 hill = c * (.74 + .34 * fold + .22 * wood); if (near) hill = mix(hill, vec3(.42, .33, .2), .28 * smoothstep(.5, .75, wood)); float homes = smoothstep(42., 30., vP.z) * smoothstep(.45, .75, noise(vec2(u.x * .42, vP.z * 1.1))); hill = mix(hill, vec3(.66, .64, .62), homes * .55);
  c = vec3(0.); add = hill * outdoor() + (${night} ? vec3(.3, .25, .16) * homes * step(.6, hash(floor(vec2(u.x * .3, vP.z * .5)))) * .15 : vec3(0.));
}
else if (kind == ${LED}) {
  float seam = band(fract(u.x / .96) * .96 - .48, .015), near = smoothstep(40., 8., far); c *= 1. - .35 * seam * near; c *= 1. + .25 * near * step(.5, fract(u.y * 24.));
  if (${night}) { float tile = floor(u.x / 9.6), wave = smoothstep(.0, .5, fract(u.x / 9.6 + u.y * .12)) * smoothstep(1., .5, fract(u.x / 9.6 + u.y * .12)); add = mix(uTeam * .8, vec3(.6), .55 * wave * step(.4, hash(vec2(tile, 9.)))) * .55 * (1. - .3 * seam); c = vec3(.02); }
}
else if (kind == ${LEDBACK}) { float cell = band(fract(u.x / .48) * .48 - .24, .05); c = mix(c, c * 2.2, cell * smoothstep(30., 6., far)) * (.8 + .4 * step(.5, u.y)); shade = .8; }
else if (kind == ${RAMP}) { c = ${vec3(hex(F.pave), 0.5)} * (.88 + .22 * fbm(vP.xy * .9)); if (u.x < 0.) c = mix(c, vec3(.5), band(u.x - ${f(F.se_line)}, .12)); c *= mix(1., .55, smoothstep(.3, 1., u.y)); }
else if (kind == ${GROUND}) { float patchy = fbm(vP.xy * .03); c = mix(c, vec3(.1, .14, .05), smoothstep(.45, .6, patchy) * .7); }`

const [lx, ly] = F.lawn, ex = d.front_wall_side, ey = d.front_wall_long, se = E.se, cut = Object.fromEntries(Object.entries(E.mouths).map(([name, [a, b]]) => [name, { sum: (Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(b[0]) + Math.abs(b[1])) / 2, from: Math.abs(b[0]) - Math.abs(b[1]), to: Math.abs(a[0]) - Math.abs(a[1]) }]))
const gate = ({ sum, from, to }, sx, sy) => `(${sx > 0 ? 'p.x > 0.' : 'p.x < 0.'} && ${sy > 0 ? 'p.y > 0.' : 'p.y < 0.'} && q.x + q.y < ${f(sum)} && q.x - q.y > ${f(from)} && q.x - q.y < ${f(to)})`
export const floor = {
  size: [140, 112], edge: 12.6, stripe: 5.25,
  head: `
vec3 cool(vec3 k) { return uSunCol.r > 0. ? mix(k, vec3(1.), sunlit(vP)) : vec3(1.); }`,
  tint: 'vec3(.86, .95, .74)',
  paint: `
bool bay = p.y < 0. && q.x > ${f(F.bay.x[0])} && q.x < ${f(F.bay.x[1])} && q.y < ${f(F.bay.y)}, notch = p.y > 0. && p.x > ${f(F.notch.x[0])} && p.x < ${f(F.notch.x[1])} && q.y < ${f(F.notch.y)}, tunnel = p.y < 0. && q.x < ${f(F.tunnel[0])} && q.y < ${f(F.tunnel[2])}, big = p.x > ${f(se.x[0])} && p.x < ${f(se.x[1])} && p.y > 40. && p.y < ${f(se.y[1])} && p.y - p.x < ${f(se.corner[0][1] - se.corner[0][0])}, mouth = ${gate(cut.sw, -1, -1)} || ${gate(cut.nw, 1, -1)} || ${gate(cut.ne, 1, 1)};
if (o > .6 && !bay && !tunnel && !notch && !big && !mouth) discard;
if (big && p.y > ${f(F.se_band[1])} || mouth && q.x + q.y > ${f(ex + ey)}) discard;
lawn = inside(box(p, vec2(0.), vec2(${f(lx)}, ${f(ly)})));
c = ${vec3(hex(F.turf))} * (.9 + .16 * mottle) * mix(1., grain, .8) * (1. + .06 * (noise(vec2(p.x * .7, p.y * 14.)) - .5) * fine) * cool(vec3(.72, .55, .95));
float rim = max(q.x - ${f(ex - F.kerb)}, q.y - ${f(ey - F.kerb)}), run = q.x - ${f(ex)} > q.y - ${f(ey)} ? p.y : p.x, slab = mod(run, .6);
vec3 pale = ${vec3(hex(F.kerb_colour))} * (.98 + .2 * fbm(p * 1.3)), iron = ${vec3(hex(F.lid_colour))} * mix(.72, .45 + .55 * step(.45, fract(run * 22.)), smoothstep(14., 5., far));
vec3 strip = pale * (.96 + .08 * hash(vec2(floor(run / .6), 4.))) * (1. - .4 * band(min(slab, .6 - slab), .012) * smoothstep(60., 20., far));
${F.lids.map(at => `strip = mix(strip, iron, inside(max(abs(run - ${f(at)}) - ${f(F.lid[1] / 2)}, abs(rim - ${f(F.kerb / 2)}) - ${f(F.lid[0] / 2)})));`).join(' ')}
c = mix(c, strip, inside(-rim) * (1. - lawn));
float each = abs(mod(q.y - ${f(F.plate_first)} + ${f(F.plate_step / 2)}, ${f(F.plate_step)}) - ${f(F.plate_step / 2)}), square = max(each, abs(q.x - ${f(F.plate_x)})) - ${f(F.plate / 2)}; if (q.y < 39.) c = mix(c, ${vec3(hex(F.plate_colour))} * mix(1., .72, smoothstep(-.05, -.08, square)), inside(square));
vec3 pave = ${vec3(hex(F.pave))} * (.88 + .22 * fbm(p * .9));
if ((bay || notch) && q.y > ${f(ey)}) c = pale * .9;
if (tunnel && q.y > ${f(ey)}) c = pave * mix(1., .55, smoothstep(43., 48., q.y));
if (mouth && rim > ${f(F.kerb)}) c = pave * mix(1., .55, smoothstep(0., 7., o));
if (big && p.y > ${f(F.se_band[0])}) {
  float in2 = step(p.y, ${f(F.se_band[1])}), slot = abs(mod(p.x + 58., 1.72) - .86); c = mix(pave, pale * 1.1, in2); if (in2 > .5 && slot < .5 && abs(p.y - ${f(F.se_band[0] + 0.45)}) < .22) c = iron;
  c = mix(c, vec3(.5), band(p.x - ${f(F.se_line)}, .12));
}`,
  marks: dashes.map(([x0, x1, y0, y1]) => `line = max(line, inside(box(p, vec2(${f((x0 + x1) / 2)}, ${f((y0 + y1) / 2)}), vec2(${f((x1 - x0) / 2)}, ${f((y1 - y0) / 2)}))));`).join(' ')
}

const sides = [[-1, 'main'], [1, 'back']], lit = (mesh, a, b, c, e, colour, bright) => mesh.quad(a, b, c, e, colour, EXTRA.lit, [bright, 0, bright, 0, bright, 1, bright, 1])
const solid = (mesh, [x0, x1], [y0, y1], [z0, z1], colour, kind = KIND.plain) => mesh.box([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, (z1 - z0) / 2], colour, kind)
const between = [...columnsX.slice(0, -1).map(x => x + C.step / 2)], betweenY = columnsY.slice(0, -1).map(y => y + C.north_step / 2)
const middles = tier => sides.map(([, stand]) => blocks.filter(b => b.stand === stand && b.tier === tier && /^\d+$/.test(b.code)).map(b => ({ code: b.code, x: toPitch(b.deck, (b.left + b.right) / 2, 0).x })))
const signs = { 1: middles(1), 2: middles(2) }

export const pieces = {
  wall_block_sign({ mesh }) {
    sides.forEach(([side], i) => { for (const x of columnsX) for (const [tier, floor] of [[1, L.floor3], [2, L.floor4]]) {
      const list = signs[tier][i], low = list.filter(b => b.x < x).sort((a, b) => b.x - a.x)[0], high = list.filter(b => b.x > x).sort((a, b) => a.x - b.x)[0], two = [low, high].filter(Boolean).map(b => b.code).sort(), y = side * (C.side[0] - 0.012), h = 0.25, wide = 0.45, top = floor + 2.35
      const right = -side
      two.forEach((code, k) => { const z = top - k * (h + 0.09), x0 = x - right * 0.42, x1 = x0 + right * wide; letters(mesh, code, [[x0, y, z - h], [x1, y, z - h], [x1, y, z], [x0, y, z]], black) })
      for (const e of [-1, 1]) { const at = x + e * (C.thick / 2 + 0.012), ends = [0.08, 0.08 + wide].map(v => side * (C.side[0] + v)).sort((a, b) => e * (b - a)), [y0, y1] = ends; two.forEach((code, k) => { const z = top - k * (h + 0.09); letters(mesh, code, [[at, y0, z - h], [at, y1, z - h], [at, y1, z], [at, y0, z]], black) }) }
      if (two.length > 1) mesh.beam([x - right * 0.42, y, top - h - 0.045], [x + right * 0.03, y, top - h - 0.045], 0.02, white)
    } })
  },
  room_column_pipe({ mesh }) { for (const [side] of sides) for (const x of columnsX) for (const z of [[L.floor3, L.soffit3 + 0.6], [L.floor4, L.soffit4]]) mesh.tube([x + 0.68, side * 63.55, z[0]], [x + 0.68, side * 63.55, z[1]], 0.055, steel, KIND.plain, 6) },
  room_line_light({ mesh }) {
    const h = 0.035, one = (p, q) => { const [dx, dy] = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(dx, dy), n = [-dy / l * h, dx / l * h], z = T.line_z, at = (e, k, up) => [e[0] + n[0] * k, e[1] + n[1] * k, z + up]; lit(mesh, at(p, -1, 0), at(q, -1, 0), at(q, 1, 0), at(p, 1, 0), hex(T.line_colour), 3.2); for (const k of [-1, 1]) lit(mesh, at(p, k, 0), at(q, k, 0), at(q, k, 0.07), at(p, k, 0.07), hex(T.line_colour), 3.2); mesh.beam([...p, z + 0.11], [...q, z + 0.11], 0.08, black) }
    for (const [side] of sides) for (const x of between) if (side > 0 || Math.abs(x) > 23) one([x - T.line_long / 2, side * T.line_at], [x + T.line_long / 2, side * T.line_at])
    for (const y of betweenY) one([78.2, y - 3.1], [78.2, y + 3.1])
  },
  room_downlight({ mesh }) { for (const y of T.down_at) for (const x of span(-T.down_x + 0.25, T.down_x - 0.25, T.down_step)) { const z = L.deep3 - 0.02, r = 0.09, p = (i, j) => [x + i * r, -y + j * r, z]; mesh.tube([x, -y, z + 0.16], [x, -y, z], r + 0.02, black, KIND.plain, 6); lit(mesh, p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), hex(T.line_colour), 4) } },
  room_spotlight({ mesh }) { for (const [side] of sides) for (const x of span(-57, 57, T.spot_step)) { const y = side * T.spot_at, z = L.soffit4 - 0.05, r = 0.055; mesh.tube([x, y, z], [x, y, z - 0.25], 0.075, black, KIND.plain, 6); lit(mesh, [x - r, y - r, z - 0.251], [x + r, y - r, z - 0.251], [x + r, y + r, z - 0.251], [x - r, y + r, z - 0.251], 0xfff1d8, 2.4) } },
  room_ceiling_duct({ mesh }) {
    for (const [side] of sides) {
      for (const [y, r, z] of [[66.3, 0.14, 10.95], [70.2, 0.2, 10.85]]) mesh.tube([-62, side * y, z], [61, side * y, z], r, steel, KIND.plain, 8)
      if (side > 0) for (const [a, b] of [[-62, -14], [14.2, 61]]) { mesh.tube([a, 66.4, 15.3], [b, 66.4, 15.3], 0.14, steel, KIND.plain, 8); mesh.tube([a, 69.6, 15.1], [b, 69.6, 15.1], 0.22, steel, KIND.plain, 8) }
      for (const [y, z, from, to] of [[68.2, 10.7, -62, 61], ...side > 0 ? [[67.6, 15.05, -62, -14], [67.6, 15.05, 14.2, 61]] : []]) { for (const e of [-0.2, 0.2]) mesh.beam([from, side * y + e, z], [to, side * y + e, z], 0.05, black, KIND.plain, 0.08); for (const x of span(from + 0.5, to - 0.5, 1.5)) mesh.beam([x, side * y - 0.2, z], [x, side * y + 0.2, z], 0.03, black) }
      mesh.tube([-66, side * 61.0, L.soffit4 - 0.12], [58, side * 61.0, L.soffit4 - 0.12], 0.035, steel, KIND.plain, 6)
    }
  },
  room_speaker({ mesh }) { for (const [side] of sides) for (const x of between) for (const z of [L.soffit4, L.soffit3]) { const y = side * T.speaker_at; mesh.box([x + 1.2, y, z - 0.28], [0.2, 0, 0], [0, 0.13, side * 0.05], [0, -side * 0.06, 0.15], black); mesh.beam([x + 1.2, y, z - 0.14], [x + 1.2, y, z], 0.04, steel) } },
  room_tv({ mesh }) { for (const x of between.filter(x => !(x > G.back.from && x < G.back.to))) { const y = T.tv_at, z = 14.5, w = T.tv_wide / 2, lean = 0.12, face = -1; mesh.beam([x, y + 0.12, z], [x, y + 0.12, T.between4], 0.07, black); mesh.box([x, y, z], [w, 0, 0], [0, 0.035, 0], [0, face * lean, 0.35], black); const p = (i, j) => [x + i * (w - 0.03), y - 0.037 + face * lean * j * 0.92, z + 0.325 * j]; mesh.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), albedo(0x0c0e12, 0.7)) } },
  room_glass_frame({ mesh }) {
    for (const { side, y, x: [a, b], middle } of bays) {
      const bar = (p, q, w = 0.07, h = 0.12) => mesh.beam(p, q, w, black, KIND.plain, h), z0 = L.floor4, z1 = L.soffit4
      bar([a, y, z0 + 0.05], [b, y, z0 + 0.05], 0.1, 0.1); bar([a, y, z1 - 0.06], [b, y, z1 - 0.06], 0.1, 0.12); bar([a, y, z0 + G.door_high], [b, y, z0 + G.door_high], 0.08, 0.06)
      for (const x of [a + 0.03, mix(a, middle - G.door[1], 0.5), b - 0.03, mix(b, middle + G.door[1], 0.5)]) bar([x, y, z0], [x, y, z1], 0.06, 0.12)
      for (const e of [-1, 1]) for (const k of G.door) { const x = middle + e * k; bar([x, y - side * 0.03, z0], [x, y - side * 0.03, z0 + G.door_high], 0.1, 0.14) }
      for (const e of [-1, 1]) mesh.beam([middle + e * (G.door[0] + 0.14), y - side * 0.12, z0 + 0.8], [middle + e * (G.door[0] + 0.14), y - side * 0.12, z0 + 1.4], 0.03, steel, KIND.steel)
    }
  },
  room_broadcast_frame({ mesh }) {
    const y = -X.front, [z0, z1] = X.window, dark = albedo(0x24262c, 1)
    for (const z of [z0, z1]) solid(mesh, X.x, [y - 0.25, y + 0.05], [z - 0.05, z + 0.05], dark)
    for (const x of [...span(X.x[0], X.clear[0][1], 1.55), ...X.walls, ...span(X.clear[1][0], X.x[1], 3.1)]) solid(mesh, [x - 0.05, x + 0.05], [y - 0.28, y], [z0, z1], dark)
    for (const [a, b] of [[19.2, 20.3], [20.7, 20.4], [21.8, 20.5]]) mesh.beam([a, y - 0.7, z1], [b, y - 0.7, z0], 0.2, albedo(0x8b98a4, 1))
    for (const x of span(P.x[0], P.x[1], (P.x[1] - P.x[0]) / 10)) solid(mesh, [x - 0.04, x + 0.04], [-P.front - 0.14, -P.front + 0.03], P.z, dark); for (const z of P.z) solid(mesh, P.x, [-P.front - 0.14, -P.front + 0.05], [z - 0.05, z + 0.05], dark)
  },
  room_door_frame({ mesh }) { for (const [a, b, what] of S.back3.back_runs) if (what === 'door') { const y = S.back3.back + 0.25; for (const x of span(a, b, (b - a) / Math.max(1, Math.round((b - a) / 1.5)))) mesh.beam([x, y, L.floor3], [x, y, T.between3], 0.09, black, KIND.plain, 0.16); mesh.beam([a, y, L.floor3 + 2.3], [b, y, L.floor3 + 2.3], 0.09, black, KIND.plain, 0.16) } },
  room_terrace_lamp({ mesh }) { for (const x of [-31.5, -22.5]) for (const i of [-1, 1]) for (const j of [0, 1, 2]) { const z = 5.0 + j * 0.5, y = C.side[0] - 0.02; lit(mesh, [x + i * 0.24 - 0.16, y, z], [x + i * 0.24 + 0.16, y, z], [x + i * 0.24 + 0.16, y, z + 0.34], [x + i * 0.24 - 0.16, y, z + 0.34], [0x1f6f8f, 0x2c9a6a, 0x2a6fae][j], 0.9) } },

  pitch_bench_bar({ mesh }) {
    for (const s of [-1, 1]) {
      const [a, b] = W.x.map(x => s * x).sort((p, q) => p - q), [y0, y1] = [-W.y[1], -W.y[0]], top = W.top, tip = top + 0.08
      for (const x of span(a, b, (b - a) / W.panels)) { mesh.beam([x, y0, top + 0.03], [x, y1, tip + 0.03], 0.07, white, KIND.plain, 0.1); mesh.beam([x, y0 + 0.05, 0.4], [x, y0 + 0.05, top], 0.06, white, KIND.plain) }
      mesh.beam([a, y1, tip], [b, y1, tip], 0.05, white, KIND.plain, 0.09); mesh.beam([a, y0, top], [b, y0, top], 0.08, albedo(0x7f8c9c, 1), KIND.plain, 0.14); for (const x of [a, b]) mesh.beam([x, y0 + 1.1, 0], [x, y0 + 1.1, tip], 0.07, white, KIND.plain)
    }
  },
  pitch_bench_seat({ mesh }) {
    const purple = albedo(0x4a3fa0, 1), blue = albedo(0x1f3f9c, 1)
    for (const s of [-1, 1]) for (const [y, z] of W.rows) { const [a, b] = W.x.map(x => s * x).sort((p, q) => p - q); solid(mesh, [a + 0.3, b - 0.3], [y - 0.32, y + 0.25], [0, z + 0.1], albedo(0x8b9094, 1)); span(a + 0.6, b - 0.6, W.seat_step).forEach((x, i) => { const colour = i % 5 === 2 ? blue : purple; mesh.box([x, y, z + 0.42], [0.23, 0, 0], [0, 0.22, 0], [0, 0, 0.05], colour); mesh.box([x, y - 0.24, z + 0.78], [0.23, 0, 0], [0, 0.03, 0], [0, -0.06, 0.32], colour); mesh.beam([x, y, z + 0.1], [x, y, z + 0.4], 0.06, black) }) }
  },
  pitch_official_shelter({ mesh, glass }) {
    const { x: [x0, x1], y: [near, back], high } = W.hut, profile = [[-near, 0.05], [-near - 0.02, 0.75], [-near - 0.16, 1.35], [-near - 0.5, 1.8], [-near - 1.0, high], [-back, high - 0.02]].map(([y, z]) => [y, z]), line = [...profile, [-back, 0.05]]
    for (const x of [x0, (x0 + x1) / 2, x1]) { for (const [[ya, za], [yb, zb]] of pairs(line)) mesh.beam([x, ya, za], [x, yb, zb], 0.09, white, KIND.plain); mesh.beam([x, -near, 0.06], [x, -back, 0.06], 0.08, white, KIND.plain) }
    for (const [y, z] of [line[0], [-back, 0.1], [-back, high - 0.02]]) mesh.beam([x0, y, z], [x1, y, z], 0.08, white, KIND.plain)
    for (const [[ya, za], [yb, zb]] of pairs(profile.slice(1))) glass.quad([x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb], 0xdfe7ea, EXTRA.pane, [0, 0.2, 3, 0.2, 3, 0.8, 0, 0.8])
    for (const x of span(x0 + 0.4, x1 - 0.4, 0.55)) { mesh.box([x, -back + 0.45, 0.45], [0.22, 0, 0], [0, 0.2, 0], [0, 0, 0.04], albedo(0x2b5fc0, 1)); mesh.box([x, -back + 0.22, 0.78], [0.22, 0, 0], [0, 0.03, 0], [0, 0, 0.28], albedo(0x2b5fc0, 1)) }
  },
  pitch_led_prop({ mesh }) {
    const back = albedo(0x3a3f42, 1), one = (at, out) => { for (const [p, q] of [[[0, 0], [0, D.high]], [[0.38, 0.02], [0.02, 0.7]]]) mesh.beam(at(out * (D.thick + p[0]), p[1]), at(out * (D.thick + q[0]), q[1]), 0.045, back) }
    for (const y of span(D.south[1] + 0.5, D.south[2] - 0.5, 1)) one((k, z) => [D.south[0] + k, y, z], -1); for (const y of span(D.north[1] + 0.5, D.north[2] - 0.5, 1)) one((k, z) => [D.north[0] + k, y, z], 1); for (const x of span(D.back[1] + 0.5, D.back[2] - 0.5, 1)) one((k, z) => [x, D.back[0] + k, z], 1)
    const edge = albedo(0x9aa0a2, 1), z = D.high + 0.012; mesh.beam([D.south[0] - 0.075, D.south[1], z], [D.south[0] - 0.075, D.south[2], z], 0.15, edge, KIND.plain, 0.02); mesh.beam([D.north[0] + 0.075, D.north[1], z], [D.north[0] + 0.075, D.north[2], z], 0.15, edge, KIND.plain, 0.02); mesh.beam([D.back[1], D.back[0] + 0.075, z], [D.back[2], D.back[0] + 0.075, z], 0.15, edge, KIND.plain, 0.02)
  },
  room_gate_shutter({ mesh, bars }) {
    const at = (x, z) => [x, se.back - 0.03, z], [d0, d1] = se.doors, low = -se.fall, frame = albedo(0x9ca2a6, 0.8)
    grille(bars, [at(d0, 0), at(d1, 0)], [low, se.door_top], { gap: 0.12, bar: 0.02 }, albedo(0x6f767b, 0.6)); for (const x of [d0, se.mullion, d1]) mesh.beam(at(x, low - 0.1), at(x, se.door_top), x === se.mullion ? 0.2 : 0.1, frame, KIND.steel); for (const z of [se.rail, se.door_top - 0.05]) mesh.beam(at(d0, z), at(d1, z), 0.07, frame, KIND.steel)
  },
  room_gate_rail({ mesh }) {
    const x = se.x[0], [[y0, z0], [y1, z1]] = se.handrail, dull = albedo(0x70777c, 0.7), at = t => mix(z0, z1, t), floorAt = y => -se.fall * Math.max(0, y - F.se_band[1]) / (se.back - F.se_band[1])
    mesh.beam([x + 0.1, y0, z0], [x + 0.1, y1, z1], 0.045, dull, KIND.steel); mesh.beam([x + 0.1, y0, floorAt(y0)], [x + 0.1, y0, z0], 0.05, dull, KIND.steel); for (const t of [0.2, 0.4, 0.6, 0.8, 1]) { const y = mix(y0, y1, t), z = at(t) - 0.03; mesh.beam([x, y, z], [x + 0.1, y, z], 0.03, dull, KIND.steel) }
  },
  out_under_rail({ mesh, bars }) { for (const side of [-1, 1]) { const line = Q.rail3.map(([x, y]) => [x, side * y, L.floor3 + Q.rail3_low]), high = Q.rail3_high - Q.rail3_low; rail(mesh, line, high, 0.06, steel); posts(mesh, line, 2, [0, high], 0.05, steel); grille(bars, line, [0.05, high], { gap: 0.12, bar: 0.018 }, steel) } }
}
