import { d, lap, lowerFloor, lowerFront, parapetAbove, stadium, upperFloor, upperFront } from './geometry.js'
import { aisles, blocks, decks, mix, onto, pairs, point, trace } from './pen.js'
import { built, fenceAt, highs, holes, lows, mouths, range, rim, runs, size, walkway } from './rails.js'
import { flankTop, parapetAt, parapetTop, stairSide } from './stands.js'
import { EXTRA } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { along, grille, net } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const ink = Object.fromEntries(Object.entries(size.colours).map(([name, hex]) => [name, albedo(parseInt(hex.slice(1), 16))])), { upper, main, back } = decks, STRIPE = 130
const lift = ([x, y, z], up) => [x, y, z + up], blend = (p, q, k) => p.map((v, i) => mix(v, q[i], k))

const bleached = albedo(parseInt(size.colours.sheet.slice(1), 16), 1.7)

const stick = (mesh, p, q, wide, colour, look) => mesh.pipes.add(p, q, wide / 2, colour, look)
function bend(mesh, p, q, wide, colour, count = 3) {
  const from = [q[0], q[1], p[2]], out = p.map((v, j) => v - from[j]), up = q.map((v, j) => v - from[j]), at = a => from.map((v, j) => v + out[j] * Math.cos(a) + up[j] * Math.sin(a)), way = a => { const v = out.map((x, j) => up[j] * Math.cos(a) - x * Math.sin(a)), l = Math.hypot(...v); return v.map(x => x / l) }
  for (let i = 0; i < count; i++) { const [a, b] = [i, i + 1].map(k => k / count * Math.PI / 2); stick(mesh, at(a), at(b), wide, colour, { ways: [way(a), way(b)], round: [0, 0] }) }
}
const bar = (mesh, line, up, wide, colour) => { for (const [p, q] of pairs(line)) stick(mesh, lift(p, up), lift(q, up), wide, colour) }
const post = (mesh, p, [low, high], wide, colour) => stick(mesh, lift(p, low), lift(p, high - wide * 0.4), wide, colour, { round: [0, 0] })
const stakes = (mesh, line, gap, reach, wide, colour) => { for (const p of along(line, gap)) post(mesh, p, reach, wide, colour) }
function hoop(mesh, deck, [a, b], s, foot, { high, gap, thick, bend: round, turns = 4 }, colour, feet = along(trace(deck, a, b, s, foot), gap)) {
  const tops = [deck.aside(a, s, round), deck.aside(b, s, -round)]
  bar(mesh, trace(deck, ...tops, s, foot), high, thick, colour)
  feet.forEach((p, i) => i && i < feet.length - 1 ? post(mesh, p, [0, high], thick, colour) : stick(mesh, p, lift(p, high - round), thick, colour))
  for (const [from, to] of [[a, tops[0]], [b, tops[1]]]) bend(mesh, point(deck, from, s, foot + high - round), point(deck, to, s, foot + high), thick, colour, turns)
  return feet
}
const card = (mesh, deck, [u0, u1], s, [z0, z1], colour, kind = KIND.plain) => mesh.quad(point(deck, u0, s, z0), point(deck, u1, s, z0), point(deck, u1, s, z1), point(deck, u0, s, z1), colour, kind, [u0, z0, u1, z0, u1, z1, u0, z1])

const straight = blocks.filter(b => b.tier === 1 && !b.corner), corners = blocks.filter(b => b.corner), above = aisles.filter(({ deck }) => deck === upper), below = aisles.filter(({ deck }) => deck !== upper)
const { walk_after: before } = stadium.lower, { front, walk, upper: high } = size, { wall: chairWall } = built.walks.front.back
const seated = (way, row, side) => { const s = upperFront(row) + d.chair_from_edge, u = way.line(s), near = upper.aside(u, s, side * (d.aisle / 2 + d.chair_width / 2)); return blocks.some(b => b.deck === upper && b.lines.get(row)?.runs.some(run => [0, lap, -lap].some(turn => near + turn > run.right && near + turn < run.left))) }
const deepest = way => { const s = v => parapetAt(way.line(v)); return s(s(20)) }

const treads = (deck, rows, u) => rows.map(row => point(deck, u, lowerFront(deck.name, row) + 0.4, lowerFloor(row)))

export const pieces = {
  rail_front_main({ mesh }) {
    const { on, high, gap, thick } = front.main, end = built.front_wall.ends.side - 0.1, line = trace(main, -end, end, stadium.lower.stands.main.wall + on, built.front_wall.top)
    for (const up of high) bar(mesh, line, up, thick, ink.silver); stakes(mesh, line, gap, [0, high[0]], thick, ink.silver)
  },
  rail_wheelchair_front({ mesh }) {
    const { u, on, high, low, gap, thick, post, plate } = front.chair, { top, s: [, wall] } = chairWall, s = wall + on, line = trace(back, -u, u, s, top)
    bar(mesh, line, high, thick, ink.silver); stakes(mesh, line, gap, [low, high], post, ink.silver)
    for (const p of along(line, gap)) { const at = -p[0], [r, z] = [plate / 2, top + low + 0.06]; mesh.quad(...[[-1, 0], [0, -1], [1, 0], [0, 1]].map(([i, j]) => point(back, at + i * r, s - 0.035, z + j * r)), ink.steel, KIND.steel) }
  },
  rail_front_back_mesh({ mesh, bars }) {
    const { u, high, pipe, gap, post, net: band, eye, wire, plate, down } = front.mesh, s = fenceAt, r = 0.05, foot = lowerFloor(2), line = trace(back, -u, u, s, foot), feet = along(line, gap)
    bar(mesh, line, high, pipe, ink.pipe); for (const up of band) bar(mesh, line, up, 0.02, ink.mesh); net(bars, line, band, { gap: eye, bar: wire }, ink.mesh)
    for (const p of feet) { const at = -p[0], low = point(back, at, s - 0.02, foot - down); stick(mesh, low, lift(low, down + high), post, ink.steel); mesh.quad(...[[-1, 0], [0, -1], [1, 0], [0, 1]].map(([i, j]) => point(back, at + i * r, s - 0.008, foot - down + r + j * r)), ink.steel, KIND.steel) }
    for (const [p, q] of pairs(feet)) { const wide = [-p[0] - 0.03, -q[0] + 0.03], tall = plate.map(v => foot + v); card(mesh, back, wide, s - 0.005, tall, ink.shut); card(mesh, back, wide.toReversed(), s + 0.005, tall, ink.white) }
  },
  rail_front_back_cup({ mesh }) {
    const { u, cup: { gap, z, size: wide } } = front.mesh, s = fenceAt + 0.02 + wide / 2
    for (const p of along(trace(back, -u + gap / 2, u - gap / 2, s, lowerFloor(2) + z), gap)) mesh.tube(p, lift(p, wide), wide / 2, ink.cup, KIND.plain, 4)
  },
  seat_wheelchair_mark({ mesh }) {
    const { mark: { u, s, gap, wide } } = front.chair, from = chairWall.s[1], [s0, s1] = s.map(v => from + v), z = built.walks.front.back.floor + 0.012
    for (const p of along(trace(back, -u, u, s0, z), gap)) { const at = -p[0]; mesh.quad(point(back, at - wide / 2, s0, z), point(back, at + wide / 2, s0, z), point(back, at + wide / 2, s1, z), point(back, at - wide / 2, s1, z), ink.white, KIND.plain) }
  },
  seat_wheelchair_number({ mesh }) {
    const { mark: { u, gap, number: { s, tall } } } = front.chair, from = chairWall.s[1] + s, z = built.walks.front.back.floor + 0.012, wide = tall * 0.52, thin = tall * 0.2
    const rods = { a: [0, 1, 0, 0], b: [1, 1, 0, 0.5], c: [1, 1, 0.5, 1], d: [0, 1, 1, 1], e: [0, 0, 0.5, 1], f: [0, 0, 0, 0.5], g: [0, 1, 0.5, 0.5] }, signs = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgcde', 'abc', 'abcdefg', 'abcdfg']
    along(trace(back, u, -u, from, z), gap).forEach((p, i) => ['adef', 'g', ...String(i + 1).padStart(2, '0')].forEach((sign, k) => { for (const rod of signs[sign] ?? sign) {
      const [x0, x1, y0, y1] = rods[rod], left = -p[0] - gap / 2 + (1.85 - k) * tall * 0.75, box = (a, b, c, e) => mesh.quad(...[[a, e], [b, e], [b, c], [a, c]].map(([x, y]) => point(back, left - x, from + y, z)), ink.white, KIND.plain); box(x0 * wide - thin / 2, x1 * wide + thin / 2, y0 * tall - thin / 2, y1 * tall + thin / 2)
    } }))
  },
  rail_front_goal({ mesh, bars }) {
    const { u, high, mid, low, gap, thick, eye, wire, wall } = front.goal, tints = [ink.pink, ink.ash, ink.pink, ink.rose, ink.ash, ink.pink, ink.ash, ink.pink, ink.ash, ink.rose, ink.pink], frames = [ink.red, ink.faded, ink.red, ink.steel, ink.faded]
    for (const name of ['north', 'south']) {
      const deck = decks[name], { front: edge, wall: face, middle } = stadium.lower.stands[name], line = trace(deck, middle - u, middle + u, edge + 0.03, d.lower_floor), feet = along(line, gap), long = 2 * u / (feet.length - 1)
      for (const up of [high, mid, low]) bar(mesh, line, up, thick, ink.faded); net(bars, line, [mid, high], { gap: eye, bar: wire }, ink.ash)
      feet.forEach((p, i) => { stick(mesh, p, lift(p, high), thick, frames[(i * 3 + (i >> 3)) % frames.length]); if (i) card(mesh, deck, [middle - u + (i - 1) * long + 0.03, middle - u + i * long - 0.03], edge + 0.03, [low, mid].map(v => d.lower_floor + v), tints[(i * 7 + (i >> 2)) % tints.length]) })
      const base = trace(deck, middle - wall.u, middle + wall.u, face + wall.on, built.front_wall.top)
      for (const up of wall.high) bar(mesh, base, up, wall.thick, ink.steel); stakes(mesh, base, wall.gap, [0, wall.high[0]], wall.thick, ink.steel)
    }
  },
  rail_walk_front({ mesh }) {
    for (const b of straight) { const { s, z } = walkway(b.stand); for (const { right, left } of b.lines.get(before).runs) hoop(mesh, b.deck, [right + walk.inset, left - walk.inset], s + walk.front.on, z, { ...walk, high: walk.front.high }, ink.steel) }
  },
  rail_walk_back({ mesh }) {
    for (const b of straight) { const { front: s, floor, runs: list } = b.lines.get(before + 1); for (const { right, left, count } of list) { const inset = count > 4 ? walk.inset : 0; hoop(mesh, b.deck, [right + inset, left - inset], s + walk.back.on, floor, { ...walk, high: walk.back.high, gap: count > 4 ? walk.gap : 0.5 }, ink.steel) } }
  },
  rail_aisle_slope({ mesh }) {
    const { at, high, thick, gap } = size.slope
    for (const [name, u, last] of at) {
      const deck = decks[name], line = treads(deck, [1, before, before + 1, last], u), foot = point(deck, u, lowerFront(name, 1) - 0.25, d.lower_floor + 0.2)
      bar(mesh, line, high, thick, ink.slope); stick(mesh, foot, lift(line[0], high), thick, ink.slope)
      for (const p of treads(deck, [...range(1, before).filter(row => row % gap), ...range(before + 1, last).filter(row => row % gap === 0), last], u)) stick(mesh, p, lift(p, high), thick * 0.9, ink.slope)
    }
  },
  rail_mouth_lower({ mesh }) {
    const { high, thick, posts } = size.mouth, { wide, wall, s: [near, far], top: [low, tall] } = built.mouth_lower
    for (const { name, deck, middle } of mouths) {
      const edge = lowerFront(name, before + 1), s = edge + far - wall / 2, half = wide / 2 - wall / 2, line = trace(deck, middle - half, middle + half, s, tall)
      bar(mesh, line, high, thick, ink.pale); stakes(mesh, line, (2 * half) / (posts - 1), [0, high], thick, ink.pale)
      for (const u of [middle - half, middle + half]) {
        const start = [edge + near + 0.12, low], slant = k => point(deck, u, mix(start[0], s, k), mix(...[low, tall], k)), end = point(deck, u, start[0] - 0.2, walkway(name).z)
        stick(mesh, lift(slant(0), high), lift(slant(1), high), thick, ink.pale); stick(mesh, slant(0.5), lift(slant(0.5), high), thick, ink.pale); stick(mesh, end, [end[0], end[1], low + high - 0.12], thick, ink.pale); stick(mesh, [end[0], end[1], low + high - 0.12], lift(slant(0), high), thick, ink.pale)
      }
    }
  },
  rail_mouth_banner_tag({ mesh }) {
    const { z: [, top], tag: [wide, high] } = size.mouth.board
    for (const { name, deck, middle } of mouths) { const { s, z } = walkway(name), u = middle + size.mouth.board.off; card(mesh, deck, [u - wide / 2, u + wide / 2], s + walk.front.on - 0.05, [z + top, z + top + high], ink.white) }
  },
  rail_hydrant_lamp({ mesh }) {
    const { at, size: [wide, , high], on } = size.box
    for (const [name, u] of at) {
      const deck = decks[name], { s: from, z } = walkway(name), s = from + on - 0.012
      card(mesh, deck, [u - 0.008, u + 0.008], s, [z + 0.05, z + high - 0.04], ink.dark)
      for (const up of [0.16, 0.34]) mesh.quad(...[[-1, 0], [0, -1], [1, 0], [0, 1]].map(([i, j]) => point(deck, u + wide / 2 - 0.16 + i * 0.06, s, z + high - up + j * 0.06)), albedo(0xd8202c), KIND.plain)
    }
  },
  rail_direction_sign({ mesh }) {
    const { at: [name, u], size: [wide, tall], z } = size.sign, deck = decks[name], from = walkway(name), s = from.s + walk.front.on
    for (const off of [-0.03, 0.03]) card(mesh, deck, [u - wide / 2, u + wide / 2], s + off, [from.z + z, from.z + z + tall], ink.sign)
  },
  rail_executive_bar({ mesh }) {
    const { wall } = built.exec, { bays, on, high, thick, gap, board } = size.exec, s = wall.s + on
    for (const { middle } of lows.filter(({ name, i }) => name === 'main' && bays.includes(i))) {
      const half = d.chair_width * 5.5, line = trace(main, middle - half, middle + half, s, wall.top); bar(mesh, line, high, thick, ink.steel); bar(mesh, line, 0.03, thick, ink.steel); stakes(mesh, line, gap, [0, high], thick, ink.steel)
      for (const side of [-1, 1]) for (const from of [board.long / 2 - 0.05, board.long / 2 - 0.45]) stick(mesh, point(main, middle + side * from, s, wall.top + board.z[1]), point(main, middle + side * (from - 0.5), s, wall.top + 0.04), 0.02, ink.steel)
    }
    const { u, rows: [low, last], high: tall, bar: more } = size.exec.side, ends = [[lowerFront('main', low), lowerFloor(low)], [lowerFront('main', last) + d.row_depth, lowerFloor(last) + d.lower_back_rise]]
    for (const at of u) { const [p, q] = ends.map(([s, z]) => point(main, at, s, z + tall + more)); stick(mesh, p, q, 0.05, ink.silver); for (const [e, k] of [[p, 0], [q, 1]]) stick(mesh, lift(e, -more), e, 0.05, ink.silver); for (const k of [0.33, 0.67]) { const e = blend(p, q, k); stick(mesh, lift(e, -more), e, 0.03, ink.silver) } }
  },
  rail_back_pipe({ mesh }) {
    const { u, back: off, high, thick } = size.green, s = lowerFront('back', 28) + d.row_depth - off
    for (const [from, to] of u) { const line = trace(back, from, to, s, lowerFloor(28)); for (const up of high) bar(mesh, line, up, thick, up === high[0] ? ink.steel : ink.green); stakes(mesh, line, 1.6, [0, high[0]], 0.05, ink.steel) }
  },
  seat_box_bar({ mesh }) {
    const { u, high, bar: top, thick } = size.rooms, line = trace(back, -u, u, lowerFront('back', 29) + d.row_depth + thick / 2, lowerFloor(29))
    bar(mesh, line, top, 0.05, ink.steel); stakes(mesh, line, 1.6, [high, top], 0.04, ink.steel)
  },
  rail_end_wall({ mesh, bars }) {
    const { high, gap, thick, fence } = size.flank, { side, goal, thick: wide } = built.flank
    for (const name of ['main', 'north', 'back', 'south']) {
      const ends = name === 'main' || name === 'back', deck = decks[name], { from, to } = ends ? side : goal, edge = v => lowerFront(name, v), us = ends ? [-side.inner, side.inner] : name === 'north' ? goal.inner : goal.inner.map(v => -v)
      for (const inner of us) {
        const u = inner + Math.sign(inner) * wide / 2, at = s => point(deck, u, s, flankTop(name, s)), folds = [from + 0.1, edge(before) + d.row_depth, edge(before + 1), edge(before + 1) + built.flank.jog.after, edge(before + 1) + built.flank.jog.after + 0.05]
        const level = edge(before + 1) + (built.flank.flat - d.lower_back_floor - built.flank.above - built.flank.jog.up) / d.lower_back_rise * d.row_depth, line = [...folds, level, to - 0.1].map(at)
        bar(mesh, line, high, thick, ink.steel); stakes(mesh, line, gap, [0, high], thick * 0.8, ink.steel);
        // バックの前には斜めの壁が無い
        if (name === 'back') continue
        const nose = ends ? Math.sign(inner) * built.front_wall.ends.side : built.front_wall.ends.goal[inner > 0 === (name === 'north') ? 1 : 0] * (name === 'north' ? 1 : -1), low = point(deck, nose + Math.sign(inner) * 0.1, stadium.lower.stands[name].wall + 0.1, built.front_wall.top)
        for (const up of [high, high / 2]) stick(mesh, lift(low, up), lift(line[0], up), thick, ink.steel); for (const k of [0, 0.5]) { const p = blend(low, line[0], k); stick(mesh, p, lift(p, high), thick, ink.steel) }
        if (!ends) { const net = [edge(fence.rows[0]), edge(fence.rows[1]) + d.row_depth].map(s => point(deck, inner - Math.sign(inner) * 0.03, s, flankTop(name, s))); bar(mesh, net, fence.high, thick, ink.silver); stakes(mesh, net, 1.6, [-fence.down, fence.high], thick, ink.silver); grille(bars, net, [0.05, fence.high], fence, ink.silver) }
      }
    }
  },
  rail_corner_front({ mesh }) {
    const { high, gap, thick } = size.corner.front, { s, thick: wide, z: [, top] } = built.corner.front
    for (const b of corners) { const line = trace(b.deck, 0, 90, s + wide / 2, top); for (const up of high) bar(mesh, line, up, thick, ink.steel); stakes(mesh, line, gap, [0, high[0]], thick, ink.steel) }
  },
  rail_corner_bar({ mesh }) {
    const { high, gap, on, thick } = size.corner.panel
    for (const b of corners) { const { front: s, runs: list } = b.lines.get(stadium.lower.corners.walk_after + 1); for (const { right, left } of list) hoop(mesh, b.deck, [right, left], s + on, built.walks.corner.floor, { high, gap, thick, bend: 0.08 }, ink.steel) }
  },
  rail_corner_side({ mesh }) {
    const { high, thick, gap } = size.corner.side, { off, thick: wide, from, above: over } = built.corner.side, { back_front: edge } = stadium.lower.corners, to = built.corner.back.s
    for (const { deck, corner } of corners) {
      const [fold, side] = corner.wide === 'right' ? [67.5, 1] : [22.5, -1], at = s => point(deck, deck.aside(fold, s, side * (off + wide / 2)), s, d.corner_back_floor + (s - edge) / d.row_depth * d.corner_back_rise + over), line = [from + 0.1, to].map(at)
      bar(mesh, line, high, thick, ink.steel); stakes(mesh, line, gap, [0, high], thick * 0.8, ink.steel)
    }
  },

  rail_upper_front({ mesh }) {
    const { s, high: ups, gap, thick, gate } = high.front, line = trace(upper, ...rim, s, d.upper_floor)
    for (const up of ups) bar(mesh, line, up, thick, ink.teal)
    for (const bay of highs) { const [a, b] = bay.ends(s, gate.half - d.aisle / 2); if (!bay.sold && a < rim[0] && b > -rim[0]) continue; for (const p of along(trace(upper, a, b, s, d.upper_floor), gap).slice(1, -1)) if (Math.abs(onto(upper, { x: p[0], y: p[1] }).u) > rim[0]) stick(mesh, p, lift(p, ups[0]), thick, ink.teal) }
    for (const at of [...stadium.upper.dividers, ...rim]) stick(mesh, point(upper, at + (Math.sign(at) || 1) * 0.12, s, d.upper_floor), point(upper, at + (Math.sign(at) || 1) * 0.12, s, d.upper_floor + ups[0]), thick, ink.teal)
  },
  rail_upper_front_gate({ mesh }) {
    const { s, high: [top], gate: { half, more, thick } } = high.front
    for (const way of above) {
      const u = way.line(s); if (Math.abs(u) < rim[0]) continue
      const [a, b] = [-half, half].map(m => point(upper, upper.aside(u, s, m), s, d.upper_floor)); for (const p of [a, b]) stick(mesh, p, lift(p, top + more), thick, ink.gate)
      stick(mesh, lift(a, top + more), lift(b, top + more), thick, ink.gate)
    }
  },
  rail_upper_front_net({ mesh, bars }) {
    const { s, net: [low, top], eye, wire, cord } = high.front, line = trace(upper, ...rim, s + 0.028, d.upper_floor); net(bars, line, [low, top], { gap: eye, bar: wire }, ink.net)
    const ties = along(line, cord); for (const [i, p] of ties.entries()) { const way = blend(p, ties[i + 1] ?? ties[i - 1], 0.014 / cord), z = low - (i % 3) * 0.02; mesh.quad(lift(p, z), lift(way, z), lift(way, top + 0.03), lift(p, top + 0.03), ink.cord, KIND.plain) }
  },
  rail_upper_front_sheet({ bars }) { const { s, sheet: cloth, hem, weave: [gap, bar] } = high.front, line = trace(upper, ...rim, s - 0.025, d.upper_floor); net(bars, line, cloth, { gap, bar }, bleached); net(bars, line, hem, { gap, bar }, ink.hem) },
  rail_upper_notice({ mesh }) {
    const { s, notice: { gap, size: [wide, tall], z } } = high.front
    for (const bay of highs.filter(bay => bay.sold)) { const [a, b] = bay.ends(s), u = upper.aside((a + b) / 2, s, gap / 4); card(mesh, upper, [u, upper.aside(u, s, wide)], s - 0.03, [d.upper_floor + z, d.upper_floor + z + tall], ink.white) }
  },
  rail_upper_front_loop({ mesh }) { const { rows, ...shape } = high.low_loop; for (const way of above) for (const [side, list] of [[-1, rows.right], [1, rows.left]]) for (const row of list) if (seated(way, Math.min(row, 3), side)) straddle(mesh, way, row, side, shape, ink.dark) },
  rail_upper_aisle_loop({ mesh }) { for (const way of above.filter(({ way: [at] }) => !high.screen.ways.includes(at))) for (const row of range(5, 30).filter(row => row % high.loop.every === 0)) for (const side of [-1, 1]) if (seated(way, row, side)) loop(mesh, way, row, side, high.loop, ink.loop) },
  rail_upper_walk_front({ mesh }) {
    const { on, gap, ...shape } = high.walk, s = upperFront(3) + d.row_depth + on, z = built.walks.upper.floor
    for (const bay of highs) for (const { count } of runs(bay, 3)) { const [a, b] = count > 3 ? bay.ends(s) : [0, 0]; if (a === b) continue; const line = trace(upper, a, b, s, z), long = upper.run(b, s) - upper.run(a, s), half = range(0, Math.max(0, Math.floor(long / 2 / gap - 0.2))).map(k => k * gap), feet = [...half, ...half.toReversed().map(v => long - v)].map(v => walkTo(line, v)); hoop(mesh, upper, [a, b], s, z, shape, ink.dark, feet) }
  },
  rail_upper_row4({ mesh }) {
    const { drop, foot, high: up, ...shape } = high.row4
    fourth((s, z, right, left) => { for (const p of hoop(mesh, upper, [right, left], s, z - drop, { ...shape, high: up + drop }, ink.dark)) { const { u } = onto(upper, { x: p[0], y: p[1] }); card(mesh, upper, [-0.5, 0.5].map(k => upper.aside(u, s, k * foot)), s - 0.012, [z - drop - foot / 2, z - drop + foot / 2], ink.dark, KIND.steel) } })
  },
  rail_upper_row4_panel({ mesh }) {
    const { panel: [low, top], gap } = high.row4
    fourth((s, z, right, left) => { for (const [p, q] of pairs(along(trace(upper, right, left, s + 0.03, z), gap))) { const a = blend(p, q, 0.05), b = blend(p, q, 0.95), long = Math.hypot(b[0] - a[0], b[1] - a[1]); mesh.quad(lift(a, low), lift(b, low), lift(b, top), lift(a, top), ink.plate, STRIPE, [0, 0, long, 0, long, 1, 0, 1]) } })
  },
  rail_upper_aisle_guard({ mesh }) { guards((way, [a, b]) => {
    const { z, thick, bend: round, half } = high.guard, k = round / half / 2, [c, e] = [blend(a, b, k), blend(a, b, 1 - k)]
    for (const [i, p] of [a, b].entries()) stick(mesh, lift(p, stairUp(way, i ? half : -half)), lift(p, z[0] - round), thick, ink.dark); stick(mesh, lift(c, z[0]), lift(e, z[0]), thick, ink.dark); for (const [p, q] of [[a, c], [b, e]]) bend(mesh, lift(p, z[0] - round), lift(q, z[0]), thick, ink.dark, 4)
    for (const up of z.slice(1)) stick(mesh, lift(a, up), lift(b, up), thick, ink.dark)
  }) },
  rail_upper_guard_brace({ mesh }) { guards((way, legs) => {
    const { s, half, z: [, ...ups], thick, brace: { long, down, post } } = high.guard
    legs.forEach((leg, i) => {
      const side = i ? 1 : -1; if (!stairSide(way.line, side)) return
      const at = (off, depth, z) => point(upper, upper.aside(way.line(s), s, side * (half + off)), depth, z), foot = built.walks.upper.floor + ups[0] - down, tips = ups.map(up => long * (built.walks.upper.floor + up - foot) / down)
      ups.forEach((up, i) => stick(mesh, lift(leg, up), at(tips[i], s, foot), thick, ink.dark))
      stick(mesh, at(post, s, built.walks.upper.floor + stairUp(way, side * (half + post))), at(post, s, built.walks.upper.floor + ups[1] - down * post / long), thick, ink.dark)
      mesh.quad(at(tips[1], s, foot), at(tips[0], s, foot), at(tips[0], upperFront(4), foot), at(tips[1], upperFront(4), foot), ink.dark, KIND.steel)
    })
  }) },
  rail_upper_mouth({ mesh }) {
    const { high: up, posts, thick, side } = high.mouth, { wall, s: [near, far], top: [low, tall] } = built.mouth_upper, floor = built.walks.upper.floor
    for (const [from, to] of holes) {
      const s = far - wall / 2, [a, b] = [upper.aside(from, s, wall / 2), upper.aside(to, s, -wall / 2)], line = trace(upper, a, b, s, tall); bar(mesh, line, up, thick, ink.steel); stakes(mesh, line, (to - from) / (posts - 1), [0, up], thick, ink.steel)
      for (const u of [a, b]) {
        const [p, q] = [point(upper, u, near + 0.1, low), point(upper, u, s, tall)], foot = [p[0], p[1], floor]
        for (const v of side) stick(mesh, lift(p, v), lift(q, v), thick, ink.steel); for (const k of [0.35, 0.7]) { const e = blend(p, q, k); stick(mesh, e, lift(e, side.at(-1)), thick, ink.steel) } stick(mesh, foot, lift(p, side.at(-1)), thick, ink.steel)
      }
    }
  },
  rail_upper_back({ mesh, bars }) {
    const { high: up, thick, gap, bar: wire, post, width } = high.back, list = range(0, 170).map(i => i * lap / 170), line = list.map(u => point(upper, u, parapetAt(u) + built.parapet.thick / 2, parapetTop(u) - parapetAbove(u)))
    bar(mesh, line, up, thick, ink.back); grille(bars, line, [-0.5, up], { gap, bar: wire, post, width }, ink.back)
  },
  rail_upper_screen_side({ mesh }) {
    const { ways, aside, from, high: up, thick } = high.screen
    for (const way of above.filter(({ way: [at] }) => ways.includes(at))) { const last = upperFront(from) + d.row_depth * Math.floor((deepest(way) - upperFront(from)) / d.row_depth) - 0.4; for (const side of [-1, 1]) { const line = [upperFront(from) + 0.2, last].map(s => point(upper, upper.aside(way.line(s), s, side * aside), s, d.upper_back_floor + (s - 0.2 - upperFront(4)) / d.row_depth * d.upper_rise)); bar(mesh, line, up, thick, ink.silver); stakes(mesh, line, 2.9, [-0.2, up], thick, ink.silver) } }
  },
  screen_front_rail({ mesh }) {
    const { at, s, z: [low, top], thick } = size.screen
    for (const [a, b] of at) { const line = trace(upper, a, b, s + 0.05, low); bar(mesh, line, top - low, thick, ink.steel); bar(mesh, line, 0.05, 0.04, ink.dark); for (const p of [line[0], line.at(-1)]) stick(mesh, p, lift(p, top - low), thick, ink.steel) }
  },
  rail_press_front({ mesh }) {
    const { high: up, bar: low, gap, thick } = size.press, runs = stadium.shell.rooms.press.runs
    for (const [from, to, rows] of runs) { const row = rows[0], s = upperFront(row - 1) + 0.12, line = trace(upper, ...[[from, 1], [to, -1]].map(([u, in_]) => above.reduce((v, way) => Math.abs(v - way.line(s)) < 0.5 ? way.line(s) + in_ * 0.5 : v, u)), s, upperFloor(row)); if (row < 8 || seatedAt((from + to) / 2, row - 2)) { bar(mesh, line, low, thick, ink.steel); stakes(mesh, line, gap, [0, up], thick, ink.silver) } }
  },

  step_row_tag({ mesh }) {
    const { lower, upper: wide, every, down } = size.tag, tag = (deck, line, s, floor, [w, h]) => { const u = line(s); card(mesh, deck, [deck.aside(u, s, -w / 2), deck.aside(u, s, w / 2)], s - 0.008, [floor - down - h, floor - down], ink.white) }
    for (const { deck, line } of below) for (const b of blocks.filter(b => b.deck === deck).slice(0, 1)) for (const row of b.rows) { const { front, floor } = b.lines.get(row); if (row !== before + 1 || b.corner) tag(deck, line, front, floor, lower) }
    for (const way of above) for (const row of range(5, 30).filter(row => row % every === 0)) if (seated(way, row, 1) || seated(way, row, -1)) tag(upper, way.line, upperFront(row), upperFloor(row), wide)
  },
  wall_main_sign_post({ mesh }) { const { x, y, wide, z: [low], top, thick } = size.boards.post; for (const at of x) for (const side of [-1, 1]) { const p = [at + side * (wide + thick) / 2, y - 0.02, low - 0.05]; mesh.beam(p, [p[0], p[1], top], thick, ink.post_green, KIND.plain) } },
  wall_upper_downlight({ mesh }) {
    const { size: [wide, narrow, tall], at } = size.lights
    for (const [x, y, z] of at) {
      const l = Math.hypot(x, y), e = Math.abs(x) > stadium.upper.ring.straight[0] && Math.abs(y) > stadium.upper.ring.straight[1] ? [x / l, y / l] : [1, 0], ring = (w, up) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (i * e[0] - j * e[1]) * w / 2, y + (i * e[1] + j * e[0]) * w / 2, z + up]), low = ring(narrow, 0), top = ring(wide, tall)
      mesh.quad(...low, ink.white, KIND.plain); for (const i of [0, 1, 2, 3]) mesh.quad(low[i], low[(i + 1) % 4], top[(i + 1) % 4], top[i], ink.lamp, KIND.plain)
    }
  }
}

function loop(mesh, way, row, side, { aside, s: [near, far], high: [low, top], thick }, colour) {
  const from = upperFront(row), foot = upperFloor(row), at = (s, z) => point(upper, upper.aside(way.line(s), s, side * aside), s, foot + z), [a, b] = [from + near, from + far]
  stick(mesh, at(a, 0), at(a, low - 0.05), thick, colour); bend(mesh, at(a, low - 0.05), at(a + 0.06, low), thick, colour); stick(mesh, at(a + 0.06, low), at(b, top), thick, colour); stick(mesh, at(b, 0), at(b, top), thick, colour)
}
function straddle(mesh, way, row, side, { aside, s: [near, far], high: [low, top], thick, bend: round }, colour) {
  const edge = upperFront(row - 1) + (row === 2 ? d.upper_first_depth : d.row_depth), foot = row > 3 ? built.walks.upper.floor : upperFloor(row), at = (s, z) => point(upper, upper.aside(way.line(edge), edge, side * aside), edge + s, z)
  const [a, b] = [at(near, upperFloor(row - 1)), at(far, foot)], tops = [at(near + round, foot + low), at(far - round, foot + top)]
  for (const [p, q, high] of [[a, tops[0], low], [b, tops[1], top]]) { const end = [p[0], p[1], foot + high - round]; stick(mesh, p, end, thick, colour); bend(mesh, end, q, thick, colour) }
  stick(mesh, ...tops, thick, colour)
}
function fourth(draw) { const s = upperFront(4) + high.row4.on; for (const bay of highs) for (const { right, left, count } of runs(bay, 4)) if (count > 2) draw(s, d.upper_back_floor, right, left) }
function guards(draw) {
  const { s, half } = high.guard
  for (const way of above) if (stairSide(way.line, 1) || stairSide(way.line, -1)) draw(way, [-half, half].map(m => point(upper, upper.aside(way.line(s), s, m), s, built.walks.upper.floor)))
}
function stairUp(way, left) {
  const { half, treads, tread } = built.landing_upper, all = d.upper_back_floor - built.walks.upper.floor, step = Math.max(0, Math.ceil((Math.abs(left) - half) / tread))
  return step && !stairSide(way.line, Math.sign(left)) || step > treads ? 0 : all - all / (treads + 1) * step
}
const seatedAt = (u, row) => blocks.some(b => b.deck === upper && b.lines.get(row)?.runs.some(run => u > run.right && u < run.left))
function walkTo(line, long) { for (const [p, q] of pairs(line)) { const all = Math.hypot(q[0] - p[0], q[1] - p[1]); if (long <= all + 1e-6) return blend(p, q, Math.min(1, long / all)); long -= all } return line.at(-1) }

export const looks = {
  rail_mouth_banner_box: [ink.white, KIND.plain], rail_mouth_banner_rear: [ink.navy, KIND.plain], rail_hydrant_box: [ink.white, KIND.plain], rail_executive_front: [ink.white, KIND.plain], rail_executive_side: [ink.exec, KIND.concrete], rail_back_green: [ink.green, KIND.plain], seat_box_front: [ink.wood, KIND.concrete],
  rail_corner_panel: [ink.panel, KIND.plain], rail_upper_mouth_board: [ink.white, KIND.plain], rail_upper_divider: [ink.divider, KIND.plain], wall_upper_glass: [ink.glass, EXTRA.pane], screen_front_box: [ink.white, KIND.plain], side_board_goal_wall: [ink.white, KIND.plain], side_board_back_plate: [ink.white, KIND.plain], wall_main_sign_board: [ink.white, KIND.plain]
}
export const kinds = `if (kind == ${STRIPE}) { float s = clamp(ux.x * 40. + uy.x * 40., -1., 1.), seen = 1. - smoothstep(.15, .6, max(abs(ux.x), abs(uy.x)) * 40.); c = mix(c, c * (.8 + .28 * step(.5, fract(u.x * 40.))), seen) * 2.7; }`
export const head = ``
