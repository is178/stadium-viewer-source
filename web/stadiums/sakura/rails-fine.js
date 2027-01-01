import { blocks, decks } from './geometry.js'
import { mix, pairs, point, tread } from './pen.js'
import { G, R, S, V, W, backMouths, club, cut, doors, fronts, gaps, height, lanes, light, middle, mouths, porch, seated, ways } from './rails.js'
import { EXTRA, letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { along, grille } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'
import { LINER } from './stands-fine.js'

const { main: M, main_gates: L, main_upper: U, back: B, north: N, south: Z } = S
const ink = Object.fromEntries(Object.entries(R.colours).map(([name, [hex, bright]]) => [name, albedo(parseInt(hex.slice(1), 16), bright)]))
const up = ([x, y, z], h) => [x, y, z + h], less = (p, q) => p.map((v, i) => v - q[i]), unit = v => { const l = Math.hypot(...v); return v.map(c => c / l) }
const spread = (a, b, gap) => { const n = Math.max(1, Math.round((b - a) / gap)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)) }
const rowsIn = (deck, [from, to]) => [...deck.rows.keys()].filter(row => row >= from && row <= to)

function rod(mesh, points, thick, colour, bend = 0.08, parts = 3) {
  const line = points.filter((p, i) => !i || Math.hypot(...less(p, points[i - 1])) > 1e-3), bent = [{ p: line[0] }]
  for (let i = 1; i < line.length - 1; i++) {
    const [a, b, c] = line.slice(i - 1, i + 2), size = Math.min(bend, ...[a, c].map(e => Math.hypot(...less(e, b)) * 0.45)), [from, to] = [a, c].map(e => b.map((v, j) => v + unit(less(e, b))[j] * size))
    for (let k = 0; k <= parts; k++) { const t = k / parts; bent.push({ p: from.map((v, j) => v * (1 - t) ** 2 + 2 * b[j] * t * (1 - t) + to[j] * t * t), way: unit(from.map((v, j) => (b[j] - v) * (1 - t) + (to[j] - b[j]) * t)) }) }
  }
  bent.push({ p: line.at(-1) })
  for (const [i, [a, b]] of pairs(bent).entries()) { const own = unit(less(b.p, a.p)); mesh.pipes.add(a.p, b.p, thick / 2, colour, { ways: [a.way ?? own, b.way ?? own], round: [i ? 0 : 1, i < bent.length - 2 ? 0 : 1] }) }
}
const stem = (mesh, foot, top, thick, colour) => mesh.pipes.add(foot, top, thick / 2, colour, { round: [0, 0] })
function fence(mesh, path, bars, { gap = 1, post, colour = ink.pipe, foot = 0, edge = 0.03, at = along(path, gap, edge) }) {
  for (const [h, thick] of bars) rod(mesh, path.map(p => up(p, h)), thick, colour)
  for (const p of at) stem(mesh, up(p, foot), up(p, bars[0][0]), post, colour)
}
const across = (deck, [a, b], s, z) => [point(deck, a, s, z), point(deck, b, s, z)]
function capped(mesh, [p, q], high, { plate: [wide, thick], post: [deep, thin], gap, mid }, { side = false, feet = along([p, q], gap, thin / 2) } = {}) {
  mesh.beam(up(p, high - thick / 2), up(q, high - thick / 2), wide, ink.plate, KIND.steel, thick)
  for (const f of feet) mesh.beam(f, up(f, high - thick), side ? deep : thin, ink.post, KIND.steel, side ? thin : deep)
  if (mid) mesh.beam(up(p, mid), up(q, mid), thick, ink.plate, KIND.steel, wide * 0.7)
}
function sheet(mesh, deck, [left, right], s, [z0, z1], colour, text, look = {}) {
  const face = [point(deck, left, s, z0), point(deck, right, s, z0), point(deck, right, s, z1), point(deck, left, s, z1)]
  text ? letters(mesh, text, face, colour, look) : mesh.quad(...face, colour, look.kind ?? KIND.plain, look.uv)
}
function cup(mesh, [x, y, z], { size, high }) {
  const r = size / 2, n = 10, ring = Array.from({ length: n }, (_, k) => [x + r * Math.cos(k * 2 * Math.PI / n), y + r * Math.sin(k * 2 * Math.PI / n), z + high / 2])
  mesh.pipes.add([x, y, z - high / 2], [x, y, z + high / 2], r, ink.black, { round: [0, 0] }); for (let k = 0; k < n / 2 - 1; k++) mesh.quad(ring[k], ring[k + 1], ring[n - 2 - k], ring[n - 1 - k], ink.black, KIND.plain)
}

const frontPosts = ([a, b]) => { const { gap, gate: { half, side } } = R.main_front, near = b - a > 2.5, door = v => doors.some(d => d.some(u => Math.abs(u - v) < 0.01)), [from, to] = [door(a), door(b)].map((is, i) => is && near ? [a + side - half, b - side + half][i] : [a, b][i]); return [...new Set([a, ...spread(from, to, gap), b])] }
const rowFoot = height(M.front.slice(1), R.main_front.s), last = tread(decks.main, 17), stage = tread(decks.main, 18)
const openings = [L.ends[0], ...L.wide, L.ends[1]], behind = [...seated(decks.main, 17), ...openings].sort((a, b) => a[0] - b[0]).reduce((out, [a, b]) => { const end = out.at(-1); if (end && a - end[1] < 0.3) end[1] = Math.max(end[1], b); else out.push([a, b]); return out }, [])
const walkSpans = lanes.main.reduce(cut, behind), within = (span, [a, b]) => [Math.max(span[0], a), Math.min(span[1], b)], lowGates = walkSpans.flatMap(span => openings.map(o => within(span, o))).filter(([a, b]) => b - a > 0.3), lowRest = openings.reduce((spans, o) => cut(spans, o), walkSpans).filter(([a, b]) => b - a > 0.3)
const stairs = [...lanes.main, ...M.raised.lanes], stages = M.raised.spans.flatMap(span => stairs.reduce(cut, [span])).filter(([a, b]) => b - a > 0.3)
const walkRail = (mesh, spans, top) => { const { low: { behind: gap0, bars, gap }, wide, post } = R.main_walk, s = last.back + gap0; for (const u of spans) fence(mesh, across(decks.main, u, s, last.floor), [[top - last.floor, wide], ...bars.map(h => [h, wide * 0.8])], { gap, post }) }

const shelf = U.front.at(-2)[1], crest = U.front.at(-4)[1], inside = U.front.at(-1)[0]
const upperPosts = (half => pairs([[0, -U.end[0]], ...ways.map(middle).map(m => [m - half, m + half]), [U.end[0], 0]]).flatMap(([[, a], [b]]) => spread(a, b, R.main_upper.gap).slice(1, -1)))(R.main_upper.tall.wide / 2)
function numbers([a, b]) {
  const runs = blocks.filter(v => v.deck === decks.main_upper && v.lines.has(21)).flatMap(v => v.lines.get(21).runs.map(r => ({ ...r, way: v.deck.way }))), span = (r, i, j) => [i, j].map(k => r.first + k * r.way).sort((x, y) => x - y).join('-')
  const left = runs.find(r => Math.abs(r.right - r.pitch / 2 - b) < 0.05), right = runs.find(r => Math.abs(r.left + r.pitch / 2 - a) < 0.05)
  return [left && span(left, Math.floor(left.count / 2), left.count - 1), right && span(right, 0, Math.floor(right.count / 2) - 1)]
}

const walkway = (() => {
  const { centre, gap, centre_gap: each } = R.back_walk, runs = seated(decks.back, 19), mid = runs.filter(([a, b]) => Math.min(Math.abs(a), Math.abs(b)) < centre), [a, b] = [mid[0][0] + 0.03, mid.at(-1)[1] - 0.03]
  const n = Math.floor(Math.min(-a, b) / each - 0.8), even = Array.from({ length: 2 * n + 2 }, (_, i) => (i - n - 0.5) * each)
  return [...runs.filter(r => !mid.includes(r)).map(u => ({ posts: spread(u[0] + 0.03, u[1] - 0.03, gap) })), { centre: true, posts: [a, ...even, b] }]
})()
const walkSigns = blocks.filter(b => b.deck === decks.back).map(b => {
  const m = (b.left + b.right) / 2, gate = backMouths.findIndex(u => middle(u) > b.right && middle(u) < b.left), aim = R.back_walk.sign.at[b.code[0]] ?? (gate < 0 ? m : m + 0.3 * Math.sign(middle(backMouths[gate]) - m))
  return { letter: b.code[0], gate: gate + 1, bay: walkway.flatMap(({ posts }) => pairs(posts)).reduce((best, bay) => Math.abs(middle(bay) - aim) < Math.abs(middle(best) - aim) ? bay : best) }
})
const signSpan = [R.back_walk.top - R.back_walk.sign.high, R.back_walk.top - R.back_walk.wide / 2], signFace = R.back_walk.s + R.back_walk.wide / 2 + 0.004

function hoop(mesh, u, front, floor) {
  const { high, long, size, from } = R.main_upper_aisle, deck = decks.main_upper, { front: s0, floor: z0 } = tread(deck, 28), next = tread(deck, 29), rise = (next.floor - z0) / (next.front - s0) * long, at = (s, z) => point(deck, u, front + from + s, floor + z)
  rod(mesh, [at(0, 0), at(0, high), at(long, high + rise), at(long, 0)], size, ink.pipe, 0.07, 2)
}

export const looks = {
  rail_platinum_glass: [ink.glass, KIND.plain], panel_main_front: [ink.panel, LINER], wall_main_upper_board: [ink.board, KIND.plain],
  cover_back_north: [albedo(light.cover_back_north, 1.9), KIND.plain]
}
export const pieces = {
  rail_main_row1({ mesh }) {
    const { s, top, mid, bar } = R.main_front, deck = decks.main
    for (const u of fronts) { capped(mesh, across(deck, u, s, rowFoot), top - rowFoot, { ...R.main_front, mid: 0 }, { feet: frontPosts(u).map(v => point(deck, v, s, rowFoot)) }); mesh.pipes.add(...across(deck, u, s, mid), bar / 2, ink.plate) }
  },
  cup_main_front({ mesh }) { const { s, mid, cup: size } = R.main_front; for (const span of fronts) for (const u of frontPosts(span)) if (!doors.flat().some(v => Math.abs(u - v) < 0.01)) for (const way of [-1, 1]) cup(mesh, point(decks.main, u + way * size.aside, s + size.in, mid), size) },
  panel_main_front_edge({ mesh }) { const { s, post, panel: { before, top, edge } } = R.main_front, at = s - post[0] / 2 - before - 0.003; for (const [a, b] of fronts) if (b - a > 0.5) sheet(mesh, decks.main, [a + 0.03, b - 0.03], at, [top - edge, top], ink.panel_edge) },
  gate_main_front({ mesh }) {
    const { s, top, mid, plate: [wide, thick], bar, gate: { low: foot, slit, latch } } = R.main_front, at = (u, z) => point(decks.main, u, s, z)
    for (const [a, b] of doors) {
      const [p, q] = [a + slit, b - slit], z = top - thick / 2; mesh.beam(at(p, z), at(q, z), wide, ink.plate, KIND.steel, thick)
      for (const u of [p, q]) mesh.beam(at(u, foot), at(u, top - thick), bar, ink.post, KIND.steel)
      for (const h of [mid, foot]) mesh.pipes.add(at(p, h), at(q, h), bar / 2, ink.plate, { round: [0, 0] })
      mesh.box(at(q - latch[0] / 2, mid), [latch[0] / 2, 0, 0], [0, latch[1] / 2, 0], [0, 0, latch[2] / 2], ink.post, KIND.steel)
    }
  },
  rail_main_lower_aisle({ mesh }) {
    const { narrow, high, mid, wide, post, out } = R.main_aisle
    for (const lane of lanes.main.filter(([a, b]) => b - a < narrow)) { const path = rowsIn(decks.main, [1, 16]).map(row => { const { front, floor } = tread(decks.main, row); return point(decks.main, middle(lane), front + out, floor) }); fence(mesh, path, [[high, wide], [mid, wide]], { post, at: path }) }
  },
  rail_main_walk({ mesh }) {
    walkRail(mesh, lowRest, R.main_walk.low.top)
    const { high: { behind: gap0, high, bars, gap }, wide, post } = R.main_walk
    for (const u of stages) {
      fence(mesh, across(decks.main, [u[0] + 0.03, u[1] - 0.03], stage.front + gap0, stage.floor), [[high, wide], ...bars.map(h => [h, wide * 0.8])], { gap, post })
      const { high: over } = R.main_walk.stair, s = [last.back + 0.2, stage.back - 0.1]
      for (const [i, v] of u.entries()) if (stairs.some(lane => Math.abs(lane[1 - i] - v) < 0.05)) { const at = (t, z) => point(decks.main, v + (i ? -0.03 : 0.03), t, z); rod(mesh, [at(s[0], last.floor), at(s[0], last.floor + over), at(s[1], stage.floor + over), at(s[1], stage.floor)], wide, ink.pipe) }
    }
  },
  rail_main_low_gate({ mesh }) { walkRail(mesh, lowGates, R.main_walk.gate_top) },
  rail_main_lower_end({ mesh }) {
    const { up: high, wide, gap } = R.bench_end, [[s0, z0], [s1, z1]] = W.end
    for (const x of [W.x[0][0], W.x[1][1]]) fence(mesh, [point(decks.main, x, s1, z1), point(decks.main, x, s0, z0)], [[high, wide]], { gap, post: wide * 0.8, edge: 0.1 })
  },
  rail_exciting({ mesh }) { const { high, gap, wide, behind: gap0 } = R.exciting, half = G.half + G.wall; fence(mesh, across(decks.main, [-half, half], G.rear[0] + gap0, G.rear[1]), [[high, wide]], { gap, post: wide * 0.8, edge: 0.1 }) },
  sign_main_lower_block({ mesh }) {
    const { low: { behind: gap0, top }, sign: { wide, high, under, before } } = R.main_walk, s = last.back + gap0 - before, z = [top - under - high, top - under], ends = lowRest.flat()
    for (const [a, b] of lanes.main) for (const [edge, way] of [[a, -1], [b, 1]]) if (ends.some(u => Math.abs(u - edge) < 0.05)) {
      const u = [edge + way * 0.05, edge + way * (0.05 + wide)].sort((p, q) => p - q), m = middle(u); sheet(mesh, decks.main, u, s, z, ink.navy)
      for (const [k, half] of [[0.62, 0.14], [0.4, 0.09]]) sheet(mesh, decks.main, [m - half, m + half], s - 0.004, [mix(...z, k), mix(...z, k) + 0.05], ink.white)
    }
  },
  rail_platinum_frame({ mesh }) { const { glass, before, low: foot, panel, frame } = R.platinum, s = club.front - before - 0.004; for (const [a, b] of glass) for (const u of spread(a, b, panel)) sheet(mesh, club.deck, [u - frame / 2, u + frame / 2], s, [club.floor + foot, club.top], ink.frame) },
  rail_platinum_top({ mesh }) { const { top, panel, wide, post } = R.platinum, u = S.club.u; fence(mesh, across(club.deck, [-u, u], club.edge, club.top), [[club.floor + top - club.top, wide]], { gap: panel * 2, post, colour: ink.white }) },
  rail_platinum_aisle({ mesh }) {
    const { aisle: { high, wide }, top } = R.platinum, [first, , third] = [1, 2, 3].map(row => tread(club.deck, row)), s = [first.front + 0.45, third.front + 0.1]
    for (const [a] of lanes.club) {
      const at = (t, z) => point(club.deck, a + 0.05, t, z); rod(mesh, [at(club.edge, club.floor + top), at(s[0], first.floor + high), at(s[1], third.floor + high), at(s[1], third.floor)], wide, ink.white)
      mesh.pipes.add(at(s[0], first.floor + high / 2), at(s[1], third.floor + high / 2), wide * 0.4, ink.white); stem(mesh, at(s[0], first.floor), at(s[0], first.floor + high), wide, ink.white)
    }
  },
  rail_main_upper_front({ mesh }) { const { s, top } = R.main_upper; capped(mesh, across(decks.main_upper, [-U.end[0], U.end[0]], s, shelf), top - shelf, R.main_upper, { feet: [...upperPosts, ...ways.map(middle)].map(u => point(decks.main_upper, u, s, shelf)) }) },
  cup_main_upper_front({ mesh }) { const { s, cup: size } = R.main_upper; for (const u of upperPosts) for (const way of [-1, 1]) cup(mesh, point(decks.main_upper, u + way * size.aside, s + size.in, shelf + size.high / 2), size) },
  rail_main_upper_front_high({ mesh }) { const { s, tall: { top, wide, size } } = R.main_upper; for (const m of ways.map(middle)) rod(mesh, [[-1, shelf], [-1, top], [1, top], [1, shelf]].map(([k, z]) => point(decks.main_upper, m + k * wide / 2, s, z)), size, ink.pipe, 0.05) },
  rail_main_upper_mouth({ mesh, bars }) {
    const { plate, post, front, next, guard, cheek, over } = R.main_mouth, deck = decks.main_upper, O = U.mouths, tops = tread(deck, 28), row23 = tread(deck, 23), sizes = { plate, post }, half = post[1] / 2, at = (u, s, z) => point(deck, u, s, z)
    for (const { u: [a, b], halves, beside } of mouths) {
      for (const { way, near, far, next: end } of halves) {
        const s = (end ? porch.front : row23.front) + front.in, z = porch.floor, one = near + way * front.aside, two = far - way * half, look = { ...sizes, mid: front.mid }, wide = Math.abs(far - near), feet = [one + way * front.inset[0], ...wide > 0.9 ? [two - way * front.inset[1]] : [], ...end ? [] : [two]]
        capped(mesh, [at(one - way * plate[0] / 2, s, z), at(two, s, z)], front.high, look, { feet: feet.map(u => at(u, s, z)) }); capped(mesh, [at(one, s + plate[0] / 2, z), at(one, s + front.near, z)], front.high, look, { side: true, feet: [at(one, s + front.near - half, z)] })
        if (!end) continue
        const back = s + front.far, foot = at(two, back, z)
        for (const h of [front.high - plate[1] / 2, front.mid]) mesh.beam(at(two, s, z + h), at(two, back, z + h - front.drop), h > front.mid ? plate[0] : plate[1], ink.plate, KIND.steel, h > front.mid ? plate[1] : plate[0] * 0.7)
        mesh.beam(foot, up(foot, front.high - front.drop), post[0], ink.post, KIND.steel, post[1])
        const from = far + way * next.from, reach = far + way * Math.min(next.long, way * (end - far)), row = row23.front + next.in; capped(mesh, [at(from, row, row23.floor), at(reach, row, row23.floor)], next.high, { ...sizes, gap: next.gap })
        for (const k of [0.25, 0.75]) cup(mesh, at(mix(from, reach, k), row + 0.08, row23.floor + next.mid), R.main_upper.cup)
      }
      const s = O.face[0] + guard.in, [p, q] = [a + 0.1, b - 0.1], open = tops.front - guard.open, ring = [[p, open], [p, s], [q, s], [q, open]].map(([u, t]) => at(u, t, tops.floor)), look = { ...sizes, gap: 0.9 }
      for (const [i, leg] of pairs(ring).entries()) capped(mesh, leg, guard.high, look, { side: i !== 1 }); grille(bars, ring, [0.08, guard.high - plate[1]], { gap: guard.gap, bar: guard.bar }, ink.plate); mesh.pipes.add(...[ring[1], ring[2]].map(v => up(v, 0.08)), 0.012, ink.plate)
      for (const u of [p, q]) capped(mesh, [O.cheek[0][0] + cheek.from, O.cheek[1][0]].map(t => at(u, t, height(O.cheek, t))), cheek.high, { ...sizes, gap: cheek.gap }, { side: true })
      for (const span of beside) capped(mesh, [at(span[0] + half, tops.front + 0.05, tops.floor), at(span[1] - half, tops.front + 0.05, tops.floor)], over.high, { ...sizes, ...over, gap: 1.2 })
    }
  },
  rail_main_upper_aisle({ mesh }) {
    const deck = decks.main_upper, { aside } = R.main_upper_aisle, [first, turn] = U.mouths.rows, put = (row, u) => { const { front, floor } = tread(deck, row); hoop(mesh, u, front, floor) }
    for (const row of rowsIn(deck, [first + 1, turn])) for (const { beside, u } of mouths) for (const [a, b] of beside) put(row, a > middle(u) ? (a + b - U.mouths.curb.wide) / 2 : (a + b + U.mouths.curb.wide) / 2)
    for (const row of rowsIn(deck, [turn + 1, 37])) for (const [a, b] of lanes.upper) for (const u of [a + aside, b - aside]) put(row, u)
    const { aside: near, back, high, long, drop, size, bend } = R.main_upper_aisle.mouth
    for (const { lane: [a, b] } of mouths) for (const u of [a + near, b - near]) for (const row of [21, 22, 23]) { const { front, floor } = tread(deck, row), low = row === 21 ? U.walk : tread(deck, row - 1).floor; rod(mesh, [[-long, low], [-long, floor + high - drop], [0, floor + high], [0, low]].map(([s, z]) => point(deck, u, front - back + s, z)), size, ink.pipe, bend, 2) }
  },
  sign_main_upper_mouth({ mesh }) {
    const { wide, high, z } = R.main_upper.sign, s = inside + 0.004, span = [z - high / 2, z + high / 2], deck = decks.main_upper
    for (const lane of ways) {
      const m = middle(lane), part = wide * 0.36, [left, right] = numbers(lane); sheet(mesh, deck, [m + wide / 2, m - wide / 2], s, span, ink.navy)
      sheet(mesh, deck, [m + wide / 2 - part, m - wide / 2 + part], s + 0.003, span, ink.magenta); sheet(mesh, deck, [m + 0.06, m - 0.06], s + 0.006, [z - high * 0.36, z + high * 0.36], ink.magenta, '21')
      for (const [text, from] of [[left, m + wide / 2], [right, m - wide / 2 + part]]) if (text) sheet(mesh, deck, [from - 0.02, from - part + 0.02], s + 0.003, [z - high * 0.24, z + high * 0.24], ink.navy, text)
    }
  },
  gate_main_low_sign({ mesh }) { exits(mesh, R.lamps.main_low, R.main_low_sign) },
  gate_main_upper_sign({ mesh }) { exits(mesh, R.lamps.main_upper, R.main_mouth.sign) },
  step_mark_main({ mesh }) {
    const { rows, size: [wide, deep] } = R.marks.main, deck = decks.main, third = wide / 6
    for (const row of rows) for (const lane of gaps(deck, row)) if (lane[1] - lane[0] > R.main_aisle.narrow) {
      const { front, floor } = tread(deck, row), m = middle(lane), flat = (a, b, h, colour) => mesh.quad(...[[a, 0.1], [b, 0.1], [b, 0.1 + deep], [a, 0.1 + deep]].map(([u, s]) => point(deck, m + u, front + s, floor + h)), colour, KIND.plain)
      flat(-wide / 2, wide / 2, 0.004, ink.navy); flat(-third, third, 0.007, ink.magenta)
    }
  },
  tag_back_step({ mesh }) { const { rows, size: [wide, high] } = R.marks.back, deck = decks.back; for (const row of rows) for (const m of gaps(deck, row).map(middle)) { const { front, floor } = tread(deck, row); sheet(mesh, deck, [m - wide / 2, m + wide / 2], front - 0.005, [floor - 0.01 - high, floor - 0.01], ink.sky) } },
  rail_back_front({ mesh }) {
    const { behind: gap0, high, gap, wide, post, apart } = R.back_front, deck = decks.back, { front, floor } = tread(deck, 1), runs = seated(deck, 1), cuts = [runs[0][0], ...lanes.back.map(middle).flatMap(m => [m - apart / 2, m + apart / 2]), runs.at(-1)[1]]
    for (let i = 0; i < cuts.length; i += 2) fence(mesh, across(deck, [cuts[i], cuts[i + 1]], front + gap0, floor), [[high, wide]], { gap, post, colour: ink.back_low, edge: 0 })
  },
  rail_back_walk({ mesh }) {
    const { s, top, wide, post, bar, mids, bend } = R.back_walk, foot = B.walk, deck = decks.back, high = top - wide / 2
    for (const { centre, posts } of walkway) {
      const [a, b] = [posts[0], posts.at(-1)]; rod(mesh, [[a, foot], [a, high], [b, high], [b, foot]].map(([u, z]) => point(deck, u, s, z)), wide, ink.back_pipe, bend)
      for (const u of posts.slice(1, -1)) stem(mesh, point(deck, u, s, foot), point(deck, u, s, high), post, ink.back_pipe)
      if (centre) for (const k of mids) mesh.pipes.add(...across(deck, [a, b], s, mix(foot, top, k)), bar / 2, ink.back_pipe)
    }
  },
  sign_back_block({ mesh }) { const [z0, z1] = signSpan, h = (z1 - z0) * 0.72; for (const { bay: [a, b], letter } of walkSigns) { const m = (a + b) / 2; sheet(mesh, decks.back, [b, a], signFace, signSpan, ink.back_navy); sheet(mesh, decks.back, [m + h * 0.33, m - h * 0.33], signFace + 0.004, [z0 + 0.02, z0 + 0.02 + h], ink.back_navy, letter) } },
  sign_back_walk({ mesh }) { const [, z1] = signSpan, h = 0.065; for (const { bay, gate } of walkSigns) if (gate) { const m = middle(bay) - 0.1; sheet(mesh, decks.back, [m + h * 0.33, m - h * 0.33], signFace + 0.004, [z1 - 0.01 - h, z1 - 0.01], ink.back_navy, String(gate)) } },
  sign_back_white({ mesh }) { const { s, wide } = R.back_walk; for (const { bay } of walkSigns) sheet(mesh, decks.back, bay, s - wide / 2 - 0.004, signSpan, ink.pale) },
  rail_back_mouth({ mesh }) {
    const { up: highs, wide, gap } = R.back_mouth, { beam, beam_z: [, top], top: slope, wall } = B.mouths, deck = decks.back_upper, bars = highs.toReversed().map(h => [h, wide]), look = { gap, post: wide, colour: ink.back_navy }
    for (const [a, b] of backMouths) { const ends = [a + wall / 2, b - wall / 2]; fence(mesh, across(deck, ends, middle(beam), top), bars, look); for (const u of ends) fence(mesh, slope.map(([s, z]) => point(deck, u, s, z)), bars, { ...look, edge: 0.05 }) }
  },
  rail_back_end({ mesh }) { const { up: high, wide, in: inside } = R.back_end; for (const way of [-1, 1]) fence(mesh, B.end_line.map(([s, z]) => point(decks.back, way * (B.end[0] + inside), s, z)), [[high, wide]], { gap: 2, post: wide * 0.6, edge: 0.3 }) },
  rail_back_sides({ mesh }) {
    const { rows, high, mid, gap, wide, in: inside } = R.back_end.rail, deck = decks.back
    for (const way of [-1, 1]) fence(mesh, rows.map(row => { const { front, back, floor } = tread(deck, row); return point(deck, way * (B.end[0] - inside), (front + back) / 2, floor) }), [[high, wide], [mid, wide * 0.8]], { gap, post: wide * 0.9, foot: B.end_kerb[1] - 0.15 })
  },
  rail_north_walk({ mesh }) { const { behind: gap0, top, wide, post, gap } = R.north_walk, deck = decks.north, s = tread(deck, 13).back + gap0; for (const u of seated(deck, 13)) fence(mesh, across(deck, u, s, N.walk), [[top - N.walk, wide]], { gap, post, colour: ink.white }) },
  rail_north_aisle({ mesh }) { const { wide, corner } = R.north_landing, { front, side } = N.landing, deck = decks.north_upper, z = tread(deck, 14).floor; for (const [a, b] of lanes.north) rod(mesh, [[a - side, N.mid[0]], [a - side, front], [b + side, front], [b + side, N.mid[0]]].map(([u, s]) => point(deck, u, s, z)), wide, ink.white, corner, 5) },
  tag_north({ mesh }) {
    const { size, z, aside, sides } = R.north_tag, r = size / 2
    lanes.north.forEach((lane, i) => { const m = middle(lane) + sides[i] * aside, ring = Array.from({ length: 12 }, (_, k) => point(decks.north, m + r * Math.cos(k * Math.PI / 6), N.mid[0] - 0.008, z + r * Math.sin(k * Math.PI / 6))); for (let k = 1; k < 11; k += 2) mesh.quad(ring[0], ring[k], ring[k + 1], ring[k + 2 > 11 ? 0 : k + 2], ink.pink, KIND.plain) })
  },
  rail_south_row1({ mesh }) {
    const { s, top, mid, gap, aisle, wide, post } = R.south_front, deck = decks.south, runs = seated(deck, 1), foot = Z.front_z[1], ends = [runs[0][0], runs.at(-1)[1]]
    const fixed = [ends[0], ...lanes.south.map(middle).flatMap(m => [m - aisle, m + aisle]), ends[1]], posts = [...new Set(pairs(fixed).flatMap(([a, b], i) => i % 2 ? [a, b] : spread(a, b, gap)))]
    fence(mesh, across(deck, ends, s, foot), [[top - foot, wide], [mid - foot, wide * 0.8]], { post, at: posts.map(u => point(deck, u, s, foot)) })
  },
  rail_south_end({ mesh }) {
    const { high, mid, gap, wide, in: inset } = R.south_end, { side, low_line: line } = S.south, [from, to] = [line[0][0] + inset, line.at(-1)[0] - inset]
    for (const u of [side.east, side.west].map(middle)) fence(mesh, [from, to].map(s => point(decks.south, u, s, height(line, s))), [[high, wide], [mid, wide * 0.8]], { gap, post: wide * 0.9 })
  },
  screen_top_rail({ mesh, bars }) {
    const { y, high, inset, gap, wide, bar } = R.screen_top, deck = decks.south, near = tread(deck, 19).back + V.back_of_row, ring = [[y[0], inset[0]], [y[1], inset[0]], [y[1], inset[1]], [y[0], inset[1]], [y[0], inset[0]]].map(([v, s]) => point(deck, -v, near + s, V.z[1]))
    for (const h of [high, 0.1]) rod(mesh, ring.map(p => up(p, h)), wide, ink.pipe, 0.03); for (const p of along(ring, 1.8)) stem(mesh, p, up(p, high), wide, ink.pipe); grille(bars, ring, [0.1, high], { gap, bar }, ink.pipe)
  }
}
function exits(mesh, places, { wide, high }) {
  const deck = decks.main, uv = [1, 0, 1, 0, 1, 1, 1, 1]
  for (const [x, y, z] of places) { const span = [z - high / 2, z + high / 2]; sheet(mesh, deck, [x - wide / 2, x + wide / 2], -y, span, ink.exit, '', { kind: EXTRA.lit, uv }); sheet(mesh, deck, [x - high / 2, x + high / 2], -y - 0.004, span, ink.exit, '>', { glow: true }) }
}
export const kinds = ''
export const head = ''
