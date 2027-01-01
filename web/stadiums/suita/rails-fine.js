import { blocks, cornerAxis, cornerGate, cornerWall, d, decks, stadium } from './geometry.js'
import { mix, pairs, point } from './pen.js'
import { light } from './rails.js'
import { hang } from '../../src/detail/flags.js'
import { galleries } from './rooms.js'
import { crossBlocks, crossLevels, homeTurn } from './stands.js'
import { EXTRA, letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { along, grille } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const { rails: R, stands: W, rooms, roof } = stadium.shell
const { front, gate, balcony, home, players, lower, cross } = W
const { bar, upper, loop, rear, vip } = R
const colour = text => parseInt(text.slice(1), 16), steel = colour(bar.steel), dark = colour(bar.shade)
const signs = [-1, 1], root = Math.SQRT2, up = ([x, y, z], h) => [x, y, z+h]
const span = (deck, a, b, s, z) => [point(deck, a, s, z), point(deck, b, s, z)]

function pipe(mesh, p, q, diameter = bar.diameter, tint = steel) {
  if (Math.hypot(q[0] - p[0], q[1] - p[1]) < d.bay) {
    mesh.pipes.add(p, q, diameter / 2, tint)
    return
  }
  const points = along([p, q], d.bay / 2)
  for (const [i, [a, b]] of pairs(points).entries()) {
    mesh.pipes.add(a, b, diameter / 2, tint, { round: [Number(i === 0), Number(i === points.length - 2)] })
  }
}

const sides = Object.values(decks).map(deck => {
  const side = deck.name.split('_')[0], corner = side.length === 2, north = side === 'north'
  const mid = corner ? -Math.sign(deck.c * deck.s) * (d.front_wall_short - d.front_wall_long) / root : 0
  const half = corner ? (d.front_wall_long + d.front_wall_short) / root - deck.edge : root * cornerWall(deck.tier) - deck.edge
  const ends = s => {
    const w = half + (s - deck.edge) * (root - 1)
    return [mid - w, mid + w]
  }
  const seats = blocks.filter(b => b.deck === deck)
  function rows(n) {
    return seats.flatMap(({ code, lines }) => (lines.get(n)?.runs ?? []).map(run => ({
      a: run.right - run.pitch / 2, b: run.left + run.pitch / 2, code: code.split('-')[0], run
    }))).sort((a, b) => a.a-b.a)
  }
  function onPillar(n, a, b) {
    if (deck.tier !== 3 || corner || side === 'main') return false
    const { nodes, sum } = roof.truss, half = roof.support.width / 2
    const s = side === 'back' ? sum - nodes[0][0] : nodes.at(-1)[0]
    const row = deck.rows.get(n)
    return row.front < s+half && row.back > s-half &&
      signs.some(k => a < k*(sum-s)+half && b > k*(sum-s)-half)
  }
  function aisles(n) {
    if (deck.tier === 3 && n <= 3 && (north || side === 'south')) {
      return signs.flatMap(k => Array.from({ length: north ? 5 : 4 }, (_, i) => ({ u: k*(i+1)*d.bay, width: d.aisle })))
    }
    const spans = rows(n)
    if (deck.tier === 3 && side === 'main' && (n === 4 || n === 5)) {
      return aisles(6).filter(({ u, width }) => !spans.some(({ a, b }) => a < u+width/2-0.001 && b > u-width/2+0.001))
    }
    return pairs(spans).flatMap(([r, l]) => {
      const width = l.a - r.b
      if (width <= d.aisle/2 || width >= 1.5*d.aisle || onPillar(n, r.b, l.a)) return []
      return [{ u: (r.b+l.a)/2, width, left: l.code, right: r.code }]
    })
  }
  return { deck, side, corner, north, mid, ends, rows, aisles }
})
const ground = sides.filter(s => s.deck.tier === 1), balconies = sides.filter(s => s.deck.tier === 2 && !s.north)
const top = sides.filter(s => s.deck.tier === 3), homeMid = sides.find(s => s.deck === decks.north_middle)

function fence(mesh, line, levels, gap, tint = steel, width = bar.post) {
  const high = levels.at(-1)
  for (const h of levels) for (const [a, b] of pairs(line)) pipe(mesh, up(a, h), up(b, h), h === high ? bar.diameter : bar.middle, tint)
  for (const p of along(line, gap)) pipe(mesh, p, up(p, high), width, tint)
}

function rail_lower({ mesh }) {
  const r = R.lower, h = r.height, off = front.thick/2
  for (const { deck, side, corner } of ground) {
    if (corner) continue
    const long = side === 'main' || side === 'back', edge = long ? front.halfLong : front.halfShort, s = deck.edge + off
    const section = (a, b) => {
      const line = span(deck, a, b, s, front.top)
      pipe(mesh, up(line[0], h), up(line[1], h), r.diameter)
      const start = (Math.ceil(a/r.gap - 0.5) + 0.5)*r.gap
      for (const p of line) pipe(mesh, p, up(p, h), r.post)
      for (let u = start; u < b; u += r.gap) {
        if (Math.min(u-a, b-u) < r.gap/3) continue
        const p = point(deck, u, s, front.top)
        pipe(mesh, p, up(p, h), r.post)
      }
    }
    let start = -edge
    const holes = [...(front.boxes[side] ?? [])]
    if (side === 'main') holes.push(0)
    for (const u of holes.sort((a, b) => a-b)) {
      const bench = side === 'main' && u === 0, radius = bench ? players.benchEnd : front.boxWidth/2
      section(start, u-radius)
      start = u+radius
      if (bench) continue
      const end = deck.edge + front.boxDepth
      for (const k of signs) {
        const x = u+k*radius
        const bend = point(deck, x, deck.edge, front.top)
        pipe(mesh, up(bend, h), point(deck, x, s, front.top+h), r.diameter)
        fence(mesh, [bend, point(deck, x, end, front.boxTop)], [h], r.gap, steel, r.post)
      }
      fence(mesh, span(deck, u-radius, u+radius, end, front.boxTop), [h], r.gap, steel, r.post)
    }
    section(start, edge)
  }
}

function flatPost(mesh, deck, u, s, z, height, { post, depth }) {
  const offsets = [[-post/2, -depth/2], [post/2, -depth/2], [post/2, depth/2], [-post/2, depth/2]]
  const foot = offsets.map(([x, y]) => point(deck, u+x, s+y, z))
  for (const [a, b] of pairs([...foot, foot[0]])) mesh.quad(a, b, up(b, height), up(a, height), dark, KIND.steel)
}

function rail_bench({ mesh }) {
  const r = R.bench, s = rooms.bench.end + r.setback, z = players.low
  for (const k of signs) {
    const a = k*players.half, b = k*players.benchEnd, p = (u, back = 0) => point(decks.main_lower, u, s+back, z+r.height)
    pipe(mesh, p(a), p(b), r.diameter)
    pipe(mesh, p(b), p(b, -r.returnLength), r.diameter)
    for (let u = players.half + r.inset; u < players.benchEnd; u += r.gap) {
      flatPost(mesh, decks.main_lower, k*u, s, z, r.height, r)
    }
  }
}

function rail_upper({ mesh }) {
  for (const { deck, side, ends, north, corner } of top) {
    const s = deck.rows.get(1).front + upper.offset, z = north ? home.upper : balcony.upper
    const height = north ? upper.homeHeight : side === 'main' ? upper.mainHeight : upper.height
    const [a, b] = ends(s)
    pipe(mesh, ...span(deck, a, b, s, z+height), upper.diameter, dark)
    const gap = side === 'main' ? upper.mainGap : upper.gap
    const count = corner ? Math.round((b-a)/gap) : 2*Math.round((b-a)/(2*gap))
    for (let i = 0; i < count; i++) {
      const u = corner ? mix(a, b, (i+0.5)/count) : (i-(count-1)/2)*gap
      flatPost(mesh, deck, u, s, z, height, upper)
    }
  }
}

function rail_vip({ mesh }) {
  for (const { deck, ends } of balconies) {
    const s = deck.rows.get(1).front + vip.offset
    const [a, b] = ends(deck.rows.get(1).front)
    fence(mesh, span(deck, a+bar.post/2, b-bar.post/2, s, balcony.vip), [vip.height], vip.gap, dark)
  }
}

function rail_vip_stair({ mesh }) {
  for (const { deck, aisles, rows } of balconies) {
    const first = deck.rows.get(1), last = deck.rows.get(3)
    for (const { u } of aisles(1)) {
      const a = point(deck, u, first.front+vip.offset, balcony.vip)
      const joint = point(deck, u, first.front+vip.ends[0], balcony.vip+vip.height)
      const b = point(deck, u, last.back-vip.ends[1], last.floor)
      const top = point(deck, u, last.front+vip.ends[0], last.floor+vip.stairs)
      const points = [a, up(a, vip.height), joint, top, up(b, vip.stairs), b]
      for (const [p, q] of pairs(points)) pipe(mesh, p, q, bar.diameter, dark)
    }
    if (deck === decks.south_middle) for (const { a, b } of rows(3)) {
      const [lo, hi] = rooms.lounge.openSouth, from = Math.max(a, lo), to = Math.min(b, hi)
      if (from < to) fence(mesh, span(deck, from, to, last.back+vip.offset, balcony.vipBack), vip.rear, vip.rearGap)
    }
  }
}

function rail_home_mid({ mesh }) {
  const deck = homeMid.deck, s = deck.edge + d.north_middle_wall_start + R.home.offset
  const inset = (home.linkWidth-d.aisle)/2 + bar.diameter/2
  for (const { a, b } of homeMid.rows(25)) fence(mesh, span(deck, a+inset, b-inset, s, home.middle), [R.home.height], R.home.gap)
}

function rail_lower_rear({ mesh }) {
  for (const { deck, rows } of ground) {
    const s = deck.rows.get(d.lower_floors.length).back+rear.offset
    for (const { a, b } of rows(d.lower_floors.length)) {
      const base = lower.wall-lower.platform
      roundedFence(mesh, span(deck, a+rear.side, b-rear.side, s, lower.wall), [rear.mid-base, rear.height-base], rear.gap, dark)
    }
  }
}

function loopAt(mesh, deck, row, u) {
  const { front: s, back: t, floor: z } = deck.rows.get(row), next = deck.rows.get(row+1)
  const last = deck.tier === 3 && row === 3
  const split = last ? lower.steps : deck.tier === 1 ? lower.divisions : balcony.divisions
  const rise = last ? (deck === decks.north_upper ? cross.northWalk : cross.walk)-z : (next?.floor ?? z)-z
  const start = (s+t-loop.length)/2, end = start+loop.length, r = loop.round, h = loop.height
  const p = (v, a) => point(deck, u, v, z+a)
  const points = [p(start, Math.floor((start-s)/(t-s)*split)*rise/split), p(start, h-r), p(start+r*0.3, h-r*0.3), p(start+r, h),
    p(end-r, h), p(end-r*0.3, h-r*0.3), p(end, h-r), p(end, Math.floor((end-s)/(t-s)*split)*rise/split)]
  for (const [a, b] of pairs(points)) pipe(mesh, a, b, loop.diameter)
}

function rail_upper_loop({ mesh }) {
  for (const { deck, aisles } of [...top, homeMid]) for (const row of deck.rows.keys()) {
    for (const { u, width } of aisles(row)) loopAt(mesh, deck, row, u+(row%2 ? 1 : -1)*(width/2-loop.side))
  }
  for (const { deck, corner, ends } of top) for (const [row, { front, back }] of deck.rows) {
    if (row < 4 || !deck.rows.has(row+1) || corner === (row%2 === 1)) continue
    for (const [i, u] of ends((front+back)/2).entries()) loopAt(mesh, deck, row, u-signs[i]*(d.aisle/2-loop.side))
  }
  for (const { deck, corner, rows } of top) if (corner) for (const row of deck.rows.keys()) {
    for (const [{ b }, { a }] of pairs(rows(row))) {
      const besideScreen = a-b >= 1.5*d.aisle
      if (besideScreen) loopAt(mesh, deck, row, row%2 ? a-loop.side : b+loop.side)
    }
  }
}

function rail_tunnel({ mesh }) {
  const deck = decks.main_lower, s = players.end+players.thick/2
  fence(mesh, span(deck, -players.half, players.half, s, players.high), [R.lower.height], R.lower.gap)
  for (const [row, { front: s }] of deck.rows) if (s >= players.start && s < players.end) {
    for (const k of signs) loopAt(mesh, deck, row, k*d.bay/2)
  }
}

function rail_corner({ mesh }) {
  const r = R.corner
  for (const { deck, corner, mid } of ground) if (corner) {
    const u = cornerAxis(mid)
    const line = [...deck.rows].filter(([row]) => row >= 13).map(([, v]) => point(deck, u, v.front, v.floor))
    for (const [a, b] of pairs(line)) {
      pipe(mesh, up(a, r.height), up(b, r.height))
      pipe(mesh, up(a, r.mid), up(b, r.mid), bar.middle)
    }
    for (const p of line) {
      pipe(mesh, p, up(p, r.height), r.post)
      pipe(mesh, up(p, r.height), up(p, r.height+bar.post), r.cap, colour(bar.cap))
    }
  }
}

function rail_cut({ mesh }) {
  const r = R.corner, half = (d.front_wall_short-front.halfLong)/root+gate.thick/2
  for (const { deck, corner, mid } of ground) if (corner) {
    const path = cornerGate(deck, mid), [axis,t,z] = path.at(-1)
    for (const k of signs) {
      const line = path.map(([u,s,h]) => point(deck,u+k*half,s,h))
      fence(mesh, line, r.levels, r.gap)
    }
    fence(mesh, span(deck, axis-half, axis+half, t, z), r.levels, r.gap)
  }
}

function splitSpan(a, b, holes) {
  const spans = []
  for (const [p, q] of holes.toSorted((l, r) => l[0]-r[0])) {
    if (p >= b) break
    if (p > a) spans.push([a, p])
    a = Math.max(a, q)
  }
  if (b > a) spans.push([a, b])
  return spans
}

function passage(ctx) {
  const { deck, side, corner, north, mid, ends, aisles } = ctx, levels = crossLevels(ctx)
  const paths = aisles(6).map(({ u, width }) => [u-width/2, u+width/2])
  const blocks = s => crossBlocks(ctx, paths, ends(s))
  const { exits } = W, radius = (corner ? exits.cornerWidth : north ? exits.northWidth : exits.width)/2+exits.jamb
  const doors = (exits[side] ?? [mid]).map(u => [u-radius, u+radius])
  return { ...levels, front: deck.rows.get(3).back, blocks, doors }
}

function roundedFence(mesh, line, levels, gap, tint) {
  const [p, q] = line, [mid, high] = levels, r = bar.bend
  const axis = q.map((v, i) => v-p[i]), length = Math.hypot(...axis)
  const at = (x, z) => up(p.map((v, i) => v+axis[i]*x/length), z)
  const curve = [[0, 0], [0, high-r], [0.3*r, high-0.3*r], [r, high]]
  const top = [...curve, ...curve.toReversed().map(([x, z]) => [length-x, z])]
  for (const [a, b] of pairs(top)) pipe(mesh, at(...a), at(...b), bar.diameter, tint)
  pipe(mesh, up(p, mid), up(q, mid), bar.middle, tint)
  for (const v of along(line, gap).slice(1, -1)) pipe(mesh, v, up(v, high), bar.post, tint)
}

function rail_cross_front({ mesh }) {
  const r = R.cross
  for (const ctx of top) {
    const { deck, side, ends, rows } = ctx, { front, walk } = passage(ctx)
    const media = rooms.press.mediaHalf[side]
    const cuts = media ? [[-media, media]] : []
    const spans = side === 'south' || ctx.north
      ? splitSpan(...ends(front), ctx.aisles(3).map(({ u, width }) => [u-width/2, u+width/2]))
      : rows(3).map(({ a, b }) => [a, b])
    for (const [a, b] of spans) for (const [p, q] of splitSpan(a, b, cuts)) {
      if (q-p > d.aisle/2) roundedFence(mesh, span(deck, p+r.side, q-r.side, front+r.offset, walk), r.front, r.gap, steel)
    }
  }
}

function wallRuns(ctx) {
  const { wall, high, blocks, doors } = passage(ctx), r = R.cross, segments = []
  const gaps = [...doors, ...blocks(wall).map(({ open }) => open)]
  for (const { a, b, code } of ctx.rows(4)) for (const [p, q] of splitSpan(a, b, gaps)) {
    if (q-p > d.aisle/2) segments.push({ a: p+r.side, b: q-r.side, s: wall, wall: high, code })
  }
  return segments
}

function rail_cross_back({ mesh }) {
  const r = R.cross
  for (const ctx of top) for (const { a, b, s, wall } of wallRuns(ctx)) {
    fence(mesh, span(ctx.deck, a, b, s+r.wallOffset, wall), [r.back], r.backGap)
  }
  for (const ctx of top) {
    const { deck, side, north } = ctx, { wall, high, end, doors } = passage(ctx), { exits } = W
    const s = wall+r.wallOffset, t = end+exits.lintel+r.wallOffset, z = (north ? exits.northTop : exits.top)+r.lintel
    for (const [a, b] of doors) {
      if (side === 'main' && Math.abs(a+b)/2 < rooms.press.half) continue
      for (const u of [a, b]) {
        const foot = point(deck, u, s, high)
        pipe(mesh, foot, up(foot, r.back), bar.post)
        pipe(mesh, up(foot, r.back), point(deck, u, t, z))
      }
      fence(mesh, span(deck, a, b, t, z-r.lintel), [r.lintel], r.gap)
    }
  }
}

function landingRail({ mesh, bars }, line) {
  const r = R.exit
  grille(bars, line, [r.bottom, r.mid], r.grille, steel)
  fence(mesh, line, [r.bottom, r.mid, r.height], home.linkWidth, steel)
}

function rail_home_link({ mesh, bars }) {
  const { deck, aisles } = homeMid, [s, t] = home.link, z = deck.rows.get(25).floor, r = R.exit
  for (const [i, { u }] of aisles(25).toSorted((p, q) => p.u - q.u).entries()) {
    const k = homeTurn(i), half = home.linkWidth/2-r.lip, edge = u+k*half, end = u+k*(home.linkWidth/2+home.linkRun)
    landingRail({ mesh, bars }, span(deck, u-half, u+half, s+r.lip, z))
    const v = u-k*half
    landingRail({ mesh, bars }, [point(deck, v, s+r.lip, z), point(deck, v, t-r.lip, z)])
    for (const x of [s+r.lip, t-r.lip]) {
      const a = point(deck, edge, x, z), b = point(deck, end, x, lower.walk)
      for (const h of r.levels) pipe(mesh, up(a, h), up(b, h), h === r.levels.at(-1) ? bar.diameter : bar.middle)
      for (const p of along([a, b], r.gap)) {
        const run = Math.max(0, Math.abs(p[1]-u)-home.linkWidth/2)
        const step = Math.floor(run/home.linkRun*home.linkSteps + 1e-6)
        const foot = [p[0], p[1], mix(z, lower.walk, step/home.linkSteps)]
        pipe(mesh, foot, up(p, r.levels.at(-1)), bar.post)
      }
    }
  }
}

function rail_exit({ mesh, bars }) {
  const r = R.exit
  for (const ctx of top) {
    const { deck } = ctx, { face, wall, walk, floor, steps, blocks } = passage(ctx), s = face+r.lip
    for (const { dirs, flat: [a, b], fold, top: z = floor, steps: n = steps } of blocks(face)) {
      landingRail({ mesh, bars }, span(deck, a+(fold === 0 ? 0 : r.lip), b-(fold === 1 ? 0 : r.lip), s, z))
      for (const [i, u] of [a, b].entries()) {
        const k = signs[i], v = u-k*r.lip
        if (dirs.includes(k)) fence(mesh, [point(deck, u, s, z), point(deck, u+k*n*cross.tread, s, walk)], r.levels, r.gap)
        else if (fold !== i) landingRail({ mesh, bars }, [point(deck, v, s, z), point(deck, v, wall, z)])
      }
    }
  }
}

function rail_visitor({ mesh, bars }) {
  const { deck, ends } = top.find(ctx => ctx.deck === decks.south_upper), r = R.visitor
  const gold = colour(r.yellow), black = colour(r.dark)
  const end = (s, z) => point(deck, ends(s)[1], s, z)
  const steps = []
  for (const [i, row] of deck.rows) {
    if (i === 4) steps.push(end(deck.rows.get(3).back, cross.walk), end(row.front-d.row_depth, cross.walk))
    steps.push(end(row.front, row.floor))
  }
  const last = [...deck.rows.values()].at(-1)
  steps.push(end(last.back, last.floor))
  for (const [i, [a, b]] of pairs(steps).entries()) {
    const line = [a, b]
    grille(bars, line, [r.low, r.height], r.grille, black)
    pipe(mesh, up(a, r.height), up(b, r.height), bar.diameter, i%2 ? gold : black)
    pipe(mesh, up(a, r.low), up(b, r.low), bar.middle, black)
    pipe(mesh, a, up(a, r.height), bar.diameter, gold)
  }
  pipe(mesh, steps.at(-1), up(steps.at(-1), r.height), bar.diameter, gold)
}

function step_label({ mesh }) {
  const cfg = R.step
  for (const { deck, corner, aisles } of sides) for (const [row, line] of deck.rows) {
    if (row%cfg.spacing !== 1 || row > d.lower_floors.length && deck.tier === 1) continue
    const s = line.front+W.steps.nosing+cfg.depth/2+cfg.raise, z = line.floor+cfg.raise
    for (const { u, left, right, width } of aisles(row)) {
      if (!left || !right) continue
      const centre = corner && deck.tier === 1 ? u+width/4 : u
      const half = Math.min(cfg.width, width*(corner && deck.tier === 1 ? 0.4 : 0.84))/2, ink = colour(cfg.colour)
      const at = (x, y, h = 0) => point(deck, centre+x*half, s+y*cfg.depth/2, z+h)
      mesh.quad(at(1, 1), at(-1, 1), at(-1, -1), at(1, -1), ink)
      for (const [i, text] of [left, String(row), right].entries()) {
        const x = (1-i)*0.67, w = Math.min(0.27, text.length*0.11)
        const cell = (a, b) => at(x+a*w, b*0.64, cfg.raise)
        letters(mesh, text, [cell(1, 1), cell(-1, 1), cell(-1, -1), cell(1, -1)], ink)
      }
    }
  }
}

function rail_block({ mesh }) {
  const { wallText: h, down } = R.signs
  function label(deck, code, u, s, z) {
    const w = code.length*h/3
    const p = (x, y) => point(deck, u+x, s-R.step.raise, z-down+y)
    letters(mesh, code, [p(-w, -h), p(w, -h), p(w, 0), p(-w, 0)], 0xbab7b2, { dark: true })
  }
  for (const ctx of top) {
    const shown = new Set()
    for (const { a, b, s, wall, code } of wallRuns(ctx)) {
      if (!shown.has(code)) label(ctx.deck, code, (a+b)/2, s, wall)
      shown.add(code)
    }
  }
  for (const { a, b, code } of homeMid.rows(25)) label(homeMid.deck, code, (a+b)/2, homeMid.deck.edge+d.north_middle_wall_start, home.middle)
}

function gate_sign({ mesh }) {
  const r = R.signs, half = r.width/2, tint = colour(r.ink)
  for (const { side, centres, s } of galleries) {
    const { deck, rows } = ground.find(ctx => ctx.side === side), z = balcony.underside[0]-r.drop
    const last = rows(d.lower_floors.length)
    for (const u of centres) {
      const seat = last.find(({ a, b }) => u >= a && u <= b)
      if (!seat) continue
      const p = (x, h, off = 0) => point(deck, u+x, s+rooms.hall.pier/2+R.step.raise+off, z+h)
      mesh.quad(p(half, -r.height), p(-half, -r.height), p(-half, 0), p(half, 0), tint)
      const at = (x, h) => p(x*half*0.9, h*r.height, R.step.raise)
      letters(mesh, seat.code, [at(1, -0.65), at(-1, -0.65), at(-1, -0.18), at(1, -0.18)], tint)
    }
  }
}

function wall_cups({ mesh }) {
  const { radius: r, down, depth, colour: tint } = R.cup
  for (const { deck, north, rows } of [...ground, ...top]) {
    const first = deck.rows.get(1), s = first.front+front.thick+r
    const z = (deck.tier === 1 ? front.top : north ? home.upper : balcony.upper)-down
    for (const { run } of rows(1)) for (let i = 0; i < run.count; i++) {
      const u = run.right+i*run.pitch, p = point(deck, u, s, z)
      mesh.pipes.add(up(p, -depth), p, r, colour(tint), { round: [0, 0] })
      const ring = Array.from({ length: 6 }, (_, k) => [p[0]+r*Math.cos(k*Math.PI/3), p[1]+r*Math.sin(k*Math.PI/3), z])
      for (const k of [1, 3]) mesh.quad(ring[0], ring[k], ring[k+1], ring[k+2], 0x090b0d)
    }
  }
}

function room_lights({ mesh }) {
  const r = R.lighting, b = r.brightness
  for (const { at: [x, y, z], axis: [a, c], length } of R.lights) {
    const p = (i, j, h) => [x+(i*a*length-j*c*r.width)/2, y+(i*c*length+j*a*r.width)/2, z+h*r.depth/2]
    const face = (...pts) => mesh.quad(...pts, 0xfff9e9, EXTRA.lit, [b, 0, b, 0, b, 1, b, 1])
    face(p(-1, -1, -1), p(1, -1, -1), p(1, 1, -1), p(-1, 1, -1))
    face(p(-1, 1, -1), p(1, 1, -1), p(1, 1, 1), p(-1, 1, 1))
  }
}

const PLATE = 63, SIGN = 64
export const looks = Object.fromEntries(Object.entries(light).map(([key, tint]) => [key, [albedo(tint, 0.85), key === 'room_press_sign' ? SIGN : PLATE]]))
export const pieces = {
  // Dの上層前と両ゴール裏。手すりより低く、段の側からは背面が見える。
  stand_cloth({ mesh }) {
    const dark = 0x101722, blue = 0x12418e, pale = 0xe5e6ec
    const row = (deck, ends, s, top, height, palette) => {
      for (const [i, [a, b]] of pairs(ends).entries()) {
        const [tint, number] = palette[i % palette.length]
        const at = u => point(deck, u, s - .04, top)
        hang(mesh, at(b - .055), at(a + .055), height, tint, { over: { depth: .12, drop: .12 }, word: number })
      }
    }
    row(decks.north_upper, [-36,-27,-19,-7,1,9,21,29,36], decks.north_upper.rows.get(1).front,
        home.upper - .02, home.upper - home.underside[1] + .49, [[dark,3],[blue,0],[dark,7],[pale,5],[dark,6],[blue,1]])
    row(decks.north_lower, [-30,-24,-15,-8,2,12,17,27], d.front_wall_short, front.top - .03, 1.27,
        [[blue,1],[pale,7],[blue,5],[dark,4],[pale,0],[blue,2],[dark,3]])
    row(decks.south_lower, [-28,-18,-8,-3,5,13,22,31], d.front_wall_short, front.top - .03, 1.21,
        [[0xff0000,0],[dark,3],[0xff0000,6],[0xff0000,5],[dark,2],[0xff0000,1],[dark,7]])
  },
  roof_cloth({ mesh }) {
    const { z, side } = roof.walk
    for (const [i, colour] of [0xcbd9e9, 0xdcdde1, 0xe4bb28, 0x272b38].entries()) {
      const x = (i - 1.5) * 2.9
      hang(mesh, [x - .98, side[1], z], [x + .98, side[1], z], 3.1, colour, { lower: i ? colour : 0x21548b, word: -1 })
    }
  },
  rail_lower, rail_bench, rail_tunnel, rail_cut, rail_corner, rail_lower_rear,
  rail_vip, rail_vip_stair, rail_home_mid, rail_home_link,
  rail_upper, rail_cross_front, rail_cross_back, rail_upper_loop, rail_exit, rail_visitor,
  step_label, rail_block, gate_sign, wall_cups, room_lights
}
export const kinds = `if (kind == ${PLATE} || kind == ${SIGN}) {
  float rim = min(u.y,1. - u.y);
  float depth = ${R.boards.depth} / (kind == ${SIGN} ? ${R.boards.pressHeight} : ${R.boards.height});
  float border = band(rim - depth*.5,depth);
  if (abs(n.z) < .5 && uSign > .5) {
    if (kind == ${SIGN}) {
      c = lettering(c, vec2(.5 + u.x / ${R.boards.pressWidth.toFixed(3)}, u.y), ${(R.boards.pressWidth / R.boards.pressHeight).toFixed(3)}, 12.);
    } else if (vP.z > 8. && max(abs(n.x),abs(n.y)) > .98) {
      float pitch = ${(d.bay/2).toFixed(3)};
      float bay = u.x / pitch;
      c = lettering(c, vec2(bay,u.y), pitch / ${R.boards.height}, 8. + mod(floor(bay)*5. + floor(vP.z), 8.));
    }
  }
  c *= (.8 + .23 * smoothstep(.0,.71,u.y)) * (.94 + .1 * noise(vec2(u.x*1.4,u.y)));
  if (kind == ${SIGN}) {
    border = max(border, band(abs(u.x) - ${(R.boards.pressWidth/2-R.boards.depth).toFixed(3)}, ${R.boards.depth}));
    // 高い日差しが芝に当たると、屋根下の白い板にも反射が届く。
    float bounce = step(.01,uSunCol.r) * smoothstep(.2,.8,uSun.z);
    add = c * (.006 + .044 * bounce) * vec3(.93,1.,.96);
  }
  under *= 1. - .48 * border;
}`
export const head = ''
