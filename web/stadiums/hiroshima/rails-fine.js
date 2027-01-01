import { blocks, decks, stadium, toDeck, toPitch } from './geometry.js'
import { mix, pairs, point } from './pen.js'
import { backs, listed, runEdges } from './rails.js'
import { EXTRA, letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { along, grille } from '../../src/detail/rails.js'

const { rails: R, stands: W } = stadium.shell, hex = text => parseInt(text.slice(1), 16)
const steel = hex(R.bar.colour), plate = hex(R.bar.post.colour), dark = hex(R.bar.dark), black = hex(R.board.colour), cupColour = hex(R.bar.cup.colour), white = 0xe6e8ea, green = 0x0c7a48
const up = ([x, y, z], h) => [x, y, z + h], lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t)), unit = v => { const l = Math.hypot(...v); return v.map(c => c / l) }
const less = (p, q) => p.map((v, i) => v - q[i]), far = (p, q) => Math.hypot(...less(p, q))
function bar(mesh, points, thick = R.bar.thick, colour = steel, ends = {}) {
  const line = points.filter((p, i) => !i || far(p, points[i - 1]) > 1e-3), bent = [{ p: line[0] }]
  for (let i = 1; i < line.length - 1; i++) {
    const [a, b, c] = line.slice(i - 1, i + 2), reach = Math.min(R.bar.bend, far(a, b) * 0.45, far(b, c) * 0.45), [from, to] = [a, c].map(e => lerp(b, e, reach / far(b, e)))
    for (const t of [0, 1 / 3, 2 / 3, 1]) bent.push({ p: from.map((v, k) => v * (1 - t) ** 2 + 2 * b[k] * t * (1 - t) + to[k] * t * t), way: unit(from.map((v, k) => (b[k] - v) * (1 - t) + (to[k] - b[k]) * t)) })
  }
  bent.push({ p: line.at(-1) })
  for (const [i, [a, b]] of pairs(bent).entries()) { const own = unit(less(b.p, a.p)); mesh.pipes.add(a.p, b.p, thick / 2, colour, { ways: [a.way ?? own, b.way ?? own], round: [i ? 0 : ends.round?.[0] ?? 1, i < bent.length - 2 ? 0 : ends.round?.[1] ?? 1] }) }
}
const stem = (mesh, foot, head, thick = R.bar.stem, colour = steel) => bar(mesh, [foot, head], thick, colour, { round: [0, 0] })
const boundary = (run, i) => run.right + (i - 0.5) * run.pitch
const rod = bar
function post(mesh, foot, head, way, { foot: wide, head: narrow, thick } = R.bar.post, colour = plate) {
  const [x, y] = unit(way), at = (e, half, side) => [e[0] + x * half - y * side * thick / 2, e[1] + y * half + x * side * thick / 2, e[2]], [a, b] = [wide / 2, narrow / 2]
  const face = (...corners) => mesh.quad(...corners, colour, KIND.steel)
  face(at(foot, -a, 0), at(foot, a, -1), at(head, b, -1), at(head, -b, 0)); face(at(foot, a, 1), at(foot, -a, 0), at(head, -b, 0), at(head, b, 1)); face(at(foot, a, -1), at(foot, a, 1), at(head, b, 1), at(head, b, -1))
}
const back = deck => { const p = toPitch(deck, 0, 0), q = toPitch(deck, 0, 1); return [q.x - p.x, q.y - p.y] }
function cup(mesh, [x, y, z], { radius, high } = R.bar.cup, sides = 8) {
  const top = z + high / 2; mesh.pipes.add([x, y, z - high / 2], [x, y, top], radius, cupColour, { round: [0, 0] })
  for (const [r, h, colour] of [[radius, top, cupColour], [radius * 0.86, top + 0.003, 0x0b0c0e]]) {
    const ring = Array.from({ length: sides }, (_, i) => { const a = i / sides * 2 * Math.PI; return [x + r * Math.cos(a), y + r * Math.sin(a), h] })
    for (let i = 1; i + 2 < sides; i += 2) mesh.quad(ring[0], ring[i], ring[i + 1], ring[i + 2], colour, KIND.plain)
  }
}
const sign = (mesh, deck, text, [right, left], s, [low, high], colour, look) => letters(mesh, text, [point(deck, left, s, low), point(deck, right, s, low), point(deck, right, s, high), point(deck, left, s, high)], colour, look)

const kindOf = (b, front) => b.tier === 3 ? 'upper' : b.stand === 'back' ? 'back' : front > 20 ? 'wide' : 'cross'
const walks = blocks.flatMap(b => pairs(listed(b)).filter(([p, q]) => b.lines.get(q).at - b.lines.get(p).at > 1.3).map(([p, q]) => ({ b, deck: b.deck, front: { row: p, ...b.lines.get(p) }, rear: { row: q, ...b.lines.get(q) }, kind: kindOf(b, p) })))
const BAND = 23, crossed = walks.filter(w => w.rear.row !== BAND), balcony = walks.filter(w => w.rear.row === BAND && w.b.code !== '142'), bigMouth = walks.find(w => w.b.code === '142')
const LANDING = { south: 26, upper: 5 }, landed = w => w.rear.row === (w.kind === 'wide' ? LANDING.south : LANDING.upper)
const mouthOf = (deck, u) => W.mouths.list.find(m => decks[m.deck] === deck && u > m.u[0] - 3 && u < m.u[1] + 3)
const walkFloor = { cross: W.cross_aisle.floor, back: W.cross_aisle.floor, wide: W.wide_aisle.floor, upper: W.upper_aisle.floor }

function bays(count) {
  if (count < 4) return [0, count]
  const out = [0], odd = count % 2, before = odd ? Math.floor((count - 3) / 4) * 2 : count
  while (out.at(-1) < before) out.push(out.at(-1) + 2)
  if (odd) { out.push(before + 3); while (out.at(-1) < count) out.push(out.at(-1) + 2) }
  return out
}
function frontRail(mesh, deck, nodes, s, top, floor, { bare, round } = {}) {
  const { side, front, down } = R.aisle_front.bracket, way = back(deck), [first, last] = [nodes[0], nodes.at(-1)], tip = (u, sign) => point(deck, u + sign * side, s - front, top)
  bar(mesh, [point(deck, first, s, top), point(deck, last, s, top)])
  for (const [u, sign] of [[first, -1], [last, 1]]) rod(mesh, [point(deck, u, s, top), tip(u, sign), point(deck, u, s - 0.02, top - down)], 0.036)
  for (const u of nodes) if (u !== bare) { const ends = [point(deck, u, s, floor), point(deck, u, s, top)]; round ? stem(mesh, ...ends, R.bar.stem, plate) : post(mesh, ...ends, way) }
}
const frontOf = (w, run) => ({ nodes: bays(run.count).map(i => boundary(run, i)), s: w.front.at + R.aisle_front.behind, top: w.front.floor + R.aisle_front.rise[w.kind] })
const evenly = ([a, b], gap) => { const n = Math.max(1, Math.round((b - a) / gap)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)) }
function mainBays(run) {
  const inner = run.right > 0 ? -1 : 1, from = inner > 0 ? 0 : run.count, list = Array.from({ length: Math.floor(run.count / 2) + 1 }, (_, i) => boundary(run, from + inner * 2 * i))
  const bare = run.count % 2 ? boundary(run, from + inner * run.count) + inner * R.aisle_front.main_tip : undefined
  return { nodes: [...list, ...bare === undefined ? [] : [bare]].sort((a, b) => a - b), bare }
}
const openRun = b => { const run = b.lines.get(13).runs[0], next = b.lines.get(14)?.runs[0]; if (!next) return run; const count = run.count - next.count; return { ...run, count, right: run.right > 0 ? run.right : run.right + next.count * run.pitch } }
const mainMid = blocks.filter(b => b.deck.name === 'main' && listed(b).at(-1) === 13 || ['104', '110'].includes(b.code)).filter(b => b.code !== '107').map(b => {
  const line = b.lines.get(13); return { b, deck: b.deck, row: 13, ...mainBays(openRun(b)), s: line.at + R.aisle_front.main_behind, top: line.floor + R.aisle_front.rise.main, floor: line.floor }
})
const lastRow = b => listed(b).at(-1), wheel = [63, 64]
const deckRails = blocks.filter(b => b.tier === 1 && b.rows.some(row => wheel.includes(row)) || b.code === '137').map(b => {
  const line = b.lines.get(lastRow(b)), floor = b.stand === 'north' ? W.floor_3f.floor_north : W.floor_3f.floor, edges = line.runs.map(runEdges), ends = [Math.min(...edges.map(e => e[0])), Math.max(...edges.map(e => e[1]))]
  if (b.stand === 'back' && b.code !== '137') ends[ends[0] > 0 ? 0 : 1] += Math.sign(ends[0]) * R.back_deck.entry
  return { b, deck: b.deck, nodes: evenly(ends, R.back_deck.gap), s: line.at + R.aisle_front.behind, top: floor + R.back_deck.over, floor }
})

const views = blocks.filter(b => b.lines.has(62)).map(b => {
  const { thick, top_corner_view: wall } = W.parapet_3f, face = b.lines.get(24).at + stadium.shell.chairs.riser_behind; return { b, deck: b.deck, u: [b.right, b.left], s: face + thick * 0.35, inner: face + thick, wall, top: wall + R.corner_view.over }
})

function board(mesh, deck, [from, to], s, top, code, rows, side) {
  const [low, high] = [top - R.board.below - R.board.high, top - R.board.below], [a, b] = [from + 0.04, to - 0.04], tall = R.board.high, name = 0.24, list = 0.05 * rows.length, start = wide => side < 0 ? a + 0.05 : side > 0 ? b - 0.05 - wide : (a + b - wide) / 2
  for (const off of [-0.012, 0.012]) mesh.quad(point(deck, off < 0 ? b : a, s + off, low), point(deck, off < 0 ? a : b, s + off, low), point(deck, off < 0 ? a : b, s + off, high), point(deck, off < 0 ? b : a, s + off, high), black)
  for (const [text, wide, z0, z1] of [[code, name, 0.45, 0.92], [rows, list, 0.1, 0.38]]) { const u = start(wide); sign(mesh, deck, text, [u, u + wide], s + 0.016, [low + tall * z0, low + tall * z1], black) }
}
const boardsOf = (mesh, { b, deck, nodes, s, top, rows, middle }) => {
  board(mesh, deck, [nodes[0], nodes[1]], s, top, b.code, rows, -1); if (nodes.length > 2) board(mesh, deck, nodes.slice(-2), s, top, b.code, rows, 1)
  const k = Math.floor((nodes.length - 1) / 2); if (middle) board(mesh, deck, [nodes[k], nodes[k + 1]], s, top, b.code, rows, 0)
}

const lanes = ['south', 'main_upper', 'back_upper'].flatMap(name => {
  const south = name === 'south', first = south ? 27 : 6, list = blocks.filter(b => b.deck.name === name && b.lines.has(first)).sort((p, q) => p.right - q.right)
  const edge = (b, side) => { const all = b.lines.get(first).runs.map(runEdges); return side > 0 ? Math.max(...all.map(e => e[1])) : Math.min(...all.map(e => e[0])) }
  const between = pairs(list).map(([p, q]) => ({ right: p, left: q, u: (edge(p, 1) + edge(q, -1)) / 2 }))
  const ends = south ? [{ left: list[0], u: edge(list[0], -1) - 0.5 }, { right: list.at(-1), u: edge(list.at(-1), 1) + 0.5 }] : []
  return [...between, ...ends].map(lane => ({ ...lane, deck: decks[name], south, first }))
})
const walkBy = (b, south) => crossed.find(w => w.b === b && w.kind === (south ? 'wide' : 'upper'))
const gates = lanes.flatMap(lane => {
  const [r, l] = [lane.right, lane.left].map(b => b && walkBy(b, lane.south)), to = l && !landed(l) ? 1 : r && !landed(r) ? -1 : 0; if (!to) return []
  const beside = to > 0 ? r : l, line = lane.south ? { z: decks.south.rows.get(LANDING.south).floor, edge: W.wide_aisle.back } : { z: lane.deck.rows.get(LANDING.upper).floor, edge: W.upper_aisle.back }
  return [{ ...lane, to, beside, z: line.z, s: line.edge - R.stair_gate.before }]
})

const MOVABLE = ['141', '140', '139', '138', '137', '136']
const rearRuns = crossed.filter(w => !MOVABLE.includes(w.b.code)).flatMap(w => w.rear.runs.map(run => {
  const [from, to] = runEdges(run), all = w.rear.runs.map(runEdges), gated = w.kind === 'wide' || w.kind === 'upper', mouth = w.rear.runs.length > 1 && mouthOf(w.deck, (from + to) / 2)
  const end = side => {
    const u = side < 0 ? from : to, outer = all.every(e => side < 0 ? e[0] >= u - 0.01 : e[1] <= u + 0.01)
    if (!outer) return { u: u + side * 0.02, reach: mouth ? (side < 0 ? mouth.u[1] + W.mouths.thick / 2 : mouth.u[0] - W.mouths.thick / 2) : u, shape: 'wall' }
    const gate = gated && gates.find(g => g.deck === w.deck && Math.abs(g.u - u) < 1.1)
    if (gate && landed(w)) return { u: gate.u - side * R.stair_gate.join, shape: 'gate' }
    return { u: u - side * R.aisle_back.inset, shape: gated ? 'plain' : 'bend' }
  }
  return { w, run, ends: [end(-1), end(1)], short: Boolean(mouth), s: w.rear.at - R.aisle_back.front, tops: R.aisle_back.rise.map(h => w.rear.floor + h), floor: walkFloor[w.kind] }
}))
function rearRail(mesh, { w, run, ends: [right, left], s, tops: [top, low], floor }) {
  const { deck } = w, way = back(deck), { front, z } = R.aisle_back.bend, at = (u, h) => point(deck, u, s, h)
  const foot = end => end.shape === 'bend' ? end.u + (end === right ? 1 : -1) * R.aisle_back.bend.post : end.u, [a, b] = [foot(right), foot(left)]
  bar(mesh, [at(right.reach ?? right.u, top), at(left.reach ?? left.u, top)]); bar(mesh, [at(a, low), at(b, low)])
  const inside = bays(run.count).slice(1, -1).map(i => boundary(run, i)).filter(u => u > right.u + 0.3 && u < left.u - 0.3)
  for (const u of [a, ...inside, b]) post(mesh, at(u, floor), at(u, top), way)
  for (const end of [right, left]) if (end.shape === 'bend') bar(mesh, [at(end.u, top), point(deck, end.u, s - front, w.rear.floor + z), point(deck, end.u, s - front, floor)])
}

const front = { thick: W.front.thick }
function wallAt(b, u) {
  if (b.stand === 'main' || b.stand === 'back') {
    if (b.code === '107') return [W.tunnel.mouth, W.front.over_tunnel.inner]
    if (b.stand === 'main' && Math.abs(u) < 20.7) return [44.7, W.front.recess.inner]
    return [b.stand === 'back' && -u < -31.03 && -u > -50.01 ? 43 : 41.99, W.front.long.inner]
  }
  return [60.51, W.front.side.inner]
}
const cups = (mesh, deck, run, s, z) => { for (let i = 0; i < run.count; i++) cup(mesh, point(deck, boundary(run, i) + 0.08, s, z)) }

const beside = (deck, u, s) => rearRuns.find(r => r.w.deck === deck && Math.abs(r.s - s) < 0.2 && r.ends.some(e => Math.abs(e.reach - u) < 0.05))
function mouthSide(mesh, deck, inner, out, { thick, floor }, [[s0, z0], [s1, z1]]) {
  const u = inner + out * thick / 2, { over, gap, inset, ahead, thick: round, post: size } = R.mouth, p = toPitch(deck, 0, 0), q = toPitch(deck, 1, 0), way = [q.x - p.x, q.y - p.y], at = (e, h) => point(deck, u, e, mix(z0, z1, (e - s0) / (s1 - s0)) + h)
  const next = beside(deck, u, s0), end = next?.s ?? s0 - ahead
  bar(mesh, [at(s1, over), at(end, over), point(deck, u, end, next?.tops[0] ?? floor)], round)
  for (const e of evenly([s0 + inset, s1 - inset], gap)) post(mesh, at(e, -0.02), at(e, over), way, size)
}

const shift = (points, off) => { const [p, q] = [points[0], points.at(-1)], [x, y] = unit([q[0] - p[0], q[1] - p[1]]); return points.map(([a, b, ...rest]) => [a - y * off, b + x * off, ...rest]) }
const outward = (points, off) => { const far = shift(points, off), away = l => Math.hypot(l[0][0] + l.at(-1)[0], l[0][1] + l.at(-1)[1]); return away(far) > away(points) ? far : shift(points, -off) }
function lineRail(mesh, points, tops, gap, foot, { thick = R.bar.stem, colour, edge = 0 } = {}) {
  for (const h of tops) bar(mesh, points.map(p => up(p, h)), thick === R.bar.stem ? undefined : thick, colour)
  for (const p of along(points, gap, edge)) stem(mesh, up(p, foot), up(p, tops[0]), thick, colour)
}
const gateWalls = Object.entries(W.gate_walls.tops).map(([name, tops]) => {
  const corner = name.split('_')[0], other = Object.entries(W.gate_walls.tops).find(([key]) => key !== name && key.startsWith(corner))[1], mid = l => lerp(l[0], l.at(-1), 0.5), gap = l => Math.hypot(...[0, 1].map(k => mid(l)[k] - mid(other)[k]))
  const [p, q] = [1, -1].map(side => shift(tops, side * W.gate_walls.thick / 2)); return { name, line: gap(p) > gap(q) ? p : q }
})
const cornerFronts = [...Object.values(W.gate_beams.lines), W.gate_beams.se_back].map(line => outward(line, W.gate_beams.thick / 2 + 0.03).map(([x, y]) => [x, y, 0]))
const terraceLine = pairs(W.terrace_front.line).map(line => outward(line, R.terrace.out).map(([x, y]) => [x, y, 0]))
const onLine = (deck, u) => { for (const [p, q] of terraceLine) { const [a, b] = [p, q].map(([x, y]) => toDeck(deck, { x, y })), t = (u - a.u) / (b.u - a.u); if (t >= 0 && t <= 1 && Math.abs(a.s - b.s) < 1) return mix(a.s, b.s, t) } }

const terraceLanes = ['main_terrace', 'back_terrace'].flatMap(name => {
  const list = blocks.filter(b => b.deck.name === name && b.lines.has(1) && b.lines.has(3)).sort((p, q) => p.right - q.right)
  return pairs(list).map(([p, q]) => ({ deck: decks[name], u: [Math.max(...p.lines.get(1).runs.map(r => runEdges(r)[1])), Math.min(...q.lines.get(1).runs.map(r => runEdges(r)[0]))], low: q.lines.get(1), high: q.lines.get(3) })).filter(({ u: [a, b] }) => b - a > 0.6)
})
const partyLanes = pairs(blocks.filter(b => ['423', '424', '425', '426', '433', '434', '435', '436'].includes(b.code)).sort((p, q) => p.right - q.right)).filter(([p, q]) => q.right - p.left < 3).map(([p, q]) => ({ deck: p.deck, u: (p.left + q.right) / 2 }))

const face = (mesh, deck, [from, to], s, [low, high], colour) => mesh.quad(point(deck, from, s, low), point(deck, to, s, low), point(deck, to, s, high), point(deck, from, s, high), colour)
const darkBox = (mesh, { at, aim }, [wide, high, deep]) => { const [x, y] = unit(aim.slice(0, 2)); mesh.box([at[0] - x * deep / 2, at[1] - y * deep / 2, at[2]], [-y * wide / 2, x * wide / 2, 0], [x * deep / 2, y * deep / 2, 0], [0, 0, high / 2], 0x17181b) }
const adRow = (mesh, spans, colours, draw) => { let k = 0; for (const [a, b] of spans) for (const [p, q] of pairs(evenly([a, b], 4))) draw(p + 0.03, q - 0.03, hex(colours[k++ % colours.length])) }

export const looks = { rail_upper_back: [0xdfe8ee, EXTRA.pane] }
export const pieces = {
  rail_ns_front({ mesh }) {
    const { s, top, gap } = R.front_sides, points = stadium.plan.front_wall, foot = W.front.side.inner - 0.35
    const south = [[-58, 40.78], [-60.51, 38.27], [-60.51, -38.56]], north = [[60.51, -38.76], [60.51, 41.48]], off = s - 60.51
    lineRail(mesh, north.map(([x, y]) => [x + off, y, 0]), [top], gap, foot); lineRail(mesh, south.slice(1).map(([x, y]) => [x - off, y, 0]), [top], gap, foot); lineRail(mesh, outward(south.slice(0, 2), off).map(([x, y]) => [x, y, 0]), [top], gap, foot)
  },
  rail_107_front({ mesh }) {
    const { s, top, half, gap, side } = R.front_107, { deck, lines, rows } = blocks.find(b => b.code === '107'), floor = lines.get(rows[0]).floor
    const [[y0, z0], [y1, z1]] = W.tunnel.wall.top, wall = a => mix(z0, z1, (-a - y0) / (y1 - y0)), ends = [-1, 1].map(k => k * (half + 0.05)), over = a => wall(a) + side.over
    bar(mesh, [point(deck, ends[0], s, top), point(deck, ends[1], s, top)])
    for (const u of evenly([-half + 0.3, half - 0.3], gap)) post(mesh, point(deck, u, s, floor), point(deck, u, s, top), back(deck))
    for (const u of ends) { bar(mesh, [point(deck, u, s, top), point(deck, u, side.bend, over(side.bend)), point(deck, u, side.end, over(side.end))]); for (const a of evenly(side.posts, side.gap)) post(mesh, point(deck, u, a, wall(a) - 0.02), point(deck, u, a, over(a)), back(deck)) }
  },
  rail_wall_cups({ mesh }) {
    for (const b of blocks.filter(b => ['main', 'back', 'south', 'north'].includes(b.deck.name))) {
      const line = b.lines.get(b.rows[0]); if (b.rows[0] > 8) continue
      for (const run of line.runs) { const [wall, top] = wallAt(b, (run.left + run.right) / 2); cups(mesh, b.deck, run, wall + front.thick + R.wall_cups.out, top - R.wall_cups.below) }
    }
  },
  rail_aisle_front({ mesh }) { for (const w of crossed) for (const run of w.front.runs) { const { nodes, s, top } = frontOf(w, run); frontRail(mesh, w.deck, nodes, s, top, walkFloor[w.kind], { round: w.kind === 'back' }) } },
  rail_main_mid({ mesh }) { for (const { deck, nodes, s, top, floor, bare } of mainMid) frontRail(mesh, deck, nodes, s, top, floor, { bare }) },
  rail_back_deck({ mesh }) {
    for (const w of [...balcony, bigMouth]) for (const run of w.front.runs) { const { nodes, s } = frontOf(w, run); frontRail(mesh, w.deck, nodes, s, W.balcony.floor + R.back_deck.balcony_over, W.balcony.floor, { round: w === bigMouth }) }
    for (const { deck, nodes, s, top, floor } of deckRails) { bar(mesh, [point(deck, nodes[0], s, top), point(deck, nodes.at(-1), s, top)]); for (const u of nodes) post(mesh, point(deck, u, s, floor), point(deck, u, s, top), back(deck)) }
  },
  rail_aisle_board({ mesh }) {
    for (const w of [...crossed, ...balcony, bigMouth]) for (const run of w.front.runs) { const { nodes, s, top } = frontOf(w, run); boardsOf(mesh, { b: w.b, deck: w.deck, nodes, s, top: w.rear.row === BAND ? W.balcony.floor + R.back_deck.balcony_over : top, rows: `${w.kind === 'wide' ? 17 : listed(w.b)[0]}-${w.front.row}`, middle: w.rear.runs.length > 1 }) }
    for (const m of mainMid) boardsOf(mesh, { ...m, rows: `${listed(m.b)[0]}-13` })
  },
  rail_aisle_back({ mesh }) { for (const r of rearRuns) if (!r.short) rearRail(mesh, r) },
  rail_mouth_short({ mesh }) { for (const r of rearRuns) if (r.short) rearRail(mesh, r) },
  rail_aisle_cups({ mesh }) { for (const { w, run, s, tops } of rearRuns) cups(mesh, w.deck, run, s - 0.06, tops[1] - R.aisle_back.cup) },
  rail_stair_gate({ mesh }) {
    const { width, tops, reach, down } = R.stair_gate, half = width / 2
    for (const { deck, u, s, z, to, beside, left, right } of gates) {
      const way = back(deck), at = (v, h) => point(deck, v, s, z + h), [top, second] = tops
      for (const v of [u - half, u + half]) post(mesh, at(v, -0.12), at(v, top), way, { foot: 0.12, head: 0.05, thick: 0.02 })
      for (const h of tops) if (h !== second) bar(mesh, [at(u - half, h), at(u + half, h)], h === top ? undefined : 0.036)
      const far = u + to * (half + reach), low = [far + to * down.run, second - down.drop]
      bar(mesh, [at(low[0], low[1] - down.post), at(...low), at(far, second), at(u - to * (half + reach), second)])
      const joined = beside && landed(beside) ? point(deck, u - to * R.stair_gate.join, beside.rear.at - R.aisle_back.front, beside.rear.floor + R.aisle_back.rise[0]) : (to > 0 ? right : left) && at(u - to * R.stair_gate.join, R.aisle_back.rise[0])
      if (joined) { bar(mesh, [at(u - to * (half + reach), second), joined]); if (!beside || !landed(beside)) post(mesh, up(joined, -R.aisle_back.rise[0]), joined, way) }
    }
  },
  rail_stair_side({ mesh }) {
    const { every, from, inset, s, high: [h0, h1], thick } = R.stair_side
    for (const { deck, left, right, south } of lanes) for (const [b, side] of [[left, -1], [right, 1]]) for (const row of b ? listed(b) : []) {
      const [start, [s0, s1]] = south ? [from.south, s.south] : [from.upper, s.upper]; if (row < start || (row - start) % every) continue
      const { at, floor, runs } = b.lines.get(row), edges = runs.map(runEdges), u = side < 0 ? Math.min(...edges.map(e => e[0])) : Math.max(...edges.map(e => e[1])), v = u + side * inset
      if (Math.abs(u - (side < 0 ? b.right : b.left)) > 1.2) continue
      rod(mesh, [point(deck, v, at + s0, floor), point(deck, v, at + s0, floor + h0), point(deck, v, at + s1, floor + h1), point(deck, v, at + s1, floor)], thick)
    }
  },
  rail_upper_front({ mesh }) {
    const { s, top, gap, foot } = R.upper_front, [south] = W.upper_sides.south[0], [north] = W.upper_sides.north[0]
    for (const side of [-1, 1]) lineRail(mesh, [[south + 0.1, side * s, 0], [north - 0.1, side * s, 0]], [top], gap, foot)
  },
  rail_upper_front_gate({ mesh }) {
    const { s, gate: { top, wide }, foot } = R.upper_front, middles = name => pairs(blocks.filter(b => b.deck.name === name && b.lines.has(1)).sort((p, q) => p.right - q.right).flatMap(b => b.lines.get(1).runs.map(runEdges)).sort((p, q) => p[0] - q[0])).filter(([p, q]) => q[0] - p[1] > 0.8 && q[0] - p[1] < 2).map(([p, q]) => (p[1] + q[0]) / 2)
    for (const name of ['main_upper', 'back_upper']) for (const u of middles(name)) { const at = (v, z) => point(decks[name], v, s + 0.03, z), [a, b] = [u - wide / 2, u + wide / 2]; rod(mesh, [at(a, foot), at(a, top), at(b, top), at(b, foot)], 0.042) }
  },
  rail_terrace({ mesh }) { for (const line of terraceLine) lineRail(mesh, line, [R.terrace.top], R.terrace.gap, R.terrace.foot) },
  rail_terrace_plate({ mesh }) {
    const [wide, high] = R.terrace.plate, { thick, slope, top } = W.terrace_front, face = Math.hypot(thick, slope), at = d => [thick * d / face - R.terrace.out + 0.004, top - slope * d / face + 0.003], [upper, lower] = [0.03, 0.03 + high].map(at)
    for (const b of blocks.filter(b => ['419', '420', '438', '439', '451', '452'].includes(b.code))) {
      const list = b.lines.get(51).runs.map(r => (r.left + r.right) / 2).sort((p, q) => p - q)
      for (let i = 0; i + 1 < list.length; i += 2) { const u = (list[i] + list[i + 1]) / 2, s = onLine(b.deck, u); if (s) letters(mesh, `${b.code}-${'ABCD'[list.length / 2 - 1 - i / 2]}`, [[1, lower], [-1, lower], [-1, upper], [1, upper]].map(([k, [d, z]]) => point(b.deck, u + k * wide / 2, s + d, z)), black) }
    }
  },
  rail_terrace_stair({ mesh }) {
    const { high, frame } = R.terrace_stair
    for (const { deck, u: [, u1], low, high: upper } of terraceLanes) {
      const u = u1 - 0.1, at = (s, z) => point(deck, u, s, z), [s0, s1] = [low.at - 0.1, upper.at - 0.2], [z0, z1] = [low.floor, upper.floor]
      rod(mesh, [at(s0, z0), at(s0, z0 + high), at(s1, z1 + high), at(s1 + frame, z1 + high), at(s1 + frame, z1)], 0.04); rod(mesh, [at(s1, z1), at(s1, z1 + high)], 0.04)
      for (const h of [0.35, 0.65]) rod(mesh, [at(s1, z1 + h), at(s1 + frame, z1 + h)], 0.03)
    }
  },
  rail_mouth_side({ mesh }) {
    for (const { deck, u, s, top } of W.mouths.list) for (const k of [0, 1]) mouthSide(mesh, decks[deck], u[k], k ? 1 : -1, W.mouths, s.map((e, i) => [e, top[i]]))
    for (const { u, top } of W.back_mouth.walls) mouthSide(mesh, decks.back, u, Math.sign(u), W.back_mouth, top)
  },
  rail_mouth_top({ mesh }) {
    const over = (deck, [from, to], s, z, gap, rise) => { bar(mesh, [point(deck, from, s, z + rise), point(deck, to, s, z + rise)]); for (const u of evenly([from + 0.15, to - 0.15], gap)) stem(mesh, point(deck, u, s, z - 0.02), point(deck, u, s, z + rise)) }
    for (const { deck, u, s, top } of W.mouths.list) over(decks[deck], u, s[1] + W.mouths.thick / 2, top[1], R.mouth.top_gap, R.mouth.over)
    over(decks.back, W.back_mouth.u, W.balcony.band.at + 0.08, W.balcony.band.top, R.band.gap, R.band.over)
  },
  rail_balcony_upper({ mesh }) {
    const z = W.balcony.band.top, s = W.balcony.band.at + 0.08, spans = [W.balcony.span, ...blocks.filter(b => MOVABLE.includes(b.code)).flatMap(b => b.lines.get(BAND).runs.map(runEdges))]
    for (const [from, to] of spans) { bar(mesh, [point(decks.back, from, s, z + R.band.over), point(decks.back, to, s, z + R.band.over)]); for (const u of evenly([from + 0.1, to - 0.1], R.band.gap)) stem(mesh, point(decks.back, u, s, z - 0.02), point(decks.back, u, s, z + R.band.over)) }
  },
  rail_corner_front({ mesh }) {
    const { top, gap } = R.corner_front, z = W.gate_beams.inner
    for (const line of cornerFronts) { lineRail(mesh, line, [top], gap, z - 0.5, { edge: 0.1 }); for (const [x, y] of along(outward(line, 0.06), 0.5, 0.25)) cup(mesh, [x, y, z - 0.12]) }
  },
  rail_corner_side({ mesh }) { for (const { line } of gateWalls) lineRail(mesh, line, R.corner_side.over, R.corner_side.gap, -0.02, { edge: 0.08 }) },
  rail_corner_landing({ mesh }) {
    const { line, gap } = R.corner_landing; bar(mesh, line)
    for (const [x, y, z] of along(line, gap).slice(1)) stem(mesh, [x, y, W.se_landing.curb.top - 0.3], [x, y, z])
  },
  rail_ramp({ mesh }) { const { line, gap } = R.ramp; bar(mesh, line); for (const p of along(line, gap, 0.3)) bar(mesh, [p, [p[0] - 0.07, p[1], p[2] - 0.05]], 0.025) },
  rail_corner_view({ mesh }) {
    for (const { deck, u: [from, to], s, wall, top } of views) { bar(mesh, [point(deck, from, s, top), point(deck, to, s, top)]); for (const u of evenly([from + 0.1, to - 0.1], R.corner_view.gap)) stem(mesh, point(deck, u, s, wall - 0.02), point(deck, u, s, top)) }
  },
  seat_corner_cup({ mesh }) {
    const { cup: size } = R.corner_view
    for (const { b, deck, s, top } of views) for (const run of b.lines.get(62).runs) for (let i = 0; i < run.count; i++) { const u = run.right + i * run.pitch, at = point(deck, u, s + size.out, top - size.below - size.high / 2); cup(mesh, at, size, 8); bar(mesh, [up(at, size.high / 2), point(deck, u, s, top)], 0.02) }
  },
  seat_care_plate({ mesh }) {
    const { plate: { wide, high } } = R.corner_view, plate = (deck, u, at, top, code) => { const [a, b] = [u - wide / 2, u + wide / 2]; for (const off of [0, -0.012]) face(mesh, deck, [a, b], at + off, [top - high, top], black); sign(mesh, deck, code, [u - high * 1.1, u + high * 1.1], at + 0.004, [top - high * 0.88, top - high * 0.12], black) }
    for (const { b, deck, u: [from, to], inner, wall } of views) plate(deck, (from + to) / 2, inner + 0.014, wall - 0.03, b.code)
    for (const { b, deck, nodes, s, top } of deckRails) if (b.code !== '137') plate(deck, (nodes[nodes.length >> 1] + nodes[(nodes.length >> 1) - 1]) / 2, s + 0.03, top - 0.16, b.code)
  },
  rail_vip_front({ mesh }) { vip(mesh, u => Math.abs(u) < 10) },
  rail_vip_block({ mesh }) { vip(mesh, u => Math.abs(u) > 10) },
  rail_party({ mesh }) {
    const { s, high, floor, gap, open } = R.party, fence = (deck, p, q) => lineRail(mesh, [p, q].map(([u, e]) => point(deck, u, e, floor)), [high, high * 0.62, high * 0.24], gap, 0, { colour: dark, thick: 0.045 })
    for (const { deck, u } of partyLanes) fence(deck, [u, s[0]], [u, s[1]])
    for (const [p, q] of pairs(partyLanes)) if (p.deck === q.deck) fence(p.deck, [p.u, s[1]], [q.u - open, s[1]])
  },
  rail_movable_side({ mesh, bars }) {
    const { u: sides, high, bars: { gap, bar: thick } } = R.movable_side, rows = blocks.find(b => b.code === '136').lines
    for (const u of sides) for (let row = 17; row <= 22; row++) { const { at, floor } = rows.get(row), [s0, s1] = [at - 0.65, at + 0.19], line = [point(decks.back, u, s0, floor), point(decks.back, u, s1, floor)]; for (const h of [0.08, high]) bar(mesh, line.map(p => up(p, h)), 0.035, dark); bar(mesh, [line[0], up(line[0], high)], 0.04, dark); grille(bars, line, [0.08, high], { gap, bar: thick }, dark) }
  },
  rail_south_back({ mesh, bars }) { const { s, top, bars: { gap, bar: thick, post: wide, width } } = R.south_back, end = W.south_back.end - 0.1, line = [[-s, -end, W.south_back.top], [-s, end, W.south_back.top]], high = top - W.south_back.top; grille(bars, line, [0, high], { gap, bar: thick, post: wide, width }, dark); bar(mesh, line.map(p => up(p, high)), 0.045, dark) },
  rail_upper_back_post({ mesh }) { const { low, high } = R.upper_back; for (const { deck, u, s, z } of backs) rod(mesh, [point(deck, u[0], s, z + low), point(deck, u[0], s, z + high)], 0.03) },
  step_row_label({ mesh }) {
    const { high, wide, below } = R.row_label
    for (const { deck, u, left, right, first, south } of lanes) if (south) { const b = left ?? right; for (const row of listed(b)) { if (row < first) continue; const line = b.lines.get(row), text = `${row}`, s = line.at - 0.665, z = line.floor - below; letters(mesh, text, [point(deck, u - wide / 2, s, z - high), point(deck, u + wide / 2, s, z - high), point(deck, u + wide / 2, s, z), point(deck, u - wide / 2, s, z)], 0x8b8f92) } }
  },
  wall_upper_lamp({ mesh }) { for (const item of R.upper_lamps.items) darkBox(mesh, item, R.upper_lamps.size) },
  wall_terrace_lamp({ mesh }) { for (const item of R.terrace_lamps.items) darkBox(mesh, item, R.terrace_lamps.size) },
  door_exit_sign({ mesh }) {
    const { size, thick, items } = R.exit_sign, h = size / 2
    for (const { at: [x, y, z], aim: [ax, ay] } of items) {
      const spot = (side, out, e) => [x + ax * out - ay * side, y + ay * out + ax * side, z + e]; mesh.box([x, y, z], [-ay * h, ax * h, 0], [ax * thick / 2, ay * thick / 2, 0], [0, 0, h], white)
      const q = thick / 2 + 0.005; letters(mesh, '>', [spot(-h, q, -h), spot(h, q, -h), spot(h, q, h), spot(-h, q, h)], green, { glow: true })
    }
  },
  pitch_ad_board_main({ mesh }) {
    const { x: [from, to], z, colours } = R.ads_main, main = blocks.filter(b => b.deck.name === 'main' && b.lines.has(1)).sort((p, q) => p.right - q.right).map(b => runEdges(b.lines.get(1).runs.at(-1)))
    const spans = main.filter(([a]) => Math.abs(a) > 20).map(([a, b]) => a > 0 ? [Math.max(a, from), Math.min(b, to)] : [Math.max(a, -to), Math.min(b, -from)])
    adRow(mesh, spans, colours, (p, q, colour) => face(mesh, decks.main, [p, q], 41.96, z, colour))
  },
  pitch_ad_board_upper({ mesh }) {
    const { z, x: [from, to], corner_z: low, colours } = R.ads_upper, posts = [from, ...R.upper_lamps.items.map(l => l.at[0]).filter((v, i, all) => all.indexOf(v) === i && v > from + 1 && v < to - 1), to], spans = pairs(posts).map(([a, b]) => [a + 0.4, b - 0.4])
    for (const side of [-1, 1]) adRow(mesh, spans, colours, (p, q, colour) => { const [a, b] = side < 0 ? [p, q] : [q, p]; mesh.quad([a, side * 60.27, z[0]], [b, side * 60.27, z[0]], [b, side * 60.27, z[1]], [a, side * 60.27, z[1]], colour) })
    for (const side of [-1, 1]) { const a = [-66.1, side * 60.6], b = [-79.8, side * 47], n = outward([a, b], -0.05), at = t => lerp(n[0], n[1], t); adRow(mesh, [[0.6, 18.6]], colours, (p, q, colour) => { const [c, d] = [p, q].map(v => at(v / 19.3)), [e, f] = side < 0 ? [d, c] : [c, d]; mesh.quad([...e, low[0]], [...f, low[0]], [...f, low[1]], [...e, low[1]], colour) }) }
  }
}
function vip(mesh, wanted) {
  const { s, top, foot } = R.vip, { deck, lines } = blocks.find(b => b.deck.name === 'vip')
  for (const run of lines.get(1).runs) { const nodes = bays(run.count).map(i => boundary(run, i)); if (!wanted((nodes[0] + nodes.at(-1)) / 2)) continue; bar(mesh, [point(deck, nodes[0], s, top), point(deck, nodes.at(-1), s, top)]); for (const u of nodes) post(mesh, point(deck, u, s, foot), point(deck, u, s, top), back(deck)) }
}
export const kinds = ``
export const head = ``
