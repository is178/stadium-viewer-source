import { blocks, d, decks, stadium } from './geometry.js'
import { block, mix, onDeck, p3, pairs, tread } from './pen.js'

const S = stadium.shell.stands, { main: M, main_gates: G, main_upper: U, club: C, back: B, back_front: F, north: N, south: Z } = S, both = [-1, 1]

export const light = {
  step_main_lower: 0xd2d2cc, terrace_main_lower: 0xb4b5b2, walk_main_lower: 0xc6c6c0, step_main_club: 0x9a9289, terrace_main_club: 0x8d857b, step_main_upper: 0xb9bab7, terrace_main_upper: 0x9fa1a2, walk_main_upper: 0x9a9c9d,
  step_back: 0xb3ac9b, terrace_back: 0x7d786c, walk_back: 0x9c988c, step_north: 0xc9cac4, terrace_north: 0xa2a4a1, walk_north: 0xa9aba7, step_south: 0xd4bb97, terrace_south: 0xcdb08a, walk_south: 0xc9b190, step_south_line: 0xe2b23c,
  wall_main_front: 0xd6d6d0, wall_main_low_side: 0xcfcfc9, wall_main_raised: 0xd2d2cc, gate_main_low_wide: 0xcdbfa6, gate_main_low_red: 0x943746, gate_main_low_dark: 0x4a4036, gate_main_low_end: 0xb9b2a4, gate_main_low_end_red: 0x943746,
  wall_main_upper_front: 0xc3c7cb, gate_main_upper: 0xc2c2bd, gate_main_upper_red: 0x8f3543, gate_main_upper_dark: 0x3a3836, gate_main_upper_line: 0xd9b340, gate_main_upper_pink: 0xe4408c,
  wall_main_rear: 0x9fa19f, wall_main_rear_pipe: 0x7f8385, wall_main_rear_pedestal: 0xb4b5b1, wall_main_end_upper: 0x8f9192, wall_main_end_lower: 0xb3b4b0, wall_main_end_cap: 0xdadad4, wall_main_end_step: 0xb9bab5, wall_main_end_step_dark: 0x25272a, wall_main_south_outer: 0xd8d9d6, wall_main_south_door: 0x1f2123, wall_main_south_louvre: 0x8c5242,
  wall_back_front: 0x171d1d, wall_back_front_inner: 0xa8a493, wall_back_front_beam: 0xe6e6e1, wall_back_ne_low: 0xdcc39b, side_back_ne_ramp: 0xb7b0a0, wall_back_ne_panel: 0x8f9ba6, wall_back_ne_roof: 0xb9bdbe, wall_back_ne_dark: 0x1c1f22, wall_back_se_low: 0x7a6a52, side_back_se_steps: 0xa79e8c,
  wall_back_mid_low: 0xdcdcd4, wall_back_upper_front: 0x9a978c, gate_back: 0xe70157, gate_back_dark: 0x1a1719, gate_back_end_slab: 0xd9d9b9, wall_back_rear: 0xa09c90, wall_back_end: 0xb09f82, wall_back_end_cap: 0xe2ded2,
  wall_north_front: 0xcfd0ca, wall_north_mid: 0xb4b8b8, gate_north: 0xd3d4cf, gate_north_red: 0x8f3543, gate_north_dark: 0x2b2d2e, wall_north_end: 0xd9d1b8, wall_north_end_cap: 0xeeeeea,
  wall_south_front: 0xd8d4c8, wall_south_mid: 0xe9e7e0, wall_south_rear: 0xecebe6, wall_south_side: 0xe9e7e0, base_south_front: 0xf0efea
}

const runsOf = (deck, row) => blocks.filter(b => b.deck === deck && b.lines.has(row)).flatMap(b => b.lines.get(row).runs.map(r => [r.right - r.pitch / 2, r.left + r.pitch / 2])).sort((a, b) => a[0] - b[0]).reduce((out, [a, b]) => { const last = out.at(-1); if (last && a - last[1] < 0.3) last[1] = Math.max(last[1], b); else out.push([a, b]); return out }, [])
const gaps = (deck, row, from = 0.7, to = 1.45) => pairs(runsOf(deck, row)).map(([[, a], [b]]) => [a, b]).filter(([a, b]) => b - a > from && b - a < to)
const without = (spans, [a, b]) => spans.flatMap(([p, q]) => b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([v, w]) => w - v > 0.01))
const within = ([a, b], [from, to]) => a >= from && a <= to && b >= from && b <= to
const covers = (rows, row) => row >= rows[0] && row <= rows[1], has = (spans, u) => spans.some(([a, b]) => u > a && u < b)
const mirror = ([a, b]) => [-b, -a]

const lanes = {
  main: gaps(decks.main, 7), club: gaps(decks.main_club, 1, 0.7, 1.7), upperFront: gaps(decks.main_upper, 21), upper: gaps(decks.main_upper, 28), back: gaps(decks.back, 1), backUpper: gaps(decks.back_upper, 24), north: gaps(decks.north, 1), south: gaps(decks.south, 1)
}

const missing = (deck, front, behind) => runsOf(deck, front).reduce((spans, run) => without(spans, [run[0] - 0.02, run[1] + 0.02]), runsOf(deck, behind)).filter(([a, b]) => b - a > 1.5)
export const mainMouths = U.mouths.at.flatMap(x => both.map(s => s * x + U.mouths.shift)).sort((a, b) => a - b).map(at => {
  const seats = runsOf(decks.main_upper, U.mouths.rows[0] + 1), press = [-U.press, U.press], reach = U.mouths.half + U.mouths.wall, edges = [...seats, press].flat(), u = [at - reach, at + reach]
  const gap = [Math.max(...edges.filter(v => v < at)), Math.min(...edges.filter(v => v > at))], lane = [at - U.mouths.lane / 2, at + U.mouths.lane / 2]
  const stages = both.map((side, i) => ({ side, from: lane[i], to: gap[i], front: Math.abs(Math.abs(gap[i]) - U.press) < 0.01 ? null : U.mouths.stage_front })).filter(({ side, from, to }) => side * (to - from) > 0.1)
  return { at, u, hole: [at - U.mouths.half, at + U.mouths.half], gap, lane, stages }
})
const inner = missing(decks.back_upper, 20, 24).filter(([a, b]) => Math.abs(a + b) < 130)
export const backMouths = [B.mouths.outer[0], ...inner, B.mouths.outer[1]]
export const northMouths = missing(decks.north_upper, 14, 18)

export function build(add, fine) {
  const on = Object.fromEntries(Object.entries(decks).map(([name, deck]) => [name, onDeck(add, deck)]))
  const floor = (pen, name, [a, b], [s0, s1], z) => { if (b - a > 0.01 && s1 - s0 > 0.005) pen.band(name, [s0, z], [s1, z], a, b) }
  const rise = (pen, name, [a, b], s, [z0, z1]) => { if (b - a > 0.01 && Math.abs(z1 - z0) > 0.005) pen.band(name, [s, z0], [s, z1], a, b) }
  const across = (pen, name, u, [s0, s1], [z0, z1], [e0, e1] = [z1, z1]) => pen.fin(name, u, [[s0, z0], [s1, z0], [s1, e1], [s0, e0]])
  const flight = (pen, name, lane, s, [z0, z1], n, each, end) => {
    for (let k = 1; k <= n; k++) { const from = s + (k - 1) * each, z = mix(z0, z1, k / n), to = k === n ? end : from + each; rise(pen, name, lane, from, [mix(z0, z1, (k - 1) / n), z]); floor(pen, name, lane, [from, to], z); if (fine) for (const u of lane) across(pen, name, u, [from, to], [z0, z]) }
  }
  const gable = (pen, name, [u0, u1], line, low, cap = name) => {
    const bottom = typeof low === 'function' ? low : () => low
    for (const [[s0, z0], [s1, z1]] of pairs(line)) { for (const u of [u0, u1]) across(pen, name, u, [s0, s1], [bottom(s0), bottom(s0)], [z0, z1]); pen.band(cap, [s0, z0], [s1, z1], u0, u1) }
    for (const [s, z] of [line[0], line.at(-1)]) rise(pen, name, [u0, u1], s, [bottom(s), z])
  }

  function terrace(deck, rows, { names: [name, step], base, spans, where, under = () => base, risers = 2, line, walled = [] }) {
    const pen = on[deck.name], box = (rows.at(-2).back - rows.at(-3).back) / risers
    rows.forEach(({ row, floor: z, front, back }, i) => {
      const before = rows[i - 1], after = rows[i + 1], here = spans(row), prior = before ? spans(before.row) : [], aisles = where(row).filter(([a, b]) => has(here, (a + b) / 2)), seats = aisles.reduce(without, here)
      for (const [list, face] of [[seats, name], [aisles, step]]) for (const cell of list) {
        floor(pen, face, cell, [front, back], z)
        const cuts = [cell[0], ...prior.flat().filter(u => u > cell[0] + 0.01 && u < cell[1] - 0.01).sort((a, b) => a - b), cell[1]]
        for (const part of pairs(cuts)) { const m = (part[0] + part[1]) / 2; rise(pen, face, part, front, [before && has(prior, m) ? before.floor : under(row, m), z]) }
      }
      for (const lane of aisles) {
        if (line) line(pen, lane, front, z)
        if (!after || !fine) continue
        for (let k = 1; k < risers; k++) {
          const from = back - (risers - k) * box, low = mix(z, after.floor, (k - 1) / risers), high = mix(z, after.floor, k / risers)
          rise(pen, step, lane, from, [low, high]); floor(pen, step, lane, [from, from + box], high); for (const u of lane) if (!walled.some(v => Math.abs(v - u) < 0.01)) across(pen, step, u, [from, from + box], [z, high])
          if (line) line(pen, lane, from, high)
        }
      }
    })
  }
  const rowsOf = (deck, from, to, change = {}) => Array.from({ length: to - from + 1 }, (_, i) => ({ row: from + i, ...tread(deck, from + i), ...change[from + i] }))
  const cut = (full, holes) => row => holes.filter(h => covers(h.rows, row)).reduce((spans, h) => without(spans, h.u), [full])
  const drop = (holes, base) => (row, u) => holes.find(h => covers(h.rows, row - 1) && u > h.u[0] && u < h.u[1])?.under ?? base

  mainLower(); mainUpper(); back(); backFront(); north(); south()

  function mainLower() {
    const deck = decks.main, pen = on.main, [e0, e1] = M.end, full = [-e0, e0], last = tread(deck, 17), [low, high] = [tread(deck, 18), tread(deck, 19)], [front, lip, first] = M.front, wall = 'wall_main_front'
    terrace(deck, rowsOf(deck, 1, 17, { 1: { front: first[0] } }), { names: ['terrace_main_lower', 'step_main_lower'], base: lip[1], spans: cut(full, M.holes), where: () => lanes.main, under: drop(M.holes, lip[1]) })
    for (const u of [[-e0, M.holes[0].u[0]], [M.holes[0].u[1], M.holes[2].u[0]]]) { pen.strip(wall, [front, lip, first], ...u); for (const at of u) across(pen, wall, at, [front[0], first[0]], [front[1], lip[1]]) }
    const sides = (u, from, to) => { for (const { front: s, back: t, floor: z } of rowsOf(deck, from, to)) across(pen, 'wall_main_low_side', u, [s, t], [-0.1, z]) }
    for (const u of M.holes[0].u) sides(u, 1, 4); for (const u of M.holes[1].u) sides(u, 5, 6); sides(M.holes[2].u[0], 1, 4)

    const { spans, lanes: outer, back } = M.raised, ends = [G.ends[0], ...G.wide, G.ends[1]]
    floor(pen, 'walk_main_lower', full, [last.back, low.front], last.floor)
    for (const span of spans) {
      const stairs = [...lanes.main, ...outer].filter(lane => within(lane, [span[0] - 0.05, span[1] + 0.05])), rest = stairs.reduce(without, [span])
      for (const cell of rest) { rise(pen, 'wall_main_raised', cell, low.front, [last.floor, low.floor]); floor(pen, 'terrace_main_lower', cell, [low.front, low.back], low.floor); rise(pen, 'terrace_main_lower', cell, high.front, [low.floor, high.floor]); floor(pen, 'terrace_main_lower', cell, [high.front, back], high.floor); for (const u of cell) { across(pen, 'wall_main_raised', u, [low.front, low.back], [last.floor, low.floor]); across(pen, 'wall_main_raised', u, [high.front, back], [last.floor, high.floor]) } }
      for (const lane of stairs) { floor(pen, 'walk_main_lower', lane, [low.front, last.back + 0.24], last.floor); flight(pen, 'step_main_lower', lane, last.back + 0.24, [last.floor, low.floor], 5, 0.18, high.front + 0.06); flight(pen, 'step_main_lower', lane, high.front + 0.06, [low.floor, high.floor], 3, 0.2, back) }
    }

    const { wall: thick, cheek, red, back: deep, ceiling, pillar: [px, ps, pw], plate } = G, [[c0, h0], [c1, h1]] = cheek, z = last.floor
    ends.forEach(([a, b], i) => {
      const wide = i === 1 || i === 2, name = wide ? 'gate_main_low_wide' : 'gate_main_low_end'
      floor(pen, 'walk_main_lower', [a, b], [low.front, deep], z); floor(pen, name, [a, b], [back + 0.13, deep], ceiling); rise(pen, 'gate_main_low_dark', [a, b], deep, [z, ceiling])
      for (const [u, out] of [[a, a - thick], [b, b + thick]]) {
        if (Math.abs(u) > 60) continue
        across(pen, wide ? 'gate_main_low_red' : name, u, [c0, c1], [z, z], [h0, h1]); across(pen, wide ? 'gate_main_low_red' : name, u, [c1, wide ? red : deep], [z, ceiling]); if (wide) across(pen, name, u, [red, deep], [z, ceiling])
        across(pen, 'wall_main_raised', out, [c0, c1], [z, z], [h0, h1]); pen.band('wall_main_raised', cheek[0], cheek[1], Math.min(u, out), Math.max(u, out)); rise(pen, 'wall_main_raised', [Math.min(u, out), Math.max(u, out)], c0, [z, h0])
      }
      if (wide) { const at = Math.sign(a + b) * px; pen.box(name, [at - pw / 2, at + pw / 2], [ps - pw / 2, ps + pw / 2], [z, ceiling], ['top', 'bottom']) }
      else pen.box('gate_main_low_end_red', a < 0 ? [a, a + 0.05] : [b - 0.05, b], plate.s, plate.z, [a < 0 ? 'right' : 'left', 'bottom'])
    })

    gable(pen, 'wall_main_end_lower', [-e1, -e0], M.end_line.south, -0.3, 'wall_main_end_cap'); gable(pen, 'wall_main_end_lower', [e0, e1], M.end_line.north, -0.3, 'wall_main_end_cap')
    { const { u: [a, b], s, top, low: slope, thick: t, door: [d0, d1, tall] } = M.step_end, name = 'wall_main_end_step'; pen.box(name, [a, b], [s - 0.2, s], [-0.1, top], ['bottom']); gable(pen, name, [a, a + t], slope, -0.25, 'wall_main_end_cap'); pen.box('wall_main_end_step_dark', [d0, d1], [s - 0.22, s - 0.2], [-0.1, tall], ['bottom', 'back']) }
    { const { door: [d0, d1, tall], louvre: [l0, l1, l2, l3], box: [b0, b1, b2, b3], pipes, kerb: [k0, k1, k2] } = M.south_outer, u = -e1, name = 'wall_main_south_outer'
      across(pen, 'wall_main_south_door', u - 0.03, [d0, d1], [-0.1, tall]); across(pen, 'wall_main_south_louvre', u - 0.03, [l0, l1], [l2, l3]); pen.box(name, [u - 1.1, u - 0.9], [k0, k1], [-0.3, k2])
      if (fine) { pen.box(name, [u - 0.35, u], [b0, b1], [b2, b3], ['left']); for (const s of pipes) pen.box(name, [u - 0.12, u - 0.02], [s, s + 0.1], [-0.2, 7], ['left', 'bottom', 'top']) } }

    const club = decks.main_club, [c0u, c1u] = stadium.shell.rooms.club.centre
    terrace(club, rowsOf(club, 1, 3), { names: ['terrace_main_club', 'step_main_club'], base: C.base, spans: () => [[-C.u, c0u], [c1u, C.u]], where: () => lanes.club, risers: 3 })
  }

  function mainUpper() {
    const deck = decks.main_upper, pen = on.main_upper, [e0, e1] = U.end, full = [-e0, e0], { mouths: O, press, press_middle: middle, rear: R, pedestal: P } = U, tops = tread(deck, 28), foot = tread(deck, 22), edge = tread(deck, 21), step23 = tread(deck, 23)
    const holes = [{ rows: [23, 23], u: [-press, -middle] }, { rows: [23, 23], u: [middle, press] }, { rows: [24, 38], u: [-press, press] }, ...mainMouths.map(({ u }) => ({ rows: O.rows, u, under: tops.floor })), ...mainMouths.map(({ gap }) => ({ rows: [23, 23], u: gap, under: O.stage })), ...mainMouths.flatMap(({ stages }) => stages.filter(({ front }) => front).map(({ from, to }) => ({ rows: [22, 22], u: [from, to].sort((a, b) => a - b), under: O.stage })))]
    const beside = mainMouths.flatMap(({ gap, u }) => [[gap[0], u[0]], [u[1], gap[1]]]).filter(([a, b]) => b - a > 0.4), ways = lanes.upperFront.map(lane => mainMouths.find(({ at }) => at > lane[0] && at < lane[1])?.lane ?? lane), where = row => row < 23 ? ways : row > O.rows[1] ? lanes.upper : beside
    const curbed = ({ side, to, front }, u) => front && side * (to - u[both.indexOf(side)]) > 0.6, walled = mainMouths.flatMap(({ u, stages }) => [...u, ...stages.filter(stage => curbed(stage, u)).map(({ to }) => to)])
    pen.strip('wall_main_upper_front', U.front, -e1, e1)
    floor(pen, 'walk_main_upper', full, [U.front.at(-1)[0], edge.front], U.walk)
    for (const lane of ways) flight(pen, 'step_main_upper', [lane[0] + 0.05, lane[1] - 0.05], edge.front - 0.3, [U.walk, mix(U.walk, edge.floor, 0.5)], 1, 0.3, edge.front)
    terrace(deck, rowsOf(deck, 21, 38, { 38: { back: R.s[0] } }), { names: ['terrace_main_upper', 'step_main_upper'], base: U.walk, spans: cut(full, holes), where, under: drop(holes, U.walk), risers: 3, walled })

    const { landing: z, stage, face: [face, low], deep, inner, cheek, curb, yellow, pink: [plate, above] } = O, top = tops.floor, name = 'gate_main_upper', [[s0, h0], [s1, h1]] = cheek
    for (const { at, u, hole, lane, stages } of mainMouths) {
      floor(pen, name, lane, [step23.front, s0], z); floor(pen, name, hole, [s0, deep], z); rise(pen, name, lane, step23.front, [foot.floor, z])
      rise(pen, name, u, face, [low, top]); floor(pen, name, u, [face, tops.front], top); rise(pen, name, u, tops.front, [low, top]); floor(pen, 'gate_main_upper_dark', hole, [face, deep], low); rise(pen, 'gate_main_upper_dark', hole, deep, [z, low])
      for (const [i, side] of both.entries()) {
        const inside = hole[i], outside = u[i], wall = [inside, outside].sort((a, b) => a - b), red = Math.sign(at) === side ? 'gate_main_upper_red' : name
        across(pen, red, inside, [s0, s1], [z, z], [h0, h1]); across(pen, red, inside, [s1, s1 + inner], [z, low]); across(pen, 'gate_main_upper_dark', inside, [s1 + inner, deep], [z, low])
        across(pen, name, outside, [s0, s1], [z, z], [h0, h1]); across(pen, name, outside, [s1, tops.front], [z, top]); pen.band(name, ...cheek, ...wall); rise(pen, name, wall, s0, [z, h0])
        const p = at + side * (O.half - 0.05); pen.box('gate_main_upper_pink', [p - plate / 2, p + plate / 2], [face - 0.05, face - 0.02], [top + above - plate / 2, top + above + plate / 2], [])
      }
      for (const { side, from, to, front } of stages) {
        const i = both.indexOf(side), span = [from, to].sort((a, b) => a - b), open = [from, hole[i]].sort((a, b) => a - b), start = front ?? step23.front
        rise(pen, name, span, start, [front ? edge.floor : foot.floor, stage]); floor(pen, name, span, [start, s0], stage); for (const v of span) across(pen, name, v, [step23.front, s0], [z, stage])
        if (side * (hole[i] - from) > 0) rise(pen, name, open, s0, [z, stage])
        if (!front) continue
        across(pen, name, from, [front, step23.front], [edge.floor, stage]); across(pen, name, to, [front, step23.front], [foot.floor, stage])
        floor(pen, 'gate_main_upper_line', [to - side * yellow, to].sort((a, b) => a - b), [front, step23.front], stage + 0.006)
        if (curbed({ side, to, front }, u)) gable(pen, name, [to - side * curb.wide, to].sort((a, b) => a - b), curb.line, stage)
      }
    }

    pen.box('wall_main_rear', [0.02 - e1, e1 - 0.02], R.s, [tops.floor, R.top], ['bottom']); rise(pen, 'wall_main_rear', [-e1, e1], R.s[1], [-0.3, tops.floor])
    if (fine) for (const at of R.pipes) pen.box('wall_main_rear_pipe', [-e0, e0], [R.s[0] - 0.09, R.s[0] - 0.03], [at, at + 0.06], ['left', 'right', 'back'])
    const seat37 = tread(deck, 37)
    for (let k = P.from; k <= P.to; k++) for (const s of both) { const c = s * k * P.step + P.shift, u = [Math.max(-e0, c - P.wide / 2), Math.min(e0, c + P.wide / 2)]; pen.box('wall_main_rear_pedestal', u, [P.front, R.s[0]], [seat37.floor, P.top], ['bottom', 'back']) }
    for (const u of [[-e1, -e0], [e0, e1]]) gable(pen, 'wall_main_end_upper', u, U.end_line, U.front[0][1], 'wall_main_end_cap')
  }

  function back() {
    const pen = on.back, high = on.back_upper, deck = decks.back, upper = decks.back_upper, [e0, e1] = B.end, full = [-e0, e0], [f0, f1] = B.front, [z0, z1] = B.front_z, first = tread(deck, 1), last = tread(deck, 19), mid = tread(upper, 20), { kerb: K, foot: L, mouths: O, rear: R } = B
    const family = B.holes[0].u
    terrace(deck, rowsOf(deck, 1, 19, { 1: { front: f1 }, 19: { back: K.s[0] } }), { names: ['terrace_back', 'step_back'], base: first.floor, spans: cut(full, B.holes), where: () => lanes.back, under: drop(B.holes, first.floor) })
    rise(pen, 'wall_back_front', [-B.black, B.black], f0, [z0, z1]); for (const u of [[-e0, -B.black], [B.black, e0]]) rise(pen, 'wall_back_front_inner', u, f0, [-0.2, z1]); pen.strip('wall_back_front_inner', [[f0, z1], [f1, z1], [f1, first.floor]], ...full)
    { const { s, u: [near, far], z, centre } = B.beam, name = 'wall_back_front_beam'; for (const u of [[-far, -near], [near, far]]) pen.box(name, u, s, z, ['back']); pen.box(name, [-near, near], s, [centre, z[1]], ['back']) }

    const stairs = lanes.back.filter(lane => !within(lane, family)), curbs = [...stairs, family].reduce(without, [full])
    for (const u of curbs) { pen.box('wall_back_mid_low', u, K.s, [last.floor, K.top], ['bottom', 'front']); rise(pen, 'wall_back_upper_front', u, K.s[0], [last.floor, K.top]); floor(high, 'walk_back', u, [K.s[1], L.s[0]], B.walk) }
    for (const lane of stairs) { flight(pen, 'step_back', lane, last.back - 0.36, [last.floor, B.walk], 5, 0.17, K.s[1] + 0.2); floor(high, 'walk_back', lane, [K.s[1] + 0.2, L.s[0]], B.walk) }
    floor(high, 'walk_back', family, [B.family_rear, L.s[0]], B.walk)

    const holes = backMouths.map(u => ({ rows: O.rows, u, under: O.beam_z[0] })), ends = [[-e0, backMouths[0][0]], [backMouths.at(-1)[1], e0]].map(u => ({ rows: O.rows, u, under: O.beam_z[0] }))
    const seats20 = runsOf(upper, 20), outer = [[backMouths[0][1], seats20[0][0]], [seats20.at(-1)[1], backMouths.at(-1)[0]]], aisles = [...lanes.backUpper, ...outer], where = row => row <= O.rows[1] ? aisles : lanes.backUpper
    terrace(upper, rowsOf(upper, 20, 43), { names: ['terrace_back', 'step_back'], base: B.walk, spans: cut(full, [...holes, ...ends]), where, under: drop([...holes, ...ends], B.walk) })
    const closed = [...aisles, ...backMouths, ...ends.map(h => h.u)].reduce(without, [full])
    for (const u of closed) pen.box('wall_back_upper_front', u, L.s, [B.walk, L.top], ['bottom'])
    for (const lane of aisles) flight(high, 'step_back', lane, mid.front - 0.32, [B.walk, mix(B.walk, mid.floor, 0.5)], 1, 0.32, mid.front)

    const [[t0, h0], [t1, h1]] = O.top, [b0, b1] = O.beam, [low, top] = O.beam_z, z = B.walk
    backMouths.forEach((u, i) => {
      const hole = [u[0] + O.wall, u[1] - O.wall], name = 'gate_back'
      floor(high, 'walk_back', u, [L.s[0], O.deep], z); high.box(name, hole, O.beam, O.beam_z, ['left', 'right']); floor(high, 'gate_back_dark', hole, [b1, O.deep], low); rise(high, 'gate_back_dark', hole, O.deep, [z, low])
      for (const [k, side] of [0, 1].entries()) { const a = u[side], b = hole[side], pair = [Math.min(a, b), Math.max(a, b)]; for (const v of pair) across(high, name, v, [t0, t1], [z, z], [h0, h1]); high.band(name, [t0, h0], [t1, h1], ...pair); rise(high, name, pair, t0, [z, h0]); rise(high, name, pair, t1, [low, h1]); across(high, name, b, [t1, t1 + 1.8], [z, low]); across(high, 'gate_back_dark', b, [t1 + 1.8, O.deep], [z, low]) }
      if (i && i < backMouths.length - 1) return
      const slab = i ? [u[1], e0] : [-e0, u[0]]; high.band('gate_back_end_slab', [t0, h0], [t1, h1], ...slab); rise(high, 'gate_back_end_slab', slab, t0, [h0 - O.slab, h0]); rise(high, 'wall_back_upper_front', slab, t0 + 0.03, [z, h0 - O.slab]); rise(high, 'gate_back_end_slab', slab, t1, [tread(upper, 24).floor, h1])
    })

    const end43 = tread(upper, 43), [half, start] = R.room, sides = [[-e0, -half], [half, e0]]
    rise(high, 'wall_back_rear', full, end43.back, [end43.floor, R.floor]); floor(high, 'wall_back_rear', [-half, half], [end43.back, start], R.floor)
    for (const u of sides) { floor(high, 'wall_back_rear', u, [end43.back, R.s], R.floor); high.box('wall_back_rear', u, [R.s, R.wall], [R.floor, R.top], ['bottom']) }
    rise(high, 'wall_back_rear', full, R.wall, [-0.3, R.floor])

    const steps = [...rowsOf(deck, 1, 19), ...rowsOf(upper, 20, 43)], [inside, over] = B.end_kerb, profile = steps.filter(r => r.row < 20 || r.row > O.rows[1])
    for (const s of both) {
      gable(pen, 'wall_back_end', s < 0 ? [-e1, -e0] : [e0, e1], B.end_line, -0.3, 'wall_back_end_cap')
      for (const { front, back: to, floor: h } of profile) { const u = s < 0 ? [-e0, -e0 + inside] : [e0 - inside, e0]; pen.box('wall_back_end', u, [front, to], [h, h + over], ['bottom', 'back', s < 0 ? 'right' : 'left']) }
    }
  }

  function backFront() {
    const wall = (name, [[x0, y0, h0], [x1, y1, h1]]) => { const l = Math.hypot(x1 - x0, y1 - y0), n = [(y0 - y1) / l, (x1 - x0) / l].map(v => v * F.thick * Math.sign(x1 - x0)), q = (x, y, z, k) => p3(x + n[0] * k, y + n[1] * k, z); for (const k of [0, 1]) add(name, [q(x0, y0, -0.2, k), q(x1, y1, -0.2, k), q(x1, y1, h1, k), q(x0, y0, h0, k)], [0, 0, l, 0, l, 1, 0, 1]); add(name, [q(x0, y0, h0, 0), q(x1, y1, h1, 0), q(x1, y1, h1, 1), q(x0, y0, h0, 1)], [0, 0, l, 0, l, 1, 0, 1]); add(name, [q(x1, y1, -0.2, 0), q(x1, y1, -0.2, 1), q(x1, y1, h1, 1), q(x1, y1, h1, 0)]) }
    wall('wall_back_ne_low', F.ne); wall('wall_back_se_low', F.se)
    const { y: [y0, y1], z: [z0, z1], count, far } = F.steps, deep = (y1 - y0) / count
    for (const [name, [[xa, ya], [xb, yb]], reach] of [['side_back_se_steps', F.se, -far], ['side_back_ne_ramp', F.ne, F.ramp.x[1]]]) for (let k = 0; k < count; k++) {
      const s = y0 + k * deep, z = mix(z0, z1, k / (count - 1)), at = y => mix(xa, xb, Math.min(1, Math.max(0, (y - ya - F.thick * 0.5) / (yb - ya)))), quad = (a, b, y, t, h) => add(name, [p3(a[0], y, h[0]), p3(b[0], y, h[0]), p3(b[1], t, h[1]), p3(a[1], t, h[1])], [a[0], 0, b[0], 0, b[1], 1, a[1], 1])
      quad([at(s), at(s + deep)], [reach, reach], s, s + deep, [z, z]); quad([at(s), at(s)], [reach, reach], s, s, [k ? mix(z0, z1, (k - 1) / (count - 1)) : -0.2, z])
    }
    { const { x: [x0, x1], y, top, roof: [[r0, k0], [r1, k1]], x_roof: [a, b] } = F.panel, name = 'wall_back_ne_panel'; block(add, name, [x0, x1], [y - 0.08, y - 0.02], [-0.2, top]); add('wall_back_ne_roof', [p3(a, r0, k0), p3(b, r0, k0), p3(b, r1, k1), p3(a, r1, k1)], [a, 0, b, 0, b, 1, a, 1]); block(add, 'wall_back_ne_roof', [a, b], [r0 - 0.04, r0], [k0 - 0.16, k0]); add('wall_back_ne_dark', [p3(a, r0 + 1.6, -0.2), p3(b, r0 + 1.6, -0.2), p3(b, r0 + 1.6, 1.9), p3(a, r0 + 1.6, 1.9)], [a, 0, b, 0, b, 1, a, 1])
      for (const x of [a, b]) add('wall_back_ne_roof', [p3(x, r0, -0.2), p3(x, r1, -0.2), p3(x, r1, k1), p3(x, r0, k0)], [r0, 0, r1, 0, r1, 1, r0, 1]); block(add, 'wall_back_ne_roof', [a, b], [r1, r1 + 0.1], [1.9, k1], ['bottom']); add('side_back_ne_ramp', [p3(a, r1, 2), p3(far, r1, 2), p3(far, d.front_wall_back, 2), p3(a, d.front_wall_back, 2)], [a, 0, far, 0, far, 1, a, 1]) }
  }

  function north() {
    const pen = on.north, high = on.north_upper, deck = decks.north, upper = decks.north_upper, { east, west } = N.end, full = [west[0], east[0]], last = tread(deck, 13), row14 = tread(upper, 14), row18 = tread(upper, 18), [m0, m1, crest] = N.mid, { mouths: O, landing: P } = N
    pen.box('wall_north_front', full, N.front, N.front_z, ['bottom'])
    terrace(deck, rowsOf(deck, 1, 13, { 1: { front: N.front[1] } }), { names: ['terrace_north', 'step_north'], base: 0, spans: () => [full], where: () => lanes.north })
    floor(pen, 'walk_north', full, [last.back, m0], N.walk); rise(pen, 'walk_north', full, last.back, [last.floor, N.walk]); for (const lane of lanes.north) flight(pen, 'step_north', lane, last.back - 0.32, [last.floor, mix(last.floor, N.walk, 0.5)], 1, 0.32, last.back)

    const holes = northMouths.map(u => ({ rows: O.rows, u, under: row18.floor }))
    terrace(upper, rowsOf(upper, 14, 29, { 14: { front: m1 }, 29: { back: N.rear } }), { names: ['terrace_north', 'step_north'], base: N.walk, spans: cut(full, holes), where: () => lanes.north, under: drop(holes, N.walk) })
    for (const u of [...lanes.north, ...northMouths].reduce(without, [full])) pen.box('wall_north_mid', u, [m0, m1], [N.walk, crest], ['bottom'])
    for (const [a, b] of lanes.north) {
      const u = [a - P.side, b + P.side]; pen.box('step_north', u, [P.front, m0], [N.walk, row14.floor], ['bottom', 'back']); floor(pen, 'step_north', [a, b], [m0, m1], row14.floor)
      for (const s of both) for (let k = 1; k < 4; k++) { const near = s < 0 ? u[0] - (4 - k) * P.tread : u[1] + (3 - k) * P.tread; pen.box('step_north', [near, near + P.tread], [P.front, m0], [N.walk, mix(N.walk, row14.floor, k / 4)], ['bottom', 'back']) }
    }
    const [f0, f1] = O.face, [low, top] = O.beam_z
    for (const u of northMouths) {
      const hole = [u[0] + O.wall, u[1] - O.wall], name = 'gate_north'
      floor(high, 'walk_north', u, [m0, O.deep], N.walk); high.box(name, u, O.face, O.beam_z, []); floor(high, name, u, [f1, row18.front], row18.floor); rise(high, name, u, row18.front, [low, row18.floor]); floor(high, name, hole, [f1, O.deep], low); rise(high, 'gate_north_dark', hole, O.deep, [N.walk, low])
      for (const i of [0, 1]) { const a = u[i], b = hole[i], pair = [Math.min(a, b), Math.max(a, b)], red = Math.sign(a + b) === (i ? 1 : -1) ? 'gate_north_red' : name; across(high, red, b, [m0, f0], [N.walk, N.walk], [crest, top]); across(high, red, b, [f0, f1 + 2], [N.walk, low]); across(high, 'gate_north_dark', b, [f1 + 2, O.deep], [N.walk, low]); across(high, name, a, [m0, f0], [N.walk, N.walk], [crest, top]); across(high, name, a, [f0, row18.front], [N.walk, top], [top, row18.floor]); high.band(name, [m0, crest], [f0, top], ...pair); rise(high, name, pair, m0, [N.walk, crest]) }
    }
    for (const [u, line] of [[east, N.end_line.east], [[west[1], west[0]], N.end_line.west]]) gable(pen, 'wall_north_end', u, line, -0.3, 'wall_north_end_cap')
  }

  function south() {
    const deck = decks.south, pen = on.south, { east, west } = Z.side, full = [east[0], west[0]], tenth = tread(deck, 10), eleventh = tread(deck, 11), [m0, m1, crest] = Z.mid, [r0, r1, top] = Z.rear, [long, wide] = Z.yellow
    const line = (p, [a, b], s, z) => { const m = (a + b) / 2; p.band('step_south_line', [s + 0.012, z + 0.006], [s + 0.012 + (fine ? wide : wide * 1.8), z + 0.006], m - long / 2, m + long / 2) }
    const names = ['terrace_south', 'step_south'], spans = () => [full], where = () => lanes.south
    pen.box('wall_south_front', full, Z.front, Z.front_z, ['bottom'])
    terrace(deck, rowsOf(deck, 1, 10, { 1: { front: Z.front[1] }, 10: { back: m0 } }), { names, base: Z.front_z[0], spans, where, line })
    pen.box('wall_south_mid', full, [m0, m1], [Z.walk, crest], ['bottom']); floor(pen, 'walk_south', full, [m1, eleventh.front], Z.walk)
    terrace(deck, rowsOf(deck, 11, 19, { 19: { back: r0 } }), { names, base: Z.walk, spans, where, line })
    pen.box('wall_south_rear', Z.rear_u, [r0, r1], [-0.3, top], ['bottom'])
    for (const u of [[east[1], east[0]], west]) { gable(pen, 'wall_south_side', u, Z.side_line, -0.3); gable(pen, 'wall_south_side', u, Z.low_line, -0.3) }
    const [w, deep] = Z.base; for (const [a, b] of lanes.south) for (const u of [a + 0.18, b - 0.18]) pen.box('base_south_front', [u - w / 2, u + w / 2], [Z.front[0] + 0.05, Z.front[0] + 0.05 + deep], [Z.front_z[1], Z.front_z[1] + 0.08], ['bottom'])
  }
}
