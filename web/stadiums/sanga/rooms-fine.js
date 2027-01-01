import { d, stadium } from './geometry.js'
import { at, boards, boxRows, columns, corners, dashes, grates, walls } from './rooms.js'
import { mix, pairs } from './pen.js'
import { EXTRA } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { grille, posts, rail } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const { rooms: S, stands: T } = stadium.shell, { axis_y: axis, concourse: C, corner: Q, vip: V, boxes: X, broadcast: B, equipment: M, press: P, windows4: W, bench: H, ground: G, boards: D, around: O } = S
const hex = v => parseInt(v.slice(1), 16), f = v => v.toFixed(3), both = [-1, 1], range = (n, make = i => i) => Array.from({ length: n }, (_, i) => make(i)), low = d.floor_2, fourth = T.main4.floor
const linear = (colour, light) => [16, 8, 0].map(k => ((albedo(colour, light) >> k & 255) / 255) ** 2.2), vec3 = (colour, light) => `vec3(${linear(colour, light).map(f)})`
const HALL = 70, COVE = 71, ROOM = 72, DAY = 73, LED = 74, LEDBACK = 75, BOARD = 76, WAVE = 77, HILL = 78, TOWN = 79, FIELD = 80, SLATS = 81, SHOP = 82, DEEP = 83, SOFFIT = 84, WINDOW = 85, POST = 86, CLADDING = 88, VENT = 89
const inside = colour => albedo(colour, 0.6), black = albedo(0x1a1c1f, 0.7), steel = albedo(0xb2b7ba, 0.9), white = albedo(0xeceeee), tone = C.colours

export const looks = {
  room_conc_ceiling: [albedo(hex(tone.ceiling), 1), SOFFIT], room_conc_columns: [albedo(hex(tone.column), 1.3), POST], room_conc_backwall: [inside(hex(tone.plank)), CLADDING], room_conc_door: [inside(hex(tone.door)), HALL], room_conc_niche: [inside(hex(tone.niche)), HALL], room_conc_dark: [inside(hex(tone.dark)), DEEP], room_conc_lit: [inside(hex(tone.lit)), HALL],
  room_conc_cove: [hex(C.cove.colour), COVE], room_conc_purple: [hex(C.cove.purple), COVE], room_conc_shops: [inside(hex(tone.shop)), SHOP], room_conc_counter: [inside(hex(tone.counter)), POST], room_conc_day: [0xffffff, DAY],
  room_conc_corner_glass: [0x9aa6a8, EXTRA.pane], room_conc_corner_wall: [albedo(0x807c74, 1.4), HALL], room_conc_nw_louver: [inside(0xb9b6ac), SLATS], room_conc_deck: [albedo(0x9a9a95), KIND.concrete],
  room_vip_glass: [0x8b8f90, EXTRA.pane], room_vip_inside: [inside(hex(V.colours.inside)), ROOM], room_vip_grey_ends: [inside(hex(V.colours.end)), KIND.concrete], room_vip_floor: [inside(0x5d554d), KIND.plain],
  room_box_glass: [0x7e878b, EXTRA.pane], room_box_pillar: [albedo(hex(X.colours.pillar), 0.9), KIND.concrete], room_box_inside: [albedo(0x2d2823, 1.2), ROOM], room_broadcast_windows: [0x8b9296, EXTRA.pane], room_broadcast_inside: [inside(0x3a3c40), DEEP], room_broadcast_sill: [albedo(hex(B.post), 0.9), KIND.concrete],
  seat_skybox: [albedo(hex(X.seats.colour), 1), KIND.plain], room_press_lower: [albedo(0x9a9993), KIND.concrete], room_press_counter: [albedo(0xd9dbdb), KIND.plain], seat_press_desk: [white, KIND.plain], room_camera_deck: [albedo(0x9a9993), KIND.concrete], room_camera_floor: [albedo(0x9a9993, 1), KIND.concrete], room_main4_windows: [albedo(0x2a2f33, 0.9), WINDOW], room_main4_door: [albedo(0xb0b1b3, 0.9), KIND.plain], room_main4_end_windows: [albedo(0x23292d, 0.9), WINDOW], seat_box_wall: [albedo(0xbdb6a8, 1.2), KIND.concrete],
  pitch_bench: [albedo(hex(H.wall.colour)), KIND.concrete], pitch_bench_steps: [albedo(0xa3a29c), KIND.concrete], pitch_bench_roof: [0xdfe7ea, EXTRA.pane], pitch_led_end: [albedo(hex(D.ends.face), 1), LED], pitch_led_end_back: [albedo(hex(D.ends.frame)), LEDBACK], pitch_boards_back: [white, BOARD], pitch_boards_rear: [albedo(0xd8d2cd, 2.2), WAVE],
  out_ground: [albedo(0x8f9384, 1), FIELD], out_mountain_ne: [albedo(hex(O.green), 1), HILL], out_hills: [albedo(hex(O.haze), 1), HILL], out_town: [0xffffff, TOWN]
}

const night = 'uFlood > .5', faces = D.back.faces, homes = ['#d9d7d2', '#cfc8bb', '#e6e4de', '#b9bdbf', '#c8b9a4']
const backWidth = D.back.x[1] - D.back.x[0], supportStep = backWidth / boards.length
export const ledFace = `  bool back = abs(vP.x) < ${f(T.led.x + 1)};
  float along = u.x + (back ? ${f(T.led.x)} : ${f(-D.ends.y[0])});
  float cell = along / (back ? ${f(T.led.x * .25)} : ${f(D.ends.panel * 6)});
  float aspect = back ? ${f(T.led.x * .25 / (T.led.z[1] - T.led.z[0]))} : ${f(D.ends.panel * 6 / D.ends.z)};
  float panel = along / ${f(D.ends.panel)}, joint = abs(fract(panel + .5) - .5);
  float seam = (1. - smoothstep(.002, .007 + fwidth(panel), joint)) * (1. - smoothstep(7., 34., far));
  float pulse = .5 + .5 * cos((cell * 1.8 - .1 * u.y) * 6.283);
  vec3 purple = mix(vec3(.083, .018, .28), vec3(.28, .063, .45), pulse * .6);
  float mark = mod(floor(cell), 2.) < 1. ? (back ? 11. : 10.) : (back ? 20. : 18.);
  vec3 show = mix(purple, vec3(.62, .52, .84), signInk(vec2(cell, u.y), mark, wordSize(mark, aspect, vec2(.8, .65))) * .87);
  float lines = .96 + .04 * cos(u.y * 252.) * (1. - smoothstep(.008, .025, fwidth(u.y)));
  add = show * (${night} ? .87 : .56) * lines * (1. - .41 * seam) * uVideo.w;`
export const head = `
const vec3 FACE[${faces.length}] = vec3[${faces.length}](${faces.map(v => vec3(hex(v), 1))}); const vec3 HOME[${homes.length}] = vec3[${homes.length}](${homes.map(v => vec3(hex(v), 1))});
vec3 roomSun() { return (uSunCol * .67 + uSky) * .526; }
`
export const kinds = `if (kind == ${HALL} || kind == ${CLADDING}) {
  float below = max(0., ${f(C.cove.z[0])} - vP.z), glow = exp(-2.8 * below);
  float joint = abs(fract(u.x / 4.25) - .5) * 4.25;
  c *= (.69 + .17 * fbm(vec2(u.x * 1.6, vP.z * 3.))) * (1. - .42 * band(joint, .02) * smoothstep(60., 15., far));
  vec3 lamp = vP.x > 80. && abs(vP.y) > ${f(C.cove.purple_from)} ? vec3(.75, .37, 1.5) : vec3(1.14, .94, .64);
  if (kind == ${CLADDING}) {
    float lip = smoothstep(.7, 1., u.y) * (1. - smoothstep(.2, .9, fwidth(u.y)));
    c *= (.83 + .17 * noise(vec2(u.x * .5, floor(vP.z / ${f(C.plank)})))) * (1. - .42 * lip);
    shade = .07; add = c * lamp * ((${night} ? .017 : .015) + glow * (${night} ? .24 : .12));
    if (${night}) c *= .69;
  } else {
    float deep = max(abs(vP.x) - ${f(C.wall.side)}, abs(vP.y) - ${f(C.wall.back)});
    float wash = mix(.17, .29, smoothstep(.0, 1., deep));
    shade = .22; add = c * lamp * (${night} ? wash : .055) * (.53 + .85 * glow);
    if (n.z < -.2) { shade *= .42; add *= .28; }
  }
  sunny = 0.;
}
else if (kind == ${POST}) {
  float upper = smoothstep(${f(C.ceiling.front - .6)}, ${f(C.ceiling.front)}, vP.z);
  float side = 1. - max(0., dot(n.xy, inward(vP.xy)));
  c *= (.85 + .27 * fbm(vP.xy * 1.7 + vP.z * .9)) * (1. - .36 * upper) * (${night} ? .48 : .81);
  shade = .62; sunny = 0.;
  add = c * vec3(1., .82, .57) * side * (${night} ? .12 : .025);
}
else if (kind == ${COVE}) {
  float blur = .06 + .4 * min(fwidth(u.y), 1.);
  float tube = 1. - smoothstep(.23 - blur, .23 + blur, abs(u.y - .58));
  add = c * (.11 + .89 * tube) * (${night} ? .85 : .31);
  c *= .13; shade = .26; sunny = 0.;
}
else if (kind == ${ROOM}) {
  float board = hash(vec2(floor(u.x / 1.2), 3.)); c *= (.85 + .25 * board) * (1. - .4 * band(fract(u.x / 1.2) * 1.2 - .6, .02));
  bool box = vP.z > ${f(X.z[0] - .1)};
  float lamp = box ? abs(fract(vP.x / 4.25 + .5) - .5) * 4.25 : abs(fract(vP.x / 2.) - .5) * 2.;
  float up = smoothstep(.1, 1., u.y), light = .26 + .63 * exp(-lamp * lamp * .81) + .18 * up;
  add = c * vec3(1.16, .92, .66) * (${night} ? .68 : .21) * (n.z > .5 ? .29 : .31 + .69 * up) * light;
  shade = .23; sunny = 0.;
}
else if (kind == ${DEEP}) { c *= .75 + .3 * hash(vec2(floor(u.x / 1.7), 7.)); shade = .3; sunny = 0.; }
else if (kind == ${SOFFIT}) {
  c *= .85 + .25 * fbm(vP.xy * .7); c *= 1. - .3 * max(band(fract(vP.x / 1.8) * 1.8 - .9, .02), band(fract(vP.y / 1.8) * 1.8 - .9, .02)) * smoothstep(50., 15., far);
  if (vP.z < 10.) {
    float wall = min(${f(C.wall.side)} - abs(vP.x), ${f(C.wall.back)} - abs(vP.y));
    float edge = 1. - smoothstep(2.4, 3.3, pastUpper(vP.xy));
    float panel = hash(floor(vP.xy / 1.8 + .5));
    c *= (.96 + .08 * panel) * (1. + .32 * edge);
    add = c * vec3(1., .81, .59) * (${night} ? .38 : .11) * exp(-2.4 * abs(wall));
    add += c * uBounce * (.18 + .48 * edge);
  }
  shade = .49; sunny = 0.;
}
else if (kind == ${WINDOW}) { vec3 v = reflect(normalize(vP - uEye), n); add = mix(mix(uLow, uTop, clamp(v.z * 2., 0., 1.)), uCloud.rgb, min(uCloud.a, 1.)) * (${night} ? .2 : .045) + (${night} ? vec3(.05, .045, .03) * step(.4, hash(vec2(floor(u.x / 2.), 4.))) : vec3(0.)); shade = .35; sunny = 0.; }
else if (kind == ${SLATS}) { float s = abs(fract((vP.z - ${f(low)}) / .09) - .5) * 2.; c *= mix(mix(.45, 1.1, s), .78, smoothstep(12., 35., far)); c *= 1. - .3 * band(fract(u.x / 1.25) * 1.25 - .6, .08); add = c * vec3(1.1, .85, .55) * .12; shade = .7; sunny = 0.; }
else if (kind == ${SHOP}) {
  float tile = hash(floor(vec2(u.x / .5, vP.z / .4))), up = (vP.z - ${f(low)}) / 2.3; c *= .6 + .6 * tile; c *= 1. - .4 * band(fract(vP.z / .4) * .4 - .2, .03);
  add = c * vec3(1.25, .8, .42) * (${night} ? .5 : .09) * smoothstep(.1, .9, up); shade = .25; sunny = 0.;
}
else if (kind == ${DAY}) {
  float bar = max(band(fract(u.x / 1.12) * 1.12 - .56, .08), max(band(vP.z - ${f(low + 2.1)}, .08), band(vP.z - ${f(low)}, .3))); vec3 view = mix(vec3(.16, .19, .12), vec3(.62, .68, .7), smoothstep(.12, .55, u.y + .18 * (noise(vec2(u.x * 1.4, 2.)) - .5)));
  add = mix(view * roomSun() * .9 + (${night} ? vec3(.1, .085, .06) : vec3(0.)), vec3(.012), bar); c = vec3(0.);
}
else if (kind == ${LED}) {
${ledFace}
  c = vec3(.02);
}
else if (kind == ${EXTRA.pane} && vP.y < -55. && abs(vP.x) < ${f(X.x[1] + .1)} && vP.z < 15. && vP.z > 6.) {
  vec3 ray = reflect(normalize(vP - uEye), n);
  float z = vP.z + ray.z * 110. / max(.2, ray.y);
  float stand = smoothstep(.0, 5., z) * (1. - smoothstep(14., 20., z));
  float sill = smoothstep(.0, .18, u.y) * (1. - smoothstep(.83, 1., u.y));
  vec3 opposite = mix(vec3(.054, .071, .057), vec3(.071, .064, .087), stand);
  opposite *= 1. - .69 * smoothstep(18., 25., z);
  float angle = pow(1. - clamp(dot(ray, n), .0, 1.), 2.);
  float eave = pastEave(vP.xy + ray.xy * (EAVE - vP.z) / max(ray.z, .02));
  float sky = opening(vP, ray) * (1. - smoothstep(-.16, .16, eave));
  paneAlpha += sky * smoothstep(.04, .6, uLow.g) * (.39 + .18 * angle);
  add = mix(opposite * (${night} ? .48 : uSunCol.r > 0. ? 1.37 : 1.17), uLow * .87, sky) * (.72 + 1.45 * angle) * (.58 + .42 * sill);
  c = vec3(0.);
}
else if (kind == ${EXTRA.pane} && vP.y < 0. && vP.z < 3.8) {
  paneAlpha = .8;
  vec3 v = normalize(uEye - vP), ray = reflect(-v, n);
  float slant = 1. - clamp(dot(n, v), .0, 1.);
  vec3 sky = mix(mix(uLow, uTop, smoothstep(.04, .89, ray.z)), uCloud.rgb, min(uCloud.a, 1.));
  float glare = .11 + .24 * slant * slant;
  c *= .38;
  add = ${night} ? vec3(.042, .045, .055) : sky * (uSunCol.r > 0. ? vec3(.55, .68, 1.1) : vec3(.88)) * glare;
  if (vP.z > ${f(H.hut.z + .01)}) {
    float width = ${f((H.x[1] - H.x[0]) / H.roof.panels)};
    float rel = (abs(vP.x) - ${f(H.x[0])}) / width;
    float gap = min(abs(fract(rel + .5) - .5) * width, min(u.y, 1. - u.y) * ${f(H.roof.back[0] - H.roof.front[0])});
    float edge = smoothstep(.033, .043 + fwidth(gap), gap);
    vec3 sheen = vec3(.07, .038, .01) * smoothstep(.15, .6, noise(vP.xy * vec2(2.1, .3)));
    float arm = max(band((fract(rel) - .5) * width, .08), band(u.y - .5, .035));
    c *= (.69 + .18 * edge) * (.95 + .1 * noise(vP.xy * 22.));
    add = mix(vec3(.004, .006, .012), add + sheen * glare + arm * .026, edge);
    if (${night}) add += .045 * smoothstep(.12, .5, ray.z) * (.4 + .6 * noise(vP.xy * 1.4));
  }
}
else if (kind == ${LEDBACK}) { c *= .9 + .2 * fbm(vP.xy); shade = .8; }
else if (kind == ${VENT}) {
  float block = abs(fract((vP.y - ${f(D.ends.y[0])}) / ${f(D.ends.panel)}) - .5) * ${f(D.ends.panel)};
  float seam = max(band(block, .017), band(vP.z - .47, .012));
  float slits = band((fract(vP.z * 25.) - .5) * .04, .012);
  float rib = 1. - smoothstep(.04, .055, abs(fract(block / .24) - .5));
  float rim = smoothstep(.035, .16, vP.z) * (1. - smoothstep(.78, .88, vP.z));
  c *= vec3(.94, .98, 1.) * (.77 + .26 * rim) * (1. - .4 * seam - .38 * slits * (1. - rib));
  shade = .91;
}
else if (kind == ${BOARD}) {
  float pos = (vP.x - ${f(D.back.x[0])}) * ${f(faces.length)} / ${f(backWidth)};
  float id = clamp(floor(pos), 0., ${f(faces.length - 1)}), x = fract(pos);
  vec3 k = FACE[int(id)], ink = dot(k, vec3(1.)) > .9 ? mix(vec3(.025, .038, .09), vec3(.36, .025, .04), hash(vec2(id, 1.))) : vec3(.55, .58, .64);
  float mark = 8. + mod(id * 7., 16.);
  vec2 size = wordSize(mark, ${f(backWidth / faces.length / D.back.z)}, vec2(.82, .61));
  c = mix(k, ink, signInk(vec2(pos, u.y), mark, size) * .93) * (${night} ? .61 : 1.);
  float joint = min(x, 1. - x) * ${f(backWidth / faces.length)};
  c *= (1. - .32 * band(joint, .017)) * (.76 + .24 * smoothstep(0., .21, u.y));
}
else if (kind == ${WAVE}) {
  float rib = fract(u.x / .24), visible = 1. - smoothstep(.04, .16, fwidth(u.x));
  float slope = smoothstep(.04, .13, rib) - smoothstep(.13, .24, rib);
  float recess = smoothstep(.61, .72, rib) - smoothstep(.72, .92, rib);
  float prop = abs(fract((u.x - ${f(D.back.x[0])}) / ${f(supportStep)} + .5) - .5) * ${f(supportStep)};
  float upright = 1. - smoothstep(.0, .13, prop);
  c *= vec3(1., 1.05, 1.17) * (1.07 + visible * (.46 * slope - .36 * recess));
  c *= (1. - .3 * upright) * (.65 + .35 * smoothstep(.02, .41, u.y));
  shade = .99;
}
else if (kind == ${HILL}) {
  float fold = fbm(vec2(u.x * .012, vP.z * .02 + u.x * .006)), wood = fbm(vec2(u.x * .07, vP.z * .1)); vec3 hill = c * (.7 + .42 * fold + .3 * wood);
  float tree = noise(vec2(u.x * .35, vP.z * .5)) * noise(vec2(u.x * .16 + 7., vP.z * .3)), base = smoothstep(26., 10., vP.z) * smoothstep(.35, .7, noise(vec2(u.x * .3, vP.z * .34))); hill *= .8 + .5 * tree; hill = mix(hill, vec3(.3, .29, .26), base * .3); hill = mix(hill, vec3(.36, .42, .46), c.b > c.g ? .3 : .2);
  c = vec3(0.); add = hill * roomSun() + (${night} ? vec3(.012, .014, .02) + vec3(.3, .25, .16) * base * step(.7, hash(floor(vec2(u.x * .3, vP.z * .5)))) * .15 : vec3(0.));
}
else if (kind == ${TOWN}) {
  float id = floor(u.x / 100.), x = u.x - id * 100.; vec3 k = HOME[int(floor(hash(vec2(id, 1.)) * 4.99))]; bool top = n.z > .3 || x > 89.; float hole = 0.;
  if (top) k = mix(vec3(.09, .1, .11), vec3(.2, .19, .18), hash(vec2(id, 6.))) * (.85 + .3 * step(.5, fract(vP.z * 4.)) * smoothstep(120., 40., far)); else { vec2 w = vec2(fract(x / 2.6), fract(u.y / 2.7)); hole = step(.3, w.x) * step(w.x, .72) * step(.35, w.y) * step(w.y, .8) * step(.3, hash(floor(vec2(x / 2.6, u.y / 2.7)) + id)); if (x > 39.) k *= .75; }
  c = vec3(0.); add = mix(k, vec3(.1, .11, .12), hole * .8) * roomSun() + (${night} ? k * .01 + vec3(.5, .4, .25) * hole * step(.55, hash(vec2(id, floor(x / 2.6)))) * .14 : vec3(0.)); add = mix(add, vec3(.4, .44, .46) * roomSun(), .3 * smoothstep(120., 380., far));
}
else if (kind == ${FIELD}) { vec3 k = mix(c, vec3(.12, .15, .07), smoothstep(.42, .6, fbm(vP.xy * .04))); c = vec3(0.); add = k * roomSun() + (${night} ? k * .012 : vec3(0.)); }`

const [[tx0, ty0], [tx1, ty1]] = G.turf, ex = d.front_wall_side, ym = d.front_wall_main, yb = d.front_wall_back, wide = G.gutter.wide, [gx, gy] = G.grate.size
export const floor = {
  size: [140, 104], edge: 3.6, stripe: 5.25,
  paint: `
float run = p.x, sum = q.x + abs(p.y - ${f(axis)}); bool side = q.x - ${f(ex)} > (p.y < 0. ? -p.y - ${f(ym)} : p.y - ${f(yb)}); if (side) run = p.y;
bool bench = p.y < -${f(ym)} && q.x > ${f(H.x[0])} && q.x < ${f(T.pitch_bench.x[1] + 0.02)}, mouth = sum > ${f(G.corner.from)};
if (o > (mouth ? .7 : .25) && !bench) discard;
lawn = inside(box(p, ${`vec2(${f((tx0 + tx1) / 2)}, ${f((ty0 + ty1) / 2)})`}, ${`vec2(${f((tx1 - tx0) / 2)}, ${f((ty1 - ty0) / 2)})`}));
c = ${vec3(hex(G.surround), G.surround_light)} * (.88 + .2 * mottle) * mix(1., grain, .8) * (1. + .08 * (noise(vec2(p.x * .9, p.y * 12.)) - .5) * fine);
vec3 pale = ${vec3(hex(G.gutter.colour), 1)} * (.92 + .2 * fbm(p * 1.3)); float slab = mod(run, ${f(G.gutter.joint)});
float slot = inside(length(vec2(max(abs(mod(run, ${f(G.gutter.joint)}) - ${f(G.gutter.joint / 2)}) - .07, 0.), o + ${f(wide / 2)})) - .018) * smoothstep(14., 5., far);
c = mix(c, pale * (.96 + .08 * hash(vec2(floor(run / ${f(G.gutter.joint)}), 4.))) * (1. - .45 * band(min(slab, ${f(G.gutter.joint)} - slab), .014) * smoothstep(50., 15., far)) * (1. - .8 * slot), inside(-o - ${f(wide)}));
vec3 iron = ${vec3(hex(G.grate.colour), 1)} * mix(.7, .4 + .6 * step(.42, fract(run * 30.)), smoothstep(12., 4., far));
${grates.map(([x, y]) => `c = mix(c, iron, inside(box(p, vec2(${f(x)}, ${f(y)}), vec2(${f(gx / 2)}, ${f(gy / 2)}))));`).join(' ')}
if (mouth) { c = ${vec3(hex(G.corner.colour), 1)} * (.88 + .22 * fbm(p * .9)); float cross = q.x - abs(p.y - ${f(axis)}); c = mix(c, iron * mix(1., .8, step(.42, fract(cross * 14.))), inside(abs(sum - ${f((G.corner.grate[0] + G.corner.grate[1]) / 2)}) - ${f((G.corner.grate[1] - G.corner.grate[0]) / 2)})); }
else c = mix(c, ${vec3(hex(G.corner.colour), 1)}, inside(${f(G.corner.from)} - sum));
if (bench) { c = ${vec3(hex(G.bench), 1)} * (.92 + .16 * fbm(p * 1.1)); vec2 tile = mod(p, .6); c *= 1. - .3 * max(band(min(tile.x, .6 - tile.x), .012), band(min(tile.y, .6 - tile.y), .012)) * smoothstep(30., 10., far); }
if (p.y > ${f(ty1)} && q.x < ${f(D.back.x[1] + .25)}) {
  float stepX = ${f(supportStep)}, x = abs(fract((p.x - ${f(D.back.x[0])}) / stepX + .5) - .5) * stepX;
  float y = p.y - ${f(D.back.y)}, pad = length(vec2(x, y - ${f(D.back.foot - .1)}));
  float base = (1. - smoothstep(.025, .13, x)) * smoothstep(-.08, .09, y) * (1. - smoothstep(.77, .95, y));
  float ground = 1. - smoothstep(.11, .23, pad);
  float shade = 1. - smoothstep(.0, .48, abs(y - .07));
  c *= (1. - .57 * shade) * (1. - .38 * base) * (1. - .5 * ground);
  if (uSunCol.r > 0. && abs(uSun.y) > .01) {
    float travel = -y / uSun.y;
    float across = abs(p.x + uSun.x * travel) - ${f(D.back.x[1])};
    float over = max(max(across, -travel), travel * uSun.z - ${f(D.back.z)});
    c *= 1. - vec3(.74, .71, .62) * (1. - smoothstep(-.04, .05, over)) * direct(vP);
  }
}
if (q.x > ${f(D.ends.x - .58)} && q.x < ${f(D.ends.x + 1)} && p.y > ${f(D.ends.y[0])} && p.y < ${f(D.ends.y[1])}) {
  float x = q.x - ${f(D.ends.x + D.ends.thick)}, y = abs(fract((p.y - ${f(D.ends.y[0])}) / ${f(D.ends.panel / 2)}) - .5);
  float foot = (1. - smoothstep(.03, .13, y)) * smoothstep(-.16, .02, x) * (1. - smoothstep(.46, .56, x));
  c *= (1. - .63 * (1. - smoothstep(.07, .48, abs(x + .08)))) * (1. - .46 * foot);
}`,
  marks: dashes.map(([a, b, y0, y1]) => `line = max(line, inside(box(p, vec2(${f((a + b) / 2)}, ${f((y0 + y1) / 2)}), vec2(${f((b - a) / 2)}, ${f((y1 - y0) / 2)}))));`).join(' ')
}

const solid = (mesh, [x0, x1], [y0, y1], [z0, z1], colour, kind = KIND.plain) => mesh.box([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, (z1 - z0) / 2], colour, kind)
const sort = (a, b) => a < b ? [a, b] : [b, a]
const lit = (mesh, a, b, c, e, colour, bright) => mesh.quad(a, b, c, e, colour, EXTRA.lit, [bright, 0, bright, 0, bright, 1, bright, 1])
const frame = (mesh, y, way, xs, zs, colour, w = 0.06, deep = 0.1) => { const depth = sort(y - way * 0.02, y + way * deep), [a, b] = [xs[0], xs.at(-1)], [p, q] = [zs[0], zs.at(-1)]; for (const x of xs) solid(mesh, [x - w / 2, x + w / 2], depth, [p, q], colour); for (const z of zs) solid(mesh, [a, b], depth, [z - w / 2, z + w / 2], colour) }
const shops = walls.flatMap(w => w.runs.filter(([, , what]) => what === 'shop').map(([a, b]) => ({ a, b, put: w.at })))

export const pieces = {
  room_conc_column_boxes({ mesh }) {
    const grey = albedo(0x8d9092, 0.8), { size, z, pipe } = C.box, r = size / 2, out = C.columns.size / 2
    for (const [x, y, [nx, ny]] of columns) {
      const at = (u, depth, h) => [x + nx * depth + ny * u, y + ny * depth + nx * u, h]
      for (const e of both) {
        const u = e * .3, shell = (depth, width, thick, height, colour) => {
          mesh.box(at(u, out + depth, z - .3 * depth), [ny * width, nx * width, 0],
            [nx * thick, ny * thick, -.3 * thick], [nx * height * .3, ny * height * .3, height], colour, POST)
        }
        mesh.beam(at(u, out, z), at(u, out + r, z), .095, black)
        shell(r, r * .88, r * .54, r, grey)
        shell(r * 1.59, r, r * .09, r * 1.1, steel)
      }
      const u = out + .09
      mesh.tube(at(u, 0, low), at(u, 0, C.ceiling.front), pipe / 2, grey, POST, 8)
      for (const h of [low + .3, z]) mesh.beam(at(out, 0, h), at(u + pipe / 2, 0, h), pipe, grey, POST, .035)
    }
  },
  room_conc_shop_sign({ mesh }) {
    const menu = tone.menu.map(v => hex(v)), wood = albedo(0x8a5a34, 0.7), gold = 0xffd9a0
    shops.forEach(({ a, b, put }, k) => {
      const at2 = (t, out, z) => [...put(t, out), z], n = Math.round((b - a) / 0.62), top = C.cove.z[1] - 0.02, foot = 9.02
      for (const i of range(n)) { const p = mix(a, b, i / n) + 0.02, q = mix(a, b, (i + 1) / n) - 0.02; lit(mesh, at2(p, -0.06, foot), at2(q, -0.06, foot), at2(q, -0.06, top), at2(p, -0.06, top), menu[(i * 2 + k) % menu.length], 0.17); lit(mesh, at2(mix(p, q, 0.2), -0.065, foot + 0.12), at2(mix(p, q, 0.8), -0.065, foot + 0.12), at2(mix(p, q, 0.8), -0.065, foot + 0.32), at2(mix(p, q, 0.2), -0.065, foot + 0.32), menu[(i + 3 + k) % menu.length], 0.3) }
      for (const z of [foot - 0.04, top + 0.02]) mesh.beam(at2(a, -0.03, z), at2(b, -0.03, z), 0.1, wood, KIND.plain, 0.06); for (const t of [a, b]) mesh.beam(at2(t, -0.03, low), at2(t, -0.03, top), 0.09, wood)
      const m = Math.max(5, Math.round((b - a) / 0.42)); for (const i of range(m)) { const t = mix(a, b, (i + 0.5) / m), z = 8.86, r = 0.055; mesh.beam(at2(t, 0.15, z + r), at2(t, 0.15, foot), 0.012, black); for (const [i2, o2] of [[1, 0], [0, 1]]) { const p = (e, j) => { const [x, y] = put(t + e * i2 * r, 0.15 + e * o2 * r); return [x, y, z + j * r] }; for (const k of both) lit(mesh, p(-1, 0), p(1, 0), p(0.5, 0.9 * k), p(-0.5, 0.9 * k), gold, 2) } }
      mesh.beam(at2(a, -0.2, low + 1.06), at2(b, -0.2, low + 1.06), 0.12, wood, KIND.plain, 0.05)
    })
  },
  room_conc_tv({ mesh }) {
    const [w, h] = C.tv.size, z = C.tv.z, glass = albedo(0x0c0e12, 0.7), one = (x, y, ax, ay) => { mesh.box([x, y, z], [ax * w / 2, ay * w / 2, 0], [-ay * 0.05, ax * 0.05, 0], [0, 0, h / 2], black); mesh.beam([x, y, z + h / 2], [x, y, C.ceiling.front], 0.06, black); for (const s of both) { const p = (i, j) => [x + ax * i * (w / 2 - 0.03) - ay * s * 0.052, y + ay * i * (w / 2 - 0.03) + ax * s * 0.052, z + j * (h / 2 - 0.03)]; if (s > 0) mesh.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), glass) } }
    for (const x of C.tv.x) one(x + 2.2, C.columns.back + 1.4, 0, 1); for (const s of both) for (const y of C.tv.y) one(s * (C.columns.side + 1.4), y, 1, 0)
    for (const s of both) { const { x, y: [y0, y1], z: [z0, z1] } = V.tv; solid(mesh, sort(s * (x - 0.05), s * (x + 0.05)), [y0, y1], [z0, z1], black); const e = s * (x + 0.055), p = [[e, y0 + 0.03, z0 + 0.03], [e, y1 - 0.03, z0 + 0.03], [e, y1 - 0.03, z1 - 0.03], [e, y0 + 0.03, z1 - 0.03]]; lit(mesh, ...p, 0x3f7a4a, 0.5) }
  },
  room_conc_corner_frame({ mesh }) {
    for (const [name, q] of Object.entries(corners)) for (const [i, [c, [a, b]]] of [...Q.glass_front.map(v => [Q.front, v]), ...Q.glass_rear.map(v => [Q.rear, v])].entries()) {
      const bar = (s0, z0, s1, z1, w, h) => mesh.beam([...at(q, s0, c), z0], [...at(q, s1, c), z1], w, black, KIND.plain, h)
      for (const k of range(Q.panes + 1)) bar(mix(a, b, k / Q.panes), low, mix(a, b, k / Q.panes), Q.top, k % Q.panes ? 0.07 : 0.1, 0.14)
      for (const z of [low + 0.06, Q.transom, Q.top - 0.05]) bar(a, z, b, z, 0.12, 0.09); if (i < 2) { bar(a, low + 1, b, low + 1, 0.05, 0.05); for (const k of [1, 3]) for (const e of both) { const s = mix(a, b, k / Q.panes) + e * 0.12; mesh.beam([...at(q, s, c - 0.12), low + 0.8], [...at(q, s, c - 0.12), low + 1.5], 0.03, steel, KIND.steel) } }
    }
  },
  room_conc_corner_fence({ mesh, bars }) {
    const { d: far, s: [s0, s1], high, colour } = Q.fence, tint = albedo(hex(colour), 0.9)
    for (const q of Object.values(corners)) { const line = [[...at(q, s0, far), Q.deck.z], [...at(q, s1, far), Q.deck.z]], shift = [[...at(q, s0 + 0.13, far + 0.03), Q.deck.z], [...at(q, s1, far + 0.03), Q.deck.z]]; grille(bars, line, [0.08, high], { gap: 0.26, bar: 0.099 }, tint); grille(bars, shift, [0.08, high], { gap: 0.26, bar: 0.05 }, tint); rail(mesh, line, high, 0.05, tint); posts(mesh, line, 2, [0, high], 0.05, tint) }
  },
  room_vip_frame({ mesh }) {
    const y = -V.y, z = [low + 0.04, V.top - 0.1]; for (const list of V.panes) { frame(mesh, y, 1, list, z, black, 0.08, 0.12); for (const x of list.slice(1, -1).filter((_, i) => i % 2 === 0)) for (const e of both) mesh.beam([x + e * 0.13, y + 0.16, low + V.handles[0]], [x + e * 0.13, y + 0.16, low + 2], 0.035, steel, KIND.steel) }
    for (const s of both) { const x = s * (V.end + 0.02); for (const k of V.handles.slice(1)) mesh.beam([x + s * 0.05, -V.y - k * 1.6, low + 0.8], [x + s * 0.05, -V.y - k * 1.6, low + 2], 0.04, white, KIND.steel) }
  },
  room_vip_speakers({ mesh }) { const { size: [w, t, h], y, z } = V.speaker; for (const x of [0, ...both.flatMap(s => [8.5, 17].map(v => s * v))]) { mesh.box([x, -y, z], [w / 2, 0, 0], [0, t / 2, 0.04], [0, -0.05, h / 2], white); mesh.beam([x, -y - 0.05, z + h / 2], [x, -y - 0.05, C.ceiling.front], 0.05, steel) } },
  room_vip_lamps({ mesh }) { for (const x of range(18, i => -17 + i * 2)) for (const y of [-60.9, -62.4]) { const r = 0.09, z = V.top - 0.02; lit(mesh, [x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z], 0xffc27a, 2.2) } },
  room_box_frame({ mesh }) {
    const y = -X.y, [z0, z1] = X.z
    for (const s of both) for (const [a, b] of pairs([X.x[0], ...X.pillars.flatMap(x => [x - X.pillar / 2, x + X.pillar / 2]), X.x[1]]).filter((_, i) => i % 2 === 0)) {
      const n = b - a > 7 ? 2 : 1; for (const i of range(n)) { const [p, q] = [mix(a, b, i / n), mix(a, b, (i + 1) / n)].map(x => s * x), xs = [0, 0.29, 0.58, 0.87 - X.door / 9, 1].map(k => mix(p, q, k)); frame(mesh, y, 1, xs, [z0 + 0.05, z1 - 0.05], black, 0.08, 0.1); const x = mix(xs[3], xs[4], 0.12); mesh.beam([x, y + 0.14, z0 + 0.8], [x, y + 0.14, z0 + 1.4], 0.03, steel, KIND.steel) }
    }
  },
  room_box_lamps({ mesh }) { for (const s of both) for (const x of range(9, i => 17 + i * 4.25)) { const r = 0.1, y = -X.y - 1.6, z = X.z[1] - 0.02; lit(mesh, [s * x - r, y - r, z], [s * x + r, y - r, z], [s * x + r, y + r, z], [s * x - r, y + r, z], 0xffd3a0, 1.8) } },
  room_box_seats({ mesh }) {
    const skin = albedo(hex(X.seats.colour), 1), rim = albedo(0x34353a, 1), half = X.seats.step / 2
    for (const { y, z, runs } of boxRows) for (const xs of runs) {
      for (const x of xs) { mesh.box([x, y - 0.35, z + 0.68], [0.23, 0, 0], [0, 0.03, 0.008], [0, -0.06, 0.235], skin); mesh.box([x, y - 0.24, z + 0.42], [0.225, 0, 0], [0, 0.03, 0], [0, 0.02, 0.17], rim) }
      for (const x of [xs[0] - half * Math.sign(xs[0]), ...xs.map(x => x + half * Math.sign(x))]) mesh.beam([x, y - 0.32, z + 0.6], [x, y - 0.03, z + 0.62], 0.05, black, KIND.plain, 0.05)
    }
  },
  room_broadcast_frame({ mesh }) {
    const y = -B.y, tint = albedo(hex(B.frame), 0.9); for (const [a, b] of [B.south, B.north]) { frame(mesh, y, 1, [a, (a + b) / 2, b], [B.z[0], B.transom, B.z[1]], tint, 0.09, 0.08); for (const k of [0.25, 0.75]) solid(mesh, [mix(a, b, k) - 0.03, mix(a, b, k) + 0.03], [y, y + 0.07], [B.transom, B.z[1]], tint) }
    const desk = albedo(0x8d8f92, 0.6), lamp = albedo(0x15171a, 0.7); for (const [a, b] of B.mouths) { solid(mesh, [a + 0.1, b - 0.1], [y - 0.95, y - 0.35], [B.z[0] - 0.02, B.z[0] + 0.03], desk); for (const x of range(Math.max(1, Math.round((b - a) / 1.3)), i => a + 0.7 + i * 1.3)) solid(mesh, [x - 0.27, x + 0.27], [y - 0.72, y - 0.67], [B.z[0] + 0.12, B.z[0] + 0.45], lamp) }
  },
  room_main3_equipment({ mesh }) {
    const y = -T.main3.centre.y[0], { floor: z, outdoor_unit: U, boxes: E, rack: R, lamps } = M, pale = albedo(0xd4d6d4, 0.9)
    solid(mesh, U.x, [y + 0.15, y + 0.15 + U.deep], [z + 0.08, z + 0.08 + U.z], pale); const cx = mix(...U.x, 0.35), cz = z + 0.08 + U.z / 2; for (const i of range(8)) { const p = k => { const a = k * Math.PI / 4; return [cx + 0.27 * Math.cos(a), y + 0.16 + U.deep, cz + 0.27 * Math.sin(a)] }; mesh.beam(p(i), p(i + 1), 0.025, black) } for (const e of [-0.2, -0.1, 0, 0.1, 0.2]) mesh.beam([cx - 0.25, y + 0.165 + U.deep, cz + e], [cx + 0.25, y + 0.165 + U.deep, cz + e], 0.02, black)
    for (const x of E.x) { solid(mesh, x, [y, y + E.deep], E.z, albedo(0x9a9ca0, 0.9)); mesh.beam([x[1] - 0.08, y + E.deep + 0.01, mix(...E.z, 0.5)], [x[1] - 0.08, y + E.deep + 0.01, mix(...E.z, 0.6)], 0.03, black) }
    const [r0, r1] = R.x, top = z + R.z, ys = [y + 0.25, y + 0.25 + R.deep]; for (const v of ys) mesh.beam([r0, v, top], [r1, v, top], 0.05, pale); for (const x of range(Math.round((r1 - r0) / 0.35) + 1, i => r0 + i * 0.35)) mesh.beam([x, ys[0], top], [x, ys[1], top], 0.03, pale); for (const x of range(6, i => mix(r0, r1, i / 5))) for (const v of ys) mesh.beam([x, v, z], [x, v, top], 0.04, pale)
    for (const x of lamps) { mesh.beam([x, y + 0.02, z + 1.9], [x, y + 0.22, z + 1.9], 0.03, black); mesh.box([x, y + 0.25, z + 1.86], [0.07, 0, 0], [0, 0.07, 0], [0, 0, 0.1], black) }
  },
  room_press_desk_leg({ mesh }) { const [near, back] = P.desk.y.map(y => -y), top = P.desk.board[1] - 0.12; for (const s of both) { for (const c of P.desk.x) for (const k of [-0.47, -0.15, 0.15, 0.47]) { const x = s * (c + k * P.desk.long); mesh.beam([x, back + 0.06, fourth], [x, back + 0.06, top], 0.05, black); mesh.beam([x, near - 0.08, top - 0.03], [x, back + 0.04, top - 0.03], 0.04, black) } for (const x of range(9, i => 5 + i * 3.6)) mesh.beam([s * x, -P.counter.y[0] - 0.06, P.front_floor], [s * x, -P.counter.y[0] - 0.06, P.counter.z - 0.05], 0.05, black) } },
  seat_press_chair({ mesh }) {
    const grey = albedo(hex(P.chairs.colour), 1), one = (x, y, z) => { mesh.box([x, y, z + 0.44], [0.21, 0, 0], [0, 0.2, 0.01], [0, 0, 0.025], grey); mesh.box([x, y - 0.21, z + 0.68], [0.2, 0, 0], [0, 0.02, 0], [0, -0.05, 0.2], grey); mesh.beam([x, y, z + 0.03], [x, y, z + 0.42], 0.05, black); mesh.tube([x, y, z], [x, y, z + 0.03], 0.16, black, KIND.plain, 6) }
    const { rear, front } = P.chairs; for (const s of both) { for (const x of P.desk.x) for (const i of range(rear.count)) one(s * (x + (i - (rear.count - 1) / 2) * rear.step), -rear.y, fourth); for (const i of range(front.count)) one(s * (front.from + 0.6 + i * front.step * 0.985), -front.y, P.front_floor) }
  },
  room_main4_frame({ mesh }) {
    const { south_y: south, north_y: north } = T.main4.rear, tint = albedo(0xa9abae, 0.9); for (const x of W.x) frame(mesh, -south, 1, [x - W.wide / 2, x + W.wide / 2], [W.z[0], W.bar, W.z[1]], black, 0.07, 0.09)
    const door = (a, b, y, z) => { frame(mesh, y, 1, [a, (a + b) / 2, b], [fourth, z], tint, 0.06, 0.07); mesh.beam([(a + b) / 2 + 0.1, y + 0.1, fourth + 0.9], [(a + b) / 2 + 0.1, y + 0.1, fourth + 1.15], 0.03, steel, KIND.steel) }; door(...W.door.x, -south, W.door.z[1]); for (const x of W.door.north) { frame(mesh, -north, 1, [x, x + 0.95], [fourth, fourth + 2.15], tint, 0.06, 0.07); mesh.beam([x + 0.85, -north + 0.1, fourth + 0.95], [x + 0.85, -north + 0.1, fourth + 1.15], 0.03, steel, KIND.steel) }
    for (const [a, b] of [W.ends.south, W.ends.north]) frame(mesh, -W.ends.y, 1, range(W.ends.bars + 1, i => mix(a, b, i / W.ends.bars)), W.ends.z, black, 0.08, 0.1)
  },

  pitch_bench_frame({ mesh }) {
    const edge = albedo(hex(H.roof.edge)), zinc = albedo(hex(H.roof.steel)), [[yf, zf], [yr, zr]] = [H.roof.front, H.roof.back], slope = y => mix(zf, zr, (y - yf) / (yr - yf))
    for (const s of both) {
      const [a, b] = H.x.map(x => s * x).sort((p, q) => p - q), n = H.roof.panels
      mesh.beam([a, -yf, zf - .03], [b, -yf, zf - .03], .08, edge, KIND.steel, .15)
      mesh.beam([a, -yr, zr], [b, -yr, zr], .06, edge, KIND.steel, .1)
      for (const i of range(n + 1)) {
        const x = mix(a, b, i / n)
        mesh.beam([x, -yf, zf], [x, -yr, zr], .085, black, KIND.plain, .023)
        mesh.beam([x, -yf, zf + .027], [x, -yr, zr + .027], .065, edge, KIND.steel, .046)
        for (const y of [yf + .1, yr - .1]) mesh.box([x, -y, slope(y) + .054], [.012, 0, 0], [0, .014, 0], [0, 0, .006], zinc)
      }
      for (const i of range(H.roof.arms)) {
        const x = mix(a, b, (i + .5) / H.roof.arms), front = yf + .35
        for (const [h, w, t] of [[.12, .017, .12], [.06, .085, .014], [.18, .085, .014]]) {
          mesh.beam([x, -front, slope(front) - h], [x, -yr + .02, zr - h], w, zinc, KIND.steel, t)
        }
        mesh.beam([x, -yr + .12, zr - .8], [x, -yf - 1.35, slope(yf + 1.35) - .14], .06, zinc, KIND.steel)
        mesh.box([x, -H.y[1] + .02, zr - .45], [.11, 0, 0], [0, .015, 0], [0, 0, .45], zinc)
        for (const e of both) for (const h of [.11, .76]) {
          mesh.tube([x + .07 * e, -H.y[1] + .035, zr - h], [x + .07 * e, -H.y[1] + .06, zr - h], .019, black, KIND.steel, 6)
        }
      }
      mesh.beam([a, -yf - 1.3, slope(yf + 1.3) - 0.12], [b, -yf - 1.3, slope(yf + 1.3) - 0.12], 0.08, zinc, KIND.steel, 0.1); for (const x of [mix(a, b, 0.31), mix(a, b, 0.7)]) mesh.tube([x, -H.y[1] + 0.06, 0], [x, -H.y[1] + 0.06, 1.5], 0.035, zinc, KIND.plain, 6)
    }
  },
  seat_bench({ mesh }) {
    const purple = albedo(hex(H.seat), 1), w = 0.235
    for (const s of both) for (const { y, from, count } of H.rows) {
      const xs = range(count, i => s * (from - i * H.step))
      for (const x of xs) { const p = (i, j, k) => [x + i * w, -y + j, k], profile = [[0.24, 0.4], [0.2, 0.44], [-0.12, 0.41], [-0.2, 0.47], [-0.27, 0.8], [-0.31, 0.82]]; for (const [[a, za], [b, zb]] of pairs(profile)) mesh.quad(p(-1, a, za), p(1, a, za), p(1, b, zb), p(-1, b, zb), purple); mesh.quad(p(1, -0.24, 0.42), p(-1, -0.24, 0.42), p(-1, -0.31, 0.8), p(1, -0.31, 0.8), purple); for (const e of both) { mesh.quad(p(e, 0.24, 0.36), p(e, -0.22, 0.36), p(e, -0.2, 0.47), p(e, 0.22, 0.45), purple); mesh.quad(p(e, -0.24, 0.42), p(e, -0.2, 0.44), p(e, -0.27, 0.8), p(e, -0.31, 0.8), purple) } for (const e of [-0.5, 0, 0.5]) mesh.beam(p(e, -0.195, 0.52), p(e, -0.262, 0.77), 0.018, albedo(0x7c2a7a, 1)) }
      const [a, b] = [xs[0], xs.at(-1)]; for (const e of [-0.1, 0.1]) mesh.beam([a, -y + e, 0.35], [b, -y + e, 0.35], 0.045, steel, KIND.steel); for (const i of range(Math.ceil(count / 2))) { const x = s * (from - (i * 2 + 0.5) * H.step); if (Math.abs(x) > Math.abs(b) - 0.4) { mesh.beam([x, -y, 0.02], [x, -y, 0.34], 0.07, black); mesh.beam([x, -y - 0.2, 0.03], [x, -y + 0.2, 0.03], 0.07, black, KIND.plain, 0.04) } }
    }
  },
  pitch_official_hut({ mesh, glass }) {
    const { x: [x0, x1], y: [near, back], z, seat } = H.hut, silver = albedo(0xd3d7d8), line = [[-near, 0.05], [-near - 0.05, 1.2], [-near - 0.35, z - 0.15], [-near - 0.6, z], [-back, z], [-back, 0.05]]
    for (const x of [x0, (x0 + x1) / 2, x1]) for (const [[a, za], [b, zb]] of pairs(line)) mesh.beam([x, a, za], [x, b, zb], 0.05, silver, KIND.steel); for (const [y, h] of line) mesh.beam([x0, y, h], [x1, y, h], 0.05, silver, KIND.steel)
    for (const [[a, za], [b, zb]] of pairs(line.slice(1))) glass.quad([x0, a, za], [x1, a, za], [x1, b, zb], [x0, b, zb], 0xdfe7ea, EXTRA.pane, [0, 0.2, 2, 0.2, 2, 0.8, 0, 0.8]); for (const x of [x0, x1]) glass.quad([x, -near - 0.05, 0.1], [x, -back, 0.1], [x, -back, z], [x, -near - 0.6, z], 0xdfe7ea, EXTRA.pane, [0, 0.2, 1, 0.2, 1, 0.8, 0, 0.8])
    for (const i of range(4)) { const x = x0 + 0.35 + i * 0.55, blue = albedo(hex(seat), 1), y = -back + 0.4; mesh.box([x, y, 0.44], [0.21, 0, 0], [0, 0.2, 0], [0, 0, 0.03], blue); mesh.box([x, y - 0.22, 0.68], [0.2, 0, 0], [0, 0.02, 0], [0, -0.04, 0.2], blue); mesh.beam([x, y, 0], [x, y, 0.42], 0.05, black) }
  },
  pitch_led_end_frame({ mesh }) {
    const { x, y: [y0, y1], z, thick, panel, grid, frame: rim } = D.ends, n = Math.round((y1 - y0) / panel), pale = albedo(hex(grid), 0.8), dim = albedo(hex(rim))
    for (const s of both) {
      const at2 = (y, k, h) => [s * (x + thick + k), y, h]
      for (const i of range(n)) {
        const a = y0 + i * panel, b = a + panel
        solid(mesh, sort(s * (x + thick), s * (x + thick + .056)), [a + .13, b - .13], [.084, z - .098], pale, VENT)
        for (const y of [a + panel / 4, b - panel / 4]) {
          mesh.beam(at2(y, .075, .04), at2(y, .075, z - .02), .09, dim, KIND.plain, .06)
          mesh.beam(at2(y, .07, .38), at2(y, .4, .03), .045, dim)
          mesh.beam(at2(y, 0, .03), at2(y, .5, .03), .068, dim)
          mesh.box(at2(y, .44, .063), [.017, 0, 0], [0, .022, 0], [0, 0, .006], steel)
        }
        mesh.beam(at2(a, -thick / 2, z + .015), at2(b - .005, -thick / 2, z + .015), thick, albedo(0xb9bcbd), KIND.plain, .03)
        mesh.box(at2(a + panel / 2, -thick / 2, z + .032), [.035, 0, 0], [0, .13, 0], [0, 0, .006], dim)
      }
    }
  },
  pitch_boards_prop({ mesh }) {
    const { y, z, foot, apex: [out, high], x: [x0, x1] } = D.back, wood = albedo(0xc0a27c), back = y + 0.06, end = y + foot, disc = albedo(0xa9adae)
    mesh.beam([x0, y + 0.025, z + 0.01], [x1, y + 0.025, z + 0.01], 0.05, steel, KIND.plain, 0.03)
    for (const i of [...boards, boards.length]) {
      const x = Math.min(x1 - 0.05, Math.max(x0 + 0.05, x0 + i * (x1 - x0) / boards.length)), top = [x, y + out, high]
      for (const e of both) {
        const u = x + e * .03
        mesh.beam([u, back, high + .03], [u, y + out + .03, high + .03], .04, wood, KIND.plain, .056)
      }
      mesh.beam([x - .06, y + out, high + .02], [x + .06, y + out, high + .02], .02, black)
      mesh.beam(top, [x, end, .025], .045, steel, KIND.steel)
      mesh.beam(top, [x, back, .025], .035, steel, KIND.steel)
      mesh.beam([x, back, .02], [x, end, .02], .04, steel, KIND.steel)
      const n = 12, centre = [x, end - .1, .119]
      mesh.tube([x, end - .1, .009], centre, .14, disc, KIND.plain, n)
      const lip = i => [x + .14 * Math.cos(i * Math.PI * 2 / n), end - .1 + .14 * Math.sin(i * Math.PI * 2 / n), centre[2]]
      for (let j = 0; j < n; j += 2) mesh.quad(centre, lip(j), lip(j + 1), lip(j + 2), disc)
    }
  }
}
