import { blockOf, blocks, d, decks, stadium, toDeck, toPitch } from './geometry.js'
import { onDeck, p3, pairs, point } from './pen.js'

export const { rails: R, stands: S } = stadium.shell
const codes = (head, from, to) => Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => blockOf(head + (from + i * Math.sign(to - from))))
const ring = [...codes('N', 34, 21), ...codes('E', 39, 21), ...codes('S', 34, 21)]
const lower = blocks.filter(b => b.tier === 1), straight = ['main', 'back', 'south', 'north'].map(name => decks[name]), corner = ['nw', 'sw', 'ne', 'se'].map(name => decks[name])

export const edges = run => [run.right - run.pitch / 2, run.left + run.pitch / 2]
export const span = (b, row) => { const all = b.lines.get(row).runs.map(edges); return [Math.min(...all.map(e => e[0])), Math.max(...all.map(e => e[1]))] }
const without = (list, [a, c]) => list.flatMap(([p, q]) => [[p, Math.min(q, a)], [Math.max(p, c), q]]).filter(([p, q]) => q - p > 0.3)
const line = (deck, s, z, us) => us.map(u => point(deck, u, s, z))
const cross = (deck, s, other, t) => { const [a, b] = [0, 1].map(u => toDeck(other, toPitch(deck, u, s)).s - t); return a / (a - b) }

const front = (deck, us) => { const { at, floor } = deck.rows.get(1); return line(deck, at - R.front.before, floor, us) }
const reach = deck => { const side = stadium.plan.front_wall[deck.name].map(([x, y]) => toDeck(deck, { x, y }).u).sort((a, b) => a - b); return [side[0] + 0.15, side[1] - 0.15] }
const inner = R.pitch_stair.x[1]
export const lowerFronts = straight.flatMap(deck => { const [a, b] = reach(deck); return deck.name === 'main' ? [[a, -inner], [inner, b]].map(us => front(deck, us)) : [front(deck, [a, b])] })
const fourth = decks.main.rows.get(4).floor
export const benchFronts = [-1, 1].map(way => line(decks.main, R.bench.s, fourth, R.bench.x.map(x => way * x)))
export const balconyFronts = corner.map(deck => { const all = lower.filter(b => b.deck === deck).map(b => span(b, 1)); return front(deck, [Math.min(...all.map(e => e[0])) - R.front.side, Math.max(...all.map(e => e[1])) + R.front.side]) })

const upperLine = deck => deck.rows.get(1).at - R.front.before, upperFloor = decks.back_upper.rows.get(1).floor
const around = (each, z, from, to) => {
  const turn = ['main_upper', 'nw_upper', 'north_upper', 'ne_upper', 'back_upper', 'se_upper', 'south_upper', 'sw_upper', 'main_upper'].map(name => decks[name])
  return [point(turn[0], from, each(turn[0]), z), ...pairs(turn).map(([p, q]) => point(p, cross(p, each(p), q, each(q)), each(p), z)), point(turn[0], to, each(turn[0]), z)]
}
export const upperFront = around(upperLine, upperFloor, R.front.main_end, -R.front.main_end)

export const mouth = b => { const runs = b.lines.get(6)?.runs; return runs?.length === 2 ? [edges(runs[1])[1], edges(runs[0])[0]].sort((a, c) => a - c) : null }
export const lanes = pairs(ring).map(([right, left]) => ({ right, left, deck: right.deck, fold: right.deck !== left.deck }))
export const gates = lanes.filter(lane => !lane.fold).map(({ deck, right, left }) => ({ deck, u: (span(right, 2)[1] + span(left, 2)[0]) / 2, s: upperLine(deck), z: upperFloor }))

const hoop = (deck, u, row, over) => { const { at, floor } = deck.rows.get(row); return { deck, u, s: [at - R.hoops.long / 2, at + R.hoops.long / 2], floor, top: floor + over } }
export const upperHoops = lanes.flatMap(({ right, left }) => {
  const { swap, none, both, top } = R.hoops, odd = swap.includes(right.code) ? left : right
  return [[right, 1, 1], [left, 0, -1]].flatMap(([b, end, way]) => b.rows
    .filter(row => ((row % 2 === 1) === (b === odd) || row === both.row && both.lanes.includes(right.code)) && !none.includes(row) && !(b.deck === decks.back_upper && row === top))
    .map(row => hoop(b.deck, span(b, row)[end] + way * R.hoops.inset, row, R.hoops.over.upper)))
})
const south = codes('S', 5, 9)
export const lowerHoops = pairs(south).flatMap(([left, right]) => Array.from({ length: R.hoops.last / 2 }, (_, i) => 2 * i + 1).map(row => hoop(right.deck, span(left, row)[0] - 0.98 + R.hoops.inset, row, R.hoops.over.lower)))

const walk = d.floor_3, terrace = decks.back_upper.rows.get(5).floor, landingFloor = walk + R.landing.floor
export const row3 = ring.flatMap(b => {
  const { at } = b.lines.get(3), four = b.lines.get(4)
  return (four ? without([span(b, 3)], span(b, 4)) : [span(b, 3)]).map(([p, q]) => line(b.deck, at + R.row3.behind, walk, [p + R.row3.inset, q - R.row3.inset]))
})

const isCorner = deck => /^[ns][ew]_/.test(deck.name), sixth = deck => (deck.rows.get(6) ?? decks.back_upper.rows.get(6)).at, landLine = deck => sixth(deck) - R.landing.line
const beside = b => [ring[ring.indexOf(b) - 1], ring[ring.indexOf(b) + 1]]
const shelf = b => b.lines.has(5) && !beside(b).every(n => n && mouth(n)), between = b => isCorner(b.deck) && beside(b).every(n => n?.deck === b.deck)
const lowEnd = joined => { const [run, fall] = R.landing.low, drop = joined ? landingFloor + R.landing.over - terrace - R.platform.over : fall; return [run * drop / fall, drop] }
const stepsDown = (b, u) => !b.rows.includes(6) || b.lines.has(5) && Math.abs((span(b, 5)[0] > u ? span(b, 5)[0] : span(b, 5)[1]) - u) < 1.2 ? 'low' : 'high'
const shut = b => b.rows.includes(6) && !b.lines.has(5) && !mouth(b) && !isCorner(b.deck)
export const landings = lanes.filter(({ right, left, fold }) => !fold && [right, left].some(b => b.rows.includes(6))).map(({ deck, right, left }) => {
  const closed = shut(right) || shut(left), u = (span(right, 3)[1] + span(left, 3)[0]) / 2, s = landLine(deck), up = (closed ? shut(right) : stepsDown(left, u) === 'high') ? 1 : -1, { half, high, shut: [end, turn] } = R.landing, below = up > 0 ? right : left, low = lowEnd(isCorner(deck) || shelf(below))
  const nodes = [...closed ? [[-end, 0, turn], [-end, 0]] : [[-half - low[0], -low[1]], [-half, 0]], [half, 0], [half + high[0], -high[1]]].map(([a, z, back = 0]) => [u + up * a, landingFloor + z, s + back])
  return { deck, u, s, up, right, left, closed, path: nodes.map(([a, z, at]) => point(deck, a, at, z)), low: nodes[0][0], frame: [-1, 0, 1].map(k => point(deck, u + k * R.landing.frame, s - R.landing.before, landingFloor)) }
})
export const folds = lanes.filter(lane => lane.fold).map(({ right, left }) => {
  const [side, bend] = isCorner(right.deck) ? [left, right] : [right, left], [s, t] = [side.deck, bend.deck].map(landLine), u = cross(side.deck, s, bend.deck, t), way = Math.sign(u), { high, fold: { side: near, bend: far, frame } } = R.landing, low = lowEnd(true)
  const beside = ring.filter(b => b.deck === bend.deck).map(b => span(b, 2)), middle = (Math.min(...beside.map(e => e[0])) + Math.max(...beside.map(e => e[1]))) / 2, v = toDeck(bend.deck, toPitch(side.deck, u, s)).u, to = Math.sign(v - middle), end = v - to * far
  return { side, bend, low: end - to * low[0], to, path: [point(side.deck, u - way * (near + high[0]), s, landingFloor - high[1]), point(side.deck, u - way * near, s, landingFloor), point(side.deck, u, s, landingFloor), point(bend.deck, end, t, landingFloor), point(bend.deck, end - to * low[0], t, landingFloor - low[1])], frame: [0, 0.5, 1].map(k => point(bend.deck, v - to * k * frame, t - R.landing.before, landingFloor)) }
})

export const platforms = ring.filter(shelf).map(b => {
  const [p, q] = span(b, 5), low = [...landings.filter(l => l.deck === b.deck).map(l => l.low), ...folds.filter(f => f.bend === b).map(f => f.low)], near = u => low.find(v => Math.abs(v - u) < 1.2)
  return { b, us: [near(p) ?? p - R.platform.side, near(q) ?? q + R.platform.side], free: [near(p) === undefined, near(q) === undefined] }
})
export const platformRails = platforms.map(({ b, us, free }) => {
  const s = landLine(b.deck), turn = i => free[i] ? [point(b.deck, us[i], s + R.platform.turn, terrace)] : []
  return { path: [...turn(0), ...line(b.deck, s, terrace, us), ...turn(1)], free }
})
export const row6 = ring.filter(b => b.rows.includes(6)).flatMap(b => {
  if (b.lines.has(5) && (!shelf(b) || between(b))) return []
  const { at, floor, runs } = b.lines.get(6), taken = platforms.find(p => p.b === b)?.us
  return runs.map(edges).flatMap(e => taken ? without([e], taken) : [e]).map(us => line(b.deck, at - R.row6.front, floor, us))
})
export const screenRails = ['sw_upper', 'ne_upper'].map(name => {
  const deck = decks[name], from = landings.find(l => l.deck === deck).low, bare = folds.find(f => f.bend.deck === deck && !f.bend.rows.includes(6)).low
  return line(deck, landLine(deck), terrace, [from, bare])
})
export const mouths = ring.filter(mouth).map(b => {
  const { deck } = b, us = mouth(b), middle = (us[0] + us[1]) / 2, { half, thick, side_top: [low, high] } = S.mouth, wide = half + thick / 2, step = deck.rows.get(5).at + stadium.shell.chairs.riser_behind
  return { b, path: [[-1, low], [-1, high], [1, high], [1, low]].map(([way, [s, z]]) => point(deck, middle + way * wide, step + s, z)) }
})

const lastRow = b => b.rows.at(-1), wheel = lower.filter(b => lastRow(b) === 18)
export const wheels = wheel.map(b => { const [p, q] = span(b, 18), us = [p + R.wheel.inset[0], q - R.wheel.inset[1]], s = b.lines.get(18).at + R.wheel.behind; return { deck: b.deck, us, s, z: d.floor_2, path: [point(b.deck, us[0], s + R.wheel.turn, d.floor_2), ...line(b.deck, s, d.floor_2, us), point(b.deck, us[1], s + R.wheel.turn, d.floor_2)] } })
export const lowerBacks = lower.filter(b => lastRow(b) === 20).map(b => line(b.deck, b.lines.get(20).at + R.back_lower.behind, d.floor_2, span(b, 20)))
export const balconyBacks = lower.filter(b => lastRow(b) === 5).map(b => ({ deck: b.deck, us: span(b, 5), s: b.lines.get(5).at + R.balcony_back.behind, z: d.floor_2, boards: !['N1', 'N13'].includes(b.code) }))
const { landing: L } = S.upper
export const stepSigns = landings.filter(l => mouth(l.up > 0 ? l.left : l.right)).flatMap(({ deck, up, right, left }) => {
  const [gate, other] = up > 0 ? [left, right] : [right, left], [a, c] = [[right, 1], [left, 0]].map(([b, end]) => [1, 2, 3].map(r => span(b, r)[end]).sort((p, q) => p - q)[1]), rise = (L.z - walk) / L.risers
  return [gate, other].map((b, k) => ({ deck, way: up, u: (up > 0 ? c : a) + up * (k * L.high + 0.012), top: L.z - k * rise, rise, code: b.code, rows: `${Math.min(...b.rows.filter(r => r > 4))}-${b.rows.at(-1)}`, s: sixth(deck) }))
})
export const row14 = R.row14.blocks.map(code => { const b = blockOf(code), { at, floor } = b.lines.get(14); return { deck: b.deck, us: span(b, 14), s: at + R.row14.behind, z: floor } })

const stairs = (deck, u) => { const { turn, top } = R.balcony_mid, [a, b] = [1, 5].map(row => deck.rows.get(row)), end = b.at + turn; return [[a.at - R.front.before, a.floor], [end, d.floor_2], [end + top, d.floor_2]].map(([s, z]) => point(deck, u, s, z)) }
export const balconyMids = Object.entries(S.balcony.mid).filter(([, lanes]) => Array.isArray(lanes)).flatMap(([name, lanes]) => {
  const deck = decks[name]; if (lanes.length === 1) return [{ path: stairs(deck, (lanes[0][0] + lanes[0][1]) / 2), wall: false }]
  const middle = (Math.min(...lanes.flat()) + Math.max(...lanes.flat())) / 2
  return lanes.map(lane => lane.toSorted((p, q) => Math.abs(p - middle) - Math.abs(q - middle))[0]).map(u => ({ path: stairs(deck, u + Math.sign(middle - u) * 0.08), wall: true }))
})
const triangles = lower.filter(b => lastRow(b) === 9)
export const slopes = triangles.map(b => {
  const [p, q] = span(b, 1), way = Math.abs(p) < Math.abs(q) ? -1 : 1, u = way < 0 ? span(b, 9)[0] + R.slope.wall : span(b, 9)[1] - R.slope.wall, near = corner.toSorted((g, h) => gap(g) - gap(h))[0]
  function gap(deck) { return Math.hypot(...['x', 'y'].map(k => toPitch(deck, 0, deck.rows.get(1).at)[k] - toPitch(b.deck, u, 55)[k])) }
  const along = t => { const [a, c] = [40, 80].map(s => toDeck(near, toPitch(b.deck, u, s)).s - t); return 40 + 40 * a / (a - c) }, one = near.rows.get(1)
  return { b, way, u, path: S.slope.top.map(([s, z]) => point(b.deck, u, along(one.at + s), z)) }
})

const { premium: P, tunnel: T } = R, eighth = decks.main.rows.get(8).floor
export const tunnel = [[-1, 0], [-1, 1], [-1, 2], [1, 2], [1, 1], [1, 0]].map(([way, i]) => point(decks.main, way * T.half, T.s[i], [fourth, eighth, eighth][i]))
export const pitchStairs = [-1, 1].flatMap(way => R.pitch_stair.x.map(x => R.pitch_stair.s.map(s => point(decks.main, way * x, s, decks.main.rows.get(1).floor))))
export const premium = line(decks.main, P.s, P.top, [-P.half, P.half])
export const premiumEnds = [-1, 1].map(way => S.premium.end_top.map(([s, z]) => point(decks.main, way * (P.half + 0.14), s, z)))
export const skybox = [-1, 1].map(way => line(decks.main, R.skybox.s, d.upper_front_main_top + R.skybox.over, R.skybox.x.map(x => way * x)))
const { press: K } = R, { floor: loft, balcony: ledge } = S.main4
export const press = [
  [[-K.centre, K.back], [-K.centre, K.front], [K.centre, K.front], [K.centre, K.back]].map(([u, s]) => point(decks.main, u, s, loft)),
  ...K.between.flatMap(([a, b]) => [[-b, -a], [a, b]]).map(us => line(decks.main, K.inside, loft, us)),
  ...[-1, 1].map(way => line(decks.main, K.ledge.s, ledge.z[1], K.ledge.x.map(x => way * x)))
]
export const cameras = ['S29', 'N26'].map(code => {
  const b = blockOf(code), [right, left] = b.lines.get(17).runs.map(edges).sort((p, q) => p[0] - q[0]), last = b.lines.get(18), [u0, u1] = [right[1] + 0.05, left[0] - 0.05], [s0, s1] = [b.lines.get(17).at - R.camera.front, last.at + R.camera.back]
  return [[u0, s1], [u0, s0], [u1, s0], [u1, s1]].map(([u, s]) => point(b.deck, u, s, last.floor))
})
const { bare, edges: steps, rise } = S.main2
export const upperBacks = [-1, 1].map(way => line(decks.main_upper, R.upper_back.s, S.upper.landing.z + steps.length * rise, [bare + 0.05, R.upper_back.end].map(u => way * u)))

const panels = [
  ...landings.map(({ deck, u, s, up }) => ({ deck, s, at: a => u + up * a, from: -R.landing.half - R.panel.near, flat: R.landing.half })),
  ...folds.map(({ side, path }) => { const { deck } = side, [, top, bend] = path.map(([x, y]) => toDeck(deck, { x, y })), way = Math.sign(top.u - bend.u); return { deck, s: top.s, at: a => bend.u + way * a, from: 0, flat: Math.abs(top.u - bend.u) } })
]
function panel(add, { deck, s, at, from, flat }) {
  const { steel, out, run } = R.panel, low = walk + 0.02, top = landingFloor + 0.02, foot = flat + run, quad = (name, off, corners) => add(name, corners.map(([a, z]) => p3(...point(deck, at(a), s - off, z))))
  const slope = z => flat + run * (top - z) / (top - walk)
  quad('step_landing_panel', out, [[from, top - steel], [flat, top - steel], [flat, top], [from, top]]); quad('step_landing_panel', out, [[flat, top - steel], [foot, low], [foot, low + 0.12], [flat, top]])
  const inset = slope(top - 0.25) - run * 0.45, end = foot - 0.35, lip = low + 0.2
  quad('gate_upper_side_boards', out + 0.012, [[from, low], [inset, low], [inset, top - steel], [from, top - steel]]); quad('gate_upper_side_boards', out + 0.012, [[inset, low], [end, low], [end, lip], [inset, top - steel]])
}

const B = R.boards, fills = { w: null, b: 'board_blue', r: 'board_red', m: 'board_maroon', y: 'board_yellow', g: 'board_green', k: 'board_black', s: 'board_sky', o: 'board_orange', p: 'board_pink' }
function boards(add, name, { z, rows }) {
  for (const [row, { deck: key, us: [from, to], fill }] of rows.entries()) {
    const deck = decks[key], s = deck.rows.get(1).at - 0.9 - B.out, wide = (to - from) / fill.length
    ;[...fill].forEach((letter, i) => {
      const id = 2 * (1 + i + 40 * row), marked = (name, corners) => add(name, corners, [id, 0, id + 1, 0, id + 1, 1, id, 1])
      const a = from + wide * i, put = (as, u0, u1, off) => onDeck(letter === '.' ? add : marked, deck).band(as, [s + off, z[0]], [s + off, z[1]], u0, u1)
      if (letter !== '.') return put(fills[letter] ?? name, a + 0.02, a + wide - 0.02, 0)
      const n = B.frame; for (let k = 0; k < n; k++) put('rail_ad_frame', a + wide * k / n + (k ? 0.012 : 0.04), a + wide * (k + 1) / n - (k < n - 1 ? 0.012 : 0.04), 0.015)
    })
  }
}
function posters(add) {
  const { back, rows } = B.posters
  for (const { deck: key, z, us, fill } of rows) {
    const deck = decks[key], s = deck.rows.get(1).at - 0.9 + back
    us.forEach(([a, b], i) => onDeck(add, deck).band(fills[fill[i]] ?? 'wall_balcony_posters', [s, z[0]], [s, z[1]], a, b))
  }
}
export const wheelBoards = wheels.map(({ deck, us: [from, to], s }) => { const middle = (from + to) / 2, { bay, count, board: [wide] } = R.wheel; return { deck, s, us: Array.from({ length: count }, (_, i) => middle + (i - (count - 1) / 2) * bay).map(u => [u - wide / 2, u + wide / 2]) } })

const hex = text => parseInt(text.slice(1), 16), { white, steel, plate, w: paper, ...ink } = Object.fromEntries(Object.entries(R.colours).filter(([, v]) => v[0] === '#').map(([key, v]) => [key, hex(v)]))
export const light = {
  step_landing_panel: steel, rail_ad_frame: plate, gate_upper_side_boards: white,
  ...Object.fromEntries(['wall_upper_boards', 'wall_front_boards', 'wall_balcony_boards', 'wall_balcony_posters', 'gate_tunnel_board', 'wall_back_rear_sign', 'rail_wheelchair_board', 'rail_back_board'].map(name => [name, paper])),
  ...Object.fromEntries(Object.entries(ink).map(([key, colour]) => [fills[key], colour]))
}
export const clear = []
export function build(add, fine) {
  for (const p of panels) panel(add, p)
  boards(add, 'wall_upper_boards', B.upper); boards(add, 'wall_front_boards', B.front); boards(add, 'wall_balcony_boards', B.balcony); posters(add)
  const { tunnel: T, rear: { x, y, z } } = B
  onDeck(add, decks.main).band('gate_tunnel_board', [T.s, T.z[0]], [T.s, T.z[1]], -T.half, T.half)
  add('wall_back_rear_sign', [p3(x[0], y, z[0]), p3(x[1], y, z[0]), p3(x[1], y, z[1]), p3(x[0], y, z[1])])
  for (const { deck, s, us } of wheelBoards) for (const [a, b] of us) onDeck(add, deck).band('rail_wheelchair_board', [s, d.floor_2 + R.wheel.over - 0.05 - R.wheel.board[1]], [s, d.floor_2 + R.wheel.over - 0.05], a, b)
  for (const { deck, s, us: [from, to], z } of balconyBacks.filter(b => b.boards)) { const [wide, high] = R.balcony_back.board, top = z + R.balcony_back.over - 0.04; for (const [a, b] of [[from + 0.04, from + 0.04 + wide], [to - 0.04 - wide, to - 0.04]]) onDeck(add, deck).band('rail_back_board', [s, top - high], [s, top], a, b) }
}
