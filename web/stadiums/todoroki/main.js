import { blockOf, decks, lines, metres, place, stadium, stretch } from './geometry.js'
import { facets, mix, pairs, pen } from './pen.js'

export const size = Object.fromEntries(Object.entries(stadium.shell.main).filter(([, part]) => part?.value !== undefined).map(([key, part]) => [key, part.value]))
export const line = lines.main, END = line.at(-1).to
const { front_wall: wall, under_wall: under, low_edge: low, back1_wall: back1, concourse: hall, centre_box: box, centre_detail: room, side_walls: sides, main2_front: front2, main2_details: upper, main2_walkway: walk2, under_columns: pillars, ends, terraces: [terrace], wheelchair } = size
const GROUND = under.ground_z, EPS = 1e-4, SOUTH = ends.w1[0] + ends.thickness, NORTH = ends.w1[1] - ends.thickness

export const light = {
  main_tread: 0x9b9fa0, main_riser: 0x5f6467, main2_riser: 0x8b8e89, main_low_seats: 0xa9adae, main_low_front: 0x9fa3a0, main_low_under: 0x33383a, main_low_side: 0xbdbab2, lowgate: 0x2a2f31, lowgate_pale: 0xa9aca6,
  main1_front_wall: 0xb4b9b6, main_wall_cap: 0xc6cac6, main_end: 0xa3a7a1, mainrecess: 0x656a62, maindoor: 0x1b1f26, maindoor_white: 0xd5d8d2, maindoor_shutter: 0x6b878d, maindoor_glass: 0x1d3341, maindoor_curtain: 0x59676a, maindoor_dark: 0x10141a, tunnel: 0x8a8a70,
  mainback1: 0xb9bbb5, main1_white_panel: 0xecf3f6, main1_wheelchair: 0x8b8f8e, curvewall: 0x929992, main1_vip_floor: 0x7d8286, main1_vip_wall: 0xebede7, glassroom: 0x22303a, glassroom_curtain: 0x7d8268, glassroom_column: 0xa9ada7, whitebelt: 0xebede7, upperroom: 0x1b242b, upperroom_column: 0x4f5659, upperroom_lodge: 0xcfd4cc, louver: 0x24282a, louver_wood: 0xb99a68,
  mainconc: 0x2f3536, mainconc_floor: 0x5f6466, greenwall: 0x4aa52c, conclattice: 0x4a3f33, mainshop: 0xd9dcd6, mainshop_yellow: 0xc9c63a, mainshop_mouth: 0x3b3f3c, main_conc_door: 0x15191c, main_column: 0xa2a69f, underdeck: 0x32383a,
  main2_front_wall: 0xbcc2bc, main2_walk: 0x8a8f90, main2_white_panel: 0xe9eef0, main2_number_wall: 0x3d4246, main2_vom: 0xa7aba5, main2_vom_pale: 0xd3d5cf, main2_vom_dark: 0x1a1e20, main2_vom_shade: 0x4a4e4c, main2_ledge: 0xdfe2dd, mainback2: 0xa7aba5,
  main1_desk: 0x2d3f54, main1_desk_top: 0xc9cccb, main2_desk: 0x50555a, main2_desk_top: 0x7a7e7d, main_wood_deck: 0xb69688, main_wood_floor: 0x8f8a80, main_wood_riser: 0xa98a78, main_wood_dark: 0x7a4a36, main_ramp: 0x4d5355
}

const along = (poly, w) => { const k = poly.findIndex(([v], i) => i && w <= v && v > poly[i - 1][0]), [[a, p], [b, q]] = k < 0 ? poly.slice(-2) : [poly[k - 1], poly[k]]; return b > a ? mix(p, q, (w - a) / (b - a)) : q }
const crossings = (poly, s) => pairs(poly).flatMap(([[a, p], [b, q]]) => b > a && (p - s) * (q - s) < 0 ? [a + (b - a) * (s - p) / (q - p)] : [])
const [[rampW, , rampZ], [rampEndW, rampEndS, rampEndZ]] = stadium.shell.annex.north_ramp_wall.value.line_w_s_z
const [, [frontA, frontS], [frontB]] = box.front_wall.line_w_s, [roomA, roomB] = box.w
const roomWall = [[roomA, box.glass_s], [frontA, frontS], [frontB, frontS], [roomB, box.glass_s]]
const boardS = size.main1_white_boards[0].s, nookA = hall.middle[0], nookB = hall.middle[1] - 0.5
const ahead1 = [[SOUTH, 0], [rampW, 0], [rampEndW, rampEndS]], behind1 = [[SOUTH, back1.s], [nookA, back1.s], [nookA, boardS], [roomA, boardS], ...roomWall, [roomB, boardS], [nookB, boardS], [nookB, back1.s], [END, back1.s]]
const flatLine = s => [[0, s], [END + 1, s]], behind2 = upper.rows_end

const stepsOf = key => { const list = [...decks[key].rows].map(([row, { s, floor }]) => ({ row, s, front: s - size.step_front, floor })); return list }
export const rows1 = stepsOf('main1'), rows2 = [...stepsOf('main2'), { row: 207, s: walk2.s[0] + 0.4, front: walk2.s[0], floor: walk2.floor_z }].sort((a, b) => a.row - b.row)
rows1[0].front = wall.thickness; rows2[0].front = front2.s + front2.thickness
const nextOf = (rows, i, end) => rows[i + 1]?.front ?? end
const { press } = upper
export const tables = stadium.desks.items.map(t => t.press ? { deck: 'main2', rows: press.rows, w: Array.from({ length: press.count }, (_, k) => [press.first_w + press.step * k, press.first_w + press.step * k + press.wide]) } : t)
const lastDesk = tables.at(-1).w.at(-1)
tables.push({ deck: 'main2', rows: press.north_rows, w: [lastDesk] })
export const mouths = Object.values(upper.mouths)
const inMouth = row => mouths.filter(m => row >= 208 && (m.top_z !== null || row <= 213)).map(m => m.w)
export function lanes(key, { row, s }) {
  const deck = decks[key], here = tables.filter(t => t.deck === key && row >= t.rows[0] && row <= t.rows[1]), half = w => deck.aisle / 2 / stretch(line, w, s)
  let list = deck.aisles.map(w => [w - half(w), w + half(w)])
  for (const { w } of here) { const [from, to] = [w[0][0], w.at(-1)[1]]; list = list.filter(([a, b]) => !((a + b) / 2 > from && (a + b) / 2 < to)).map(([a, b]) => a < from && b > from ? [a, from] : a < to && b > to ? [to, b] : [a, b]); list.push(...pairs(w).map(([p, q]) => [p[1], q[0]])) }
  if (key === 'main2' && row >= 208) list.push(...press.north_lanes.filter(([a, b]) => !list.some(([p, q]) => p < b - 0.1 && q > a + 0.1)))
  list.push([key === 'main1' ? SOUTH : 0, blockOf(key === 'main1' ? '101' : '201').w[0]])
  return without(list, key === 'main2' ? inMouth(row) : []).sort((a, b) => a[0] - b[0])
}
const without = (list, holes) => holes.reduce((left, [p, q]) => left.flatMap(([a, b]) => p >= b || q <= a ? [[a, b]] : [[a, p], [q, b]].filter(([x, y]) => y - x > 0.02)), list)
export const between = (list, from = SOUTH, to = NORTH) => without([[from, to]], list)

function slabs(add, ahead, behind) {
  const at = (w, s, z) => place(line, w, s, z), run = (w, s) => metres(line, -100, w, s)
  return (riser, tread, [from, to], [s0, s1], [low, z]) => {
    const inner = [...ahead, ...behind].map(([w]) => w).concat([s0, s1].flatMap(s => [...crossings(ahead, s), ...crossings(behind, s)])).filter(w => w > from + 0.02 && w < to - 0.02)
    const cuts = [...new Set([...facets('main', from, to), ...inner])].sort((a, b) => a - b).filter((w, i, all) => !i || w - all[i - 1] > 0.01)
    for (const [a, b] of pairs(cuts)) {
      const [p, q] = [a + EPS, b - EPS], [fa, fb] = [p, q].map(w => Math.max(s0, along(ahead, w))), [ba, bb] = [p, q].map(w => Math.min(s1, along(behind, w))), mid = (a + b) / 2
      if (riser && s0 > along(ahead, mid) - EPS && s0 < along(behind, mid) - 0.01 && z > low) add(riser, [at(a, s0, low), at(b, s0, low), at(b, s0, z), at(a, s0, z)], [run(a, s0), 0, run(b, s0), 0, run(b, s0), 1, run(a, s0), 1])
      if (tread && ba + bb > fa + fb + 0.01) add(tread, [at(a, fa, z), at(b, fb, z), at(b, Math.max(bb, fb), z), at(a, Math.max(ba, fa), z)], [run(a, fa), 0, run(b, fb), 0, run(b, bb), 1, run(a, ba), 1])
    }
  }
}
function laneSteps(draw, slab, lane, [front, next, end], [low, z, high], name = 'main_aisle', first = name) {
  const half = next === null ? end : next - (next - front) / 2
  slab(first, first, lane, [front, half], [low, z])
  if (next === null) return
  const mid = (z + high) / 2; slab(name, name, lane, [half, next], [z, mid])
  for (const w of lane) draw.fin(name, w, [[half, z], [next, z], [next, mid], [half, mid]])
}

function seating1(add, draw, fine) {
  const slab = slabs(add, ahead1, behind1), wood = [decks.main1.aisles.at(-2) + 0.35], boxes = [wood[0], decks.main1.aisles.at(-1) - 0.35], after = [decks.main1.aisles.at(-1) + 0.35, NORTH]
  rows1.forEach((step, i) => {
    const { front, floor } = step, next = nextOf(rows1, i, back1.s), low1 = i ? rows1[i - 1].floor : wall.bottom_z
    if (!fine) { for (const span of [[SOUTH, wood[0]], [boxes[1], after[0]]]) slab('main_riser', 'main_tread', span, [front, next], [low1, floor]); woods(slab, i, boxes, after, low1); return }
    const list = lanes('main1', step)
    for (const span of between(list, SOUTH, wood[0] + 0.02)) slab('main_riser', 'main_tread', span, [front, next], [low1, floor])
    for (const lane of list) { laneSteps(draw, slab, lane, [front, i + 1 < rows1.length ? next : null, back1.s - 0.9], [low1, floor, rows1[i + 1]?.floor]) }
    woods(slab, i, boxes, after, low1)
  })
  if (!fine) return
  const top = rows1.at(-1).floor, mid = (top + hall.floor_z) / 2
  for (const lane of lanes('main1', rows1.at(-1)).filter(([a, b]) => b < nookA + 0.01 || a > nookB - 0.1)) { draw.strip('main_aisle', [[back1.s - 0.9, top], [back1.s - 0.9, mid], [back1.s - 0.45, mid], [back1.s - 0.45, hall.floor_z], [back1.s + back1.thickness, hall.floor_z]], ...lane); for (const w of lane) draw.fin('main_aisle', w, [[back1.s - 0.9, top], [back1.s, top], [back1.s, hall.floor_z], [back1.s - 0.9, mid]]) }
}
function woods(slab, i, boxes, after, low1) {
  const { row, front, floor } = rows1[i], pair = i > 0 && rows1[i + 1]; if (row % 2 && i) return
  const end = nextOf(rows1, pair ? i + 1 : i, back1.s), before = i ? rows1[i - 1].floor : low1, z = pair ? pair.floor : floor
  slab(row >= stadium.shell.chairs.wood_dark_from ? 'main_wood_dark' : 'main_wood_riser', 'main_wood_floor', boxes, [front, end], [before, z])
  if (row >= 116) slab('main_wood_dark', 'main_wood_floor', after, [front, end], [row === 116 ? size.north_platforms[0].floor_z : before, z])
}

function seating2(add, draw, fine) {
  const slab = slabs(add, flatLine(0), behind2)
  rows2.forEach((step, i) => {
    const { row, front, floor } = step, next = nextOf(rows2, i, upper.rows_end[0][1]), low2 = i ? rows2[i - 1].floor : front2.bottom_z, holes = inMouth(row), tread = row === 207 ? 'main2_walk' : 'main_tread'
    const open = lanes('main2', step), glow = upper.glow_rows.includes(row)
    if (!fine) { for (const span of without([[0, NORTH]], holes)) slab('main2_riser', tread, span, [front, next], [low2, floor]); return }
    for (const span of without([[0, NORTH]], [...open, ...holes])) slab('main2_riser', tread, span, [front, next], [low2, floor])
    for (const lane of open) laneSteps(draw, slab, lane, [front, row === 216 ? null : next, next], [low2, floor, rows2[i + 1]?.floor], 'main2_aisle', glow ? 'main2_glow' : 'main2_aisle')
  })
  const [wing, middle] = upper.shelf_z, [, , [shelfW, shelfS], , [pressW, pressS], [pressEnd]] = upper.rows_end, back = upper.back_wall.s
  draw.band('main2_riser', [shelfS, rows2.find(r => r.row === 212).floor], [shelfS, wing], shelfW, pressW); draw.band('main_tread', [shelfS, wing], [back, wing], shelfW, pressW)
  const [bench] = [rows2.find(r => r.row === 210).floor], lit = press.ledge.map(([a, b]) => [Math.max(a, mouths[1].w[1]), Math.min(b, pressEnd)])
  for (const span of without([[mouths[1].w[1], pressEnd]], lit)) draw.band('main2_riser', [pressS, bench], [pressS, middle], ...span)
  for (const span of lit) { draw.band('main2_riser', [pressS, bench], [pressS, press.ledge_z[0]], ...span); draw.band('main2_ledge', [pressS, press.ledge_z[0]], [pressS, middle], ...span) }
  draw.band('main2_ledge', [pressS, middle], [pressS + 0.4, middle], mouths[1].w[1], pressEnd)
  for (const [w, low2] of [[shelfW, wing], [pressEnd, middle]]) for (const { front, floor, row } of rows2) if (floor > low2) { const next = nextOf(rows2, rows2.findIndex(r => r.row === row), back); draw.fin('main2_riser', w, [[front, low2], [next, low2], [next, floor], [front, floor]]) }
}
export const deckLine = s => { const [a, b] = [rows2.find(r => r.row === 208), rows2.at(-1)]; return mix(a.floor, b.floor, (s - a.front) / (b.front - a.front)) }

const cap = 'main_wall_cap'
const lowStart = Math.max(low.w[0], blockOf('014').w[0] + 0.05)
export const lowSpans = [[lowStart, low.gate[0]], [low.gate[1], low.w[1]]]
export const lowRows = stepsOf('low').map((r, i, all) => ({ ...r, front: r.s - (all[1].s - all[0].s) * size.step_front / 0.85 })), lowWallS = Math.max(0, lowRows.at(-1).s + 0.22)
const LOW_WALL = 0.13, gateHalf = size.front_wall_gates.width / 2, gates = size.front_wall_gates.w.slice(0, 2).map(w => [w - gateHalf, w + gateHalf]), laneHalf = decks.low.aisle / 2
export const lowLanes = low.aisles.map(w => [w - laneHalf, w + laneHalf])
export const wallSpans = { north: NORTH, front: [...without([[ends.w1[0], lowStart]], gates), low.gate, [low.w[1], rampW]].map(span => [span, wall.thickness / 2]).concat(lowSpans.flatMap(span => without([span], lowLanes)).map(span => [span, lowWallS + LOW_WALL / 2])) }
function frontWall(draw, fine) {
  const { top_z: top, bottom_z: bottom, thickness: deep } = wall, first = rows1[0].floor, cuts = fine ? gates : []
  const piece = ([a, b], s, foot, thick) => { draw.band('main1_front_wall', [s, foot], [s, top], a, b); draw.strip(cap, [[s, top], [s + thick, top]], a, b); if (!fine) return; draw.band(cap, [s + thick, first], [s + thick, top], a, b); for (const w of [a, b]) draw.fin(cap, w, [[s, foot], [s + thick, foot], [s + thick, top], [s, top]]) }
  for (const span of [...without([[ends.w1[0], lowStart]], cuts), low.gate, [low.w[1], rampW]]) piece(span, 0, bottom, deep)
  for (const gate of cuts) draw.band('main_front_gate', [deep / 2, bottom], [deep / 2, top], ...gate)
  for (const span of lowSpans) for (const part of fine ? without([span], lowLanes) : [span]) piece(part, lowWallS, lowRows.at(-1).floor, LOW_WALL)
  recess(draw, fine)
}
const doorNames = { dark: 'maindoor_dark', shutter: 'maindoor_shutter', white: 'maindoor_white', black: 'maindoor', glass: 'maindoor_glass', curtain: 'maindoor_curtain', half: 'maindoor' }
function recess(draw, fine) {
  const { back_s: back, openings } = under, top = wall.bottom_z, doors = openings.map(([, a, b]) => [a, b])
  const spans = [[ends.w1[0], Math.max(lowStart, low.under_w[0])], under.w]
  for (const span of spans) { draw.band('mainrecess', [0, top], [back, top], ...span); if (fine) draw.band('mainrecess', [0, GROUND + 0.01], [back, GROUND + 0.01], ...span); for (const part of without([span], doors)) draw.band('mainrecess', [back, GROUND], [back, top], ...part) }
  for (const w of spans.flat()) draw.fin('mainrecess', w, [[0, GROUND], [back, GROUND], [back, top], [0, top]])
  draw.box('mainrecess', [under.column_w - 0.12, under.column_w + 0.12], [0.02, 0.26], [GROUND, top], ['top', 'bottom'])
  for (const [what, a, b] of openings) {
    if (what === 'porch') { porch(draw, [a, b], fine); continue }
    const name = doorNames[what], deep = what === 'dark' ? 3 : 0
    if (deep && fine) for (const w of [a, b]) draw.fin(name, w, [[back, GROUND], [back + deep, GROUND], [back + deep, top], [back, top]])
    if (deep) { draw.band(name, [back, GROUND + 0.01], [back + deep, GROUND + 0.01], a, b); draw.band(name, [back, top], [back + deep, top], a, b) }
    if (what === 'half') draw.band('maindoor_white', [back - 0.03, GROUND], [back - 0.03, 0.8], a, b)
    draw.band(name, [back + deep, GROUND], [back + deep, top], a, b)
  }
}
function porch(draw, [a, b], fine) {
  const { back_s: near, porch: { back_s: back, columns_w: columns, column: [wide, s0, s1], doors, glass, mouth, mouth_s: deep, lamps_w: lamps, lamps_s: at } } = under, top = wall.bottom_z
  const room = (name, [w0, w1], [p, q]) => { draw.band(name, [p, top], [q, top], w0, w1); if (fine) draw.band(name, [p, GROUND + 0.01], [q, GROUND + 0.01], w0, w1); for (const w of [w0, w1]) draw.fin(name, w, [[p, GROUND], [q, GROUND], [q, top], [p, top]]) }
  room('mainrecess', [a, b], [near, back]); room('tunnel', mouth, [back, deep]); draw.band('tunnel', [deep, GROUND], [deep, top], ...mouth)
  for (const part of without([[a, b]], [...doors, ...glass, mouth])) draw.band('mainrecess', [back, GROUND], [back, top], ...part)
  for (const part of [...doors, ...glass]) draw.band('maindoor_glass', [back, GROUND], [back, top], ...part)
  for (const w of columns) draw.box('mainrecess', [w - wide / 2, w + wide / 2], [s0, s1], [GROUND, top], ['top', 'bottom'])
  if (fine) for (const w of lamps) draw.band('underdeck_lamp', [at, top - 0.02], [at + 0.15, top - 0.02], w - 0.12, w + 0.12)
}
function endWalls(draw) {
  const deep = ends.thickness, roof = k => k ? hall.ceiling_z : front2.bottom_z
  for (const [w0, [[s0, z0], [s1, z1]], foot] of [[ends.w1[0], ends.top1, () => GROUND], [NORTH, ends.north1, () => GROUND], [ends.w2[0], ends.top2, roof], [NORTH, ends.top2, roof]]) {
    const w1 = w0 + deep
    for (const w of [w0, w1]) draw.fin('main_end', w, [[s0, foot(0)], [s1, foot(1)], [s1, z1], [s0, z0]])
    draw.band('main_wall_cap', [s0, z0], [s1, z1], w0, w1); draw.band('main_end', [s0, foot(0)], [s0, z0], w0, w1)
  }
}

function lowStand(draw, fine) {
  const base = low.base_z, first = lowRows[0], last = lowRows.at(-1), back = lowWallS, top = wall.top_z, end = back + LOW_WALL
  const tilt = (last.floor - first.floor) / (last.front - first.front), bend = [last.s, Math.min(top, last.floor + low.fence_high + (last.s - last.front) * tilt)], under = s => mix(base, top - low.plate_low, (s - first.front) / (end - first.front))
  const edge = [[first.front, first.floor + low.fence_high], bend, [end, top]]
  for (const span of lowSpans) {
    draw.band('main_low_front', [first.front, base], [first.front, first.floor], ...span)
    for (const part of fine ? without([span], lowLanes) : [span]) lowRows.forEach(({ front, floor }, i) => { const next = lowRows[i + 1]?.front ?? back; if (i) draw.band('main_low_seats', [front, lowRows[i - 1].floor], [front, floor], ...part); draw.band('main_low_seats', [front, floor], [next, floor], ...part) })
    for (const w of span) { for (const [p, q] of [edge.slice(0, 2), edge.slice(1)]) { draw.fin('main_low_side', w, [[p[0], under(p[0])], [q[0], under(q[0])], q, p]); draw.band(cap, p, q, w - 0.05, w + 0.05) } const inside = w + (w === span[0] ? 0.3 : -0.3); draw.fin('main_low_under', inside, [[first.front + 0.02, base], [back + LOW_WALL, base], [back + LOW_WALL, rows1[0].floor - 0.05], [first.front + 0.02, first.floor - 0.02]]) }
  }
  if (!fine) return
  for (const [a, b] of lowLanes) {
    const steps = lowRows.slice(1).flatMap(({ front, floor }, i) => [[front - 0.4, (floor + lowRows[i].floor) / 2], [front, floor]]), last = lowRows.at(-1), rise = rows1[0].floor - last.floor, n = Math.max(1, Math.round(rise / 0.16)), from = last.front + 0.25, to = back + LOW_WALL
    for (let k = 1; k <= n; k++) steps.push([mix(from, to, k / n), last.floor + rise * k / n])
    let [s0, z0] = [first.front, first.floor]
    for (const [s, z] of steps) { draw.band('main_low_stair', [s0, z0], [s, z0], a, b); draw.band('main_low_stair', [s, z0], [s, z], a, b); if (z > z0) for (const w of [a, b]) draw.fin('main_low_stair', w, [[s, base], [s + 0.4, base], [s + 0.4, z], [s, z]]); [s0, z0] = [s, z] }
    draw.band('main_low_stair', [s0, z0], [s0 + 0.12, z0], a, b)
  }
}
function lowGate(draw, fine) {
  const [a, b] = low.gate, back = low.gate_back_s, [beam] = low.gate_beam_z
  draw.band('lowgate', [0, beam], [back, beam], a, b); draw.band('lowgate', [back, GROUND], [back, beam], a, b); draw.fin('lowgate_pale', a, [[0, GROUND], [back, GROUND], [back, beam], [0, beam]]); draw.fin('lowgate', b, [[0, GROUND], [back, GROUND], [back, beam], [0, beam]])
  if (!fine) return
  draw.band('lowgate', [0, GROUND + 0.01], [back, GROUND + 0.01], a, b); draw.box('lowgate_pale', [low.gate_column_w - 0.18, low.gate_column_w + 0.18], [1, 1.36], [GROUND, beam], ['top', 'bottom']); draw.band('lowgate_pale', [back - 0.1, GROUND], [back - 0.1, beam - 0.1], a + 0.4, a + 1.3)
}

function backWall1(draw, fine) {
  const { s, thickness: deep, top_z: top } = back1, foot = rows1.at(-1).floor, open = lanes('main1', rows1.at(-1))
  for (const span of back1.w) for (const [a, b] of fine ? without([span], open) : [span]) {
    draw.strip('mainback1', [[s, foot], [s, top], [s + deep, top], [s + deep, hall.floor_z]], a, b); if (fine) for (const w of [a, b]) draw.fin('mainback1', w, [[s, foot], [s + deep, foot], [s + deep, top], [s, top]])
  }
  for (const wing of [[SOUTH, nookA], [nookB, NORTH]]) draw.band('mainback1', [s, foot], [s, hall.floor_z], ...wing)
  for (const panel of whitePanels()) draw.band('main1_white_panel', [panel.s, panel.z[0]], [panel.s, panel.z[1]], ...panel.w)
}
function whitePanels() {
  const { long, counts } = size.white_board_sizes, rest = size.main1_white_boards.at(-1), out = []
  counts.forEach((n, i) => { const { centre, s, z } = size.main1_white_boards[i], wide = long / stretch(line, centre, s); for (let k = 0; k < n; k++) { const w = centre + (k - (n - 1) / 2) * wide; out.push({ s, z, w: [w - wide / 2 + 0.03, w + wide / 2 - 0.03] }) } })
  for (const [a, b] of between(lanes('main1', rows1.at(-1)), ...rest.w)) if (b - a > 1.5) for (const [p, q] of [[a + 0.06, (a + b) / 2 - 0.02], [(a + b) / 2 + 0.02, b - 0.06]]) out.push({ s: rest.s, z: rest.z, w: [p, q] })
  return out
}
const { south, north } = sides, tallWalls = [[[nookA, south[0][1], south[0][2]], ...south.slice(1)], [...north.slice(0, 2), [nookB, north[2][1], north[2][2]]]]
const nookSpans = [[nookA, terrace.w[0] - 0.4], [sides.fence_w[1], nookB]], nookRows = rows1.filter(r => r.row >= 113 && r.row <= 116).map(({ front, floor }, i) => ({ s: i ? front : boardS, floor }))
const chairRow = (a, b, n, s, z) => Array.from({ length: n }, (_, k) => ({ w: mix(a, b, (k + 0.5) / n), s, z }))
// 並びごとの、選べない青い椅子 { w, s, z }。w と s は座る人の位置、z は床の高さ。
export const guestRows = {
  vip: box.seats.rows_s.flatMap((s, i) => room.groups.map(([a, b], g) => chairRow(a, b, room.chairs[g], s, box.seats.floor_z[i]))),
  nook: nookSpans.flatMap(([a, b]) => nookRows.map(({ s, floor }) => chairRow(a + 0.35, b - 0.35, 6, s + 0.5, floor)))
}
function sideRooms(add, draw, fine) {
  const at = (w, s, z) => place(line, w, s, z), top = tallWalls[0][0][2], foot = rows1.at(-10).floor, [highZ, lowZ] = wheelchair.terrace_floor_z, back = hall.middle_back_s, lid = room.upper_floor_z
  const zones = [[nookA, terrace.w[0] - 0.4, highZ], [terrace.w[0] - 0.4, roomA, lowZ], [roomB, sides.fence_w[1], lowZ], [sides.fence_w[1], nookB, highZ]]
  const behind = [[0, 0], [tallWalls[0][0][0], tallWalls[0][0][1]], ...tallWalls.flat().map(([w, s]) => [w, s]), [END, 14]], slab = slabs(add, flatLine(0), behind)
  for (const [a, b, z] of zones) if (z === lowZ) slab('main1_wheelchair', 'main1_wheelchair', [a, b], [boardS, south[0][1]], [foot, z]); else nookRows.forEach(({ s, floor }, i) => slab('main_riser', 'main1_wheelchair', [a, b], [s, nookRows[i + 1]?.s ?? south[0][1]], [i ? nookRows[i - 1].floor : foot, floor]))
  for (const w of [zones[1][0], zones[3][0]]) nookRows.forEach(({ s, floor }, i) => { const next = nookRows[i + 1]?.s ?? south[0][1]; draw.fin('main1_wheelchair', w, [[s, lowZ], [next, lowZ], [next, floor], [s, floor]]) })
  for (const wallLine of tallWalls) for (const [[w0, s0, z0], [w1, s1, z1]] of pairs(wallLine)) add('curvewall', [at(w0, s0, lowZ - 0.4), at(w1, s1, lowZ - 0.4), at(w1, s1, z1), at(w0, s0, z0)], [w0, 0, w1, 0, w1, 1, w0, 1])
  for (const w of [nookA, nookB]) {
    rows1.forEach(({ front, floor }, i) => { const next = nextOf(rows1, i, back1.s); if (next > boardS && fine) draw.fin('curvewall', w, [[Math.max(front, boardS), highZ - 0.7], [next, highZ - 0.7], [next, floor], [Math.max(front, boardS), floor]]) })
    draw.fin('curvewall', w, [[south[0][1], highZ], [back, highZ], [back, top], [south[0][1], top]]); draw.fin('mainconc', w, [[back, hall.floor_z], [hall.back_s, hall.floor_z], [hall.back_s, hall.ceiling_z], [back, hall.ceiling_z]])
  }
  const [lodgeA, lodgeB] = room.lodges
  draw.band('mainconc_floor', [south[0][1], top], [back, top], nookA, lodgeA[0]); draw.band('mainconc_floor', [south[0][1], top], [back, top], lodgeB[1], nookB)
  const over = slabs(add, [[0, 30], [south[1][0], 30], [south[1][0], south[1][1]], [roomA, box.glass_s], [roomB, box.glass_s], [north[1][0], north[1][1]], [north[1][0], 30], [END, 30]], flatLine(20))
  over(null, 'mainconc_floor', [south[1][0], north[1][0]], [box.glass_s, south[1][1] + 0.1], [0, lid])
  for (const [a, b] of [[nookA, lodgeA[0]], [lodgeB[1], nookB]]) draw.band('mainconc', [back, top], [back, hall.ceiling_z], a, b)
  for (const w of [lodgeA[0], lodgeB[1]]) draw.fin('mainconc', w, [[south[1][1], lid], [back, lid], [back, hall.ceiling_z], [south[1][1], hall.ceiling_z]])
  const [wa, wb] = sides.louver, [z0, z1] = sides.louver_z
  for (const [a, b, name] of [[wa, sides.wood[0], 'louver'], [...sides.wood, 'louver_wood'], [sides.wood[1], wb, 'louver']]) if (b > Math.max(a, nookA)) draw.band(name, [sides.louver_s, z0], [sides.louver_s, z1], Math.max(a, nookA), b)
}

function centre(add, draw) {
  const { glass_s: glass, window_top_z: top, seats } = box, [beltLow, beltTop] = room.belt_z, at = (w, s, z) => place(line, w, s, z), lid = room.upper_floor_z, deepS = room.upper_s, ceiling = hall.ceiling_z
  const slab = slabs(add, roomWall, flatLine(glass)), floors = seats.floor_z.map((z, i) => [seats.rows_s[i] - size.step_front, z])
  floors[0][0] = frontS
  floors.forEach(([s, z], i) => slab(i ? 'main1_vip_floor' : null, 'main1_vip_floor', [roomA, roomB], [s, floors[i + 1]?.[0] ?? glass], [i ? floors[i - 1][1] : z, z]))
  const foot = room.front_foot_z - 0.75, high = [room.floor_z, box.front_wall.top_z, box.front_wall.top_z, room.floor_z], inner = roomWall.map(([w, s], i) => [w + [0.15, 0.1, -0.1, -0.15][i], s + (i % 3 ? 0.15 : 0)])
  pairs(roomWall).forEach(([[w0, s0], [w1, s1]], i) => {
    const [p, q] = [inner[i], inner[i + 1]]; add('main1_vip_wall', [at(w0, s0, foot), at(w1, s1, foot), at(w1, s1, high[i + 1]), at(w0, s0, high[i])], [w0, 0, w1, 0, w1, 1, w0, 1])
    add('main1_vip_wall', [at(w0, s0, high[i]), at(w1, s1, high[i + 1]), at(...q, high[i + 1]), at(...p, high[i])], [w0, 1, w1, 1, w1, 1, w0, 1]); add('main1_vip_wall', [at(...p, foot), at(...q, foot), at(...q, high[i + 1]), at(...p, high[i])], [w0, 0, w1, 0, w1, 1, w0, 1])
  })
  const sill = seats.floor_z[2], panes = without([[roomA, roomB]], room.columns)
  for (const pane of panes) for (const part of without([pane], room.curtain)) draw.band('glassroom', [glass, sill], [glass, top], ...part)
  for (const part of room.curtain) draw.band('glassroom_curtain', [glass, sill], [glass, top], ...part)
  for (const w of room.columns) draw.box('glassroom_column', w, [glass - 0.25, glass + 0.1], [sill, top], ['top', 'bottom', 'back'])
  draw.band('whitebelt', [glass - 0.02, beltLow], [glass - 0.02, beltTop], roomA, roomB); draw.band('whitebelt', [glass - 0.02, beltTop], [glass + 0.2, beltTop], roomA, roomB)
  const [upA, upB] = room.upper
  draw.band('upperroom', [deepS, lid], [deepS, ceiling], upA, upB)
  for (const w of room.upper_columns) draw.box('upperroom_column', [w - 0.12, w + 0.12], [deepS - 0.3, deepS - 0.06], [lid, ceiling], ['top', 'bottom'])
  for (const lodge of room.lodges) draw.band('upperroom_lodge', [south[1][1] + 0.05, lid], [south[1][1] + 0.05, ceiling], ...lodge)
  for (const w of [upA, upB]) draw.fin('upperroom_lodge', w, [[deepS, lid], [south[1][1] + 0.05, lid], [south[1][1] + 0.05, ceiling], [deepS, ceiling]])
}

const lampSpots = [12.6, 16.4, 22.4].flatMap(s => Array.from({ length: 27 }, (_, i) => [3 + i * 6, s])).filter(([w, s]) => s < 16 || w < nookA - 1 || w > nookB + 1)
function concourse(draw, fine) {
  const { floor_z: floor, back_s: back, ceiling_z: ceiling, ceiling_s: near } = hall, wings = [[ends.w2[0], nookA], [nookB, NORTH]]
  draw.band('underdeck', [near, ceiling], [back + 0.25, ceiling], ends.w2[0], ends.w2[1])
  const holes = hall.open.map(([a, b]) => [a, b]), marks = [...hall.green, ...hall.lit, ...hall.doors, ...hall.shop, ...hall.lattice].map(([a, b]) => [a, b])
  for (const wing of wings) { draw.band('mainconc_floor', [back1.s, floor], [back, floor], ...wing); for (const part of without([wing], [...holes, ...marks])) draw.band('mainconc', [back, floor], [back, ceiling], ...part) }
  for (const [a, b, z0, z1] of hall.open) { if (z0 > floor) draw.band('mainconc', [back, floor], [back, z0], a, b); if (z1 < ceiling) draw.band('mainconc', [back, z1], [back, ceiling], a, b) }
  const door = (name, [a, b], z0, z1) => { if (z0 > floor) draw.band('mainconc', [back, floor], [back, z0], a, b); draw.band(name, [back, z0], [back, z1], a, b); if (z1 < ceiling) draw.band('mainconc', [back, z1], [back, ceiling], a, b) }
  for (const span of hall.green) door('greenwall', span, floor, ceiling)
  for (const [a, b, z0, z1] of hall.lit) door('maindoor_white', [a, b], z0, z1)
  for (const span of hall.doors) door('main_conc_door', span, floor, floor + 2.1)
  for (const span of hall.lattice) door('conclattice', span, floor, ceiling - 0.4)
  for (const [a, b, tone] of hall.shop) door(tone === 'yellow' ? 'mainshop_yellow' : 'mainshop', [a, b], floor, ceiling - 0.3)
  for (const span of hall.shop_mouths) draw.band('mainshop_mouth', [back - 0.12, floor + 0.95], [back - 0.12, floor + 1.95], ...span)
  for (const w of [ends.w2[0], NORTH]) draw.fin('mainconc', w, [[back1.s, floor], [back, floor], [back, ceiling], [back1.s, ceiling]])
  if (fine) for (const span of hall.ledge) draw.band('concledge', [back - 0.25, hall.ledge_z], [back - 0.13, hall.ledge_z], ...span)
  const half = pillars.size / 2
  for (const w of stadium.shell.roof.main_columns.value.w) { const c = Math.min(END - half, Math.max(half, w)); draw.box('main_column', [c - half, c + half], [pillars.s - half, pillars.s + half], [floor, ceiling], ['top', 'bottom']) }
  if (fine) for (const [w, s] of lampSpots) draw.band('underdeck_lamp', [s, ceiling - 0.02], [s + 0.3, ceiling - 0.02], w, w + 0.3)
}

function front(draw, fine) {
  const { s, thickness: deep, top_z: top, bottom_z: bottom } = front2, inside = rows2[0].floor
  draw.band('main2_front_wall', [s, bottom], [s, top], ...ends.w2); draw.band(cap, [s, top], [s + deep, top], ...ends.w2); draw.band('underdeck', [s, bottom], [hall.ceiling_s, hall.ceiling_z], ...ends.w2)
  if (fine) draw.band(cap, [s + deep, inside], [s + deep, top], ...ends.w2)
  const { s: rear, top_z: curb, thickness } = upper.back_wall, floor = rows2.at(-1).floor
  for (const span of without([[0, upper.rows_end[1][0]], [upper.rows_end[5][0], NORTH]], [mouths[2].w])) draw.strip('mainback2', [[rear, floor], [rear, curb], [rear + thickness, curb], [rear + thickness, floor]], ...span)
}
const boards2 = () => {
  const row = rows2.find(r => r.row === 206), wide = upper.board_w, out = [], holed = [mouths[0], mouths[3]], gate = mouths[2].w
  for (const [a, b] of between(lanes('main2', row))) {
    if (b - a < 1.5) continue
    if (a < gate[1] && b > gate[0]) out.push([109.8, 110.3], [111.3, 112.3], [113.0, 113.5])
    else if (holed.some(m => a < m.w[1] && b > m.w[0])) for (let k = 0; k < 4; k++) out.push([a + 0.05 + k * (b - a - 0.55) / 3, a + 0.5 + k * (b - a - 0.55) / 3])
    else out.push([a + 0.05, a + 0.05 + wide], [b - 0.05 - wide, b - 0.05])
  }
  return out
}
export const railed = () => between(lanes('main2', rows2.find(r => r.row === 208))).filter(([a, b]) => b - a > 1.5 && (b < tables[1].w[0][0] || a > mouths[2].w[1])).flatMap(span => without([span], mouths.map(m => m.w))).filter(([a, b]) => b - a > 0.6)
function fittings2(draw, fine) {
  const { board_s: s, board_z: [z0, z1], mid_rail_z: [mid] } = upper
  for (const span of boards2()) draw.band('main2_white_panel', [s, z0], [s, z1], ...span)
  for (const span of railed()) draw.band('main2_number_wall', [walk2.rail_s, walk2.floor_z + 0.04], [walk2.rail_s, mid], ...span)
  mouths.forEach((mouth, i) => vomitory(draw, mouth, fine, i ? 'main2_vom_shade' : 'main2_vom_pale'))
}
function vomitory(draw, { w: [a, b], beam_s: beam, beam_z: [z0, z1], top_z: top }, fine, inner) {
  const near = rows2.find(r => r.row === 208).front, floor = upper.vom_floor_z, back = upper.vom_back_s, rear = upper.back_wall.s, deep = 0.15, over = 0.3, lip = s => deckLine(s) + over, through = top !== null && top < 17
  for (const [w, w2] of [[a, a + deep], [b, b - deep]]) {
    for (const face of fine ? [w, w2] : [w]) draw.fin('main2_vom', face, [[near, floor], [beam, floor], [beam, lip(beam)], [near, lip(near)]])
    if (fine) draw.band('main2_vom', [near, lip(near)], [beam, lip(beam)], Math.min(w, w2), Math.max(w, w2)), draw.band('main2_vom', [near, floor], [near, lip(near)], Math.min(w, w2), Math.max(w, w2))
    draw.fin(top === null ? inner : 'main2_vom', w, [[beam, floor], [through ? rear : back, floor], [through ? rear : back, top ?? z1], [beam, top ?? z1]])
  }
  draw.band('main2_walk', [near, floor], [through ? rear : back, floor], a, b)
  draw.band(through ? 'main2_vom_shade' : 'main2_vom', [beam, z0], [beam, z1], a, b); if (through) draw.band('main2_vom', [rear, floor], [rear, z0], a, b); draw.band('main2_vom_dark', [beam, z0], [through ? rear : back, z0], a, b)
  if (top === null) for (const [p, q] of fine ? [[a, b - 1.3], [b - 0.4, b]] : [[a, b]]) draw.band(inner, [back, floor], [back, z0], p, q)
  else { draw.band('main_tread', [beam, top], [rear, top], a, b); if (!through) { draw.band('main2_vom_dark', [back, floor], [back, z0], a, b) } }
  if (!fine) return
  const lamp = top === null ? a + 0.5 : a + 0.9
  draw.band('main2_vom_lamp', [beam + 0.25, z0 - 0.03], [beam + 0.5, z0 - 0.03], lamp, lamp + 0.25); draw.band('main2_vom_lamp', [beam + 0.25, z0 - 0.28], [beam + 0.25, z0 - 0.03], lamp, lamp + 0.25)
  if (top === null) draw.band('main2_vom_dark', [back, floor], [back, z0], b - 1.3, b - 0.4)
}
function desks(draw, fine) {
  for (const { deck, rows, w } of tables) {
    const { top, front_s: near, deep } = deck === 'main1' ? size.main1_desk_top : { top: upper.desk_top, front_s: upper.desk_front_s, deep: upper.desk_deep }, name = deck === 'main1' ? 'main1_desk' : 'main2_desk'
    for (const { row, s, floor } of deck === 'main1' ? rows1 : rows2) if (row >= rows[0] && row <= rows[1]) for (const [a, b] of w) {
      const s0 = s + near, z = floor + top; const lip = fine ? z - 0.08 : z
      draw.band(name, [s0, floor], [s0, lip], a, b); if (fine) draw.band(name + '_top', [s0, lip], [s0, z], a, b); draw.band(name + '_top', [s0, z], [s0 + deep, z], a, b)
      if (fine) for (const side of [a, b]) draw.fin(name, side, [[s0, floor], [s0 + deep, floor], [s0 + deep, z], [s0, z]])
    }
  }
}

const rampTop = w => mix(rampZ, rampEndZ, (w - rampW) / (rampEndW - rampW)), rampAt = w => mix(0, rampEndS, (w - rampW) / (rampEndW - rampW))
function woodDecks(add, draw) {
  const at = (w, s, z) => place(line, w, s, z), [high, lower] = size.north_platforms, step = rows1.find(r => r.row === 116)
  const stage = ({ w: [a, b], s: [s0, s1], floor_z: z }, foot, back) => { draw.band('main_wood_deck', [s0, foot], [s0, z], a, b); draw.band('main_wood_floor', [s0, z], [back ?? s1, z], a, b); for (const w of [a, b]) draw.fin('main_wood_deck', w, [[s0, foot], [back ?? s1, foot], [back ?? s1, z], [s0, z]]) }
  stage({ ...high, w: [high.w[0], NORTH] }, lower.floor_z - 1.2, step.front); stage(lower, 2.6)
  for (const [[w0, s0, up0], [w1, s1, up1]] of pairs(size.ramp_floor)) add('main_ramp', [at(w0, rampAt(w0), rampTop(w0) + Math.min(up0, -0.12)), at(w1, rampAt(w1), rampTop(w1) + Math.min(up1, -0.12)), at(w1, s1, rampTop(w1) + up1), at(w0, s0, rampTop(w0) + up0)], [w0, 0, w1, 0, w1, 1, w0, 1])
}

// 灯りの面（K.lit）は、uv の横が明るさ。
const glow = { underdeck_lamp: 1.6, concledge: 1.6, main2_vom_lamp: 1.6 }
export function build(add, fine) {
  const draw = pen((name, points, uv) => { const k = glow[name]; add(name, points, k ? [k, 0, k, 0, k, 1, k, 1] : uv) }, 'main')
  frontWall(draw, fine); seating1(add, draw, fine); endWalls(draw); lowStand(draw, fine); lowGate(draw, fine)
  backWall1(draw, fine); sideRooms(add, draw, fine); centre(add, draw); concourse(draw, fine); woodDecks(add, draw)
  front(draw, fine); seating2(add, draw, fine); fittings2(draw, fine); desks(draw, fine)
}
