import { aisleHalf, blocks, d, edgeOf, lap, metresAt, ring, stadium } from './geometry.js'
import { at, coarse, facets, mix, pen, sAt, shift, straight } from './pen.js'
import { lowerFloor, lowerRuns, lowerStep, notch, slot, split, start, step, strip, turned } from './steps.js'
import { cuts, insides } from './wings.js'
import { roomRange, roomSteps } from './rooms-main.js'
import { pairs } from '../../src/pen.js'

const { bay, wheel, centre, aisles: lines, front_wall: W } = stadium, [inner0, inner1] = wheel.inner, [side0, side1] = wheel.sides
export const lastStep = 29
const bayCut = notch(bay.line), cornerGaps = insides.map(line => notch(line))
// 隅の切り欠きの奥の端。鏡写しの隅では計算の誤差だけ違うので、幅が 0 の帯を作らないよう、1 mm 以内の物は1つにまとめる。
const cornerEnds = cornerGaps.map(g => g.to).sort((a, b) => a - b).filter((far, i, all) => !i || far - all[i - 1] > 1e-3)
export const frontGaps = [...cornerGaps, bayCut], wallGaps = [...cuts.walls.map(line => notch(line)), bayCut]

const areas = ['M', 'S', 'B', 'N'].map(name => lines[name])
export const lowerLanes = areas.flatMap((list, i) => list.slice(0, -1).map((s, k) => ({ s: turned(s), ...strip(s, k ? aisleHalf(1) : d.border_stairs, -9, 99), area: 'MSBN'[i], border: !k })))
const inCentre = s => s > inner0 + 0.1 && s < inner1 - 0.1
const rowOf = (lane, k) => k - (lane.area === 'M' && k > 11 ? 1 : 0)

const floorEdge = edgeOf(1, 11), sideBack = edgeOf(1, 16), sideWall = edgeOf(1, 15), innerBack = edgeOf(1, 13)
const rowFourteen = blocks.filter(b => b.tier === 1 && b.area === 'M' && b.rows.includes(14)).map(b => ({ low: Math.max(b.low, side0), high: Math.min(b.high, side1) })).filter(b => b.high > b.low)
// 車いす席の床の、縦の通路と通路の間の区画。両端は、床の終わりの壁まで。marks は、床の印の並び（1 と 2 は狭い区画で、北と南で左右が逆。3 は広い区画。0 は印が無い）。
const laneLines = lines.M.filter(s => s > side0 && s < side1).sort((a, b) => a - b)
export const bays = pairs([side0, ...laneLines, side1]).map(([a, b]) => {
  const ends = [a, b].map(s => laneLines.includes(s)), centre = a > inner0 - 0.1 && b < inner1 + 0.1, long = metresAt(b, floorEdge) - metresAt(a, floorEdge)
  return { a, b, ends, centre, marks: centre || !ends[0] || !ends[1] ? 0 : long > 7.4 ? 3 : a < lap * 0.75 ? 2 : 1 }
})
const tunnels = wheel.tunnels.map(([low, high, back]) => slot(low, high, sideWall, back))
const { wheel_back: rail, post } = stadium.shell.rails
export const wheelRows = rowFourteen.map(({ low, high }) => [low, high])
export const wheelLedges = bays.filter(bay => !bay.centre && !wheelRows.some(([a, b]) => Math.abs(a - bay.a) < .05 && Math.abs(b - bay.b) < .05)).flatMap(({ a, b, ends }) => {
  const from = { s: shift(a, ends[0] ? rail.half + .05 : .1, rail.fifteen.far), lane: ends[0] }, to = { s: shift(b, ends[1] ? -rail.half - .05 : -.1, rail.fifteen.far), lane: ends[1] }, hole = wheel.tunnels.find(([p, q]) => p > a && q < b)
  return hole ? [{ from, to: { s: hole[0] - .2 } }, { from: { s: hole[1] + .2 }, to }] : [{ from, to }]
}).filter(({ from, to }) => to.s - from.s > .5)
export const ledgeHeight = .1, landingEdge = rail.landing.far - post.plate[2], landingLeg = .33

const along = x => sAt(x, centre.far), groups = [...centre.desks, ...centre.purple, ...centre.pairs].map(([x0, x1, from, to]) => ({ low: along(x0), high: along(x1), from, to })).sort((a, b) => a.low - b.low)
const centreLanes = groups.slice(1).map((g, i) => [groups[i].high, g.low]).filter(([a, b]) => b - a > 0.45).map(([a, b]) => ({ s: (a + b) / 2, ...strip((a + b) / 2, Math.min(b - a, 1) / 2 - 0.05, innerBack, 22.3), area: 'M' }))
export const centreMouths = centre.mouths.map(([x0, x1, front, back, top]) => ({ low: along(x0), high: along(x1), front, back, top }))
const mouthGaps = centreMouths.map(m => slot(m.low - 0.06, m.high + 0.06, m.front, m.back))

const names = ['lower_steps', 'lower_aisles']
export function buildLower(add, fine = true) {
  const draw = pen(add)
  for (const part of [treads, wheelFloor, frontWall, bayWall, rearDeck, centreParts]) part(draw, fine)
}

function treads(full, fine) {
  const draw = coarse(full, fine)
  const shape = (lane, k) => ({ n: 1, tread: 0.28, fine, row: rowOf(lane, k) }), run = (k, gaps, lanes, range) => {
    const [front, back] = lowerStep(k), z = lowerFloor(k), cuts = [front, ...cornerEnds.filter(f => f > front + 1e-3 && f < back - 1e-3), back]
    for (let i = 1; i < cuts.length; i++) for (const piece of split([cuts[i - 1], cuts[i]], gaps, lanes, range)) {
      const behind = i < cuts.length - 1 ? z : k === 10 && piece.lane && piece.lane.s > side0 && piece.lane.s < side1 ? wheel.floor : lowerFloor(k + 1)
      step(draw, names, [piece], [cuts[i - 1], cuts[i]], [i > 1 ? z : lowerFloor(k - 1), z, behind], { ...shape(piece.lane ?? {}, k), nose: i === 1, runs: lowerRuns(k) })
    }
  }
  const box = slot(...roomRange, edgeOf(1, 25), 99), pit = slot(side0, side1, floorEdge, sideBack)
  const lanes = lowerLanes.filter(l => !inCentre(l.s))
  for (let k = 1; k <= lastStep; k++) run(k, [...frontGaps, pit, box, ...tunnels, ...mouthGaps], k < 11 ? lowerLanes : [...lanes, ...centreLanes])
  for (let k = 13; k < 16; k++) run(k, mouthGaps, centreLanes, [inner0, inner1])
  for (const { low, high } of rowFourteen) run(15, [], lowerLanes, [low, high])
  for (const range of roomSteps) for (const k of [30, 31]) run(k, lanes, [], range)
  for (const lane of lowerLanes) if (!(lane.s > lines.M[17] + 0.1 && lane.s < lines.M[7] - 0.1)) for (const k of [30, 31]) { const far = lowerStep(k); for (const piece of split(far, [], [lane], [lane.at(far[0])[0], lane.at(far[0])[1]])) if (piece.lane) step(draw, ['lower_back_gates', 'lower_back_gates'], [piece], far, [lowerFloor(k - 1), lowerFloor(k), k === 31 ? d.concourse_floor : lowerFloor(k + 1)], shape(lane, k)) }
  const wallIn = frontLine[0][0] - 0.08
  for (const { low, high } of split([wallIn, d.lower_edge], frontGaps)) draw.sheet('lower_front_walk', wallIn, d.lower_front_floor, [low[0], high[0]], d.lower_edge, d.lower_front_floor, [low[1], high[1]])
}

function wheelFloor(draw) {
  const { band, fin, quad } = draw, z = wheel.floor, top = lowerFloor(16), face = 'main_wheel_back_wall', half = aisleHalf(1)
  const marked = (name, [f0, f1], level, from, to, kind) => {
    const far = (f0 + f1) / 2, middle = (metresAt(from, far) + metresAt(to, far)) / 2, on = (s, f) => ({ ...at(s, f, level), u: kind * 20 + metresAt(s, far) - middle, v: metresAt(to, far) - middle })
    for (const [p, q] of pairs(facets(from, to))) quad(name, on(p, f0), on(q, f0), on(q, f1), on(p, f1))
  }
  // 手すりの芯は壁より24cmほど前にある。踊り場の前縁と、両脇の段の縁を、支柱の足もとまで出す。
  const ledge = (from, to, front, back, level, landing = false) => {
    const name = 'main_wheel_landing:edge', low = level - ledgeHeight
    // 奥はスタンドの円弧に沿い、手前は手すりと同じく両端を直線で結ぶ。
    const a = ring(from, front), b = ring(to, front)
    const rim = (s, z, t = (s - from) / (to - from)) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z, u: metresAt(s, back) })
    quad(name, rim(from, low), rim(to, low), rim(to, level), rim(from, level))
    for (const [p, q] of pairs(facets(from, to))) {
      quad(name, at(p, back, low), at(q, back, low), rim(q, low), rim(p, low))
      if (!landing) quad(name, rim(p, level), rim(q, level), at(q, back, level), at(p, back, level))
    }
    for (const s of [from, to]) fin(name, s, front, [low, level], back, [low, level])
  }
  for (const [a, b] of wheelRows) {
    const trim = (s, way) => shift(s, way * (wheel.landings.some(([end]) => Math.abs(s - end) < .05) ? rail.half + .05 : .1), rail.fourteen.far)
    ledge(trim(a, 1), trim(b, -1), rail.fourteen.far - post.plate[2], sideWall, lowerFloor(15))
  }
  for (const { from, to } of wheelLedges) ledge(from.s, to.s, rail.fifteen.far - post.plate[2], sideBack, top)
  for (const { a, b, marks } of bays) { marked('main_wheel_floor', [floorEdge, innerBack], z, a, b, marks); band('main_wheel_floor', floorEdge, lowerFloor(10), floorEdge, z, a, b) }
  for (const s of [side0, side1]) fin(face, s, floorEdge, [z, 5.2], sideWall, [z, 5.92])
  band(face, innerBack, z, innerBack, lowerFloor(13), inner0, inner1)
  for (const [from, to] of [[side0, inner0], [inner1, side1]]) {
    band('main_wheel_floor', innerBack - 0.04, z, sideWall, z, from, to)
    const walls = [...tunnels, ...rowFourteen.map(b => slot(b.low, b.high, sideWall - 1, sideBack + 1))]
    for (const { low, high } of split([sideWall, sideBack], walls, [], [from, to])) { draw.sheet('main_wheel_floor', sideWall, z, [low[0], high[0]], sideBack, z, [low[1], high[1]]); band(face, sideBack, z, sideBack, top, low[1], high[1]) }
  }
  for (const { low, high } of rowFourteen) { band(face, sideWall, z, sideWall, lowerFloor(15), low, high); for (const s of [low, high]) fin(face, s, sideWall, [z, lowerFloor(15)], sideBack, [z, lowerFloor(15)]) }
  for (const s of [inner0, inner1]) fin(face, s, innerBack, [z, 5.6], sideBack, [z, 6.2])
  const treadsDown = 5, rise = (top - z) / (treadsDown + 1), [f0, f1] = [sideWall, sideBack]
  for (const [s, way] of wheel.landings) {
    const near = shift(s, -way * half, f0), far = shift(s, way * half, f0), [a, b] = [Math.min(near, far), Math.max(near, far)]
    ledge(a, b, landingEdge, f0, top, true)
    marked('main_wheel_landing', [landingEdge, f1], top, a, b, 4); band('main_wheel_landing', f0, z, f0, top, a, b); fin('main_wheel_landing', near, f0, [z, top], f1, [z, top])
    for (let i = 0; i < treadsDown; i++) {
      const [p, q] = [i, i + 1].map(k => shift(far, way * 0.28 * k, f0)), level = top - rise * (i + 1), [u, v] = way > 0 ? [p, q] : [q, p]
      band('main_wheel_stairs', f0, level, f1, level, u, v); band('main_wheel_stairs', f0, z, f0, level, u, v); fin('main_wheel_stairs', p, f0, [level, level + rise], f1, [level, level + rise])
    }
    fin('main_wheel_stairs', shift(far, way * 0.28 * treadsDown, f0), f0, [z, z + rise], f1, [z, z + rise])
  }
  for (const [low, high, back] of wheel.tunnels) {
    const name = 'main_wheel_tunnel', lid = z + 2.15, roof = lowerFloor(20) + 0.75
    band(name, sideWall, z, back + 5, z, low, high); band(name, back, lid, back, roof, low, high); band(name, back, roof, back + 0.2, roof, low, high); band(name, back, lid, back + 5, lid, low, high); band(name + ':deep', back + 5, z, back + 5, lid, low, high)
    for (const s of [low, high]) { fin(name, s, sideWall, [z, top + 0.6], back, [z, roof]); fin(name + ':deep', s, back, [z, lid], back + 5, [z, lid]) }
    for (const s of [low - 0.12, high + 0.12]) { fin(name, s, sideWall, [z, top + 0.6], back, [z, roof]); const t = s < low ? low : high; quad(name, at(s, sideWall, top + 0.6), at(t, sideWall, top + 0.6), at(t, back, roof), at(s, back, roof)); band(name, sideWall, z, sideWall, top + 0.6, Math.min(s, t), Math.max(s, t)) }
  }
}

const lean = d.lower_wall_top - W.rim, hem = d.lower_wall_top - W.lip
const frontLine = [[W.foot, d.lower_front_floor, 'lower_front_wall:in'], [W.inner - 0.03, W.lip, 'lower_front_wall:in'], [W.inner + 0.01, W.lip, 'lower_front_wall'], [W.inner, d.lower_wall_top, 'lower_front_wall:cap'], [W.outer, W.rim, 'lower_front_wall:face'], [W.outer, 0.45, 'lower_front_wall:gap'], [W.base, 0.45, 'lower_front_wall:gap'], [W.base, 0]]
function frontWall({ sheet }) {
  for (let i = 1; i < frontLine.length; i++) {
    const [[far0, z0, name], [far1, z1]] = [frontLine[i - 1], frontLine[i]], back = far0 > far1 ? [far1, far0] : [far0, far1]
    for (const { low, high } of split(back.map(f => f + 1e-3), wallGaps)) { const [p, q] = [[low[0], high[0]], [low[1], high[1]]], [a, b] = far0 > far1 ? [q, p] : [p, q]; sheet(name, far0, z0, a, far1, z1, b, straight) }
  }
}

function bayWall({ band, quad, sheet }) {
  const { front, rail, top, under, floor, line, outer, level } = bay, name = 'main_centre_front_wall', six = edgeOf(1, 6)
  const spot = ([s, far], z) => at(s, far, z), along = (p, q, k) => p.map((v, i) => mix(v, q[i], k))
  band(name, front, under, front, top, outer[1][0], outer[2][0]); sheet(name + ':cap', front, top, [outer[1][0], outer[2][0]], rail, top + lean, [line[2][0], line[5][0]])
  sheet('lower_front_walk', rail, floor, [line[2][0], line[5][0]], six, floor, [line[3][0], line[4][0]])
  const inner = (p, q, z0, z1) => { quad(name + ':in', spot(p, 1), spot(q, 1), spot(q, z1 - hem), spot(p, z0 - hem)); quad(name, spot(p, z0 - hem), spot(q, z1 - hem), spot(q, z1), spot(p, z0)) }
  band(name + ':in', rail, floor, rail, top + lean, line[2][0], line[5][0])
  for (const [near, far, end, p, q] of [[line[1], line[2], line[3], outer[0], outer[1]], [line[6], line[5], line[4], outer[3], outer[2]]]) {
    for (const [k0, k1, z0, z1] of [[0, level, W.rim, W.rim], [level, 1, W.rim, top]]) {
      const [a, b] = [along(p, q, k0), along(p, q, k1)], [c, e] = [along(near, far, k0), along(near, far, k1)]
      quad(name, spot(a, 0), spot(b, 0), spot(b, z1), spot(a, z0)); quad(name + ':cap', spot(a, z0), spot(b, z1), spot(e, z1 + lean), spot(c, z0 + lean)); inner(c, e, z0 + lean, z1 + lean)
    }
    quad(name, spot(q, 0), spot(far, 0), spot(far, under), spot(q, under))
    const [a, b] = [rail, edgeOf(1, 5)].map(f => along(far, end, (f - rail) / (six - rail))), low = lowerFloor(4); quad(name + ':in', spot(a, low), spot(b, low), spot(b, floor), spot(a, floor))
  }
}

export const deckBlocks = blocks.filter(b => b.tier === 1 && !(b.area === 'M' && b.first > 121 && b.first < 341)).map(b => ({ block: b, low: turned(b.low), high: turned(b.low) + b.high - b.low, ends: [b.lowGap, b.highGap].map(gap => Math.max(gap, 0.5)) }))
export const deckFront = 25.88, deckBack = 27.6
function rearDeck({ band, fin }) {
  const name = 'wheel_deck', floor = d.concourse_floor, [under, over] = [10.7, 11.2], rear = edgeOf(1, lastStep + 1)
  for (const { low, high, ends } of deckBlocks) {
    const a = shift(low, ends[0], deckFront), b = shift(high, -ends[1], deckFront)
    band(name + ':under', rear, lowerFloor(lastStep), rear, under, a, b); band(name + ':board', rear, under, rear, over, a, b); band(name + ':board', rear, over, rear + 0.06, over, a, b); band(name + ':board', rear + 0.06, over, rear + 0.06, floor, a, b); band(name, rear + 0.06, floor, deckBack, floor, a, b)
    for (const s of [a, b]) { fin(name + ':under', s, rear, [lowerFloor(lastStep), under], deckBack, [lowerFloor(lastStep), under]); fin(name + ':board', s, rear, [under, over], rear + 0.06, [under, over]); fin(name + ':board', s, rear + 0.06, [under, floor], deckBack, [under, floor]) }
  }
}

export const dividers = centre.dividers.map(along)
function centreParts({ band, fin, quad, block }) {
  for (const { low, high, front, back, top } of centreMouths) {
    const name = 'main_centre_mouths', z = wheel.floor, lid = z + 0.95, near = lowerFloor(13) + 0.75, steps = 12, foot = back + steps * 0.28, sunk = z - steps * 0.17
    band(name, innerBack, z, back, z, low, high); band(name + ':back', back - 0.04, lid, back - 0.04, top, low, high); band(name + ':cap', back - 0.04, top, back + 0.2, top, low, high)
    for (let k = 0; k < steps; k++) { const f0 = back + k * 0.28, z0 = z - (k + 1) * 0.17; band(name + ':deep', f0, z0 + 0.17, f0, z0, low, high); band(name + ':deep', f0, z0, f0 + 0.28, z0, low, high) }
    band(name + ':deep', back - 0.04, lid, foot, sunk + 2.2, low, high); band(name + ':deep', foot, sunk, foot, sunk + 2.2, low, high)
    for (const [s, way] of [[low, -1], [high, 1]]) {
      const t = s + way * 0.12, [a, b] = [Math.min(s, t), Math.max(s, t)]
      fin(name, s, front, [z, near], back, [z, top]); fin(name, t, front, [z, near], back, [z, top]); fin(name + ':deep', s, back, [z, lid], foot, [sunk, sunk + 2.2]); quad(name + ':cap', at(s, front, near), at(t, front, near), at(t, back, top), at(s, back, top)); band(name, front, z, front, near, a, b)
    }
  }
  for (const s of dividers) { const name = 'main_centre_dividers', [a, b] = [s - 0.07, s + 0.07], [f0, f1] = [edgeOf(1, 13), edgeOf(1, 24)], [z0, z1] = [lowerFloor(13), lowerFloor(24)]; for (const t of [a, b]) fin(name, t, f0, [z0 - 0.3, z0 + 0.8], f1, [z1 - 0.3, z1 + 0.8]); quad(name + ':cap', at(a, f0, z0 + 0.8), at(b, f0, z0 + 0.8), at(b, f1, z1 + 0.8), at(a, f1, z1 + 0.8)); band(name, f0, z0 - 0.3, f0, z0 + 0.8, a, b) }
  block('main_centre_low_wall', centre.low_wall.map(along), [edgeOf(1, 23) + 0.45, stadium.shell.rooms.lower_rooms.front - 0.02], [lowerFloor(22), 9.1], false)
}
