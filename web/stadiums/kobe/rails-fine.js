import { blocks, decks, specialChair, stadium, toPitch } from './geometry.js'
import { belts, mix, pairs, point, trace } from './pen.js'
import { aislesOf, light, parts, runEdges, vipRows, vipSide } from './rails.js'
import { sideSeats } from './rows.js'
import { corners, frontWalls, landings as slabs, mouths, mouthTop, platforms, playerCut, tiers } from './stands.js'
import { letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const { rails: R, stands: W } = stadium.shell, hex = text => parseInt(text.slice(1), 16)
const steel = hex(R.bar.colour), dark = hex(R.bar.dark), wine = hex(R.bar.wine), pale = hex(R.bar.pale), white = 0xe4e6e8, all = Object.values(parts)
const up = ([x, y, z], h) => [x, y, z + h], lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t)), less = (p, q) => p.map((v, i) => v - q[i]), far = (p, q) => Math.hypot(...less(p, q)), unit = v => { const l = Math.hypot(...v); return v.map(c => c / l) }
const evenly = (a, b, gap) => { const n = Math.max(1, Math.round(Math.abs(b - a) / gap)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)) }
const sideOf = belt => ({ E: 'back', N: 'end', S: 'end' })[belt.name[0]] ?? 'main'

function bar(mesh, points, thick = R.bar.thick, colour = steel, round = [1, 1]) {
  const line = points.filter((p, i) => !i || far(p, points[i - 1]) > 1e-3), bent = [{ p: line[0] }]
  for (let i = 1; i < line.length - 1; i++) {
    const [a, b, c] = line.slice(i - 1, i + 2), [into, out] = [unit(less(b, a)), unit(less(c, b))]
    if (into[0] * out[0] + into[1] * out[1] + into[2] * out[2] > 0.995) { bent.push({ p: b, way: unit(into.map((v, k) => v + out[k])) }); continue }
    const reach = Math.min(R.bar.bend, far(a, b) * 0.45, far(b, c) * 0.45), [from, to] = [a, c].map(e => lerp(b, e, reach / far(b, e)))
    for (const t of [0, 0.25, 0.5, 0.75, 1]) bent.push({ p: from.map((v, k) => v * (1 - t) ** 2 + 2 * b[k] * t * (1 - t) + to[k] * t * t), way: unit(from.map((v, k) => (b[k] - v) * (1 - t) + (to[k] - b[k]) * t)) })
  }
  bent.push({ p: line.at(-1) })
  for (const [i, [a, b]] of pairs(bent).entries()) { const own = unit(less(b.p, a.p)); mesh.pipes.add(a.p, b.p, thick / 2, colour, { ways: [a.way ?? own, b.way ?? own], round: [i ? 0 : round[0], i < bent.length - 2 ? 0 : round[1]] }) }
}
const stem = (mesh, foot, head, thick = R.bar.stem, colour = steel) => mesh.pipes.add(foot, head, thick / 2, colour, { round: [0, 0] })
function rail(mesh, belt, [a, b], s, top, foot, gap, colour) {
  bar(mesh, [point(belt, a, s, foot), ...trace(belt, a, b, s, top), point(belt, b, s, foot)], R.bar.thick, colour)
  for (const u of evenly(a, b, gap).slice(1, -1)) stem(mesh, point(belt, u, s, foot), point(belt, u, s, top), R.bar.stem, colour)
}
function line(mesh, p, q, foot, gap, { colour = steel, ends = true } = {}) {
  bar(mesh, ends ? [[p[0], p[1], foot(0)], p, q, [q[0], q[1], foot(1)]] : [p, q], R.bar.thick, colour)
  for (const t of evenly(0, 1, gap / far(p, q)).slice(ends ? 1 : 0, ends ? -1 : undefined)) { const [x, y, z] = lerp(p, q, t); stem(mesh, [x, y, foot(t)], [x, y, z], R.bar.stem, colour) }
}
const panel = (mesh, belt, [a, b], s, [low, high], colour) => { for (const [p, q] of pairs(trace(belt, a, b, s, low))) mesh.quad(p, q, up(q, high - low), up(p, high - low), colour, KIND.plain) }
const plate = (mesh, belt, [a, b], s, [low, high], colour, thick = 0.02) => { for (const off of [0, thick]) panel(mesh, belt, off ? [b, a] : [a, b], s + off, [low, high], colour) }

const { front: F } = W, player = mouths.find(m => m.name === 'gate_player_cut'), pitchGates = mouths.filter(m => m.name === 'gate_main_pitch')
const onWall = (wall, thick) => ({ belt: wall.belt, u: wall.u, s: wall.at + thick / 2, top: wall.top })
const wings = pitchGates.map(({ u0, u1 }) => {
  const sign = Math.sign(u0), [inside, outside] = sign < 0 ? [u1, u0] : [u0, u1]
  const u = [outside, sign * F.step[1]].sort((a, b) => a - b)
  const wall = onWall({ belt: tiers.W1.belt, u, at: F.main_mid_at, top: F.main_mid_top }, F.thick)
  return { inside, turn: sign * (F.step[0] + F.thick / 2), wall }
})
const fronts = {
  main: [...frontWalls.main.map(w => onWall(w, F.thick)), ...wings.map(w => w.wall)], back: frontWalls.back.map(w => onWall(w, F.thick)),
  north: frontWalls.north.map(w => onWall(w, W.north.thick)), south: frontWalls.south.map(w => onWall(w, 0.25))
}
const [northWall] = fronts.north, [southWall] = fronts.south
function frontRail(mesh, side) {
  const over = R.front.over[side], gap = R.front.gap[side]; for (const { belt, u, s, top } of fronts[side]) rail(mesh, belt, u, s, top + over, top, gap)
  for (const c of Object.values(corners)) if (side === { w: 'main', e: 'back' }[c.name[1]]) fenceRail(mesh, c, over, gap)
}
function fenceRail(mesh, { edge, beam: [, [x, y]] }, over, gap) {
  const inset = (p, q) => lerp(p, q, 0.05 / Math.hypot(q[0] - p[0], q[1] - p[1])), corner = edge.at(-1), end = [x, y, corner[2]], path = [inset(edge[0], edge[1]), ...edge.slice(1), inset(end, corner)]
  bar(mesh, [path[0], ...path.map(p => up(p, over)), path.at(-1)])
  for (const [i, [p, q]] of pairs(path).entries()) for (const t of evenly(0, 1, gap / Math.hypot(q[0] - p[0], q[1] - p[1])).slice(1, i < path.length - 2 ? undefined : -1)) { const foot = lerp(p, q, t); stem(mesh, foot, up(foot, over)) }
}

function cornerGate(mesh, { belt, u, at: wall }, { low: [lx, ly], beam: [[bx, by]] }) {
  const { out, wide } = W.pitch_exit, { high, low, bars } = R.corner_gate, end = u.reduce((p, q) => Math.abs(q) > Math.abs(p) ? q : p), dir = Math.sign(end), far = end + dir * (wide - 0.04), z = tiers.E1.rows[0].z, [x] = point(belt, far, wall, 0), side = Math.abs(mix(ly, by, (x - lx) / (bx - lx))) - out
  fence(mesh, (t, h) => point(belt, end + dir * t, out + 0.04, z + h), wide - 0.04, [low, high], bars); fence(mesh, (t, h) => point(belt, far, out + 0.04 + t, z + h), side - 0.04, [low, high], bars)
}

const along = list => s => {
  const i = Math.max(0, Math.min(list.length - 2, list.findLastIndex(([at]) => at <= s))), [[s0, a], [s1, b]] = [list[i], list[i + 1]]
  return mix(a, b, (s - s0) / (s1 - s0))
}
function playerRail(mesh) {
  const { tier: { belt }, u0, u1, next } = player, { over: { main: over }, gap: { main: gap } } = R.front
  const { side, top, wing } = playerCut, [start, high] = wing[1], end = (next.s0 + playerCut.end) / 2
  const edge = along(side), cap = along(wing), hand = along([[start, high + over], [end, top + over]])
  const at = (u, s) => point(belt, u, s, hand(s)), half = W.mouth.thick / 2, [p, q] = [u0 + half, u1 - half]
  const around = ({ inside, turn, wall }, cut, u) => {
    const front = (x, h) => point(belt, x, wall.s, wall.top + h)
    for (const x of evenly(inside, turn, gap).slice(1)) stem(mesh, front(x, 0), front(x, over))
    for (const s of evenly(wall.s, start, gap).slice(1)) {
      const z = mix(wall.top, high, (s - wall.s) / (start - wall.s))
      stem(mesh, point(belt, turn, s, cap(s)), point(belt, turn, s, z + over))
    }
    for (const x of evenly(turn, cut, gap).slice(1)) stem(mesh, point(belt, x, start, high), at(x, start))
    for (const s of evenly(start, end, gap).slice(1, -1)) stem(mesh, point(belt, u, s, edge(s)), at(u, s))
    return [front(inside, 0), front(inside, over), front(turn, over), at(turn, start), at(u, start), at(u, end)]
  }
  bar(mesh, [...around(wings[0], u0, p), ...around(wings[1], u1, q).reverse()], R.bar.thick, steel, [0, 0])
  for (const u of evenly(p, q, gap)) stem(mesh, point(belt, u, end, top), at(u, end))
}

const across = ({ belt }, line, [, p], [q]) => far(point(belt, p, line.at, 0), point(belt, q, line.at, 0)) < ('EW'.includes(belt.name[0]) && belt.corners.some(([a, b]) => p < b && q > a) ? 1.35 : 0.6)
const folded = (part, list) => [...list].sort((p, q) => p.u[0] - q.u[0]).reduce((out, { u, line }) => { const last = out.at(-1); if (last?.line === line && across(part, line, last.spans.at(-1), u)) last.spans.push(u); else out.push({ part, line, spans: [u] }); return out }, [])
const BEND = 1.8, JOIN = 0.1
function longRail(mesh, belt, { spans, open = [] }, s, top, foot, gap) {
  const at = (u, from = s) => point(belt, u, from, top), line = [at(spans[0][0] + (open[0] ? JOIN : 0))]
  for (const [[a, p], [q, b]] of pairs(spans)) {
    const back = less(at(p, s + 1), at(p)), step = less(at(q), at(p)), ahead = step[0] * back[0] + step[1] * back[1]
    if (ahead < -0.2) line.push(at(p), at(Math.min(q + BEND, (q + b) / 2))); else if (ahead > 0.2) line.push(at(Math.max(p - BEND, (a + p) / 2)), at(q)); else line.push(at(p), at(q))
  }
  line.push(at(spans.at(-1)[1] - (open[1] ? JOIN : 0))); const down = ([x, y]) => [x, y, foot], legs = pairs(line).map(([p, q]) => ({ p, q, long: far(p, q) })), all = legs.reduce((sum, { long }) => sum + long, 0)
  bar(mesh, [...open[0] ? [] : [down(line[0])], ...line, ...open[1] ? [] : [down(line.at(-1))]], R.bar.thick, steel, [0, 0])
  const [start, end] = [open[0] ? 0.5 : 0, open[1] ? 0.5 : 0], n = Math.max(start || end ? 0 : 1, Math.round(all / gap - start - end)), step = all / (n + start + end)
  for (let k = start ? 0 : 1; k <= n - (end ? 0 : 1); k++) { let t = step * (start + k), i = 0; while (i < legs.length - 1 && t > legs[i].long) t -= legs[i++].long; const head = lerp(legs[i].p, legs[i].q, Math.min(1, t / legs[i].long)); stem(mesh, down(head), head) }
}
const aisleTop = name => Math.max(tiers[name].last.z + tiers[name].last.rise + R.aisle_front.rise, parts[name].floor + (name[0] === 'N' ? R.aisle_front.least_north : R.aisle_front.least))
const overlap = ([a, b], [p, q]) => Math.min(b, q) - Math.max(a, p) > 0.6
export const facing = all.filter(p => p.behind).flatMap(part => {
  const next = parts[part.behind], same = next.belt === part.belt, middle = ([a, b]) => part.belt.at ? part.belt.at((a + b) / 2, part.list.at(-1).at) : 0
  const near = u => same ? next.front.some(f => overlap(f.u, u)) || part.name === 'W1' && vipRows.some(v => overlap(v.u, u)) : Boolean(next.front.some(f => { const p = middle(u), q = next.belt.at((f.u[0] + f.u[1]) / 2, next.list[0].at); return Math.hypot(p.x - q.x, p.y - q.y) < 6 }))
  return folded(part, part.rear.filter(({ u, line }) => part.floor - line.floor < 1.2 && near(u) && !platforms.some(p => p.tier.name === part.name && overlap([p.u0, p.u1], u)))).map(one => ({ ...one, s: one.line.at + R.aisle_front.behind }))
    .filter(({ spans, s }) => part.belt.run(spans.at(-1)[1], s) - part.belt.run(spans[0][0], s) > R.bar.thick)
})
const RAISED = ['E2', 'E3a', 'E3b', 'W3b', 'W3c'], reach = W.step.reach, early = (part, line) => line.row < part.list[0].row + 3
const desks = (part, [a, b]) => b - a > 1.5 && b - a < 1.8 && !mouths.some(m => m.tier.name === part.name && Math.min(Math.abs(m.u0 - b), Math.abs(m.u1 - a)) < 0.3)
export const behindRails = RAISED.flatMap(name => folded(parts[name], parts[name].front.filter(({ u, line }) => early(parts[name], line) && !desks(parts[name], u)))).map(one => ({ ...one, open: [false, false], s: one.line.at - reach + R.aisle_back.in, top: one.line.floor + R.aisle_back.rise }))
const isAisle = ({ u0, u1 }) => u1 - u0 - 2 * W.landing.side > 0.9 && u1 - u0 < 2.4
export const landings = RAISED.flatMap(name => {
  const part = parts[name], aisles = aislesOf(part); return slabs.filter(slab => slab.tier === name && isAisle(slab)).flatMap(slab => {
    const middle = (slab.u0 + slab.u1) / 2, u = aisles.find(({ u: [a, b] }) => middle > a && middle < b && a >= slab.u0 && b <= slab.u1)?.u ?? [slab.u0 + W.landing.side, slab.u1 - W.landing.side], first = part.list.find(l => Math.abs(l.at - reach - slab.s1) < 0.1); if (!first) return []
    const sides = [-1, 1].map(side => {
      const k = side < 0 ? 1 : 0, off = v => (v - u[1 - k]) * side, rail = behindRails.find(r => r.part === part && off((k ? r.spans.at(-1) : r.spans[0])[k]) > -0.2 && off((k ? r.spans.at(-1) : r.spans[0])[k]) < 1)
      if (rail && rail.line.at < first.at - 0.3) { rail.open[k] = true; return { rail, u: (k ? rail.spans.at(-1) : rail.spans[0])[k] } }
      const from = u[1 - k], arm = R.landing.arm * (first.floor - slab.low), space = side * (part.belt.run(from + side * arm, slab.s0) - part.belt.run(from, slab.s0))
      return { short: space < arm * R.landing.middle || part.front.some(f => early(part, f.line) && desks(part, f.u) && off(f.u[k]) > -0.2 && off(f.u[k]) < 1) }
    })
    return [{ part, u, first, sides, s: slab.s0 + 0.05, slab }]
  })
})
function landing(mesh, { part: { belt }, u: [a, b], first, sides, s, slab }) {
  const { z: floor, low } = slab, foot = u => slab.sides.find(({ from, to }) => (u - from) * (u - to) <= 0)?.z ?? low
  const { rise, arm, slope, tip, post, middle } = R.landing, z = first.floor + rise, at = (u, h) => point(belt, u, s, h), long = arm * (first.floor - low)
  const ends = sides.map(({ rail, u, short }, k) => {
    const side = k ? 1 : -1, from = k ? b : a, wide = short ? R.landing.short : long; if (rail) return [u, u + side * JOIN].map(v => point(belt, v, rail.s, rail.top))
    const to = from + side * wide
    if (!short) {
      const m = mix(from, to, middle), span = v => belt.run(v, s) - belt.run(from, s)
      stem(mesh, at(m, foot(m)), at(m, z - wide * slope * span(m) / span(to)))
    }
    return [z - wide * slope, z - wide * slope - tip].map(h => at(to, h))
  })
  bar(mesh, [...ends[0].toReversed(), at(a, z), at(b, z), ...ends[1]]); for (const u of [a + post, b - post]) stem(mesh, at(u, floor), at(u, z))
}
const loops = ['E3a', 'E3b', 'W3b'].flatMap(name => {
  const { rows, belt } = tiers[name]
  return aislesOf(parts[name]).flatMap(({ u: [a, b], lines }) => lines.filter((_, i) => i % R.loop.every === 0).flatMap(line => {
    const i = rows.findIndex(r => r.row === line.row)
    return [a + R.loop.beside, b - R.loop.beside].map(u => ({ belt, u, row: rows[i], next: rows[i + 1] }))
  }))
})
const inAisle = (row, u) => row.cells.some(c => c.kind === 'aisle' && u >= c.a && u <= c.b)
const stepAt = (row, next, u, s) => next && s >= next.s0 - W.step.half && inAisle(row, u) && inAisle(next, u) ? (row.z + next.z) / 2 : row.z
function loop(mesh, { belt, u, row, next }) {
  const { high, wide, from } = R.loop, s = Math.min(row.at + from, row.s1 - wide - R.bar.stem / 2), z = row.z, radius = wide / 2
  const foot = point(belt, u, s, z), back = point(belt, u, s + wide, z), [dx, dy] = unit(less(back, foot))
  const arc = evenly(0, Math.PI, Math.PI / 10).map(t => {
    const x = Math.cos(t), y = Math.sin(t)
    return { p: point(belt, u, s + radius * (1 - x), z + high + radius * (y - 1)), way: [dx * y, dy * y, x] }
  })
  stem(mesh, foot, arc[0].p)
  for (const [a, b] of pairs(arc)) mesh.pipes.add(a.p, b.p, R.bar.stem / 2, steel, { ways: [a.way, b.way], round: [0, 0] })
  stem(mesh, arc.at(-1).p, up(back, stepAt(row, next, u, s + wide) - z))
}
const openings = mouths.filter(m => m.board || m.walk || m.name === 'gate_main_pitch' || m.name === 'gate_back_center')
function opening(mesh, m) {
  const { tier: { belt }, u0, u1, walk, panel } = m, { line: high, over, gap, thick, drop, end: back } = R.vomitory, half = (m.thick ?? W.mouth.thick) / 2, [p, q] = [u0 + half, u1 - half], end = walk ? walk.s0 : panel.s + (back[m.name] ?? 0.06)
  const limit = walk ? walk.s0 : panel.s, wall = mouthTop(walk ? { ...m, over: W.mouth.trench } : m, limit), edge = along(wall), start = wall[0][0] + 0.08
  const slope = m.z ? along(mouthTop({ ...m, over: high[belt.name[0]] }, limit)) : edge, top = s => Math.max(edge(s) + over, slope(s)), foot = s => s > limit ? panel.top : edge(s)
  const line = u => [point(belt, u, start, edge(start)), ...[start, ...wall.slice(1, -1).map(([s]) => s), end].map(s => point(belt, u, s, top(s)))]
  if (walk) for (const u of [p, q]) bar(mesh, [...line(u), point(belt, u, end, edge(end))], thick)
  else { const low = top(end) - drop, corner = [[p, 0.08], [q, -0.08]].map(([u, by]) => point(belt, u + by, end, low)); bar(mesh, [...line(p), ...corner, ...line(q).toReversed()], thick); for (const u of evenly(p, q, gap).slice(1, -1)) stem(mesh, point(belt, u, end, Math.min(low - 0.1, panel.top)), point(belt, u, end, low), thick) }
  for (const u of [p, q]) for (const s of evenly(start, end, gap).slice(1, walk ? -1 : undefined)) stem(mesh, point(belt, u, s, foot(s)), point(belt, u, s, top(s)), thick)
}

const upperMain = [...[-1, 1].map(side => ({ u: R.upper_main.x.map(v => v * side).sort((p, q) => p - q), s: W.upper.center.at + R.upper_main.in, top: W.upper.center.top })), ...[W.upper.wing_south, W.upper.wing_north].map(({ from, to, top }) => ({ u: [from + 0.3, to - 0.3], s: decks.main.rows.get(41).at - reach - W.upper.thick / 2, top }))]
const main = decks.main, rowsOf = (stand, tier) => blocks.filter(b => b.code.startsWith(`${stand}-`)).flatMap(b => [...b.lines].filter(([row]) => tier.includes(row)).map(([row, line]) => ({ b, row, line })))
const words = (mesh, belt, text, [a, b], s, [low, high], colour, look) => letters(mesh, text, [point(belt, b, s, low), point(belt, a, s, low), point(belt, a, s, high), point(belt, b, s, high)], colour, look)
const posted = (mesh, foot, head, way, [broad, thin], colour) => { const [x, y] = [way[0] * broad / 2, way[1] * broad / 2], mid = lerp(foot, head, 0.5); mesh.box(mid, [x, y, 0], [-way[1] * thin / 2, way[0] * thin / 2, 0], [0, 0, (head[2] - foot[2]) / 2], colour, KIND.steel) }

function wineRail(mesh, b, row) {
  const { rise, out, end, gap, post } = R.wine, line = b.lines.get(row), ahead = toPitch(b.deck, 0, -1), way = [ahead.x, ahead.y]
  for (const [from, to] of line.runs.map(runEdges)) {
    const at = (u, h) => point(b.deck, u, line.at - reach + 0.05, line.floor + h), [a, c] = [from - out, to + out], nodes = [a, a + end, ...evenly(a + end, c - end, gap).slice(1, -1), c - end, c].map(u => Math.min(c - 0.05, Math.max(a + 0.05, u)))
    bar(mesh, [at(a, rise), at(c, rise)], R.bar.thick); for (const u of nodes) posted(mesh, at(u, 0), at(u, rise), way, post, steel)
  }
}
function lowVip(mesh) {
  const { belt, u: [a, b], s: [s0, s1], z: [z0, z1] } = vipSide, { at, thick } = R.vip.rear, { gap } = R.aisle_front, foot = tiers.VD.last.z, top = aisleTop('W1')
  const { rows } = tiers.W1, ground = (u, s) => {
    if (s === s0) return W.front.mid_top
    const i = rows.findLastIndex(r => r.s0 <= s)
    return inAisle(rows[i], u) ? stepAt(rows[i], rows[i + 1], u, s) : foot
  }
  bar(mesh, [point(belt, a, at, top), point(belt, b, at, top)], thick, wine, [0, 0])
  for (const u of evenly(a, b, gap.main)) stem(mesh, point(belt, u, at, ground(u, at)), point(belt, u, at, top))
  for (const u of [a, b]) {
    bar(mesh, [point(belt, u, s0, z0), point(belt, u, s1, z1)], 0.04, steel, [0, 0])
    for (const t of evenly(0, 1, gap.main / (s1 - s0))) {
      const s = mix(s0, s1, t)
      stem(mesh, point(belt, u, s, ground(u, s)), point(belt, u, s, mix(z0, z1, t)))
    }
  }
}
function deckRail(mesh, { tier: { belt, name }, u0, u1, rows, z, s0, s1 }, { rise, gap }, colour) {
  const [lo, hi] = parts[name].list.findLast(l => l.row < rows[0].row).spans.find(u => overlap(u, [u0, u1]))
  const inset = W.wheelchair.thick + R.bar.stem / 2, a = Math.max(lo, u0 + inset), b = Math.min(hi, u1 - inset)
  const s = s0 + 0.09, rear = s1 + 0.1, at = (u, s, h = rise) => point(belt, u, s, z + h)
  bar(mesh, [at(a, rear, 0), at(a, rear), at(a, s), at(b, s), at(b, rear), at(b, rear, 0)], R.bar.thick, colour)
  for (const u of evenly(a, b, gap)) stem(mesh, at(u, s, 0), at(u, s), R.bar.stem, colour); for (const u of [a, b]) for (const v of evenly(s, rear, gap).slice(1, -1)) stem(mesh, at(u, v, 0), at(u, v), R.bar.stem, colour)
}
const chairsOf = row => rowsOf('W3', [row]).filter(({ b }) => b.code === 'W3-211').flatMap(({ b, line }) => { const edges = line.runs.map(runEdges).sort((p, q) => p[0] - q[0]); return edges.map(u => ({ b, line, u })) })

const added = belts.S1, southRows = [...added.rows].sort(([p], [q]) => p - q), southAisles = pairs(blocks.filter(b => b.code.startsWith('S1-')).flatMap(b => b.lines.get(southRows[0][0]).runs.map(runEdges)).sort((p, q) => p[0] - q[0])).map(([p, q]) => (p[1] + q[0]) / 2)
const [southStage] = frontWalls.added, southPanels = pairs([added.left + R.south.gate / 2, ...southAisles.toReversed(), added.right - R.south.gate / 2]).map(([a, b]) => [a - R.south.gate / 2, b + R.south.gate / 2])
function fence(mesh, at, long, [low, high], bars) {
  bar(mesh, [at(0, high), at(long, high)], 0.045, pale, [0, 0]); bar(mesh, [at(0, low), at(long, low)], 0.035, pale, [0, 0])
  const n = Math.max(1, Math.round(long / 2 * bars)); for (let i = 1; i <= n; i++) { const u = long * i / (n + 1); mesh.pipes.add(at(u, low), at(u, high), R.south.bar / 2, pale, { round: [0, 0] }) }
}
function southFence(mesh) {
  const { post, gap, bars, top, low } = R.south, s = southStage.at + post / 2, floor = southStage.top
  for (const [a, b] of southPanels) {
    const n = Math.floor((a - b) / gap + 0.15), rest = a - b - n * gap, nodes = rest > 0.3 ? [a, ...Array.from({ length: n + 1 }, (_, i) => a - rest - i * gap)] : evenly(a, b, gap)
    for (const u of nodes) posted(mesh, point(added, u, s, floor), point(added, u, s, floor + top), [1, 0], [post, post], pale)
    for (const [q, p] of pairs(nodes)) fence(mesh, (t, h) => point(added, p + post / 2 + t, s, floor + h), q - p - post, [low, top - 0.03], bars)
  }
}
function southSide(mesh) {
  const { high, out } = R.south.side
  for (const side of [-1, 1]) for (const [i, [, { at, floor }]] of southRows.entries()) {
    const u = (side < 0 ? added.right : added.left) + side * out, next = southRows[i + 1]?.[1], s = [at - 0.6, next && next.at - at < 1.2 ? next.at - 0.6 : at + 0.2], spot = (t, h) => point(added, u, s[0] + t, floor + h)
    posted(mesh, spot(0, 0), spot(0, high), [1, 0], [0.05, 0.05], pale); if (i < 3) fence(mesh, spot, s[1] - s[0], [0.1, high - 0.03], 5); else bar(mesh, [spot(0, high - 0.02), spot(s[1] - s[0], high - 0.02)], 0.04, pale, [0, 0])
  }
}
function pitchBox(mesh, x, y) {
  const { wide, deep, high, low, posts, floor } = R.pitch_box
  for (const side of [-1, 1]) {
    const at = (t, h) => [x + side * wide / 2, y - deep * t, floor + 0.6 * t + h]
    for (const h of [high, low]) bar(mesh, [at(0, h), at(1, h)], 0.04, wine); for (const t of evenly(0, 1, 1 / (posts - 1))) stem(mesh, at(t, 0), at(t, high), 0.04, wine)
  }
}
function guideTexts(name, uppers, u) {
  const { belt } = uppers[0], own = openings.filter(m => m.tier.name === name).map(m => (m.u0 + m.u1) / 2).sort((p, q) => p - q), i = own.findIndex(c => Math.abs(c - u) < 0.1), ends = [i ? (own[i - 1] + u) / 2 : -Infinity, i < own.length - 1 ? (u + own[i + 1]) / 2 : Infinity]
  return [[u, ends[1]], [ends[0], u]].map(([a, b]) => {
    const rows = [], seats = []
    for (const p of uppers) for (const { b: block, row, line } of rowsOf(belt.name, p.list.map(l => l.row))) for (const { first, count, right, pitch } of line.runs) for (let n = 0; n < count; n++) { const at = belt.of(block.deck, right + n * pitch); if (at > a && at < b && Math.abs(at) < 66) { rows.push(row); seats.push(first + count - 1 - n) } }
    return rows.length ? [`${uppers[0].list[0].row}-${Math.max(...rows)}`, `${Math.min(...seats)}-${Math.max(...seats)}`] : undefined
  })
}
const guides = [['E2', ['E2'], 'E1'], ['E3a', ['E3a', 'E3b'], 'E2'], ['W2', ['W2'], 'W1'], ['N1', ['N1', 'N2']], ['S2', ['S2', 'S3']]].flatMap(([name, uppers, front]) => openings.filter(m => m.tier.name === name).flatMap(({ u0, u1 }) => {
  const mid = (u0 + u1) / 2, rail = front && facing.find(f => f.part.name === front && f.spans.some(([a, b]) => a < mid - 0.5 && b > mid + 0.5)); if (front && !rail) return []
  const { belt } = tiers[name], wall = name === 'N1' ? northWall : southWall, s = rail ? rail.s + 0.04 : wall.s + 0.15, top = rail ? aisleTop(rail.part.name) - R.guide.below : wall.top - 0.02
  return guideTexts(name, uppers.map(n => parts[n]), mid).map((text, i) => text && ({ belt: rail ? rail.part.belt : belt, u: mid + (i ? -1 : 1) * 0.53, s, top, text, colour: hex(R.guide.colours[name[0]]) })).filter(Boolean)
}))
function guide(mesh, { belt, u, s, top, text, colour }) {
  const [w, h] = R.guide.size, at = [u - w / 2, u + w / 2], low = top - h; panel(mesh, belt, at, s - 0.012, [low, top], colour); panel(mesh, belt, at.toReversed(), s, [low, top], colour)
  text.forEach((line, i) => { const long = 0.085 * line.length, from = u - long / 2; words(mesh, belt, line, [from, from + long], s + 0.005, i ? [low + 0.04, low + 0.15] : [top - 0.15, top - 0.04], colour) })
}
const PREFIX = { E: 'E', W: 'W', N: 'N', S: 'S' }
const tagged = blocks.filter(b => b.code.includes('-') && !b.code.startsWith('S1')).flatMap(b => {
  const own = all.find(p => b.code.startsWith(`${p.belt.name}-`) && p.list.some(l => l.row === b.rows[0]))?.list[0].row ?? b.rows[0]
  return b.rows.filter(row => row > 0 && row < 80 && row !== 38 && (row - own) % R.tag.every === 0).flatMap(row => {
    const line = b.lines.get(row), ends = line.runs.filter(r => r.count > 3 && specialChair(b.code, row, r.first) !== 'no_chair').flatMap(r => [[r.right, r.first + r.count - 1], [r.left, r.first]])
    return ends.filter(([, number]) => sideSeats.get(b).has(number)).map(([u, number]) => ({ b, line, u, text: ` ${PREFIX[b.code[0]]}-${row}-${number} ` }))
  })
})

const FABRIC = 69
export const looks = { rail_vip_cloth: [albedo(light.rail_vip_cloth), FABRIC], gate_board: [albedo(light.gate_board), FABRIC], wall_main_mid_board: [albedo(light.wall_main_mid_board), KIND.plain], wall_upper_wing_board: [albedo(light.wall_upper_wing_board), KIND.plain] }
export const pieces = {
  rail_front_back({ mesh }) { frontRail(mesh, 'back') },
  rail_corner_gate({ mesh }) { frontWalls.back.forEach((wall, i) => cornerGate(mesh, wall, corners[i ? 'se' : 'ne'])) },
  rail_front_main({ mesh }) { frontRail(mesh, 'main'); playerRail(mesh) },
  rail_front_north({ mesh }) { frontRail(mesh, 'north') },
  rail_front_south({ mesh }) { frontRail(mesh, 'south') },
  rail_aisle_front({ mesh }) { for (const one of facing) longRail(mesh, one.part.belt, one, one.s, aisleTop(one.part.name), one.part.floor, R.aisle_front.gap[sideOf(one.part.belt)]) },
  rail_aisle_back({ mesh }) { for (const one of behindRails) longRail(mesh, one.part.belt, one, one.s, one.top, one.line.floor, R.aisle_back.gap) },
  rail_landing({ mesh }) { for (const one of landings) landing(mesh, one) },
  rail_aisle_loop({ mesh }) { for (const one of loops) loop(mesh, one) },
  rail_vomitory({ mesh }) { for (const one of openings) opening(mesh, one) },
  rail_upper_main({ mesh }) { for (const { u, s, top } of upperMain) rail(mesh, main, u, s, top + R.upper_main.over, top, R.upper_main.gap) },
  rail_wine_rows({ mesh }) { for (const { b, row } of rowsOf('W3', R.wine.rows)) if (['W3-171', 'W3-251'].includes(b.code)) wineRail(mesh, b, row) },
  rail_vip_front({ mesh }) { const { before, rise, gap } = R.vip, floor = parts.W1.floor; for (const { deck, u, line } of vipRows) rail(mesh, deck, u, line.at - before, floor + rise, floor, gap, dark); lowVip(mesh) },
  rail_wheelchair({ mesh }) { for (const one of platforms) if (one.name === 'seat_wheelchair_deck') deckRail(mesh, one, R.wheelchair) },
  rail_premium({ mesh }) { for (const one of platforms) if (one.name === 'step_premium_deck') deckRail(mesh, one, R.premium) },
  rail_box8({ mesh }) { const { rise, gap, rows } = R.box8; for (const row of rows) for (const { b, line, u } of chairsOf(row)) rail(mesh, b.deck, u, line.at - reach + 0.05, line.floor + rise, line.floor, gap) },
  rail_south_front({ mesh }) { southFence(mesh) },
  rail_south_chain({ mesh }) {
    const { gate, top, post, chain: { colour, from, sag, sign: [w, h] } } = R.south, s = southStage.at + post / 2, high = southStage.top + top - from
    for (const u of southAisles) { bar(mesh, evenly(0, 1, 1 / 8).map(t => point(added, u + gate * (t - 0.5), s, high - 4 * sag * t * (1 - t))), 0.02, hex(colour), [0, 0]); plate(mesh, added, [u - w / 2, u + w / 2], s - 0.01, [high - sag - h, high - sag], white) }
  },
  rail_south_side({ mesh }) { southSide(mesh) },
  rail_pitch_box({ mesh }) { R.pitch_box.x.forEach((x, i) => pitchBox(mesh, x, R.pitch_box.y[i])) },
  rail_north_gate({ mesh }) {
    const { belt, first } = tiers.N1, { s: middle, top } = northWall, s = middle + W.north.thick / 2 + 0.03
    for (const { u: [p, q] } of aislesOf(parts.N1)) if (Math.abs(p + q) < 68) { const [a, b] = [-1, 1].map(k => (p + q + k * R.north_gate.wide) / 2); for (const h of [0.02, 0.32]) bar(mesh, [point(belt, a, s, top - h), point(belt, b, s, top - h)]); for (const v of [a, b]) stem(mesh, point(belt, v, s, first.z), point(belt, v, s, top + R.front.over.north)) }
  },
  rail_guide_sign({ mesh }) { for (const one of guides) guide(mesh, one) },
  seat_number_tag({ mesh }) {
    const { size: [w, h], behind, up: high, bend, lean, colour } = R.tag
    for (const { b, line, u, text } of tagged) {
      const at = (k, up) => point(b.deck, u + w * (0.5 - k), line.at + behind - bend * (2 * k - 1) ** 2 + lean * up, line.floor + high + up)
      for (const [i, glyph] of [...text].entries()) { const [p, q] = [i, i + 1].map(n => n / text.length); const cell = [at(p, -h / 2), at(q, -h / 2), at(q, h / 2), at(p, h / 2)]; if (glyph === ' ') mesh.quad(...cell, hex(colour), KIND.plain); else letters(mesh, glyph, cell, hex(colour), { dark: true }) }
    }
  },
  step_edge_bar({ mesh }) { const { high, gap, thick } = R.edge_bar; for (const { part, spans, line } of behindRails) if (part.name === 'E3b') for (const h of [high - gap, high]) bar(mesh, trace(part.belt, spans[0][0], spans.at(-1)[1], line.at - reach - 0.03, line.floor + h), thick) },
  wall_north_bracket({ mesh }) { const { x, y, count, z: [low, high], wide: w, colour } = R.bracket; for (let i = 0; i < count; i++) { const at = mix(...y, i / (count - 1)); mesh.beam([x[1], at, low], [x[0], at, high - 0.05], w, hex(colour), KIND.steel, 0.12) } }
}
export const kinds = `if (kind == ${FABRIC}) {
  if (u.y >= 1.5) {
    u.y -= 2.;
    float id = floor(u.x * .5), pick = hash(vec2(id, 4.));
    if (uBanner > .5 && pick > .22) {
      vec3 base = pick < .60 ? vec3(.73, .72, .67) : pick < .83 ? vec3(.022, .078, .34) : pick < .94 ? vec3(.67, .46, .03) : c;
      c = lettering(base, u, 2.6, 8. + mod(id * 7., 16.));
    }
  }
  float near = 1. - smoothstep(25., 65., far), hem = min(u.y, 1. - u.y);
  float along = u.x + .033 * noise(vec2(u.x * 2., u.y * 3.)) + .026 * (1. - u.y);
  float fold = noise(vec2(along * 5.2, .7 * u.y)) + .4 * noise(vec2(along * 14., 1.3 * u.y));
  c *= 1. + near * (.46 * (fold - .7) + .21 * band(hem - .018, .021) - .29 * band(hem - .033, .008));
  shade = .7 + .24 * smoothstep(0., .85, u.y);
}`
export const head = ``

export const pipe = {
  head: `
vec4 polish(vec3 c, vec3 p, float across, vec3 side, vec3 face) {
  if (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)) > .04 || c.g < .1 || c.g > .62) return vec4(0.);
  vec3 up = vec3(0., 0., 1.), v = normalize(p - uEye), sky = mix(uLow, uCloud.rgb, min(uCloud.a, 1.) * .6);
  vec3 ground = light(vec3(.078, .075, .07), p, up, .8), roof = light(vec3(.23, .22, .21), p, -up, .8), lawn = light(vec3(.105, .137, .078), vec3(p.xy * .45, 0.), up, 1.), seen = vec3(0.);
  float wide = max(.035, fwidth(across)), low = max(across - wide * .5, -.998), high = min(across + wide * .5, .998), sun = sunlit(p);
  vec2 ahead = inward(p.xy);
  for (float i = .5; i < 4.; i++) {
    float t = mix(low, high, i / 4.); vec3 r = reflect(v, normalize(side * t + face * sqrt(1. - t * t)));
    float go = dot(r.xy, ahead), field = smoothstep(.53, .87, go) * smoothstep(-.8, -.31, r.z) * (1. - smoothstep(-.28, .02, r.z));
    vec3 under = mix(ground * (.46 + .62 * abs(r.z)), lawn, field);
    vec3 over = mix(roof * (.45 + .64 * max(r.z, 0.)), mix(sky, uTop, smoothstep(.1, .8, r.z)), opening(p, r));
    float rim = abs(r.z - .24 * go);
    vec3 glint = (sky * .52 + uBounce * .41) * (1. - smoothstep(.012, .071, rim)) * smoothstep(.03, .61, go);
    if (uFlood > .15) glint += uFlood * glare(p) * .2 * smoothstep(.02, .31, r.z) * (1. - smoothstep(.4, .76, r.z)) * max(go, 0.);
    seen += mix(under, over, smoothstep(-.015, .08, r.z)) + glint + sun * uSunCol * (.013 + 1.2 * pow(max(dot(r, uSun), 0.), 45.));
  }
  float vertical = abs(cross(side, face).z);
  float toward = dot(side, normalize(vec3(ahead, .65) + uSun * .42)) * sign(across), lip = abs(across) + toward * .11;
  float edge = 1. - smoothstep(.04, .32, abs(lip - .71)), gleam = 1. - smoothstep(.01, .086, abs(lip - .8));
  vec3 strip = mix(sky, uBounce * 2., .36 + .34 * uFlood) * (.13 * edge + .27 * gleam);
  vec3 metal = c * seen * .6 + strip * (.55 + .45 * vertical) * (.58 + .48 * toward) * (1. - smoothstep(.04, .65, wide));
  return vec4(metal, mix(.91, .72, smoothstep(.15, 1.4, wide)));
}`,
  mirror: 'polish(vC, vP, vAcross, normalize(vSide), normalize(vFace))'
}
