import { d, halfRow, stadium } from './geometry.js'
import { decks, deckOf, lengthTo, mix, pairs, path, point, sections } from './pen.js'
import { light, deckFor, first, lipOf, topOf } from './rails.js'
import { GLYPHS } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { along, net } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const { rails: S, stands: { ends, walls, side: ledges, mouths, cutouts, walk: floors, front: { gate } }, rooms: { gate: door, concourse } } = stadium.shell, TAG = 130
const ink = Object.fromEntries(Object.entries(S.colours).map(([name, hex]) => [name, albedo(parseInt(hex.slice(1), 16))])), long = stand => stand === 'main' || stand === 'back', tone = stand => long(stand) ? ink.dark : ink.blue
const pick = (stands, parts) => decks.filter(deck => stands.includes(deck.stand) && parts.includes(deck.part)), MB = ['main', 'back'], NS = ['north', 'south'], UPPER = ['2F後', '3F', '4F'], signs = [-1, 1]
const endOf = deck => ends.at[deck.part] ?? ends.at[`${deck.part} ${long(deck.stand) ? 'long' : 'short'}`]
const perMetre = (deck, u0, u1, s) => (u1 - u0) / (lengthTo(deck, u1, s) - lengthTo(deck, u0, s))
const without = (from, to, holes) => { const out = []; let u = from; for (const [a, b] of [...holes].sort((p, q) => p[0] - q[0])) { if (a > u + 0.05) out.push([u, Math.min(a, to)]); u = Math.max(u, b) } if (to > u + 0.05) out.push([u, to]); return out }
const mirror = list => list.flatMap(([a, b]) => [[-b, -a], [a, b]])

const lift = ([x, y, z], up) => [x, y, z + up], reach = (p, q) => Math.hypot(...q.map((v, i) => v - p[i])), between = (p, q, k) => p.map((v, i) => mix(v, q[i], k))
const stick = (mesh, p, q, wide, colour, look) => mesh.pipes.add(p, q, wide / 2, colour, look)
const pipe = (mesh, line, high, wide, colour) => { for (const [p, q] of pairs(line)) stick(mesh, lift(p, high), lift(q, high), wide, colour) }
const stake = (mesh, p, [low, high], wide, colour) => stick(mesh, lift(p, low), lift(p, high - wide * 0.3), wide, colour, { round: [0, 0] })
const stakes = (mesh, line, gap, range, wide, colour) => { for (const p of along(line, gap)) stake(mesh, p, range, wide, colour) }
const heading = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l, 0] }
function elbow(mesh, p, c, q, wide, colour, count = 3) {
  const at = t => p.map((v, i) => (1 - t) ** 2 * v + 2 * t * (1 - t) * c[i] + t * t * q[i]), way = t => { const v = p.map((v, i) => (1 - t) * (c[i] - v) + t * (q[i] - c[i])), l = Math.hypot(...v); return v.map(x => x / l) }
  for (let i = 0; i < count; i++) { const [a, b] = [i / count, (i + 1) / count]; stick(mesh, at(a), at(b), wide, colour, { ways: [way(a), way(b)], round: [0, 0] }) }
}
function plank(mesh, p, way, [low, high], [wide, deep], colour) {
  const at = (i, j, z) => [p[0] + (i * way[0] * wide - j * way[1] * deep) / 2, p[1] + (i * way[1] * wide + j * way[0] * deep) / 2, p[2] + z], round = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  round.forEach((a, i) => { const b = round[(i + 1) % 4]; mesh.quad(at(...a, low), at(...b, low), at(...b, high), at(...a, high), colour, KIND.steel) })
}
function panels(mesh, line, range, { panel, pair, plate }, colour) {
  for (const [p, q] of pairs(line)) {
    const l = reach(p, q), n = Math.max(1, Math.round(l / panel)), unit = l / n, inset = Math.min(pair / 2, unit / 6), way = heading(p, q)
    for (let i = 0; i < n; i++) { const [a, b] = [i * unit + inset, (i + 1) * unit - inset].map(v => between(p, q, v / l)); for (const at of along([a, b], Math.max(1, (unit - 2 * inset) / 4))) plank(mesh, at, way, range, plate, colour) }
  }
}
function hoop({ mesh }, deck, [right, left], s, foot, { high, thick, bar, middle, post: wide, end, gap, bend = 0.06 }, colour) {
  const k = perMetre(deck, right, left, s), l = (left - right) / k, line = path(deck, right + bend * k, left - bend * k, s, foot), inner = l - 2 * end
  pipe(mesh, line, high, thick, colour); if (middle) pipe(mesh, line, high * middle, bar, colour)
  for (const [u, turn] of [[right, right + bend * k], [left, left - bend * k]]) { const p = point(deck, u, s, foot), top = lift(p, high - bend); stick(mesh, p, top, thick, colour, { round: [0, 0] }); elbow(mesh, top, lift(p, high), point(deck, turn, s, foot + high), thick, colour) }
  if (inner > gap / 2) stakes(mesh, path(deck, right + end * k, left - end * k, s, foot), gap, [0, high], wide, colour); else if (l > 1.2) stake(mesh, point(deck, (right + left) / 2, s, foot), [0, high], wide, colour)
}
function fence({ mesh }, line, { high, thick, bars: heights, bar, gap, post: wide }, colour, thin = colour) {
  pipe(mesh, line, high, thick, colour); for (const up of heights) pipe(mesh, line, up, bar, thin); stakes(mesh, line, gap, [0, high], wide, thin)
}

const { row: R, tag: T } = S
const plated = deck => deck.stand === 'south' ? stadium.shell.roof.screen_south.wall.rows[0] : Infinity
const screenRows = deck => { const [from, to] = R.screen.rows; return deck.rows.filter(row => row >= from && row <= to) }
function rowRails(stands) {
  return out => {
    for (const { deck, right, left, s, foot } of rowRuns(stands)) hoop(out, deck, [right, left], s, foot, { ...R, high: R.high[deck.part] }, deck.part === '4F' ? ink.dark_4f : tone(deck.stand))
    if (!stands.includes('north')) return
    for (const deck of pick(NS, ['2F後'])) for (const row of screenRows(deck).filter(row => row + 1 < plated(deck))) for (const [a, b] of mirror(row <= R.screen.inner ? R.screen.bays.slice(0, 1) : R.screen.bays)) hoop(out, deck, [a, b], deck.line(row).at + R.behind, deck.line(row + 1).floor, { ...R, high: R.high[deck.part], end: 1.4, gap: 1.4 }, ink.blue)
  }
}
const rowRuns = stands => sections.filter(({ deck }) => stands.includes(deck.stand) && UPPER.includes(deck.part)).flatMap(({ block, deck, rows }) => rows.slice(0, -1).flatMap(row => {
  const { at, floor } = deck.line(row), s = at + R.behind, foot = Math.max(floor, deck.line(row + 1).floor)
  return block.lines.get(row).map(run => { const [a, b] = [-run.right, -run.left], k = perMetre(deck, a, b, s); return { deck, row, high: run.high, count: run.count, right: a + R.inset * k, left: b - R.inset * k, s, foot } })
}))
function tags({ mesh }) {
  for (const { deck, row, high, count, right, left, s, foot } of rowRuns([...MB, ...NS])) {
    if (!T.decks.includes(deck.part)) continue
    const k = perMetre(deck, right, left, s), up = foot + R.high[deck.part], from = long(deck.stand) ? T.from : T.from_side, h = T.high * 0.3536, o = R.thick * 0.42, low = high - count + 1, wide = T.long * k
    if (left - right < 2 * (from * k + wide)) continue
    for (const [a, near, far] of [[left - from * k, low, high], [right + from * k + wide, high, low]]) {
      const [x, y] = [row * 2, (near * 1024 + far) * 2], at = (u, j) => point(deck, u, s + o - j * h, up + o + j * h)
      mesh.quad(at(a, -1), at(a - wide, -1), at(a - wide, 1), at(a, 1), long(deck.stand) ? ink.tag : ink.tag_side, TAG, [x, y, x + 1, y, x + 1, y + 1, x, y + 1])
    }
  }
}

function aislesOf(deck) {
  const found = []
  const put = (row, u, wide) => { const known = found.find(a => Math.abs(a.u - u) < 0.9 && a.rows.at(-1).row >= row - 1); if (known) { known.u = u; known.rows.push({ row, u, wide }) } else found.push({ u, rows: [{ row, u, wide }] }) }
  for (const row of deck.rows) { const { at, runs } = deck.line(row); for (const [a, b] of pairs(runs)) { const u = (a.left + b.right) / 2, wide = (b.right - a.left) / perMetre(deck, a.left, b.right, at); if (wide < 1.9) put(row, u, wide) } }
  if (!long(deck.stand) && deck.part === '2F後') for (const row of screenRows(deck)) for (const u of row <= R.screen.inner ? [0] : row < plated(deck) ? [-12.6, -6.2, 0, 6.2, 12.6] : [-12.6, 12.6]) put(row, u, 1.2)
  return found.map(({ rows }) => rows)
}
function aisleRails(stands, part, first, plates) {
  return ({ mesh }) => {
    const { high, bars, bar, post: wide, every, bend, plate: [across, deep], upper } = S.aisle, thick = plates ? S.aisle.thick : upper, [tone, dark] = plates ? [ink.aisle, ink.leg] : [ink.aisle_4f, ink.dark_4f]
    for (const deck of pick(stands, [part])) for (const rows of aislesOf(deck)) {
      let i = 0
      while (i < rows.length - 1) {
        const n = !i && rows[0].row < 38 && first ? first - (rows[0].row - deck.rows[0]) : every, feet = rows.slice(i, i + n).map(({ row, u }) => { const { at, floor } = deck.line(row); return [u, at - 0.35, floor] }); i += n
        if (feet.length < 2) break
        const spots = feet.map(foot => point(deck, ...foot)), [a, b] = [spots[0], spots.at(-1)], [p, q] = [a, b].map(v => lift(v, high)), k = bend / reach(p, q), turns = [between(p, q, k), between(p, q, 1 - k)]
        stick(mesh, ...turns, thick, tone); for (const [foot, corner, turn] of [[a, p, turns[0]], [b, q, turns[1]]]) { stick(mesh, foot, lift(foot, high - bend), thick, dark, { round: [0, 0] }); elbow(mesh, lift(foot, high - bend), corner, turn, thick, tone) }
        for (const up of bars) stick(mesh, lift(a, up), lift(b, up), bar, dark)
        for (const [i, spot] of spots.entries()) {
          if (i && i < spots.length - 1 && plates) stake(mesh, spot, [0, high], wide, dark)
          if (!plates) continue
          const [u, s, z] = feet[i], half = perMetre(deck, u - 0.2, u + 0.2, s) * across / 2
          mesh.quad(point(deck, u - half, s - deep / 2, z + 0.012), point(deck, u + half, s - deep / 2, z + 0.012), point(deck, u + half, s + deep / 2, z + 0.012), point(deck, u - half, s + deep / 2, z + 0.012), ink.plate, KIND.plain)
        }
      }
    }
  }
}
function rowMarks({ mesh }) {
  const { size, off } = S.mark, h = size / 2
  for (const deck of pick(NS, ['1F後'])) for (const rows of aislesOf(deck)) for (const { row, u: middle } of rows) {
    const { at, floor } = deck.line(row), s = at - 0.28, k = perMetre(deck, middle - 0.5, middle + 0.5, s), u = middle + off * k, z = floor + 0.006
    mesh.quad(point(deck, u - h * k, s - h, z), point(deck, u + h * k, s - h, z), point(deck, u + h * k, s + h, z), point(deck, u - h * k, s + h, z), ink.mark, KIND.plain)
  }
}

const frontAisles = deck => { const { at, runs } = deck.line(deck.rows[0]); return pairs(runs).filter(([a, b]) => (b.right - a.left) / perMetre(deck, a.left, b.right, at) < 1.9).map(([a, b]) => [a.left, b.right]) }
function frontRails(out) {
  for (const deck of pick(MB, ['1F前'])) for (const [a, b] of without(-endOf(deck) + 0.12, endOf(deck) - 0.12, deck.stand === 'main' ? [gate] : [])) fence(out, path(deck, a, b, lipOf(deck) + S.front.on, topOf(deck)), { ...S.front, high: S.front.top - topOf(deck) }, ink.front, ink.post)
}
const gates = deck => { const s = lipOf(deck) + S.side.on; return frontAisles(deck).map(([a, b]) => { const u = (a + b) / 2, k = perMetre(deck, a, b, s) * S.side.gate.wide / 2; return [u - k, u + k] }) }
function sideRails({ mesh }) {
  const { high, thick, bars, bar, post: wide, first: near, gap } = S.side
  for (const deck of pick(NS, ['1F後'])) {
    const s = lipOf(deck) + S.side.on, z = topOf(deck)
    for (const [a, b] of without(-ledges.end, ledges.end, gates(deck))) {
      const k = perMetre(deck, a, b, s), l = (b - a) / k, line = path(deck, a, b, s, z), half = []; for (let v = near; v < l / 2; v += gap) half.push(v)
      pipe(mesh, line, high, thick, ink.side); for (const up of bars) pipe(mesh, line, up, bar, ink.leg)
      for (const v of [...half, ...half.map(v => l - v)]) stake(mesh, point(deck, a + v * k, s, z), [0, high], wide, ink.post)
    }
  }
}
function sideGates({ mesh }) {
  const { high, thick, bar, gate: { bars } } = S.side
  for (const deck of pick(NS, ['1F後'])) for (const [a, b] of gates(deck)) {
    const s = lipOf(deck) + S.side.on, line = [a, b].map(u => point(deck, u, s, topOf(deck)))
    pipe(mesh, line, high, thick, ink.side); for (const [up, wide] of [[bars[0], thick * 0.8], [bars[1], bar]]) pipe(mesh, line, up, wide, ink.leg)
    for (const k of [0.02, 0.48, 0.52, 0.98]) stake(mesh, between(...line, k), [bars[0], high], thick * 0.7, ink.post)
  }
}
function gateSteps({ mesh }) {
  const { wide, deep, high, drop } = S.side.step
  for (const deck of pick(['north'], ['1F後'])) { const { at, floor } = deck.line(deck.rows[0]), front = at - halfRow, z = floor - drop; for (const pair of frontAisles(deck)) chest(mesh, deck, [(pair[0] + pair[1]) / 2, front - deep / 2, z + high / 2], [wide, deep, high], ink.step) }
}
function aislePosts({ mesh }) {
  const { high, lower, wide } = S.leg
  for (const deck of pick(NS, ['1F後'])) { const { at, floor } = deck.line(deck.rows[0]); for (const pair of frontAisles(deck)) for (const u of pair) { const s = at - 0.32; stake(mesh, point(deck, u, s, floor), [0, high], wide, ink.leg); stake(mesh, point(deck, u, s - 0.045, floor), [0, lower], wide, ink.leg) } }
}
function walkRails(out) {
  const { behind, high, gap, thick, post: wide } = S.walk
  for (const deck of pick(MB, ['1F前'])) { const { at, floor, runs } = deck.line(deck.rows.at(-1)); for (const { right, left } of runs) hoop(out, deck, [right, left], at + behind, floor, { high: high + d.cross_aisle_floor - floor, thick, post: wide, end: gap, gap }, ink.black) }
}
function backRails(out) {
  const { behind, top, wide, shift, thick, bar, middle, post: leg, end, next, gap, mast } = S.back
  for (const deck of pick([...MB, ...NS], ['1F後'])) {
    const { at, floor, runs } = deck.line(deck.rows.at(-1)), foot = floor + floors.behind[0], s = at + behind
    for (const { right, left } of runs) {
      const u = (right + left) / 2, k = perMetre(deck, right, left, at), l = (left - right) / k, long = l < 5.5 ? Math.min(wide, l - 0.3) : l - 0.6; if (long < 2 || Math.abs(u) > mast[0] && Math.abs(u) < mast[1]) continue
      const inner = Math.sign(u) * (Math.min(Math.abs(right), Math.abs(left)) - shift * k), [a, b] = Math.abs(u) < 1 ? [u - long * k / 2, u + long * k / 2] : [inner, inner + Math.sign(u) * long * k].sort((p, q) => p - q)
      hoop(out, deck, [a, b], s, foot, { high: top - foot, thick, bar, middle, post: leg, end: end + next, gap }, ink.frame)
      for (const v of [a + end * k, b - end * k]) stake(out.mesh, point(deck, v, s, foot), [0, top - foot], leg, ink.frame)
    }
  }
}
function exitRails(out) {
  const [[x0, y0], [x1, y1]] = door.walls, [a, b] = door.x, t = door.thick / 2, main = deckOf('main', '1F前'), s = lipOf(main) + S.front.on, lip = u => point(main, u, s, topOf(main)), rear = door.door - 0.2, spec = deck => ({ ...S.exit, high: S.front.top - topOf(deck) })
  fence(out, [lip(gate[0]), [x0 - t, y0, door.low], [a - t, rear, door.high], [b + t, rear, door.high], [x1 + t, y1, door.low], lip(gate[1])], spec(main), ink.front, ink.post)
  for (const stand of MB) for (const side of signs) {
    const [low, high] = ['1F前', '1F後'].map(part => deckOf(stand, part)), u = side * (endOf(low) - 0.12), edge = (deck, row) => point(deck, u, deck.line(row).at - halfRow, deck.line(row).floor), last = low.rows.at(-1), walk = [[low, low.line(last).at + halfRow], [high, high.line(high.rows[0]).at - halfRow]].map(([deck, s]) => point(deck, u, s, d.cross_aisle_floor))
    fence(out, [point(low, u, lipOf(low) + S.front.on, topOf(low)), edge(low, low.rows[0]), edge(low, last), ...walk, edge(high, S.exit.last)], spec(low), ink.front, ink.post)
  }
}
function ledgeRails(out) {
  const { on, top, bars, gap, thick, bar, post: wide } = S.ledge, [straight, ...rest] = ledges.planks.groups
  for (const deck of pick(NS, ['1F後'])) for (const [a, b] of [straight, ...mirror(rest)]) fence(out, path(deck, a, b, lipOf(deck) + on, ledges.panel), { high: top - ledges.panel, bars, gap, thick, bar, post: wide }, ink.side)
}
function concourseRails(out) {
  const { s, corner } = S.concourse, back = deckOf('back', '1F後'), z = concourse.floor
  for (const [x, wide] of concourse.recess) fence(out, path(back, -x - wide / 2, -x + wide / 2, s, z), S.concourse, ink.black)
  for (const deck of pick(NS, ['1F後'])) for (const [a, b] of mirror(corner.u)) fence(out, path(deck, a, b, deck.line(deck.rows.at(-1)).at + corner.behind, z), S.concourse, ink.black)
}

const mouthsOf = deck => mirror(mouths.through.filter(({ decks }) => decks.includes(deck.name)).flatMap(({ at, half }) => at.map(u => [u - half, u + half])))
function topRail({ mesh, bars }, line, spec, colour) {
  pipe(mesh, line, spec.high, spec.thick, colour); pipe(mesh, line, spec.silver, spec.second, ink.silver); panels(mesh, line, [0, spec.high], spec, !spec.net ? ink.frame : colour === ink.tier_side ? ink.tier_post : colour)
  if (spec.net) { pipe(mesh, line, spec.net.middle, spec.net.rod, ink.silver); net(bars, line, [0.03, spec.silver], { gap: spec.net.gap, bar: spec.net.bar }, ink.net) }
}
function tierRails(out) {
  for (const deck of ['main', 'back', 'north', 'south'].map(stand => deckFor(`${stand} 2F前`))) {
    const e = endOf(deck), s = lipOf(deck) + S.tier.on, z = topOf(deck)
    if (long(deck.stand)) { for (const [a, b] of without(-e, e, deck.stand === 'main' ? [[-walls.main_side, walls.main_side]] : [])) topRail(out, path(deck, a, b, s, z), S.tier, ink.dark); continue }
    const unit = S.tier.panel * perMetre(deck, -2, 2, s), stops = Array.from({ length: Math.round(e / unit) }, (_, i) => i * unit).concat(e)
    for (const [a, b] of pairs(stops)) for (const side of signs) topRail(out, [a, b].map(u => point(deck, side * u, s, z)), S.tier, ink.tier_side)
  }
}
function wallRails(out) {
  for (const deck of pick([...MB, ...NS], UPPER)) {
    const { on } = S.wall, s = lipOf(deck), z = topOf(deck), e = endOf(deck), [low, high] = walls.recess.u, holes = mouthsOf(deck)
    if (deck.name === 'main 2F後') holes.push([-walls.main_side, walls.main_side])
    if (deck.name === 'main 4F') holes.push([holes[0][0], holes[1][1]].sort((a, b) => a - b))
    if (deck.part === '4F') holes.push([-e, -low], [low, e])
    for (const [a, b] of without(-e, e, holes)) topRail(out, path(deck, a, b, s + on, z), deck.name === 'main 2F後' ? { ...S.tier, ...S.main_36 } : S.wall, tone(deck.stand))
    if (deck.part === '4F') for (const side of signs) topRail(out, [[low, s + on], [low, first(deck) - walls.recess.off + on], [high, first(deck) - walls.recess.off + on]].map(([u, s]) => point(deck, side * u, s, z)), S.wall, ink.dark)
  }
}
const below = deck => { const row = deck.rows[0] - 1; return decks.find(other => other.stand === deck.stand && other.rows.includes(row))?.line(row).floor ?? deck.line(deck.rows[0]).floor - 2.07 }
const cutsOf = deck => mirror(cutouts.at[deck.name] ?? [])
function stairRails({ mesh }) {
  const { high, under, thick, second, post: wide } = S.stair
  for (const deck of decks) for (const [a, b] of cutsOf(deck)) {
    const hole = mouthsOf(deck).find(([p, q]) => p > a - 0.1 && q < b + 0.1); if (!hole) continue
    const s = first(deck) - halfRow, foot = s + d.row_depth * cutouts.rows - cutouts.landing, z = topOf(deck), { floor } = deck.line(deck.rows[0]), low = below(deck), line = [[lipOf(deck) + S.wall.on, z], [s, z], [foot, low]], colour = tone(deck.stand)
    for (const u of [hole[0] - 0.05, hole[1] + 0.05]) {
      const feet = line.map(([s, z]) => point(deck, u, s, z)); pipe(mesh, feet, high, thick, colour); pipe(mesh, feet, high - under, second, ink.silver)
      for (const k of [0, 0.5, 1]) { const p = between(...feet.slice(-2), k), tread = floor - (Math.min(cutouts.treads - 1, Math.floor(k * cutouts.treads)) + 1) * (floor - low) / (cutouts.treads + 1); stake(mesh, p, [(k < 1 ? tread : low) - p[2], high], wide, colour) }
    }
  }
}
function cutRails({ mesh }) {
  const { high, thick, post: wide, gap, over, plain } = S.stair, { board, lintel, rows } = cutouts
  for (const deck of decks) for (const [a, b] of cutsOf(deck)) {
    const [front, back] = [deck.rows[0], deck.rows[0] + rows].map(row => { const { at, floor } = deck.line(row); return [at - halfRow, floor] }), signed = (board.at[deck.name] ?? []).some(u => Math.abs(u) > Math.min(Math.abs(a), Math.abs(b)) && Math.abs(u) < Math.max(Math.abs(a), Math.abs(b)))
    const top = signed ? board.z[1] + over : lintel[1] + plain, colour = tone(deck.stand), across = path(deck, a, b, back[0] + 0.05, back[1])
    pipe(mesh, across, top, thick, colour); stakes(mesh, across, gap, [lintel[1], top], wide, colour)
    for (const u of [a - 0.06, b + 0.06]) { const line = [point(deck, u, ...front), point(deck, u, ...back)]; pipe(mesh, line, high, thick, colour); for (const k of [0, 0.5, 1]) { const row = Math.floor(k * rows + 0.01), p = point(deck, u, mix(front[0], back[0], k) + 0.04, deck.line(deck.rows[0] + row).floor); stake(mesh, p, [0, mix(front[1], back[1], k) + high - p[2]], wide, colour) } }
  }
}

function chest(mesh, deck, [u, s, z], [wide, deep, high], colour, kind = KIND.plain) {
  const o = point(deck, u, s, z), k = perMetre(deck, u - 0.2, u + 0.2, s), way = heading(point(deck, u - k / 2, s, z), point(deck, u + k / 2, s, z)); mesh.box(o, way.map(v => v * wide / 2), [-way[1] * deep / 2, way[0] * deep / 2, 0], [0, 0, high / 2], colour, kind)
}
const pale = albedo(0xe4e6e5), dim = albedo(0x17181a)
function lipLamps({ mesh }) {
  const { behind, z, wide, deep, high, arm: [slim, tall], u: places } = S.lamps.lip, rim = 0.07
  for (const [name, us] of Object.entries(places)) {
    const deck = deckFor(name), s = lipOf(deck) + behind, low = z[deck.stand] ?? z.other, top = low + high
    for (const u of us) { chest(mesh, deck, [u, s, top + tall / 2], [slim, 0.08, tall], pale); chest(mesh, deck, [u, s, top - rim / 2], [wide, deep, rim], pale); chest(mesh, deck, [u, s, low + (high - rim) / 2], [wide * 0.9, deep * 0.9, high - rim], dim) }
  }
}
function footLamps({ mesh }) { const { z, size, deep, u: places } = S.lamps.foot; for (const [name, us] of Object.entries(places)) { const deck = deckFor(name); for (const u of us) chest(mesh, deck, [u, lipOf(deck) - deep / 2, z], [size, deep, size], pale) } }
function projectors({ mesh }) {
  const { u: places, z: [low, high], wide } = S.projector, deck = deckOf('back', '2F前'), s = lipOf(deck), grey = albedo(0x9aa0a0), middle = (low + high) / 2
  for (const u of places) {
    chest(mesh, deck, [u, s - 0.08, middle], [wide, 0.06, high - low], grey); chest(mesh, deck, [u, s - 0.45, low + 0.05], [wide * 1.15, 0.7, 0.07], pale); chest(mesh, deck, [u + Math.sign(u) * 0.2, s - 0.42, low + 0.6], [0.7, 0.5, 0.75], dim)
    stick(mesh, point(deck, u - Math.sign(u) * 0.9, s - 0.5, high - 0.35), point(deck, u + Math.sign(u) * 1.1, s - 0.45, high + 0.15), 0.12, pale)
  }
}

export const looks = Object.fromEntries(Object.entries(light).map(([name, hex]) => [name, [albedo(hex), KIND.plain]]))
export const pieces = {
  rail_row_main: rowRails(MB), rail_row_side: rowRails(NS), seat_rail_sign: tags,
  rail_aisle_side: aisleRails(NS, '2F後', S.aisle.first, true), rail_aisle_4f: aisleRails(MB, '4F', 0, false), seat_row_mark: rowMarks,
  rail_front_main: frontRails, rail_front_side: sideRails, rail_front_side_gate: sideGates, rail_front_side_step: gateSteps, rail_aisle_post: aislePosts, rail_walk_1f: walkRails, rail_back_1f: backRails, rail_pitch_exit: exitRails, wall_side_rail: ledgeRails, room_concourse_rail: concourseRails,
  rail_upper_front: tierRails, rail_wall: wallRails, rail_gate_stair: stairRails, rail_gate_top: cutRails,
  wall_lip_lamps: lipLamps, wall_mid_lamps: footLamps, wall_tier_projector: projectors
}
export const kinds = `if (kind == ${TAG}) {
  float row = floor(u.x * .5), x = (u.x - row * 2.) * 10., w = floor(u.y * .5), y = u.y - w * 2., near = floor(w / 1024.), cell = clamp(floor(x), 0., 9.);
  float glyph = cell < 2. ? rails_digit(row, 1. - cell) : cell < 3. ? -1. : cell < 6. ? rails_digit(near, 5. - cell) : cell < 7. ? ${GLYPHS.indexOf('-')}. : rails_digit(w - near * 1024., 9. - cell);
  float ink = glyph < 0. ? 0. : textureGrad(uPrint, vec2((glyph + .04 + .92 * (x - cell)) / GLYPHS, y), vec2(ux.x * 10. / GLYPHS, ux.y), vec2(uy.x * 10. / GLYPHS, uy.y)).r;
  c = mix(c, dot(c, vec3(.33)) > .06 ? vec3(.03) : vec3(.3), ink * step(0., y) * (1. - smoothstep(6., 14., far)));
}`
export const head = `float rails_digit(float v, float place) { return mod(floor(v / pow(10., place) + .001), 10.); }`
