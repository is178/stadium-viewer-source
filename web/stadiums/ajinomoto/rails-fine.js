import { d, edgeOf, floorOf, lap, metresAt, stadium } from './geometry.js'
import { deckBlocks, dividers } from './lower.js'
import { columns, point, shift } from './pen.js'
import { light } from './rails.js'
import { light as stands } from './stands.js'
import { aim, arms, box, chair, fence, heading, ink, jointed, joints, lift, pipe, reach, S, spots, step, stick, straights, unit, wayAt } from './rails-tools.js'
import { backRail, chairs, frontRail, signs } from './rails-wheel.js'
import { notch, slot, split, turned } from './steps.js'
import { crossFloor, mouths, rearBack, rearFloor, rearFront, roomGaps, screenGaps, upperLanes } from './upper.js'
import { cuts, gates, gateThick, wings } from './wings.js'
import { KIND } from '../../src/detail/mesh.js'
import { grille } from '../../src/detail/rails.js'
import { PITCH } from '../../src/field.js'
import { pairs } from '../../src/pen.js'
import { albedo } from '../../src/detail/shade.js'

const { front: F, bay: Y, upper: U, wing: W } = S
const tab = (mesh, [thick, deep, high, up]) => (p, way) => {
  const at = (m, inward, z) => step(p, way, m, inward, z), half = thick / 2, [low, top] = [up - high / 2, up + high / 2], face = (...spots) => mesh.quad(...spots.map(v => at(...v)), ink.bolt, KIND.steel)
  face([half, 0, low], [half, deep, low], [half, deep, top], [half, 0, top]); face([-half, deep, low], [-half, 0, low], [-half, 0, top], [-half, deep, top]); face([-half, 0, top], [half, 0, top], [half, deep, top], [-half, deep, top])
  for (const z of [up - high / 4, up + high / 4]) stick(mesh, at(-0.034, 0, z), at(0.034, 0, z), 0.018, ink.bolt)
}
const frontRun = (mesh, line, look) => fence(mesh, line, { bars: F.bars, foot: F.foot, extra: tab(mesh, F.tab), ...look }, ink.steel)

const cornerCuts = cuts.rails.map(line => notch(line)), [south, north] = Y.ends
const back = s => { const [low, high] = [stadium.aisles.B.at(-1), stadium.aisles.B[0]].map(turned); return low < high ? s > low && s < high : s > low || s < high }
function lowerFront({ mesh }) {
  const out = 0.12, [[top, wide], [second]] = F.bars
  for (const { low: [from], high: [to] } of split([F.far, F.far + 1e-3], [...cornerCuts, slot(south[0][0], north[0][0], -9, 9)])) {
    const atBay = s => [south, north].some(([[end]]) => Math.abs(turned(end) - s) < 0.1), ends = [atBay(from) ? from : shift(from, out, 0), atBay(to) ? to : shift(to, -out, 0)], far = F.far + (back(from) ? F.back_out : 0)
    const inner = joints.filter(s => s > ends[0] && s < ends[1]), more = [[inner[0], ends[0]], [inner.at(-1), ends[1]]].filter(([s, end]) => !atBay(end) && Math.abs(end - s) > F.corner_joint[0]).map(([s, end]) => shift(s, Math.sign(end - s) * F.corner_joint[1], 0))
    for (const { line, joint } of straights(...ends, far, d.lower_wall_top, { more })) {
      const free = joint.map((on, i) => !on && !atBay([from, to][i]))
      frontRun(mesh, line, { ...jointed(joint, 0), open: joint, seam: joint.every(Boolean), inset: joint.map((on, i) => on ? S.post.pair / 2 : free[i] ? 0.6 : 0.3), cuts: joint.map((on, i) => on ? S.post.cut / 2 : free[i] ? 0.05 : 0) })
      free.forEach((on, i) => {
        if (!on) return
        const p = line[i], way = heading(...line).map(v => i ? v : -v), at = (m, up) => step(p, way, m, 0, up)
        pipe(mesh, [at(-0.06, top), at(0.04, top), at(0.04, second), at(-0.06, second)], wide * 0.75, ink.steel, 0.07)
      })
    }
  }
}
function centreFront({ mesh }) {
  const low = d.lower_wall_top, heights = [low, low, Y.top], [a, b] = Y.ends.map(end => end.map(([s, far], i) => point(s, far, heights[i])))
  frontRun(mesh, a, { inset: [0.35, 0.3] }); frontRun(mesh, b.reverse(), { inset: [0.3, 0.35] })
  for (const { line, joint } of straights(south[2][0], north[2][0], Y.far, Y.top)) frontRun(mesh, line, { ...jointed(joint, 0.15), open: joint, seam: joint.every(Boolean) })
}
function upperFront({ mesh }) {
  const [back, up, wide] = U.top, [[head]] = U.bars, [along, deep, high, middle] = U.bracket, turn = head - U.bars[0][1] * 0.3, run = far => straights(columns[0], columns[0] + lap, far, d.upper_wall_top, { closed: true })
  for (const { line, joint } of run(U.far)) fence(mesh, line, {
    ...jointed(joint), bars: U.bars, split: true, open: joint, foot: U.foot, gap: U.gap,
    extra(p, way) { arms(mesh, p, way, turn, [back, up - wide * 0.7], U.arm, ink.arm); box(mesh, step(p, way, 0, S.post.plate[2] / 2 + deep / 2, middle), way, [along, deep, high], ink.clamp) }
  }, ink.gold)
  for (const { line, joint } of run(U.far + back)) fence(mesh, line, { ...jointed(joint), bars: [[up, wide]], open: joint, seam: true, gap: U.gap, legs: false }, ink.gold)
}

const borders = ['M', 'S', 'B', 'N'].map(area => turned(stadium.aisles[area][0])), lanes = upperLanes.filter(({ s }) => !borders.some(b => Math.abs(b - s) < 0.05))
function poles({ mesh }) {
  const { far, top, loop: [wide, long], wide: thick, sleeve: [high, sleeve] } = S.pole, z = d.upper_floor
  for (const { s } of lanes) {
    const at = (back, up) => point(s, far + back, z + up)
    stick(mesh, at(0, 0), at(0, high), sleeve, ink.leg); pipe(mesh, [at(0, high), at(0, top), at(wide, top), at(wide, top - long), at(0.01, top - long)], thick, ink.leg, wide / 2 - 0.001)
  }
}
function sideBlocks({ mesh }) {
  const { far: [f0, f1], wide: [w0, w1], top } = S.blocks, far = (f0 + f1) / 2, z = (crossFloor + top) / 2
  for (const { s } of lanes) for (const way of [-1, 1]) box(mesh, point(shift(s, way * (w0 + w1) / 2, far), far, z), wayAt(s), [w1 - w0, f1 - f0, top - crossFloor], ink.low)
}
const { mouth } = stadium.upper, M = S.mouth
function mouthRails({ mesh }) {
  const half = mouth.inner / 2 + mouth.wall - 0.05, far = mouth.back + mouth.wall / 2
  for (const { s } of mouths) fence(mesh, [-half, half].map(m => point(shift(s, m, far), far, mouth.top)), { bars: M.bars, leg: M.bars[1][1], gap: M.post, inset: [0.05, 0.05] }, ink.dark)
}
const eight = [[0.25, 0.54], [0.04, 0.7], [0.04, 0.86], [0.25, 1], [0.75, 1], [0.96, 0.86], [0.96, 0.7], [0.75, 0.54], [0.25, 0.54], [0, 0.36], [0, 0.16], [0.22, 0], [0.78, 0], [1, 0.16], [1, 0.36], [0.75, 0.54]]
const six = [[0.92, 0.88], [0.72, 1], [0.28, 1], [0, 0.72], [0, 0.18], [0.22, 0], [0.78, 0], [1, 0.18], [1, 0.42], [0.78, 0.58], [0.22, 0.58], [0, 0.42]]
const GLYPHS = {
  M: [[0, 0], [0, 1], [0.5, 0.3], [1, 1], [1, 0]], N: [[0, 0], [0, 1], [1, 0], [1, 1]], S: [[1, 0.84], [0.78, 1], [0.22, 1], [0, 0.8], [0.12, 0.58], [0.88, 0.44], [1, 0.2], [0.78, 0], [0.22, 0], [0, 0.16]],
  B: [[0, 0.54], [0.72, 0.54], [0.94, 0.68], [0.94, 0.86], [0.72, 1], [0, 1], [0, 0], [0.76, 0], [1, 0.16], [1, 0.4], [0.72, 0.54]],
  0: [[0.22, 0], [0.78, 0], [1, 0.2], [1, 0.8], [0.78, 1], [0.22, 1], [0, 0.8], [0, 0.2], [0.22, 0]], 1: [[0.2, 0.78], [0.55, 1], [0.55, 0]], 2: [[0, 0.8], [0.22, 1], [0.78, 1], [1, 0.8], [1, 0.62], [0, 0], [1, 0]],
  3: [[0, 0.84], [0.22, 1], [0.78, 1], [0.96, 0.84], [0.96, 0.68], [0.7, 0.54], [1, 0.38], [1, 0.18], [0.78, 0], [0.22, 0], [0, 0.16]], 4: [[0.75, 0], [0.75, 1], [0, 0.28], [1, 0.28]], 5: [[0.92, 1], [0.1, 1], [0.04, 0.54], [0.74, 0.6], [1, 0.42], [1, 0.18], [0.78, 0], [0.22, 0], [0, 0.14]],
  6: six, 7: [[0, 1], [1, 1], [0.35, 0]], 8: eight, 9: six.map(([x, y]) => [1 - x, 1 - y])
}
function mouthSigns({ mesh }) {
  const { wide, high, middle, stroke, colours } = M.sign, far = mouth.back - 0.012, inks = Object.fromEntries(Object.entries(colours).map(([area, hex]) => [area, albedo(parseInt(hex.slice(1), 16))]))
  const letter = wide * 0.34, digit = wide * 0.2, places = [[0, letter], [wide * 0.54, digit], [wide * 0.8, digit]]
  for (const { code, s } of mouths) [...code].forEach((glyph, i) => {
    const alone = code.length === 2 && i ? wide * 0.13 : 0, [from, across] = places[i], spot = ([x, y]) => [from + alone - wide / 2 + x * across, y * high]
    for (const [p, q] of pairs(GLYPHS[glyph])) {
      const [[x0, y0], [x1, y1]] = [spot(p), spot(q)], long = Math.hypot(x1 - x0, y1 - y0), [a, b] = [(x1 - x0) / long * stroke / 2, (y1 - y0) / long * stroke / 2], put = (x, y) => point(shift(s, x, far), far, middle - high / 2 + y)
      mesh.quad(put(x0 - a * 0.7 + b, y0 - b * 0.7 - a), put(x1 + a * 0.7 + b, y1 + b * 0.7 - a), put(x1 + a * 0.7 - b, y1 + b * 0.7 + a), put(x0 - a * 0.7 - b, y0 - b * 0.7 + a), inks[code[0]], KIND.plain)
    }
  })
}
const rearGaps = [...roomGaps, ...screenGaps]
const rear = (far, { bars: rows }, cuts) => ({ bars }) => {
  const [[top, wide]] = rows, [, [second, thin]] = rows, gap = second - rows[2][0], flat = (p, q, low, high, middle, code) => {
    const long = Math.hypot(...q.map((v, i) => v - p[i])), at = ([x, y, z], up) => [x, y, z + up], off = gap / 2 - middle
    bars.quad(at(q, low), at(q, high), at(p, high), at(p, low), ink.dark, code, [low + off, long, high + off, long, high + off, 0, low + off, 0])
  }
  for (const { low: [from], high: [to], lane } of split([far, far + 0.01], rearGaps, cuts)) if (!lane) for (const { line } of straights(from, to, far, rearFloor)) {
    grille(bars, line, [0, top], { gap: 0.99, bar: 0, post: S.rear.gap, width: wide }, ink.dark)
    for (const [p, q] of pairs(line)) { flat(p, q, 0.05, second + 0.05, second, Math.round(gap * 100) + 100 * Math.round(thin * 1000)); flat(p, q, top - 0.05, top + 0.05, top, Math.round(gap * 100) + 100 * Math.round(wide * 1000)) }
  }
}
function partitionChairs({ mesh }) {
  const { far, chairs: count, inset } = S.partition, colours = { seat: ink.seat, back: ink.back, leg: ink.leg }
  for (const [from, to] of stadium.shell.rooms.cabins.s) { const line = [shift(from, inset, far), shift(to, -inset, far)].map(s => point(s, far, floorOf(2, 20))); for (const { p, way } of spots(line, reach(...line) / (count - 1))) chair(mesh, p, way, S.chair, colours) }
}

const decks = deckBlocks.map(({ low, high, ends: [a, b] }) => [shift(low, a, S.deck.far), shift(high, -b, S.deck.far)])
function deckRail({ mesh }) { for (const [from, to] of decks) for (const { line } of straights(from, to, S.deck.far, d.concourse_floor)) fence(mesh, line, { bars: S.deck.bars, leg: S.deck.wide, gap: S.deck.post, inset: [0.02, 0.02] }, ink.dark) }
function deckChairs({ mesh }) {
  const { far, at } = S.deck.chairs, colours = { seat: ink.seat, back: ink.back, leg: ink.leg }
  for (const [from, to] of decks) { const middle = shift((from + to) / 2, 0, far), half = (metresAt(to, far) - metresAt(from, far)) / 2; for (const m of at) if (Math.abs(m) < half - 0.4) { const s = shift(middle, m, far); chair(mesh, point(s, far, d.concourse_floor), wayAt(s), S.chair, colours, false) } }
}
function dividerRails({ mesh }) {
  const { high, wide, post } = S.divider, spot = (s, k) => point(s, edgeOf(1, k), floorOf(1, k) + 0.8)
  for (const s of dividers) fence(mesh, [spot(s, 13), spot(s, 24)], { bars: [[high, wide]], leg: wide * 0.8, gap: post, inset: [0.15, 0.15] }, ink.dark)
}

const insideOf = ({ thick }) => thick + W.depth, joint = wing => wing.meet(insideOf(wing), gateThick + W.depth)
const cornerRun = (mesh, line, inset, turn) => fence(mesh, line, { bars: F.bars, foot: F.foot, gap: W.gap, inset, turn }, ink.steel)
const wingLine = ({ main, wall }, wing) => { const depth = insideOf(wing), [from, to] = [joint(wing), wing.reach(depth, F.far)]; return [from, ...wing.bends.filter(u => u > from + 0.2 && u < to - 0.05), to].map((u, i) => { const { x, y } = wing.spot(u, depth); return [x, y, i || main ? wing.level(u) : wall + 0.03] }) }
const gateLine = ({ sides, wall }) => sides.map(wing => { const { x, y } = wing.spot(joint(wing), insideOf(wing)); return [x, y, wall + 0.03] })
const elbow = (gate, wing) => { if (gate.main) return; const here = gate.sides.indexOf(wing), ends = gateLine(gate), [a, b] = [aim(ends[1 - here], ends[here]), aim(...wingLine(gate, wing))]; return unit(a.map((v, i) => v + b[i])) }
function wingRails({ mesh }) { for (const gate of gates) for (const wing of gate.sides) cornerRun(mesh, wingLine(gate, wing), [0.5, 0.12], [elbow(gate, wing)]) }
function gateRails({ mesh }) { for (const gate of gates) cornerRun(mesh, gateLine(gate), [0.5, 0.5], gate.sides.map((wing, end) => elbow(gate, wing)?.map(v => end ? v : -v))) }
function hollowFences({ mesh, bars }) {
  const { depth, high, gap, bar, post, width } = S.low_fence
  for (const { post: shaft, heel, spot } of wings.filter(({ ends }) => !ends)) {
    const line = [shaft?.[1] ?? 1.2, heel].map(u => { const { x, y } = spot(u, depth); return [x, y, 0] })
    grille(bars, line, [0.05, high], { gap, bar, post, width }, ink.fence); for (const up of [0.08, high]) pipe(mesh, line.map(p => lift(p, up)), 0.04, ink.fence)
  }
}

const wall = albedo(stands.main_wheel_back_wall, 0.7)
export const head = `
const vec3 WHEEL_WALL = vec3(${[16, 8, 0].map(k => (((wall >> k & 255) / 255) ** 2.2).toFixed(3))});
bool cornerFlag(vec3 p) { return p.z < 1.6 && abs(abs(p.x) - ${(PITCH.length / 2).toFixed(1)}) < .5 && abs(abs(p.y) - ${(PITCH.width / 2).toFixed(1)}) < .1; }
bool wheelDeck(vec3 p) { return p.y < -50. && p.z > ${(stadium.wheel.floor + 0.05).toFixed(2)} && p.z < ${(floorOf(1, 16) + 1.3).toFixed(2)} && ringOf(p.xy) < ${edgeOf(1, 17).toFixed(2)}; }`
export const looks = { press_desks: [albedo(0xd0d3da, 1.9), KIND.plain], 'press_desks:front': [albedo(0xd1d7dc, 1.28), KIND.plain], 'press_desks:end': [albedo(0x1c1d22, 0.9), KIND.plain] }
export const kinds = `if (kind == ${KIND.steel}) { if (far < .45) discard; float day = step(.01, uSunCol.r), lit = day * sunlit(vP); shade = .95; if (uFlood > .5) c *= mix(.55, .34, smoothstep(8., 40., far)); else { c *= mix(vec3(.34), mix(vec3(.46, .52, .6) * mix(2., 1., smoothstep(5., 20., far)) * mix(1., .36, smoothstep(22., 45., far)), vec3(.85, .73, .59), lit), day); add = c * (uBounce * 1.1 + uSky * .22 + uSunCol * mix(.025, .2, smoothstep(30., 90., far)) * lit); float near = day * smoothstep(24., 8., far); if (day > 0. && darkPaint(vC)) { add = matte(vC, vP, n) * mix(1.4, .3, max(-dot(n.xy, inward(vP.xy)), 0.)); c *= 0.; } else if (near > 0.) { Around a = around(vP); float seat = max(-dot(n.xy, inward(vP.xy)), 0.), close = smoothstep(11., 3., far); vec3 wide = mix(vec3(1.), mix(.45, 1.15, smoothstep(-.6, .5, dot(n.xy, normalize(uSun.xy)))) * mix(vec3(1.), vec3(.52, .5, .42), close), a.sun), thin = mix(vec3(mix(.45, .16, close)), mix(vec3(.6), vec3(.62, .53, .45), close), a.sun); vec3 seen = scenery(vP, reflect(normalize(vP - uEye), n), a) * mix(wide, thin, seat) + light(vec3(mix(.13, .045, close)), vP, n, .95) * (1. - seat) * (1. - a.sun); if (a.upper > 0.) seen *= mix(vec3(.3, .185, .13), vec3(.55, .45, .35), smoothstep(.2, .7, n.z)) * mix(3., 1., clothOf(vP.xy, 8.)); add = mix(add, vC * 8.1 * seen * (dot(vN, uEye - vP) < 0. ? a.upper > 0. ? .8 : .3 : 1.), near); c *= 1. - near; } } if (wheelDeck(vP)) { float k = .8 * smoothstep(40., 110., far); c = mix(c, WHEEL_WALL, k); add *= 1. - k; } }
else if (kind == ${KIND.plain} && wheelDeck(vP)) { c = mix(c, WHEEL_WALL, .6 * smoothstep(40., 110., far)); }
else if (kind == ${KIND.plain} && cornerFlag(vP)) { add = c * uSunCol * .32 * sunlit(vP); }`
export const pieces = {
  lower_front_rail: lowerFront, main_centre_front_rail: centreFront, upper_front_rail: upperFront,
  upper_aisle_pole: poles, upper_side_blocks: sideBlocks, upper_mouth_rail: mouthRails, upper_mouth_sign: mouthSigns, upper_back_rail: rear(rearFront + S.rear.front.off, S.rear.front, upperLanes), upper_back_walk_rail: rear(rearBack + S.rear.back.off, S.rear.back, []), partition_chairs: partitionChairs,
  main_wheel_front_rail: frontRail, main_wheel_sign: signs, main_wheel_chairs: chairs, main_wheel_back_rail: backRail,
  wheel_deck_rail: deckRail, wheel_deck_chairs: deckChairs, main_centre_divider_rails: dividerRails,
  corner_wing_rail: wingRails, corner_gate_rail: gateRails, gate_wing_rails: hollowFences
}
