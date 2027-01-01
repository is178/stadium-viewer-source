import { blocks, stadium } from './geometry.js'
import { belts, block, mix, onDeck, p3, pairs } from './pen.js'
import { backWalls, cornerWalls, endWalls, tiers } from './stands.js'
import { PITCH } from '../../src/field.js'

export const { rooms } = stadium.shell
const { rooms: R, roof, stands: T } = stadium.shell, { center: C, south: S, north: N, ground: G, boards: A, back: B, windows: W, end_window: E, outside: O, corner: Q } = R
export const both = [-1, 1], spread = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)), sorted = (a, b) => a < b ? [a, b] : [b, a]
const hex = text => parseInt(text.slice(1), 16), total = list => list.reduce((a, b) => a + b, 0), deg = Math.PI / 180

const edges = ({ right, left, pitch }) => [right - pitch / 2, left + pitch / 2]
const join = (list, gap) => list.toSorted((p, q) => p[0] - q[0]).reduce((out, [a, b]) => { const last = out.at(-1); if (last && a - last[1] < gap) last[1] = b; else out.push([a, b]); return out }, [])
const pressRows = stadium.others.press.reduce((rows, [x, y]) => { const row = rows.find(r => Math.abs(r.s + y) < 0.2); if (row) row.xs.push(x); else rows.push({ s: -y, xs: [x] }); return rows }, [])
export const pressDesks = pressRows.flatMap(({ s, xs }) => {
  const near = [...belts.W3.rows.values()].reduce((p, q) => Math.abs(q.at - s) < Math.abs(p.at - s) ? q : p)
  return join(xs.map(x => [x - 0.38, x + 0.38]), 0.6).map(u => ({ u, s: near.at, z: near.floor }))
})
const mainBoxes = new Map(); for (const b of blocks) if (b.code.startsWith('W3-')) for (const { at, floor, runs } of b.lines.values()) for (const r of runs) if (r.label) mainBoxes.set(at, { s: at, z: floor, list: [...mainBoxes.get(at)?.list ?? [], edges(r)] })
export const mainDesks = [...mainBoxes.values()].flatMap(({ s, z, list }) => join(list, R.main_box.join).map(([a, b]) => ({ u: [a - R.main_box.over, b + R.main_box.over], s, z, violet: s > R.main_box.violet })))
const FOUR = [['E2', 22], ['E3', 42]]
const fours = FOUR.flatMap(([key, row]) => blocks.filter(b => b.code.startsWith(`${key}-`) && b.deck.name === 'back' && b.lines.has(row)).flatMap(b => { const { at, floor, runs } = b.lines.get(row); return runs.filter(r => r.count === 4).map(r => ({ key, s: at, z: floor, u: (r.right + r.left) / 2, ends: edges(r) })) }))
export const curtains = FOUR.flatMap(([key]) => { const own = fours.filter(d => d.key === key), { s, z } = own[0]; return join(own.map(d => d.ends), 1.3).filter(([a, b]) => b - a > R.box_desk.group).map(u => ({ key, u, s, z })) })
export const boxDesks = fours.filter(d => curtains.some(c => c.key === d.key && d.u > c.u[0] && d.u < c.u[1]))
export const pitchBoxes = ['PN', 'PS'].flatMap(code => { const { lines } = blocks.find(b => b.code === code); return [[91, 93], [92, 94]].flatMap(([one, two]) => join(lines.get(one).runs.map(edges), 1).map(([a, b]) => ({ u: [a, b], rows: [lines.get(one), lines.get(two)] }))) })

const { line: rear, drop, deep } = roof.rear, LAST = rear.at(-1)[0], REACH = [81.3, 42.9, 14.2]
const follow = (x, k) => { let i = 1; while (i < rear.length - 1 && rear[i][0] < x) i++; const [a, b] = [rear[i - 1], rear[i]]; return mix(a[k], b[k], (x - a[0]) / (b[0] - a[0])) }
const eaveAt = X => { const lean = (follow(X - 0.5, 1) - follow(Math.min(X + 0.5, LAST), 1)) / (Math.min(X + 0.5, LAST) - X + 0.5), long = Math.hypot(lean, 1); return [X + (deep + 0.3) * lean / long, follow(X, 1) + (deep + 0.3) / long, follow(X, 2) - drop] }
const cross = (a, b) => a[0] * b[1] - a[1] * b[0]
function wallTop(list, x, y, sign) {
  const o = [0, sign * 30], way = [x - o[0], y - o[1]]
  for (const [p, q] of pairs(list)) { const a = [p.x - o[0], p.y - o[1]], e = [q.x - p.x, q.y - p.y], d = cross(way, e), k = cross(a, way) / d, far = cross(a, e) / d; if (Math.abs(d) > 1e-9 && k >= -1e-6 && k <= 1 + 1e-6 && far > 0) return [mix(p.x, q.x, k), mix(p.y, q.y, k), mix(p.z, q.z, k)] }
  const near = list.reduce((p, q) => Math.hypot(q.x - x, q.y - y) < Math.hypot(p.x - x, p.y - y) ? q : p); return [near.x, near.y, near.z]
}
// 窓の桟の並び { x, y, low, top, wall, s, fat }。s は、窓に沿った、中央からの長さ。
export const windowPosts = Object.fromEntries([['back', 1], ['main', -1]].map(([key, sign]) => {
  const path = [...spread(0, LAST, 120).map(eaveAt).map(([X, Y, z]) => [X, roof.axis + sign * Y, z]), [REACH[0], sign * REACH[1], REACH[2]]], long = pairs(path).map(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1])), end = total(long)
  const fat = [...W.post]; while (fat.at(-1) + 5 < end) fat.push(fat.at(-1) + 4.1); fat.push(end)
  const half = [0, ...pairs(fat).flatMap(([a, b]) => spread(a, b, W.pane).slice(1))].map((s, n) => { let left = s, i = 0; while (i < long.length - 1 && left > long[i]) left -= long[i++]; const [x, y, top] = path[i].map((v, k) => mix(v, path[i + 1][k], Math.min(1, left / long[i]))); return { x, y, top, s, fat: n % W.pane === 0 } })
  return [key, [...half.slice(1).map(p => ({ ...p, x: -p.x, s: -p.s })).reverse(), ...half].map(p => { const wall = wallTop(backWalls[key], p.x, p.y, sign); return { ...p, wall, low: Math.min(wall[2], p.top - 0.3) } })]
}))
export const paneMid = s => { const list = W.mid, i = Math.max(1, list.findIndex(([at]) => at >= Math.abs(s))), [p, q] = [list[i - 1], list[i]]; return mix(p[1], q[1], (Math.abs(s) - p[0]) / (q[0] - p[0])) }
const [[e0, z0], [e1, z1]] = roof.short_rear.eave, hang = x => mix(z0, z1, Math.min(1, (Math.abs(x) - e0) / (e1 - e0)))
export const endBays = endWalls.map(({ name, x, end: [a, b, low] }) => { const { high, sets } = E[name], k = Math.sign(x), pitch = (b - a) / sets, wide = pitch * E.group, wall = cornerWalls.map(w => w[1]).filter(p => p.x * k > 0).map(p => p.y).sort((p, q) => p - q); return { name, x, k, a, b, low, high, wall, top: Math.max(high, hang(x)) + 0.02, bays: Array.from({ length: sets }, (_, i) => { const m = a + pitch * (i + 0.5); return [m - wide / 2, m + wide / 2] }) } })

export const light = {
  room_center_band: 0xa4afa4, room_booth: 0xa8b2a8, room_booth_window: 0x23282b, room_booth_blind: 0xc9d0ca, room_lounge_glass: 0x1d1716, room_lounge_soffit: 0x8a4650, room_lounge_fin: 0xc4cabc, room_lounge_side: 0x6d4a50,
  room_south_glass: 0x0f1316, room_south_beam: 0x4a4f54, room_south_pillar: 0xb9b2a4, room_south_gap: 0x202326, room_south_shutter: 0xa9b0ac, room_south_step: 0x43474b, room_south_floor: 0x5f2c33,
  room_north_wall: 0xa83a35, room_north_glass: 0x6b675d, room_north_roof: 0x55585a, room_upper_wall: 0xb3b4aa, room_north_block: 0x8a3034, room_north_side: 0x4a4648, room_north_terrace: 0x7f7c78, seat_press_desk: 0x3c3e42, seat_press_front: 0x6d2833, seat_box_main_desk: 0xa9a8a6, seat_box_main_front: 0x6d2833, seat_box_main_violet: 0x47496a,
  seat_box_desk: 0xb9bcba, seat_box_curtain: 0x7c2434, side_va_deck: 0x8d9391, side_va_board: 0x7a2836, side_bench: 0x5b6460, side_bench_roof: 0xc7b2b3, side_bench_band: 0x8c2c3c, side_pitch_box: 0xd3d5d1, side_pitch_box_front: 0x973243, side_pitch_box_band: 0x8c2c3c, side_pitch_box_side: 0x7a2836,
  side_lawn: 0x5ea84a, side_turf: hex(G.colour.turf), side_floor_north: hex(G.colour.north), side_floor_main: hex(G.colour.main), side_floor_corner: hex(G.colour.corner), side_curb_north: hex(G.colour.curb), side_line_goal: 0xe8ebe4, side_line_tech: 0xe8ebe4,
  side_ad_back: 0xe3e2dd, side_ad_north: 0xe3e2dd, side_ad_south: 0xe3e2dd, side_ad_tri: 0xe3e2dd, side_ad_red: 0x8c2c3c, side_ad_teal: 0x2f6f6d, side_ad_rear: 0x55595c, side_ad_back_wall: 0xd9dadb, side_back_led: 0x5c1526, side_back_case: 0x17181b, side_back_box: 0xdcdddb,
  side_north_stair: 0xb2b1ab, step_south_drape: 0x6f4950, side_corner_wall: 0x9b9d9c, side_screen_base: 0x8f9293, side_camera_stand: 0x8a6f50,
  far_back_window: 0x9ba1a1, far_main_window: 0x737b80, far_window_sill: 0xa08f7c, far_back_glass: 0xd8d4c8, far_end_window: 0xb9bab4, far_end_beam: 0xcfc6b2, far_end_pillar: 0xd6d4cb, far_corner_door: 0x3f4447,
  far_street: 0xd3d3cc, far_street_cream: 0xcdc3a4, far_street_grey: 0xaab1b6, far_street_brown: 0x96887c, far_street_strip: 0xc9cdcd, far_street_pink: 0xc9b3a2, far_trees: 0xbfa03c, far_ground: 0x8f948c, far_hill: 0x8ea3b4
}
export const clear = ['side_bench_roof']
export const ground = ['side_lawn', 'side_turf', 'side_floor_north', 'side_floor_main', 'side_floor_corner', 'side_curb_north', 'side_line_goal', 'side_line_tech']

function brush(add) {
  const cube = (name, xs, ys, zs, skip) => block(add, name, sorted(...xs), sorted(...ys), sorted(...zs), skip)
  const sheet = (name, [x0, y0, a0, b0], [x1, y1, a1, b1], from = 0) => { const to = from + Math.hypot(x1 - x0, y1 - y0); add(name, [p3(x0, y0, a0), p3(x1, y1, a1), p3(x1, y1, b1), p3(x0, y0, b0)], [from, 0, to, 0, to, 1, from, 1]); return to }
  const flat = (name, [a, b], [c, d], z) => add(name, [p3(a, c, z), p3(b, c, z), p3(b, d, z), p3(a, d, z)], [a, 0, b, 0, b, 1, a, 1])
  const quad = (name, p, q, r, s) => { const long = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); add(name, [p, q, r, s].map(v => p3(...v)), [0, 0, long, 0, long, 1, 0, 1]) }
  return { cube, sheet, flat, quad }
}

export const smallPanes = spread(...C.pane, C.window)
export const bigPanes = (() => { const out = [0]; for (let i = 0; out.at(-1) < C.window; i++) out.push(Math.min(C.window, out.at(-1) + C.pattern[i % C.pattern.length])); return out.map(i => smallPanes[i]) })()
function centre({ cube, sheet, quad }, fine) {
  const y = -C.at, [x0, x1] = C.x, { lounge: L } = C, rear = -L.at, [f0, f1] = C.fin, foot = 9.4
  cube('room_center_band', C.x, [y - 0.35, y], C.band, ['low_y', 'bottom']); cube('room_booth', C.x, [y - 0.3, y + 0.14], [C.band[1] - 0.05, C.big[0] + 0.05], ['low_y'])
  cube('room_booth', C.x, [y - 0.35, y + 0.35], [C.small[1], C.top + 0.12], ['low_y']); cube('room_booth', C.x, [y - 0.3, y], [C.big[1], C.small[0]], ['low_y']); for (const [a, b] of [[x0, C.pane[0]], [C.pane[1], x1]]) cube('room_booth', [a, b], [y - 0.3, y], [C.big[0], C.small[1]], ['low_y', 'top', 'bottom'])
  for (const x of [x0, x1]) cube('room_booth', [x, x - Math.sign(x) * 0.12], [rear, y], [C.band[0], C.top], ['bottom', 'low_y'])
  sheet('room_booth_window', [C.pane[0], y - 0.28, C.big[0], C.small[1]], [C.pane[1], y - 0.28, C.big[0], C.small[1]], C.pane[0])
  for (const [i, from, to, down] of C.blind) { const [a, b] = [bigPanes[i] + 0.07, bigPanes[i + 1] - 0.07]; cube('room_booth_blind', [mix(a, b, from), mix(a, b, to)], [y - 0.24, y - 0.2], [mix(C.big[1], C.big[0], down), C.big[1]], ['low_y', 'top']) }
  for (const x of bigPanes) cube('room_booth', [x - 0.07, x + 0.07], [y - 0.28, y + 0.02], C.big, ['low_y', 'top', 'bottom'])
  if (fine) for (const x of smallPanes) cube('room_booth', [x - 0.06, x + 0.06], [y - 0.28, y + 0.02], C.small, ['low_y', 'top', 'bottom'])
  quad('room_lounge_soffit', [x0, y, C.band[0]], [x1, y, C.band[0]], [x1, rear, L.z[1]], [x0, rear, L.z[1]]); sheet('room_lounge_side', [x0, rear, foot, L.z[1] + 0.05], [x1, rear, foot, L.z[1] + 0.05])
  sheet('room_lounge_glass', [L.x[0], rear + 0.05, foot, L.z[1]], [L.x[1], rear + 0.05, foot, L.z[1]], L.x[0])
  for (const k of both) {
    const out = k < 0 ? x0 : x1, end = k < 0 ? L.x[0] : L.x[1], [a, b] = [[k * f0[0], -f0[1]], [k * f1[0], -f1[1]]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / long * -k * 0.2, (a[0] - b[0]) / long * -k * 0.2]
    sheet('room_lounge_fin', [out, a[1], foot, f0[2]], [...a, foot, f0[2]])
    for (const t of [0, 1]) sheet('room_lounge_fin', [a[0] + t * n[0], a[1] + t * n[1], foot, f0[2]], [b[0] + t * n[0], b[1] + t * n[1], foot, f1[2]])
    quad('room_lounge_fin', [...a, f0[2]], [...b, f1[2]], [b[0] + n[0], b[1] + n[1], f1[2]], [a[0] + n[0], a[1] + n[1], f0[2]]); sheet('room_lounge_fin', [...b, foot, f1[2]], [b[0] + n[0], b[1] + n[1], foot, f1[2]]); sheet('room_lounge_side', [a[0], a[1], foot, f0[2]], [end, rear, foot, L.z[1]])
  }
}
function southRooms({ cube, sheet, flat }) {
  const y = -S.at, [g0, g1] = S.glass, [d0] = S.door_z, foot = 9, [[s0, h0], [s1, h1]] = S.terrace, end = C.x[0], up = T.upper.center
  for (const { x: [a, b], top, pane, door } of S.room) {
    sheet('room_south_glass', [a, y - 0.15, d0, g1], [b, y - 0.15, d0, g1], a); cube('room_south_beam', [a, b], [y - 0.15, y + 0.2], [g1, top], ['low_y']); cube('room_south_step', [a, b], [y - 0.15, y + 0.02], [foot, d0], ['low_y', 'bottom'])
    const inner = pane.filter((_, i) => !door.includes(i)); cube('room_south_step', [inner[0][0], inner.at(-1)[1]], [y - 0.15, y + 0.05], [d0, g0], ['low_y', 'bottom'])
    cube('room_south_floor', [a, b], [-s1, -s0], [foot, h0], ['bottom', 'low_y']); cube('room_south_floor', [a, b], [y, -s1], [foot, h1], ['bottom', 'low_y'])
    for (const [p, q] of pairs([[a, a], ...pane, [b, b]])) if (q[0] - p[1] > 0.15) cube('room_south_beam', [p[1], q[0]], [y - 0.15, y + 0.06], [d0, g1], ['low_y', 'top', 'bottom'])
  }
  for (const [a, b] of S.pillar) { cube('room_south_pillar', [a, b], [y - 0.15, y + 0.12], [foot, S.pillar_z[1]], ['low_y', 'bottom']); sheet('room_south_gap', [a - 0.05, y - 0.13, S.pillar_z[1], S.beam], [b + 0.05, y - 0.13, S.pillar_z[1], S.beam]) }
  const { x: [a, b], top } = S.room.at(-1), { edge, z } = S.shutter; cube('room_south_beam', [b, end], [y - 0.15, y + 0.1], [foot, top], ['low_y', 'bottom']); cube('room_south_beam', [a - 0.4, end], [y - 0.1, y + 0.45], edge, ['low_y']); sheet('room_south_shutter', [a - 0.4, y, ...z], [end, y, ...z], a); flat('room_south_shutter', [a - 0.4, end], [-up.at, y], z[1]); sheet('room_upper_wall', [up.from, -up.at, z[1], up.low], [end, -up.at, z[1], up.low])
  const [far] = S.pillar[0]; sheet('room_south_pillar', [far, y + 0.12, foot, S.beam], [far, y - S.deep, foot, S.beam])
}
function northRooms({ cube, sheet, flat, quad }) {
  const y = -N.at, [a, b] = N.x, [w0, w1] = N.wall, foot = 9, glass = -N.glass_at, [r0, r1] = N.roof, { block: M, left, rear: [far, near] } = N, up = T.upper.center, low = w1 - 0.9
  cube('room_north_wall', [a, b], [y - 0.15, y], [foot, w1], ['bottom']); sheet('room_north_wall', [a, y, foot, w1], [M.x[1], -M.at, foot, w1]); flat('room_north_terrace', [a, b], [glass, y - 0.15], low)
  sheet('room_north_glass', [M.x[1], glass, low, N.glass[1]], [b, glass, low, N.glass[1]], M.x[1]); cube('room_north_block', M.x, [-up.at, -M.at], [foot, M.z[1]], ['low_x', 'low_y', 'bottom', 'top']); sheet('room_north_side', [M.x[0], -M.at, foot, M.z[1]], [M.x[0], -up.at, foot, M.z[1]])
  cube('room_north_roof', [far[0], N.roof_x], [-N.roof_back, -N.roof_at], N.roof, ['low_x'])
  const path = [[far[0], N.roof_at, r1], ...left], back = path.map((_, i) => { const k = i / (path.length - 1); return [mix(far[0], near[0], k), -up.at, mix(far[1], near[1], k)] })
  for (const [i, [p, q]] of pairs(path).entries()) { const thick = r1 - r0; sheet('room_north_roof', [p[0], -p[1], p[2] - thick, p[2]], [q[0], -q[1], q[2] - thick, q[2]], i); for (const down of [0, thick]) quad('room_north_roof', [p[0], -p[1], p[2] - down], [q[0], -q[1], q[2] - down], back[i + 1].map((v, n) => n === 2 ? v - down : v), back[i].map((v, n) => n === 2 ? v - down : v)) }
  sheet('room_upper_wall', [C.x[1], -up.at + 0.03, C.band[0], up.low], [up.to, -up.at + 0.03, C.band[0], up.low]); sheet('room_north_wall', [b, y, foot, w1], [b, glass, foot, w1]); sheet('room_north_wall', [b, glass, foot, N.glass[1]], [b, -N.roof_back, foot, N.glass[1]])
}

function desks(add, fine) {
  const { before, depth, high, thick, panel } = R.booth_press, press = onDeck(add, belts.W3)
  for (const { u, s, z, violet } of [...pressDesks, ...mainDesks]) { const f = s - before - depth / 2, [top, front] = violet === undefined ? ['seat_press_desk', 'seat_press_front'] : ['seat_box_main_desk', violet ? 'seat_box_main_violet' : 'seat_box_main_front']; press.box(top, u, [f, f + depth], [z + high - thick, z + high], fine ? [] : ['bottom', 'left', 'right', 'back']); press.band(front, [f + 0.02, z + high - thick - panel], [f + 0.02, z + high - thick], ...u) }
  const D = R.box_desk, box = onDeck(add, belts.E2)
  for (const { u, s, z } of boxDesks) { const f = s - D.before; box.box('seat_box_desk', [u - D.long / 2, u + D.long / 2], [f, f + D.depth], [z + D.high - D.thick, z + D.high], fine ? [] : ['bottom', 'left', 'right', 'back']) }
  for (const { u, s, z } of curtains) for (const [at, [low, high], over] of [[s - D.curtain_before, D.curtain, D.over[0]], [s + D.curtain_back, D.rear, D.over[1]]]) box.band('seat_box_curtain', [at, z + low], [at, z + high], u[0] - over, u[1] + over)
}

const canopy = R.bench.roof, divisions = 4
export const benchRoof = [...canopy.slice(0, -1).flatMap((p, i) => {
  const before = canopy[Math.max(i - 1, 0)], q = canopy[i + 1], after = canopy[Math.min(i + 2, canopy.length - 1)]
  return Array.from({ length: divisions }, (_, j) => p.map((v, k) => {
    const t = j / divisions, a = v + (q[k] - before[k]) / 6, b = q[k] - (after[k] - v) / 6
    const mid = mix(a, b, t)
    return mix(mix(mix(v, a, t), mid, t), mix(mid, mix(b, q[k], t), t), t)
  }))
}), canopy.at(-1)]
function pitchside(add, { cube, sheet, quad }, fine) {
  const V = R.va, H = R.bench, X = R.boxes, main = onDeck(add, belts.W1)
  for (const xs of V.x) {
    cube('side_va_deck', xs, [-V.back, -V.front], [0, V.high]); cube('side_va_deck', xs, [-V.back, -V.chair[1][0] + 0.6], [V.high, V.chair[1][1]])
    cube('side_va_board', xs, [-V.front, -V.front + V.thick], [0, V.board]); const side = xs.reduce((p, q) => Math.abs(p) < Math.abs(q) ? p : q); cube('side_va_board', [side, side + Math.sign(side) * V.thick], [-V.back, -V.front], [0, V.board])
  }
  for (const xs of H.x) {
    const roof = fine ? benchRoof : H.roof, [s, h] = H.roof.at(-1)
    cube('side_bench', xs, [-H.back, -H.front], [0, H.step])
    const sill = fine ? divisions : 1, crown = roof.length - 1 - sill
    main.strip('side_bench', [[roof[0][0], H.step], ...roof.slice(0, sill + 1)], ...xs)
    main.strip('side_bench_roof', roof.slice(sill, crown + 1), ...xs)
    main.strip('side_bench_band', roof.slice(crown), ...xs)
    main.box('side_bench_band', xs, [s - 0.05, s], [h - H.band + 0.05, h + 0.05], ['back'])
    if (fine) for (const x of xs) for (const [[s0, h0], [s1, h1]] of pairs(roof)) quad('side_bench_roof', [x, -s0, H.step], [x, -s1, H.step], [x, -s1, h1], [x, -s0, h0])
  }
  for (const { u, rows: [one, two] } of pitchBoxes) {
    const front = one.at - X.before, next = two.at - X.before + 0.1, back = two.at + 0.62, [z0, z1] = [one.floor, two.floor]
    main.box('side_pitch_box', u, [front, next], [0, z0], ['bottom', 'back']); main.box('side_pitch_box', u, [next, back], [0, z1])
    main.box('side_pitch_box_front', u, [front - X.thick, front], [0.02, z0 + X.board], ['bottom']); main.box('side_pitch_box_front', u, [next - X.thick, next], [z0, z1 + X.board - 0.1], ['bottom']); main.box('side_pitch_box_front', u, [back, back + X.thick], [0, z1 + X.rear[0]], ['bottom']); main.box('side_pitch_box_band', u, [back - 0.02, back + X.thick], [z1 + X.rear[0], z1 + X.rear[1]], [])
    for (const k of u) main.box('side_pitch_box_side', sorted(k, k + (k === u[0] ? -0.05 : 0.05)), [front, back], [0, z0 + X.board - 0.15], ['bottom'])
  }
}

export const deepNorth = tiers.N1.first.s0 - T.north.thick + T.north.recess_in
function grounds({ flat }) {
  const [lx, low, high] = G.turf, wall = T.front.back_at, south = tiers.S2.first.s0 - 0.25, line = 0.012, { goal_line: L, tech: K } = G
  const [px, py] = [PITCH.length / 2, PITCH.width / 2]; flat('side_lawn', [-lx, lx], [low, -py], 0); flat('side_lawn', [-lx, lx], [py, high], 0); for (const k of both) flat('side_lawn', sorted(k * px, k * lx), [-py, py], 0)
  flat('side_turf', [-south, G.north], [high, wall], 0); flat('side_turf', [-south, G.north], [G.main, low], 0); flat('side_turf', [lx, G.north], [low, high], 0); flat('side_turf', [-south, -lx], [low, high], 0)
  flat('side_floor_corner', [58, G.north + 8], [wall, wall + 12], 0); flat('side_floor_corner', [-south - 5, -58], [wall, wall + 12], 0)
  flat('side_floor_north', [G.north, deepNorth - G.curb], [G.main, wall], 0); flat('side_curb_north', [deepNorth - G.curb, deepNorth], [-G.curb_y, G.curb_y], 0.004); flat('side_floor_main', [-74, 74], [-54, G.main], 0); flat('side_turf', [-G.door, G.door], [wall, wall + 13], 0)
  for (const k of both) { flat('side_line_goal', sorted(k * (L.x - L.wide / 2), k * (L.x + L.wide / 2)), [-L.y, L.y], line); for (const e of both) flat('side_line_goal', sorted(k * L.fold, k * L.x), sorted(e * L.y, e * (L.y - L.wide)), line) }
  const [a, b] = K.x, [y0, y1] = K.y, [dx, dy] = [K.dash.x, K.dash.y], w = K.wide / 2
  for (const k of both) { for (let x = a; x < b; x += total(dx)) flat('side_line_tech', sorted(k * x, k * Math.min(b, x + dx[0])), [y1 - w, y1 + w], line); for (const x of [a, b]) for (let y = y1; y > y0; y -= total(dy)) flat('side_line_tech', [k * x - w, k * x + w], [Math.max(y0, y - dy[0]), y], line) }
}

const cut = ([a, b], wide, split) => { const parts = split ? [[a, split[0]], [split[1], b]] : [[a, b]]; return parts.flatMap(([p, q]) => pairs(spread(p, q, Math.max(1, Math.round((q - p) / wide))))) }
const tone = (i, k = 0) => [0, 0, 1, 1, 0, 0, 0, 2, 0, 1][(i + k * 4) % 10], dyed = [undefined, 'side_ad_red', 'side_ad_teal']
// 看板の板 { name, from と to は両端の [x, y], tone は 0 が白、1 がえんじ、2 が青緑 }。way は、見せる面の向き。
export const adPanels = [
  ...cut(A.back.x, A.wide, A.back.split).map(([p, q], i) => ({ name: 'side_ad_back', from: [p, A.back.y], to: [q, A.back.y], way: [0, -1], tone: tone(i) })),
  ...A.north.flatMap(([x, a, b], k) => cut([a, b], A.wide).map(([p, q], i) => ({ name: 'side_ad_north', from: [x, p], to: [x, q], way: [-1, 0], tone: tone(i, k + 1) }))),
  ...A.south.flatMap(([x, a, b]) => cut([a, b], A.wide).map(([p, q], i) => ({ name: 'side_ad_south', from: [x, p], to: [x, q], way: [1, 0], tone: tone(i, 1) })))
]
function adverts(add, { cube, quad, sheet }, fine) {
  // 看板の正面だけに升を割り当てる。横は板番号の2倍から幅1、縦は2から3（奥の壁は4から5）。裏や側面は元の座標。
  const faceOf = (axis, at, slot, v = 2) => (name, points, uv) => {
    const u = slot * 2
    add(name, points, points.every(p => p[axis] === at) ? [u, v, u + 1, v, u + 1, v + 1, u, v + 1] : uv)
  }
  for (const [i, { name, from: [x0, y0], to: [x1, y1], way: [wx, wy], tone: hue }] of adPanels.entries()) {
    const face = dyed[hue] ?? name, gap = 0.015, xs = wx ? [x0, x0 - wx * A.thick] : [x0 + gap, x1 - gap], ys = wy ? [y0, y0 - wy * A.thick] : [y0 + gap, y1 - gap], rear = wx ? (wx > 0 ? 'low_x' : 'high_x') : wy > 0 ? 'low_y' : 'high_y'
    block(faceOf(wx ? 'x' : 'y', wx ? x0 : y0, i), face, sorted(...xs), sorted(...ys), [0.03, A.high], ['bottom', rear])
    const back = wx ? xs[1] : ys[1]; if (fine) sheet('side_ad_rear', wx ? [back, ys[0], 0.03, A.high] : [xs[0], back, 0.03, A.high], wx ? [back, ys[1], 0.03, A.high] : [xs[1], back, 0.03, A.high])
  }
  for (const [n, { at: [x, a], to: [, b] }] of A.tri.entries()) {
    const k = Math.sign(x), far = x + k * A.tri_deep, h = A.tri_high
    for (const [i, [p, q]] of cut([a, b], A.wide / 2).entries()) { const face = dyed[tone(i, n + 2)] ?? 'side_ad_tri'; quad(face, [x, p, 0.02], [x, q, 0.02], [far, q, h], [far, p, h]) }
    quad('side_ad_rear', [far, a, 0], [far, b, 0], [far, b, h], [far, a, h]); for (const y of [a, b]) quad('side_ad_tri', [x, y, 0], [far, y, 0], [far, y, h], [x, y, 0.02])
  }
  const y = T.front.back_at, { led, box, wall_board: P } = B
  for (const k of both) {
    cube('side_back_case', led.x.map(x => k * x), [y - led.thick, y], [led.z[0] - 0.06, led.z[1] + 0.06], ['high_y']); sheet('side_back_led', [k * led.x[0], y - led.thick - 0.01, ...led.z], [k * led.x[1], y - led.thick - 0.01, ...led.z])
    for (const [i, [p, q]] of cut(P.x, 3.7).entries()) block(faceOf('y', y - .05, i + 2, 4), i % 2 ? 'side_ad_red' : 'side_ad_back_wall', sorted(k * p, k * q), [y - 0.05, y], P.z, ['high_y'])
  }
  for (const x of box.x) cube('side_back_box', [x - box.wide / 2, x + box.wide / 2], [y - box.deep, y], [0, box.high])
}

const slope = Object.values(Q.rows).map(([name, side, first, last]) => {
  const { belt, rows } = tiers[name], own = rows.filter(r => r.row >= first && r.row <= last), u = r => side === 'a' ? r.runs[0][0] : r.runs.at(-1)[1], tip = own.map(r => ({ ...belt.at(u(r), r.s0), z: r.z })), end = { ...belt.at(u(own.at(-1)), own.at(-1).s1), z: 2 * tip.at(-1).z - tip.at(-2).z }
  const long = Math.hypot(end.x - tip[0].x, end.y - tip[0].y), way = [(end.x - tip[0].x) / long, (end.y - tip[0].y) / long], inside = belt.at(u(own[0]) + (side === 'a' ? 2 : -2), own[0].s0), k = (inside.x - tip[0].x) * way[1] - (inside.y - tip[0].y) * way[0] > 0 ? -1 : 1, n = [way[1] * k, -way[0] * k]
  const off = Q.out + Math.max(...own.flatMap(r => [r.s0, r.s1].map(s => { const p = belt.at(u(r), s); return (p.x - tip[0].x) * n[0] + (p.y - tip[0].y) * n[1] })))
  return [...tip, end].map(p => { const t = (p.x - tip[0].x) * way[0] + (p.y - tip[0].y) * way[1]; return { x: tip[0].x + way[0] * t + n[0] * off, y: tip[0].y + way[1] * t + n[1] * off, n: n.map(v => v * Q.thick), top: p.z + Q.rise } })
})
const straight = Object.values(Q.wall).map(list => { const [[x0, y0], [x1, y1]] = [list[0], list.at(-1)], long = Math.hypot(x1 - x0, y1 - y0), n = [(y0 - y1) / long * Q.thick, (x1 - x0) / long * Q.thick]; return list.map(([x, y, top]) => ({ x, y, n, top })) })
export const cornerRails = [...slope, ...straight].map(wall => wall.map(p => ({ ...p, low: Q.low })))
function ends(add, { cube, sheet, quad }, fine) {
  const t = R.north_stair, steps = fine ? t.step : 6, { ne, nw } = T.corner
  for (const { tri, tip } of [ne, nw]) for (let i = 0; i < steps; i++) {
    const at = k => [mix(tip[0], tri[0], k) + 0.05, mix(tip[1], tri[1], k)], [p, q] = [at(i / steps), at((i + 1) / steps)], z = (i + 1) / steps * t.top, low = i / steps * t.top
    quad('side_north_stair', [p[0], p[1], low], [p[0] + t.wide, p[1], low], [p[0] + t.wide, p[1], z], [p[0], p[1], z]); quad('side_north_stair', [p[0], p[1], z], [p[0] + t.wide, p[1], z], [q[0] + t.wide, q[1], z], [q[0], q[1], z])
  }
  const cover = onDeck(add, belts.S1), out = R.drape.out
  for (const k of both) for (const [i, r] of tiers.S1b.rows.entries()) {
    const u = (k < 0 ? r.cells[0].a : r.cells.at(-1).b) + k * 0.06, end = i === tiers.S1b.rows.length - 1 ? r.s1 + 0.3 : r.s1, high = r.z - R.drape.drop
    add('step_south_drape', [cover.at(u + k * out, r.s0, 0), cover.at(u + k * out, end, 0), cover.at(u, end, high), cover.at(u, r.s0, high)], [r.s0, 0, end, 0, end, 1, r.s0, 1])
  }
  for (const wall of cornerRails) for (const [p, q] of pairs(wall)) {
    for (const off of [0, 1]) sheet('side_corner_wall', [p.x + off * p.n[0], p.y + off * p.n[1], p.low, p.top], [q.x + off * q.n[0], q.y + off * q.n[1], q.low, q.top])
    quad('side_corner_wall', [p.x, p.y, p.top], [q.x, q.y, q.top], [q.x + q.n[0], q.y + q.n[1], q.top], [p.x + p.n[0], p.y + p.n[1], p.top])
  }
  for (const wall of cornerRails) for (const p of [wall[0], wall.at(-1)]) sheet('side_corner_wall', [p.x, p.y, p.low, p.top], [p.x + p.n[0], p.y + p.n[1], p.low, p.top])
  const base = Q.screen_base
  for (const { from, to, z } of [roof.screens.south_west, roof.screens.north_east]) {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]), d = [(to[0] - from[0]) / long, (to[1] - from[1]) / long], away = Math.sign(d[1] * from[0] - d[0] * from[1]), top = z[0] - 0.15, over = (base.wide - long) / 2, at = (s, back) => [from[0] + d[0] * s + d[1] * away * back, from[1] + d[1] * s - d[0] * away * back], c = [[-over, 0.2], [long + over, 0.2], [long + over, base.deep], [-over, base.deep]].map(p => at(...p))
    c.forEach((p, i) => sheet('side_screen_base', [...p, top - base.high, top], [...c[(i + 1) % 4], top - base.high, top])); quad('side_screen_base', ...c.map(p => [...p, top]))
  }
  for (const { x, y, z } of Q.camera) cube('side_camera_stand', x, y, [z - 0.12, z], [])
}

function windows({ cube, sheet, quad }, fine) {
  for (const [key, posts] of Object.entries(windowPosts)) {
    const name = `far_${key}_window`, inward = key === 'main' ? 1 : -1, face = inward > 0 ? 'low_y' : 'high_y'
    for (const p of posts) { if (!fine && !p.fat) continue; const w = (p.fat ? W.wide : W.thin) / 2; cube(name, [p.x - w, p.x + w], [p.y, p.y + inward * (p.fat ? 0.25 : 0.1)], [p.low, p.top + 0.1], ['top', 'bottom', face]) }
    const line = fine ? posts : posts.filter((p, i) => p.fat && (i % (W.pane * 3) === 0 || i === posts.length - 1))
    for (const [p, q] of pairs(line)) {
      quad('far_window_sill', p.wall, q.wall, [q.x, q.y, q.low + 0.02], [p.x, p.y, p.low + 0.02])
      if (key === 'back' && Math.min(p.x, q.x) > W.back.frost) sheet('far_back_glass', [p.x, p.y - 0.02, p.low, p.top + 0.05], [q.x, q.y - 0.02, q.low, q.top + 0.05], p.s)
      const bar = (z, h) => quad(name, ...[[p, -h], [q, -h], [q, h], [p, h]].map(([v, e]) => [v.x, v.y + inward * 0.08, z(v) + e])); bar(v => v.top, 0.12); bar(v => v.low, 0.08)
      if (fine) for (const k of both) { const z = v => paneMid(v.s) + k * W.half; if ([p, q].every(v => z(v) < v.top - 0.15 && z(v) > v.low + 0.1)) bar(z, W.thin / 2) }
    }
  }
  for (const { x, k, a, b, low, high, top, bays, wall } of endBays) {
    const solid = [a - 0.01, ...bays.flat(), b + 0.01]
    for (let i = 0; i < solid.length; i += 2) cube('far_end_window', [x, x - k * 0.2], [solid[i], solid[i + 1]], [low, high], ['top', 'bottom', k > 0 ? 'high_x' : 'low_x'])
    if (fine) for (const [p, q] of bays) { for (const y of [1, 2].map(i => mix(p, q, i / 3))) cube('far_end_window', [x - k * 0.02, x - k * 0.12], [y - 0.045, y + 0.045], [low, high], ['top', 'bottom', k > 0 ? 'high_x' : 'low_x']); cube('far_end_window', [x - k * 0.02, x - k * 0.14], [p, q], [low, low + 0.1], ['bottom', k > 0 ? 'high_x' : 'low_x']) }
    cube('far_end_beam', [x + k * 0.1, x - k * E.beam_out], wall, [high, top], [k > 0 ? 'high_x' : 'low_x'])
    const at = x - k * E.pillar_out, [mid, gap] = E.pillar[k > 0 ? 'north' : 'south'], foot = tiers.N2.last.z - 0.2, [wide, block] = E.pillar_foot
    for (let i = 0; i < E.pillar_count; i++) {
      const y = mid + (i - (E.pillar_count - 1) / 2) * gap, box = (half, z) => cube('far_end_pillar', [at - half, at + half], [y - half, y + half], z, ['bottom'])
      box(E.pillar_wide / 2, [block, hang(at)]); box(wide / 2, [foot, block])
    }
  }
  const { span, z } = R.corner_door; for (const name of R.corner_door.corner) {
    const list = name[1] === 'e' ? backWalls.back : backWalls.main, [p, q] = name[0] === 's' ? [list[0], list[1]] : [list.at(-1), list.at(-2)], long = Math.hypot(q.x - p.x, q.y - p.y), way = [(q.x - p.x) / long, (q.y - p.y) / long], k = p.x * way[1] - p.y * way[0] > 0 ? -1 : 1, at = (t, off) => [p.x + way[0] * t + way[1] * k * off, p.y + way[1] * t - way[0] * k * off]
    sheet('far_corner_door', [...at(span[0], 0.05), ...z], [...at(span[1], 0.05), ...z])
    for (const t of span) { const post = (a, b, c, d) => sheet('far_end_pillar', [...at(a, b), z[0], z[1] + 0.25], [...at(c, d), z[0], z[1] + 0.25]); post(t - 0.12, 0.2, t + 0.12, 0.2); post(t - 0.12, 0, t - 0.12, 0.2); post(t + 0.12, 0.2, t + 0.12, 0) }
  }
}
const TONES = { white: 'far_street', cream: 'far_street_cream', grey: 'far_street_grey', brown: 'far_street_brown', strip: 'far_street_strip', pink: 'far_street_pink' }
function outside({ cube, sheet, quad }, fine) {
  for (const { x, y, top, tone } of O.street) cube(TONES[tone], x, y, [O.base, top], ['bottom'])
  for (const [x, y, wide, top] of O.trees) { const n = fine ? 26 : 8, tall = u => wide < 5 ? top - 4.5 * Math.abs(u) : top * (0.9 + 0.07 * Math.sin(u * 1.1) + 0.04 * Math.sin(u * 2.7 + 1)); for (const [p, q] of pairs(spread(-wide / 2, wide / 2, n))) sheet('far_trees', [x + p, y, O.base, tall(p)], [x + q, y, O.base, tall(q)], p) }
  const ring = [96, 200, O.far], n = 24, at = (r, i) => [r * Math.cos(i / n * 360 * deg), r * Math.sin(i / n * 360 * deg), O.base]
  for (const [p, q] of pairs(ring)) for (let i = 0; i < n; i++) quad('far_ground', at(p, i), at(p, i + 1), at(q, i + 1), at(q, i))
  const crest = a => { const list = O.hill, i = Math.max(1, list.findIndex(([d]) => d >= a)), [p, q] = [list[i - 1], list[i]]; return mix(p[1], q[1], (a - p[0]) / (q[0] - p[0])) + (fine ? 0.22 * Math.sin(a * 0.9) + 0.12 * Math.sin(a * 2.3 + 1) : 0) }
  for (const [p, q] of pairs(spread(-180, 180, fine ? 240 : 60))) { const v = a => [O.far * Math.cos(a * deg), O.far * Math.sin(a * deg), O.base, 15 + O.far * Math.tan(crest(a) * deg)]; sheet('far_hill', v(p), v(q), p) }
}

export function build(add, fine) {
  const draw = brush(add); centre(draw, fine); southRooms(draw); northRooms(draw); desks(add, fine); pitchside(add, draw, fine); grounds(draw); adverts(add, draw, fine); ends(add, draw, fine); windows(draw, fine); outside(draw, fine)
}
