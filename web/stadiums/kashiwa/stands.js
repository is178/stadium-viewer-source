import { blocks, decks, stadium } from './geometry.js'
import { locate, onDeck, pairs, spot, tread } from './pen.js'

const T = stadium.shell.stands, C = Object.fromEntries(Object.entries(T.colours.items).map(([key, text]) => [key, parseInt(text.slice(1), 16)]))
export const light = {
  step_ss: C.ss, step_ss_aisle: C.ss, step_ss_walkway: C.ss, step_mr_lower: C.yellow, step_mr_lower_aisle: C.yellow, step_mr_box: C.yellow, step_mr_strip: C.black, step_mr_upper: C.mr, step_mr_upper_aisle: C.mr, step_mr_top: C.mr_top, step_mr_walkway_low: C.mr, step_mr_walkway_mid: C.mr, step_visitor: C.yellow, step_visitor_aisle: C.yellow, step_visitor_box: C.yellow, step_visitor_strip: C.black,
  step_back_lower: C.back_low, step_back_lower_aisle: C.back_low, step_back_front_walk: C.back_walk, step_back_walkway: C.back_walk, step_back_upper: C.yellow, step_back_aisle: C.yellow, step_back_strip: C.black, step_back_end: C.back_low, step_sunrise: C.sunrise, step_sunrise_aisle: C.sunrise, step_sunrise_walkway: C.sunrise, step_concrete_box: C.box,
  step_corner: C.corner, step_corner_aisle: C.corner, step_corner_box: C.corner, step_corner_landing: C.corner_floor, corner_deck: C.corner_floor, corner_deck_edge: C.blue, corner_deck_board: C.green, corner_deck_pillar: C.pillar, corner_deck_under: C.dark, step_corner_stair: C.corner,
  stand_home_tread: C.yellow_stand, stand_home_box: C.yellow_stand, stand_home_strip: C.white, stand_home_end: C.yellow_stand, stand_home_beam: C.yellow_wall, stand_home_mesh: C.mesh, stand_vis_tread: C.yellow_stand, stand_vis_aisle: C.vis_aisle, stand_vis_strip: C.black,
  stand_wall_mr_row15: C.cast, stand_wall_visitor_ramp: C.yellow_wall, wall_back_kerb: C.grey_wall, wall_front_board: C.yellow_wall,
  wall_back_rear: C.yellow_wall, wall_mr_rear: C.cast, wall_vd_rear: C.yellow_wall, wall_away_rear: C.yellow_wall, wall_sun_rear: C.cast, wall_terrace_rear: C.yellow_wall, wall_corner_rear: C.green, gate_vd_v1: C.dark,
  gate_ss_walls: C.ss_wall, gate_mr_walls: C.cast, gate_sun_walls: C.cast_light, gate_back_walls: C.yellow_wall, ...Object.fromEntries(Object.keys(T.gates.items).map(name => [name, C.dark]))
}

const last = list => list[list.length - 1]
export const minus = (ranges, holes) => holes.reduce((left, [p, q]) => left.flatMap(([a, b]) => [[a, Math.min(b, p)], [Math.max(a, q), b]].filter(([x, y]) => y - x > 0.01)), ranges)
const rows = ({ rows: [from, to] }) => Array.from({ length: to - from + 1 }, (_, i) => from + i), WIDEST_AISLE = 1.7

const filled = new Map(Object.values(decks).map(deck => [deck.name, new Map()]))
for (const b of blocks) for (const [row, { runs }] of b.lines) { const list = filled.get(b.deck.name); list.set(row, [...list.get(row) ?? [], ...runs.map(r => ({ right: r.right - r.pitch / 2, left: r.left + r.pitch / 2, pitch: r.pitch }))].sort((a, b) => a.right - b.right)) }
const seats = (deck, row) => filled.get(deck).get(row) ?? [], overlap = ([a, b], { right, left }) => Math.min(b, left) - Math.max(a, right)

export const tiers = T.tiers.items.map(tier => {
  const aisles = [], keep = (a, b) => b - a > 0.3 && b - a < WIDEST_AISLE && !aisles.some(([p, q]) => Math.min(b, q) - Math.max(a, p) > 0.1) && aisles.push([a, b])
  for (const row of rows(tier)) for (const [p, q] of pairs(seats(tier.deck, row))) keep(p.left, q.right)
  const [right, left] = tier.edge, first = Math.min(...rows(tier).map(row => seats(tier.deck, row)[0].right)), end = Math.max(...rows(tier).map(row => last(seats(tier.deck, row)).left))
  if (first - right > 0.6) keep(right, first); if (left - end > 0.6) keep(end, left)
  return { ...tier, deck: decks[tier.deck], aisles: aisles.sort((a, b) => a[0] - b[0]) }
})
export const tierOf = (deck, row) => tiers.find(t => t.deck.name === deck && row >= t.rows[0] && row <= t.rows[1])

export const gates = Object.entries(T.gates.items).flatMap(([name, [kind, ...at]]) => at.map(u => {
  const g = T.gates.kinds[kind], tier = tierOf(kind, g.rows[0]), list = seats(kind, g.rows[0]), right = last(list.filter(r => r.left < u)).left, left = list.find(r => r.right > u).right
  let [a, b] = minus([[right, left]], tier.aisles).find(([p, q]) => p < u && q > u); if (g.widest && b - a > g.widest) [a, b] = [(a + b - g.widest) / 2, (a + b + g.widest) / 2]
  return { ...g, name, kind, deck: decks[kind], tier, right: a, left: b }
}))
const gatesAt = (deck, row) => gates.filter(g => g.deck === deck && row >= g.rows[0] && row <= g.rows[1]).map(g => [g.right, g.left])

const walkAfter = (deck, row) => T.walks.items.find(w => w.deck === deck.name && w.after === row), chair = T.wheelchair
function split(tier, row) {
  const { deck, edge, aisles } = tier, open = aisles.filter(a => !seats(deck.name, row).some(r => overlap(a, r) > 0.1)), holes = [...gatesAt(deck, row), ...skipped(deck.name, row)]
  const ways = minus([edge], holes).flatMap(([a, b]) => open.map(([p, q]) => [Math.max(a, p), Math.min(b, q), 'aisle']).filter(([p, q]) => q - p > 0.05))
  return [...ways, ...minus(minus([edge], holes), ways).map(([a, b]) => [a, b, 'seat'])].sort((a, b) => a[0] - b[0])
}
function skipped(deck, row) {
  if (deck === 'back' && row <= chair.rows[1]) return [wheel()]
  if (deck !== 'ss' || row < 19) return []
  const list = seats(deck, row), i = pairs(list).findIndex(([a, b]) => b.right - a.left > WIDEST_AISLE), [a, b] = [list[i].left, list[i + 1].right], ways = tierOf('ss', 1).aisles
  return minus([[a, b]], ways.filter(([p, q]) => Math.abs(p - a) < 0.1 || Math.abs(q - b) < 0.1))
}
function wheel() { const [a, b] = pairs(seats('back', 1)).map(([p, q]) => [p.left, q.right]).find(([p, q]) => q - p > WIDEST_AISLE); return minus([[a, b]], tierOf('back', 1).aisles.filter(([, q]) => Math.abs(q - b) < 0.1))[0] }

function boxes(draw, name, [right, left], list, sides) {
  const [a, b] = [right + 0.01, left - 0.01]
  for (const [s0, s1, low, high] of list) { draw.band(name, [s0, low], [s0, high], a, b); draw.band(name, [s0, high], [s1, high], a, b); if (sides) for (const u of [a, b]) draw.fin(name, u, [[s0, low], [s1, low], [s1, high], [s0, high]]) }
}
const { deep, lift, inset } = T.strip
const strip = (draw, name, [a, b], s, z) => draw.band(name, [s + 0.01, z + lift], [s + 0.01 + deep, z + lift], a + inset, b - inset)

function steps(add, tier, fine) {
  const { deck, face, style } = tier, draw = onDeck(add, deck), list = rows(tier), final = last(list), rear = !deck.rows.has(final + 1) && Object.values(T.rear.items).find(r => r.deck === deck.name)
  for (const row of list) {
    const { front, floor, below } = tread(deck, row), walk = walkAfter(deck, row), before = walkAfter(deck, row - 1), next = deck.rows.get(row + 1), parts = split(tier, row)
    const back = walk ? walk.at[0] : tread(deck, row).back, start = row === 1 ? tier.front ?? front : front, low = before ? before.z[1] : below ?? floor, up = walk ? walk.z[0] : next?.floor
    for (const [a, b, kind] of parts) {
      const name = fine && kind === 'aisle' ? tier.aisle : face, top = row === final && tier.top || name
      if (row === 1 && tier.walk) { draw.band(tier.walk, [start, floor], [front, floor], a, b); draw.band(top, [front, floor], [back, floor], a, b) } else draw.band(top, [start, floor], [back, floor], a, b)
      if (row === 1 && tier.board !== undefined) draw.band(style === 'low' ? tier.walk : 'wall_front_board', [start, tier.board], [start, floor], a, b)
      if (floor - low > 0.005 && !(deck.name === 'mr' && row === 16)) draw.band(before?.riser ?? name, [front, low], [front, floor], a, b)
      if (fine && kind === 'aisle' && tier.strip) strip(draw, tier.strip, [a, b], start, floor)
      if (fine && kind === 'aisle' && style !== 'low' && up - floor > 0.25 && (row < final || walk)) {
        const mid = (floor + up) / 2, s = back - Math.min(0.4, (back - front) / 2)
        boxes(draw, tier.outer && (a === tier.edge[0] || b === tier.edge[1]) ? tier.outer : tier.box, [a, b], [[s, back, floor, mid]], true); if (tier.strip) strip(draw, tier.strip, [a, b], s, mid)
      }
    }
    if (walk) crossing(add, tier, walk, fine)
    if (tier.ends !== false) for (const u of tier.edge) { const foot = tier.skirt === u ? 0 : floor - 0.6; draw.fin(face, u, [[start, foot], [back, foot], [back, floor], [start, floor]]) }
    if (row === final && rear) draw.strip(rear.face, [[back, floor], [back, rear.floor], [rear.s, rear.floor]], ...tier.edge)
  }
}
function crossing(add, tier, { deck: name, after, at: [s0, s1], z: [z0, z1], face, next }, fine) {
  const deck = decks[name], draw = onDeck(add, deck), { floor } = tread(deck, after), upper = tierOf(name, after + 1), edge = [Math.min(tier.edge[0], upper.edge[0]), Math.max(tier.edge[1], upper.edge[1])], end = tread(deck, after).back
  draw.band(face, [s0, floor], [s0, z0], ...tier.edge); draw.band(face, [s0, z0], [s1, z1], ...(end > s1 + 0.01 ? tier.edge : edge))
  if (!next || !fine) return
  const [count, wide] = next, { floor: top } = tread(deck, after + 1), rise = (top - z1) / count
  for (const way of split(upper, after + 1).filter(p => p[2] === 'aisle')) boxes(draw, upper.box, way, Array.from({ length: count === 2 ? 2 : count - 1 }, (_, i) => { const n = count === 2 ? 2 : count - 1; return [s1 - (n - i) * wide, s1, z1 + rise * i, z1 + rise * (i + 1)] }), true)
}

function ledge(add) {
  const { s, foot, top, back, steps: count } = T.mr_wall, tier = tierOf('mr', 16), draw = onDeck(add, tier.deck), ways = split(tier, 16), rise = (top - foot) / count, wide = (back - s) / (count - 1)
  for (const [a, b, kind] of ways) {
    if (kind === 'seat') { draw.band('stand_wall_mr_row15', [s, foot], [s, top], a, b); draw.band('step_mr_upper_aisle', [s, top], [back, top], a, b); continue }
    for (let i = 0; i < count; i++) { const z = foot + rise * i, at = s + wide * i; draw.band('step_concrete_box', [at, z], [at, z + rise], a, b); if (i < count - 1) draw.band('step_concrete_box', [at, z + rise], [at + wide, z + rise], a, b) }
    for (const u of [a, b]) if (!gates.some(g => g.kind === 'mr' && [g.right, g.left].includes(u))) draw.fin('stand_wall_mr_row15', u, [[s, foot], [back, foot], [back, top], [s, top]])
  }
}

function gate(add, g) {
  const { name, deck, kind, right, left, front, foot, low, high, mouth, lintel, thick, inside, drop, wall, over } = g, draw = onDeck(add, deck), after = tread(deck, g.rows[1] + 1), back = g.back ?? after.front, [a, b] = [right + thick, left - thick]
  draw.band(kind === 'back' ? 'step_back_walkway' : { ss: 'step_ss_walkway', mr: 'step_mr_walkway_low', sunrise: 'step_sunrise_walkway' }[kind], [front, foot], [back, foot], right, left)
  if (kind === 'back') {
    const list = rows(g).map(row => tread(deck, row))
    for (const u of [right, left]) for (const { front: s0, back: s1, floor } of list) if (floor > foot) draw.fin(wall, u, [[s0, foot], [s1, foot], [s1, floor], [s0, floor]])
    draw.band(wall, [back - 0.02, mouth], [back - 0.02, after.floor], right, left)
  } else {
    for (const [out, inner] of [[right, a], [left, b]]) {
      const top = [[front, foot], [back, foot], [back, high], [front, low]]
      draw.fin(wall, out, top); draw.fin(wall, inner, top); draw.band(wall, [front, foot], [front, low], Math.min(out, inner), Math.max(out, inner)); draw.band(wall, [front, low], [back, high], Math.min(out, inner), Math.max(out, inner))
    }
    draw.band(wall, [back, mouth], [back, lintel], a, b); draw.band(wall, [back, high], [back + over, high], right, left); draw.band(wall, [back + over, after.floor - 0.3], [back + over, high], right, left); for (const u of [right, left]) draw.fin(wall, u, [[back, after.floor - 0.6], [back + over, after.floor - 0.6], [back + over, high], [back, high]])
    if (high > lintel) draw.band(wall, [back, lintel], [back, high], a, b)
  }
  const far = back + inside, floor = foot - drop, top = drop ? mouth - drop * 0.6 : mouth
  draw.band(name, [back, foot], [far, floor], a, b); draw.band(name, [back, mouth], [far, top], a, b); for (const u of [a, b]) draw.fin(name, u, [[back, foot], [far, floor], [far, top], [back, mouth]]); draw.band(name, [far, floor], [far, top], a, b)
}

function rear(add) {
  for (const [name, { deck, s, floor, at: [right, left], top, thick, low, door, pier }] of Object.entries(T.rear.items)) {
    const draw = onDeck(add, decks[deck]), hole = door && T.vd_door, spans = low ? [[right, low[0], low[1]], [low[0], left, top]] : [[right, left, top]]
    for (const [a, b, high] of spans) {
      const holes = hole && hole.at[0] > a && hole.at[0] < b ? [hole.at] : []
      for (const [p, q] of minus([[a, b]], holes)) { draw.band(name, [s, floor], [s, high], p, q); draw.band(name, [s + thick, floor - 0.4], [s + thick, high], p, q) }
      draw.band(name, [s, high], [s + thick, high], a, b); for (const [p, q] of holes) draw.band(name, [s, hole.top], [s, high], p, q)
    }
    for (const [u, high] of [[right, spans[0][2]], [left, top], ...(low ? [[low[0], top]] : [])]) draw.fin(name, u, [[s, floor - 0.4], [s + thick, floor - 0.4], [s + thick, high], [s, high]])
    if (pier) for (const [a, b] of [[right, right + pier.wide], [left - pier.wide, left]]) { draw.band(name, [pier.s, floor], [pier.s, pier.top], a, b); draw.band(name, [pier.s, pier.top], [s + thick, pier.top], a, b); for (const u of [a, b]) draw.fin(name, u, [[pier.s, floor], [s, floor], [s, pier.top], [pier.s, pier.top]]) }
    if (hole) { const [a, b] = hole.at, far = s + hole.deep; draw.band(door, [s, floor], [far, floor], a, b); draw.band(door, [s, hole.top], [s + thick, hole.top], a, b); for (const u of [a, b]) draw.fin(door, u, [[s, floor], [s + thick, floor], [s + thick, hole.top], [s, hole.top]]) }
  }
}

function backEnds(add) {
  const { kerb: [wide, high], stair: [s0, s1, count], wide: way, thick } = T.back_ends, { deck, edge } = tierOf('back', 1), draw = onDeck(add, deck), top = walkAfter(deck, 7).z[0], rise = top / count, going = (s1 - s0) / (count - 1), list = rows({ rows: [1, 7] }).map(row => tread(deck, row))
  for (const [u, sign] of [[edge[0], -1], [edge[1], 1]]) {
    const span = (a, b) => [Math.min(a, b), Math.max(a, b)], outer = u + sign * wide, end = outer + sign * way, [f0, f1] = [list[0].front - 0.2, last(list).back]
    const z0 = list[0].floor + high, z1 = last(list).floor + high; for (const at of [u, outer]) draw.fin('wall_back_kerb', at, [[f0, 0], [f1, 0], [f1, z1], [f0, z0]]); draw.band('wall_back_kerb', [f0, z0], [f1, z1], ...span(u, outer)); draw.band('wall_back_kerb', [f0, 0], [f0, z0], ...span(u, outer))
    for (let i = 0; i < count; i++) { const s = s0 + going * i; draw.band('step_back_end', [s, rise * i], [s, rise * (i + 1)], ...span(outer, end)); draw.band('step_back_end', [s, rise * (i + 1)], [i < count - 1 ? s + going : s1 + 0.6, rise * (i + 1)], ...span(outer, end)) }
    for (const at of [end, end + sign * thick]) draw.fin('wall_back_kerb', at, [[s0 - 0.2, 0], [s1 + 0.6, 0], [s1 + 0.6, top + 0.12], [s0 - 0.2, 0.12]]); draw.band('wall_back_kerb', [s0 - 0.2, 0.12], [s1 + 0.6, top + 0.12], ...span(end, end + sign * thick))
  }
}
function wheelchair(add) {
  const [a, b] = wheel(), tier = tierOf('back', 1), draw = onDeck(add, tier.deck), { z, face, rows: [, final] } = chair, end = tread(tier.deck, final).back, s = tier.front
  draw.strip(face, [[s, 0], [s, z], [end, z]], a, b); for (const u of [a, b]) draw.fin(face, u, [[s, 0], [end, 0], [end, z], [s, z]])
}
function ramp(add) {
  const { u, at: [s0, s1], z: [z0, z1], top, thick } = T.visitor_ramp, name = 'stand_wall_visitor_ramp', draw = onDeck(add, tierOf('visitor', 1).deck)
  for (const at of [u, u + thick]) draw.fin(name, at, [[s0, z0], [s1, z1], [s1, top], [s0, top]])
  draw.band(name, [s0, top], [s1, top], u, u + thick); for (const [s, z] of [[s0, z0], [s1, z1]]) draw.band(name, [s, z], [s, top], u, u + thick)
}
function terraceEnds(add) {
  const { beam, leg, side7, down8 } = T.terrace_end, low = tierOf('terrace', 5), high = tierOf('terrace', 6), draw = onDeck(add, low.deck), [a, b] = [low.edge[1], high.edge[1]], { front, floor } = tread(low.deck, 6), end = T.rear.items.wall_terrace_rear.s
  draw.box('stand_home_beam', [a, b], [front - 0.12, front], [floor - beam, floor], ['back']); draw.band('stand_home_mesh', [front + 0.3, 0], [front + 0.3, floor - beam], a, b)
  for (const u of [a + 0.02, (a + b) / 2, b - leg - 0.02]) draw.box('stand_home_end', [u, u + leg], [front - 0.05, front + leg], [0, floor], ['top', 'bottom'])
  for (const row of rows({ rows: [1, 5] })) { const { front: s0, back: s1, floor: z } = tread(low.deck, row); draw.fin('stand_home_mesh', a - 0.02, [[s0, 0], [s1, 0], [s1, z - 0.3], [s0, z - 0.3]]) }
  const [u0, , s0, s1, z] = down8, count = Math.round(z / 0.2), going = (s1 - s0) * 0.62 / count, foot = s1 - going * count, back = tread(low.deck, high.rows[1]).back
  for (let i = 0; i < count; i++) { const s = foot + going * i; draw.strip('stand_home_end', [[s, z * i / count], [s, z * (i + 1) / count], [i < count - 1 ? s + going : back, z * (i + 1) / count]], u0, high.edge[0]) }
  for (const u of [u0, high.edge[0]]) { const s = s1 - going; draw.fin('stand_home_end', u, [[foot, 0], [s, z - 0.5], [s, z], [foot, z / count]]); draw.fin('stand_home_end', u, [[s, z - 0.5], [back, z - 0.35], [back, z], [s, z]]) }
  for (const row of rows(high)) { const { front: s0, back: s1, floor: top } = tread(low.deck, row); draw.fin('stand_home_end', high.edge[0], [[s0, top - 0.7], [s1, top - 0.7], [s1, top], [s0, top]]) }
  const { u: [head, near, edge, end7], z: [high7, flat], steps: [few, many] } = side7, drop = flat / many, tall = 0.25
  for (let i = 1; i < few; i++) draw.box('stand_home_end', [head + (near - head) * (i - 1) / (few - 1), head + (near - head) * i / (few - 1)], side7.s, [flat - tall, high7 - (high7 - flat) * i / few])
  draw.box('stand_home_end', [near, edge], side7.s, [flat - tall, flat])
  for (let i = 1; i < many; i++) draw.box('stand_home_end', [edge + (end7 - edge) * (i - 1) / (many - 1), edge + (end7 - edge) * i / (many - 1)], side7.s, [Math.max(0, flat - drop * i - tall), flat - drop * i])
}

function corner(add, fine) {
  const K = T.corner, tier = tierOf('corner', 1), { deck } = tier, draw = onDeck(add, deck), at = ([x, y], z) => ({ x, y, z }), far = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]), wall = (name, p, q, low, high) => add(name, [at(p, low), at(q, low), at(q, high), at(p, high)], [0, 0, far(p, q), 0, far(p, q), 1, 0, 1])
  const [p, q] = K.front, back = tread(deck, 1).front, [pu, qu] = [p, q].map(([x, y]) => locate(deck, { x, y }).u), on = u => { const { x, y } = spot(deck, u, back, 0); return [x, y] }
  const inner = [p, q].map((v, i) => { const { u, s } = locate(deck, { x: v[0], y: v[1] }), { x, y } = spot(deck, u, s + K.kerb, 0); return [x, y] }), long = far(p, q), deep = far(p, on(pu))
  add('corner_deck', [at(inner[0], K.floor), at(inner[1], K.floor), at(on(qu), K.floor), at(on(pu), K.floor)], [0, 0, long, 0, long, deep, 0, deep])
  wall('corner_deck_edge', p, q, K.band, K.lip); wall('corner_deck_edge', ...inner, K.floor, K.lip); add('corner_deck_edge', [at(p, K.lip), at(q, K.lip), at(inner[1], K.lip), at(inner[0], K.lip)], [0, 0, long, 0, long, 1, 0, 1]); wall('corner_deck_board', p, q, K.board, K.band)
  wall('corner_deck_under', p.map((v, i) => v + (q[i] - v) * K.cloth.from), q, K.cloth.z, K.board)
  for (const [t, off] of K.pillars) { const { u, s } = locate(deck, { x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t }), sides = fine ? 10 : 6, ring = Array.from({ length: sides + 1 }, (_, i) => { const w = i / sides * 2 * Math.PI, { x, y } = spot(deck, u + Math.cos(w) * K.pillar / 2, s + off + K.pillar / 2 + Math.sin(w) * K.pillar / 2, 0); return [x, y] }); for (const [c, e] of pairs(ring)) wall('corner_deck_pillar', c, e, 0, K.board + 0.1) }
  const [[lx, ly], [mx, my]] = K.landing; add('step_corner_landing', [[lx, ly], [mx, ly], [mx, my], [lx, my]].map(v => at(v, K.floor)), [0, 0, lx - mx, 0, lx - mx, my - ly, 0, my - ly])
  for (const [c, e] of [[[lx, ly], [lx, my]]]) { wall('corner_deck_edge', c, e, K.band, K.lip); wall('corner_deck_board', c, e, K.board, K.band) }
  add('step_corner_landing', [[lx, ly], [mx, ly], on(tier.edge[0]), on(pu)].map(v => at(v, K.floor)), [0, 0, 1, 0, 1, 1, 0, 1])
  wall('wall_corner_rear', ...K.rear, tread(deck, 3).floor - 1.2, K.rear_top); wall('corner_deck_under', ...K.rear, 0, tread(deck, 3).floor - 1.2)
  const top = tread(deck, 3); add('step_corner_aisle', [spot(deck, tier.edge[0] - 1, top.back, top.floor), spot(deck, tier.edge[1] + 0.3, top.back, top.floor), at(K.rear[1], top.floor), at(K.rear[0], top.floor)], [0, 0, 12, 0, 12, 1, 0, 1])
  for (const t of tiers.filter(t => t.deck === deck)) for (const row of rows(t)) { const { front: s0, back: s1, floor } = tread(deck, row); for (const u of t.edge) draw.fin('corner_deck_edge', u, [[s0, floor - 0.35], [s1, floor - 0.35], [s1, floor + 0.12], [s0, floor + 0.12]]) }
  const { steps: count, deep: going, wide, z } = K.stair, [a, b] = [tier.edge[1] - wide, tier.edge[1]], drop = (K.floor - z) / count, from = locate(deck, { x: q[0], y: q[1] }).s
  for (let i = 0; i < count; i++) { const s = from - going * i; draw.band('step_corner_stair', [s, K.floor - drop * i], [s, K.floor - drop * (i + 1)], a, b); if (i < count - 1) draw.band('step_corner_stair', [s - going, K.floor - drop * (i + 1)], [s, K.floor - drop * (i + 1)], a, b) }
}

function marks(add, tier) {
  const { home, away, lift: up, ends: [near, far] } = T.marks, draw = onDeck(add, tier.deck), half = (tier.deck.name === 'terrace' ? home : away) / 2
  for (const row of rows(tier)) { const { front, back, floor } = tread(tier.deck, row); for (const { right, left, pitch } of seats(tier.deck.name, row)) for (let i = 0, n = Math.round((left - right) / pitch); i <= n; i++) draw.band(tier.marks, [front + near, floor + up], [back - far, floor + up], right + i * pitch - half, right + i * pitch + half) }
}

export function build(add, fine) {
  for (const tier of tiers) { steps(add, tier, fine); if (fine && tier.marks) marks(add, tier) }
  ledge(add); for (const g of gates) gate(add, g)
  rear(add); backEnds(add); wheelchair(add); ramp(add); terraceEnds(add); corner(add, fine)
}
