import { alongRing, ring, stadium, unring, visitors } from './geometry.js'
import { landLevel } from './ground.js'
import { KINDS } from './kinds.js'
import { balconySides, boxSides } from './rooms.js'
import { benches as seatRows } from './rows.js'
import { aroundPitch, at, facets, mix, mouths, pitchMouths, pressFront, shift, stairGroups, terraces, upperSpan, walkEdges, walkWalls } from './shape.js'
import { flag } from '../../src/detail/flags.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { hash } from '../../src/detail/random.js'
import { scoreOnly } from '../../src/detail/signs.js'
import { goals } from '../../src/detail/turf.js'

const { shell, ground, guests, rooms, screens, pitch_gates: mouth, press } = stadium, flat = p => [p.x, p.y, p.z], steel = 0x9b9d99
const point = (b, [s, z]) => flat(at(b, s, z)), pairs = list => list.slice(1).map((v, i) => [list[i], v])

function rail(mesh, span, spot, thick = 0.05, colour = steel) { for (const [a, b] of pairs(facets(...span))) mesh.beam(point(a, spot), point(b, spot), thick, colour, KIND.steel) }
function posts(mesh, [from, to], foot, head, gap, thick = 0.045, edge = 0.08) {
  const long = alongRing(to, foot[0]) - alongRing(from, foot[0]) - 2 * edge, n = Math.max(1, Math.round(long / gap))
  for (let i = 0; i <= n; i++) { const b = shift(from, edge + long * i / n, foot[0]); mesh.beam(point(b, foot), point(b, head), thick, steel, KIND.steel) }
}
export const FENCE = 0, STAIR = 1, GRILLE = 2
function grille(bars, points, low, high, kind) {
  let u = 0
  for (const [p, q] of pairs(points)) { const long = Math.hypot(q[0] - p[0], q[1] - p[1]), up = (e, z) => [e[0], e[1], e[2] + z]; bars.quad(up(p, low), up(q, low), up(q, high), up(p, high), steel, kind, [u, low, u + long, low, u + long, high, u, high]); u += long }
}

function frontRail(mesh) {
  for (const span of aroundPitch) {
    rail(mesh, span, [-0.72, stadium.dims.front_rail_top.value - 0.03], 0.06)
    for (const [a, b] of pairs(facets(...span))) { const long = alongRing(b, -0.8) - alongRing(a, -0.8), n = Math.max(1, Math.round((long - 0.62) / 0.89)); if (long > 0.7) for (let i = 0; i <= n; i++) { const c = shift(a, 0.31 + (long - 0.62) * i / n, -0.8); mesh.beam(point(c, [-0.9, 1.33]), point(c, [-0.74, 1.7]), 0.045, steel, KIND.steel) } }
  }
}
function gutterFence(mesh, bars) {
  const s = shell.gutter[0], tall = ground.fence.top - landLevel, cut = ([a, b], y, lap) => [a, b].map(x => unring({ x, y }).bearing + lap).sort((p, q) => p - q), { entrance, fence } = ground
  const [main, rest] = aroundPitch, [m0, m1] = cut([entrance.x[0] - 0.1, entrance.x[1] + 0.1], ring(270, s).y, 0), [b0, b1] = cut(fence.gap_back, ring(90, s).y, 360)
  for (const span of [[main[0], m0], [m1, main[1]], [rest[0], b0], [b1, rest[1]]]) { rail(mesh, span, [s, ground.fence.top - 0.025]); grille(bars, facets(...span).map(b => point(b, [s, landLevel])), -0.2, tall - 0.03, FENCE) }
}
const besideWalk = (mesh, edges, inset, high) => { for (const { from, to, floor, s } of edges) { const span = [from, to], spot = s + inset; rail(mesh, span, [spot, floor + high]); posts(mesh, span, [spot, floor], [spot, floor + high], 0.95) } }
const wheelEdges = walkEdges.filter(e => !e.upper && e.floor < 6), wheelInset = 0.19
const wheelRail = mesh => besideWalk(mesh, wheelEdges, wheelInset, 0.73), aisleRail = mesh => besideWalk(mesh, walkEdges.filter(e => !e.upper && e.floor > 6), 0.12, 1.09), middleRail = mesh => besideWalk(mesh, walkEdges.filter(e => e.upper), 0.12, 1)
function wheelPanel(mesh) {
  for (const { from, to, floor, s } of wheelEdges) { const face = s + wheelInset - 0.03; rail(mesh, [from, to], [face, floor + 0.36], 0.025, 0xd8d6cc); for (const [a, b] of pairs(facets(from, to))) mesh.quad(point(a, [face, floor + 0.05]), point(b, [face, floor + 0.05]), point(b, [face, floor + 0.36]), point(a, [face, floor + 0.36]), 0x6d665a, KIND.concrete, [0, 0, 1, 0, 1, 1, 0, 1]) }
}
function wallRail(mesh) {
  for (const { from, to, face, front, top } of walkWalls) { const spot = (face + front) / 2; rail(mesh, [from, to], [spot, top + 0.28]); posts(mesh, [from, to], [spot, top], [spot, top + 0.28], 0.98) }
}
function middleGrille(mesh, bars) {
  const [, floor, , , [span]] = shell.cross[4], s = pressFront(press.count) + 0.1, lanes = press.aisles.filter(([a, b]) => a > span[0] + 0.1 && b < span[1] - 0.1)
  for (const [a, b] of pairs([[0, span[0]], ...lanes, [span[1], 0]]).map(([p, q]) => [p[1], q[0]])) { rail(mesh, [a, b], [s, floor + 1]); grille(bars, facets(a, b).map(v => point(v, [s, floor])), 0.05, 0.98, GRILLE) }
}
function stairRail(mesh, bars) {
  for (const { s: [outer, wall], from: low, to: high, treads: n, flights } of stairGroups) for (const { from, to, landing: [a, b] } of flights) {
    const s = outer + 0.03, rise = (high - low) / (n + 1); for (const up of [0.08, 0.38, 0.81]) rail(mesh, [a, b], [s, high + up], up > 0.8 ? 0.05 : 0.03)
    for (const [start, end] of [[a, from], [b, to]]) {
      if (Math.abs(alongRing(end, s) - alongRing(start, s)) < 0.8) { for (const up of [0.38, 0.81]) mesh.beam(point(start, [s, high + up]), point(start, [wall, high + up]), 0.045, steel, KIND.steel); continue }
      const [p, q] = [point(start, [s, high]), point(end, [s, low + rise])], up = ([x, y, z], h) => [x, y, z + h]; mesh.beam(up(p, 0.81), up(q, 0.81), 0.05, steel, KIND.steel); mesh.beam(up(q, 0.81), up(q, -rise), 0.05, steel, KIND.steel); grille(bars, [p, q], 0, 0.8, STAIR)
    }
  }
}
function laneRail(mesh) {
  const high = 0.85, [desk0, desk1] = [265, 275]
  for (const { deck, lines } of terraces.filter(t => t.upper)) {
    let open = []
    for (const line of lines) {
      const here = line.cells.filter(c => c.kind === 'aisle').map(c => (c.from[0] + c.to[0]) / 2).filter(b => !(deck === 'main_upper' && line.row < 28 && b > desk0 && b < desk1))
      open = here.map(b => { const before = open.find(o => o.line.s > line.s - 1.3 && Math.abs(o.b - b) < 0.35), n = before ? before.n + 1 : 0, p = point(b, [line.front + 0.1, line.z]), top = [p[0], p[1], p[2] + high]
        if (n % 2 === 0) mesh.beam(p, top, 0.04, steel, KIND.steel); if (before && n % 2 === 0) mesh.beam(before.top, top, 0.05, steel, KIND.steel)
        return { line, b, n, top: n % 2 === 0 ? top : before.top } })
    }
  }
}
function upperFrontRail(mesh) {
  const { fascia: { top, inside, rail: spot }, fold: [corner, wall], board } = shell, loop = [[-0.45, 0], [-0.45, 0.1], [-0.38, 0.17], [0.38, 0.17], [0.45, 0.1], [0.45, 0]]
  for (const span of upperSpan) { rail(mesh, span, spot); posts(mesh, span, [inside, top], spot, 0.9) }
  for (const { lines: [first] } of terraces.filter(t => t.upper)) if (first.row === 1) for (const { kind, from, to } of first.cells) if (kind === 'aisle') for (const [p, q] of pairs(loop.map(([side, up]) => point(shift((from[0] + to[0]) / 2, side, spot[0]), [spot[0], spot[1] + up])))) mesh.beam(p, q, 0.05, steel, KIND.steel)
  for (const [way, axis] of [[1, 180], [-1, 360], [1, 0], [-1, 180]]) { const [p, q] = [point(axis + way * corner, spot), point(axis + way * wall, [board.s, spot[1]])]; mesh.beam(p, q, 0.05, steel, KIND.steel); for (let i = 1; i <= 5; i++) { const e = [0, 1].map(k => mix(p[k], q[k], i / 5.2)); mesh.beam([...e, top], [...e, spot[1]], 0.045, steel, KIND.steel) } }
}
function pitchGateRail(mesh) {
  const { beam: { s: [s0, s1], z: [, high] }, wall } = mouth
  for (const { nodes, topAt, low, high: left } of pitchMouths) {
    nodes.forEach((line, k) => { for (const [[s, b], [s2, b2]] of pairs(line)) { const way = (k ? 1 : -1) * wall / 2, p = up => point(shift(b, way, s), [s, topAt(s) + up]), q = up => point(shift(b2, way, s2), [s2, topAt(s2) + up]), n = Math.max(1, Math.round(Math.hypot(...p(0).map((v, i) => v - q(0)[i])) / 0.97)); mesh.beam(p(0.28), q(0.28), 0.04, steel, KIND.steel); for (let i = 0; i <= n; i++) mesh.beam(p(0).map((v, e) => mix(v, q(0)[e], i / n)), p(0.28).map((v, e) => mix(v, q(0.28)[e], i / n)), 0.035, steel, KIND.steel) } })
    const span = [low(s0), left(s0)], spot = (s0 + s1) / 2; rail(mesh, span, [spot, high + 0.28], 0.04); posts(mesh, span, [spot, high], [spot, high + 0.28], 0.97, 0.035)
  }
}
const roomRail = (mesh, sides, s, top, high) => { for (const span of sides) { rail(mesh, span, [s, high]); posts(mesh, span, [s, top], [s, high], 1.3) } }
const boxRail = mesh => roomRail(mesh, boxSides, (rooms.box.wall[0] + rooms.box.wall[1]) / 2, rooms.box.wall_top, rooms.box.rail), balconyRail = mesh => roomRail(mesh, balconySides, rooms.balcony.s + 0.1, rooms.balcony.z[1], rooms.balcony.rail)

const inks = { main: 0x49698c, back: 0x4c776e, north: 0x8d4c45, south: 0xc07a62 }, EXIT = 10, GUIDE = 11
const signs = mouths.map(({ code, stand, face, band: [low, high], low: right, high: left }) => ({ code, ink: inks[stand], middle: (right(face) + left(face)) / 2, s: face - 0.05, low, high, half: mix(low, high, 0.47), side: stand === 'main' || stand === 'back' })), exits = signs.filter(m => m.side)
const signPlate = (mesh, middle, s, wide, z0, z1, ink, cell) => { const [a, b] = [-wide / 2, wide / 2].map(v => shift(middle, v, s)); mesh.quad(point(a, [s, z0]), point(b, [s, z0]), point(b, [s, z1]), point(a, [s, z1]), ink, KINDS.print, [cell, 0, cell + 0.999, 0, cell + 0.999, 1, cell, 1]) }
function gateNumber(mesh) { for (const { code, ink, middle, s, high, half } of signs) [...code].forEach((digit, i) => signPlate(mesh, shift(middle, (i - 1) * 0.5, s), s, 0.5, half, high - 0.02, ink, +digit)) }
function exitSign(mesh) { for (const { middle, s, low, half } of exits) signPlate(mesh, middle, s, 1.5, low + 0.02, half, 0x0b7a45, EXIT) }
function gateIcons(mesh) { for (const { ink, middle, s, low, half } of signs.filter(m => !m.side)) signPlate(mesh, middle, s, 1.5, low + 0.02, half, ink, GUIDE) }

const { fascia: { s: deckFront }, soffit: { z: deck } } = shell, black = 0x141517, outward = (b, far) => { const p = ring(b, far), q = ring(b, far + 1); return [p, [q.x - p.x, q.y - p.y]] }
const underDeck = visit => { for (const span of upperSpan) for (const [a, b] of pairs(facets(...span))) visit(a, b) }
const speaker = mesh => underDeck((a, b) => { const [p, [ux, uy]] = outward((a + b) / 2, deckFront + 1.5); mesh.box([p.x, p.y, deck - 0.16], [-uy * 0.3, ux * 0.3, 0], [ux * 0.16, uy * 0.16, 0], [0, 0, 0.16], black) })
const deckLamp = mesh => underDeck((a, b) => { for (const k of [0.22, 0.78]) { const { x, y } = ring(mix(a, b, k), deckFront + 1.5), r = 0.14, z = deck - 0.02; mesh.quad([x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z], 0xfff3dc, KINDS.lit, [3, 0, 3, 0, 3, 1, 3, 1]) } })
function tv(mesh, bars, pictures) {
  const { back } = shell.ends
  for (const [a, b] of pairs(facets(back, 180 - back))) {
    const [p, [ux, uy]] = outward((a + b) / 2, deckFront + 5.95), at = (across, deep, up) => [p.x + uy * across + ux * deep, p.y - ux * across + uy * deep, deck - 0.4 + up]
    mesh.box(at(0, 0, 0), [uy * 0.49, -ux * 0.49, 0], [ux * 0.03, uy * 0.03, 0], [0, 0, 0.28], black); mesh.beam(at(0, 0, 0.28), at(0, 0, 0.4), 0.05, black)
    pictures.quad(at(-0.475, 0.035, -0.265), at(0.475, 0.035, -0.265), at(0.475, 0.035, 0.265), at(-0.475, 0.035, 0.265), 0xffffff, 0, scoreOnly)
  }
}

function board(mesh) {
  const { goal, rear, back } = ground.boards, low = -0.08
  let u = 0
  const run = ([x0, y0], [x1, y1], tall, foot) => {
    const long = Math.hypot(x1 - x0, y1 - y0), way = [(x1 - x0) / long, (y1 - y0) / long], out = [way[1], -way[0]], on = (t, o, z) => [x0 + way[0] * t + out[0] * o, y0 + way[1] * t + out[1] * o, z]
    mesh.quad(on(0, 0, low), on(long, 0, low), on(long, 0, tall), on(0, 0, tall), 0x1a3f9e, KIND.board, [u, 0, u + long, 0, u + long, 1, u, 1]); mesh.quad(on(0, 0, tall), on(long, 0, tall), on(long, 0.12, tall), on(0, 0.12, tall), 0x26282a)
    for (const t of [0, long]) mesh.quad(on(t, 0, low), on(t, 0.12, low), on(t, 0.12, tall), on(t, 0, tall), 0x26282a)
    boardBacks(mesh, (t, o, h) => on(t, o, low + (tall - low) * h), long, foot)
    u += Math.ceil(long / 5.8) * 5.8
  }
  run([goal.x, goal.y[0]], [goal.x, goal.y[1]], goal.height - 0.05, 0.55); run([rear.x, rear.y[0]], [rear.x, rear.y[1]], rear.height, 0.4); run([back.x[1], back.y], [back.x[0], back.y], back.height, 0.55); run([-goal.x, goal.y[1]], [-goal.x, goal.y[0]], goal.height - 0.05, 0.55); run([-rear.x, rear.y[1]], [-rear.x, rear.y[0]], rear.height, 0.4)
}
function boardBacks(mesh, on, long, foot) {
  const n = Math.round(long / 1.6), unit = long / n, white = 0xc9c3ba, dark = 0x5b5d55, plate = (a, b, [h0, o0], [h1, o1], colour, part = 0) => mesh.quad(on(a, o0, h0), on(b, o0, h0), on(b, o1, h1), on(a, o1, h1), colour, KINDS.boardRear, [part + a / unit % 1, 0, part + a / unit % 1 + (b - a) / unit, 0, part + a / unit % 1 + (b - a) / unit, 1, part + a / unit % 1, 1])
  const box = (a, b, lower, upper, part) => { plate(a, b, lower, upper, white, part); for (const t of [a, b]) mesh.quad(on(t, 0.12, lower[0]), on(t, lower[1], lower[0]), on(t, upper[1], upper[0]), on(t, 0.12, upper[0]), white, KINDS.boardRear, [30, 0, 30, 0, 30, 1, 30, 1]) }
  plate(0, long, [0, 0.12], [0.6, 0.12], dark, 30)
  for (let i = 0; i < n; i++) {
    const m = (i + 0.5) * unit; plate(i * unit, (i + 1) * unit, [0.6, 0.12], [1, 0.12], white)
    box(m - 0.51, m + 0.51, [0.7, 0.36], [0.95, 0.15], 10); plate(m - 0.51, m + 0.51, [0.7, 0.12], [0.7, 0.36], dark, 30); box(m - 0.39, m + 0.39, [0.02, foot], [0.67, 0.2], 20)
    for (const side of [-1, 1]) { const [a, b] = [m + side * 0.43, m + side * (unit / 2 - 0.02)].sort((p, q) => p - q), c = (a + b) / 2; plate(a, b, [0.26, 0.2 + (foot - 0.2) * 0.6], [0.66, 0.2], white, 20); for (const e of [c - 0.1, c + 0.1]) plate(e - 0.03, e + 0.03, [0, foot + 0.1], [0.26, 0.2 + (foot - 0.2) * 0.6], white, 30) }
  }
}

function benchFrame(mesh) {
  const { items, roof, rim } = ground.bench, timber = 0x7d6f6e, [front, head] = roof.at(-1)
  for (const { x: [x0, x1], ribs } of items) {
    for (let i = 0; i <= ribs; i++) { const x = mix(x0, x1, i / ribs); for (const [[ya, za], [yb, zb]] of pairs(roof)) mesh.beam([x, ya, za], [x, yb, zb], 0.07, timber); if (i % 4 === 0 || i === ribs) mesh.beam([x, front + 0.02, rim - 0.3], [x, front + 0.02, head], 0.08, timber) }
    mesh.beam([x0, front, head - 0.05], [x1, front, head - 0.05], 0.06, timber, 0, 0.15)
  }
}
function benchSeat(mesh) {
  const { items, floor, seat_y: y, pit_y: [back] } = ground.bench, colours = { home: 0x9a1626, away: 0x2f4c93 }
  for (const { pit: [a, b], seats, colour } of items) {
    for (let i = 0; i < seats; i++) {
      const x = mix(a + 0.3, b - 0.3, (i + 0.5) / seats), row = (half, v, z) => [[x - half, y + v, floor + z], [x + half, y + v, floor + z]], shape = [row(0.2, 0.3, 0.42), row(0.21, -0.16, 0.4), row(0.2, -0.27, 0.86), row(0.12, -0.3, 0.92), row(0.11, -0.32, 1.12)]
      for (const [[p, q], [r, t]] of pairs(shape)) mesh.quad(p, q, t, r, colours[colour])
    }
    mesh.beam([a, back + 0.4, floor + 0.2], [b, back + 0.4, floor + 0.2], 0.3, 0x2a2c2f, 0, 0.36)
  }
}
const red = 0x99243a, floorOf = (steps, s) => steps.findLast(([from]) => from <= s)[1]
function guestRow(mesh, s, from, to, n, z, half, colour) {
  for (let i = 0; i < n; i++) {
    const b = n > 1 ? mix(from, to, i / (n - 1)) : from, o = ring(b, s), q = ring(b, s - 1), [fx, fy] = [q.x - o.x, q.y - o.y], row = (y, h) => [-1, 1].map(k => [o.x - k * half * fy + fx * y, o.y + k * half * fx + fy * y, z + h]), shape = [row(0.42, 0.2), row(0.45, 0.45), row(-0.02, 0.42), row(-0.14, 0.94), row(-0.2, 0.92)]
    for (const [[a, c], [e, g]] of pairs(shape)) mesh.quad(a, c, g, e, colour)
  }
}
function vipSeat(mesh) { const { steps, side } = rooms.vip; for (const [s, from, to, n] of guests.vip) guestRow(mesh, s, from, to, n, s > side.s ? side.floor + side.rise * Math.floor((s - side.s) / side.depth) : floorOf(steps, s), 0.26, 0x5e2029) }
function boxSeat(mesh) { for (const [s, from, to, n] of guests.box) guestRow(mesh, s, from, to, n, floorOf(rooms.box.steps, s), 0.23, red) }
function balconySeat(mesh) { const { seats, s: front, floor } = rooms.balcony, s = front + 1; for (const [a, b] of seats.flatMap(([a, b]) => [[a, b], [540 - b, 540 - a]])) guestRow(mesh, s, a + 0.2, b - 0.2, Math.round((alongRing(b, s) - alongRing(a, s)) / 0.55), floor, 0.24, red) }
function entranceFence(mesh, bars) {
  const high = 1.1
  for (const [x0, x1] of ground.entrance.rails) { const [p, q] = [[x1, -44.5, landLevel], [x0 === x1 ? x1 : x0, -40.4, landLevel + 0.3]]; grille(bars, [p, q], 0.05, high, GRILLE); mesh.beam([p[0], p[1], p[2] + high], [q[0], q[1], q[2] + high], 0.05, 0xd9d8d2, KIND.steel) }
}
function coverRib(mesh) { const { x: ends, y, top } = ground.entrance.cover; for (let i = 0; i <= 10; i++) { const x = mix(...ends, i / 10); mesh.beam([x, y[0], top + 0.02], [x, y[1], top + 0.02], 0.05, 0x9c9270) } }
const poles = screens.poles.y.flatMap((v, i) => (v ? [-1, 1] : [1]).map(side => ({ i, side, v, x: screens.poles.x, y: side * v, top: screens.poles.top[i] })))
function flagPole(mesh) { for (const { x, y, top } of poles) { mesh.tube([x, y, screens.z[1]], [x, y, top], 0.07, 0xc9cdcc, KIND.plain, 6); mesh.box([x, y, top + 0.08], [0.09, 0, 0], [0, 0.09, 0], [0, 0, 0.09], 0xc9cdcc) } }
function screenFlag(mesh) {
  for (const { i, side, v, x, y, top } of poles) {
    const cloth = i === 0 ? 0 : i === 1 ? (side < 0 ? 1 : 2) : side < 0 ? 0 : 1, spot = (k, h) => [x + 0.25 * Math.sin(k * 5 + v), y + 0.07 + 1.9 * k, top - 0.15 - 1.25 * h - 0.35 * k]
    for (let n = 0; n < 5; n++) { const [k0, k1] = [n / 5, (n + 1) / 5]; mesh.quad(spot(k0, 1), spot(k1, 1), spot(k1, 0), spot(k0, 0), 0xd5d8d6, KINDS.pennant, [cloth, 0, cloth, 0, cloth, 1, cloth, 1]) }
  }
}
const goal = mesh => goals(mesh, { back: 5.4, y: 6.35, top: 2.8, tie: 2.5, colour: 0xc8472a })

export function supporterFlags() {
  const mesh = new Mesher()
  for (const [deck, from, to, count] of [['north_lower', -26, 26, 14], ['south_lower', ...visitors, 5]]) for (let i = 0; i < count; i++) {
    const home = deck === 'north_lower', h = k => hash(i, k, home ? 1 : 2), b = from + (to - from) * (i + h(1)) / count, row = 2 + Math.floor(h(2) ** 1.5 * 16), { s, z } = seatRows.find(line => line.deck === deck && line.row === row), p = ring(b, s), q = ring(b, s - 1), front = [q.x - p.x, q.y - p.y], tone = h(6)
    flag(mesh, { from: [p.x, p.y, z + 1.7], along: [-front[1], front[0]], front, colour: tone > 0.6 ? 0xdfe1df : !home ? 0xff0000 : tone > 0.12 ? 0xb3152a : 0x1a1b1e, id: 10 * (1 + i), h }, KIND.flag)
  }
  return mesh
}

// 小物は、調べた物ごとに関数を分け、data/saitama.json の parts と同じ名前を付ける。返すのは、実際に面を足した物の名前だけ（scripts/check-view.mjs が表と突き合わせる）。
const pieces = { frontRail, gutterFence, wheelRail, wheelPanel, aisleRail, middleRail, middleGrille, wallRail, stairRail, laneRail, upperFrontRail, pitchGateRail, boxRail, balconyRail, speaker, deckLamp, tv, board, benchFrame, benchSeat, vipSeat, boxSeat, balconySeat, entranceFence, coverRib, flagPole, screenFlag, goal, gateNumber, exitSign, gateIcons }
export function draw(list, ...meshes) {
  const size = () => meshes.reduce((sum, mesh) => sum + mesh.idx.length, 0)
  return Object.keys(list).filter(name => { const before = size(); list[name](...meshes); return size() > before })
}

export function buildFittings(pictures) {
  const fittings = new Mesher(), bars = new Mesher(), made = draw(pieces, fittings, bars, pictures)
  return { fittings, bars, made, exits: exits.map(({ middle, s, low, half }) => point(middle, [s - 0.05, mix(low, half, 0.5)])) }
}
