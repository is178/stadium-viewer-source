import { blocks, blockOf, d, decks, stadium, toDeck } from './geometry.js'
import { mix, p3, pairs, spot } from './pen.js'

const S = stadium.shell.stands, BEHIND = stadium.shell.chairs.riser_behind
const { floor: CROSS } = S.cross_aisle, { floor: WIDE } = S.wide_aisle, { floor: UPPER } = S.upper_aisle, F3 = S.floor_3f, G = S.gate_walls.tops, BEAM = S.gate_beams, FRONT = S.front, VIP = S.vip, TUNNEL = S.tunnel

export const light = {
  step_terrace: 0xc3c6c9, step_riser: 0xa9adb1, step_aisle: 0xced1d3, step_bare: 0xc3c6c9, step_stair: 0xd2d5d6, step_side: 0x9ea3a8, step_nosing: 0x6d7276, step_crossaisle: 0xc6c9cb, step_balcony: 0xb9b1a5, step_movable: 0xb4b7bb, step_movable_curtain: 0x17181b, step_tactile: 0x9b9fa2, seat_wheelchair: 0xb9bcbe, step_upper_terrace: 0xb8b4ad,
  wall_front_long: 0xd0d0c9, wall_front_end: 0xd0d0c9, wall_front_gate: 0x7f8488, wall_gate_side: 0xb4b8ba, wall_gate_beam: 0xbcc0c1, door_corner_gate: 0x4b4d50, door_se_gate: 0x55585b, wall_se_gate_side: 0xb9bdbf, wall_se_landing: 0xb4b8ba,
  door_player_tunnel: 0x15161a, wall_tunnel_top: 0xc9ccca, wall_tunnel_side: 0xd3d5d1, wall_pitch_stair: 0xc2c5c4, door_pitch_stair: 0x7f8488, wall_bench_recess: 0xcccdc7,
  room_vip_box: 0xd8d9d6, wall_vip_front: 0xc6c9c8, wall_vip_top: 0xd9dad7, door_vip: 0x6b4f37, wall_slab_3f: 0xc4c7c6, room_3f_board: 0x3f56a3, wall_3f_low: 0xcfd1ce, wall_corner_view: 0xb7b9b6,
  wall_ribbon_board: 0x111318, wall_terrace_lip: 0xb3b2ac, wall_terrace_panel: 0x9da4ad,
  door_back_vomitory: 0x5d4636, wall_back_vomitory_box: 0xc4c7c6, wall_mouth_side: 0xa9b0b4, door_south_lower: 0x4d4640, door_south_upper: 0xd8c4a4, door_north_vomitory: 0x6e543e, wall_north_vomitory_board: 0xd0d1cd, door_upper_vomitory: 0xc9cac6,
  wall_upper_front: 0x8e949b, wall_upper_side: 0xaab0b4, wall_south_cross: 0xa9adb1, wall_south_back: 0xb5b8b9, wall_south_end: 0xb5b8b9
}

const side = (deck, p, q, keep, shift = 0) => {
  const [A, B, K] = [p, q, keep].map(([x, y]) => toDeck(deck, { x, y })), l = Math.hypot(B.u - A.u, B.s - A.s), n = [(A.s - B.s) / l, (B.u - A.u) / l], c = -(n[0] * A.u + n[1] * A.s), sign = Math.sign(n[0] * K.u + n[1] * K.s + c)
  return [n[0] * sign, n[1] * sign, c * sign - shift]
}
const above = u => [1, 0, -u], below = u => [-1, 0, u]
const clip = (points, planes) => planes.reduce((poly, [a, b, c]) => poly.flatMap((p, i) => {
  const q = poly[(i + 1) % poly.length], f = a * p[0] + b * p[1] + c, g = a * q[0] + b * q[1] + c, cut = [mix(p[0], q[0], f / (f - g)), mix(p[1], q[1], f / (f - g))]
  return f >= 0 ? g >= 0 ? [p] : [p, cut] : g > 0 ? [cut] : []
}), points)
const rect = ([u0, u1], [s0, s1]) => [[u0, s0], [u1, s0], [u1, s1], [u0, s1]]
const areaOf = poly => Math.abs(poly.reduce((sum, [u, s], i) => { const [v, t] = poly[(i + 1) % poly.length]; return sum + u * t - v * s }, 0)) / 2
const without = (spans, [a, b]) => spans.flatMap(([p, q]) => b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([v, w]) => w - v > 0.01))

const runsOf = (deck, row) => blocks.filter(b => b.deck === deck && b.lines.has(row)).flatMap(b => b.lines.get(row).runs.map(r => [r.right - r.pitch / 2, r.left + r.pitch / 2])).sort((a, b) => a[0] - b[0])
function aislesOf(deck, rows) {
  const found = []
  for (const row of rows) for (const [[, a], [b]] of pairs(runsOf(deck, row))) {
    if (b - a < 0.8 || b - a > 1.35) continue
    const same = found.find(f => Math.abs(f.at - (a + b) / 2) < 0.3)
    if (same) same.all.push([a, b]); else found.push({ at: (a + b) / 2, all: [[a, b]] })
  }
  return found.filter(f => f.all.length > 1).map(({ all }) => [0, 1].map(i => all.map(v => v[i]).sort((a, b) => a - b)[all.length >> 1])).sort((a, b) => a[0] - b[0])
}
const free = (deck, aisles) => row => { const runs = runsOf(deck, row); return aisles.filter(([a, b]) => runs.every(([p, q]) => Math.min(b, q) - Math.max(a, p) < 0.25)) }
const beyond = (deck, row, end, wide = 1.75) => { const runs = runsOf(deck, row); return !runs.length ? [] : end < 0 ? [[runs[0][0] - wide, runs[0][0]]] : [[runs.at(-1)[1], runs.at(-1)[1] + wide]] }
const rowsOf = (lines, from, to, start) => { const out = []; for (let row = from; row <= to; row++) { const line = lines.get(row); if (line) out.push({ row, at: line.at, s0: out.at(-1)?.s1 ?? start, s1: line.at + BEHIND, z: line.floor }) } return out }

const mitre = (straight, corner, sample) => {
  const P = [15, 24].map(row => { const s = straight === 'main' || straight === 'back' ? blockOf(sample).lines.get(row === 15 ? 17 : 24) : decks[straight].rows.get(row === 15 ? 17 : 24), t = decks[corner].rows.get(row === 15 ? 17 : 24), A = decks[straight], B = decks[corner], det = A.c * B.s - A.s * B.c; return [(-s.at * B.s + t.at * A.s) / det, (-t.at * A.c + s.at * B.c) / det] })
  return P
}
export const mitres = { nw_main: mitre('main', 'nw', '101'), nw_north: mitre('north', 'nw'), ne_north: mitre('north', 'ne'), ne_back: mitre('back', 'ne', '143'), sw_main: mitre('main', 'sw', '113'), sw_south: mitre('south', 'sw'), se_south: mitre('south', 'se'), se_back: mitre('back', 'se', '131') }
const centre = { main: [0, -75], back: [0, 75], north: [90, 0], south: [-90, 0], nw: [75, -75], ne: [75, 75], sw: [-75, -75], se: [-75, 75] }
const atMitre = (deck, key) => side(decks[deck], ...mitres[key], centre[deck])

export function build(add, fine) {
  const slab = (name, deck, poly, z, uv) => {
    const [o, ...rest] = poly
    for (let i = 0; i + 1 < rest.length; i += 2) { const four = [o, rest[i], rest[i + 1], rest[i + 2] ?? rest[i + 1]]; add(name, four.map(([u, t]) => spot(deck, u, t, z)), four.flatMap(uv)) }
  }
  function flat(name, deck, poly, z) {
    if (poly.length < 3 || areaOf(poly) < 0.004) return
    const s = poly.map(p => p[1]), front = Math.min(...s), deep = Math.max(...s) - front || 1
    slab(name, deck, poly, z, ([u, t]) => [u, (t - front) / deep])
  }
  function upright(name, deck, p, q, z0, z1) {
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.02 || Math.abs(z1 - z0) < 0.005) return
    const k = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) ? 0 : 1
    add(name, [spot(deck, ...p, z0), spot(deck, ...q, z0), spot(deck, ...q, z1), spot(deck, ...p, z1)], [p[k], 0, q[k], 0, q[k], 1, p[k], 1])
  }
  function solid(name, deck, poly, z0, z1, back = Infinity, sides = name) {
    if (poly.length < 3 || areaOf(poly) < 0.01) return
    flat(name, deck, poly, z1); poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; if (Math.min(p[1], q[1]) < back - 0.01) upright(sides, deck, p, q, z0, z1) })
  }
  const nosing = (deck, poly, z, front) => { if (fine) flat('step_nosing', deck, clip(poly, [[0, -1, front + 0.05]]), z + 0.004) }
  function flight(deck, lane, [s0, s1], [z0, z1], n, planes = []) {
    const deep = (s1 - s0) / (n - 1)
    for (let k = 1; k < n; k++) { const from = s0 + (k - 1) * deep, poly = clip(rect(lane, [from, from + deep]), planes), z = mix(z0, z1, k / n); solid('step_stair', deck, poly, z0, z, from + deep); nosing(deck, poly, z, from) }
    const poly = clip(rect(lane, [s1, s1 + 0.2]), planes), [p, q] = poly; if (q) upright('step_stair', deck, p, q, mix(z0, z1, 1 - 1 / n), z1); nosing(deck, poly, z1, s1)
  }
  function landing(deck, [a, b], dir, { landing: [s0, s1], floor, risers, tread }, base) {
    solid('step_stair', deck, rect([a, b], [s0, s1]), base, floor, s1)
    for (let k = 1; k < risers; k++) { const near = (dir > 0 ? b : a) + dir * (risers - 1 - k) * tread, far = near + dir * tread, span = [Math.min(near, far), Math.max(near, far)], z = mix(base, floor, k / risers); solid('step_stair', deck, rect(span, [s0, s1]), base, z, s1); if (fine) flat('step_nosing', deck, rect(dir > 0 ? [far - 0.05, far] : [far, far + 0.05], [s0, s1]), z + 0.004) }
  }
  function terrace(deck, rows, { base, planes = [], cells: spans = () => [[-99, 99]], holes = [], lanes: where = () => [], risers = 2, box = 0.4, late = 0, top, name = 'step_terrace' }) {
    rows.forEach(({ row, s0, s1, z }, i) => {
      const under = rows[i - 1]?.z ?? base, over = rows[i + 1]?.z ?? top, runs = runsOf(deck, row); let cells = spans(row)
      for (const h of holes) if (s1 > h.s[0] + 0.1 && s0 < h.s[1] - 0.1) cells = without(cells, [h.u[0] - S.mouths.thick, h.u[1] + S.mouths.thick])
      const lanes = where(row).filter(lane => areaOf(clip(rect(lane, [s0, s1]), planes)) / (s1 - s0) > 0.5 && cells.some(([a, b]) => lane[0] > a - 0.3 && lane[1] < b + 0.3)), seats = lanes.reduce(without, cells)
      const bare = fine ? runs.reduce(without, seats).filter(([a, b]) => b - a > 0.6) : [], cuts = [...lanes, ...bare].flat(), edge = v => cuts.some(u => Math.abs(u - v) < 0.02)
      const draw = (list, face, from, to) => { for (const u of list) {
        const poly = clip(rect(u, [from, to]), planes); if (poly.length < 3 || areaOf(poly) < 0.02) continue
        flat(face, deck, poly, z)
        poly.forEach((p, k) => {
          const q = poly[(k + 1) % poly.length]
          if (Math.max(p[1], q[1]) < from + 0.002) upright(fine && !i && face === name ? 'step_bare' : face === name ? 'step_riser' : face, deck, p, q, under, z)
          else if (Math.min(p[1], q[1]) < to - 0.002 && !(fine && Math.abs(p[0] - q[0]) < 0.002 && edge(p[0]))) upright('step_side', deck, p, q, Math.min(under, z - 0.75), z)
        })
      } }
      if (!fine) return draw(cells, name, s0, s1)
      draw(bare.reduce(without, seats), name, s0, s1); draw(bare, name === 'step_terrace' || name === 'step_movable' ? 'step_bare' : name, s0, s1); draw(lanes, 'step_aisle', s0 + (i ? late : 0), s1 + (over === undefined ? 0 : late))
      for (const lane of lanes) {
        if (late && i) for (const u of lane) upright('step_side', deck, [u, s0], [u, s0 + late], under, z)
        nosing(deck, clip(rect(lane, [s0 + late, s1]), planes), z, s0 + late)
        if (over === undefined) continue
        for (let k = 1; k < risers; k++) { const from = s1 + late - (risers - k) * box, poly = clip(rect(lane, [from, from + box]), planes), h = mix(z, over, k / risers); solid('step_stair', deck, poly, z, h, from + box); nosing(deck, poly, h, from) }
      }
    })
  }

  function rampart(name, points, { keep, thick, slope = 0.1, foot = 0, inner = foot, ends = [true, true], top = name, inside = name, sole = false }) {
    const normal = pairs(points).map(([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; return n })
    const k = Math.sign((keep[0] - points[0][0]) * normal[0][0] + (keep[1] - points[0][1]) * normal[0][1]) * thick
    const back = points.map(([x, y], i) => { const m = normal[i - 1] ?? normal[i], n = normal[i] ?? m, r = k / (1 + m[0] * n[0] + m[1] * n[1]); return [x + (m[0] + n[0]) * r, y + (m[1] + n[1]) * r] })
    pairs(points.map((p, i) => ({ p, q: back[i], z: p[2] }))).forEach(([a, b], i) => {
      const axis = Math.abs(normal[i][1]) > 0.5 ? 0 : 1, uv = [a.p[axis], 0, b.p[axis], 0, b.p[axis], 1, a.p[axis], 1]
      add(name, [p3(...a.p.slice(0, 2), foot), p3(...b.p.slice(0, 2), foot), p3(...b.p), p3(...a.p)], uv)
      add(top, [p3(...a.p), p3(...b.p), p3(...b.q, b.z - slope), p3(...a.q, a.z - slope)], uv)
      add(inside, [p3(...a.q, inner), p3(...b.q, inner), p3(...b.q, b.z - slope), p3(...a.q, a.z - slope)], uv)
      if (sole) add(name, [p3(...a.p.slice(0, 2), foot), p3(...b.p.slice(0, 2), foot), p3(...b.q, inner), p3(...a.q, inner)], uv)
    })
    for (const [i, on] of [[0, ends[0]], [points.length - 1, ends[1]]]) if (on) { const [x, y, z] = points[i], q = back[i]; add(name, [p3(x, y, foot), p3(...q, inner), p3(...q, z - slope), p3(x, y, z)], [0, 0, thick, 0, thick, 1, 0, 1]) }
  }
  const along = (deck, list, s, z) => list.map(u => { const p = spot(deck, u, s, 0); return [p.x, p.y, z] })
  const behind = (name, deck, [a, b], s, z, how) => { const k = spot(deck, (a + b) / 2, s + 9, 0); rampart(name, along(deck, [a, b], s, z), { keep: [k.x, k.y], slope: 0, ...how }) }
  function flank(name, deck, u, out, edge, foot, { ends = [true, true], top = name } = {}) {
    const points = edge.map(([s, z]) => { const p = spot(deck, u, s, 0); return [p.x, p.y, z] }), k = spot(deck, u + out * 9, edge[0][0], 0)
    rampart(name, points, { keep: [k.x, k.y], thick: Math.abs(out), slope: 0, foot, ends, top })
  }
  const floorXY = (name, points, z) => { const [o, ...r] = points; for (let i = 0; i + 1 < r.length; i += 2) add(name, [o, r[i], r[i + 1], r[i + 2] ?? r[i + 1]].map(p => p3(...p, z)), [o, r[i], r[i + 1], r[i + 2] ?? r[i + 1]].flatMap(([x, y]) => [x, y])) }

  const { main, back, north, south, vip, main_upper: upM, back_upper: upB } = decks, holes = deck => S.mouths.list.filter(m => decks[m.deck] === deck), gateIn = S.gate_walls.thick
  const gate = (deck, key, keep) => side(decks[deck], ...G[key].slice(0, 2), keep, gateIn), beam = (deck, key) => side(decks[deck], ...BEAM.lines[key], [0, 0])
  const list = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i), RAMP = { from: -0.5, to: 0.32, n: 4 }
  const APART = 0.004
  function gallery(name, s1, z, below, { cells, lanes, planes, to = [], wheel = [], ramp = RAMP }) {
    const deck = decks[name], far = clip(rect([-99, 99], [s1, 200]), [...planes, ...to]); if (!far.length) throw Error(name)
    const use = lanes.filter(l => areaOf(clip(rect(l, [s1 - 0.3, s1]), planes)) > 0.15), limits = [...planes, ...to]
    for (const u of use.reduce(without, cells)) { const at = wheel.find(([a, b]) => a < (u[0] + u[1]) / 2 && b > (u[0] + u[1]) / 2); flat(at ? 'seat_wheelchair' : 'step_crossaisle', deck, clip(rect(u, [s1, 200]), limits), z + APART / 2); const [p, q] = clip(rect(u, [s1, s1 + 0.01]), planes); if (q) upright('step_riser', deck, p, q, below, z) }
    for (const u of use) { flat('step_crossaisle', deck, clip(rect(u, [s1 + ramp.to, 200]), limits), z + APART / 2); flight(deck, u, [s1 + ramp.from, s1 + ramp.to], [below, z], ramp.n, planes); for (const v of u) upright('step_side', deck, [v, s1], [v, s1 + ramp.to], below, z) }
  }
  const edge3 = { north: [[58.2, 63.95], [76.53, 45.5]], south: [[-59.8, 63.8], [-78.7, 44.9]] }, flip = ([x, y], k) => [x, y * k], T3 = 63.95

  {
    const planes = [gate('main', 'nw_main', [30, -50]), beam('main', 'nw'), gate('main', 'sw_main', [-30, -50]), beam('main', 'sw')], recess = 20.72 + FRONT.thick - APART, hall = TUNNEL.half + TUNNEL.wall.thick, press = [[-5.01, -4.01], [4.01, 5.01]], box = VIP.half, beside = [[-24.38, -23.08], [23.08, 24.38]]
    const aisles = free(main, aislesOf(main, list(1, 13))), front = rowsOf(main.rows, 1, 14, FRONT.thick + d.front_wall_long), rear = rowsOf(main.rows, 15, 24, front.at(-1).s1), step = row => [...aisles(row), ...row > 3 && row < 14 ? press : []].filter(([a, b]) => row < 14 || a > box || b < -box)
    terrace(main, front, { base: 0, planes, cells: row => row < 4 ? [[-99, -recess], [recess, 99]] : row < 8 ? [[-99, -hall], [hall, 99]] : [[-99, 99]], lanes: row => [...step(row), ...row === 14 ? beside : [], ...row > 12 ? [...beyond(main, row, -1, 1), ...beyond(main, row, 1, 1)] : []], top: rear[0].z })
    const wide = [atMitre('main', 'nw_main'), atMitre('main', 'sw_main')], cells = [[-99, -box], [box, 99]], lanes = row => [...free(main, aislesOf(main, list(15, 24)))(row), ...beside, ...beyond(main, row, -1), ...beyond(main, row, 1)]
    terrace(main, rear, { base: front.at(-1).z, planes: wide, cells: () => cells, lanes })
    const { s1, z } = rear.at(-1); gallery('main', s1, F3.floor, z, { cells, lanes: lanes(24), planes: wide, to: [[0, -1, T3]], wheel: [[39.88, 47.88], [-47.86, -39.86]] })
    flat('step_crossaisle', main, rect([-box, box], [VIP.back + 0.3, T3]), F3.floor)
  }
  {
    const { half, thick, front, back: rear, mouth, side_top } = VIP, inside = half - thick, lanes = [[21.85, 22.78], [15.5, 16.45], [9.75, 10.7], [4, 4.95]].flatMap(([a, b]) => [[-b, -a], [a, b]]), gap = mouth.half + thick, rows = rowsOf(vip.rows, 1, 5, vip.rows.get(1).at - 0.89), foot = main.rows.get(14).floor
    rows.at(-1).s1 = rear; flat('room_vip_box', vip, rect([-inside, inside], [front + thick, rows[0].s0]), VIP.floor_front); terrace(vip, rows, { base: VIP.floor_front, cells: () => [[-inside, -gap + APART], [gap - APART, inside]], lanes: () => lanes, risers: 3, box: 0.3, late: 0.25, name: 'room_vip_box' })
    for (const lane of lanes) flight(vip, lane, [rows[0].s0 - 0.35, rows[0].s0 + 0.25], [VIP.floor_front, rows[0].z], 3)
    const [near, far] = VIP.gap, joint = mouth.half + thick / 2; for (const u of [[-half, -far], [-joint, joint], [far, half]]) behind('wall_vip_front', vip, u, front, VIP.front_top, { thick, foot, inner: VIP.floor_front, slope: VIP.front_slope })
    for (const u of [[-far, -near], [near, far]]) flight(vip, u, [front + thick - 0.3, front + thick], [foot, VIP.floor_front], 2)
    for (const k of [-1, 1]) flank('room_vip_box', vip, k * inside, k * thick, side_top, foot, { ends: [false, false] })
    for (const [a, b] of [[-half, -mouth.half], [mouth.half, half]]) behind('wall_vip_top', vip, [a, b], rear, VIP.back_top, { thick: 0.3, foot: rows.at(-1).z, inner: F3.floor })
    behind('wall_vip_top', vip, [-mouth.half, mouth.half], rear, VIP.back_top, { thick: 0.3, foot: VIP.back_under, inner: F3.floor, sole: true, ends: [false, false] })
    for (const k of [-1, 1]) flank('room_vip_box', vip, k * mouth.half, k * thick, mouth.top, main.rows.get(13).floor)
    const deep = rear + 5, m = mouth.half; flat('room_vip_box', vip, rect([-m, m], [rows[0].s0, rear]), VIP.floor_front); flat('door_vip', vip, rect([-m, m], [rear, deep]), VIP.floor_front); flat('door_vip', vip, rect([-m, m], [rear, deep]), VIP.back_under); add('door_vip', [[-m, VIP.floor_front], [m, VIP.floor_front], [m, VIP.back_under], [-m, VIP.back_under]].map(([u, z]) => spot(vip, u, deep, z)), [100, 0, 100 + 2 * m, 0, 100 + 2 * m, 1, 100, 1])
    for (const u of [-m, m]) upright('door_vip', vip, [u, rear], [u, deep], VIP.floor_front, VIP.back_under)
  }
  {
    const { half, mouth, wall, opening, stair } = TUNNEL, [[y0, z0], [y1, z1]] = wall.top, deep = mouth + 6
    for (const k of [-1, 1]) {
      rampart('wall_tunnel_side', [[k * half, y0, z0], [k * half, y1, z1]], { keep: [k * 20, y0], thick: wall.thick, slope: 0, ends: [false, true] })
      const a = k * (half + wall.thick), b = k * stair.outer, treads = 8, tread = (stair.front - stair.foot) / treads, high = main.rows.get(4).floor
      rampart('door_pitch_stair', [[a, -stair.front, FRONT.recess.outer], [b, -stair.front, FRONT.recess.outer]], { keep: [a, -90], thick: FRONT.thick, foot: high })
      upright('step_riser', main, [a, stair.front], [b, stair.front], 0, high)
      for (let i = 0; i < treads; i++) solid('wall_pitch_stair', main, rect([Math.min(a, b), Math.max(a, b)], [stair.front - (i + 1) * tread, stair.front - i * tread]), 0, high * (1 - (i + 1) / (treads + 1)))
    }
    rampart('wall_tunnel_top', [[-half - wall.thick, -mouth, FRONT.over_tunnel.outer], [half + wall.thick, -mouth, FRONT.over_tunnel.outer]], { keep: [0, -90], thick: FRONT.thick, foot: opening, sole: true })
    const inside = (p, q, z) => upright('door_player_tunnel', main, p, q, ...z); inside([-half, deep], [half, deep], [-0.6, opening]); for (const u of [-half, half]) inside([u, mouth], [u, deep], [-0.6, opening])
    slab('door_player_tunnel', main, rect([-half, half], [mouth, deep]), opening, ([u, s]) => [u, (s - mouth) / 6]); slab('door_player_tunnel', main, rect([-half, half], [mouth, deep]), -0.02, ([u, s]) => [u, (s - mouth) / 6])
  }

  {
    const east = S.back_mouth.u[0], low = blockOf('132').lines, end = 49.79, start = FRONT.thick + d.front_wall_long, gap = [S.balcony.span[1] + 0.14, 47.86], far = beyond(back, 14, 1, 1)
    const aisles = free(back, aislesOf(back, list(1, 14))), front = rowsOf(back.rows, 1, 14, start), planes = [gate('back', 'ne_back', [30, 50]), beam('back', 'ne')], corner = blockOf('131').lines
    terrace(back, front, { base: 0, planes: [...planes, below(end)], cells: row => row === 1 ? [[-99, 31.03 - APART]] : [[-99, 99]], lanes: row => [...aisles(row), ...row > 12 ? beyond(back, row, -1, 1) : [], ...row === 14 ? [[47.86, 48.86]] : [], ...beyond(back, row, 1, 1)], top: CROSS })
    const { s1, z } = front.at(-1), wide = [atMitre('back', 'ne_back'), atMitre('back', 'se_back')], { back: near, back_ends: rear } = S.cross_aisle.back, [b0, b1] = S.balcony.span, park = [S.back_mouth.u[1], b0]
    flat('step_crossaisle', back, clip(rect([-99, b0], [s1, near]), wide), CROSS); flat('step_crossaisle', back, clip(rect([-99, park[0]], [near, rear]), wide), CROSS); flat('step_crossaisle', back, rect([gap[0], gap[1]], [s1, rear]), CROSS)
    flat('step_balcony', back, rect([b0, gap[0]], [s1, S.balcony.floor_end]), S.balcony.floor + APART); upright('step_riser', back, [-99, s1], [47.86, s1], z, CROSS)
    for (const u of [b0, gap[0]]) upright('step_side', back, [u, s1], [u, rear], S.balcony.floor, CROSS)
    const lead = rowsOf(corner, 15, 16, s1); terrace(back, lead, { base: z, planes: wide, cells: () => [[47.86, 99]], lanes: () => [[47.86, 48.86]], top: low.get(17).floor })
    const ends = rowsOf(low, 17, 22, rear), stands = [[-99, east - 0.14], [gap[0], 47.86], [47.86, 99]], long = free(back, aislesOf(back, list(17, 24)))
    const lanes = row => [...long(row), [47.86, 48.86], [-48.88, -47.95], ...beyond(back, row, -1), ...beyond(back, row, 1)]
    terrace(back, ends, { base: CROSS, planes: wide, cells: () => stands, lanes: row => lanes(row).filter(([a]) => row > 17 || a > 47), top: back.rows.get(23).floor })
    const climb = (list, s) => { for (const lane of list) flight(back, lane, [s, s + 1.39], [CROSS, low.get(18).floor], 6, wide) }
    const moving = rowsOf(back.rows, 17, 22, near), inPark = ([a, b]) => a > park[0] - 0.1 && b < park[1] + 0.1; moving[0].s1 = back.rows.get(17).at + BEHIND; moving.at(-1).s1 = S.balcony.back
    terrace(back, moving, { base: CROSS, cells: () => [park], lanes: row => row > 17 ? long(row).filter(inPark) : [], top: back.rows.get(23).floor, name: 'step_movable' })
    climb(long(18).filter(inPark), moving[0].s1 - 1.39); climb(lanes(18).filter(([a, b]) => a < 47 && (a > gap[0] - 0.1 || b < east)), ends[0].s1 - 1.39)
    for (const u of [park[0] - 0.02, park[1] + 0.02]) for (const r of moving) upright('step_movable_curtain', back, [u, r.s0], [u, r.s1], S.balcony.floor, r.z)
    const last = rowsOf(back.rows, 23, 24, S.balcony.back), edge = last.at(-1); terrace(back, last, { base: ends.at(-1).z, planes: wide, lanes: row => lanes(row).filter(l => row === 24 || !(l[0] > b0 - 0.1 && l[1] < gap[0]) && !(l[0] > east && l[1] < park[0] + 0.1)) })
    const { under, top } = S.balcony.band, cut = long(23).filter(inPark), band = cut.reduce(without, [[east - 0.14, gap[0]]]); for (const u of band) behind('wall_slab_3f', back, u, S.balcony.back - 0.02, top, { thick: 0.15, foot: u[0] > b0 - 1 || u[1] < park[0] + 1 ? under : ends.at(-1).z, inner: last[0].z, sole: true })
    for (const u of [[b0, gap[0]], [east - 0.14, park[0]]]) flat('door_back_vomitory', back, rect(u, [S.balcony.back, S.balcony.back + 1.5]), under)
    gallery('back', edge.s1, F3.floor, edge.z, { cells: [[-99, 99]], lanes: lanes(24), planes: wide, to: [[0, -1, T3]], wheel: [[39.87, 47.87], [3.87, 11.86], [-11.88, -3.88], [-47.88, -39.88]] })
    flat('step_crossaisle', back, rect(S.back_mouth.u, [rear, S.balcony.back]), CROSS)
    for (const { u, top: line } of S.back_mouth.walls) flank(u < 0 ? 'door_back_vomitory' : 'wall_mouth_side', back, u, u < 0 ? -S.back_mouth.thick : S.back_mouth.thick, line, S.balcony.floor)
  }

  const tactile = (deck, [a, b], s) => { if (fine) flat('step_tactile', deck, rect([(a + b) / 2 - 0.45, (a + b) / 2 + 0.45], [s - 0.5, s - 0.05]), CROSS + 0.006) }
  for (const [name, keys, planes] of [['north', ['nw_north', 'ne_north'], [gate('north', 'nw_north', [70, -20]), beam('north', 'nw'), gate('north', 'ne_north', [70, 20]), beam('north', 'ne')]], ['south', ['sw_south', 'se_south'], [gate('south', 'sw_south', [-70, -20]), beam('south', 'sw'), atMitre('south', 'se_south')]]]) {
    const deck = decks[name], wide = keys.map(key => atMitre(name, key)), front = rowsOf(deck.rows, 7, 14, FRONT.thick + d.front_wall_side), { front: near, back: far } = S.cross_aisle[name]
    terrace(deck, front, { base: 0, planes, lanes: free(deck, aislesOf(deck, list(7, 14))), top: CROSS })
    const s1 = front.at(-1).s1; flat('step_crossaisle', deck, clip(rect([-99, 99], [s1, far]), wide), CROSS); { const [p, q] = clip(rect([-99, 99], [s1, s1 + 0.01]), wide); upright('step_riser', deck, p, q, front.at(-1).z, CROSS) }
    const rows = rowsOf(deck.rows, 17, 25, far), aisles = free(deck, aislesOf(deck, list(17, 24))), lanes = row => [...aisles(row), ...row === 25 ? [] : [...beyond(deck, row, -1), ...beyond(deck, row, 1)]], first = lanes(18).filter(l => areaOf(clip(rect(l, [rows[0].s0, rows[0].s1]), wide)) > 0.4), wheel = name === 'north' ? [[-19.64, -12.14], [12.1, 19.6]] : []
    const open = row => row === 17 ? first.reduce(without, [[-99, 99]]) : row > 23 ? wheel.reduce(without, [[-99, 99]]) : [[-99, 99]]
    if (name === 'south') terrace(deck, rows, { base: CROSS, planes: wide, holes: holes(deck), cells: open, lanes: row => row === 17 ? [] : lanes(row === 25 ? 24 : row), top: WIDE })
    else terrace(deck, rows, { base: CROSS, planes: wide, holes: holes(deck), cells: open, lanes: row => row === 17 || row === 25 ? [] : lanes(row).filter(() => row < 24) })
    for (const lane of first) { flight(deck, lane, [far - 0.52, rows[0].s1 - 0.01], [CROSS, rows[1].z], 6, wide); tactile(deck, lane, far - 0.52) }
    for (const lane of free(deck, aislesOf(deck, list(7, 14)))(14)) tactile(deck, lane, s1 + 0.55)
    if (name === 'north') {
      const top = rows.at(-1), r24 = rows.at(-2), up = lanes(24).filter(l => areaOf(clip(rect(l, [r24.s0, r24.s1]), wide)) > 0.4), to = [[0, -1, 76.56]], z = F3.floor_north, cells = [...wheel, ...up].reduce(without, [[-99, 99]])
      for (const u of cells) { flat('step_crossaisle', deck, clip(rect(u, [top.s1, 80]), [...wide, ...to]), z); const [p, q] = clip(rect(u, [top.s1, top.s1 + 0.01]), wide); if (q) upright('step_riser', deck, p, q, top.z, z) }
      for (const u of up) { flight(deck, u, [r24.s1 - 0.51, r24.s1 + 0.51], [r24.z, z], 5, wide); flat('step_crossaisle', deck, clip(rect(u, [r24.s1 + 0.51, 80]), [...wide, ...to]), z); for (const v of u) upright('step_side', deck, [v, r24.s1], [v, top.s1], r24.z, z) }
      for (const u of wheel) { const s = rows[6].s1; flat('seat_wheelchair', deck, rect(u, [s, 76.56]), z); behind('wall_north_vomitory_board', deck, u, s, 8.9, { thick: 0.15, foot: rows[6].z, inner: z }); for (const v of u) upright('step_side', deck, [v, s + 0.15], [v, 76.56], rows[6].z, z) }
    } else {
      const aisle = S.wide_aisle, E = aisle.end, rearRows = rowsOf(deck.rows, 27, 48, aisle.back_without_26), ends = [[-46.84, -45.84], [45.84, 46.84]], wideLanes = free(deck, aislesOf(deck, list(27, 47))), z27 = S.wide_steps, seats26 = runsOf(deck, 26)
      flat('step_crossaisle', deck, rect([-E, E], [aisle.front, aisle.back_without_26]), WIDE); { const [p, q] = clip(rect([-99, 99], [aisle.front, aisle.front + 0.01]), wide); upright('wall_south_cross', deck, p, q, rows.at(-1).z, WIDE) }
      const lanes27 = [...wideLanes(27), ...ends], lane26 = lanes27.filter(l => Math.abs(l[0]) < 45), row26 = deck.rows.get(26).floor
      for (const [a, b] of seats26) { const u = [Math.max(...lane26.filter(l => l[1] < a + 0.6).map(l => l[1])), Math.min(...lane26.filter(l => l[0] > b - 0.6).map(l => l[0]))]; solid('step_terrace', deck, rect(u, z27.landing), WIDE, row26, z27.landing[1], 'step_bare') }
      for (const l of lanes27) { const c = (l[0] + l[1]) / 2, near26 = seats26.map(([a, b]) => (a + b) / 2).sort((p, q) => Math.abs(p - c) - Math.abs(q - c))[0]; landing(deck, Math.abs(c) > 45 ? [Math.min(l[0], Math.sign(c) * 45.67), Math.max(l[1], Math.sign(c) * 45.67)].map(v => Math.abs(v) > 46.5 ? Math.sign(c) * E : v) : l, Math.abs(c) > 45 ? -Math.sign(c) : Math.sign(c - near26), z27, WIDE) }
      terrace(deck, rearRows, { base: WIDE, cells: () => [[-E, E]], holes: holes(deck).filter(h => h.s[0] > 75), lanes: row => row === 48 ? [] : [...wideLanes(row), ...ends], risers: 3, box: 0.265 })
      const B = S.south_back, over = B.side_over, foot = rearRows[0], tail = rearRows.at(-1), rise = (tail.z - foot.z) / (tail.s0 - foot.s0); flat('step_terrace', deck, rect([-E, E], [tail.s1, B.face]), tail.z)
      behind('wall_south_back', deck, [-E - 0.15, E + 0.15], B.face, B.top, { thick: 0.13, foot: tail.z, inner: 0 })
      const slant = s => foot.z + over + rise * (s - foot.s0), [end, level] = B.terrace_end, joint = [[end - 0.01, slant(end)], [end, level], [foot.s0 + (level - foot.z - over) / rise, level]]
      for (const k of [-1, 1]) flank('wall_south_end', deck, k * E, k * 0.15, [[foot.s0, foot.z + over], ...joint, [B.face, slant(B.face)]], F3.floor)
    }
  }

  for (const [name, k, wing, line, edge] of [['nw', -1, 'north', 'main', edge3.north], ['ne', 1, 'north', 'back', edge3.north], ['sw', -1, 'south', 'main', edge3.south], ['se', 1, 'south', 'back', edge3.south]]) {
    const deck = decks[name], planes = [atMitre(name, `${name}_${wing}`), atMitre(name, `${name}_${line}`)], rows = rowsOf(deck.rows, 15, 24, 77), aisles = free(deck, aislesOf(deck, list(15, 22))), fold = toDeck(deck, { x: wing === 'north' ? 90 : -90, y: 0 }).u > 0 ? 1 : -1, lanes = row => [...aisles(row), ...row > 16 ? beyond(deck, row, fold) : []]
    terrace(deck, rows, { base: BEAM.under, planes, lanes })
    const { s1, z } = rows.at(-1); gallery(name, s1, F3.floor, z, { cells: [[-99, 99]], lanes: lanes(24), planes, to: [side(deck, ...edge.map(p => flip(p, k)), [0, 0])], wheel: name === 'ne' ? [[-13.8, -5.8]] : [] })
    if (name !== 'se') continue
    const { floor, area, curb } = S.se_landing, wall = side(deck, [-58, 40], [-58, 50], [-80, 60], gateIn), lip = above(toDeck(deck, { x: curb.line[0][0], y: curb.line[0][1] }).u + curb.thick)
    const low = rowsOf(deck.rows, 7, 14, toDeck(deck, { x: -58, y: 40.78 }).s + FRONT.thick), start = low[5].s0
    for (const [part, extra] of [[low.slice(0, 5), []], [low.slice(5), [lip]]]) terrace(deck, part, { base: part === low.slice(0, 5) ? 0 : extra.length ? low[4].z : 0, planes: [planes[0], wall, ...extra], lanes: row => [...free(deck, [[11.43, 12.43]])(row), ...beyond(deck, row, 1)], top: extra.length ? rows[0].z : low[5].z })
    floorXY('step_crossaisle', area, floor); const [p, q] = [area[0], area[1]].map(([x, y]) => toDeck(deck, { x, y })); upright('step_riser', deck, [p.u, start], [q.u, start], low[4].z, floor)
    rampart('wall_se_landing', curb.line.map(([x, y]) => [x, y, curb.top]), { keep: [-62, 47], thick: curb.thick, slope: 0, foot: low[4].z })
  }

  {
    const { long, side: tall, recess, thick } = FRONT, X = d.front_wall_side, Y = d.front_wall_long, wall = (name, points, keep, ends) => rampart(name, points, { keep, thick, ends }), T = long.outer, R = recess.outer, top = z => z
    for (const k of [-1, 1]) { const end = G[k < 0 ? 'sw_main' : 'nw_main'][0]; wall('wall_front_long', [[end[0], end[1], T], [k * 20.72, -Y, T]], [0, -90], [true, false]); wall('wall_bench_recess', [[k * 20.72, -Y, T], [k * 20.72, -TUNNEL.stair.front, R], [k * TUNNEL.stair.outer, -TUNNEL.stair.front, R]], [k * 40, -Y], [false, true]) }
    wall('wall_front_long', [[G.ne_back[0][0], Y, T], [-31.03, Y, T]], [0, 90]); wall('wall_front_long', [[-31.03, Y, T], [-31.03, 43, T], [G.se_back[0][0] + gateIn, 43, T]], [-20, Y], [false, true])
    slab('step_crossaisle', back, rect([31.03, 50.01], [Y, 43]), 0.006, ([u, s]) => [u, s - Y])
    wall('wall_front_end', [[X, G.nw_north[0][1], tall.outer], [X, G.ne_north[0][1], tall.outer]], [90, 0]); wall('wall_front_end', [[-X, G.sw_south[0][1], tall.outer], [-X, 38.27, tall.outer], [-58, 40.78, tall.outer]], [-90, 0])
    const skin = 0.008, door = (a, b, z, keep, out) => rampart('wall_front_gate', [a, b].map(([x, y]) => [x + out[0] * skin, y + out[1] * skin, z + skin]), { keep, thick: thick + skin * 2 })
    for (const [x, y] of [[48.4, -Y], [30.4, -Y], [-21.5, -Y], [-30.4, -Y], [-48.4, -Y], [30.4, Y], [-30.4, Y]]) door([x - 0.55, y], [x + 0.55, y], T, [0, y * 2], [0, -Math.sign(y)])
    for (const x of [-X, X]) for (const y of [-20.1, 20.1]) door([x, y - 0.55], [x, y + 0.55], tall.outer, [x * 2, 0], [-Math.sign(x), 0])
    const seats = { sw_south: [-80, -20], sw_main: [-30, -60], nw_main: [30, -60], nw_north: [80, -20], ne_north: [80, 20], ne_back: [30, 60], se_south: [-70, 44], se_back: [-30, 50] }
    for (const [key, points] of Object.entries(G)) rampart(key.startsWith('se') ? 'wall_se_gate_side' : 'wall_gate_side', points, { keep: seats[key], thick: gateIn, slope: 0, foot: key.startsWith('se') ? S.gate_walls.foot_se : -0.4 })
    const cross = (points, keep, under, sole, ends) => rampart('wall_gate_beam', points.map(p => [...p.slice(0, 2), BEAM.outer]), { keep, thick: BEAM.thick, foot: under, sole, ends })
    const reveal = (name, a, b, keep, under) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); let n = [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; if ((keep[0] - a[0]) * n[0] + (keep[1] - a[1]) * n[1] < 0) n = n.map(v => -v); const at = (p, t, z) => p3(p[0] + n[0] * t, p[1] + n[1] * t, z), t0 = BEAM.thick, t1 = 1.1; add(name, [at(a, t0, under + 0.02), at(b, t0, under + 0.02), at(b, t1, under + 0.02), at(a, t1, under + 0.02)], [0, 0, l, 0, l, 1, 0, 1]) }
    for (const [key, a, b] of [['sw', 'sw_south', 'sw_main'], ['nw', 'nw_main', 'nw_north'], ['ne', 'ne_north', 'ne_back']]) {
      const [p, q] = BEAM.lines[key], [m, n] = [a, b].map(g => G[g].at(-1)), keep = centre[key]; cross([p, m], keep, 1.2, false, [true, false]); cross([m, n], keep, BEAM.under, true, [false, false]); cross([n, q], keep, 1.2, false, [false, true]); reveal('door_corner_gate', m, n, keep, BEAM.under)
    }
    const [a, b] = BEAM.se_back, c = G.se_south.at(-1), e = BEAM.lines.se[1]; cross([a, b], centre.se, BEAM.under_se_back, true, [false, true]); cross([b, c], centre.se, BEAM.under_se, true, [true, false]); cross([c, e], centre.se, 2.5, false, [false, true]); reveal('door_se_gate', a, b, centre.se, BEAM.under_se_back); reveal('door_se_gate', b, c, centre.se, BEAM.under_se)
  }

  for (const b of blocks.filter(b => b.tier === 1 && b.rows.includes(24) && b.deck !== north && b.deck !== south && !['B12', '104', '110'].includes(b.code))) {
    const row = b.rows.at(-1), deck = b.deck, s = deck.rows.get(24).at + BEHIND, line = b.lines.get(row), P = S.parapet_3f, how = { thick: P.thick, foot: deck.rows.get(24).floor, inner: F3.floor }
    if (row === 61) { const at = Math.min(s, line.at - 0.76) - 0.04, u = line.runs.flatMap(r => [r.right - r.pitch / 2 - 0.05, r.left + r.pitch / 2 + 0.05]); behind('room_3f_board', deck, [Math.min(...u), Math.max(...u)], at, P.board, { thick: 0.03, foot: F3.floor - 0.1 }) }
    else if (row === 62) behind('wall_corner_view', deck, [b.right + 0.1, b.left - 0.1], s - APART, P.top_corner_view, how)
    else {
      const long = deck === main || deck === back, way = (u, k) => !long || b.right * b.left < 0 ? u : u * k < 0 ? u - k * P.entry : Math.max(-P.far, Math.min(P.far, u))
      behind(b.code === '142' ? 'wall_back_vomitory_box' : 'wall_3f_low', deck, [way(b.right, -1), way(b.left, 1)], s - APART, P.top, how)
    }
  }

  for (const { kind, deck: name, u: [u0, u1], s: [s0, s1], floor, lintel, top: [low, high] } of S.mouths.list) {
    const deck = decks[name], t = S.mouths.thick, lower = kind === 'door_south_lower' || kind === 'door_north_vomitory', deep = s1 + (kind === 'door_south_upper' ? 3.67 : lower ? 5 : 3.5), wide = u1 - u0
    for (const [u, out] of [[u0, -t], [u1, t]]) { flank('wall_mouth_side', deck, u, out, [[s0, low], [s1, high]], floor, { ends: [true, false] }); upright(kind, deck, [u, s1], [u, deep], floor, lintel) }
    behind('wall_mouth_side', deck, [u0 - t, u1 + t], s1, high, { thick: 0.15, foot: lintel, sole: true })
    flat('step_crossaisle', deck, rect([u0, u1], [s0, s1]), floor); flat(kind, deck, rect([u0, u1], [s1, deep]), floor); flat(kind, deck, rect([u0, u1], [s1 + 0.15, deep]), lintel)
    add(kind, [[u0, floor], [u1, floor], [u1, lintel], [u0, lintel]].map(([u, z]) => spot(deck, u, deep, z)), name === 'main_upper' ? [100 + wide, 0, 100, 0, 100, 1, 100 + wide, 1] : [100, 0, 100 + wide, 0, 100 + wide, 1, 100, 1])
  }

  {
    const T = S.terrace_4f, F = S.terrace_front, corners = F.line, thick = F.thick
    const half = (i, deck, keep) => { const [a, b, c] = [corners[i - 1], corners[i], corners[i + 1]], unit = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l] }, m = unit(b, a), n = unit(b, c), dir = [m[0] + n[0], m[1] + n[1]]; return side(decks[deck], b, [b[0] + dir[0], b[1] + dir[1]], keep) }
    pairs(corners).forEach(([a, b], i) => {
      const panel = i === 0 || i === 6, keep = [(a[0] + b[0]) * 2, (a[1] + b[1]) * 2]
      const lift = (z, p) => [...p, z], body = { keep, thick, ends: [false, false], top: 'wall_terrace_lip' }
      rampart(panel ? 'wall_terrace_panel' : 'wall_ribbon_board', [lift(panel ? F.top : F.board_top, a), lift(panel ? F.top : F.board_top, b)], { ...body, slope: panel ? F.slope : 0, foot: (panel ? 10.7 : F.under) - APART, inside: 'wall_terrace_lip', sole: true })
      if (!panel) rampart('wall_terrace_lip', [lift(F.top, a), lift(F.top, b)], { ...body, slope: F.slope, foot: F.board_top })
    })
    const levels = (deck, rows, steps, planes, risers, box) => terrace(decks[deck], rows.map(([s0, s1, z], row) => ({ row, s0, s1, z })), { base: F.under, planes, lanes: row => row < rows.length - 1 ? steps : [], risers, box, name: 'step_upper_terrace' })
    levels('main_terrace', T.main, T.steps.main, [half(1, 'main', [0, -90]), half(2, 'main', [0, -90])], 2, 0.41); levels('back_terrace', T.main, T.steps.back.map(([a, b]) => [-b, -a]), [half(5, 'back', [0, 90]), half(6, 'back', [0, 90])], 2, 0.41)
    levels('north_terrace', T.north, T.steps.north.flatMap(([a, b]) => [[-b, -a], [a, b]]), [half(3, 'north', [90, 0]), half(4, 'north', [90, 0])], 3, 0.275)
    for (const [name, i, j, k, edge, [mid, z0, z1]] of [['nw', 2, 3, -1, T.corner_north_edge, T.corner_north], ['ne', 4, 5, 1, T.corner_north_edge, T.corner_north], ['sw', 1, 0, -1, [[-68.6, 62.5], [-81.8, 49.6]], T.corner_south], ['se', 6, 7, 1, [[-68.6, 62.5], [-81.8, 49.6]], T.corner_south]]) {
      const deck = `${name}_terrace`, s0 = toDeck(decks[deck], { x: corners[i][0], y: corners[i][1] }).s + thick, southern = name[0] === 's', stop = southern ? side(decks[deck], corners[j], [corners[j][0] - 5, corners[j][1] + k * 5], [0, 90 * k]) : half(j, deck, centre[name]), planes = [half(i, deck, centre[name]), stop]
      const rear = side(decks[deck], ...edge.map(p => flip(p, k)), [0, 0]), poly = clip(rect([-99, 99], [mid, 200]), [...planes, rear]); levels(deck, [[s0, mid, z0], [mid, mid + 0.4, z1]], T.steps[name], [...planes, rear], 3, 0.28); flat('step_upper_terrace', decks[deck], clip(poly, [[0, 1, -mid - 0.4]]), z1)
      const [p, q] = edge.map(p => { const v = toDeck(decks[deck], { x: p[0], y: p[1] * k }); return [v.u, v.s] }); if (!southern) upright('step_riser', decks[deck], p, q, z1, 12.35)
    }
  }

  {
    const { face, thick, under, top } = S.upper_front, { south: diag, north: straight, over } = S.upper_sides, { stage, press, middle, ...climb } = S.upper_steps, { front: near, back: raised } = S.upper_aisle
    for (const [deck, k, more] of [[upM, 1, S.upper_rear.main_more], [upB, -1, 0]]) {
      const local = ([x, s]) => { const p = { x, y: -k * s }; const { u, s: t } = toDeck(deck, p); return [u, t] }, curve = S.upper_rear.back.map(([x, s]) => local([x, s + more])), planeOf = (p, q, keep) => { const at = v => { const { x, y } = spot(deck, ...v, 0); return [x, y] }; return side(deck, at(p), at(q), at(keep)) }
      const sides = [planeOf(local(diag[0]), local(diag[1]), [0, 70]), planeOf(local(straight[0]), local(straight[1]), [0, 70])], planes = [...sides, ...pairs(curve).map(([p, q]) => planeOf(p, q, [0, 65]))]
      const all = rowsOf(deck.rows, 1, 31, face + thick), [r4, r5, r6] = all.slice(3, 6), limits = k > 0 ? S.upper_rear.main_limit : [], aisles = free(deck, aislesOf(deck, [1, 2, 3, ...list(6, 26)])), centre2 = k > 0 ? [middle.map(v => -v).reverse(), middle] : []
      const cells = row => { let spans = [[-99, 99]]; if (row < 4 && k > 0) spans = without(spans, [-stage.half, stage.half]); for (const [a, b, s] of limits) if (all[row - 1].s1 > s + 0.3) spans = without(spans, [a, b]); return spans }
      const rise = { risers: 3, box: 0.265 }, open = row => [...aisles(row), ...row < 14 ? centre2 : []]
      terrace(deck, all.slice(0, 3), { base: under, planes: sides, cells, lanes: open, top: UPPER, ...rise })
      flat('step_crossaisle', deck, clip(rect([-99, 99], [r4.s0, climb.landing[1]]), sides), UPPER); { const [p, q] = clip(rect([-99, 99], [r4.s0, r4.s0 + 0.01]), sides); upright('step_riser', deck, p, q, all[2].z, UPPER) }
      if (k > 0) { solid('step_upper_terrace', deck, rect([-stage.half, stage.half], [all[0].s0, r4.s0]), under, stage.floor, r4.s0); upright('step_riser', deck, [-stage.half, r4.s0], [stage.half, r4.s0], stage.floor, UPPER) }
      const seats = runsOf(deck, 5), lanes6 = open(6), rear = rowsOf(deck.rows, 6, 31, climb.landing[1])
      const joined = seats.map(([a, b]) => [Math.max(...lanes6.filter(l => l[1] < a + 0.3 && l[1] > a - 0.8).map(l => l[1]), a - 0.05), Math.min(...lanes6.filter(l => l[0] > b - 0.3 && l[0] < b + 0.8).map(l => l[0]), b + 0.05)]).map(([a, b], i) => [Math.min(a, seats[i][0]), Math.max(b, seats[i][1])])
      for (const u of joined) solid('step_terrace', deck, clip(rect(u, [raised, climb.landing[1]]), sides), UPPER, r5.z, climb.landing[1], 'step_bare')
      for (const l of lanes6) { const taken = dir => joined.some(([a, b]) => { const u = dir > 0 ? l[1] + 0.3 : l[0] - 0.3; return a < u && b > u }), dir = taken(1) ? -1 : taken(-1) ? 1 : holes(deck).some(h => h.u[0] > l[1] && h.u[0] < l[1] + 5) ? 1 : -1; landing(deck, l, dir, climb, UPPER) }
      terrace(deck, rear, { base: UPPER, planes, cells, holes: holes(deck), lanes: row => [...open(row), ...k > 0 && row > 8 && row < 12 ? press.map(c => [c - 0.42, c + 0.42]) : []], ...rise })
      const end = Math.max(...curve.map(p => p[0])), begin = Math.min(...curve.map(p => p[0])); behind('wall_upper_front', deck, k > 0 ? [local(diag[0])[0], local(straight[0])[0]] : [local(straight[0])[0], local(diag[0])[0]], face, top, { thick, foot: under - APART, sole: true, ends: [false, false] })
      const height = s => all[0].z + over + (s - all[0].s0) * (all[20].z - all[0].z) / (all[20].s0 - all[0].s0)
      for (const [p, q] of [diag, straight]) { const [a, b] = [p, q].map(local), out = a[0] < 0 ? -40 : 40, at = ([u, s]) => { const w = spot(deck, u, s, 0); return [w.x, w.y, Math.max(top, height(s))] }, w = spot(deck, a[0] + out, a[1], 0); rampart('wall_upper_side', [at(a), at(b)], { keep: [w.x, w.y], thick: S.upper_sides.thick, slope: 0, foot: under - APART, sole: true }) }
    }
  }
}
