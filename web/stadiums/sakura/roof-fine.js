import { mix, pairs } from './pen.js'
import { stadium } from './geometry.js'
import { back, backTop, backUnder, by, downLamps, face, frameHalves, framePipes, frontLamps, lamps, main, mainTop, masts, move, north, northLower, northTop, northTrusses, rearLamps, screen, strutLine, topLamps, trusses, under, wall, wallFoot } from './roof.js'
import { EXTRA, letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { along } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const DECK = 90, ROUND = 91, DARK = 92, PAINT = 93, SOFFIT = 94, PANEL = 95, WALK = 96, FASCIA = 97, WALL = 98, SHINE = 99, STONE = 100, TIN = 101, BOX = 102, COLUMN = 103, HOUSING = 104
const signs = [-1, 1], up = (p, h) => [p[0], p[1], p[2] + h], unit = v => { const l = Math.hypot(...v); return v.map(x => x / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const frame = [0x42423b, DARK], strut = [0xb4b2aa, ROUND], white = [0xd2d6d8, PAINT], grey = [0x7d8285, PAINT], black = [0x17181a, DARK]

export const looks = {
  roof_main_deck: [0x181714, DECK], roof_main_verge: [0x9a9a96, TIN], roof_main_fascia: [0xb8b5aa, TIN], roof_main_fascia_slot: [0x4a4946, FASCIA], roof_main_rear_beam: [0x4c4a46, DARK], roof_main_top_chords: [0x4c4c44, DARK], roof_main_purlins: frame,
  roof_main_strut: strut, roof_main_rear_legs: [0x9a9890, ROUND], roof_main_rear_posts: [0x7f7d76, DARK], roof_main_catwalk_front: [0x4b4d4a, WALK], roof_main_catwalk_rear: [0x444643, WALK], roof_main_catwalk_cross: [0x444643, WALK],
  roof_back_deck: [0xb9bcc2, TIN], roof_back_fascia: [0x9da2a1, FASCIA], roof_back_soffit: [0x635945, SOFFIT], roof_back_rear_beam: [0x5c513a, DARK], roof_back_front_posts: [0x9f9d97, COLUMN], roof_back_rear_posts: [0x5a5b56, STONE],
  roof_back_frame: white, roof_back_centre_frame: [0x9a8878, PAINT], roof_back_gear_boxes: [0x565a5c, TIN],
  roof_north_deck: [0x1d2122, DECK], roof_north_verge: [0x5d6264, TIN], roof_north_fascia: [0x5c6366, FASCIA], roof_north_truss: [0x606668, DARK], roof_north_cross_truss: [0x464c4e, DARK], roof_north_top_pipe: white, roof_north_top_feet: white,
  roof_north_end_posts: [0xd8d8d2, STONE], roof_north_outriggers: white, roof_north_side_walls: [0x3e4650, PANEL], roof_north_back_wall: [0x5e6052, WALL],
  screen_box: [0x2a2e33, BOX], screen_box_side: [0xa9abb6, TIN], screen_name_board: [0xc3c6ca, BOX], screen_sponsor_boards: [0xc3c6ca, BOX], screen_feet: [0x9c9a92, STONE], mast_southeast_poles: [0x7c8184, PAINT], mast_southwest_courts: [0x5d4a3c, PAINT]
}

const f = x => x.toFixed(3), plane = ([[a, p], [b, q]]) => `vec2(${f(p - (q - p) / (b - a) * a)}, ${f((q - p) / (b - a))})`
const room = stadium.shell.rooms.back_top, post = back.front_posts
const nearest = (xs, axis = 'x') => xs.map(x => `abs(vP.${axis} - (${f(x)}))`).reduce((a, b) => `min(${a}, ${b})`)
const mount = ({ x, y, size: [a, b] }) => `length(max(vec2(${nearest(x)} - ${f(a / 2)}, abs(vP.y - ${f(by(y))}) - ${f(b / 2)}), 0.))`
export const head = `
bool roofNorth(vec3 p) { return p.x > ${f(north.line[0][0] - 1)} && p.y > ${f(north.y[0] - 0.1)} && p.y < ${f(north.y[1] + 0.1)} && p.z < ${f(north.pipe.z + 1)}; }
float roofOver(vec2 q, vec2 lo, vec2 hi) { vec2 e = min(q - lo, hi - q); return smoothstep(0., .5, min(e.x, e.y)); }
float roofLit(vec3 p) {
  float k = max(uSun.z, .05), over = 0.;
  vec2 m = ${plane([main.back, main.front])}, b = ${plane([[by(back.under[0][0]), back.under[0][1]], [by(back.under.at(-1)[0]), back.under.at(-1)[1]]])}, n = ${plane([north.line[0], north.line[1]])};
  float t = (m.x + m.y * p.y - p.z) / (k - m.y * uSun.y); if (t > .05) over = max(over, roofOver(p.xy + uSun.xy * t, vec2(${f(-main.half)}, ${f(main.back[0])}), vec2(${f(main.half)}, ${f(main.front[0])})));
  t = (b.x + b.y * p.y - p.z) / (k - b.y * uSun.y); if (t > .05) over = max(over, roofOver(p.xy + uSun.xy * t, vec2(${f(back.x[0])}, ${f(by(back.front[0]))}), vec2(${f(back.x[1])}, ${f(by(back.rear[0]))})));
  t = (n.x + n.y * p.x - p.z) / (k - n.y * uSun.x); if (t > .05) over = max(over, roofOver(p.xy + uSun.xy * t, vec2(${f(north.line[0][0])}, ${f(north.y[0])}), vec2(${f(wall)}, ${f(north.y[1])})));
  return 1. - over;
}
vec3 roofTurn(vec3 n, vec2 u, vec2 ux, vec2 uy) {
  vec3 a = dFdx(vP), b = dFdy(vP), g = (cross(b, n) * ux.x + cross(n, a) * uy.x) * sign(dot(cross(a, b), n)); float l = length(g);
  return l < 1e-9 ? n : normalize(n + g / l * u.x);
}
float roofRib(float u, float pitch) { float a = u / pitch; return mix(.5 + .5 * cos(a * 6.2831853), .5, smoothstep(.25, .7, fwidth(a))); }
vec3 roofAir(vec3 n) { vec3 e = uSky * (.32 + .22 * n.z) + uBounce * (1.1 - .3 * n.z); return uSunCol.r > 0. ? dot(e, vec3(.34, .5, .16)) * vec3(1., 1.01, .97) : e; }`

export const kinds = `if (kind == ${DECK}) {
  bool end = vP.z < ${f(north.line[0][1])};
  float rib = roofRib(end ? u.y : u.x, end ? ${f(north.rib)} : ${f(main.rib)});
  float depth = end ? vP.x - ${f(north.line[0][0])} : ${f(main.front[0])} - vP.y;
  float beam = end ? ${nearest(northTrusses, 'y')} : ${nearest(main.purlins.y, 'y')};
  c *= (.54 + .88 * rib) * (.92 + .16 * noise(vP.xy * .8)) * (.52 + .48 * smoothstep(0., .52, beam));
  sunny = shade = 0.; add = c * roofAir(n) * mix(1.35, .68, smoothstep(0., 26., depth));
}
else if (kind == ${ROUND}) {
  n = roofTurn(n, u, ux, uy); shade = 0.; sunny = 1.5 * roofLit(vP);
  float side = dot(n, normalize(vec3(.18, 1., -.28))), edge = max(0., 1. - dot(n, normalize(uEye - vP)));
  float deep = smoothstep(${f(-main.strut.tip[0])}, ${f(-main.strut.foot[0])}, -vP.y);
  add = c * roofAir(n) * (.76 + .48 * side + .44 * edge * edge) * (1. - .31 * deep);
}
else if (kind == ${DARK}) { float deep = vP.y < 0. && abs(vP.x) < ${f(main.half)} ? smoothstep(6., 26., ${f(main.front[0])} - vP.y) : 0.; shade = 0.; sunny = roofLit(vP); add = c * roofAir(n) * mix(.9, .5, deep) * (uFlood > .5 && roofNorth(vP) ? .45 : 1.); }
else if (kind == ${PAINT}) { n = roofTurn(n, u, ux, uy); shade = .5; sunny = roofLit(vP); add = c * roofAir(n) * .5; }
else if (kind == ${TIN}) { shade = .4; sunny = roofLit(vP); add = c * roofAir(n) * .5; }
else if (kind == ${STONE}) { c *= .84 + .32 * fbm(vec2(u.x * .9 + vP.x * .13, vP.z * .8)); shade = 0.; sunny = 1.5 * roofLit(vP); add = c * roofAir(n); }
else if (kind == ${COLUMN}) {
  float key = abs(vP.y - ${f(by(post.y))}), web = 1. - smoothstep(${f(post.size / 2 - post.groove)}, ${f(post.size / 2)}, key);
  float joint = smoothstep(0., 1.65, ${f(backUnder(post.y))} - vP.z);
  c *= (.95 + .1 * fbm(vP.xz * vec2(2., .9))) * (1. - .6 * web) * (.35 + .65 * joint);
  shade = 0.; sunny = roofLit(vP); add = c * roofAir(n) * (.72 + .26 * abs(n.y));
}
else if (kind == ${SOFFIT}) {
  float s = vP.y - ${f(by(back.front[0]))}, edge = min(vP.x - ${f(back.x[0])}, ${f(back.x[1])} - vP.x);
  float rib = roofRib(vP.x, .3), fold = roofRib(vP.x + .07, .3), gap = band(edge - ${f(back.border)}, .06);
  float panel = noise(vP.xy * vec2(1.05, .12));
  float room = max(abs(vP.x) - ${f(room.x)}, ${f(by(room.out))} - vP.y);
  float pier = max(${nearest(post.x)}, abs(vP.y - ${f(by(post.y))})) - ${f(post.size / 2)};
  float shadow = min(min(pier, room), abs(vP.y - ${f(by(back.rear_beam.y))}) - ${f(back.rear_beam.size / 2)});
  float lamp = ${mount(back.down)}, casing = ${mount(back.long_boxes)};
  float contact = .31 + .36 * smoothstep(0., .85, shadow) + .33 * smoothstep(0., 3.7, shadow);
  contact *= .3 + .7 * smoothstep(0., .48, min(lamp, casing));
  float reach = 1.24 - .84 * smoothstep(0., ${f(post.y - back.front[0] + 3)}, s) + .22 * smoothstep(15., 23., s);
  float lip = (1. + .22 * step(edge, ${f(back.border)})) * (1. - .52 * gap) * (1. - .3 * band(s - .15, .11));
  c *= (.82 + .35 * rib + .11 * (fold - .5)) * (.92 + .16 * panel) * lip * contact;
  float grazing = max(0., dot(uSun, n)) * smoothstep(.0, .12, uSun.z);
  float spill = uFlood * (1. - smoothstep(0., 1.12, lamp));
  add = c * (roofAir(n) * reach + uSunCol * grazing + uFlood * vec3(.052, .061, .075)) + vec3(.067, .057, .042) * spill;
  c = vec3(0.);
}
else if (kind == ${HOUSING}) {
  float lip = abs(vP.y - ${f(by(back.long_boxes.y))}), base = vP.z - ${f(backUnder(back.long_boxes.y) - back.long_boxes.size[2])};
  c *= .22 + .86 * smoothstep(.075, .11, lip) * (1. - smoothstep(.02, .08, base));
  sunny = shade = 0.; add = c * roofAir(n) * (.36 + .6 * max(-n.z, 0.));
}
else if (kind == ${PANEL}) { c *= .9 + .16 * roofRib(u.x, .3) - .35 * band(fract(u.x / 2.5) - .5, .02); shade = 0.; sunny = 1.5 * roofLit(vP); add = c * roofAir(n) * (uSunCol.r > 0. ? .24 : .8); }
else if (kind == ${WALK}) {
  float s = (vP.y > ${f((main.walk.front.y[0] + main.walk.rear.y[1]) / 2)} ? ${f(main.walk.front.y[1])} : ${f(main.walk.rear.y[1])}) - vP.y; bool across = vP.x > ${f(main.walk.across.x[0] - 0.01)} && vP.x < ${f(main.walk.across.x[1] + 0.01)} && s > ${f(main.walk.front.y[1] - main.walk.front.y[0])};
  float open = across ? 1. : step(${f(main.walk.grating[0])}, s) * step(s, ${f(main.walk.grating[1])}); c *= mix(.62, .3 + 1.7 * roofRib(across ? vP.y : vP.x, ${f(main.walk.grating[2])}), open);
  sunny = shade = 0.; add = c * roofAir(n) * .32;
}
else if (kind == ${FASCIA}) {
  if (vP.y > 0. && vP.x < ${f(back.x[1] + 0.1)} && vP.z > 27.) {
    if (u.y < 1.5) {
      float flute = roofRib(u.x, ${f(back.fascia.rib)}), top = smoothstep(.66, 1., u.y);
      c *= vec3(.94, 1.02, 1.09) * (.7 + .58 * flute) * (1. - .56 * top + .52 * band(u.y - .065, .065));
    } else c *= .45 + .8 * smoothstep(2., 2.55, u.y) + .45 * band(u.y - 2.87, .1);
  }
  else if (vP.y < ${f(main.front[0] + 0.2)} && vP.x < ${f(main.half + 0.1)}) c = mix(c, vec3(.36), .7 * max(band(u.y - .68, .07), band(u.y - .08, .1)));
  else { c *= .8 + .2 * u.y; c = mix(c, vec3(.36), .8 * band(u.y - .45, .08)); }
  shade = .35; sunny = roofLit(vP); add = c * roofAir(n) * .5; if (uFlood > .5 && n.x > .3 && roofNorth(vP)) { c *= .3; add *= .3; }
}
else if (kind == ${WALL}) {
  c *= .95 + .1 * noise(vec2(vP.y * .5, vP.z * 3.));
  if (vP.x < ${f(wall - 0.05)}) c *= .22;
  else c *= 1. - .3 * band(fract((vP.z - ${f(north.back_wall.rail)}) / 1.25) - .5, .03);
  sunny = shade = 0.; add = c * roofAir(n) * (uSunCol.r > 0. ? .21 : .42);
}
else if (kind == ${SHINE}) {
  float form = floor(u.y + .001); vec2 q = vec2(u.x, u.y - form); bool on = uFlood > .05; float glass;
  if (form < .5) { glass = 1. - smoothstep(.3, .38, abs(fract(q.y * 3.) - .5)); glass = mix(glass, .66, smoothstep(.12, .3, fwidth(q.y))) * step(abs(q.x - .5), .47); }
  else if (form < 1.5) glass = 1. - smoothstep(.36, .43, length(q - .5));
  else {
    vec2 blur = max(.5 * fwidth(q), .002);
    vec2 edge = mix(1. - smoothstep(.4 - blur, .4 + blur, abs(q - .5)), vec2(.8), smoothstep(.22, .5, blur));
    glass = edge.x * edge.y;
  }
  shade = .7; sunny = roofLit(vP); vec3 day = form < .5 ? vec3(.36, .38, .24) : form < 1.5 ? vec3(.05, .055, .06) : vec3(.3, .29, .24);
  if (form > .5 && form < 1.5) {
    vec2 lens = q - .5; float r = length(lens), angle = dot(n, normalize(uEye - vP));
    float ring = band(r - .343, .045) + .44 * band(r - .195, .026);
    float glint = smoothstep(.07, .32, dot(lens, vec2(.56, -.83)));
    day = vec3(.58, .71, .82) * (.035 + .14 * ring + .25 * glint + .22 * pow(max(angle, 0.), 18.));
    c *= .34 + .48 * ring;
  }
  add = glass * (uFlood > .5 ? form > 1.5 ? vec3(.81, .78, .7) : vec3(2.6, 2.6, 2.4) : on && form < .5 ? vec3(1., 1., .85) : uSunCol.r > 0. ? day : day * .4); c = mix(c, vec3(form > .5 && form < 1.5 ? .025 : .3), .6 * glass);
}
else if (kind == ${BOX}) { shade = .9; sunny = roofLit(vP); if (uFlood > .5) add = c * .05; }`

const bar = (mesh, p, q, w, [colour, kind], h = w) => mesh.beam(p, q, w, colour, kind, h)
const box = (mesh, p, [a, b, c], [colour, kind]) => mesh.box(p, [a / 2, 0, 0], [0, b / 2, 0], [0, 0, c / 2], colour, kind)
const chord = y => mainTop(y) - under - main.truss.chord[1]
const bays = pairs(trusses).map(([a, b]) => (a + b) / 2)

function lamp(mesh, at, aim, [wide, high, deep], face, look = black) {
  const to = unit(aim.map((v, k) => v - at[k])), side = unit(cross(to, Math.abs(to[2]) > 0.95 ? [0, 1, 0] : [0, 0, 1])), rise = cross(side, to), corner = (i, j) => move(move(move(at, side, i * wide / 2), rise, j * high / 2), to, deep / 2 + 0.01)
  mesh.box(at, side.map(v => v * wide / 2), rise.map(v => v * high / 2), to.map(v => v * deep / 2), ...look)
  mesh.quad(corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1), look[0], SHINE, [0, face, 1, face, 1, face + 0.998, 0, face + 0.998])
}
const aims = new Map(lamps.map(({ at, aim }) => [at.join(), aim])), aimOf = at => aims.get(at.join())

function walkRails(mesh, line, look = [0x55574f, DARK]) {
  const { rail, low, bar: thin } = main.walk
  for (const h of [rail, low]) for (const [p, q] of pairs(line)) bar(mesh, up(p, h), up(q, h), thin, look)
  for (const p of along(line, 2.1)) bar(mesh, p, up(p, rail), thin, look)
}

const SEGMENTS = { 1: 'bc', 2: 'abged', 4: 'fgbc' }, STROKES = { a: [0, 1, 1, 1], b: [1, 0.5, 1, 1], c: [1, 0, 1, 0.5], d: [0, 0, 1, 0], e: [0, 0, 0, 0.5], f: [0, 0.5, 0, 1], g: [0, 0.5, 1, 0.5] }
const onScreen = (y, z, out = 0.08) => [face + out, y, z]
function mark(mesh, [y0, z0], [y1, z1], w, colour, glow) {
  const dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dy, dz) || 1, [a, b] = [-dz / l * w / 2, dy / l * w / 2]
  mesh.quad(onScreen(y0 - a, z0 - b), onScreen(y1 - a, z1 - b), onScreen(y1 + a, z1 + b), onScreen(y0 + a, z0 + b), colour, EXTRA.lit, [glow, 0, glow, 0, glow, 0, glow, 0])
}
const dial = ([y, z], angle, r) => [y - Math.sin(angle) * r, z + Math.cos(angle) * r]

export const pieces = {
  roof_main_strut_caps({ mesh }) {
    const { tip, fork, cap } = main.strut, [y, z] = tip, to = unit([0, y - fork[0], z - fork[1]]), rise = cross([1, 0, 0], to), n = 8
    for (const x of trusses) {
      const at = move([x, y, z], to, 0.02), rim = Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * 2 * Math.PI; return move(move(at, [1, 0, 0], Math.cos(a) * cap / 2), rise, Math.sin(a) * cap / 2) })
      mesh.tube(move(at, to, -0.05), at, cap / 2, 0xd9d7ce, ROUND, n); for (let i = 1; i + 2 < n; i += 2) mesh.quad(rim[0], rim[i], rim[i + 1], rim[i + 2], 0xd9d7ce, STONE)
    }
  },
  roof_main_web({ mesh }) {
    const { gauge, nodes, web } = main.truss, purlins = main.purlins.y
    for (const x of trusses) for (const [i, y] of nodes.entries()) for (const v of [purlins[i], purlins[i + 1]]) for (const k of signs) mesh.tube([x, y, strutLine(-y) + 0.1], [x + k * gauge, v, chord(v)], web / 2, 0x57574d, DARK, 6)
  },
  roof_main_mid_rafter({ mesh }) { for (const x of bays) { const at = y => [x, y, mainTop(y) - under - 0.06]; bar(mesh, at(main.truss.from), at(main.purlins.y.at(-1)), main.rafter, frame) } },
  roof_main_x_bracing({ mesh }) {
    const rows = [main.truss.from, ...main.purlins.y.filter((_, i) => i % 2)], at = (x, y) => [x, y, mainTop(y) - under - 0.05], { gauge } = main.truss
    const cells = [...pairs(trusses).map(([a, b]) => [a + gauge, b - gauge]), ...trusses.map(x => [x - gauge, x + gauge])]
    for (const [a, b] of cells) for (const [p, q] of pairs(rows)) { bar(mesh, at(a, p), at(b, q), main.cross, frame); bar(mesh, at(b, p), at(a, q), main.cross, frame) }
  },
  roof_main_open_bracing({ mesh }) {
    const { reach, drop, size, bottom, braces } = main.opening, [y, z] = main.strut.rear, more = (z - bottom) / drop
    for (const [k, way] of braces) { const x = k * main.truss.step + main.truss.shift; mesh.tube([x, y, z], [x + way * reach * more, y - 0.2, bottom], size / 2, 0x8f8d85, DARK, 8) }
  },
  roof_main_open_posts({ mesh }) { for (const x of main.opening.posts) bar(mesh, [x, main.posts.y, main.opening.bottom], [x, main.posts.y, mainTop(main.posts.y) - under], main.opening.post_size, [0x54534d, DARK]) },
  roof_main_base_rails({ mesh }) {
    const { bases: { y: [y0, y1], wide, top, clear }, base_rails: { high, reach, size } } = main, z = top - 1.2
    for (const x of trusses.filter(v => Math.abs(v) > clear)) for (const k of signs) { const u = x + k * (wide / 2 + 0.12), line = [[u, y1, z], [u, y1, z + high], [u + k * reach, y1 + 0.05, z + high], [u + k * reach, y1 + 0.05, z]]; for (const [p, q] of pairs(line)) mesh.tube(p, q, size / 2, 0xb9bab4, PAINT, 5) }
  },
  roof_main_walk_rails({ mesh }) {
    const { front, rear, across, thick, hang, beam } = main.walk
    for (const { x: [x0, x1], y, z } of [front, rear]) {
      for (const v of y) { walkRails(mesh, [[x0, v, z + thick], [x1, v, z + thick]]); bar(mesh, [x0, v, z + thick - beam[1] / 2], [x1, v, z + thick - beam[1] / 2], beam[0], [0x62635a, DARK], beam[1]) }
      for (const t of trusses) for (const k of signs) { const x = t + k * main.truss.gauge; if (x > x0 && x < x1) for (const v of y) bar(mesh, [x, v, z], [x, v, chord(v) + 0.1], hang, frame) }
    }
    for (const x of across.x) walkRails(mesh, across.line.map(([y, z]) => [x, y, z]))
  },
  roof_main_roof_stair({ mesh }) {
    const { x: [x0, x1], y: [y0, y1], z: [z0, z1], size } = main.stair, steps = 12
    for (const x of [x0, x1]) { bar(mesh, [x, y1, z1], [x, y0, z0], size, black, size * 2.4); bar(mesh, [x, y1, z1 + 1], [x, y0, z0 + 1], size * 0.6, black); for (const y of [y0, y1]) bar(mesh, [x, y, z0 - 0.3], [x, y, z1 + (y === y1 ? 1 : -0.4)], size, black) }
    for (let i = 1; i < steps; i++) box(mesh, [(x0 + x1) / 2, mix(y0, y1, i / steps), mix(z0, z1, i / steps)], [x1 - x0, 0.24, 0.04], black)
  },
  lamp_main_front({ mesh }) { for (const { at } of frontLamps) lamp(mesh, at, aimOf(at), main.lamps.front.size, 0) },
  lamp_main_rear({ mesh }) { for (const { at } of rearLamps) lamp(mesh, at, aimOf(at), main.lamps.rear.size, 0) },
  lamp_main_gear({ mesh }) { const { y, z, size, aside } = main.lamps.gear; for (const { at: [x], tier } of frontLamps) if (!tier) box(mesh, [x - aside, y, z], size, [0xb4b6b0, TIN]) },
  lamp_main_down({ mesh }) { for (const p of downLamps) { lamp(mesh, p, up(p, -5), [main.lamps.down.size, main.lamps.down.size, 0.2], 2); bar(mesh, up(p, 0.1), [p[0], p[1], chord(p[1])], 0.05, frame) } },
  roof_main_hung_boxes({ mesh }) { const { x, y, z, size } = main.boxes; for (const u of x) { box(mesh, [u, y, z - size / 2], [size, size, size], [0xc9cac5, TIN]); bar(mesh, [u, y, z], [u, y, main.walk.rear.z], 0.05, frame) } },
  mast_main_antenna_a({ mesh }) {
    const { at: [x, y], z: [z0, z1] } = main.masts.a, tin = [0xa3a7a8, TIN]; bar(mesh, [x, y, z0], [x, y, z1], 0.16, grey)
    for (const h of [z1 - 0.4, z1 - 1.8]) bar(mesh, [x - 0.72, y, h], [x + 0.72, y, h], 0.06, grey)
    for (const k of signs) box(mesh, [x + k * 0.75, y, z1 - 1], [0.17, 0.32, 1.3], tin); for (const u of [-0.72, 0, 0.55]) box(mesh, [x + u, y + 0.1, z0 + 0.65], [0.4, 0.2, 0.5], tin)
  },
  mast_main_antenna_b({ mesh }) {
    const { at: [x, y], z: [z0, z1] } = main.masts.b; bar(mesh, [x, y, z0], [x, y, z1], 0.1, grey)
    for (const h of [z1 - 0.25, z1 - 1.25]) mesh.tube([x, y - 0.15, h], [x, y + 0.15, h + 0.03], 0.3, 0x4a4d50, TIN, 8); for (const h of [0.35, 0.6, 0.85]) bar(mesh, [x - 0.75, y, z0 + h], [x + 0.75, y, z0 + h], 0.09, [0x4a4d50, TIN])
  },
  mast_main_post_c({ mesh }) { const { at: [x, y], z: [z0, z1] } = main.masts.c; bar(mesh, [x, y, z0], [x, y, z1], 0.12, grey); box(mesh, [x, y, z1 - 0.15], [0.3, 0.25, 0.3], grey) },

  roof_back_fascia_pole({ mesh }) { const { x: [x0, x1], z: [z0, z1], size } = back.pole, y = by(back.front[0]) - back.fascia.out - 0.06; bar(mesh, [x0, y, z0], [x1, y, z1], size, grey) },
  lamp_back_down({ mesh }) { const { x, y, size: [a, b, c] } = back.down; for (const u of x) { const p = [u, by(y), backUnder(y) - c / 2]; lamp(mesh, p, up(p, -5), [a, b, c], 2, [0x665f53, TIN]) } },
  roof_back_long_boxes({ mesh }) { const { x, y, size } = back.long_boxes; for (const u of x) box(mesh, [u, by(y), backUnder(y) - size[2] / 2], size, [0xa39f95, HOUSING]) },
  roof_back_dots({ mesh }) { const { x, y, size } = back.dots; for (const u of x) mesh.tube([u, by(y), backUnder(y) + 0.05], [u, by(y), backUnder(y) - 0.18], size / 2, 0x2c2a24, DARK, 8) },
  roof_back_frame_needles({ mesh }) { for (const line of frameHalves) for (const [i, x] of line.entries()) bar(mesh, [x, by(back.frame.y[0]), back.frame.z[1]], [x, by(back.frame.y[0]), back.frame.z[1] + back.frame.needle[i % 2]], 0.03, grey) },
  roof_back_frame_clamps({ mesh }) {
    const { y: [y], clamp, bays: n, post } = back.frame
    for (const line of frameHalves) { const k = Math.sign(line[1] - line[0]); for (const h of [framePipes[0], framePipes[2]]) for (let u = clamp / 2; u < n * post; u += clamp) { const x = line[0] + k * u; bar(mesh, [x - 0.14, by(y) - 0.08, h - 0.1], [x + 0.14, by(y) - 0.08, h + 0.04], 0.09, [0x6d7173, PAINT]) } }
  },
  roof_back_red_strip({ mesh }) { const { x: [x0, x1], high } = back.red, y = by(back.front[0]) + 0.3, z = back.front[1] + high / 2 + 0.03; bar(mesh, [x0, y, z], [x1, y, z], 0.08, [0xb0343c, TIN], high) },
  lamp_back_top({ mesh }) {
    const r = back.lamps.size / 2, n = 12, look = [0x3a3e41, TIN]
    for (const { at } of topLamps) {
      const to = unit(aimOf(at).map((v, k) => v - at[k])), side = unit(cross(to, [0, 0, 1])), rise = cross(side, to), rim = Array.from({ length: n + 1 }, (_, i) => { const a = (i + 0.5) / n * 2 * Math.PI; return [Math.cos(a), Math.sin(a)] })
      const ring = (deep, wide) => rim.map(([a, b]) => move(move(move(at, to, deep), side, a * wide), rise, b * wide)), [rear, front] = [ring(-0.3, r * 0.45), ring(0.12, r)]
      for (let i = 0; i < n; i++) mesh.quad(rear[i], rear[i + 1], front[i + 1], front[i], ...look)
      for (let i = 1; i + 2 < n; i += 2) { const four = [0, i, i + 1, i + 2]; mesh.quad(...four.map(k => rear[k]), ...look); mesh.quad(...four.map(k => front[k]), 0x3f4447, SHINE, four.flatMap(k => [rim[k][0] * 0.499 + 0.5, 1.5 + rim[k][1] * 0.499])) }
      const pipe = framePipes.reduce((a, b) => Math.abs(a - at[2]) < Math.abs(b - at[2]) ? a : b)
      const pivot = [at[0], by(back.frame.y[0]), pipe]
      for (const k of signs) bar(mesh, pivot, move(at, side, k * r * .92), back.frame.size, black)
    }
  },
  roof_back_white_heads({ mesh }) { const { x, z, size } = back.heads, y = by(back.frame.y[0]); for (const u of x) { bar(mesh, [u, y, back.frame.z[1]], [u, y, z], 0.08, black); mesh.tube([u, y - size / 2, z], [u, y + size / 2, z], size / 2, ...white, 8); mesh.tube([u, y, z], [u, y, z + size * 0.55], size * 0.4, ...white, 8) } },
  roof_back_black_dots({ mesh }) { const { step, count, size } = back.black_dots; for (let i = 0; i < count; i++) box(mesh, [(i - (count - 1) / 2) * step, by(back.frame.y[1]), back.frame.z[1] + size], [size, size, size * 1.6], black) },
  mast_back_rod({ mesh }) { const { x, y, z: [z0, z1] } = back.rod; mesh.tube([x, by(y), z0], [x, by(y), mix(z0, z1, 0.6)], 0.05, ...grey, 6); mesh.tube([x, by(y), mix(z0, z1, 0.6)], [x, by(y), z1], 0.025, ...grey, 5) },
  mast_back_tv({ mesh }) {
    const { x, y, z: [z0, z1] } = back.tv; mesh.tube([x, by(y), z0], [x, by(y), z1], 0.03, ...grey, 5)
    for (const [h, long, n] of [[z1 - 0.15, 1.8, 9], [z1 - 1.3, 1.3, 6]]) { bar(mesh, [x - long / 2, by(y), h], [x + long / 2, by(y), h], 0.03, grey); for (let i = 0; i < n; i++) { const u = x - long / 2 + long * i / (n - 1); bar(mesh, [u, by(y) - 0.35, h], [u, by(y) + 0.35, h], 0.02, grey) } }
  },

  roof_north_truss_web({ mesh }) {
    const { truss: { lower, uprights, web } } = north, xs = Array.from({ length: uprights + 1 }, (_, i) => mix(lower[1][0], lower[2][0], i / uprights)), high = x => northTop(x) - north.sheet - north.purlins.size, low = northLower, look = [0x33383a, DARK]
    for (const y of northTrusses) { for (const [i, x] of xs.entries()) { bar(mesh, [x, y, low(x)], [x, y, high(x)], web, look); if (i) bar(mesh, [xs[i - 1], y, low(xs[i - 1])], [x, y, high(x)], web, look) } bar(mesh, [lower[0][0], y, high(lower[0][0])], [wall, y, high(wall)], web * 1.4, look) }
  },
  roof_north_purlins({ mesh }) {
    const { purlins: { x: xs, size }, y: [y0, y1], brace, truss } = north, z = x => northTop(x) - north.sheet - size / 2, look = [0x2b2f31, DARK], lines = [y0, ...northTrusses, y1]
    for (const x of xs) bar(mesh, [x, y0, z(x)], [x, y1, z(x)], size, look)
    for (const [a, b] of pairs(lines)) { const m = (a + b) / 2; bar(mesh, [xs[0], m, z(xs[0]) - size], [xs.at(-1), m, z(xs.at(-1)) - size], size * 0.7, look); for (const [i, [p, q]] of pairs(xs.filter((_, k) => k % 2 === 0)).entries()) if (i < 3) { bar(mesh, [p, a, z(p) - size], [q, b, z(q) - size], brace, look); bar(mesh, [p, b, z(p) - size], [q, a, z(q) - size], brace, look) } }
  },
  roof_north_end_slits({ mesh }) { const { slits: { rows, long, size }, purlins: { x: xs } } = north; for (const [i, y] of north.y.entries()) for (const x of xs.slice(0, rows)) { const s = i ? -1 : 1, z = northTop(x) - north.sheet - north.purlins.size - 0.02; for (const k of [0, 1]) bar(mesh, [x, y + s * (0.3 + k * 1.5), z], [x, y + s * (0.3 + k * 1.5 + long), z], size, [0xc3c7c6, TIN]) } },
  roof_north_wall_frame({ mesh }) {
    const { back_wall: { rail, size }, y: [y0, y1], truss } = north, x = wall - 0.06, look = [0x33383a, DARK]
    bar(mesh, [x, y0, rail], [x, y1, rail], size, look); for (const y of [northTrusses[0] - truss.step / 2, ...northTrusses.map(v => v + truss.step / 2)]) bar(mesh, [x, y, wallFoot], [x, y, north.rear[1]], size * 0.7, look)
  },

  screen_clock({ mesh }) { const { at, size } = screen.clock, r = size / 2; for (let i = 0; i < 12; i++) mark(mesh, dial(at, i * Math.PI / 6, r * 0.72), dial(at, i * Math.PI / 6, r), 0.09, 0xf0f2f4, 0.7); mark(mesh, at, dial(at, 2.2 * Math.PI / 6, r * 0.45), 0.13, 0xf0f2f4, 0.7); mark(mesh, at, dial(at, 4.2 * Math.PI / 6, r * 0.68), 0.1, 0xf0f2f4, 0.7) },
  screen_timer({ mesh }) {
    const { at, size } = screen.timer, r = size / 2, [y, z] = at
    for (let i = 15; i < 60; i++) mark(mesh, dial(at, i * Math.PI / 30, r * 0.74), dial(at, i * Math.PI / 30, r), 0.055, 0xf0f2f4, 0.7)
    mark(mesh, at, dial(at, 0, r * 0.7), 0.09, 0xf0f2f4, 0.7); mark(mesh, [y + r + 0.05, z], [y + r + 0.3, z], 0.3, 0xe06a28, 0.8)
    letters(mesh, '45', [onScreen(y + 0.28, z - 0.32), onScreen(y - 0.22, z - 0.32), onScreen(y - 0.22, z + 0.02), onScreen(y + 0.28, z + 0.02)], 0x232d40, { glow: true })
  },
  screen_digits({ mesh }) {
    const { y: [y0, y1], z: [z0, z1] } = screen.digits, wide = (y1 - y0) / 4.6, high = (z1 - z0) * 0.72, base = (z0 + z1 - high) / 2
    mesh.quad(onScreen(y1, z0, 0.06), onScreen(y0, z0, 0.06), onScreen(y0, z1, 0.06), onScreen(y1, z1, 0.06), 0x4a5560, BOX)
    for (const [i, digit] of [1, 4, 2, 1].entries()) { const left = y1 - wide * (0.2 + i * 1.02 + (i > 1 ? 0.25 : 0)), at = (u, v) => [left - u * wide * 0.6, base + v * high]; for (const s of SEGMENTS[digit]) { const [a, b, c, e] = STROKES[s]; mark(mesh, at(a, b), at(c, e), 0.1, 0xd8402c, 0.9) } }
  },
  screen_flagpoles({ mesh }) { const { behind, y, top, size } = screen.flagpoles; for (const [i, v] of y.entries()) mesh.tube([face - behind, v, screen.z[1]], [face - behind, v, top[i]], size / 2, 0x8a8f93, PAINT, 6) },
  screen_top_lamps({ mesh }) { const { behind, y, high, size } = screen.top_lamps; for (const v of y) { const p = [face - behind, v, screen.z[1]]; bar(mesh, p, up(p, high), 0.07, grey); box(mesh, up(p, high), [size * 0.7, size, size * 0.6], [0x3c4146, TIN]) } },
  screen_feet_brackets({ mesh }) { const { y, high } = screen.brackets, z = screen.z[0]; for (const [a, b] of y) box(mesh, [face - 0.2, (a + b) / 2, z - high / 2], [0.4, b - a, high], [0x9c9a92, STONE]) },
  mast_southwest_baskets({ mesh }) {
    const { at, basket: r } = masts.courts, look = [0x5d4a3c, PAINT], n = 8, ring = (p, h, k) => Array.from({ length: n + 1 }, (_, i) => [p[0] + Math.cos(i / n * 2 * Math.PI) * r * k, p[1] + Math.sin(i / n * 2 * Math.PI) * r * k, p[2] + h])
    for (const p of at) { for (const [h, k] of [[-0.8, 0.7], [0, 1]]) for (const [a, b] of pairs(ring(p, h, k))) bar(mesh, a, b, 0.08, look); const [low, high] = [ring(p, -0.8, 0.7), ring(p, 0, 1)]; for (let i = 0; i < n; i++) bar(mesh, low[i], high[i], 0.06, look); for (const k of signs) box(mesh, [p[0] + k * 0.5, p[1], p[2] - 0.35], [0.4, 0.5, 0.35], [0x8a8780, TIN]) }
  },
  mast_southwest_dark_post({ mesh }) { const [x, y, z0, z1] = masts.dark; mesh.tube([x, y, z0], [x, y, z1], 0.1, 0x33302c, PAINT, 6) }
}
