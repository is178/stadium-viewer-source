import { bayEdges, lap, lowerFloor, lowerFront, stadium, upperFloor, upperFront } from './geometry.js'
import { block, decks, mix, onDeck, onto, p3, pairs } from './pen.js'
import { PITCH } from '../../src/field.js'
import { pen } from '../../src/pen.js'

export const light = {
  side_concourse_floor: 0x8b8882, side_concourse_soffit: 0x77746e, side_concourse_edge: 0xb7b8b3, side_concourse_ceiling: 0x4c4642, side_concourse_wall: 0x3a3a3e, side_concourse_column: 0x6b665e, side_concourse_brace: 0x55575a, side_stair_out: 0x4a4c4e,
  wall_end_dark: 0x3f3f44, wall_end_pale: 0x77777a, wall_end_recess: 0x232326, wall_end_column: 0x6e6c69,
  wall_back_panel: 0x6f7679, wall_back_doors: 0x656c6f, room_back_glass: 0x87938c, seat_comfortable_floor: 0x4f7a45, seat_comfortable_step: 0xa9a49a, seat_comfortable_curb: 0xe4e4e0, seat_comfortable_screen: 0xeeeeec, seat_comfortable_red_back: 0xa02c40,
  seat_comfortable_seat: 0x2b2c2f, seat_comfortable_table: 0xa98458, seat_comfortable_sofa: 0x8b8a86, seat_comfortable_cushion: 0xe8e6e0, seat_comfortable_sofa_table: 0x8b8a86,
  wall_main_panel: 0x9c9ea3, room_main_wall: 0xd3d5d6, room_main_recess: 0x77797a, room_main_door: 0x7b5442, room_main_glass: 0x8fa79a, room_main_vip_wall: 0xcfccc5, room_main_floor: 0x8b8882,
  room_main_box: 0xe4e7ea, room_main_box_window: 0x3a4045, room_main_box_bright: 0x9fb0b5, room_main_box_board: 0xf2f2f0, seat_press_desk: 0xe6e6e8, room_main_camera_deck: 0xe2e3e4, room_main_camera_roof: 0x2a2b2d, room_main_camera_box: 0x26272a,
  room_bench_long: 0x8e4f54, room_bench_short: 0x8e4f54, room_bench_official: 0x8e4f54, room_bench_tent: 0xb0313a, room_bench_roof: 0xc9d2d2, room_bench_wood: 0xb99b7d, gate_main_tunnel: 0xa02028,
  side_corner_column: 0xc8c6c1, side_corner_beam: 0xc6c6c4, side_corner_blank: 0x8b908e, side_corner_open: 0xb7b8b3, room_corner_window: 0xc2cdca, room_corner_window_door: 0x99a3a5, side_corner_strut: 0xc0beb8, side_corner_pier_back: 0xbcbbb7, side_corner_locker: 0xdfe0de, side_corner_locker_base: 0xa9a49a,
  gate_corner_flank: 0xa9a49a, gate_corner_opening: 0x1d1d1f, gate_corner_floor: 0xa8a5a0, gate_corner_door: 0x32333a, gate_corner_inner: 0xb9bab8,
  side_board_back_led: 0x2f3336, side_board_back_strip: 0x2b2d30, side_board_back_strip_top: 0x8d9093, side_board_back_strip_rear: 0x8f8778, side_board_goal_low: 0xeeeeea,
  side_turf_margin: 0x5fa948, side_clay: 0xc4766e, side_drain: 0xb4b0a8, side_clay_lid: 0xa8635b, side_clay_white_dash: 0xf2efe9,
  far_ground: 0x8d9184, far_corner_woods: 0x6a5f45, far_hill_blue: 0x8fa3b5
}
export const clear = ['room_bench_roof']
export const ground = ['side_turf_margin', 'side_clay', 'side_drain', 'side_clay_lid', 'side_clay_white_dash']

const R = stadium.shell.rooms, pitch = { x: PITCH.length / 2, y: PITCH.width / 2 }, both = [1, -1], { upper } = decks, { straight: [X, Y], radius } = stadium.upper.ring, turn = Math.PI / 180
export const corners = { north_west: [1, -1], south_west: [-1, -1], south_east: [-1, 1], north_east: [1, 1] }

// 平らな図の線 a→b に沿って書く。u は a からの長さ、s は線から beyond の側（書かなければ、ピッチの中央から遠い側）への長さ。
export function legOf([ax, ay], [bx, by], beyond = [(ax + bx) * 1e3, (ay + by) * 1e3]) {
  const long = Math.hypot(bx - ax, by - ay), [ex, ey] = [(bx - ax) / long, (by - ay) / long], side = Math.sign(ex * (beyond[1] - ay) - ey * (beyond[0] - ax))
  return { long, at: (u, s, z) => p3(ax + ex * u - ey * side * s, ay + ey * u + ex * side * s, z) }
}
const leg = (add, a, b, beyond) => { const line = legOf(a, b, beyond); return { ...line, ...pen(add, line) } }
function drum(add, name, [x, y], r, [z0, z1], n) {
  for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map(k => k / n * 2 * Math.PI), at = (w, z) => p3(x + r * Math.cos(w), y + r * Math.sin(w), z); add(name, [at(a, z0), at(b, z0), at(b, z1), at(a, z1)], [a, 0, b, 0, b, 1, a, 1]) }
}
function pipe(add, name, p, q, r, n) {
  const way = [q.x - p.x, q.y - p.y, q.z - p.z], long = Math.hypot(...way), [dx, dy, dz] = way.map(v => v / long), flat = Math.hypot(dx, dy), s = [-dy / flat, dx / flat, 0], t = [dy * s[2] - dz * s[1], dz * s[0] - dx * s[2], dx * s[1] - dy * s[0]]
  const at = (o, i) => { const a = i / n * 2 * Math.PI, [x, y, z] = s.map((v, k) => r * (v * Math.cos(a) + t[k] * Math.sin(a))); return p3(o.x + x, o.y + y, o.z + z) }
  for (let i = 0; i < n; i++) add(name, [at(p, i), at(q, i), at(q, i + 1), at(p, i + 1)], [0, 0, long, 0, long, 1, 0, 1])
}
const apart = 0.015
const slab = (add, name, points, uv) => add(name, points.map(p => p3(...p)), uv)

export function build(add, fine) {
  for (const part of [concourse, ends, behindBack, behindMain, box, press, benches, cornerFrames, gates, boards, floor, outside]) part(add, fine)
}

const built = stadium.shell.stands, goalEnds = sy => (sy < 0 ? built.flank.goal.inner[0] * -1 : built.flank.goal.inner[1]) + built.flank.thick, sideEnd = built.flank.side.inner + built.flank.thick
const turnAt = ([x, y]) => onto(upper, p3(x, y, 0)).u, span = (p, q) => [turnAt(p), turnAt(q)].sort((a, b) => a - b)
export const wings = signs => { const { columns, end } = R.corner, at = ([x, y]) => [signs[0] * x, signs[1] * y]; return [[0, 1], [columns.length - 1, columns.length - 2]].map(([i, j]) => { const [px, py] = columns[i], [qx, qy] = columns[j], l = Math.hypot(qx - px, qy - py); return [at([px, py]), at(i ? [px + Math.abs(qy - py) / l * end.long, py + Math.abs(qx - px) / l * end.long] : [px + end.side[0], py + end.side[1]])] }) }
const cuts = (() => {
  const { slab: [from], gap } = R.concourse, far = 4.1
  const open = Object.values(corners).flatMap(signs => { const [sx, sy] = signs, [[near], [, end]] = wings(signs); return [span([sx * sideEnd, sy * (Y + radius + gap.s)], near), span(end, [sx * (X + radius + gap.s), sy * goalEnds(sy)])] }).sort((a, b) => a[0] - b[0])
  const shut = [0, ...open.flat(), lap].reduce((list, u, i, all) => i % 2 ? [...list, [all[i - 1], u]] : list, [])
  return [...open.map(v => [...v, gap.s, true]), ...shut.map(([a, b]) => { const { x, y } = upper.at((a + b) / 2, 0); return [a, b, y > 60 || Math.abs(x) > 60 && Math.abs(y) > 46 ? from : far, false] })]
})()
function concourse(add, fine) {
  const { slab: [, to, low, top], ceiling: [front, ceiling], lintel: [lip, lintel, under], gap, outer, beyond, behind, open, end_wall: { x: end }, column, columns, brace, stair } = R.concourse, ring = onDeck(add, upper), sides = fine ? 14 : 8, [line, rim] = gap.z
  for (const [a, b, s, seen] of cuts) {
    ring.band('side_concourse_floor', [s, top - apart], [to, top - apart], a, b); ring.band('side_concourse_soffit', [s, low + apart], [to, low + apart], a, b); if (!seen) continue
    ring.strip('side_concourse_edge', [[s, low], [s, line], [s + 0.04, line], [s + 0.04, rim], [s + gap.thick, rim], [s + gap.thick, top]], a, b)
    for (const u of [a, b]) ring.fin('side_concourse_edge', u, [[built.back_wall.goal.s - X - radius - 0.5, low], [s, low], [s, top], [built.back_wall.goal.s - X - radius - 0.5, top]])
  }
  ring.band('side_concourse_ceiling', [front, ceiling], [to, ceiling], 0, lap); ring.band('side_concourse_ceiling', [front, ceiling], [front, 18.4], 0, lap); ring.band('side_concourse_edge', [to, low], [to, top], 0, lap)
  ring.strip('side_concourse_ceiling', [[lip, ceiling], [lip, lintel], [to, lintel], [to, ceiling]], 0, lap); ring.strip('side_concourse_soffit', [[lip, low], [lip, under], [to, under], [to, low]], 0, lap)
  const deepY = Y + radius + to, deepX = X + radius + to
  for (const s of both) {
    const wall = (from, to, z0, z1) => ring.band('side_concourse_wall', [outer.s, z0], [outer.s, z1], ...span([s * from, deepY], [s * to, deepY])); wall(open.back, behind.to, behind.lintel, lintel); for (const [from, to] of behind.walls) wall(from, to, top, behind.lintel)
    const { x, y } = upper.at(turnAt([s * behind.column, deepY]), outer.s); drum(add, 'side_concourse_wall', [x, y], outer.radius, [top, ceiling], sides)
  }
  for (const [sx, sy] of Object.values(corners)) {
    const at = ([x, y]) => [sx * x, sy * y], [a, b] = span([sx * sideEnd, sy * 80], [sx * 100, sy * goalEnds(sy)])
    drum(add, 'side_concourse_column', at(columns.last), column, [top, ceiling], sides); for (const p of outer.columns) drum(add, 'side_concourse_wall', at(p), outer.radius, [0, ceiling], sides)
    for (const [p, q] of sy < 0 ? [outer.wall, outer.west] : [outer.wall]) ring.band('side_concourse_wall', [outer.s, top], [outer.s, lintel], ...span(at(p), at(q)))
    if (sy > 0) { const [xs, ys, z] = outer.tower, sort = (sign, list) => list.map(v => v * sign).sort((a, b) => a - b); block(add, 'side_concourse_wall', sort(sx, xs), sort(sy, ys), z) }
    ring.strip('gate_corner_floor', [[beyond.s, beyond.z], [to, beyond.z], [to, beyond.z - 0.5]], a, b)
  }
  for (const s of both) {
    slab(add, 'side_concourse_wall', [[s * open.back, R.back.wall, top], [s * open.back, deepY, top], [s * open.back, deepY, ceiling], [s * open.back, R.back.wall, ceiling]]); slab(add, 'side_concourse_wall', [[s * open.main, -R.main.wall, top], [s * open.main, -deepY, top], [s * open.main, -deepY, ceiling], [s * open.main, -R.main.wall, ceiling]])
    for (const e of both) { const at = s * (open.end + apart); slab(add, 'side_concourse_wall', [[e * end, at, top], [e * deepX, at, top], [e * deepX, at, ceiling], [e * end, at, ceiling]]) }
    const near = stripOf(28).front - apart, up = top + apart, [a, b] = [s * open.back, s * R.back.deck.end], y1 = Y + radius + R.concourse.slab[0]
    slab(add, 'side_concourse_floor', [[a, near, up], [b, near, up], [b, y1, up], [a, y1, up]]); slab(add, 'side_concourse_edge', [[a, near, lowerFloor(28)], [b, near, lowerFloor(28)], [b, near, up], [a, near, up]])
  }
  const [backY, backX] = columns.back, [endX, endY] = columns.end, spots = both.flatMap(s => [...backX.map(x => [[s * x, backY], [1, 0]]), ...both.flatMap(e => endY.map(y => [[e * endX, s * y], [0, 1]]))])
  for (const [at] of spots) drum(add, 'side_concourse_column', at, column, [top, ceiling], sides)
  const [long, deep, high] = brace.foot
  for (const [[x, y], [ex, ey]] of spots.filter(([[x, y]]) => Math.abs(x) === backX[0] || Math.abs(y) === endY[0])) for (const s of both) {
    const foot = [x + ex * s * brace.reach, y + ey * s * brace.reach], [w, h] = ex ? [long, deep] : [deep, long]
    pipe(add, 'side_concourse_brace', p3(x + ex * s * column, y + ey * s * column, ceiling - 0.3), p3(...foot, top + high), brace.radius, fine ? 10 : 5); block(add, 'side_concourse_brace', [foot[0] - w / 2, foot[0] + w / 2], [foot[1] - h / 2, foot[1] + h / 2], [top, top + high])
  }
  for (const [sx, sy] of stair.at.map(where => corners[where])) {
    const at = (angle, s, z) => [sx * (X + (radius + s) * Math.cos(angle * turn)), sy * (Y + (radius + s) * Math.sin(angle * turn)), z], [a, b] = stair.turn, [s0, s1] = stair.s, h = stair.thick
    slab(add, 'side_stair_out', [at(a, s0, top), at(a, s1, top), at(b, s1, ceiling), at(b, s0, ceiling)]); slab(add, 'side_stair_out', [at(a, s0, top + h), at(a, s1, top + h), at(b, s1, ceiling + h), at(b, s0, ceiling + h)])
    for (const s of [s0, s1]) slab(add, 'side_stair_out', [at(a, s, top), at(b, s, ceiling), at(b, s, ceiling + h), at(a, s, top + h)])
  }
}
function ends(add, fine) {
  const { slab: [, , , low], ceiling: [, high], open: { end }, end_wall: { x, bay, pale, recess, deep } } = R.concourse
  for (const e of both) for (const s of both) for (let y = 0; y < end - 0.1; y += bay) {
    const wide = (a, b, at, name) => slab(add, name, [[e * at, s * a, low], [e * at, s * b, low], [e * at, s * b, high], [e * at, s * a, high]], [a, 0, b, 0, b, 1, a, 1]), side = at => slab(add, 'wall_end_recess', [[e * x, s * at, low], [e * (x + deep), s * at, low], [e * (x + deep), s * at, high], [e * x, s * at, high]])
    wide(y, y + bay - recess, x, y >= pale[0] && y < pale[1] ? 'wall_end_pale' : 'wall_end_dark'); wide(y + bay - recess, y + bay, x + deep, 'wall_end_recess'); side(y + bay - recess); side(y + bay); drum(add, 'wall_end_column', [e * (x + 0.1), s * (y + bay)], 0.4, [low, high], fine ? 12 : 6)
  }
}

const stripOf = row => ({ front: lowerFront('back', row + 1), low: lowerFloor(row) })
const backBays = Array.from({ length: 20 }, (_, i) => i), lastRow = i => stadium.lower.stands.back.short.some(({ bays: [a, b] }) => i >= a && i <= b) ? 28 : 29
export const deckZ = lowerFloor(30), backEdge = x => { const i = backBays.find(i => { const [a, b] = bayEdges('back', i); return -x >= a && -x <= b }); return stripOf(lastRow(i)).front }
function behindBack(add) {
  const { wall, top, panel: [near, far], glass, sill: [sill, head], doors, door: [wide, tall], deck: { curb: [thick, rise], middle: [half, deep] }, screens } = R.back
  const face = (name, x0, x1, y, z0, z1) => slab(add, name, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [x0, 0, x1, 0, x1, 1, x0, 1])
  for (const s of both) { face('wall_back_panel', ...[s * near, s * far].sort((a, b) => a - b), wall, deckZ, top); for (const x of doors) block(add, 'wall_back_doors', [s * x - wide / 2, s * x + wide / 2], [wall - 0.05, wall], [deckZ, deckZ + tall], ['bottom', 'high_y']) }
  const [a, b] = [glass[0], glass.at(-1)]
  face('wall_back_panel', a, b, wall, deckZ, sill); face('wall_back_panel', a, b, wall, head, top); for (const [x0, x1] of pairs(glass)) slab(add, 'room_back_glass', [[x0, wall + 0.08, sill], [x1, wall + 0.08, sill], [x1, wall + 0.08, head], [x0, wall + 0.08, head]], [0, 0, x1 - x0, 0, x1 - x0, 1, 0, 1])
  const bays = backBays.map(i => { const [right, left] = bayEdges('back', i), { front, low } = stripOf(lastRow(i)); return { x: [Math.max(-far, -left), Math.min(far, -right)], front, low } }).filter(({ x: [x0, x1] }) => x1 > x0)
  bays.forEach(({ x: [x0, x1], front, low }, i) => {
    const inner = Math.max(-x0, x1) < half + 0.1, near = inner ? deep : front; slab(add, 'seat_comfortable_floor', [[x0, near, deckZ], [x1, near, deckZ], [x1, wall, deckZ], [x0, wall, deckZ]])
    if (!inner) { face('seat_comfortable_step', x0, x1, front - apart, low, deckZ); block(add, 'seat_comfortable_curb', [x0, x1], [front, front + thick], [deckZ, deckZ + rise]) }
    const next = bays[i - 1]; if (next && next.front !== front) slab(add, 'seat_comfortable_step', [front, next.front].flatMap((y, k) => k ? [[x0, y, deckZ], [x0, front, deckZ]] : [[x0, y, Math.min(low, next.low)], [x0, next.front, Math.min(low, next.low)]]))
  })
  for (const [x0, x1, count] of screens.runs) {
    const y = backEdge((x0 + x1) / 2), long = (x1 - x0) / count
    for (let i = 0; i < count; i++) { const [p, q] = [x0 + i * long + 0.05, x0 + (i + 1) * long - 0.05]; block(add, 'seat_comfortable_screen', [p, q], [y - screens.off, y - 0.01], screens.z, []); for (const k of [0.04, 0.54]) block(add, 'seat_comfortable_red_back', [mix(p, q, k), mix(p, q, k + 0.42)], [y + 0.75, y + 0.83], screens.red.map(v => deckZ + v)) }
  }
  sofas(add)
}
export const cosy = [...R.back.seats.north, ...R.back.seats.south], trio = R.back.seats.trio
function sofas(add) {
  const { seats: { y, high, sofa }, sofas: places } = R.back
  const chair = (name, soft, [x, wide], front, deep, z, [seat, back]) => { block(add, name, [x - wide / 2, x + wide / 2], [front, front + deep], [z + 0.12, z + seat - 0.1], []); block(add, soft, [x - wide / 2 + 0.05, x + wide / 2 - 0.05], [front, front + deep - 0.1], [z + seat - 0.1, z + seat]); block(add, soft, [x - wide / 2 + 0.05, x + wide / 2 - 0.05], [front + deep - 0.16, front + deep], [z + seat - 0.1, z + back]) }
  for (const at of cosy) {
    for (const [off, wide] of trio) chair('seat_comfortable_seat', 'seat_comfortable_seat', [at + off, wide], y + 0.55, 0.65, deckZ, high)
    block(add, 'seat_comfortable_table', [at - 1.45, at - 0.55], [y - 0.12, y + 0.38], [deckZ + high[0], deckZ + high[0] + 0.04], [])
  }
  for (const x of places) {
    const out = Math.abs(x) > R.concourse.open.back, z = out ? R.concourse.slab[3] : deckZ, front = y + (out ? 0 : 0.3)
    chair('seat_comfortable_sofa', 'seat_comfortable_cushion', [x, 2.4], front + 0.6, 0.8, z, sofa); block(add, 'seat_comfortable_sofa', [x + 0.8, x + 1.2], [front - 0.4, front + 0.6], [z + 0.05, z + sofa[1]]); block(add, 'seat_comfortable_cushion', [x + 0.42, x + 0.8], [front - 0.4, front + 0.6], [z + 0.1, z + sofa[0]])
    block(add, 'seat_comfortable_sofa_table', [x - 0.75, x + 0.15], [front - 0.35, front + 0.25], [z + 0.05, z + sofa[0]])
  }
}

export const doorsAt = ([x0, x1]) => [x0 + 0.75, x1 - 0.75]
function behindMain(add) {
  const { wall, z: [sill, top], panel: [near, far], band: [low, rim], glass } = R.main, step = 0.05
  const face = (name, x0, x1, y, z0, z1) => slab(add, name, [[x0, -y, z0], [x1, -y, z0], [x1, -y, z1], [x0, -y, z1]], [0, 0, x1 - x0, 0, x1 - x0, 1, 0, 1]), across = (name, x, y0, y1, z0, z1) => slab(add, name, [[x, -y0, z0], [x, -y1, z0], [x, -y1, z1], [x, -y0, z1]])
  for (const s of both) face('wall_main_panel', ...[s * near, s * far].sort((a, b) => a - b), wall + step, low, top)
  block(add, 'room_main_vip_wall', [-near, near], [-wall - 0.1, -wall + 0.12], [low - 0.76, rim], ['bottom', 'low_y'])
  for (const [x0, x1, kind, deep, panes] of glass) {
    const y = wall + step + deep
    if (deep) { for (const x of [x0, x1]) across('room_main_recess', x, wall + step, y, low, top); slab(add, 'room_main_floor', [[x0, -wall, low + step], [x1, -wall, low + step], [x1, -y, low + step], [x0, -y, low + step]]) }
    if (kind === 'wall') { face('room_main_wall', x0, x1, y, low, top); continue }
    if (kind === 'doors') {
      face('room_main_recess', x0, x1, y, low, top); for (const x of doorsAt([x0, x1])) block(add, 'room_main_door', [x - 0.45, x + 0.45], [-y, -y + 0.05], [low + step, low + 2.1], ['bottom', 'low_y'])
      const middle = (x0 + x1) / 2; block(add, 'room_main_glass', [middle - 1.1, middle + 1.1], [-y, -y + 0.04], [sill + 0.1, top - 0.35], ['bottom', 'low_y']); continue
    }
    const [a, b] = kind === 'long' ? [x0 + 1.6, x1 - 1.6] : [x0, x1]; if (kind === 'long') { face('room_main_wall', x0, a, y, low, top); face('room_main_wall', b, x1, y, low, top) }
    for (let i = 0; i < panes; i++) face('room_main_glass', mix(a, b, i / panes), mix(a, b, (i + 1) / panes), y + 0.06, low, top)
  }
}

function box(add) {
  const { bend: [bx, by], tip: [tx, ty], z: [low, sill, head, top], tip_z: [tipLow, tipTop], recess, windows, board: [w0, w1] } = R.box, thick = 0.35, floor = upperFloor(3), name = 'room_main_box'
  const front = leg(add, [-bx, -by], [bx, -by]), u = x => x + bx, across = (s, x, z0, z1) => front.fin(name, u(x), [[0, z0], [s, z0], [s, z1], [0, z1]])
  front.strip(name, [[thick * 3, low], [0, low], [0, sill], [recess, sill]], 0, 2 * bx); front.strip(name, [[recess, head], [0, head], [0, top], [thick, top], [thick, floor]], 0, 2 * bx)
  let last = -bx; for (const [x0, x1, bright, panes] of [...windows, [bx, bx]]) {
    if (x0 > last) front.band(name, [recess, sill], [recess, head], u(last), u(x0))
    for (let i = 0; i < panes; i++) { const [p, q] = [mix(x0, x1, i / panes), mix(x0, x1, (i + 1) / panes)]; add(bright ? 'room_main_box_bright' : 'room_main_box_window', [front.at(u(p), recess, sill), front.at(u(q), recess, sill), front.at(u(q), recess, head), front.at(u(p), recess, head)], [p, 0, q, 0, q, 1, p, 1]) }
    last = x1
  }
  for (const x of [-bx, bx]) across(recess, x, sill, head)
  front.box('room_main_box_board', [u(w0), u(w1)], [-0.05, 0], [sill - 0.62, sill + 0.02], ['back'])
  for (const s of both) {
    const { at, long } = leg(add, [s * tx, -ty], [s * bx, -by]), face = (a, b, c, e) => add(name, [a, b, c, e], [0, 0, long, 0, long, 1, 0, 1])
    face(at(0, 0, tipLow), at(long, 0, low), at(long, 0, top), at(0, 0, tipTop)); face(at(0, 0, tipTop), at(long, 0, top), at(long, thick, top), at(0, thick, tipTop)); face(at(0, thick, floor - 1), at(long, thick, floor), at(long, thick, top), at(0, thick, tipTop))
    face(at(0, 0, tipLow), at(long, 0, low), at(long, thick * 3, low), at(0, thick * 3, low))
    slab(add, name, [[s * tx, -ty, tipLow], [s * tx, -Y - radius, tipLow], [s * tx, -Y - radius, tipTop], [s * tx, -ty, tipTop]])
  }
}

// 記者席の机の並び。1つは { row, x: [始まり, 終わり], s, z }。
export const desks = R.press.runs.flatMap(([x0, x1, rows]) => rows.map(row => ({ row, x: [x0, x1], s: upperFront(row - 1), z: upperFloor(row) })))
function press(add) {
  const { panel: [low, high], deep } = R.press, seats = onDeck(add, upper), deck = R.camera_deck
  for (const { x, s, z } of desks) { seats.box('seat_press_desk', x, [s + 0.02, s + 0.06], [z + low, z + high], []); seats.band('seat_press_desk', [s + 0.06, z + high - 0.06], [s + deep, z + high - 0.06], ...x) }
  seats.box('room_main_camera_deck', deck.x, deck.s, deck.z); const [x0, x1, thick] = deck.roof
  seats.box('room_main_camera_roof', [x0, x1], [deck.s[0] - 0.15, deck.s[1] + 0.2], [deck.z[1], deck.z[1] + thick], []); for (const x of deck.boxes) seats.box('room_main_camera_box', [x - 0.45, x + 0.45], [deck.s[0] + 0.3, deck.s[0] + 1], [deck.z[1] + thick, deck.z[1] + thick + 0.85])
}

// 屋根つきの長椅子。断面は、背からの長さと高さ。
export const canopy = high => [[1.4, high], [0.45, high], [0.18, high - 0.1], [0.04, high - 0.32], [0, high - 0.6]]
export const shelters = [...R.bench.long.map(v => ['room_bench_long', ...v, R.bench.high]), ...R.bench.short.map(v => ['room_bench_short', ...v, R.bench.high]), ['room_bench_official', ...R.bench.official, R.bench.official_high]]
function benches(add, fine) {
  const { y: [back], tent } = R.bench
  for (const [name, x0, x1, , wood, high] of shelters) {
    const seat = [back + 0.42, back + 0.86]
    if (fine) { block(add, name, [x0, x1], seat, [0.4, 0.45], []); for (const z of [0.55, 0.71]) block(add, name, [x0, x1], [back + 0.32, back + 0.36], [z, z + 0.1], []) } else { block(add, name, [x0, x1], seat, [0.3, 0.45]); block(add, name, [x0, x1], [back + 0.3, back + 0.36], [0.45, 0.81]) }
    for (const [[s0, z0], [s1, z1]] of pairs(canopy(high))) slab(add, 'room_bench_roof', [[x0, back + s0, z0], [x1, back + s0, z0], [x1, back + s1, z1], [x0, back + s1, z1]], [x0, 0, x1, 0, x1, 1, x0, 1])
    if (wood) block(add, 'room_bench_wood', [x0, x1], [back + 0.05, back + 0.08], [high - 0.55, high - 0.19], [])
  }
  const { x: [a, b], y: [y0, y1], high } = tent
  slab(add, 'room_bench_wood', [[a, y0, 0.98], [b, y0, 0.98], [b, y0, high], [a, y0, high]]); slab(add, 'room_bench_roof', [[a, y0, high], [b, y0, high], [b, y1, high], [a, y1, high]])
  block(add, 'room_bench_tent', [a + 0.15, b - 0.25], [y0 + 0.15, y0 + 0.75], [0.12, 0.4]); slab(add, 'room_bench_tent', [[a + 0.15, y0 + 0.3, 0.4], [b - 0.25, y0 + 0.3, 0.4], [b - 0.25, y0 + 0.12, 0.8], [a + 0.15, y0 + 0.12, 0.8]])
  const { x: [p, q], y: [rear, near], z: [side, middle], thick } = R.tunnel, centre = (p + q) / 2, red = 'gate_main_tunnel'
  for (const x of [p, q - thick]) { block(add, red, [x, x + thick], [near - thick, near], [0, side]); block(add, red, [x + 0.08, x + thick - 0.08], [rear, rear + 0.2], [0, side]); block(add, red, [x + 0.05, x + thick - 0.05], [rear, near - thick], [side - 0.25, side], []) }
  for (const [x0, x1, z0, z1] of [[p, centre, side, middle], [centre, q, middle, side]]) {
    const face = (y0, d0, y1, d1) => slab(add, red, [[x0, y0, z0 + d0], [x1, y0, z1 + d0], [x1, y1, z1 + d1], [x0, y1, z0 + d1]]), low = -thick * 0.8
    face(near, low, near, 0); face(near - thick, low, near - thick, 0); face(near, 0, near - thick, 0); face(near, low, near - thick, low)
  }
}

export const bayLeg = ([sx, sy], i) => { const [a, b] = [i, i + 1].map(k => R.corner.columns[k]).map(([x, y]) => [sx * x, sy * y]); return [a, b] }
function cornerFrames(add, fine) {
  const { columns, radius: r, top, foot, upper: [u0, u1], lower: [m0, m1], sill, inner: [innerAt, innerLow], windows, window: [w0, w1], door: [doorWide, doorTall], strut, end, locker } = R.corner, sides = fine ? 18 : 8, face = -r, blank = 0.025
  for (const [where, [sx, sy]] of Object.entries(corners)) {
    const at = ([x, y]) => [sx * x, sy * y], west = sy < 0
    columns.forEach((p, i) => drum(add, 'side_corner_column', at(p), r, [i === columns.length - 1 ? 0 : foot, top], sides))
    for (let i = 0; i < columns.length - 1; i++) {
      const line = leg(add, ...bayLeg([sx, sy], i)), { long } = line, beam = [face + 0.2, 0.35], skip = ['left', 'right']
      line.box('side_corner_beam', [0, long], beam, [u0, u1], skip); line.box('side_corner_beam', [0, long], beam, [m0, m1], skip); line.box('side_corner_beam', [0, long], [innerAt, innerAt + 0.5], [innerLow, m0], skip)
      const pane = windows.find(([bay]) => bay === i), solid = i === 0
      if (solid) line.band('side_corner_blank', [blank, foot], [blank, m0], 0, long)
      if (!solid && !(west && i === 2)) line.box('side_corner_open', [0, long], [face + 0.25, face + 0.45], [m1, sill], skip); if (solid) line.box('side_corner_open', [0, long], [face + 0.25, blank], [m1, sill], skip)
      if (solid || west) {
        const base = west && i === 2 ? m1 : sill, mid = long / 2 + (pane?.[2] ?? 0), half = (pane?.[1] ?? 0) / 2, sheet = (a, b, z0, z1) => line.band('side_corner_blank', [blank, z0], [blank, z1], a, b)
        if (solid) sheet(0, long, sill, u0)
        else {
          sheet(0, mid - half, base, u0); sheet(mid + half, long, base, u0); sheet(mid - half, mid + half, base, w0); sheet(mid - half, mid + half, w1, u0)
          line.band('room_corner_window', [blank + 0.08, w0], [blank + 0.08, w1], mid - half, mid + half); if (i === 2) line.box('room_corner_window_door', [r + 0.12, r + 0.12 + doorWide], [blank - 0.05, blank], [m1, m1 + doorTall], ['bottom', 'back'])
        }
      }
      if (i === strut.bay && strut.in.includes(where)) {
        line.box('side_concourse_wall', strut.pier.u, strut.pier.deep, [strut.foot, m0], ['top', 'bottom'])
        const half = strut.wide / 2, [d0, d1] = [strut.deep, strut.deep + strut.wide], p = (u, d, z) => line.at(strut.at + u, d, z)
        for (const e of both) {
          const low = e * strut.spread, high = e * strut.head
          for (const d of [d0, d1]) add('side_corner_strut', [p(low - half, d, strut.foot), p(low + half, d, strut.foot), p(high + half, d, m0), p(high - half, d, m0)])
          for (const v of [-half, half]) add('side_corner_strut', [p(low + v, d0, strut.foot), p(low + v, d1, strut.foot), p(high + v, d1, m0), p(high + v, d0, m0)])
        }
      }
    }
    for (const [i, [p, q]] of wings([sx, sy]).entries()) {
      const line = leg(add, p, q), h = end.thick / 2, name = 'side_corner_pier_back', skip = ['left', 'right']
      if (!i) line.box('side_corner_blank', [0, line.long], [0.08 - h, h - 0.08], [foot, end.low], ['top', 'bottom', ...skip])
      line.box(name, [0, line.long], [-h, h], [end.low, m1], ['right']); line.box(name, [0, line.long], [0.04 - h, h - 0.04], [m1, sill], ['bottom', 'right']); line.box('side_corner_blank', [0, line.long], [0.08 - h, h - 0.08], [sill, top], ['bottom', ...skip])
      drum(add, name, q, end.post, [0, end.low], sides); drum(add, 'side_concourse_column', q, end.post, [sill, R.concourse.ceiling[1]], sides)
    }
    if (!locker.at[where]) continue
    const line = leg(add, ...bayLeg([sx, sy], locker.bay)), [w, d] = locker.size, [z0, z1] = locker.z, { off } = locker
    for (const u of locker.at[where]) line.box('side_corner_locker', [u - w / 2, u + w / 2], [off - d / 2, off + d / 2], [z0, z1]); line.box('side_corner_locker_base', [0, line.long], [0.4, off + d], [z0 - 0.4, z0], ['left', 'right'])
  }
}

export function gateOf([sx, sy]) {
  const { front_wall: { ends }, flank, walks: { front: { back: { wall: low } } } } = built, { inward, deep } = R.gate, { main, north } = stadium.lower.stands, at = ([x, y]) => [sx * x, sy * y], pick = ([a, b]) => sy < 0 ? -a : b
  const sideFlank = [flank.side.inner, flank.side.from], goalFlank = [flank.goal.from, pick(flank.goal.inner)], [cx, cy] = stadium.lower.corners.places[sx > 0 ? sy < 0 ? 'Z' : 'U' : sy < 0 ? 'H' : 'N'].centre.map(Math.abs), bend = Math.tan(Math.PI / 8), skin = flank.thick + 0.03
  const back = n => [[sideFlank[0] + skin, cy + n], [cx + n * bend, cy + n], [cx + n, cy + n * bend], [cx + n, goalFlank[1] + skin]].map(at)
  return { sideWall: at(sy < 0 ? [ends.side, main.wall] : [low.end[0], low.s[0]]), sideFlank: at(sideFlank), goalWall: at([north.wall, pick(ends.goal)]), goalFlank: at(goalFlank), near: back(inward), far: back(deep), sides: [[at([sideFlank[0] + skin, sideFlank[1] + 0.05]), back(deep)[0]], [at([goalFlank[0] + 0.05, goalFlank[1] + skin]), back(deep)[3]]], out: [at([ends.side - 5, main.wall + 5]), at([north.wall + 5, pick(ends.goal) - 5])] }
}
function gates(add) {
  const { flank: [near, far], thick, high, door, closed, inner } = R.gate, foot = -0.25, floorZ = 0.01, name = 'gate_corner_flank', dark = 'gate_corner_opening'
  for (const [where, signs] of Object.entries(corners)) {
    const { sideWall, sideFlank, goalWall, goalFlank, near: front, far: rear, sides, out } = gateOf(signs), edge = R.ground.edge - 0.05, [sx, sy] = signs, [wx, wy] = [stadium.lower.stands.north.wall + edge, stadium.lower.stands.main.wall + edge].map((v, i) => v * signs[i])
    for (const [i, [a, b]] of [[sideWall, sideFlank], [goalWall, goalFlank]].entries()) {
      if (sy > 0 && !i) continue // 東の門のバックの側は、stands.js の backFront の壁が、袖の壁まで続く
      const { at, long } = legOf(a, b, out[i]), face = (...p) => add(name, p, [0, 0, long, 0, long, 1, 0, 1])
      for (const s of [0, thick]) face(at(0, s, foot), at(long, s, foot), at(long, s, far), at(0, s, near)); face(at(0, 0, near), at(long, 0, far), at(long, thick, far), at(0, thick, near)); for (const [u, z] of [[0, near], [long, far]]) face(at(u, 0, foot), at(u, thick, foot), at(u, thick, z), at(u, 0, z))
    }
    const wall = (p, q, z0, z1) => [[...p, z0], [...q, z0], [...q, z1], [...p, z1]]
    for (const [p, q] of [...pairs(rear), ...sides]) slab(add, dark, wall(p, q, foot, high)); const lid = (...points) => slab(add, dark, points.map(p => [...p, high])); for (const i of [0, 1, 2]) lid(front[i], front[i + 1], rear[i + 1], rear[i])
    const on = ([x0, y0], [x1, y1], { x, y }) => x !== undefined ? [x, mix(y0, y1, (x - x0) / (x1 - x0))] : [mix(x0, x1, (y - y0) / (y1 - y0)), y], flat = (...points) => slab(add, 'gate_corner_floor', points.map(p => [...p, floorZ]))
    const ramp = sideWall[0], line = [...sy < 0 ? [on(sideWall, sideFlank, { y: wy })] : [[ramp, wy], [sideFlank[0], wy]], [wx, wy], on(goalWall, goalFlank, { x: wx })]
    if (sy > 0) flat(line[0], line[1], [sideFlank[0], sideFlank[1] + 0.1], [ramp, sideFlank[1] + 0.1]); flat(line.at(-3), [wx, wy], goalFlank, sideFlank); flat([wx, wy], line.at(-1), goalFlank, goalFlank); flat(sideFlank, goalFlank, rear[3], rear[0]); flat(...rear)
    for (const [p, q] of pairs(line)) slab(add, 'gate_corner_floor', wall(p, q, foot, floorZ))
    const leaf = (a, b) => { const line = leg(add, a, b); line.box('gate_corner_door', [0, line.long], [-0.03, 0.03], [0.06, door], []) }, middle = [mix(sideFlank[0], goalFlank[0], 0.5), mix(sideFlank[1], goalFlank[1], 0.5)], half = Math.hypot(sideFlank[0] - middle[0], sideFlank[1] - middle[1])
    if (closed.includes(where)) { leaf(sideFlank, middle); leaf(middle, goalFlank); continue }
    const [p, q] = [sides[0][0], sides[1][0]]; leaf([p[0] + sx * 0.08, p[1]], [p[0] + sx * 0.08, p[1] + sy * half]); leaf([q[0], q[1] + sy * 0.08], [q[0] + sx * half, q[1] + sy * 0.08])
    for (const [xs, ys, z] of [inner.low, inner.high]) block(add, 'gate_corner_inner', ...[[xs, sx], [ys, sy]].map(([list, sign]) => list.map(v => v * sign).sort((a, b) => a - b)), z)
  }
}

function boards(add) {
  const { led, strip, goal } = R.boards
  for (const [name, { x: [x0, x1], y, z, thick }] of [['side_board_back_led', led], ['side_board_back_strip', strip]]) block(add, name, [x0, x1], [y, y + thick], z, [])
  { const { x: [x0, x1], y, z: [low, high], thick } = strip, back = y + thick + 0.004, top = high + 0.004; slab(add, 'side_board_back_strip_top', [[x0, y, top], [x1, y, top], [x1, back, top], [x0, back, top]]); slab(add, 'side_board_back_strip_rear', [[x1, back, low], [x0, back, low], [x0, back, top], [x1, back, top]]) }
  const { x, y, z: [low, high], lean, thick } = goal
  for (const s of both) {
    const p = (b, back, z) => [s * (x + back), b, z], face = (...points) => slab(add, 'side_board_goal_low', points, [0, 0, 2 * y, 0, 2 * y, 1, 0, 1])
    face(p(-y, 0, low), p(y, 0, low), p(y, lean, high), p(-y, lean, high)); face(p(-y, thick, low), p(y, thick, low), p(y, lean + thick, high), p(-y, lean + thick, high)); face(p(-y, lean, high), p(y, lean, high), p(y, lean + thick, high), p(-y, lean + thick, high))
    for (const b of [-y, y]) face(p(b, 0, low), p(b, thick, low), p(b, lean + thick, high), p(b, lean, high))
  }
}

function floor(add, fine) {
  const { lawn: { main, back, end }, cut: [[cx0, cy0], [cx1, cy1]], drain, lid, dash, edge } = R.ground, { north, main: near } = stadium.lower.stands, wx = north.wall + edge, wy = near.wall + edge, low = -0.03
  const rect = (name, x0, x1, y0, y1, z) => slab(add, name, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]])
  rect('side_clay', -wx, wx, -wy, wy, low); const m = 'side_turf_margin', z = -0.015
  for (const s of both) {
    slab(add, m, [[s * pitch.x, back, z], [s * end, back, z], [s * end, -cy1, z], [s * pitch.x, -cy1, z]]); slab(add, m, [[s * pitch.x, -cy1, z], [s * end, -cy1, z], [s * cx1, -cy1, z], [s * pitch.x, -main, z]]); slab(add, m, [[s * cx1, -cy1, z], [s * cx0, -cy0, z], [s * (cx0 - 1), -main, z], [s * pitch.x, -main, z]])
    rect('side_drain', ...[s * north.wall, s * (north.wall - drain.wide)].sort((a, b) => a - b), -42.3, 42.3, low + 0.01)
  }
  rect(m, -pitch.x, pitch.x, pitch.y, back, z); rect(m, -pitch.x, pitch.x, -main, -pitch.y, z)
  if (!fine) return
  for (const [x, y, wide] of lid) drumTop(add, 'side_clay_lid', [x, y], wide / 2, low + 0.012)
  for (const x of dash.x) for (const s of both) for (let y = main + 0.3; y + dash.long < dash.y[0]; y += dash.long + dash.gap) rect('side_clay_white_dash', s * x - dash.wide / 2, s * x + dash.wide / 2, -y - dash.long, -y, low + 0.014)
}
const drumTop = (add, name, [x, y], r, z) => { const at = a => [x + r * Math.cos(a * turn), y + r * Math.sin(a * turn), z]; for (let a = 0; a < 360; a += 90) slab(add, name, [[x, y, z], at(a), at(a + 45), at(a + 90)]) }

const wave = (a, b) => Math.sin(a * 1.7 + b * 2.3) * 0.5 + Math.sin(a * 3.9 - b * 1.1 + 2) * 0.3 + Math.sin(a * 7.3 + b * 4.7) * 0.2
function outside(add, fine) {
  const { ground: [from, to, low], canopy, rings, tooth: [part, most, lean], blue, hollows } = R.outside, ring = onDeck(add, upper), count = fine ? 240 : 60, name = 'far_corner_woods'
  ring.band('far_ground', [from, low], [to, low], 0, lap)
  const heights = at => { const s = Math.min(at, canopy.at(-1)[0]), i = Math.max(1, canopy.findIndex(([v]) => v >= s)), [a, b] = [canopy[i - 1], canopy[i]]; return [1, 2].map(k => mix(a[k], b[k], (s - a[0]) / (b[0] - a[0]))) }
  const spot = (i, s, down, seed) => {
    const [z, rough] = heights(s), { x, y } = upper.at(i % count / count * lap, s), way = Math.atan2(-y, x) / turn, full = z + rough * wave(i, seed)
    const head = s > 400 ? full : Math.min(full, ...hollows.map(({ from: [a, b], high, until }) => { const flat = Math.min(z, high * Math.max(0.15, 1 - s / until)); return mix(flat + Math.min(rough, flat * 0.3) * wave(i, seed) * 0.6, full, Math.min(1, Math.max(a - way, way - b, 0) / 6)) }))
    return p3(x, y, head - down * Math.min(head * part, most))
  }
  const sheet = (a, b) => { for (let i = 0; i < count; i++) { const [u, v] = [i, i + 1].map(k => k / count * (lap + 2 * Math.PI * a[0])); add(name, [spot(i, ...a), spot(i + 1, ...a), spot(i + 1, ...b), spot(i, ...b)], [u, 1 - a[1], v, 1 - a[1], v, 1 - b[1], u, 1 - b[1]]) } }
  if (fine) rings.forEach((s, k) => { sheet([s, 1, k], [s + lean, 0, k]); if (rings[k + 1]) sheet([s + lean, 0, k], [rings[k + 1], 1, k + 1]) }); else for (const [p, q] of pairs(canopy)) sheet([p[0], 0, p[0]], [q[0], 0, q[0]])
  ring.band('far_ground', [to, low], [to, 0.6], 0, lap)
  slab(add, 'far_hill_blue', blue.corners.map(p => [...p, blue.z]))
}
