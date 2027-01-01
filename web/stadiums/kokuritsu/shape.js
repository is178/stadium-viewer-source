import { d, tiers, stadium, cells, degreesFor, metresFor, ring, rowFloor, rowRadius, rounds, steps } from './geometry.js'

const { ground, openings, shell, roof, screen, roof_edge: edge } = stadium, rad = Math.PI / 180
const p3 = (x, y, z) => ({ x, y, z }), mix = (a, b, k) => a + (b - a) * k, turn = a => ((a % 360) + 360) % 360

export const roofFrames = roof.frames.flatMap(({ centre, step, each_side: n }) => Array.from({ length: 2 * n + 1 }, (_, i) => turn(centre + (i - n) * step))).sort((a, b) => a - b)
const facetBearings = roofFrames.flatMap((a, i) => [a, (a + (roofFrames[i + 1] ?? 360 + roofFrames[0])) / 2])
const twoLaps = [0, 360].flatMap(o => facetBearings.map(a => a + o))   // 小さい順
export function facets(from, to) {
  let first = 0; while (twoLaps[first] <= from + 0.05) first++
  let end = first; while (twoLaps[end] < to - 0.05) end++
  return [from, ...twoLaps.slice(first, end), to]
}

const between = (xs, ys, x) => { const i = Math.min(xs.length - 1, Math.max(1, xs.findIndex(v => v >= x))); return mix(ys[i - 1], ys[i], (x - xs[i - 1]) / (xs[i] - xs[i - 1])) }
const roundStadium = (nodes, heights) => bearing => between(nodes, heights, 90 - Math.abs(90 - turn(bearing) % 180))
export const roofEdgeHeight = roundStadium(edge.at, edge.height)
const pipe = ({ r, height }) => ({ r, z: roundStadium(roof.at, height) })
export const tip = pipe(roof.tip), tubes = roof.tubes.map(pipe), roofWall = tiers[3].r + tiers[3].rows * tiers[3].depth
const undersideRadii = [tip.r, ...tubes.map(t => t.r), roofWall]
export const roofUndersideHeight = (bearing, r) => between(undersideRadii, [tip.z(bearing), ...tubes.map(t => t.z(bearing) + roof.timber_above), d.tier3_opening_top], r)

export const at = (bearing, r, z) => ({ ...ring(bearing, r), z: typeof z === 'function' ? z(bearing) : z })
export const rowInnerEdge = (n, row) => tiers[n].r + (row - 1.5) * tiers[n].depth
const rowOuterEdge = (n, row) => tiers[n].r + (row - 0.5) * tiers[n].depth
export const rowHeight = (n, row) => tiers[n].floor + (row - 1) * tiers[n].riser
export const lastRow = b => { const row = b.rows.at(-1)[1]; return { r: rowRadius(b, row) + steps(b).depth / 2, z: rowFloor(b, row), wall: shell.wall2[row], passage: Math.min(shell.floor2, shell.wall2[row] - 0.3) } }

const pen = add => {
  const quad = (name, a, b, c, e) => add(name, [a, b, c, e])
  return {
    quad,
    rect: (name, x0, y0, x1, y1, z) => quad(name, p3(x0, y0, z), p3(x1, y0, z), p3(x1, y1, z), p3(x0, y1, z)),
    band(name, r0, z0, r1, z1, from = 0, to = 360) {
      const list = facets(from, to)
      for (let i = 1; i < list.length; i++) quad(name, at(list[i - 1], r0, z0), at(list[i], r0, z0), at(list[i], r1, z1), at(list[i - 1], r1, z1))
    },
    fin: (name, bearing, r0, [low0, high0], r1, [low1, high1]) => quad(name, at(bearing, r0, low0), at(bearing, r1, low1), at(bearing, r1, high1), at(bearing, r0, high0))
  }
}
export function buildStands(add) {
  const draw = pen(add)
  for (const part of [treads, frontWall1, grating, rearPassage1, frontWall2, rearPassage2, frontWall3, rearWall3, exits, pitchGates, decks]) part(draw)
  for (const way of [1, -1]) for (const part of [screenBoard, wallBehindScreen, platformUnderScreen, wallsBesideScreen]) part(draw, way)
}
export function build(add) {
  const draw = pen(add)
  for (const part of [trackSurface, trackLines, blackBand, turf, roofPanels, roofFrame, roofLamps, openingUnderRoof]) part(draw)
  buildStands(add)
}

const trackLevel = -d.track_drop, paintLevel = trackLevel + 0.01, turfLevel = -0.03
const halfStraight = d.track_straight / 2, kerbRadius = d.track_inner_radius

function trackSurface({ band, rect }) {
  const z = trackLevel - 0.03, wallWhereRowsStartAt3 = rowInnerEdge(1, 4)
  band('track', 0, z, wallWhereRowsStartAt3, z); rect('track', -halfStraight, -7, halfStraight, 7, z)
}

const stroke = ({ rect }, name, x0, y0, x1, y1, w = 0.05) => rect(name, Math.min(x0, x1) - w / 2, Math.min(y0, y1) - w / 2, Math.max(x0, x1) + w / 2, Math.max(y0, y1) + w / 2, paintLevel)
function trackBend({ quad }, name, way, inner, outer, from = -90, to = 90) {
  const p = (r, a) => p3(way * (halfStraight + r * Math.cos(a * rad)), r * Math.sin(a * rad), paintLevel), n = Math.ceil((to - from) / 4.5)
  for (let i = 0; i < n; i++) { const [a, b] = [mix(from, to, i / n), mix(from, to, (i + 1) / n)]; quad(name, p(inner, a), p(outer, a), p(outer, b), p(inner, b)) }
}
function trackOval(draw, name, inner, outer) {
  for (const way of [1, -1]) { trackBend(draw, name, way, inner, outer); draw.rect(name, -halfStraight, way > 0 ? inner : -outer, halfStraight, way > 0 ? outer : -inner, paintLevel) }
}
function trackLines(draw) {
  const lanes = Array.from({ length: d.track_lanes + 1 }, (_, i) => kerbRadius + i * d.lane_width), start100m = ground.finish + 100
  for (const r of lanes) { trackOval(draw, 'lane', r - 0.03, r + 0.03); stroke(draw, 'lane', halfStraight, -r, ground.lines_to, -r) }
  for (const x of [start100m, ground.lines_to, ground.finish]) stroke(draw, 'lane', x, -kerbRadius, x, -lanes.at(-1))
  for (const mark of ground.marks) stroke(draw, 'lane', ...mark)
  for (const cover of ground.covers) draw.rect('cover', ...cover, trackLevel + 0.02)
}
function blackBand(draw) {
  const { rect } = draw, [inner, outer] = ground.band, middle = (inner + outer) / 2, meets = x => -Math.acos((Math.abs(x) - 0.5 - halfStraight) / middle) / rad
  rect('black', -halfStraight, inner, halfStraight, outer, paintLevel)
  trackBend(draw, 'black', 1, inner, outer, meets(ground.north), 90); trackBend(draw, 'black', -1, inner, outer, meets(ground.south), 90)
  for (const x of [ground.north, ground.south]) { const inside = x - Math.sign(x); rect('black', Math.min(x, inside), -outer, Math.max(x, inside), middle * Math.sin(meets(x) * rad), paintLevel) }
  rect('black', ground.south, -outer, ground.north, -inner, paintLevel)
}
function turf({ rect }) {
  const [gx, gy] = [d.turf_length / 2, d.turf_width / 2], { x: [x0, x1], y, path, wall } = ground.main_turf, { at: [cx, cy], along: [alongTouchline, alongGoalLine] } = ground.corner, [behindGoal, halfGoal] = ground.goal
  rect('grass', -gx, -gy, gx, gy, turfLevel / 2)
  rect('turf', x0, y, x1, -gy, turfLevel); rect('turf', -path, wall, path, y, turfLevel)
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) { rect('turf', sx * cx, sy * gy, sx * (cx - alongTouchline), sy * cy, turfLevel); rect('turf', sx * gx, sy * (cy - alongGoalLine), sx * cx, sy * gy, turfLevel) }
    rect('turf', sx * gx, -halfGoal, sx * behindGoal, halfGoal, turfLevel)
  }
}

const chairOverhang = 0.95
function treads(draw) { for (const n of [1, 2, 3]) for (let row = 1; row <= tiers[n].rows; row++) rowTreads(draw, n, row, cells(n, row)) }
function rowTreads({ quad }, n, row, around) {
  for (const [i, { b, kind, from, to }] of around.entries()) {
    if (kind === 'gap') continue
    const { depth, riser } = steps(b), r = rowRadius(b, row) - depth / 2, z = rowFloor(b, row), beside = way => around.at((i + way) % around.length).kind, behindFrontWall = row === 1 || n === 1 && row === b.rows[0][0]
    const inward = way => kind !== beside(way) && beside(way) !== 'gap' ? degreesFor(kind === 'seat' ? chairOverhang : -chairOverhang, way < 0 ? from : to, r) : 0
    for (const [start, end] of besideMouths(n, row, from + inward(-1), to - inward(1))) {
      const list = facets(start, end)
      for (let i = 1; i < list.length; i++) {
        const [f, g] = [list[i - 1], list[i]]
        quad(kind === 'seat' ? 'tread' : 'step', at(f, r, z), at(g, r, z), at(g, r + depth, z), at(f, r + depth, z))
        if (!behindFrontWall) quad(kind === 'seat' ? 'riser' : 'step', at(f, r, z - riser), at(g, r, z - riser), at(g, r, z), at(f, r, z))
      }
    }
  }
}
export function chairs(add, width = 1) {
  for (const n of [1, 2, 3]) for (let row = 1; row <= tiers[n].rows; row++) for (const { b, kind, from, to } of cells(n, row)) {
    if (kind !== 'seat') continue
    const r = rowRadius(b, row), z = rowFloor(b, row), count = Math.max(1, Math.round(metresFor(to - from, (from + to) / 2, r) / width))
    for (let i = 0; i < count; i++) { const f = mix(from, to, i / count), g = mix(from, to, (i + 1) / count); add('chair', [at(f, r + 0.12, z + 0.3), at(g, r + 0.12, z + 0.3), at(g, r + 0.24, z + 0.82), at(f, r + 0.24, z + 0.82)], { tier: n, row }) }
  }
}

function frontWall1({ band }) {
  const height = d.tier1_wall_top - d.tier1_floor
  for (const b of rounds[1]) {
    const first = b.rows[0][0], r = rowRadius(b, first) - tiers[1].depth / 2, floor = rowFloor(b, first), top = floor + height, beamBottom = top - 0.9, startsAboveGate = r > rowInnerEdge(1, 1) + 3
    if (startsAboveGate) continue
    const own = cells(1, first).filter(c => c.b === b && c.kind !== 'gap'), [from, to] = [own[0].from, own.at(-1).to]
    band('white', r - 0.35, beamBottom, r - 0.35, top, from, to); band('white', r - 0.35, top, r - 0.1, top, from, to); band('white', r - 0.1, top, r - 0.1, floor, from, to)
    band('dark', r - 0.35, beamBottom, r + 0.4, beamBottom, from, to); band('slats', r + 0.4, trackLevel, r + 0.4, beamBottom, from, to)
  }
}
export const moatGaps = [...openings.gates.filter(g => g.piers).map(g => g.at), openings.no_grating].sort((a, b) => a[0] - b[0]), moat = { from: rowInnerEdge(1, 1) - 3.2, to: rowInnerEdge(1, 1) + 0.4 }
export const alongMoat = moatGaps.map(([, from], i) => [from, moatGaps[i + 1]?.[0] ?? moatGaps[0][0] + 360])
function grating({ band }) {
  for (const [from, to] of alongMoat) band('grating', moat.from, trackLevel, moat.to, trackLevel, from, to)
}
function rearPassage1({ band, fin }) {
  const r = rowOuterEdge(1, tiers[1].rows), last = rowHeight(1, tiers[1].rows), floor = d.tier1_rear_floor, stairs = 1.2
  band('floor', r + stairs, floor, shell.back1, floor); band('passage1', shell.back1, floor, shell.back1, shell.ceiling1)
  for (const { kind, from, to } of cells(1, tiers[1].rows)) {
    if (kind === 'seat') { band('back1', r, last, r, shell.wall1, from, to); band('floor', r, floor, r + stairs, floor, from, to) } else band('step', r, last, r + stairs, floor, from, to)
    if (kind === 'seat') for (const side of [from, to]) fin('grey', side, r, [last, shell.wall1], r + stairs, [floor, shell.wall1])
  }
}

function frontWall2({ band }) {
  const r = tiers[2].r - d.tier2_front, inside = r + 0.2, floor = tiers[2].floor
  band('ribbon', r, d.tier2_band_bottom, r, d.tier2_band_top); band('grey', r, d.tier2_band_top, r, d.tier2_wall_top); band('grey', r, d.tier2_wall_top, inside, d.tier2_wall_top)
  band('grey', inside, d.tier2_wall_top, inside, floor); band('step', inside, floor, rowInnerEdge(2, 1), floor)
  band('soffit', r, d.tier2_band_bottom, shell.bend1, d.tier2_band_bottom); band('soffit', shell.bend1, d.tier2_band_bottom, shell.bend1 + 3, shell.ceiling1); band('soffit', shell.bend1 + 3, shell.ceiling1, shell.back1, shell.ceiling1)
}
function rearPassage2({ band, fin }) {
  rounds[2].forEach((b, i, all) => {
    const { r, z, wall, passage } = lastRow(b), next = all[(i + 1) % all.length], border = b.span[1], [shorter, longer] = [lastRow(b), lastRow(next)].sort((p, q) => p.r - q.r)
    band('grey', r, z, r, wall, ...b.span); band('floor', r, passage, shell.back2, passage, ...b.span)
    if (steps(b) !== steps(next)) fin('riser', border, rowInnerEdge(2, 1), [tiers[2].floor - 0.6, tiers[2].floor + 0.02], shorter.r, [shorter.z - 0.6, longer.z + 0.02])
    if (longer.passage !== shorter.passage) fin('floor', border, shorter.r, [shorter.z, shell.floor2], shell.back2, [shorter.z, shell.floor2])
    if (longer.r > shorter.r + 0.1) fin('grey', border, shorter.r, [shorter.z - 0.6, shorter.wall], longer.r, [shorter.z - 0.6, longer.wall])
  })
  band('passage2', shell.back2, shell.floor2 - 0.6, shell.back2, shell.ceiling2)
}

function frontWall3({ band }) {
  const r = tiers[3].r - d.tier3_front, inside = r + 0.2, floor = tiers[3].floor
  band('grey', r, d.tier3_band_bottom, r, d.tier3_band_top); band('grey', r, d.tier3_band_top, inside, d.tier3_band_top); band('grey', inside, d.tier3_band_top, inside, floor); band('step', inside, floor, rowInnerEdge(3, 1), floor)
  band('soffit', r, d.tier3_band_bottom, r + 1.2, d.tier3_band_bottom); band('soffit', r + 1.2, d.tier3_band_bottom, r + 4, shell.ceiling2); band('soffit', r + 4, shell.ceiling2, shell.back2, shell.ceiling2)
}
function rearWall3({ band }) {
  const r = rowOuterEdge(3, tiers[3].rows), top = d.tier3_rear_wall_top
  for (const { kind, from, to } of cells(3, tiers[3].rows)) if (kind !== 'gap') { band('grey', r, rowHeight(3, tiers[3].rows), r, top, from, to); band('grey', r, top, r + 0.4, top, from, to) }
}

export const mouths = [2, 3].flatMap(tier => rounds[tier].flatMap(b => {
  const { rows: [first, last], mouth: [sill, lintelAbove] } = openings.exits[steps(b) !== tiers[tier] ? 'lounge' : tier], hasExitOnRight = b.join !== 'right' && b.rows.some(([a, z]) => first >= a && first <= z)
  if (!hasExitOnRight) return []
  const middle = b.span[0], r0 = rowRadius(b, first) - steps(b).depth / 2, half = degreesFor(openings.exits.width / 2, middle, r0), z = rowFloor(b, first)
  return [{ tier, b, first, last, middle, from: middle - half, to: middle + half, r0, back: r0 + 1.2, r1: rowRadius(b, last) + steps(b).depth / 2, floor: z + sill, lintel: z + lintelAbove, top: rowFloor(b, last) + openings.exits.wall_above }]
}))
// 層と列ごとの、出入口で切れる範囲。
const mouthCuts = Object.fromEntries([1, 2, 3].map(tier => [tier, Array.from({ length: tiers[tier].rows + 1 }, (_, row) => mouths.filter(m => m.tier === tier && row >= m.first && row <= m.last).flatMap(m => [-360, 0, 360].map(o => [m.from + o, m.to + o])))]))
export function besideMouths(tier, row, from, to) {
  const cut = mouthCuts[tier][row].find(([a, z]) => a < to && z > from)
  return (cut ? [[from, cut[0]], [cut[1], to]] : [[from, to]]).filter(([a, z]) => z - a > 0.01)
}
function exits({ band, fin }) {
  for (const { b, first, from, to, r0, back, r1, floor, lintel, top } of mouths) {
    for (const side of [from, to]) { fin('mouth', side, r0, [floor, floor + 1.1], back, [floor, lintel]); fin('mouth', side, back, [floor, lintel], r1, [floor, top]) }
    band('step', r0, rowFloor(b, first - 1), r0, floor + 0.02, from, to); band('floor', r0, floor + 0.02, back, floor + 0.02, from, to); band('doorway', back, floor, back, lintel, from, to); band('mouth', back, lintel, r1, top, from, to)
  }
}

const underTrack = trackLevel - 0.05, gateDepth = 7
function pitchGates({ band, fin, quad }) {
  for (const { at: [from, to], row, front: sideRows, walls = [0.2, 0.2], piers = [], shutter, beam } of openings.gates) {
    const r = rowInnerEdge(1, row), face = r - 0.06, back = r + 3, inside = r + gateDepth, top = rowHeight(1, row) + 0.75, lintel = top - beam, across = k => mix(from, to, k)
    band('track', rowInnerEdge(1, 1) - 0.1, trackLevel - 0.03, inside, trackLevel - 0.03, from, to); band('gateBack', inside, underTrack, inside, lintel, from, to); band('dark', face, lintel, inside, lintel, from, to)
    for (const side of [from, to]) fin('gateBack', side, back, [underTrack, lintel], inside, [underTrack, lintel])
    band('gate', face, lintel, face, top, from, to); band('gate', face, top, r + 0.25, top, from, to)
    for (const [k, depth, width] of piers) {
      const half = degreesFor(width / 2, across(k), r), sides = [across(k) - half, across(k) + half], front = r + depth
      band('pier', front, trackLevel, front, lintel, ...sides); for (const side of sides) fin('pier', side, front, [trackLevel, lintel], front + 0.8, [trackLevel, lintel])
    }
    if (shutter) band('gateBack', r + shutter[2], underTrack, r + shutter[2], lintel, across(shutter[0]), across(shutter[1]))
    for (const [seatFace, firstRow, inward] of [[from, sideRows[0], walls[0]], [to, sideRows[1], -walls[1]]]) {
      const r0 = rowInnerEdge(1, firstRow) - 0.35, rise = rowHeight(1, firstRow) + 0.75, gateFace = seatFace + degreesFor(inward, seatFace, r0)
      for (const side of [seatFace, gateFace]) fin('gateSide', side, r0, [underTrack, rise], back, [underTrack, top])
      quad('gate', at(seatFace, r0, rise), at(gateFace, r0, rise), at(gateFace, back, top), at(seatFace, back, top)); quad('gate', at(seatFace, r0, underTrack), at(gateFace, r0, underTrack), at(gateFace, r0, rise), at(seatFace, r0, rise))
    }
  }
}
function decks(draw) {
  const { band, fin } = draw
  for (const deck of openings.decks) {
    const { tier, at: [from, to], rows: [first, last], floor, back } = deck, b = rounds[tier].find(o => o.span[0] <= from && o.span[1] >= from), halfRow = steps(b).depth / 2
    const r0 = rowRadius(b, first) - halfRow, r1 = rowRadius(b, last) + halfRow, base = rowFloor(b, first) - steps(b).riser, kerbTop = floor + 0.2, sideWallFrom = mix(r0, r1, 0.3)
    band('floor', r0, floor, r1, floor, from, to); band('grey', r0, base, r0, kerbTop, from, to)
    for (const side of [from, to]) { fin('grey', side, r0, [base, kerbTop], sideWallFrom, [base, kerbTop]); fin('grey', side, sideWallFrom, [base, kerbTop], r1, [base, back]) }
    deckBackWall(draw, deck, r1, rowRadius(b, last + 2) + halfRow)
  }
}
function deckBackWall({ band, fin }, { at: [from, to], floor, back, door }, r, hoodTo) {
  const middle = (from + to) / 2, half = degreesFor(door / 2, middle, r), [doorFrom, doorTo] = [middle - half, middle + half], hood = back + 0.9
  const face = r - 0.05
  band('grey', face, floor, face, back, from, doorFrom); band('grey', face, floor, face, back, doorTo, to); band('deckDoor', face, floor, face, back, doorFrom, doorTo)
  band('grey', face, back, face, hood, doorFrom, doorTo); band('grey', r, hood, hoodTo, hood, doorFrom, doorTo)
  for (const side of [doorFrom, doorTo]) fin('grey', side, face, [floor, hood], hoodTo, [floor, hood])
}

const underside = (r, up = 0) => bearing => roofUndersideHeight(bearing, r) + up, aboveTip = up => bearing => tip.z(bearing) + up, timberDepth = 0.9
function roofPanels({ band }) {
  const [glassFootRadius, glassDrop] = roof.glass, glassFoot = bearing => roofEdgeHeight(bearing) - glassDrop, behindLamps = tip.r + 0.6, radii = [...undersideRadii, d.roof_outer_radius]
  band('glass', d.roof_edge_radius, roofEdgeHeight, glassFootRadius, glassFoot)
  band('truss', glassFootRadius, glassFoot, behindLamps, aboveTip(1.3)); band('steel', behindLamps, aboveTip(1.3), tip.r, aboveTip(0))
  for (let i = 1; i < radii.length; i++) band('deck', radii[i - 1], underside(radii[i - 1], timberDepth), radii[i], underside(Math.min(radii[i], roofWall), timberDepth))
}
function roofFrame({ band, fin }) {
  const half = 0.25, rafter = r => [underside(r), underside(r, timberDepth)]
  for (const { r, z } of tubes) { const side = up => bearing => z(bearing) + up; band('beam', r - half, side(-half), r - half, side(half)); band('beam', r - half, side(-half), r + half, side(-half)) }
  for (const bearing of roofFrames) for (let i = 1; i < undersideRadii.length; i++) { const [r0, r1] = [undersideRadii[i - 1], undersideRadii[i]]; fin('timber', bearing, r0, rafter(r0), r1, rafter(r1)) }
}
function roofLamps({ band }) {
  const halfRack = 4.8, inFront = tip.r - 0.1
  for (const middle of roof.racks) band('lamp', inFront, aboveTip(0.4), inFront - 1.3, aboveTip(3.4), middle - halfRack, middle + halfRack)
  for (const [from, to] of roof.lamps) band('lamp', inFront, aboveTip(0.4), inFront, aboveTip(1.1), from, to)
}
function openingUnderRoof({ band, quad }) {
  const inside = roofWall - 0.6, top = d.tier3_opening_top, sill = d.tier3_rear_wall_top, postLean = 2.3, next = i => roofFrames[i + 1] ?? 360 + roofFrames[0]
  band('truss', inside, top, inside, underside(roofWall, timberDepth))
  const bar = (name, foot, r0, head, r1, half) => { const [f, h] = [degreesFor(half, foot, r0), degreesFor(half, head, r1)]; quad(name, at(foot - f, r0, sill), at(foot + f, r0, sill), at(head + h, r1, top), at(head - h, r1, top)) }
  roofFrames.forEach((bearing, i) => {
    const middle = (bearing + next(i)) / 2, before = (bearing + (roofFrames[i - 1] ?? roofFrames.at(-1) - 360)) / 2
    bar('post', middle, roofWall, middle, roofWall - postLean, 0.4)
    if (i % 2) for (const post of [before, middle]) bar('truss', mix(post, bearing, 0.15), roofWall, bearing, roofWall, 0.12)
  })
}

const { x: screenX, wall: niche } = screen, screenFoot = screen.bottom - screen.below, stageFloor = rowHeight(3, 5), centreY = d.stand_centre
const endBearing = way => way > 0 ? 360 : 180
const ascending = (a, b) => a < b ? [a, b] : [b, a]
const facing = ({ quad }, way) => (name, x, y0, y1, z0, z1) => quad(name, p3(way * x, y0, z0), p3(way * x, y1, z0), p3(way * x, y1, z1), p3(way * x, y0, z1))
const acrossEnd = ({ band }, way) => (name, r0, z0, r1, z1, y0, y1) => { const bearing = y => endBearing(way) + Math.asin(y / r0) / rad; band(name, r0, z0, r1, z1, bearing(y0), bearing(y1)) }

function screenBoard(draw, way) {
  const face = facing(draw, way), { y, frame: [mainSide, backSide] } = way > 0 ? screen.north : screen.south, half = d.screen_width / 2, top = screen.bottom + d.screen_height
  face('screen', screenX, y - half, y + half, screen.bottom, top); face('frame', screenX + 0.1, y - half - mainSide, y + half + backSide, screen.bottom - 0.3, top + 0.4)
  face('frame', screenX - 0.1, centreY - screen.box, centreY + screen.box, screenFoot, screen.bottom - 0.1)
}
function wallBehindScreen(draw, way) {
  const face = facing(draw, way), [y0, y1] = [centreY - niche.from, centreY + niche.from]
  face('dark', niche.x, y0, y1, stageFloor, niche.top); face('lounge', niche.x - 0.1, centreY - 8, centreY + 8, stageFloor, screenFoot)
  draw.quad('dark', p3(way * screenX, y0, screenFoot), p3(way * screenX, y1, screenFoot), p3(way * niche.x, y1, screenFoot), p3(way * niche.x, y0, screenFoot))
  for (const post of screen.posts.flatMap(v => [-v, v])) face('white', screenX + 0.8, centreY + post - 0.55, centreY + post + 0.55, stageFloor, screenFoot)
}
function platformUnderScreen(draw, way) {
  const across = acrossEnd(draw, way), front = rowInnerEdge(3, 3), row2 = rowHeight(3, 2), [halfPlatform, halfStairs] = [10.4, 0.55]
  across('floor', front, stageFloor, rowInnerEdge(3, 15), stageFloor, -niche.from, niche.from)
  for (const [y0, y1] of [[-halfPlatform, -halfStairs], [halfStairs, halfPlatform]]) across('white', front, row2, front, stageFloor + 0.3, y0, y1)
  across('step', front, row2, rowInnerEdge(3, 5), stageFloor, -halfStairs, halfStairs)
  for (const y of [-halfPlatform, -halfStairs, halfStairs, halfPlatform]) draw.fin('grey', endBearing(way) + Math.asin(y / front) / rad, front, [row2 - 0.6, stageFloor + 0.3], rowInnerEdge(3, 6), [row2 - 0.6, stageFloor])
}
function wallsBesideScreen(draw, way) {
  const { quad, band } = draw, face = facing(draw, way), across = acrossEnd(draw, way), behindSeats = niche.x + 9, rear = rowInnerEdge(3, 23), seatsEnd = 18.6
  for (const side of [-1, 1]) {
    const [inner, outer] = [centreY + side * niche.from, centreY + side * niche.to], stairs = ascending(endBearing(way) + side * 11.2, endBearing(way) + side * 13)
    face('grey', niche.x, inner, outer, stageFloor, niche.top); quad('grey', p3(way * niche.x, outer, stageFloor), p3(way * behindSeats, outer, stageFloor), p3(way * behindSeats, outer, niche.top), p3(way * niche.x, outer, niche.top))
    band('step', rowInnerEdge(3, 15), rowHeight(3, 15), rear, rowHeight(3, 22), ...stairs); band('grey', rear, rowHeight(3, 22), rear, d.tier3_rear_wall_top, ...stairs)
    across('grey', rowInnerEdge(3, 8), rowHeight(3, 7), rowInnerEdge(3, 8), screenFoot, ...ascending(side * 14.6, side * seatsEnd))
    const corner = z => p3(way * (screenX - 2.1), centreY + side * seatsEnd, z), wallEnd = z => p3(way * niche.x, inner, z)
    quad('grey', corner(stageFloor), wallEnd(stageFloor), wallEnd(rowHeight(3, 14) + 0.9), corner(rowHeight(3, 8) + 0.9))
  }
}
