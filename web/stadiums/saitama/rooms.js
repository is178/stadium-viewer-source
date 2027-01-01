import { ring, stadium, unring } from './geometry.js'
import { at, both, flip, fourCorners, mix, pen } from './shape.js'

const { rooms, shell, screens } = stadium, ceiling = shell.soffit.z, inFront = 0.04
export const mirrored = (list, way = flip.main) => list.flatMap(([a, b]) => [[a, b], [way(b), way(a)]])

export function buildRooms(add) {
  const draw = pen(add)
  for (const part of [boxes, balcony, broadcast, vip, behindBack, cornerWindows]) part(draw)
  for (const way of [1, -1]) for (const part of [screenBody, screenBands, screenRoom]) part(draw, way)
}

// 奥の壁の、ガラスの窓と扉。door が 1 なら b の大きい側、0 なら小さい側に扉がある。窓は向きを変えない1枚の平らな板。
export const doorShare = 0.26
function window({ quad }, s, [low, high], [from, to], door) {
  const [a, b] = [from, to], cut = door ? mix(b, a, doorShare) : mix(a, b, doorShare), pane = (name, f, g, z0, z1, out) => quad(name, at(f, s - out, z0), at(g, s - out, z0), at(g, s - out, z1), at(f, s - out, z1))
  pane('windowFrame', a, b, low, high, inFront); pane('glass', a, cut, low + 0.08, high - 0.08, inFront * 2); pane('glass', cut, b, low + 0.08, high - 0.08, inFront * 2)
}
const mirrorDoor = (list, doors) => list.flatMap(([a, b], i) => [[a, b, doors[i]], [540 - b, 540 - a, 1 - doors[i]]])

export const boxSides = [rooms.box.at, [540 - rooms.box.at[1], 540 - rooms.box.at[0]]]
function boxes(draw) {
  const { band, fin } = draw, { wall: [outer, inner], wall_top: top, steps, back: [middle, corner], bend, window_top: high, windows, doors } = rooms.box, foot = 12.76
  boxSides.forEach(([a, b], k) => {
    const cut = k ? 540 - bend : bend, parts = k ? [[a, cut, middle], [cut, b, corner]] : [[a, cut, corner], [cut, b, middle]]
    band('wall', outer, foot, outer, top, a, b); band('top', outer, top, inner, top, a, b); band('wall', inner, top, inner, steps[0][1], a, b)
    for (const [f, g, back] of parts) {
      steps.forEach(([s, z], i) => { const end = steps[i + 1]?.[0] ?? back; band('floor', s, z, end, z, f, g); if (i) band('riser', s, steps[i - 1][1], s, z, f, g) })
      band('boxWall', back, steps.at(-1)[1], back, ceiling, f, g)
    }
    fin('boxWall', cut, middle, [steps.at(-1)[1], ceiling], corner, [steps.at(-1)[1], ceiling]); for (const e of [a, b]) fin('rear', e, outer, [foot, ceiling], e === rooms.box.at[0] || e === 540 - rooms.box.at[0] ? corner : middle, [foot, ceiling])
  })
  for (const [a, b, door] of mirrorDoor(windows, doors)) window(draw, a < bend || b > 540 - bend ? corner : middle, [steps.at(-1)[1], high], [a, b], door)
}

export const balconySides = [rooms.balcony.at, [540 - rooms.balcony.at[1], 540 - rooms.balcony.at[0]]]
function balcony(draw) {
  const { band, fin, quad } = draw, { s, thick, z: [low, top], floor, back, wall_at: wallAt, window_top: high, windows, doors, side } = rooms.balcony
  for (const [a, b] of balconySides) {
    band('balcony', s, low, s, top, a, b); band('top', s, top, s + thick, top, a, b); band('balcony', s + thick, top, s + thick, floor, a, b); band('soffit', s, low, back, low, a, b); band('floor', s + thick, floor, back, floor, a, b); band('rear', back, floor, back, ceiling, a, b)
  }
  for (const [way, axis, b] of [[1, 180, balconySides[0][0]], [-1, 360, balconySides[1][1]]]) {
    const [near, far] = [[b, s], [axis + way * wallAt, shell.board.s]], p = ([q, d], z) => at(q, d, z), inner = [b, back]
    quad('balcony', p(near, low), p(far, low), p(far, top), p(near, top)); quad('floor', p(near, floor), p(far, floor), p(inner, floor), p(inner, floor)); quad('soffit', p(near, low), p(far, low), p(inner, low), p(inner, low))
  }
  for (const b of [rooms.box.at[0], 540 - rooms.box.at[0]]) fin('rear', b, side[0], [low - 2, ceiling], side[1], [low - 2, ceiling])
  for (const [a, b, door] of mirrorDoor(windows, doors)) window(draw, back, [floor, high], [a, b], door)
}

export const broadcastFront = x => ({ x, y: ring(270, rooms.broadcast.s).y })
function broadcast({ quad, band, sheet }) {
  const { at: [a, b], s, z: [low, high], window: [sill, head], windows, side: [[s0, b0], [s1, b1]], side_foot: foot } = rooms.broadcast
  band('broadcast', s, low, s, high, a, b); sheet('soffit', s, low, [a, b], s + 6, low, [vipEdge(s + 6), 540 - vipEdge(s + 6)])
  for (const [x0, x1] of windows) { const bearing = x => unring({ x, y: broadcastFront(x).y }).bearing; quad('glass', ...[[x0, sill], [x1, sill], [x1, head], [x0, head]].map(([x, z]) => at(bearing(x), s - inFront, z))) }
  for (const way of [q => q, flip.main]) {
    const p = (k, z) => at(way(mix(b0, b1, k)), mix(s0, s1, k), z)
    quad('rear', p(0, foot), p(1, foot + 2), p(1, sill), p(0, sill)); quad('glass', p(0, sill), p(1, sill), p(1, head), p(0, head)); quad('rear', p(0, head), p(1, head), p(1, ceiling + 0.2), p(0, ceiling + 0.2))
  }
}

// VIP の席。左右の縁は、放送の部屋の脇の壁の足元に沿って広がる。
export const vipEdge = s => { const nodes = stadium.voids.vip.low, i = Math.max(1, nodes.findIndex(([v]) => v >= s)), [a, b] = [nodes[i - 1], nodes[i]]; return s <= nodes[0][0] ? nodes[0][1] : mix(a[1], b[1], (s - a[0]) / (b[0] - a[0])) }
export const vipSteps = rooms.vip.steps.map(([s, z], i, all) => ({ s0: s, s1: all[i + 1]?.[0] ?? rooms.vip.flat, z }))
function vip({ quad, sheet, band, fin }) {
  const { front: [frontAt, frontTop], wall, wood, rim, aisles, side, entry } = rooms.vip, wide = s => [vipEdge(s), 540 - vipEdge(s)], [[e0, z0], [e1, z1]] = entry, first = vipSteps[0]
  sheet('floor', e0, z0, wide(e0), e1, z0, wide(e1)); sheet('riser', e1, z0, wide(e1), e1, z1, wide(e1)); sheet('floor', e1, z1, wide(e1), first.s0, z1, wide(first.s0))
  for (const { s0, s1, z } of vipSteps) sheet('vipFloor', s0, z, wide(s0), s1, z, wide(s1))
  vipSteps.forEach(({ s0, z }, i) => sheet('riser', s0, vipSteps[i - 1]?.z ?? z1, wide(s0), s0, z, wide(s0)))
  for (const [a, b] of [[wide(frontAt)[0], aisles[0][0]], [aisles[0][1], aisles[1][0]], [aisles[1][1], wide(frontAt)[1]]]) band('vipRail', frontAt, first.z, frontAt, frontTop, a, b)
  for (const way of [q => q, flip.main]) { const [[s1, high], [s0, low]] = rim, p = (s, z) => at(way(vipEdge(s)), s, z); quad('vipWall', p(s0, 7.6), p(s1, 9), p(s1, high), p(s0, low)) }
  const last = vipSteps.at(-1).z, [a, b] = wall.at, flat = rooms.vip.flat
  sheet('vipFloor', flat, last, [wide(flat)[0], a], wall.back, last, [wide(wall.back)[0], a]); sheet('vipFloor', flat, last, [b, wide(flat)[1]], wall.back, last, [b, wide(wall.back)[1]])
  for (const b of wide(e0)) fin('vipWall', b, e0, [z0, z0 + shell.first_wall + 0.6], e1, [z0, z0 + shell.first_wall + 0.9])
  band('vipWall', flat, last, flat, wall.top, a, b); band('floor', flat, wall.top, wall.back, wall.top, a, b); band('wood', wall.back, wood[0], wall.back, wood[1], ...wide(wall.back))
  for (const [f, g] of [[wide(wall.back)[0], a], [b, wide(wall.back)[1]]]) band('vipWall', wall.back, last, wall.back, wood[0], f, g)
  for (const way of [q => q, flip.main]) { const [[s0, low]] = rim, s1 = rooms.broadcast.s, p = (s, z) => at(way(vipEdge(s)), s, z); quad('vipWall', p(s0, last - 0.5), p(s1, last - 0.5), p(s1, low + 0.35), p(s0, low)) }
  for (const [f, g] of mirrored([side.at])) for (let i = 0; i < 3; i++) { const s = side.s + side.depth * i, z = side.floor + side.rise * i; band('riser', s, last, s, z, f, g); band('vipFloor', s, z, i < 2 ? s + side.depth : wall.back, z, f, g); for (const e of [f, g]) fin('vipWall', e, s, [last, z + 0.5], s + side.depth, [last, z + 0.5]) }
  for (const [f, g] of mirrored([side.at])) band('vipRail', side.s, side.floor, side.s, side.rail, f, g)
}

// バックの48列の後ろの通路。
export const backPillars = both(rooms.back.pillars, flip.back), backWalls = both(rooms.back.walls, flip.back)
function behindBack({ band, block }) {
  const { back_wall: { s: [front, back], floor }, ends } = shell, { lintel, side: [, end] } = rooms.back, [a, b] = [ends.back, 180 - ends.back], thick = 0.15
  band('floor', 42.15, floor, back, floor, a, b); band('concourse', back, floor, back, ceiling, a, b)
  for (const [f, g] of [...backPillars, ...backWalls]) block('pillar', [Math.max(f, a), Math.min(g, b)], [front, end], [floor, ceiling])
  const solid = [...backPillars, ...backWalls].sort((p, q) => p[0] - q[0]); for (let i = 1; i < solid.length; i++) block('pillar', [solid[i - 1][1], solid[i][0]], [front, front + thick], [lintel, ceiling])
}

// バックの角の、後ろの壁に付く窓と板。
export const cornerPanes = both(rooms.corner_windows.windows, flip.back), cornerPanels = both(rooms.corner_windows.panels, flip.back)
function cornerWindows({ band }) {
  const { z: [low, high] } = rooms.corner_windows, s = shell.rear - inFront
  for (const [a, b] of cornerPanes) { band('windowFrame', s, low, s, high, a, b); const w = (b - a) / 4; for (let i = 0; i < 4; i++) band('frosted', s - inFront, low + 0.1, s - inFront, high - 0.1, a + w * (i + 0.02), a + w * (i + 0.98)) }
  for (const [a, b] of cornerPanels) band('panel', s, low, s, high, a, b)
  const { sheet: [q0, q1], z: [z0, z1], s: face } = shell.board; for (const [a, b] of fourCorners(q0, q1)) band('panel', face - inFront, z0, face - inFront, z1, a, b)
}

// 南北の大きな画面。way は 1 が北、-1 が南。
const across = way => (x, y, z) => ({ x: way * x, y: way * y, z })
export const clockColumn = { from: -screens.lit.y, to: -screens.lit.y + screens.clock.wide }
function screenBody({ box, quad }, way) {
  const { x, y, z, lit, depth: [north, south], heads, rail } = screens, deep = way > 0 ? north : south, place = across(way), face = (name, y0, y1, z0, z1, out) => quad(name, place(x - out, y0, z0), place(x - out, y1, z0), place(x - out, y1, z1), place(x - out, y0, z1))
  box('screenFrame', [x, x + 0.9], [-y, y], z, place); box('screenBack', [x + 0.9, x + deep], [-y, y], [z[0], z[1] - 0.05], place)
  face('clockFace', clockColumn.from, clockColumn.to, ...lit.z, 0.03); face('screen', clockColumn.to, lit.y, ...lit.z, 0.03)
  if (way > 0) for (const side of [-1, 1]) box('screenFrame', [x, x + 0.9], [side * (y - heads.wide), side * y], [z[1], heads.top], place)
  if (way > 0) for (const side of [-1, 1]) box('screenBack', [x + 0.9, x + deep], [side * (y - heads.wide), side * y], [z[1], heads.top], place)
  if (way < 0) box('rail', [x + rail.back, x + rail.back + 0.05], rail.y, [z[1], rail.top], place)
}
function screenBands({ box }, way) {
  const { bands, band_z: [low, high], lip, band_depth: deep } = screens, place = across(way)
  for (const [x, y0, y1] of bands) for (const side of y0 ? [-1, 1] : [0]) { const ys = side ? [side * y0, side * y1] : [-y1, y1]; box('bandScreen', [x, x + 0.25], ys, [low, high], place); box('top', [x, x + deep], ys, [high, lip], place); box('soffit', [x + 0.25, x + deep], ys, [low, high], place) }
}
function screenRoom({ box, quad }, way) {
  const { room: { x: [x0, x1], y, z: [low, high], pillars, pillar, window: [sill, head], box: end }, huts, z } = screens, place = across(way), all = [...new Set(pillars.flatMap(p => [p, -p]))].sort((a, b) => a - b)
  box('rear', [x0, x1], [-y, y], [low - 0.6, high], place)
  const edges = [-y, ...all, y]; for (let i = 1; i < edges.length; i++) { const y0 = edges[i - 1] + (i > 1 ? pillar / 2 : 0.3), y1 = edges[i] - (i < edges.length - 1 ? pillar / 2 : 0.3); quad('glass', ...[[y0, sill], [y1, sill], [y1, head], [y0, head]].map(([v, h]) => place(x0 - inFront, v, h))) }
  for (const p of all) box('pillar', [x0 - 0.35, x0], [p - pillar / 2, p + pillar / 2], [low - 0.6, high], place)
  box('soffit', [x0, x1 + 0.2], [-y - 0.5, y + 0.5], [high, z[0]], place)
  for (const side of [-1, 1]) box('rear', end.x, [side * end.y[0], side * end.y[1]], [15, end.top], place)
  if (way > 0) for (const side of [-1, 1]) { const { at: [cx, cy], turn: tilt, wide, z: zs, depth } = huts, a = side * tilt * Math.PI / 180, move = (x, v, h) => ({ x: cx + x * Math.cos(a) - v * Math.sin(a), y: side * cy + x * Math.sin(a) + v * Math.cos(a), z: h }); box('rear', [0, depth], [-wide / 2, wide / 2], zs, move); quad('panel', ...[[-1.7, zs[0] + 0.45], [1.7, zs[0] + 0.45], [1.7, zs[0] + 2.25], [-1.7, zs[0] + 2.25]].map(([v, h]) => move(-inFront, v, h))) }
}
