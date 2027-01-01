import { alongRing, bearingOf, decks, ring, rowDistance, rowFloor, stadium, turn } from './geometry.js'

const { gates, pitch_gates: mouth, upper_edge: edge, voids, stairs, shell, plan } = stadium
export const mix = (a, b, k) => a + (b - a) * k, at = (b, s, z) => ({ ...ring(b, s), z }), shift = (b, metres, s) => bearingOf(alongRing(b, s) + metres, s)
const clamp = (v, low, high) => Math.max(low, Math.min(high, v))
export const follow = (nodes, x) => { const i = clamp(nodes.findIndex(([v]) => v >= x), 1, nodes.length - 1), [a, b] = x > nodes.at(-1)[0] ? [nodes.at(-1), nodes.at(-1)] : [nodes[i - 1], nodes[i]]; return a[0] === b[0] ? b[1] : mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)) }

// 左右を返す。メインは 270 度、バックは 90 度、南北は 180 度と 0 度の線で折り返す。
export const flip = { main: b => 540 - b, back: b => 180 - b }, both = (pairs, way) => pairs.flatMap(([a, b]) => [[a, b], [way(b), way(a)]])
// 南北の軸からの角度の範囲を、4つの隅に置く。
export const fourCorners = (a, b) => [[180 + a, 180 + b], [360 - b, 360 - a], [a, b], [180 - b, 180 - a]]

const offsets = [plan.middle, plan.corner, plan.side].reduce((all, { facet, facets }) => [...all, ...Array.from({ length: facets }, (_, i) => all.at(-1) + (i + 1) * facet)], [0])
// 小さい順の並びから、low と high の間の値を抜き出す。
const within = (list, low, high) => { let i = 0, j = list.length; while (i < j) { const m = i + j >> 1; if (list[m] > low) j = m; else i = m + 1 } for (j = i; list[j] < high;) j++; return i === j ? [] : list.slice(i, j) }, laps = list => [-360, 0, 360].flatMap(lap => list.map(b => b + lap)).sort((a, b) => a - b)
const joints = laps([...new Set([90, 270].flatMap(axis => offsets.flatMap(q => [axis + q, axis - q])).map(b => turn(b).toFixed(6)))].map(Number))
export const facets = (from, to) => [from, ...within(joints, from + 0.02, to - 0.02), to]

export const pen = add => {
  const quad = (name, a, b, c, e) => add(name, [a, b, c, e])
  function sheet(name, s0, z0, [a0, c0], s1, z1, [a1, c1]) {
    const list = facets(Math.min(a0, a1), Math.max(c0, c1))
    for (let i = 1; i < list.length; i++) {
      const [f, g] = [list[i - 1], list[i]], [a, b, c, e] = [clamp(f, a0, c0), clamp(g, a0, c0), clamp(g, a1, c1), clamp(f, a1, c1)]
      if (b - a + c - e > 1e-4) quad(name, at(a, s0, z0), at(b, s0, z0), at(c, s1, z1), at(e, s1, z1))
    }
  }
  const band = (name, s0, z0, s1, z1, from, to) => sheet(name, s0, z0, [from, to], s1, z1, [from, to])
  const fin = (name, bearing, s0, [low0, high0], s1, [low1, high1]) => quad(name, at(bearing, s0, low0), at(bearing, s1, low1), at(bearing, s1, high1), at(bearing, s0, high0))
  const plate = (name, points, move) => quad(name, ...points.map(([x, y, z]) => move(x, y, z)))
  return {
    quad, sheet, band, fin,
    // 客席の輪に沿った箱。
    block(name, [from, to], [s0, s1], [low, high]) { band(name, s0, low, s0, high, from, to); band(name, s1, low, s1, high, from, to); band(name, s0, high, s1, high, from, to); band(name, s0, low, s1, low, from, to); for (const b of [from, to]) fin(name, b, s0, [low, high], s1, [low, high]) },
    // まっすぐな箱。move で、置く場所へ移す。
    box(name, [x0, x1], [y0, y1], [z0, z1], move = (x, y, z) => ({ x, y, z })) {
      for (const x of [x0, x1]) plate(name, [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], move)
      for (const y of [y0, y1]) plate(name, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], move)
      for (const z of [z0, z1]) plate(name, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], move)
    }
  }
}

// 出入口。low と high は、両脇の壁の外側の面の向き。
const kindOf = code => gates.kinds[code[0] + '00'], standOf = code => ({ 2: +code < 207 ? 'main' : +code < 213 ? 'north' : +code < 219 ? 'back' : 'south', 3: +code < 307 ? 'main' : 'back', 5: +code < 505 ? 'main' : 'back', 6: +code < 603 ? 'main' : 'back' })[code[0]]
export const mouths = gates.items.map(({ code, at: outer, to = outer, start, face }) => {
  const kind = kindOf(code), along = s => clamp((s - kind.start) / (kind.back - kind.start), -0.4, 1), edgeAt = i => s => mix(outer[i], to[i], along(s))
  return { code, stand: standOf(code), upper: code[0] > '3', ...kind, face: face ?? kind.face, starts: start ?? [kind.start, kind.start], low: edgeAt(0), high: edgeAt(1), topAt: s => mix(kind.side[0], kind.side[1], along(s)) }
})
export const pitchMouths = [b => b, flip.main].map(way => {
  const sides = [mouth.low, mouth.high].map(nodes => nodes.map(([s, b]) => [s, way(b)])), [low, high] = sides[0][0][1] < sides[1][0][1] ? sides : sides.reverse()
  return { nodes: [low, high], low: s => follow(low, s), high: s => follow(high, s), topAt: s => follow(mouth.top, s) }
})

// 席の段の無い所。向きの範囲を、1列目からの距離 s ごとに返す。
const edges = { main_upper: edge.main, back_upper: edge.back }
export const edgeAt = (deck, s) => follow(edges[deck].map(([b, at]) => [at, b]), s)
const always = ([a, b]) => [() => a, () => b]
function openings(deck) {
  const gap = ([low, high], from, to, wall = false) => ({ low, high, from, to, wall }), side = deck.split('_')[0]
  const plain = voids.plain.filter(([level]) => level === deck || level === 'lower' && !edges[deck]).flatMap(([, from, to, ranges]) => ranges.map(pair => gap(always(pair), from, to)))
  const doors = mouths.filter(m => m.upper ? m.stand === side && edges[deck] : !edges[deck]).map(m => gap([m.low, m.high], Math.min(...m.starts), m.back, true))
  if (edges[deck]) return [...plain, ...doors, { ...gap([s => flip[side](edgeAt(deck, s + 0.12)), s => edgeAt(deck, s + 0.12) + 360], 0, 99), square: true }]
  const { corner, vip } = voids, inner = s => follow(corner.low, s)
  return [
    ...plain, ...doors,
    ...pitchMouths.map(m => gap([s => shift(m.low(s), -mouth.wall, s), s => shift(m.high(s), mouth.wall, s)], -1, mouth.beam.s[1] + 0.1, true)),
    ...[[1, 180], [-1, 360], [1, 0], [-1, 180]].map(([way, axis]) => { const pair = [s => axis + way * inner(s), () => axis + way * corner.high]; return gap(way > 0 ? pair : pair.reverse(), ...corner.s) }),
    gap([s => follow(vip.low, s), s => flip.main(follow(vip.low, s))], ...vip.s)
  ]
}

// 列ごとの、席の段と縦の通路。from と to は、段の前の端と奥の端での向き。席の無い広い所は、後ろの列の通路の続きを通す。
const ahead = 0.52, behind = 0.33, aisleWidth = 2.6, inside = (b, [from, to], slack = 0.01) => [-360, 0, 360].some(lap => b + lap > from - slack && b + lap < to + slack)
export const terraces = [['back_lower', 'south_lower', 'main_lower', 'north_lower'], ['main_upper'], ['back_upper']].map(group => {
  const [deck] = group, gaps = openings(deck), numbers = [...new Set(group.flatMap(d => [...decks[d].keys()]))].sort((a, b) => a - b)
  const lines = numbers.map(row => ({ row, s: rowDistance(deck, row), z: rowFloor(deck, row) }))
  lines.forEach((line, i) => { const before = lines[i - 1]; line.front = before && line.s - before.s < 1.3 ? before.s + behind : line.s - ahead; line.back = line.s + behind })
  for (const line of lines.toReversed()) line.cells = cellsOf(group.flatMap(d => decks[d].get(line.row) ?? []).sort((a, b) => a.from - b.from), line, gaps, lines[lines.indexOf(line) + 1]?.cells ?? [])
  return { deck, upper: !!edges[deck], lines }
})
function cellsOf(runs, { s, front, back }, gaps, after) {
  const cells = [], here = gaps.filter(g => front >= g.from - 0.35 && back <= g.to + 0.15), put = (kind, from, to) => { const lap = from[0] >= 360 ? 360 : 0; cells.push({ kind, from: from.map(b => b - lap), to: to.map(b => b - lap) }) }
  const width = (from, to) => (alongRing(to[0], s) + alongRing(to[1], s) - alongRing(from[0], s) - alongRing(from[1], s)) / 2
  runs.forEach((run, i) => {
    const [low, high] = [run.left, runs[i + 1]?.right ?? runs[0].right + 360], hold = b => clamp(b, low, high); put('seats', [run.right, run.right], [run.left, run.left])
    const cuts = here.flatMap(g => [-360, 0, 360].map(lap => { const reach = g.square ? [front, front] : [front, back]; return { low: reach.map(v => hold(g.low(v) + lap)), high: reach.map(v => hold(g.high(v) + lap)) } })).filter(c => c.high[0] - c.low[0] + c.high[1] - c.low[1] > 0.02).sort((a, b) => a.low[0] - b.low[0])
    let start = [low, low]
    for (const cut of [...cuts, { low: [high, high], high: [high, high] }]) {
      const wide = width(start, cut.low), lanes = wide > aisleWidth ? [-360, 0, 360].flatMap(lap => after.filter(c => c.kind === 'aisle').map(c => [c.from[0] + lap, c.to[0] + lap])).filter(([a, b]) => a > start[0] - 0.02 && b < cut.low[0] + 0.02).sort((a, b) => a[0] - b[0]) : []
      if (wide > 0.01 && !lanes.length) put(wide < 0.5 || wide > aisleWidth ? 'bare' : 'aisle', start, cut.low)
      for (const [k, [a, b]] of lanes.entries()) { const from = k ? [lanes[k - 1][1], lanes[k - 1][1]] : start; if (width(from, [a, a]) > 0.01) put('bare', from, [a, a]); put('aisle', [a, a], [b, b]); if (k === lanes.length - 1 && width([b, b], cut.low) > 0.01) put('bare', [b, b], cut.low) }
      start = cut.high.map((b, k) => Math.max(b, start[k]))
    }
  })
  return cells
}
const cellAt = (line, b) => line?.cells.find(({ from, to }) => inside(b, [from[0], to[0]])), { loose } = shell
const crossAt = (level, b, near) => shell.cross.find(([l, , from, to, at]) => l === level && near(from, to) && at.some(range => inside(b, range)))
const floorAt = ({ deck }, line, b) => deck === 'main_upper' && line.row === loose.row && inside(b, loose.at) && cellAt(line, b)?.kind !== 'aisle' ? loose.z : line.z
const touching = (a, b) => a && b && Math.abs(a.back - b.front) < 0.05
// 列の前（way = -1）と後ろ（1）の縁を、となりの列か横の通路に付く所で分ける。row はとなりの列、walk は横の通路。
const borders = new Map()
function border({ upper, lines }, i, way) {
  const line = lines[i], key = `${upper} ${lines[0].z} ${i} ${way}`; if (borders.has(key)) return borders.get(key)
  const next = lines[i + way], beside = (way < 0 ? touching(next, line) : touching(line, next)) ? next : null, far = way < 0 ? 1 : 0, level = upper ? 'upper' : 'lower', near = way < 0 ? (_, end) => line.front > end - 3 && line.front < end + 0.1 : start => Math.abs(start - line.back) < 0.1
  // となりの列の段が続く範囲。切れ目だけを残す。
  const covered = (beside?.cells ?? []).map(c => [c.from[far], c.to[far]]).sort((a, b) => a[0] - b[0]).reduce((all, [a, b]) => { const last = all.at(-1); if (last && a - last[1] < 0.01) last[1] = Math.max(last[1], b); else all.push([a, b]); return all }, []), walks = shell.cross.filter(([l, , from, to]) => l === level && near(from, to))
  const made = { beside, covered, marks: laps([...covered.flat(), ...walks.flatMap(w => w[4].flat())]), walkAt: b => walks.find(w => w[4].some(range => inside(b, range))) }
  borders.set(key, made); return made
}
function along(stand, i, cell, way) {
  const { beside, covered, marks, walkAt } = border(stand, i, way), k = way < 0 ? 0 : 1, [a, b] = [cell.from[k], cell.to[k]], list = [a, ...within(marks, a + 0.01, b - 0.01), b]
  return list.slice(1).map((to, j) => { const from = list[j], middle = (from + to) / 2, row = covered.some(range => inside(middle, range)) && beside; return { from, to, middle, row, walk: !row && walkAt(middle) } }).reduce((all, p) => { const last = all.at(-1); if (last && last.row === p.row && last.walk === p.walk) last.to = p.to; else all.push(p); return all }, [])
}

// fine でないとき（軽い3D）は、縦の通路の踏み段を省き、列ごとの段だけにする。
export function buildStands(add, fine) {
  const draw = pen(add)
  for (const part of [treads, rowEnds, frontWall, crossWalks, wallStairs, exits, pitchExits, press, upperFront, upperRear, lowerRear]) part(draw, fine)
}

const stepAt = { lower: [0, 0.585], upper: [0, 0.32, 0.585] }, highWall = 1
function treads({ sheet, fin }, fine) {
  for (const stand of terraces) stand.lines.forEach((line, i) => {
    const level = stand.upper ? 'upper' : 'lower', { front, back, cells } = line
    for (const cell of cells) {
      const { kind, from, to } = cell, middle = (from[0] + to[0]) / 2, z = floorAt(stand, line, middle), name = kind === 'aisle' ? 'step' : 'riser', before = along(stand, i, cell, -1), after = along(stand, i, cell, 1), next = after.map(p => p.row?.z ?? p.walk?.[1]).find(v => v)
      const drop = (top, own) => before.forEach(p => { const low = p.row ? floorAt(stand, p.row, p.middle) : p.walk ? p.walk[1] : own; if (top - low > 0.001) sheet(name, front, low, [p.from, p.to], front, top, [p.from, p.to]) })
      const rise = low => after.forEach(p => p.walk && p.walk[1] - low > 0.001 && sheet(name, back, low, [p.from, p.to], p.walk[2], p.walk[1], [p.from, p.to]))
      if (kind !== 'aisle' || !next || !fine) { sheet(kind === 'aisle' ? 'step' : 'tread', front, z, [from[0], to[0]], back, z, [from[1], to[1]]); drop(z, z - 0.6); rise(z); continue }
      const walk = before.find(p => p.walk)?.walk, climbs = walk && z - walk[1] < highWall && !stairLanding(middle, level), parts = climbs && z - walk[1] > 0.5 ? [0, 0.29, 0.57] : stepAt[level], n = parts.length, cut = k => [mix(from[0], from[1], k), mix(to[0], to[1], k)]
      const heights = parts.map((_, k) => climbs ? mix(walk[1], next, (k + 1) / (n + 1)) : mix(z, next, k / n))
      drop(heights[0], z)
      parts.forEach((offset, k) => {
        const [k0, k1] = [offset, parts[k + 1] ?? back - front].map(v => v / (back - front))
        if (k) sheet('step', front + offset, heights[k - 1], cut(k0), front + offset, heights[k], cut(k0))
        sheet('step', front + offset, heights[k], cut(k0), mix(front, back, k1), heights[k], cut(k1))
        if (heights[k] - z > 0.001) for (const side of [0, 1]) fin('step', cut(k0)[side], front + offset, [z, heights[k]], mix(front, back, k1), [z, heights[k]])
      })
      rise(heights.at(-1))
      if (stand.deck === 'main_upper' && line.row >= loose.row - 1 && line.row <= loose.row && inside(middle, loose.at)) for (const b of [from[0], to[0]]) fin('step', b, front, [loose.z, heights[0]], back, [loose.z, heights.at(-1)])
    }
  })
  const row16 = terraces[1].lines.find(l => l.row === loose.row); for (const b of loose.at) fin('riser', b, row16.front, [loose.z, row16.z], row16.back, [loose.z, row16.z])
}
// 横の通路の脇で終わる列の、横の壁。
function rowEnds({ fin }) {
  for (const { deck, upper, lines } of terraces) for (const [level, from, to, ranges, floor] of voids.plain) if (floor !== null && (level === deck || level === 'lower' && !upper)) for (const { front, back, z, cells } of lines) {
    if (front >= from - 0.35 && back <= to + 0.15) ranges.flat().forEach((b, i) => { const open = cellAt({ cells }, b + (i % 2 ? 0.05 : -0.05))?.kind === 'aisle', top = z + (open ? 0 : shell.first_wall); if (top > floor) fin('wall', b, front - (open ? 0 : 0.15), [floor, top], back, [floor, top]) })
  }
}
export function chairs(add, width = 0.94) {
  for (const [deck, rows] of Object.entries(decks)) for (const [row, runs] of rows) {
    const s = rowDistance(deck, row), z = rowFloor(deck, row)
    for (const { first, count, from, to, chair } of runs) for (let i = 0; i < count; i++) {
      const b = count > 1 ? mix(from, to, i / (count - 1)) : from, [f, g] = [-1, 1].map(way => shift(b, way * chair * width / 2, s))
      add('chair', [at(f, s + 0.05, z + 0.36), at(g, s + 0.05, z + 0.36), at(g, s + 0.22, z + 0.82), at(f, s + 0.22, z + 0.82)], { deck, row, number: first + i })
    }
  }
}

// 1列目の前の壁と、その前の溝。
export const aroundPitch = [[pitchMouths[0].high(-0.78), pitchMouths[1].low(-0.78)], [pitchMouths[1].high(-0.78), 360 + pitchMouths[0].low(-0.78)]]
function frontWall({ band, fin }) {
  const { front: { s: [outer, inner], bottom }, gutter: [rim, end], ground_edge: ground } = shell, top = stadium.dims.front_wall_top.value, low = -stadium.dims.gutter_depth.value, floor = rowFloor('main_lower', 1)
  for (const [from, to] of aroundPitch) {
    band('front', outer, bottom, outer, top, from, to); band('top', outer, top, inner, top, from, to); band('wall', inner, top, inner, floor, from, to); band('mouth', outer, bottom, end, bottom, from, to)
    band('gutter', end, bottom, end, low, from, to); band('gutter', end, low, rim, low, from, to); band('gutter', rim, low, rim, ground, from, to)
    for (const b of [from, to]) { fin('gutter', b, rim, [low, ground], end, [low, ground]); fin('front', b, outer, [ground, top], inner, [ground, top]) }
  }
}

function crossWalks({ band }) {
  for (const [, z, from, to, ranges] of shell.cross) for (const [a, b] of ranges) band('floor', from, z, to, z, a, b)
  for (const { from, to, floor, face, front, z, top } of walkWalls) { band('walkFace', face, floor, face, top, from, to); band('top', face, top, front, top, from, to); band('wall', front, top, front, z, from, to) }
}

// 横の通路から、後ろの列へ壁沿いに上がる階段。踊り場は、後ろの縦の通路の前。
const lanesBehind = (upper, s) => terraces.filter(t => t.upper === upper).flatMap(({ lines }) => lines.filter(l => l.front > s - 0.1 && l.front < s + 4)).sort((a, b) => a.front - b.front).flatMap(l => l.cells.filter(c => c.kind === 'aisle'))
export const stairGroups = ['lower', 'upper', 'middle'].map(name => {
  const group = stairs[name], upper = name !== 'lower', lanes = lanesBehind(upper, group.s[2])
  return { ...group, level: upper ? 'upper' : 'lower', flights: group.at.map(([from, to]) => { const lane = lanes.find(c => c.from[0] > from - 0.05 && c.to[0] < to + 0.05); return { from, to, landing: lane && [Math.max(from, lane.from[0]), Math.min(to, lane.to[0])] } }) }
})
const stairLanding = (b, level) => stairGroups.some(g => g.level === level && g.flights.some(f => f.landing && inside(b, f.landing)))

const besideWalks = way => terraces.flatMap(stand => stand.lines.flatMap((line, i) => line.cells.flatMap(cell => along(stand, i, cell, way).filter(p => p.walk).map(p => ({ ...p, upper: stand.upper, line, aisle: cell.kind === 'aisle' })))))
export const walkWalls = besideWalks(-1).filter(({ upper, line, aisle, middle, walk }) => line.z - walk[1] >= (aisle ? highWall : 0.5) && !(aisle && stairLanding(middle, upper ? 'upper' : 'lower')))
  .map(({ from, to, upper, line, walk }) => ({ from, to, upper, floor: walk[1], face: line.front - 0.15, front: line.front, z: line.z, top: line.z + shell.first_wall }))
export const walkEdges = besideWalks(1).filter(p => !p.aisle).map(({ from, to, upper, line, walk }) => ({ from, to, upper, row: line.row, floor: walk[1], s: walk[2] }))
function wallStairs({ band, fin }) {
  for (const { s: [outer, wall, inner], from: low, to: high, treads: n, flights } of stairGroups) for (const { from, to, landing: [a, b] } of flights) {
    band('step', outer, high, inner, high, a, b); band('wall', outer, low, outer, high, a, b)
    const rise = (high - low) / (n + 1)
    for (const [start, end, way] of [[a, from, -1], [b, to, 1]]) {
      const long = Math.abs(alongRing(end, outer) - alongRing(start, outer))
      if (long < 0.8) { fin('wall', start, outer, [low, high], wall, [low, high]); continue }
      for (let i = 0; i < n; i++) {
        const [f, g] = [i, i + 1].map(k => shift(start, way * long * k / n, outer)), z = high - (i + 1) * rise, [p, q] = way > 0 ? [f, g] : [g, f]
        band('step', outer, z, wall, z, p, q); band('wall', outer, low, outer, z, p, q); fin('step', f, outer, [z, z + rise], wall, [z, z + rise])
      }
      fin('step', end, outer, [low, low + rise], wall, [low, low + rise])
    }
  }
}

// メインの上の段の中央の、報道の席の段と机。後ろの列の、テーブル付きの席の机。
const { press: desks } = stadium
export const pressFloor = k => desks.floor + desks.rise * k, pressFront = k => desks.front + desks.depth * k
function press({ sheet, fin, band }) {
  const desk = (name, s, z, height, depth, from, to) => { band(name, s, z, s, z + height, from, to); band(name, s, z + height, s + depth, z + height, from, to); for (const b of [from, to]) fin(name, b, s, [z, z + height], s + depth, [z, z + height]) }
  for (let k = 0; k < desks.count; k++) {
    const [s0, s1, z] = [pressFront(k), pressFront(k + 1), pressFloor(k)], wide = desks.wide[k > 3 ? 1 : 0], aisles = [...desks.aisles.filter(([a, b]) => a > wide[0] - 0.01 && b < wide[1] + 0.01), ...k > 3 ? desks.outer : []].sort((a, b) => a[0] - b[0])
    sheet('tread', s0, z, wide, s1, z, wide); if (k) sheet('riser', s0, z - desks.rise, wide, s0, z, wide)
    for (const lane of aisles) for (let i = 1; i <= desks.steps; i++) {
      const s = s1 - (desks.steps + 1 - i) * desks.tread, low = z + desks.rise * (i - 1) / (desks.steps + 1), high = z + desks.rise * i / (desks.steps + 1)
      sheet('step', s, low, lane, s, high, lane); sheet('step', s, high, lane, s + desks.tread, high, lane); for (const b of lane) fin('step', b, s, [z, high], s + desks.tread, [z, high])
    }
    const blocks = aisles.slice(1).map(([a], i) => [aisles[i][1], a]).filter(([a, b]) => k && !(k === 5 && a < 270 && b > 270))
    for (const [a, b] of blocks) desk('desk', s0 + 0.08, z, desks.desk.height, desks.desk.depth, a, b)
  }
  const end = pressFront(desks.count), walk = crossAt('upper', 270, start => Math.abs(start - end) < 0.1); sheet('riser', end, pressFloor(desks.count - 1), desks.wide[1], walk[2], walk[1], desks.wide[1])
  for (const { row, front, z } of terraces[1].lines) for (const run of decks.main_upper.get(row)) if (run.first > 1000) desk('desk', front + 0.04, z, desks.desk.table, desks.desk.table_depth, run.right, run.left)
}

export const insideDepth = 4.5
const wallFace = (b, way, s) => shift(b, way * gates.wall, s)
function exits({ sheet, quad, fin }) {
  for (const { code, stand, floor, back, face, band: [low, high], cap = high, starts, low: right, high: left, topAt } of mouths) {
    const inner = s => [wallFace(right(s), 1, s), wallFace(left(s), -1, s)], colour = 'band' + stand[0].toUpperCase() + stand.slice(1), deep = face + insideDepth, behind = Math.max(back, face + 0.1)
    for (const [k, edgeOf, way] of [[0, right, 1], [1, left, -1]]) {
      const s0 = starts[k], corner = (s, z, inside) => at(inside ? wallFace(edgeOf(s), way, s) : edgeOf(s), s, z), [t0, t1] = [topAt(s0), topAt(back)], end = Math.max(back, face)
      quad('gateSide', corner(s0, floor, true), corner(end, floor, true), corner(end, t1, true), corner(s0, t0, true)); quad('wall', corner(s0, floor), corner(end, floor), corner(end, t1), corner(s0, t0))
      quad('top', corner(s0, t0), corner(end, t1), corner(end, t1, true), corner(s0, t0, true)); quad('gateSide', corner(s0, floor), corner(s0, floor, true), corner(s0, t0, true), corner(s0, t0))
      quad('inside', corner(face, floor, true), at(inner(face)[k], deep, floor), at(inner(face)[k], deep, low), corner(face, low, true))
    }
    sheet('floor', Math.min(...starts), floor, inner(Math.min(...starts)), deep, floor, inner(face)); sheet(colour, face, low, inner(face), face, high, inner(face)); sheet('top', face, cap, inner(face), behind, cap, inner(face))
    if (cap > high) sheet('wall', face, high, inner(face), face, cap, inner(face))
    for (const b of inner(face)) fin('gateSide', b, face, [low, cap], behind, [low, cap])
    sheet('mouth', face, low, inner(face), deep, low, inner(face)); sheet('inside', deep, floor, inner(face), deep, low, inner(face))
  }
}

export const apronLevel = -0.3
function pitchExits({ quad, sheet }) {
  const { beam: { s: [s0, s1], z: [low, high] }, wall } = mouth, deep = 24
  for (const { nodes, topAt, low: right, high: left } of pitchMouths) {
    nodes.forEach((line, k) => {
      const way = k ? 1 : -1, corner = ([s, b], z, outside) => at(outside ? shift(b, way * wall, s) : b, s, z)
      for (let i = 1; i < line.length; i++) {
        const [p, q] = [line[i - 1], line[i]], [t0, t1] = [topAt(p[0]), topAt(q[0])]
        quad('gateSide', corner(p, -0.5), corner(q, -0.5), corner(q, t1), corner(p, t0)); quad('wall', corner(p, 0.5, true), corner(q, 2, true), corner(q, t1, true), corner(p, t0, true)); quad('top', corner(p, t0), corner(q, t1), corner(q, t1, true), corner(p, t0, true))
      }
      quad('front', corner(line[0], -0.5), corner(line[0], -0.5, true), corner(line[0], topAt(-1), true), corner(line[0], topAt(-1)))
      quad('inside', at(line.at(-1)[1], s1, -0.5), at(line.at(-1)[1], deep, -0.5), at(line.at(-1)[1], deep, low), at(line.at(-1)[1], s1, low))
    })
    const wide = s => [right(s), left(s)], outside = [shift(right(s0), -wall, s0), shift(left(s0), wall, s0)], breaks = [shell.gutter[0], ...mouth.low.map(([s]) => s), deep]
    for (let i = 1; i < breaks.length; i++) sheet('apron', breaks[i - 1], i === 1 ? shell.ground_edge : apronLevel, wide(breaks[i - 1]), breaks[i], apronLevel, wide(breaks[i]))
    sheet('wall', s0, low, wide(s0), s0, high, wide(s0)); sheet('top', s0, high, outside, s1 + 0.13, high, outside); sheet('wall', s1 + 0.13, high, outside, s1 + 0.13, 4, outside)
    sheet('mouth', s0, low, wide(s0), deep, low, wide(s1)); sheet('inside', deep, -0.5, wide(s1), deep, low, wide(s1))
  }
}

export const upperSpan = [[180 + shell.fold[0], 360 - shell.fold[0]], [shell.fold[0], 180 - shell.fold[0]]]
function upperFront({ band, quad }) {
  const { fascia: { s, top, inside }, ribbon, fold: [corner, wall], soffit, board } = shell, floor = rowFloor('main_upper', 1)
  for (const [a, b] of upperSpan) { band('fascia', s, soffit.z, s, top, a, b); band('top', s, top, inside, top, a, b); band('wall', inside, top, inside, floor, a, b); band('soffit', s, soffit.z, soffit.back, soffit.z, a, b) }
  for (const [a, b] of ribbon.at) { band('ribbon', ribbon.s, ribbon.z[0], ribbon.s, ribbon.z[1], a, b); band('top', ribbon.s, ribbon.z[1], s, ribbon.z[1], a, b); band('soffit', ribbon.s, ribbon.z[0], s, ribbon.z[0], a, b) }
  for (const [way, axis] of [[1, 180], [-1, 360], [1, 0], [-1, 180]]) {
    const p = (q, d, z) => at(axis + way * q, d, z), [front, back] = [[corner, s], [wall, board.s]]
    quad('fascia', p(...front, soffit.z), p(...back, soffit.z), p(...back, top), p(...front, top))
    for (const [name, z] of [['soffit', soffit.z], ['top', top]]) quad(name, p(...front, z), p(...back, z), p(corner, board.s + 3, z), p(corner, board.s, z))
  }
}

const floorBehind = (deck, s) => follow(stadium.rows[deck].map(([, at, z]) => [at + behind, z]), s)
export const upperRim = Object.keys(edges).flatMap(deck => {
  const way = flip[deck.split('_')[0]], nodes = edges[deck], jump = nodes.findIndex(([b], i) => i > 1 && b === nodes[i - 1][0]), half = nodes.slice(1).map(([b, s], i) => { const z = floorBehind(deck, s); return { b, s, floor: z, top: z + (i + 1 >= jump ? edge.rise : edge.low) } })
  return [half, half.map(p => ({ ...p, b: way(p.b) }))]
})
function upperRear({ quad, fin }) {
  for (const line of upperRim) for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], thick = p.b === q.b ? 0 : 0.35
    quad('rear', at(p.b, p.s, p.floor - 1), at(q.b, q.s, q.floor - 1), at(q.b, q.s, q.top), at(p.b, p.s, p.top)); quad('top', at(p.b, p.s, p.top), at(q.b, q.s, q.top), at(q.b, q.s + thick, q.top), at(p.b, p.s + thick, p.top))
  }
  for (const deck of Object.keys(edges)) for (const b of [edges[deck][0][0] - 0.02, flip[deck.split('_')[0]](edges[deck][0][0] - 0.02)]) {
    const { inside, top } = shell.fascia, [, [, end]] = edges[deck], first = shell.cross[3][3], z = s => floorBehind(deck, s) + edge.low
    fin('rear', b, inside, [shell.soffit.z, top], first, [shell.soffit.z, z(first)]); fin('rear', b, first, [shell.soffit.z, z(first)], end, [shell.soffit.z, z(end)])
  }
}

function lowerRear({ band, fin, quad, sheet }) {
  const { rear, ends, soffit, board, ends_wall: { s: [face, outside], top, side_top: sideTop } } = shell, { corner } = voids, foot = 11, row39 = terraces[0].lines.find(l => l.row === 39)
  for (const [a, b] of [...both([[180 + corner.high, ends.main]], flip.main), ...both([[corner.high, ends.back]], flip.back)]) {
    const doors = mouths.filter(m => m.code[0] === '3' && m.face > 34.4 && m.face < 34.6 && m.low(rear) > a && m.high(rear) < b).map(m => ({ from: wallFace(m.low(rear), 1, rear), to: wallFace(m.high(rear), -1, rear), top: m.band[1] })).sort((p, q) => p.from - q.from)
    let from = a
    for (const door of [...doors, { from: b }]) { band('rear', rear, foot, rear, soffit.z, from, door.from); if (door.to) band('rear', rear, door.top, rear, soffit.z, door.from, door.to); from = door.to }
  }
  for (const [b, end] of [[ends.main, 40.8], [flip.main(ends.main), 40.8], [ends.back, 43.9], [flip.back(ends.back), 43.9]]) fin('rear', b, rear - 0.1, [foot, soffit.z], end, [foot, soffit.z])
  for (const [a, b] of fourCorners(...board.at)) {
    band('tread', row39.front, row39.z, board.s, row39.z, a, b); band('riser', row39.front, terraces[0].lines.find(l => l.row === 38).z, row39.front, row39.z, a, b)
    band('rear', board.s, row39.z, board.s, board.top, a, b); band('top', board.s, board.top, board.s + 10, board.top, a, b)
  }
  for (const [way, axis] of [[1, 180], [-1, 360], [1, 0], [-1, 180]]) {
    const side = [[board.s, corner.low[0][1]], ...corner.low.slice(1, 3)], p = ([s, q], z) => at(axis + way * q, s, z)
    for (let i = 1; i < side.length; i++) quad('endWall', p(side[i - 1], foot), p(side[i], foot), p(side[i], sideTop), p(side[i - 1], sideTop))
  }
  for (const axis of [0, 180]) for (const way of [-1, 1]) {
    const [a, b] = [axis + way * 6.5, axis + way * corner.low[2][1]].sort((p, q) => p - q)
    band('rear', face, 15, face, top, a, b); band('top', face, top, outside, top, a, b)
  }
}
