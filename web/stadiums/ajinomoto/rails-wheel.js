import { blocks, edgeOf, floorOf, metresAt, stadium } from './geometry.js'
import { bays, landingLeg, ledgeHeight, wheelLedges as ledges, wheelRows as low } from './lower.js'
import { point, shift } from './pen.js'
import { box, chair, fence, ink, lift, pipe, post, S, step, stick, wayAt } from './rails-tools.js'
import { letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'

const { wheel: { floor, landings, tunnels } } = stadium, F = S.wheel_front, G = S.wheel_sign, B = S.wheel_back, C = S.wheel_chairs
const numbers = ({ a, b }) => { const block = blocks.find(k => k.tier === 1 && k.area === 'M' && k.low < (a + b) / 2 && k.high > (a + b) / 2), rows = block.rows.filter(row => row < 11), runs = block.lines.get(rows.at(-1)); return [`${rows[0]}-${rows.at(-1)}`, `${Math.min(...runs.map(r => r.first))}-${Math.max(...runs.map(r => r.first + r.count - 1))}`] }

const frontRuns = bays.map(bay => { const [from, to] = [shift(bay.a, bay.ends[0] ? F.end : 0.12, F.far), shift(bay.b, bay.ends[1] ? -F.end : -0.12, F.far)]; return { ...bay, from, to, long: metresAt(to, F.far) - metresAt(from, F.far), at: (m, up) => point(shift(from, m, F.far), F.far, floor + up) } })
export function frontRail({ mesh }) {
  const [[top, thick], ...rest] = F.bars, [low, thin] = rest.at(-1)
  for (const { from, long, at } of frontRuns) {
    const way = wayAt(from), n = 1 + Math.max(0, Math.round((long / 2 - 0.49) / F.gap)), reach = long / 2 - F.middle / 2 - F.first, places = Array.from({ length: n }, (_, i) => F.first + (n > 1 ? reach * i / (n - 1) : 0))
    for (const [end, sign] of [[0, 1], [long, -1]]) {
      pipe(mesh, [at(long / 2, top), at(end, top), at(end, low + F.bend)], thick, ink.steel, F.bend); pipe(mesh, [at(end, low + F.bend * 1.4), at(end, low), at(long / 2, low)], thin, ink.steel, F.bend)
      for (const m of places) { const p = at(end + sign * m, 0); post(mesh, p, way, [0.012, top - thick * 0.3], ink.steel); box(mesh, lift(p, 0.006), way, [F.plate, F.plate, 0.012], ink.grey) }
    }
    for (const [up, wide] of rest.slice(0, -1)) stick(mesh, at(0, up), at(long, up), wide, ink.steel)
  }
}

function board(mesh, a, b, high) {
  mesh.quad(lift(a, -high), lift(b, -high), b, a, ink.black, KIND.plain)
  for (const k of [0.04, 0.35, 0.65, 0.96]) { const p = a.map((v, i) => v + (b[i] - v) * k); stick(mesh, p, lift(p, G.drop + 0.02), 0.012, ink.black) }
}
export function signs({ mesh }) {
  const up = F.bars[1][0] - G.drop, { edge, high } = G
  for (const run of frontRuns) {
    const way = wayAt(run.from), front = out => (m, v) => step(run.at(m, up - high + v), way, 0, -out), text = numbers(run)
    for (const [on, end, sign] of [[run.ends[0], 0, 1], [run.ends[1], run.long, -1]]) {
      if (!on || run.long < 2 * (G.from + G.wide)) continue
      const near = end + sign * G.from, far = near + sign * G.wide, [left, right] = sign > 0 ? [far, near] : [near, far]
      board(mesh, run.at(left, up), run.at(right, up), high)
      const face = front(0.004), quad = (m0, m1, v0, v1, colour) => mesh.quad(...[[m0, v0], [m1, v0], [m1, v1], [m0, v1]].map(([m, v]) => face(left - m, v)), colour, KIND.plain), mark = sign > 0 ? G.wide - edge - 0.19 : edge + 0.04, from = sign > 0 ? edge + 0.03 : edge + 0.22
      for (const m of [0, G.wide - edge]) quad(m, m + edge, 0, high, ink.blue)
      for (const m of [edge, G.wide - edge - 0.012]) quad(m, m + 0.012, 0, high, ink.white)
      quad(mark, mark + 0.15, 0.06, 0.21, ink.white)
      const over = front(0.007), dark = (...points) => mesh.quad(...points.map(([m, v]) => over(left - mark - m, v)), ink.black, KIND.plain)
      dark([0.066, 0.09], [0.084, 0.09], [0.084, 0.19], [0.066, 0.19]); dark([0.075, 0.08], [0.12, 0.125], [0.107, 0.138], [0.075, 0.104]); dark([0.075, 0.08], [0.075, 0.104], [0.043, 0.138], [0.03, 0.125])
      for (const [word, m0, wide, v0, tall] of [[text[0], from + 0.22, 0.15, 0.18, 0.045], [text[1], from + 0.02, 0.36, 0.06, 0.095]]) letters(mesh, word, [[m0, v0], [m0 + wide, v0], [m0 + wide, v0 + tall], [m0, v0 + tall]].map(([m, v]) => face(left - m, v)), ink.black)
    }
    if (run.centre || run.long < 4) continue
    const left = run.long / 2 + F.middle / 2 + 0.08 + G.middle[0] - 0.1, right = left - G.middle[0] + 0.1, face = front(0.004)
    board(mesh, run.at(left, up), run.at(right, up), G.middle[1]); mesh.quad(...[[0.06, 0.05], [0.2, 0.05], [0.2, 0.19], [0.06, 0.19]].map(([m, v]) => face(left - m, v)), ink.white, KIND.plain)
  }
  for (const { from, to } of ledges) for (const [on, end, sign] of [[from.lane, from.s, 1], [to.lane, to.s, -1]]) {
    if (!on || metresAt(to.s, B.fifteen.far) - metresAt(from.s, B.fifteen.far) < 4) continue
    const [off, wide, high] = G.rear, at = m => point(shift(end, sign * m, B.fifteen.far), B.fifteen.far, floorOf(1, 16) + B.fifteen.top - B.gap - G.drop); board(mesh, at(off), at(off + wide), high)
  }
}

const half = B.half, count = 3, levels = { landing: floorOf(1, 16) + B.landing.top, fourteen: floorOf(1, 15) + B.fourteen.top }
const three = (mesh, line) => { for (let i = 0; i < count; i++) pipe(mesh, line.map(p => lift(p, -B.gap * i)), B.wide, ink.dark, 0.012, 0) }
const near = ([a], [b]) => Math.abs(a - b) < 0.05
export function backRail({ mesh }) {
  const { far } = B.landing, rise = (floorOf(1, 16) - floor) / 6, run = 5 * B.tread, at = (s, m, z, depth = far) => point(shift(s, m, depth), depth, z)
  const stairs = ([s, way]) => [at(s, way * (half + run), levels.landing - 5 * rise), at(s, way * half, levels.landing), at(s, -way * half, levels.landing)]
  const legs = ([s, way]) => { for (const m of [-landingLeg, landingLeg]) post(mesh, at(s, m, floorOf(1, 16) - ledgeHeight), wayAt(s), [0, B.landing.top + ledgeHeight], ink.dark, B.neck); for (const k of [0.42, 0.95]) post(mesh, at(s, way * (half + run * k), floor), wayAt(s), [0, levels.landing - 5 * rise * k - floor], ink.dark, B.neck) }
  for (const landing of landings) legs(landing)
  for (const [a, b] of low) {
    const [p, q] = [a, b].map(s => landings.find(l => near(l, [s]))), line = [...p ? stairs(p) : [], at(a, p ? half + B.drop : 0.1, levels.fourteen), at(b, q ? -half - B.drop : -0.1, levels.fourteen), ...q ? stairs(q).reverse() : []]
    three(mesh, line); fence(mesh, [at(a, p ? half + 0.8 : 0.2, 0), at(b, q ? -half - 0.8 : -0.2, 0)], { bars: [[levels.fourteen, B.wide]], foot: floorOf(1, 15) - ledgeHeight, gap: B.post, neck: B.neck }, ink.dark)
  }
  for (const landing of landings) if (!low.some(([a, b]) => near(landing, [a]) || near(landing, [b]))) { const [s, way] = landing; three(mesh, [...stairs(landing), at(s, -way * half, levels.landing, edgeOf(1, 16))]) }
  for (const { from, to } of ledges) {
    const z = floorOf(1, 16), line = [from, to].map(({ s }) => point(s, B.fifteen.far, z))
    fence(mesh, line, { bars: Array.from({ length: count }, (_, i) => [B.fifteen.top - i * B.gap, B.wide]), foot: -ledgeHeight, gap: B.post, inset: [0.12, 0.12], neck: B.neck }, ink.dark)
  }
}

export function chairs({ mesh }) {
  const colours = { seat: ink.seat, back: ink.back, leg: ink.leg, frame: ink.dark }
  const { short, long } = C, narrow = [-1, 1].flatMap(side => short.chairs.map(m => short.axis + side * m)), wide = Array.from({ length: 5 }, (_, i) => long.first + (0.5 - i) * long.pitch)
  for (const { a, b, marks } of bays) {
    if (!marks) continue
    const middle = (a + b) / 2
    for (const m of marks === 3 ? wide : marks === 2 ? narrow : narrow.map(m => -m)) { const s = shift(middle, m, C.far); if (!tunnels.some(([p, q]) => s > p - 0.4 && s < q + 0.4)) chair(mesh, point(s, C.far, floor), wayAt(s), S.chair, colours) }
  }
}
