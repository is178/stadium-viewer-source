import { blocks, d, decks, stadium, toDeck, toPitch } from './geometry.js'
import { block, mix, p3, pairs, spot } from './pen.js'

const S = stadium.shell.stands, BEHIND = stadium.shell.chairs.riser_behind, AXIS = stadium.shell.roof.axis_y, OUT = S.front.out, IN = S.front.in
const { slope: SLOPE, balcony: BAL, upper: UP, mouth: MOUTH, upper_walk: WALK, centre: MID, premium: VIP, main3: M3, main4: M4, main2: M2, tunnel: TUN, pitch_bench: BENCH, rear: REAR } = S

export const light = {
  step_terrace: 0xb9b9b6, step_riser: 0xa3a3a1, step_side: 0x8f8f8d, step_aisle: 0xcfcfcb, step_aisle_double: 0xcfcfcb, step_bare: 0xbdbdb9, step_balcony_side: 0xc8c8c4, step_balcony_mid: 0xc8c8c4, step_cross: 0xb5b5b1, step_landing: 0xc4c4c0, step_walk_lower: 0xa5a5a0, step_walk_upper: 0xbababa, step_premium: 0xa9a9a5, step_skybox: 0xa9a9a5, step_press: 0xa9a9a5, step_camera: 0xb0b0ac, seat_wheelchair: 0xadada8,
  wall_front: 0xa7a6a0, wall_front_lower: 0x9d9c96, wall_front_inside: 0x98978f, wall_front_louver: 0x989ca2, wall_front_door: 0x7c7f82, wall_led_back: 0x0e1315, wall_led_back_case: 0x17191b,
  wall_balcony_fascia: 0x9a9993, wall_balcony_under: 0x87909e, wall_balcony_soffit: 0x54575a, wall_balcony_sidewalls: 0x9a9993, wall_upper_fascia: 0x9a9993, wall_upper_soffit: 0x55565a,
  gate_corner: 0x9a9993, gate_corner_inside: 0x4b4f56, gate_corner_dark: 0x1c1e22, gate_corner_floor: 0x8e8e89, gate_corner_shutter: 0x777b7e, gate_corner_window: 0x2a2d2e, gate_tunnel: 0x9a9993, gate_tunnel_inside: 0x26231f, gate_tunnel_floor: 0x7c7b76,
  gate_upper_back: 0x9f9e98, gate_upper_ends: 0x9f9e98, gate_upper_inside: 0x4a443a, gate_upper_floor: 0x6d6a64,
  wall_back_rear: 0x9aa0a4, wall_back_rear_cap: 0x74797d, wall_back_rear_glass: 0x6f7c7b, wall_back_rear_glass_n: 0x6f7c7b, wall_back_rear_windows: 0x3a4447, wall_ends_rear: 0x9a9993, wall_ends_rear_dark: 0x23262a,
  wall_vip_front: 0x9a9993, wall_vip_ceiling_band: 0x6a7078, wall_main3_fascia: 0x9a9993, wall_main3_centre: 0x8b8a8e, wall_main3_walkway: 0x9c9c98, wall_main4_eave: 0x6b6b69, wall_main4_eave_end: 0x4f5051, wall_main4_lip: 0x9a9993, wall_main4_under: 0x4a4b4d, wall_main4_rear: 0xa0a0a2, wall_main4_cap: 0x6f7377, wall_main4_end_boxes: 0x8f959a, wall_main4_end_balcony: 0x9a9993, wall_main2_end_stairs: 0xb0b0ac, wall_screen_side_steps: 0xb0b0ac
}

const clip = (points, planes) => planes.reduce((poly, [a, b, c]) => poly.flatMap((p, i) => {
  const q = poly[(i + 1) % poly.length], f = a * p[0] + b * p[1] + c, g = a * q[0] + b * q[1] + c, cut = [mix(p[0], q[0], f / (f - g)), mix(p[1], q[1], f / (f - g))]
  return f >= 0 ? g >= 0 ? [p] : [p, cut] : g > 0 ? [cut] : []
}), points)
const rect = ([u0, u1], [s0, s1]) => [[u0, s0], [u1, s0], [u1, s1], [u0, s1]]
const areaOf = poly => Math.abs(poly.reduce((sum, [u, s], i) => { const [v, t] = poly[(i + 1) % poly.length]; return sum + u * t - v * s }, 0)) / 2
const without = (spans, [a, b]) => spans.flatMap(([p, q]) => b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([v, w]) => w - v > 0.01))
const onto = (deck, a, b, c) => [a * deck.s - b * deck.c, -a * deck.c - b * deck.s, c]
const upTo = (deck, other, s) => onto(deck, other.c, other.s, s), past = (deck, other, s) => onto(deck, -other.c, -other.s, -s)
const above = u => [1, 0, -u], below = u => [-1, 0, u]
const meet = (A, a, B, b) => { const det = A.c * B.s - A.s * B.c; return { x: (-a * B.s + b * A.s) / det, y: (-b * A.c + a * B.c) / det } }

const CORNER = { main: { 1: 'nw', '-1': 'sw' }, back: { 1: 'se', '-1': 'ne' }, north: { 1: 'ne', '-1': 'nw' }, south: { 1: 'sw', '-1': 'se' } }, SIDES = [1, -1], straight = Object.keys(CORNER)
const lineOf = (deck, row) => deck.rows.get(row), front = deck => lineOf(deck, 1).at - OUT, edge = (deck, row) => lineOf(deck, row).at + BEHIND
const wallOf = (name, corner) => name === 'main' || name === 'back' ? SLOPE.x : corner === 'ne' || corner === 'se' ? SLOPE.north_east : SLOPE.north_west
const stairOf = (name, corner) => name === 'main' || name === 'back' ? SLOPE.stair.x : corner === 'ne' || corner === 'se' ? SLOPE.stair.north_east : SLOPE.stair.north_west

const blank = stadium.others.s8_blank.map(([x, y]) => toDeck(decks.south, { x, y })), blankSpan = [Math.min(...blank.map(p => p.u)) - 0.235, Math.max(...blank.map(p => p.u)) + 0.235]
const runsOf = (deck, row) => [...blocks.filter(b => b.deck === deck && b.lines.has(row)).flatMap(b => b.lines.get(row).runs.map(r => [r.right - r.pitch / 2, r.left + r.pitch / 2])), ...deck.name === 'south' && blank.some(p => Math.abs(p.s - lineOf(deck, row).at) < 0.1) ? [blankSpan] : []].sort((a, b) => a[0] - b[0])
function aislesOf(deck, rows) {
  const found = []
  for (const row of rows) for (const [[, a], [b]] of pairs(runsOf(deck, row))) {
    if (b - a < 0.8 || b - a > 1.35) continue
    const same = found.find(f => Math.abs(f.at - (a + b) / 2) < 0.3)
    if (same) same.all.push([a, b]); else found.push({ at: (a + b) / 2, all: [[a, b]] })
  }
  return found.filter(f => f.all.length > 1).map(({ all }) => [0, 1].map(i => all.map(v => v[i]).sort((a, b) => a - b)[all.length >> 1])).sort((a, b) => a[0] - b[0])
}
const list = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const strips = (deck, rows, start, over) => rows.map((row, i) => ({ row, s0: i ? edge(deck, rows[i - 1]) : start, s1: edge(deck, row), z: lineOf(deck, row).floor, over: i + 1 < rows.length ? lineOf(deck, rows[i + 1]).floor : over }))

export function build(add, fine) {
  const face = (name, points, uv) => add(name, points, uv)
  function flat(name, deck, poly, z) {
    if (poly.length < 3 || areaOf(poly) < 0.004) return
    const s = poly.map(p => p[1]), near = Math.min(...s), deep = Math.max(...s) - near || 1, [o, ...rest] = poly
    for (let i = 0; i + 1 < rest.length; i += 2) { const four = [o, rest[i], rest[i + 1], rest[i + 2] ?? rest[i + 1]]; face(name, four.map(([u, t]) => spot(deck, u, t, z)), four.flatMap(([u, t]) => [u, (t - near) / deep])) }
  }
  function upright(name, deck, p, q, z0, z1, w0 = z0, w1 = z1) {
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.02 || Math.max(z1 - z0, w1 - w0) < 0.005) return
    const k = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) ? 0 : 1
    face(name, [spot(deck, ...p, z0), spot(deck, ...q, w0), spot(deck, ...q, w1), spot(deck, ...p, z1)], [p[k], 0, q[k], 0, q[k], 1, p[k], 1])
  }
  const walls = (name, deck, poly, z0, z1, keep = () => true) => poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; if (keep(p, q)) upright(name, deck, p, q, z0, z1) })
  function solid(name, deck, poly, z0, z1, back = Infinity, sides = name) {
    if (poly.length < 3 || areaOf(poly) < 0.01) return
    flat(name, deck, poly, z1); walls(sides, deck, poly, z0, z1, (p, q) => Math.min(p[1], q[1]) < back - 0.01)
  }
  const box = (name, deck, u, s, [z0, z1], back) => solid(name, deck, rect(u, s), z0, z1, back)

  function terrace(deck, rows, { base, area, lanes = () => [], risers = 2, deep = S.riser.step, name = 'step_terrace', riser = 'step_riser', aisle = 'step_aisle', foot = 0.8 }) {
    rows.forEach(({ row, s0, s1, z, over }, i) => {
      const under = rows[i - 1]?.z ?? base, runs = runsOf(deck, row), ways = fine ? lanes(row) : []
      const lay = (u, planes, top, front, steps) => {
        const poly = clip(rect(u, [s0, s1]), planes); if (poly.length < 3 || areaOf(poly) < 0.02) return
        flat(top, deck, poly, z)
        poly.forEach((p, k) => {
          const q = poly[(k + 1) % poly.length]
          if (Math.max(p[1], q[1]) < s0 + 0.002) upright(front, deck, p, q, under, z)
          else if (Math.min(p[1], q[1]) < s1 - 0.002 && !(Math.abs(p[0] - q[0]) < 0.002 && ways.some(w => w.some(v => Math.abs(v - p[0]) < 0.02)))) upright('step_side', deck, p, q, Math.max(base, Math.min(under, z - foot)), z)
        })
        if (steps && over !== undefined) for (let n = 1; n < risers; n++) { const near = s1 - (risers - n) * deep; solid(aisle, deck, clip(rect(u, [near, near + deep]), planes), z, mix(z, over, n / risers), near + deep) }
      }
      for (const { u: whole, planes = [] } of area(row)) {
        const mine = ways.map(([a, b]) => [Math.max(a, whole[0]), Math.min(b, whole[1])]).filter(([a, b]) => b - a > 0.3), seats = mine.reduce(without, [whole])
        const bare = fine && name === 'step_terrace' ? runs.reduce(without, seats).filter(([a, b]) => b - a > 0.6) : []
        for (const u of bare.reduce(without, seats)) lay(u, planes, name, riser)
        for (const u of bare) lay(u, planes, 'step_bare', 'step_bare')
        for (const u of mine) lay(u, planes, aisle, aisle, true)
        if (i === rows.length - 1 && over > z) { const at = clip(rect(whole, [s1 - 0.002, s1]), planes).map(p => p[0]); if (at.length) upright(name === 'step_terrace' ? 'step_bare' : name, deck, [Math.min(...at), s1], [Math.max(...at), s1], z, over) }
      }
    })
  }

  function fence(name, deck, [u0, u1], points, foot, top = name) {
    pairs(points).forEach(([[s0, z0], [s1, z1]]) => {
      for (const u of [u0, u1]) face(name, [spot(deck, u, s0, foot), spot(deck, u, s1, foot), spot(deck, u, s1, z1), spot(deck, u, s0, z0)], [s0, 0, s1, 0, s1, 1, s0, 1])
      face(top, [spot(deck, u0, s0, z0), spot(deck, u1, s0, z0), spot(deck, u1, s1, z1), spot(deck, u0, s1, z1)], [s0, 0, s0, 1, s1, 1, s1, 0])
    })
    for (const [s, z] of [points[0], points.at(-1)]) face(name, [spot(deck, u0, s, foot), spot(deck, u1, s, foot), spot(deck, u1, s, z), spot(deck, u0, s, z)], [u0, 0, u1, 0, u1, 1, u0, 1])
  }
  function parapet(name, deck, [u0, u1], [z0, z1, z2], { inside = name, floor, planes = [], ends = true, s = front(deck), thick = OUT - IN }) {
    const [a, b] = [[s, 0], [s + thick, 0]].map(([v]) => { const line = clip([[u0, v], [u1, v], [u1, v + 0.001], [u0, v + 0.001]], planes).map(p => p[0]); return [Math.min(...line), Math.max(...line)] })
    upright(name, deck, [a[0], s], [a[1], s], z0, z1); upright(inside, deck, [b[0], s + thick], [b[1], s + thick], floor, z2)
    face(name, [spot(deck, a[0], s, z1), spot(deck, a[1], s, z1), spot(deck, b[1], s + thick, z2), spot(deck, b[0], s + thick, z2)], [a[0], 0.9, a[1], 0.9, b[1], 1, b[0], 1])
    if (ends) for (const i of [0, 1]) upright(name, deck, [a[i], s], [b[i], s + thick], z0, z1, z0, z2)
    return { a, b }
  }

  const besideVip = k => { const end = k * (MID.lane[1] - 1); return aislesOf(decks.main, list(1, 14)).flat().find(v => Math.abs(v - end) < 0.1) ?? end }

  lower(); balconies(); gates(); upper(); rear(); centre()

  function lower() {
    const { floor_2: F2 } = d, top = [S.front.beam, d.front_wall_top, d.front_wall_top_inside]
    for (const name of straight) {
      const deck = decks[name], s0 = front(deck), main = name === 'main', rows = strips(deck, list(1, 20), s0 + OUT - IN, F2), aisles = aislesOf(deck, list(1, 14)), ends = SIDES.map(side => { const corner = CORNER[name][side]; return { side, corner, far: decks[corner], wall: wallOf(name, corner)[0] } })
      const last = [Math.min(...ends.map(e => e.side * e.wall)), Math.max(...ends.map(e => e.side * e.wall))]
      const long = runsOf(deck, 19).map(([a, b]) => { const right = aisles.find(l => Math.abs(l[1] - a) < 0.1), left = aisles.find(l => Math.abs(l[0] - b) < 0.1); return [right ? right[0] : a, left ? left[1] : b] }).map(([a, b]) => [a - last[0] < 0.4 ? last[0] : a, last[1] - b < 0.4 ? last[1] : b]).reduce((all, [a, b]) => { const p = all.at(-1); if (p && a <= p[1] + 0.05) p[1] = Math.max(p[1], b); else all.push([a, b]); return all }, [])
      if (main) for (const span of long) for (const k of [0, 1]) if (Math.abs(Math.abs(span[k]) - 22.64) < 0.2 || Math.abs(Math.abs(span[k]) - 23.62) < 0.2) span[k] = Math.sign(span[k]) * VIP.x
      const lanes19 = aisles.filter(([a, b]) => !long.some(([p, q]) => a > p - 0.1 && b < q + 0.1) && !(main && Math.abs(a + b) / 2 < 22))
      const spans = row => {
        if (row === 20) return long
        if (row === 19) return [...long, ...lanes19]
        if (!main) return [last]
        const inner = row === 1 ? [BENCH.stair[1], BENCH.x[1], BENCH.stair[0]] : row <= 3 ? [BENCH.x[1]] : row <= 7 ? [TUN.half + TUN.thick] : row <= 14 ? null : [row === 15 ? MID.lane[1] - 1 : VIP.x]
        if (!inner) return [last]
        const [a, b, c] = inner; return SIDES.flatMap(k => [[a, k > 0 ? last[1] : -last[0]], ...c ? [[b, c]] : []].map(([p, q]) => k > 0 ? [p, q] : [-q, -p]))
      }
      const extra = main ? SIDES.map(k => [k * VIP.x, besideVip(k)].sort((a, b) => a - b)) : []
      const wings = row => ends.map(({ side, far, wall }) => ({ u: side > 0 ? [wall, main ? d.front_wall_main + 17.05 : 99] : [main ? -d.front_wall_main - 17.05 : -99, -wall], planes: [upTo(deck, far, front(far) + (row > 1 ? BAL.under : 0))] }))
      terrace(deck, rows, { base: 0, foot: 9, area: row => [...spans(row).map(u => ({ u })), ...row <= 12 ? wings(row) : []], lanes: row => [...aisles, ...row >= 16 ? extra : []] })

      const back = S.floor_2[name === 'back' ? 'back' : main ? 'main' : 'side'], floor = (key, u, from) => flat(key, deck, rect(u, [from, back]), F2), wide = [last[0] - 0.14, last[1] + 0.14]
      for (const u of long) floor('step_walk_lower', u, edge(deck, 20))
      const open = [...long, ...main ? [[-VIP.x, VIP.x]] : []].reduce(without, [wide])
      for (const u of open) {
        const at = edge(deck, 18), mine = lanes19.filter(([a, b]) => a > u[0] - 0.1 && b < u[1] + 0.1), deep = 2.2
        for (const v of mine.reduce(without, [u])) { flat('seat_wheelchair', deck, rect(v, [at, at + deep]), F2); upright('step_bare', deck, [v[0], at], [v[1], at], lineOf(deck, 18).floor, F2); floor('step_walk_lower', v, at + deep); for (const w of v) upright('step_side', deck, [w, at], [w, edge(deck, 19)], lineOf(deck, 18).floor, F2) }
        for (const v of mine) { floor('step_walk_lower', v, edge(deck, 19)); upright('step_aisle', deck, [v[0], edge(deck, 19)], [v[1], edge(deck, 19)], lineOf(deck, 19).floor, F2) }
      }

      const plan = main ? [-59.55, 59.55] : name === 'back' ? [-60.4, 60.4] : name === 'north' ? [-39.87, 38.9] : [-38.9, 39.87]
      const parts = main ? SIDES.map(k => [k * BENCH.x[1], k * plan[1]].sort((a, b) => a - b)) : [plan], low = s0 + S.front.back
      for (const u of parts) {
        const doors = main ? BENCH.door.map(v => v * Math.sign(u[0] + u[1])).sort((a, b) => a - b) : null
        for (const v of doors ? without([u], doors) : [u]) {
          parapet('wall_front', deck, v, top, { inside: 'wall_front_inside', floor: 1.13 })
          face('wall_front', [spot(deck, v[0], s0, top[0]), spot(deck, v[1], s0, top[0]), spot(deck, v[1], low, top[0]), spot(deck, v[0], low, top[0])], [v[0], 0, v[1], 0, v[1], 1, v[0], 1])
          for (const w of v) upright('wall_front_lower', deck, [w, low], [w, s0 + OUT - IN], 0, top[0])
          const rib = S.front.louver[name], slats = rib ? (name === 'north' ? rib : [-rib[1], -rib[0]]) : null
          for (const w of slats ? without([v], slats) : [v]) upright('wall_front_lower', deck, [w[0], low], [w[1], low], 0, top[0])
          if (slats) louver(deck, slats, low)
        }
        if (doors) { upright('wall_front_door', deck, [doors[0], low + 0.06], [doors[1], low + 0.06], 0.03, top[1] - 0.06); for (const w of doors) upright('wall_front', deck, [w, s0], [w, low + 0.1], 0, top[1]) }
      }
      if (fine) for (const { side, far, corner } of ends) for (const { row, s1, z, over } of rows.slice(0, S.side_stair.last)) {
        const F = front(far), q = toDeck(far, meet(deck, s1, far, F)), way = Math.sign(toDeck(far, toPitch(deck, side * wallOf(name, corner)[0], s1)).u - q.u) || 1, along = shift => { const v = q.u - way * shift; return onto(deck, way * far.s, -way * far.c, -way * v) }
        S.side_stair.far.forEach((wide, k) => solid('step_aisle', deck, clip(rect([-70, 70], [s1 - 2.5, s1]), [past(deck, far, F - wide), upTo(deck, far, F), along(k ? 0 : S.side_stair.early), ...main ? [side > 0 ? below(plan[1]) : above(plan[0])] : []]), mix(z, over, k / 2), mix(z, over, (k + 1) / 2), s1))
      }
    }
    led()
  }

  function louver(deck, [u0, u1], s) {
    const { z: [z0, z1] } = S.front.louver
    if (!fine) return upright('wall_front_louver', deck, [u0, s], [u1, s], 0, z1)
    upright('wall_front_louver', deck, [u0, s + 0.05], [u1, s + 0.05], z0, z1); upright('wall_front_lower', deck, [u0, s], [u1, s], 0, z0 + 0.07)
  }

  function led() {
    const { x, y, z: [z0, z1], deep } = S.led, D = decks.back
    upright('wall_led_back', D, [-x, y], [x, y], z0, z1); upright('wall_led_back_case', D, [-x, y], [x, y], z1, z1 + 0.05)
    face('wall_led_back_case', [spot(D, -x, y, z1 + 0.05), spot(D, x, y, z1 + 0.05), spot(D, x, y + deep, z1 + 0.05), spot(D, -x, y + deep, z1 + 0.05)], [-x, 0, x, 0, x, 1, -x, 1])
    for (const u of [-x, x]) upright('wall_led_back_case', D, [u, y], [u, y + deep], z0, z1 + 0.05)
  }

  function balconies() {
    const { floor_2: F2 } = d
    for (const corner of ['ne', 'nw', 'se', 'sw']) {
      const deck = decks[corner], F = front(deck), rows = strips(deck, list(1, 5), F + OUT - IN, F2)
      const sides = straight.flatMap(name => SIDES.filter(side => CORNER[name][side] === corner).map(side => ({ name, side, near: decks[name], wall: wallOf(name, corner), stair: stairOf(name, corner) })))
      const inside = pick => sides.map(({ near, side, wall, stair }) => { const at = pick === 'stair' ? stair : pick === 'mid' ? (wall[0] + wall[1]) / 2 : wall[1]; return onto(deck, side * near.s, -side * near.c, -at) })
      const aisles = aislesOf(deck, list(1, 5)).filter(l => !BAL.mid[corner].some(([a, b]) => a < l[1] && b > l[0]))
      const seats = inside('stair'), whole = [{ u: [-60, 60], planes: seats }], mid = BAL.mid[corner]
      terrace(deck, rows, { base: BAL.foot, risers: 3, foot: 0.6, area: () => whole, lanes: () => aisles, aisle: 'step_aisle_double' })
      if (fine) for (const { s1, z, over } of rows) for (const lane of mid) for (const n of [1, 2]) { const near = s1 - (3 - n) * S.riser.step; solid('step_balcony_mid', deck, rect(lane, [near, near + S.riser.step]), z, mix(z, over, n / 3), near + S.riser.step) }
      for (const { near, side, wall, stair } of sides) {
        const u = side > 0 ? [wall[1], stair] : [-stair, -wall[1]], planes = [past(near, deck, F + OUT - IN)], ends = rows.map(({ s1 }) => { const p = meet2(near, side * stair, deck, s1); return p })
        rows.forEach(({ z, over }, i) => {
          const s0 = i ? ends[i - 1] : 0, s1 = ends[i], under = i ? rows[i - 1].z : z
          const first = clip(rect(u, [s0, s1]), planes); flat('step_balcony_side', near, first, z); if (i) upright('step_balcony_side', near, [u[0], s0], [u[1], s0], under, z)
          for (const n of [1, 2]) { const a = s1 - (3 - n) * S.riser.step; if (fine) solid('step_balcony_side', near, clip(rect(u, [a, a + S.riser.step]), planes), z, mix(z, over, n / 3), a + S.riser.step) }
        })
        const s1 = ends.at(-1), back = edge(deck, 5); upright('step_balcony_side', near, [u[0], s1], [u[1], s1], rows.at(-1).z, F2)
        flat('step_walk_lower', near, clip(rect([side > 0 ? wall[0] : -stair, side > 0 ? stair : -wall[0]], [s1, 200]), [upTo(near, deck, back)]), F2)
        const top = SLOPE.top.map(([s, z]) => [toStraight(near, side * wall[1], deck, lineOf(deck, 1).at + s), z]), w = side > 0 ? wall : [-wall[1], -wall[0]]
        fence('wall_balcony_sidewalls', near, w, top, BAL.foot - 1.6)
      }
      flat('step_walk_lower', deck, clip(rect([-70, 70], [edge(deck, 5), 200]), [...inside('mid'), ...floorLimit(deck)]), F2)

      const cut = inside('mid').map(([a, b, c]) => [a, b, c]), { a } = parapet('wall_balcony_fascia', deck, [-60, 60], [BAL.foot, BAL.top, BAL.top_in], { floor: rows[0].z, planes: cut })
      const gate = S.gate_corner[corner].ring, mouth = [gate[0], gate.at(-1)].map(([x, y]) => toDeck(deck, { x, y }).u).sort((p, q) => p - q), under = F + BAL.under
      for (const u of without([a], mouth)) upright('wall_balcony_under', deck, [u[0], under], [u[1], under], 0, BAL.foot)
      if (corner[1] === 'e') { const [x, y] = gate.at(-1), p = toDeck(deck, { x, y }); upright('wall_balcony_under', deck, [p.u, p.s], [p.u, under], 0, BAL.foot) }
      flat('wall_balcony_soffit', deck, rect(a, [F, F + 0.4]), BAL.foot)
    }
  }

  function gates() {
    const high = S.gate_corner.high, key = { side: 'gate_corner_inside', shutter: 'gate_corner_shutter', dark: 'gate_corner_dark' }
    for (const corner of ['ne', 'nw', 'se', 'sw']) {
      const { ring, hub, window: glass, door } = S.gate_corner[corner], deck = decks[corner], into = (x, y) => (toDeck(deck, { x, y }).s - front(deck)) * (corner[1] === 'w' ? -1 : 1), fan = (name, z) => pairs([...ring, ring[0]]).forEach(([a, b]) => face(name, [p3(...hub, z), p3(a[0], a[1], z), p3(b[0], b[1], z), p3(b[0], b[1], z)], [hub[0], hub[1], a[0], a[1], b[0], b[1], b[0], b[1]]))
      fan('gate_corner_floor', 0.012); fan('gate_corner_dark', high)
      pairs(ring).forEach(([[x0, y0, kind], [x1, y1]]) => { const [a, b] = kind === 'side' ? [into(x0, y0), into(x1, y1)] : [0, Math.hypot(x1 - x0, y1 - y0)]; face(key[kind], [p3(x0, y0, 0), p3(x1, y1, 0), p3(x1, y1, high), p3(x0, y0, high)], [a, 0, b, 0, b, 1, a, 1]) })
      for (const [name, hole] of [['gate_corner_window', glass], ['gate_corner_shutter', door]]) if (hole) block(add, name, hole.x, [hole.y - 0.05, hole.y], hole.z, ['high_y'])
    }
    for (const k of SIDES) block(add, 'gate_corner', [59.55 * k, 59.75 * k].sort((a, b) => a - b), [-43.15, -d.front_wall_main], [0, d.front_wall_top])

    const D = decks.main, { half, thick, back, high: H, deep, side_top, front: nose } = TUN
    for (const k of SIDES) fence('gate_tunnel', D, [k * half, k * (half + thick)], [[nose, side_top[0][1]], ...side_top], 0)
    box('gate_tunnel', D, [-half - thick, half + thick], [back, back + 0.2], [H, side_top.at(-1)[1]]); flat('gate_tunnel', D, rect([-half, half], [back, back + 0.2]), H)
    flat('gate_tunnel_floor', D, rect([-half, half], [nose, deep]), 0.012); flat('gate_tunnel_inside', D, rect([-half, half], [back + 0.2, deep]), H)
    for (const u of [-half, half]) upright('gate_tunnel_inside', D, [u, back], [u, deep], 0, H)
    upright('gate_tunnel_inside', D, [-half, deep], [half, deep], 0, H)
  }

  function upper() {
    const cross = UP.cross
    for (const deck of Object.values(decks).filter(v => v.name.endsWith('_upper'))) {
      const name = deck.name.slice(0, -6), corner = !CORNER[name], end = name === 'main', F = front(deck), W = lineOf(deck, 6).at - (corner ? 0.61 : 0.59)
      const wall = lineOf(deck, 5) ? edge(deck, 5) : W, near = wall - UP.deep, top = Math.max(...deck.rows.keys())
      const joins = corner ? straight.flatMap(key => SIDES.filter(side => CORNER[key][side] === name).map(side => ({ far: decks[`${key}_upper`], side }))) : SIDES.map(side => ({ far: decks[`${CORNER[name][side]}_upper`], side }))
      const fold = joins.map(({ far }) => mitre(deck, far)), aisles = [...aislesOf(deck, [1, 2, 3]), ...aislesOf(deck, list(6, top))].reduce((all, l) => all.some(m => Math.abs(m[0] - l[0]) < 0.4) ? all : [...all, l], [])
      const cells = end ? SIDES.map(k => ({ u: [k * M2.x[1], k * 75].sort((a, b) => a - b), planes: fold })) : [{ u: [-75, 75], planes: fold }], mouths = MOUTH[`${name}_upper`] ?? [], key = name === 'back' ? 'gate_upper_back' : 'gate_upper_ends'
      const screen = name === 'ne' || name === 'sw', bare = UP.platform.bare[deck.name]

      terrace(deck, strips(deck, [1, 2, 3], F + OUT - IN, cross), { base: d.upper_front_bottom, area: () => cells, lanes: () => aisles, risers: 3, deep: S.riser.upper, aisle: 'step_aisle_double', foot: 0.5 })
      for (const { u, planes } of cells) { const poly = clip(rect(u, [edge(deck, 3), wall]), planes); flat('step_cross', deck, poly, cross); upright('step_bare', deck, poly[0], poly[1], lineOf(deck, 3).floor, cross) }

      const limit = name === 'north' || name === 'south' || name === 'back' ? joins.map(({ far }) => upTo(deck, far, edge(far, 11))) : [], rows = strips(deck, list(6, end ? 6 : top), wall, corner ? WALK.z : undefined)
      const area = row => {
        const holes = row <= 7 ? mouths.map(c => [c - MOUTH.half - MOUTH.thick, c + MOUTH.half + MOUTH.thick]) : [], planes = row >= 12 ? [...fold, ...limit] : fold
        if (end) return SIDES.map(k => ({ u: [k * M2.bare, k * 75].sort((a, b) => a - b), planes }))
        return holes.reduce(without, [[-75, 75]]).map(u => ({ u, planes }))
      }
      if (screen) {
        const seat = runsOf(deck, 6)[0], lane = aisles.find(l => l[0] > seat[1] - 0.3), part = (u, name) => ({ area: () => [{ u, planes: fold }], base: cross, risers: 3, deep: S.riser.upper, aisle: 'step_aisle_double', foot: 0.5, ...name ? { name, riser: name } : {} })
        terrace(deck, rows, { ...part([-75, lane[1]]), lanes: () => [lane] }); terrace(deck, rows, part([lane[1], 75], 'wall_screen_side_steps'))
      } else terrace(deck, rows, { base: cross, area, lanes: () => aisles, risers: 3, deep: S.riser.upper, aisle: 'step_aisle_double', foot: 0.5 })

      const fives = deck.rows.has(5) ? runsOf(deck, 5) : [], ends5 = [...fives, ...bare ? [bare] : []].flat()
      const lapAt = u => corner && (u === Math.min(...ends5) || u === Math.max(...ends5)) || aisles.some(lane => lane.some(v => Math.abs(v - u) < 0.65)) ? lap : tight
      const { side: lap, free: tight } = UP.platform, { z: L, low, high, risers, corner: early } = UP.landing, five = deck.rows.has(5) ? lineOf(deck, 5).floor : 11.955, stand = [...fives.map(([a, b]) => [a - lapAt(a), b + lapAt(b)]), ...bare ? [bare] : []].sort((a, b) => a[0] - b[0])
      const planks = [near, wall], down = (u, way) => { if (fine) for (let k = 1; k < risers; k++) { const a = u + way * (k - 1) * high; box('step_landing', deck, [a, a + way * high].sort((p, q) => p - q), planks, [cross, mix(L, cross, k / risers)], wall) } }
      for (const u of stand) solid(bare === u ? 'wall_screen_side_steps' : 'step_terrace', deck, rect(u, planks), cross, five, wall, 'step_bare')
      for (const [a, b] of aisles) {
        const right = stand.find(p => a - p[1] > -0.1 && a - p[1] < 0.45), left = stand.find(p => p[0] - b > -0.1 && p[0] - b < 0.45); if (!right && !left) {
          if (corner) continue
          const way = Math.sign(a + b), [inner, outer] = way > 0 ? [a, b] : [b, a]
          box('step_landing', deck, [inner, outer + way * UP.landing.shut].sort((p, q) => p - q), planks, [cross, L], wall); down(inner, -way); continue
        }
        box('step_landing', deck, [a, b], planks, [cross, L], wall)
        if (right) box('step_landing', deck, [right[1], a], planks, [cross, (five + L) / 2], wall); else down(a, -1)
        if (left) box('step_landing', deck, [b, left[0]], planks, [cross, (five + L) / 2], wall); else down(b, 1)
      }
      joins.forEach(({ far, side }, i) => {
        const cutAt = ([a, b, c]) => -(b * near + c) / a, plane = fold[i], at = cutAt(plane), way = Math.sign(at - (cutAt(fold[0]) + cutAt(fold[1])) / 2)
        if (corner) {
          const u = way > 0 ? stand.at(-1)[1] : stand[0][0], next = u + way * low
          box('step_landing', deck, [u, next].sort((a, b) => a - b), planks, [cross, (five + L) / 2], wall); solid('step_landing', deck, clip(rect([next, next + way * 9].sort((a, b) => a - b), planks), [plane]), cross, L, wall)
        } else { const u = at - way * early; solid('step_landing', deck, clip(rect([u, way * 80].sort((a, b) => a - b), planks), [plane]), cross, L, wall); down(u, -way); if (fine) turn(deck, far) }
      })

      for (const { u, planes } of cells) {
        const { a } = parapet('wall_upper_fascia', deck, u, [d.upper_front_bottom, d.upper_front_top, d.upper_front_top - 0.075], { inside: 'wall_front_inside', floor: lineOf(deck, 1).floor, planes, ends: end })
        flat('wall_upper_soffit', deck, clip(rect(a.map((v, i) => v + (i ? 1 : -1)), [F, F + 1]), planes), d.upper_front_bottom)
      }
      for (const c of mouths) mouth(key, deck, c, wall)
      if (corner) back(deck, name)
      if (end) ends(deck, fold, wall)
    }
  }
  function turn(deck, far) {
    const start = meet(deck, front(deck), far, front(far)), [wide, narrow] = UP.fold.wide, lines = [1, 2, 3, 6, 7, 8, 9, 10].filter(row => lineOf(deck, row) && lineOf(far, row))
    for (const row of lines) {
      const s1 = edge(deck, row), M = meet(deck, s1, far, edge(far, row)), l = Math.hypot(M.x - start.x, M.y - start.y), m = [(M.x - start.x) / l, (M.y - start.y) / l], z = lineOf(deck, row).floor, over = row === 3 ? UP.cross : lineOf(deck, row + 1)?.floor ?? z + 0.5
      const n = [m[1], -m[0]], inner = toPitch(deck, 0, s1), sign = Math.sign((inner.x - M.x) * n[0] + (inner.y - M.y) * n[1]), dot = ([x, y]) => x * M.x + y * M.y
      for (const k of [1, 2]) {
        const near = (3 - k) * S.riser.upper, planes = [onto(deck, ...m, near - dot(m)), onto(deck, n[0] * sign, n[1] * sign, narrow - sign * dot(n)), onto(deck, -n[0] * sign, -n[1] * sign, wide + sign * dot(n)), upTo(deck, far, edge(far, row)), ...k === 1 ? [onto(deck, -m[0], -m[1], dot(m) - near + S.riser.upper)] : []]
        const h = mix(z, over, k / 3), poly = clip(rect([-80, 80], [s1 - 1.5, s1]), planes); solid('step_aisle_double', deck, poly, z, h, s1)
      }
    }
  }
  function mouth(name, deck, c, wall) {
    const { half, thick, deep, beam, beam_z, side_top, stair, floor, room, wide } = MOUTH, cross = UP.cross, at = v => wall + v, roof = beam_z[0]
    for (const k of SIDES) { fence(name, deck, [c + k * half, c + k * (half + thick)], [...side_top.map(([s, z]) => [at(s), z]), [at(deep), side_top.at(-1)[1]]], floor) }
    box(name, deck, [c - half - thick, c + half + thick], beam.map(at), beam_z); flat(name, deck, rect([c - half, c + half], beam.map(at)), roof)
    const lines = [0, ...stair]; lines.forEach((s, i) => { const z = mix(cross, floor, i / stair.length), next = lines[i + 1]; if (next !== undefined) { flat('gate_upper_floor', deck, rect([c - half, c + half], [at(s), at(next)]), z); upright('gate_upper_floor', deck, [c - half, at(next)], [c + half, at(next)], mix(cross, floor, (i + 1) / stair.length), z) } })
    const inner = at(deep), rear = at(room); flat('gate_upper_floor', deck, rect([c - wide, c + wide], [inner, rear]), floor); flat('gate_upper_inside', deck, rect([c - wide, c + wide], [inner, rear]), roof)
    upright('gate_upper_inside', deck, [c - wide, rear], [c + wide, rear], floor, roof)
    for (const k of SIDES) { upright('gate_upper_inside', deck, [c + k * wide, inner], [c + k * wide, rear], floor, roof); upright('gate_upper_inside', deck, [c + k * half, inner], [c + k * wide, inner], floor, roof) }
  }
  function back(deck, name) {
    const L = edge(deck, 11), side = straight.filter(key => SIDES.some(k => CORNER[key][k] === name)), flank = decks[side.find(key => key === 'north' || key === 'south')], long = decks[`${flank.name}_upper`], mb = decks[side.find(key => key === 'main' || key === 'back')], sign = SIDES.find(k => CORNER[mb.name][k] === name)
    const q = row => toDeck(deck, meet(long, edge(long, row), deck, L)).u, first = q(12), way = Math.sign(q(13) - first), outer = onto(deck, sign * mb.s, -sign * mb.c, -REAR.back.x)
    flat('step_walk_upper', deck, clip(rect([-60, 60], [L, WALK.back]), [outer, upTo(deck, flank, REAR.side.s)]), WALK.z); if (name[1] === 'e') flat('step_walk_upper', deck, clip(rect([-60, 60], [L - 2.5, L]), [outer, past(deck, mb, REAR.back.y)]), WALK.z)
    const strip = [L, L + WALK.stair], top = q(18)
    for (const row of list(13, 18)) {
      const { floor: z } = lineOf(long, row), a = q(row - 1), b = row === 18 ? toDeck(deck, meet(long, REAR.side.s, deck, L)).u : q(row), under = lineOf(long, row - 1).floor, lane = (p, r) => [p, r].sort((v, w) => v - w)
      box('step_walk_upper', deck, lane(a, b), strip, [WALK.z, z])
      if (fine) for (const k of [1, 2]) { const p = a - way * (3 - k) * S.riser.step; box('step_walk_upper', deck, lane(p, p + way * S.riser.step), strip, [under, mix(under, z, k / 3)]) }
    }
    const far = toDeck(deck, meet(long, REAR.side.s, deck, L)).u, line = [[first - way * 0.9, WALK.z + WALK.over], [first, WALK.z + WALK.over], [top, lineOf(long, 18).floor + WALK.over], [far, lineOf(long, 18).floor + WALK.over]], s = strip[1]
    pairs(line).forEach(([[u0, z0], [u1, z1]]) => { for (const v of [s, s + WALK.wall]) upright('wall_ends_rear', deck, [u0, v], [u1, v], WALK.z, z0, WALK.z, z1); face('wall_ends_rear', [spot(deck, u0, s, z0), spot(deck, u1, s, z1), spot(deck, u1, s + WALK.wall, z1), spot(deck, u0, s + WALK.wall, z0)], [u0, 0, u1, 0, u1, 1, u0, 1]) })
    upright('wall_ends_rear', deck, [line[0][0], s], [line[0][0], s + WALK.wall], WALK.z, line[0][1])
  }
  function ends(deck, fold, wall) {
    const { edges, rise, y, wall: side, bare, x, divide } = M2, start = lineOf(deck, 6), planes = [...fold, ...SIDES.map(k => upTo(deck, decks[`${CORNER.main[k]}_upper`], WALK.back))]
    for (const k of SIDES) {
      const span = [k * bare, k * 75].sort((a, b) => a - b), cut = [fold[k > 0 ? 0 : 1], planes[k > 0 ? 2 : 3]]
      edges.forEach((s, i) => { const z = start.floor + (i + 1) * rise, next = edges[i + 1] ?? y; const poly = clip(rect(span, [s, next]), cut); solid('wall_main2_end_stairs', deck, poly, z - rise, z, next) })
      fence('wall_main2_end_stairs', deck, side.x.map(v => k * v), side.top, UP.cross); fence('wall_main2_end_stairs', deck, x.map(v => k * v), divide.top, d.upper_front_bottom)
      const gap = [k * x[0], k * side.x[0]].sort((a, b) => a - b), rear = side.top.at(-1)[0]; flat('step_cross', deck, rect(gap, [wall, rear]), UP.cross)
      upright('wall_ends_rear_dark', deck, [gap[0], rear], [gap[1], rear], UP.cross, M4.boxes.z[0]); upright('wall_ends_rear_dark', deck, [k * x[0], M3.edges.at(-1)], [k * x[0], rear], UP.cross, M4.boxes.z[0])
    }
  }

  function rear() {
    const D = decks.back_upper, { y, x, top, cap, glass, glass_z, frame: { recess }, door, windows, window_z } = REAR.back, low = lineOf(D, 12).floor, s1 = edge(D, 12), at = (a, b) => [-b, -a]
    flat('step_walk_upper', D, clip(rect([-70, 70], [s1, y]), SIDES.map(k => upTo(D, decks[`${CORNER.back[k]}_upper`], edge(decks[`${CORNER.back[k]}_upper`], 11)))), low)
    const holes = [...glass.map(([a, b]) => ({ x: [a, b], z: glass_z, key: 'wall_back_rear_glass' })), { x: door.slice(0, 2), z: door.slice(2), key: 'wall_back_rear_glass_n' }, ...windows.map(w => ({ x: w, z: window_z, key: 'wall_back_rear_windows' }))].map(h => ({ ...h, u: at(...h.x) })).sort((a, b) => a.u[0] - b.u[0])
    for (const u of holes.map(h => h.u).reduce(without, [[-x, x]])) upright('wall_back_rear', D, [u[0], y], [u[1], y], low, top - cap)
    for (const { u, z, key } of holes) {
      upright('wall_back_rear', D, [u[0], y], [u[1], y], low, z[0]); upright('wall_back_rear', D, [u[0], y], [u[1], y], z[1], top - cap); upright(key, D, [u[0], y + recess], [u[1], y + recess], ...z)
      if (fine) { for (const v of u) upright('wall_back_rear', D, [v, y], [v, y + recess], ...z); for (const v of z) flat('wall_back_rear', D, rect(u, [y, y + recess]), v) }
    }
    box('wall_back_rear_cap', D, [-x, x], [y - 0.04, y + 0.2], [top - cap, top]); flat('wall_back_rear_cap', D, rect([-x, x], [y - 0.04, y]), top - cap)
    for (const u of [-x, x]) upright('wall_back_rear', D, [u, y], [u, 69], low - 0.2, top)

    for (const name of ['north_upper', 'south_upper']) {
      const N = decks[name], { s, thick, top: rim, dark } = REAR.side, z = lineOf(N, 18).floor, planes = SIDES.map(k => upTo(N, decks[`${CORNER[name.slice(0, -6)][k]}_upper`], edge(decks[`${CORNER[name.slice(0, -6)][k]}_upper`], 11)))
      flat('step_walk_upper', N, clip(rect([-50, 50], [edge(N, 18), s]), planes), z)
      const line = clip(rect([-50, 50], [s, s + 0.001]), planes), u = [Math.min(...line.map(p => p[0])) - 1.5, Math.max(...line.map(p => p[0])) + 1.5]
      upright('wall_ends_rear', N, [u[0], s], [u[1], s], z, rim); flat('wall_ends_rear', N, rect(u, [s, s + thick]), rim); upright('wall_ends_rear', N, [u[0], s + thick], [u[1], s + thick], z, rim); flat('wall_ends_rear_dark', N, rect(u, [s + thick, dark]), z)
      upright('wall_ends_rear_dark', N, [u[0], dark], [u[1], dark], z, rim + 1.4)
      const gap = runsOf(N, 17), [a, b] = pairs(gap).map(([p, q]) => [p[1], q[0]]).find(([p, q]) => q - p > 3); box('step_camera', N, [a, b], [edge(N, 16), edge(N, 18)], [lineOf(N, 16).floor, z + 0.02])
    }
  }

  function centre() {
    const D = decks.main, F2 = d.floor_2, z14 = lineOf(D, 14).floor, [w0, w1] = MID.walk, X = MID.x, land = lineOf(D, 16).floor
    flat('step_cross', D, rect([-X, X], [w0, w1]), MID.z); upright('step_riser', D, [-X, w0], [X, w0], z14, MID.z)
    for (const k of SIDES) {
      const span = (a, b) => [k * a, k * b].sort((p, q) => p - q), turn = [X, 21.08, 21.35]
      box('step_landing', D, span(turn[2], VIP.x), [w0, w1], [z14, land], w1); box('step_landing', D, [k * VIP.x, besideVip(k)].sort((p, q) => p - q), [w0, edge(D, 15)], [z14, land], edge(D, 15))
      for (const i of [0, 1]) box('step_landing', D, span(turn[i], turn[i + 1]), [w0, w1], [z14, mix(MID.z, land, (i + 1) / 3)], w1)
      fence('wall_vip_front', D, span(turn[2], VIP.x), [...VIP.end_top, [59, VIP.end_top[1][1]]], MID.z)
    }
    const inner = 21.35, [f0, f1] = VIP.front
    box('wall_vip_front', D, [-inner, inner], [f0, f1], [MID.z, VIP.top])
    const groups = seats => { const u = [...new Set(seats)].sort((a, b) => a - b); return pairs(u).filter(([a, b]) => b - a > 0.9).map(([a, b]) => (a + b) / 2) }
    const steps = (name, u, edges, floors, last, from, aisles, wide, deep) => floors.forEach((z, i) => {
      const s0 = i ? edges[i - 1] : from, s1 = edges[i], next = floors[i + 1] ?? last; flat(name, D, rect(u, [s0, s1]), z); upright(name, D, [u[0], s1], [u[1], s1], z, next)
      if (fine && next - z > 0.1) for (const c of aisles[i]) if (c > u[0] && c < u[1]) box(name, D, [c - wide / 2, c + wide / 2], [s1 - deep, s1], [z, (z + next) / 2], s1)
    })
    const near = (key, y) => stadium.others[key].filter(p => Math.abs(p[1] + y) < 0.1).map(p => p[0])
    steps('step_premium', [-inner, inner], VIP.edges, VIP.floors, F2, f1, VIP.floors.map(() => groups(near('premium', VIP.edges[1] - 0.22))), VIP.aisle, VIP.step)
    flat('step_walk_lower', D, rect([-VIP.x, VIP.x], [VIP.edges.at(-1), S.floor_2.main]), F2)

    const [y0, y1] = M3.front, { x: R, z: rz, deep } = M3.recess, B = M3.band, out = M3.x
    for (const k of SIDES) { const u = [k * R, k * out].sort((a, b) => a - b); box('wall_main3_fascia', D, u, [y0, y1], [M3.beam, d.upper_front_main_top]); flat('wall_main3_fascia', D, rect(u, [y0, B.y]), M3.beam); upright('wall_vip_ceiling_band', D, [u[0], B.y], [u[1], B.y], ...B.z); upright('wall_vip_ceiling_band', D, [k * R, B.y], [k * R, B.centre_y], B.centre_z[0], M3.beam); upright('wall_main3_fascia', D, [k * R, y1], [k * R, B.centre_y], M3.beam, rz[0]) }
    box('wall_main3_fascia', D, [-R, R], [y0 + deep, y1], [rz[0], rz[1]]); flat('wall_main3_fascia', D, rect([-R, R], [y0 + deep, B.centre_y]), rz[0]); upright('wall_vip_ceiling_band', D, [-R, B.centre_y], [R, B.centre_y], ...B.centre_z)
    const C = M3.centre, { step: apart, runs } = stadium.shell.rooms.boxes.seats, gaps = k => runs.map(row => pairs(row).map(([[a, n], [b]]) => k * (a + (n - 1) * apart + b) / 2))
    for (const k of SIDES) {
      const span = (a, b) => [k * a, k * b].sort((p, q) => p - q); steps('step_skybox', span(C.end[1], out), M3.edges, M3.floors, d.floor_3, y1, gaps(k), M3.aisle, 0.3)
      fence('wall_main3_centre', D, span(...C.end), C.end_top, C.floor - 0.1); upright('wall_main3_centre', D, [k * C.end[0], M3.edges.at(-1)], [k * C.end[0], C.stair_y[1]], C.floor, M3.floors.at(-1) + 0.05)
      const n = C.risers, tread = (C.stair_y[1] - C.stair_y[0]) / n, wide = span(...C.stair)
      if (fine) for (let i = 1; i <= n; i++) box('step_skybox', D, wide, [C.stair_y[0] + (i - 1) * tread, C.stair_y[0] + i * tread], [C.floor, mix(C.floor, C.stair_z, i / n)], C.stair_y[0] + i * tread)
      else face('step_skybox', [spot(D, wide[0], C.stair_y[0], C.floor), spot(D, wide[1], C.stair_y[0], C.floor), spot(D, wide[1], C.stair_y[1], C.stair_z), spot(D, wide[0], C.stair_y[1], C.stair_z)], [0, 0, 1, 0, 1, 1, 0, 1])
      upright('wall_main3_centre', D, [k * C.x, C.stair_y[1]], [k * C.end[1], C.stair_y[1]], C.stair_z, M4.eave.z[0]); upright('wall_main3_centre', D, [k * C.x, C.y[1]], [k * C.x, C.stair_y[1]], C.floor, C.z[1])
    }
    flat('wall_main3_walkway', D, rect([-C.end[0], C.end[0]], [y1, C.stair_y[0]]), C.floor); box('wall_main3_centre', D, [-C.x, C.x], C.y, C.z)

    const { eave: E, low, rear: K, boxes: Q, balcony: P, wall: V } = M4, [e0, e1] = E.z, floor = M4.floor
    const tilt = (name, y0, y1, a, b) => face(name, [spot(D, -E.x, y0, a), spot(D, E.x, y0, a), spot(D, E.x, y1, b), spot(D, -E.x, y1, b)], [-E.x, 0, E.x, 0, E.x, 1, -E.x, 1])
    tilt('wall_main4_eave', E.foot_y, E.y, e0, e1); tilt('wall_main4_lip', E.y, E.lip_y, e1, E.lip); upright('wall_main4_lip', D, [-E.x, E.lip_y], [E.x, E.lip_y], low.z, E.lip)
    flat('wall_main4_under', D, rect([-E.x, E.x], [E.foot_y, 62.8]), e0)
    for (const u of [-E.x, E.x]) for (const [name, y0, y1, a, b] of [['wall_main4_eave_end', E.foot_y, E.y, e0, e1], ['wall_main4_lip', E.y, E.lip_y, e1, E.lip]]) face(name, [spot(D, u, y0, a), spot(D, u, V.y, a), spot(D, u, V.y, b), spot(D, u, y1, b)], [y0, 0, V.y, 0, V.y, 1, y1, 1])
    flat('step_press', D, rect([-E.x, E.x], [E.lip_y, low.y[1]]), low.z); upright('step_press', D, [-E.x, low.y[1]], [E.x, low.y[1]], low.z, floor)
    const wide = [-Q.x[0], Q.x[0]]
    flat('step_press', D, rect([wide[0], K.turn], [V.y, K.south_y]), floor); flat('step_press', D, rect([K.turn, wide[1]], [V.y, K.north_y]), floor)
    for (const [u, s] of [[[wide[0], K.turn], K.south_y], [[K.turn, wide[1]], K.north_y]]) { upright('wall_main4_rear', D, [u[0], s], [u[1], s], floor, K.top - K.cap); box('wall_main4_cap', D, u, [s - 0.04, s + 0.3], [K.top - K.cap, K.top]) }
    upright('wall_main4_rear', D, [K.turn, K.south_y], [K.turn, K.north_y], floor, K.top)
    for (const k of SIDES) {
      const span = (a, b) => [k * a, k * b].sort((p, q) => p - q), u = span(...Q.x)
      box('wall_main4_end_boxes', D, u, Q.y, Q.z); flat('wall_main4_under', D, rect(u, Q.y), Q.z[0]); box('wall_main4_end_boxes', D, span(...Q.raised), Q.y, [Q.z[1], Q.z[1] + Q.raise])
      upright('wall_main4_end_boxes', D, [k * E.x, V.y], [k * Q.x[0], V.y], Q.z[0], floor); flat('wall_main4_under', D, rect(span(E.x, Q.x[0]), [V.y, 62.8]), Q.z[0])
      box('wall_main4_end_balcony', D, span(...P.x), P.y, P.z); flat('wall_main4_end_balcony', D, rect(span(...P.x), P.y), P.z[0])
      const n = P.risers, tread = (P.stair[1] - P.stair[0]) / (n - 1); if (fine) for (let i = 1; i < n; i++) box('step_press', D, span(P.stair[0] + (i - 1) * tread, P.stair[0] + i * tread), P.y, [low.z, mix(low.z, P.z[1], i / n)], P.y[1])
    }
  }
}

const mitre = (A, B) => onto(A, -A.c + B.c, -A.s + B.s, front(B) - front(A))
const toStraight = (near, u, far, s) => { const [a, b, c] = past(near, far, s); return -(a * u + c) / b }
const meet2 = (near, u, far, s) => toStraight(near, u, far, s)
function floorLimit(deck) {
  const [x, y] = [-Math.sign(deck.c), -Math.sign(deck.s)]
  return [onto(deck, -x, -y, S.floor_2.corner + y * AXIS), onto(deck, -x, 0, S.floor_2.side), onto(deck, 0, -y, S.floor_2.back)]
}
