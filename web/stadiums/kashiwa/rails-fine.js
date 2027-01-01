import { decks, stadium } from './geometry.js'
import { frontOf, mix, pairs, point, tread, walksOf } from './pen.js'
import { backGates, climb, mouths, panes, runsOf, seatsOf, size } from './rails.js'
import { EXTRA, letters } from '../../src/detail/extras.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { along, grille, net } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const ink = Object.fromEntries(Object.entries(size.colours).map(([name, colour]) => [name, albedo(parseInt(colour.slice(1), 16))])), kinds_ = size.kinds
const { back, corner, glass, mr, plates, ss, stand, sunrise, visitor } = size, gateWalls = stadium.shell.stands.gates.kinds, bay = { ...stadium.shell.stands.corner, edge: stadium.shell.stands.tiers.items.find(t => t.deck === 'corner').edge }, FLAT = 0.012
const lift = ([x, y, z], up) => [x, y, z + up], far = (p, q) => Math.hypot(...q.map((v, i) => v - p[i])), toward = (p, q, k) => p.map((v, i) => mix(v, q[i], k))
const stick = (mesh, p, q, thick, colour, look) => mesh.pipes.add(p, q, thick / 2, colour, look)
const post = (mesh, p, low, high, thick, colour) => stick(mesh, lift(p, low), lift(p, high - thick / 2), thick, colour, { round: [0, 1] })
const legs = (line, gap) => pairs(line).map(([p, q]) => { const n = Math.max(1, Math.round(far(p, q) / gap)); return Array.from({ length: n + 1 }, (_, i) => toward(p, q, i / n)) })
const pales = (bars, p, q, reach, [gap, bar], colour) => { const long = far(p, q), n = Math.max(1, Math.round(long / gap)), even = long / n; if (n > 1) grille(bars, [toward(p, q, 0.5 / n), toward(p, q, 1 - 0.5 / n)], reach, { gap: even, bar }, colour) }

function fence({ mesh, bars }, line, name, high, change = {}) {
  const { colour, post: thick, gap, bar, down, low, second, mid, pale, under = 0 } = { ...kinds_[name], ...change }, tint = ink[colour], top = high - down, up = second ? top - second : top
  legs(line, gap).forEach((feet, i) => {
    feet.forEach((p, j) => { if (j || !i) down < thick ? stick(mesh, lift(p, -under), lift(p, top), thick, tint, { round: [0, 0] }) : post(mesh, p, -under, high, thick, tint) })
    const [p, q] = [feet[0], feet.at(-1)]
    for (const h of [top, second && up, low, mid]) if (h) {
      if (change.square && h === up) mesh.beam(lift(p, h), lift(q, h), bar * .54, tint, KIND.plain, bar * .48)
      else stick(mesh, lift(p, h), lift(q, h), h === top ? bar : bar * .8, tint)
    }
    if (pale) for (const [a, b] of pairs(feet)) pales(bars, a, b, [low ?? 0, up], pale, tint)
  })
}
function hoop(mesh, a, b, high, name, change = {}) {
  const { colour, post: thick, gap, bar, round: r } = { ...kinds_[name], ...change }, tint = ink[colour], top = high - bar / 2, long = far(a, b), feet = legs([a, b], gap)[0]
  for (const [p, q] of [[a, b], [b, a]]) {
    const at = t => { const flat = toward(p, q, r * (1 - Math.cos(t)) / long); return lift(flat, top - r + r * Math.sin(t)) }, way = t => { const [x, y] = [0, 1].map(i => (q[i] - p[i]) / long); return [x * Math.sin(t), y * Math.sin(t), Math.cos(t)] }
    stick(mesh, p, lift(p, top - r), thick, tint, { round: [0, 0] })
    for (const [t0, t1] of [[0, 0.52], [0.52, 1.05], [1.05, Math.PI / 2]]) stick(mesh, at(t0), at(t1), bar, tint, { ways: [way(t0), way(t1)], round: [0, 0] })
  }
  stick(mesh, lift(toward(a, b, r / long), top), lift(toward(b, a, r / long), top), bar, tint, { round: [0, 0] })
  for (const p of feet.slice(1, -1)) stick(mesh, p, lift(p, top), thick, tint, { round: [0, 0] })
}
const doorPosts = (a, b) => {
  const inset = .05 / far(a, b)
  return [toward(a, b, inset), toward(b, a, inset)]
}
function door({ mesh, bars }, a, b, high, { colour, pale }) {
  const { frame, low } = back.door, [p, q] = doorPosts(a, b), tint = ink[colour]
  for (const e of [p, q]) stick(mesh, lift(e, low), lift(e, high), frame, tint)
  for (const h of [low, high]) stick(mesh, lift(p, h), lift(q, h), frame, tint)
  if (pale) pales(bars, p, q, [low, high], pale, tint)
}
const line = (deck, us, s, z) => us.map(u => point(deck, u, s, z)), slope = (deck, u, points) => points.map(([s, z]) => point(deck, u, s, z))
const card = (mesh, deck, [u0, u1], s, [z0, z1], colour, kind = KIND.plain) => mesh.quad(point(deck, u0, s, z0), point(deck, u1, s, z0), point(deck, u1, s, z1), point(deck, u0, s, z1), colour, kind, [u0, z0, u1, z0, u1, z1, u0, z1])
const mat = (mesh, deck, [u0, u1], [s0, s1], z, colour) => mesh.quad(point(deck, u0, s0, z), point(deck, u1, s0, z), point(deck, u1, s1, z), point(deck, u0, s1, z), colour, KIND.plain, [u0, s0, u1, s0, u1, s1, u0, s1])
const words = (mesh, deck, text, [right, left], s, [low, high], colour, look) => letters(mesh, text, [point(deck, left, s, low), point(deck, right, s, low), point(deck, right, s, high), point(deck, left, s, high)], colour, look)
const visitorCanWidth = .16
const can = (mesh, deck, u, s, [z0, z1], thick) => stick(mesh, point(deck, u, s, z0), point(deck, u, s, z1 - thick / 2), thick, ink.red, { round: [0, 1] })
const chest = (mesh, deck, u, s, [z0, z1], wide, deep) => { const o = point(deck, u, s, (z0 + z1) / 2), half = (du, ds) => point(deck, u + du, s + ds, (z0 + z1) / 2).map((v, i) => v - o[i]); mesh.box(o, half(wide / 2, 0), half(0, deep / 2), [0, 0, (z1 - z0) / 2], ink.red, KIND.plain) }
const between = ([from, to], cuts) => { const marks = [from, ...cuts.flat(), to]; return Array.from({ length: marks.length / 2 }, (_, i) => [marks[2 * i], marks[2 * i + 1]]) }

const fronts = { back: frontOf('back_fence'), mr: frontOf('mr_fence'), visitor: frontOf('visitor_fence') }
const backDoors = pairs(runsOf(decks.back, 1)).map(([[, a], [b]]) => [a, b]).filter(([a, b]) => b - a > back.door.wide[0] && b - a < back.door.wide[1])
const topOf = u => u > back.front.wheel.u[0] && u < back.front.wheel.u[1] ? back.front.wheel.top : fronts.back.top
function frontRun(deck, ends, s, foot, top, style) {
  const points = line(deck, ends, s, foot), posts = legs(points, style.gap)[0], pitch = far(posts[0], posts[1])
  const count = Math.max(1, Math.round(pitch / style.pale[0]) - (deck === decks.ss ? 0 : 1))
  return { points, high: top - foot, style, posts, pitch, count }
}
function backRuns() {
  const { u, gap, pale, wheel } = back.front
  return between(u, backDoors).flatMap(([a, b]) => pairs([a, ...wheel.u.filter(t => t > a && t < b), b]).map(([p, q]) => {
    const top = topOf((p + q) / 2), raised = top > fronts.back.top
    return frontRun(decks.back, [p, q], fronts.back.s, raised ? wheel.foot : 0, top, { ...kinds_.yellow, gap: raised ? wheel.gap : gap, pale })
  }))
}
function ssRuns() {
  const { s, top } = frontOf('ss_rail'), { high_from: foot, second, u, ends, end_s, end_top } = ss.front
  const style = { ...kinds_.grey, second, low: .05, square: true }
  return [frontRun(decks.ss, u, s, foot, top, style), ...ends.map(pair => frontRun(decks.ss, pair, end_s, foot, end_top, style))]
}
const sideRuns = (deck, { doors, front: { u, mid } }, { s, top }) => between(u, doors).map(pair => frontRun(deck, pair, s, 0, top, { ...kinds_.yellow, mid }))
function doorRuns(deck, { s, top }, list, pale) {
  const { frame, low, less } = back.door
  return list.map(([a, b]) => {
    const high = (deck === decks.back ? topOf((a + b) / 2) : top) - less
    const points = line(deck, [a, b], s, 0), posts = doorPosts(...points), pitch = far(...posts)
    return { points, high, style: { low, pale, colour: 'yellow', down: 0, post: frame, bar: frame }, posts, pitch, count: Math.round(pitch / pale[0]) }
  })
}
const doors = [
  ...doorRuns(decks.back, fronts.back, backDoors, back.front.pale),
  ...doorRuns(decks.mr, fronts.mr, mr.doors, kinds_.yellow.pale),
  ...doorRuns(decks.visitor, fronts.visitor, visitor.doors, kinds_.yellow.pale)
]
const frontRuns = {
  rail_back_front: backRuns(), rail_ss_front: ssRuns(),
  rail_mr_front: sideRuns(decks.mr, mr, fronts.mr), rail_visitor_front: sideRuns(decks.visitor, visitor, fronts.visitor)
}

export const ssFront = frontRuns.rail_ss_front[0]

export function frontGrille() {
  const grid = new Mesher()
  for (const { posts, pitch, count, high, style } of [...Object.values(frontRuns).flat(), ...doors]) {
    const { pale: [, bar], colour, low, down, second = 0 } = style, top = high - down - second
    for (const [a, b] of pairs(posts)) {
      const p = toward(a, b, .5 / (count + 1)), q = toward(b, a, .5 / (count + 1))
      grid.quad(lift(p, low), lift(q, low), lift(q, top), lift(p, top), ink[colour], bar * (count + 1) / pitch, [0, 0, count, 0, count, 1, 0, 1])
    }
  }
  return { geometry: grid.geometry(), order: 1, alphaToCoverage: true, paint: `
float far = distance(vP, uEye), pixel = wide(vI.y), dx = fract(vI.y) - .5;
vec3 eye = normalize(uEye - vP);
vec2 face = normalize(eye.xy + 1e-6);
float radius = min(.5, .5 * vI.x / max(.08, abs(dot(face, vN.xy))));
float cover = max(min(dx + pixel * .5, radius) - max(dx - pixel * .5, -radius), 0.) / pixel;
cover = mix(cover, radius * 2., smoothstep(.35, .92, pixel));
if (far < .6 || cover < .04) discard;
float side = clamp(dx / radius, -1., 1.) * sign(dot(vN.xy, face));
vec3 n = vec3(face * sqrt(max(1. - side * side, 0.)) + vec2(-face.y, face.x) * side, 0.);
float joint = smoothstep(.01, .09, min(vI.z, 1. - vI.z));
float near = 1. - smoothstep(.45, 2.2, pixel / radius);
vec3 normal0 = normalize(vec3(inward(vP.xy), .5));
vec3 soft = normalize(mix(normal0, n + vec3(0., 0., .38), near * .7));
vec3 c = vC * (uFlood > .5 ? .5 : uSunCol.r > 0. ? .69 : .4);
vec3 lit = light(c, vP, soft, .95);
if (uFlood < .5) lit += c * (uBounce + uSky * .23);
lit += gloss(vP, n, eye) * (.29 * near);
gl_FragColor = vec4(grade(lit * (.75 + .25 * joint), vP), cover);` }
}

const { first, last, top, bar, gap } = corner.front
export const pipe = {
  gain: 'mix(.88, 1.03, smoothstep(.02, .28, vP.z))',
  head: `
vec4 railPaint(vec3 lit, vec3 n, vec3 v, float near) {
  if (near <= .0) return vec4(lit, 0.);
  float tip = clamp(max(vEnd.x, vEnd.y), 0., 1.);
  vec3 axis = normalize(cross(vFace, vSide)) * (vEnd.y > vEnd.x ? 1. : -1.);
  vec3 normal0 = n * sqrt(max(0., 1. - tip * tip)) + axis * tip;
  float up = smoothstep(-.16, .91, normal0.z);
  float wear = noise(vec2(vP.x * 17. + vP.y * 23., vP.z * 28.));
  vec3 sky = mix(uBounce, uSky, up);
  vec3 enamel = lit * (.84 + .14 * wear) + vC * sky * (.08 + .4 * up);
  enamel += gloss(vP, normal0, v) * .42;
  if (tip > .0) enamel += light(vec3(.135), vP, normal0, .9) * tip;
  float zinc = (1. - smoothstep(.014, .045, abs(vC.r - vC.b))) * smoothstep(.035, .1, vC.g);
  if (zinc > .0) {
    vec2 grain = vec2(dot(vP.xy, vec2(81., -65.)), vP.z * 67. + vAcross * 4.);
    float flake = noise(grain) + .5 * noise(grain * 2.7);
    vec3 coat = lit * (.77 + .18 * flake) + gloss(vP, normal0, v) * .39;
    float along = (vP.x - vP.y) * .70710678 - ${first.toFixed(3)};
    if (vP.x < -60. && vP.y < -40. && along > -.2 && along < ${(last - first + .2).toFixed(3)} && abs(vP.z - ${(top - bar / 2).toFixed(3)}) < .043) {
      float post = abs(mod(along + ${(gap / 2).toFixed(3)}, ${gap.toFixed(3)}) - ${(gap / 2).toFixed(3)});
      float seam = abs(post - .097);
      float worn = (1. - smoothstep(.018, .038, seam)) * smoothstep(.01, .81, flake) * (.54 + .46 * up);
      coat = mix(coat, coat * vec3(.99, .39, .205), worn);
      coat *= 1. - .35 * (1. - smoothstep(.0, .022, abs(post - .031))) * (1. - up);
    }
    enamel = mix(enamel, coat, zinc);
  }
  return vec4(enamel, near * (.46 + tip * .48 + zinc * .37 * (1. - tip)));
}`,
  mirror: 'railPaint(lit, n, v, near)'
}

const gateEdge = tread(decks.back, back.gate.back), gateFoot = gateEdge.floor + back.gate.foot
const signs = (mesh, deck, us, s, z, wide) => { for (const u of us) { const tall = wide * 1.3; for (const off of [-0.035, 0.035]) card(mesh, deck, [u - wide / 2, u + wide / 2], s + off, [z, z + tall], ink.white) } }

function standing(name) {
  const deck = decks[name === 'home' ? 'terrace' : 'away'], { rows: [first, last], s } = stand[name], all = []
  for (let row = first; row <= last; row++) { const { at, floor, below = 0 } = tread(deck, row); for (const [a, b] of runsOf(deck, row)) all.push({ deck, row, s: at + s, floor, below, feet: legs(line(deck, [a, b], at + s, below), kinds_.stand.gap)[0] }) }
  return all
}
const crowdRails = { home: standing('home'), visitor: standing('visitor') }
function standRail(mesh, name) {
  const { high, bars } = stand[name], { post: thick, bar } = kinds_.stand
  for (const { floor, below, feet } of crowdRails[name]) {
    for (const p of feet.slice(1, -1)) post(mesh, p, 0, floor - below + high, thick, ink.stand)
    const in_ = thick * 0.45 / far(feet[0], feet.at(-1)), [p, q] = [in_, 1 - in_].map(k => toward(feet[0], feet.at(-1), k))
    for (const h of bars) stick(mesh, lift(p, floor - below + h), lift(q, floor - below + h), bar, ink.stand)
  }
}
function endPosts(mesh, name) { for (const { floor, below, feet } of crowdRails[name]) for (const p of [feet[0], feet.at(-1)]) post(mesh, p, 0, floor - below + stand[name].high, kinds_.stand.post, ink.black) }
function gateRail(mesh, deck, [a, b], kind, { back: high, side, gap }) {
  const { front, back: s, low, high: top, thick } = gateWalls[kind], look = { gap, colour: 'silver' }
  hoop(mesh, ...line(deck, [a, b], s + thick / 2, top), high, 'pipe', look)
  for (const u of [a - thick / 2, b + thick / 2]) hoop(mesh, point(deck, u, front + 0.15, mix(low, top, 0.15 / (s - front))), point(deck, u, s, top), side, 'pipe', look)
}
const barrier = (out, { deck, s, top, u }) => {
  const { mesh } = out, { post: thick, gap, mid, bar, edge, mullion, middle } = glass
  for (const [a, b] of u) {
    const feet = legs(line(deck, [a, b], s, 0), gap)[0]
    for (const p of feet) mesh.beam(p, lift(p, top + 0.03), thick, ink.yellow, KIND.steel)
    for (const h of [0.05, ...mid]) mesh.beam(lift(feet[0], h), lift(feet.at(-1), h), bar, ink.yellow, KIND.steel)
    mesh.beam(lift(feet[0], top), lift(feet.at(-1), top), edge, ink.pale, KIND.steel)
    for (const [p, q] of pairs(legs(line(deck, [a, b], s - 0.03, 0), gap)[0])) mesh.beam(lift(toward(p, q, 0.5), 0.05), lift(toward(p, q, 0.5), mid[0]), mullion, ink.black, KIND.steel)
  }
  fence(out, line(deck, [u[0][1], u[1][0]], s, 0), 'yellow', middle.high, { gap: middle.gap })
}

export const looks = {
  rail_vis_panel: [ink.white, KIND.plain], rail_home_panel: [ink.white, KIND.plain], gate_ss_signs: [ink.sign, KIND.plain], rail_back_gate_board: [ink.yellow, KIND.plain],
  rail_vis_glass: [albedo(0x8c999c), EXTRA.pane], rail_home_glass: [ink.pane, EXTRA.pane]
}
export const pieces = {
  ...Object.fromEntries(Object.entries(frontRuns).map(([name, runs]) => [name, out => {
    for (const { points, style, high } of runs) fence(out, points, style.colour, high, { ...style, pale: null })
  }])),
  rail_front_door(out) {
    for (const { points, high, style } of doors) door(out, ...points, high, { colour: style.colour })
  },
  rail_back_gate(out) {
    const { high, gap, side } = back.gate, s = gateEdge.front, foot = gateFoot, slopeAt = v => { const [, [s0, z0], [s1, z1]] = [0, ...climb(decks.back, back.gate.rows[0], back.gate.rows[1])]; return z0 + (v - s0) * (z1 - z0) / (s1 - s0) }
    for (const [a, b] of backGates) {
      fence(out, line(decks.back, [a, b], s, foot), 'yellow', high, { gap, pale: back.front.pale })
      for (const u of [a, b]) fence(out, slope(decks.back, u, [[side.from, slopeAt(side.from)], [s, foot + high - side.high]]), 'yellow', side.high, { gap: side.gap, pale: back.front.pale })
    }
  },
  rail_back_end(out) {
    const { u, rows, high, gap, pale, low } = back.end, { low_end: near, stair } = back
    for (const at of u) fence(out, slope(decks.back, at, climb(decks.back, ...rows)), 'yellow', high, { gap, pale, low })
    for (const at of near.u) fence(out, slope(decks.back, at, near.line), 'yellow', near.high, { gap: near.gap })
    for (const at of stair.u) fence(out, slope(decks.back, at, stair.line), 'yellow', stair.high, { gap: stair.gap, pale, low })
  },
  rail_back_end_door({ mesh, bars }) {
    const { at, z: [low, high], bars: middle, eye, wire } = back.end_door, [p, q] = at.map(v => [...v, 0])
    for (const e of [p, q]) stick(mesh, lift(e, low), lift(e, high), 0.06, ink.yellow); for (const h of [low, high, ...middle]) stick(mesh, lift(p, h), lift(q, h), 0.05, ink.yellow)
    net(bars, [p, q], [low, high], { gap: eye, bar: wire }, ink.yellow)
  },
  rail_wheelchair(out) {
    const { u, s, floor, high, gap, pale } = back.wheel
    for (const at of u) fence(out, s.map(v => point(decks.back, at, v, floor)), 'yellow', high, { gap, pale })
  },
  seat_wheelchair({ mesh }) {
    const { u, floor, mark: { s, gap, wide } } = back.wheel, z = floor + FLAT, n = Math.round((u[1] - u[0]) / gap)
    mat(mesh, decks.back, u, [s[0], s[0] + wide], z, ink.white)
    for (let i = 0; i <= n; i++) { const at = mix(u[0] + wide / 2, u[1] - wide / 2, i / n); mat(mesh, decks.back, [at - wide / 2, at + wide / 2], [s[0] + wide, s[1]], z, ink.white) }
  },
  back_fence_box({ mesh }) { const { x, y, z, thick } = back.boxes, [u, wide, tall] = back.wheel.box, foot = back.front.wheel.foot; for (const v of x) can(mesh, decks.back, -v, y, z, thick); chest(mesh, decks.back, u, y, [foot, foot + tall], wide, 0.2) },
  back_fence_notes({ mesh }) { const { first, gap, wide, tall, down } = back.signs, { s } = fronts.back; for (let u = first; u < fronts.back.left; u += gap) { const z = topOf(u) - down; card(mesh, decks.back, [u - wide / 2, u + wide / 2], s + 0.03, [z - tall, z], ink.white) } },
  gate_back_signs({ mesh }) {
    const { band, z, wide, s } = back.gate.sign
    for (const [a, b] of backGates) { const mid = (a + b) / 2; card(mesh, decks.back, [a, b], s, band, ink.yellow); words(mesh, decks.back, '>', [mid - z[1] + z[0], mid], s - 0.01, z, ink.green, { glow: true }); card(mesh, decks.back, [mid, mid + wide / 2], s - 0.01, z, ink.green); card(mesh, decks.back, [mid - wide / 2, mid - z[1] + z[0]], s - 0.01, z, ink.green) }
  },
  rail_ss_row10({ mesh }) { const { s, foot, top } = ss.row10; for (const [a, b] of runsOf(decks.ss, 10)) hoop(mesh, ...line(decks.ss, [a, b], s, foot), top - foot, 'pipe') },
  rail_ss_row11({ mesh }) { const { s, foot, top } = ss.row11; for (const [a, b] of runsOf(decks.ss, 11)) hoop(mesh, ...line(decks.ss, [a, b], s, foot), top - foot, 'pipe') },
  rail_ss_end(out) {
    const { u, high, split } = ss.end, all = climb(decks.ss, 1, 20), k = all.findIndex(([s]) => s > split), [[s0, z0], [s1, z1]] = [all[k - 1], all[k]], cut = [split, mix(z0, z1, (split - s0) / (s1 - s0))]
    for (const at of u) { fence(out, slope(decks.ss, at, [[ss.front.end_s, all[0][1]], cut]), 'grey', high); fence(out, slope(decks.ss, at, [cut, ...all.slice(k)]), 'pale', high) }
  },
  rail_press_back({ mesh }) {
    const { s, high, rows, chain } = ss.press, z = tread(decks.ss, 20).floor, runs = runsOf(decks.ss, rows), at = (u, up) => point(decks.ss, u, s, z + up)
    for (const [a, b] of runs) hoop(mesh, at(a, 0), at(b, 0), high, 'pipe')
    for (const [[, a], [b]] of pairs(runs)) { const drop = t => at(mix(a, b, t), high - 0.15 - chain * 4 * t * (1 - t)); for (const [t0, t1] of pairs([0, 0.25, 0.5, 0.75, 1])) stick(mesh, drop(t0), drop(t1), 0.012, ink.grey) }
  },
  gate_ss_doors(out) { const { s, foot, high, wide } = ss.doors; for (const [, b] of ss.signs.u) door(out, point(decks.ss, b - wide, s, foot), point(decks.ss, b, s, foot), high, kinds_.yellow) },
  gate_ss_sign_trim({ mesh }) { const { u, s, red, band, round } = ss.signs; for (const [a, b] of u) { card(mesh, decks.ss, [a, a + round], s - 0.01, red, ink.white); card(mesh, decks.ss, [a, b], s, band, ink.amber) } },
  rail_mr_lower_end(out) { const { u, rows, high, gap } = mr.low_end; for (const at of u) fence(out, slope(decks.mr, at, [[fronts.mr.s, tread(decks.mr, 1).floor], ...climb(decks.mr, ...rows)]), 'yellow', high, { gap }) },
  rail_mr_row15({ mesh }) { const { s } = mr.row15, foot = frontOf('mr_wall').top, { top } = frontOf('mr_wall_rail'); for (const [a, b] of runsOf(decks.mr, 16)) hoop(mesh, ...line(decks.mr, [a, b], s, foot), top - foot, 'pipe', { gap: mr.row15.gap, colour: 'silver' }) },
  rail_mr_row22({ mesh }) { const { s, row, top, gap, bar } = mr.row22, foot = tread(decks.mr, row).floor; for (const [a, b] of runsOf(decks.mr, row)) hoop(mesh, ...line(decks.mr, [a, b], s, foot), top - foot, 'pipe', { gap, bar, colour: 'silver' }) },
  rail_mr_gate({ mesh }) { const { rows, ...rail } = mr.gate; for (const pair of mouths(decks.mr, ...rows)) gateRail(mesh, decks.mr, pair, 'mr', rail) },
  rail_mr_upper_end(out) { const { u, rows, high } = mr.high_end; for (const at of u) fence(out, slope(decks.mr, at, climb(decks.mr, ...rows)), 'silver', high) },
  rail_visitor_end(out) {
    const { u, rows, high, gap } = visitor.end, { side } = visitor, deck = decks.visitor, all = climb(deck, ...rows), at = v => { const k = Math.max(1, all.findIndex(([s]) => s >= v)), [[s0, z0], [s1, z1]] = [all[k - 1], all[k]]; return z0 + (v - s0) * (z1 - z0) / (s1 - s0) }
    fence(out, slope(deck, u, all), 'yellow', high, { gap }); fence(out, slope(deck, side.u, side.s.map(v => [v, at(v)])), 'yellow', side.high, { gap: side.gap })
    const { tall } = side, tall0 = line(deck, tall.u, tall.s, 0); fence(out, tall0, 'yellow', tall.top, { gap: tall.gap, pale: null })
    fence(out, side.inner.s.map(v => point(deck, side.inner.u, v, side.inner.foot)), 'silver', side.inner.high)
  },
  vd_extinguishers({ mesh }) { const { u, s, z } = visitor.extinguishers; for (const at of u) can(mesh, decks.visitor, at, s, z, visitorCanWidth) },
  rail_extinguisher({ mesh }) { const a = mr.extinguisher, b = ss.extinguisher; chest(mesh, decks.mr, a.u, a.s, a.z, a.wide, 0.2); chest(mesh, decks.ss, b.u, b.s, b.z, b.wide, 0.2) },
  rail_sign({ mesh }) { signs(mesh, decks.mr, mr.signs, fronts.mr.s, fronts.mr.top - 0.48, 0.27); signs(mesh, decks.visitor, visitor.signs, fronts.visitor.s, fronts.visitor.top - 0.48, 0.27) },
  rail_sunrise_front(out) {
    const { s, top } = frontOf('sunrise_rail'), foot = frontOf('sunrise_edge').top, { gap, under, bar } = sunrise.front
    fence(out, line(decks.sunrise, sunrise.end.u, s, foot), 'silver', top - foot, { gap, bar, pale: null, low: null, under })
  },
  rail_sunrise_row8({ mesh }) {
    const { s, top } = frontOf('sunrise_rail_8'), foot = tread(decks.sunrise, 8).floor, { gap, side: [run, fall] } = sunrise.row8, deck = decks.sunrise
    for (const [a, b] of runsOf(deck, 8)) { hoop(mesh, ...line(deck, [a, b], s, foot), top - foot, 'pipe', { gap, colour: 'silver' }); for (const u of [a, b]) { stick(mesh, point(deck, u, s, top - 0.03), point(deck, u, s - run, top - 0.03 - fall), 0.045, ink.silver); post(mesh, point(deck, u, s - run, tread(deck, 7).floor), 0, top - 0.03 - fall - tread(deck, 7).floor + 0.02, 0.045, ink.silver) } }
  },
  rail_sunrise_gate({ mesh }) { const deck = decks.sunrise; for (const [[, a], [b]] of pairs(runsOf(deck, gateWalls.sunrise.rows[0]))) if (b - a > 2) gateRail(mesh, deck, [a, b], 'sunrise', sunrise.gate) },
  rail_sunrise_end(out) {
    const { u, rows, high, flat, foot } = sunrise.end, deck = decks.sunrise, { s, top } = frontOf('sunrise_rail'), { bar } = sunrise.front
    for (const at of u) {
      fence(out, slope(deck, at, [...flat.map(d => [d, foot]), ...climb(deck, ...rows).slice(1)]), 'silver', high)
      for (const z of [top - bar / 2, foot]) stick(out.mesh, point(deck, at, s, z), point(deck, at, flat[0], z), bar, ink.silver)
    }
  },
  sun_exit_signs({ mesh }) {
    const { u, x, exit, small, box, wide } = sunrise.signs, deck = decks.sunrise
    for (const at of u) { const facing = (w, z, colour, off = 0) => card(mesh, deck, [at - w / 2, at + w / 2], -x - off, z, colour), half = wide[0] / 2; letters(mesh, '>', [point(deck, at - half, -x, exit[0]), point(deck, at + half, -x, exit[0]), point(deck, at + half, -x, exit[1]), point(deck, at - half, -x, exit[1])], ink.green, { glow: true }); facing(wide[1], small, ink.white); chest(mesh, deck, at, -x - 0.08, box, wide[2], 0.18) }
  },
  step_tactile({ mesh }) { const { s, u: [inner, outer], floor } = sunrise.tactile, deck = decks.sunrise; for (const [[, a], [b]] of pairs(runsOf(deck, 8))) if (b - a > 2) { mat(mesh, deck, [b + inner, b + outer], s, floor + FLAT, ink.tactile); mat(mesh, deck, [a - outer, a - inner], s, floor + FLAT, ink.tactile) } },
  step_number_plate({ mesh }) {
    const { wide, deep } = plates, put = (deck, runs, s, z, text) => { for (const [[, a], [b]] of pairs(runs)) if (b - a < 2) { const u = (a + b) / 2; letters(mesh, text, [point(deck, u + wide / 2, s - deep / 2, z), point(deck, u - wide / 2, s - deep / 2, z), point(deck, u - wide / 2, s + deep / 2, z), point(deck, u + wide / 2, s + deep / 2, z)], ink.tactile, { dark: true }) } }
    put(decks.ss, runsOf(decks.ss, plates.ss.row), plates.ss.s, plates.ss.z + FLAT, '11'); put(decks.mr, runsOf(decks.mr, plates.mr.row), plates.mr.s, mr.plate + FLAT, '23')
    for (const row of plates.back) { const { front, floor } = tread(decks.back, row); put(decks.back, runsOf(decks.back, row), front + 0.12, floor + FLAT, `${row}`) }
    const { row, s: [s0, s1], z, wide: small } = plates.seat, on = (u, s) => point(decks.back, u, s, z + FLAT)
    for (const { number, u } of seatsOf(decks.back, row)) letters(mesh, `${number}`, [on(u + small / 2, s0), on(u - small / 2, s0), on(u - small / 2, s1), on(u + small / 2, s1)], ink.tactile, { dark: true })
  },
  rail_corner_front(out) {
    const { front: [p, q], landing: [, [far0]], lip, floor, kerb } = bay, { front: { top, bar, first, last, ...look }, panel: { s, high, ...gate } } = corner, half = kerb / 2 * Math.SQRT1_2, across = ([x, y]) => (x - y) * Math.SQRT1_2, at = u => [...toward(p, q, (u - across(p)) / (across(q) - across(p))).map(v => v - half), lip]
    fence(out, [at(first), at(last), at(across(q))], 'silver', top - lip, { ...look, bar, post: bar })
    fence(out, [[far0, p[1], floor], point(decks.corner, bay.edge[0], s, floor)], 'silver', high, { ...look, bar, post: bar, ...gate })
  },
  rail_corner_side(out) { const { rows, from, high } = corner.side, deck = decks.corner, all = climb(deck, ...rows); bay.edge.forEach((u, i) => fence(out, slope(deck, u, [[from[i], bay.floor], ...all]), 'silver', high)) },
  rail_corner_stair(out) { const { steps, deep, wide, z } = bay.stair, s = -(bay.front[1][0] + bay.front[1][1]) * Math.SQRT1_2; for (const u of [bay.edge[1] - wide, bay.edge[1]]) fence(out, slope(decks.corner, u, [[s, bay.floor], [s - steps * deep, z]]), 'silver', corner.stair.high) },
  stand_home_rail(out) {
    const deck = decks.terrace, look = { colour: 'stand' }, { edge, ends, end, rear, side } = stand.home, { side7, down8 } = stadium.shell.stands.terrace_end
    standRail(out.mesh, 'home'); endPosts(out.mesh, 'home'); fence(out, line(deck, edge.u, edge.s, tread(deck, edge.row).floor), 'yellow', edge.high, look)
    for (const [u, ...rows] of ends) fence(out, slope(deck, u, climb(deck, ...rows)), 'yellow', end, look)
    { const [, , s0, s1, z] = down8; fence(out, slope(deck, down8[0], [[mix(s1, s0, 0.62), 0], [s1, z]]), 'yellow', end, look) }
    fence(out, line(deck, rear.u, rear.s, tread(deck, rear.row).floor), 'yellow', rear.high, look)
    for (const s of side7.s) fence(out, side7.u.map((u, i) => point(deck, u, s, side7.z[i])), 'yellow', side.high, { ...look, gap: side.gap })
  },
  stand_vis_rail({ mesh }) { standRail(mesh, 'visitor') },
  stand_vis_end_post({ mesh }) { endPosts(mesh, 'visitor') },
  stand_vis_tag({ mesh }) {
    const { wide, tall } = stand.tag, [up] = stand.visitor.bars, deck = decks.away
    for (let row = stand.visitor.rows[0]; row <= stand.visitor.rows[1]; row++) { const { at, floor } = tread(deck, row), z = floor + up; for (const { number, u } of seatsOf(deck, row)) words(mesh, deck, `${row}-${number}`, [u - wide / 2, u + wide / 2], at + stand.visitor.s + kinds_.stand.bar / 2 + 0.004, [z - tall / 2, z + tall / 2], ink.white, { dark: true }) }
  },
  rail_vis_frame(out) { barrier(out, panes.visitor) },
  rail_home_frame(out) { barrier(out, panes.home) },
  away_front_fence(out) {
    const { s, deck } = panes.visitor, { side, side_main: far_, thin: { u, top: high, gap, post: thick, bar, rails: [up, low], panel } } = glass, all = climb(deck, ...side.rows)
    fence(out, line(deck, u, s, 0), 'yellow', high, { gap, post: thick, bar, down: 0.02, mid: up, low, pale: null })
    fence(out, panel.at.map(([u, s]) => point(deck, u, s, 0)), 'yellow', panel.high)
    fence(out, slope(deck, side.u, all), 'yellow', side.high, { gap: side.gap }); fence(out, slope(deck, far_.u, climb(deck, ...far_.rows)), 'yellow', far_.high, { gap: far_.gap, mid: far_.mid, low: null, pale: null })
  }
}
export const kinds = ''
const shadows = [...frontRuns.rail_back_front, ...frontRuns.rail_mr_front, ...frontRuns.rail_visitor_front, ...doors].map(({ posts, pitch, count, high, style }) => {
  const [[x, y, z]] = posts, end = posts.at(-1)[0]
  return {
    back: y > 0,
    span: [Math.min(x, end), Math.max(x, end), pitch, pitch / (count + 1)],
    level: [z, z + style.low, z + high - style.down, style.mid ?? -1],
    radius: [style.post / 2, style.bar / 2, style.pale[1] / 2, style.down]
  }
}).sort((a, b) => b.back - a.back || a.span[0] - b.span[0])
const backCount = shadows.filter(s => s.back).length
const vectors = key => shadows.map(r => `vec4(${r[key].map(v => v.toFixed(6))})`).join(', ')
const caseShadows = (deck, us, s, [, top], width) => us.map(u => {
  const xyz = point(deck, u, s, top).map(v => v.toFixed(3))
  return `railCase(p - vec3(${xyz}), ${width / 2}, exposure);`
}).join('\n')
export const head = `
const vec4 RAIL_SPAN[${shadows.length}] = vec4[${shadows.length}](${vectors('span')});
const vec4 RAIL_LEVEL[${shadows.length}] = vec4[${shadows.length}](${vectors('level')});
const vec4 RAIL_RADII[${shadows.length}] = vec4[${shadows.length}](${vectors('radius')});
int railAt(float x, bool back) {
  int a = back ? 0 : ${backCount}, b = back ? ${backCount} : ${shadows.length};
  for (int i = 0; i < ${Math.ceil(Math.log2(shadows.length + 1))}; i++) {
    if (a >= b) break;
    int m = (a + b) / 2;
    vec2 span = RAIL_SPAN[m].xy;
    if (x < span.x) b = m;
    else if (x > span.y) a = m + 1;
    else return m;
  }
  return -1;
}
float railGap(float u, float pitch) { return abs(fract(u / pitch + .5) - .5) * pitch; }
float railCover(float gap, float radius, float blur) { return clamp(min(gap + blur, radius) - max(gap - blur, -radius), 0., 2. * blur) / (2. * blur); }
void railCase(vec3 delta, float radius, inout float exposure) {
  if (abs(delta.x) > 2. || delta.z >= 0.) return;
  exposure *= .48 + .52 * smoothstep(radius * .7, radius + .14, length(delta.xy));
  if (uSunCol.r <= 0.) return;
  vec2 end = uSun.xy * min(0., delta.z + .5 * radius) / max(.06, uSun.z);
  float t = clamp(dot(delta.xy, end) / max(.0001, dot(end, end)), 0., 1.);
  float blur = .014 + .026 * t;
  float shadow = 1. - smoothstep(radius - blur, radius + blur, length(delta.xy - t * end));
  sunny *= 1. - .9 * shadow * (1. - smoothstep(1.4, 2., length(delta.xy)));
}
void railLight(vec3 p, float far, inout float exposure) {
  if (far > 32. || p.z > 1.42) return;
  bool back = p.y > 0.;
  float dy = (back ? ${fronts.back.s} : p.x < 0. ? ${-fronts.mr.s} : ${-fronts.visitor.s}) - p.y;
  if (abs(dy) > 1.9) return;
  if (back) {
    ${caseShadows(decks.back, back.boxes.x.map(x => -x), back.boxes.y, back.boxes.z, back.boxes.thick)}
  } else if (p.x > 0.) {
    ${caseShadows(decks.visitor, visitor.extinguishers.u, visitor.extinguishers.s, visitor.extinguishers.z, visitorCanWidth)}
  }
  if (abs(dy) < .16) {
    int i = railAt(p.x, back);
    if (i >= 0 && p.z >= RAIL_LEVEL[i].x - .02) {
      vec4 run = RAIL_SPAN[i];
      float foot = length(vec2(dy, railGap(p.x - run.x, run.z)));
      exposure *= .56 + .44 * smoothstep(.02, .16, foot);
    }
  }
  if (abs(uSun.y) < .04 || uSunCol.r <= .0) return;
  float t = dy / uSun.y;
  if (t <= .035) return;
  vec2 hit = p.xz + t * uSun.xz;
  int i = railAt(hit.x, back);
  if (i < 0) return;
  vec4 level = RAIL_LEVEL[i], r = RAIL_RADII[i], run = RAIL_SPAN[i];
  if (hit.y < level.x || hit.y > level.z + r.w) return;
  float blur = .005 + far * .00072;
  float post = railCover(railGap(hit.x - run.x, run.z), r.x, blur);
  float bar = min(abs(hit.y - level.z), min(abs(hit.y - level.w), abs(hit.y - level.y)));
  float shade = max(post, railCover(bar, r.y, blur));
  if (hit.y > level.y && hit.y < level.z) shade = max(shade, railCover(railGap(hit.x - run.x, run.w), r.z, blur));
  sunny *= 1. - .86 * shade * (1. - smoothstep(16., 32., far));
}`
