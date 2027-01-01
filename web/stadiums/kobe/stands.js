import { blocks, d, decks, stadium } from './geometry.js'
import { belts, mix, onDeck, p3, pairs, spot } from './pen.js'

const t = stadium.shell.stands, { reach, half, gap } = t.step, behind = d.row_depth - reach
const planWall = (side, at) => { const { front_wall: line, front_wall_top: tops } = stadium.plan, i = line.findIndex(([x, y], i) => { const [x1, y1] = line[(i + 1) % line.length]; return y * side > 0 && Math.abs(y1 - y) < 0.01 && (x - at) * (x1 - at) < 0 }); return { at: Math.abs(line[i][1]), top: tops[i] } }
const wall1 = planWall(-1, 45), wall2 = planWall(-1, 20), wall3 = planWall(-1, 5), wallBack = planWall(1, 30)
const xy = (x, y, z) => p3(x, y, z), cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), sum = list => list.reduce((a, b) => a + b, 0)

const MERGE = 0.35
const join = list => list.sort((p, q) => p[0] - q[0]).reduce((out, [a, b]) => { const last = out.at(-1); if (last && a - last[1] < MERGE) last[1] = Math.max(last[1], b); else out.push([a, b]); return out }, [])
const ends = (deck, runs) => runs.map(r => [deck(r.right - r.pitch / 2), deck(r.left + r.pitch / 2)])
const runsOf = (list, row, of) => join(list.flatMap(b => b.lines.has(row) ? ends(u => of(b, u), b.lines.get(row).runs) : []))

const TIERS = { W1: ['W1', 1, 17], W2: ['W2', 21, 37], W3a: ['W3', 41, 44], W3b: ['W3', 51, 62, true], W3c: ['W3', 71, 79, true], E1: ['E1', 1, 13], E2: ['E2', 21, 36], E3a: ['E3', 41, 55], E3b: ['E3', 61, 74], N1: ['N1', 1, 8], N2: ['N2', 11, 23, true], S1a: ['S1', 101, 103], S1b: ['S1', 104, 109], S2: ['S2', 1, 8], S3: ['S3', 11, 23, true] }
const FLOOR_GAP = 4.4, FIRST_GAP = 2.5, WIDE = 20
const VIP = { VD: ['W1', 'vip_low'], VP: ['W2', 'vip', true] }
function tierOf(name, key, rows, fill) {
  rows = rows.map(([row, { at, floor }, runs]) => ({ row, at, z: floor, s0: at - reach, runs })).filter(r => r.runs.length)
  rows.forEach((r, i) => { r.s1 = rows[i + 1]?.s0 ?? r.at + behind; r.rise = i ? r.z - rows[i - 1].z : rows[1].z - r.z })
  const long = r => sum(r.runs.map(([a, b]) => b - a)), most = Math.max(...rows.map(long)); return [name, { name, key, belt: belts[key], rows, fill, first: rows.find(r => long(r) > most * 0.3), last: rows.at(-1) }]
}
export const tiers = Object.fromEntries([
  ...Object.entries(TIERS).map(([name, [key, first, last, fill]]) => { const own = blocks.filter(b => b.code.startsWith(`${key}-`)); return tierOf(name, key, [...belts[key].rows].filter(([row]) => row >= first && row <= last && row !== 38).map(([row, line]) => [row, line, runsOf(own, row, (b, u) => belts[key].of(b.deck, u))]), fill) }),
  ...Object.entries(VIP).map(([name, [key, deck, fill]]) => { const own = blocks.filter(b => b.deck.name === deck); return tierOf(name, key, [...own[0].deck.rows].map(([row, line]) => [row, line, runsOf(own, row, (b, u) => u)]), fill) })
])
const wide = (tier, s, a, b) => tier.belt.run(b, s) - tier.belt.run(a, s)
const gapsOf = (tier, r) => pairs(r.runs).map(([p, q]) => [p[1], q[0]])
const nose = (tier, s) => { const i = Math.max(0, tier.rows.findLastIndex(r => r.s0 <= s)), p = tier.rows[Math.min(i, tier.rows.length - 2)], q = tier.rows[tier.rows.indexOf(p) + 1]; return mix(p.z, q.z, (s - p.s0) / (q.s0 - p.s0)) }

export const crosswalks = [['W1', 'W2'], ['W3a', 'W3b'], ['W3b', 'W3c'], ['E1', 'E2'], ['E2', 'E3a'], ['E3a', 'E3b'], ['N1', 'N2'], ['S1a', 'S1b'], ['S2', 'S3']].map(([front, back]) => {
  const { last } = tiers[front]; return { front, back, z: Math.min(t.walk[back] ?? last.z + last.rise, tiers[back].rows[0].z), s0: last.s1, s1: tiers[back].first.s0 }
})
const walkTo = name => crosswalks.find(c => c.back === (name === 'VP' ? 'W2' : name))

const holeRows = (tier, a, b, from = 0) => { const list = []; for (const r of tier.rows.slice(from)) { if (gapsOf(tier, r).some(([p, q]) => p < a + 0.2 && q > b - 0.2)) list.push(r); else break } return list }
function mouthsOf(name, tier, range, skip = 0) {
  const start = tier.rows.indexOf(tier.first) + skip, r = tier.rows[start]
  return gapsOf(tier, r).filter(([a, b]) => { const w = wide(tier, r.s0, a, b), m = Math.abs(a + b) / 2; return w > range[0] && w < range[1] && m < range[2] }).map(([a, b]) => ({ name, tier, u0: a, u1: b, rows: holeRows(tier, a, b, start) }))
}
const nextOf = (tier, rows) => tier.rows[tier.rows.indexOf(rows.at(-1)) + 1]
const upwards = [['gate_back_low', 'E2', [3.1, 3.5, 50]], ['gate_back_up', 'E3a', [3.1, 3.5, 42]], ['gate_main_low', 'W2', [3.1, 4.2, 50]], ['gate_main_low', 'VP', [3.1, 4.2, 50]], ['gate_main_up', 'W3b', [3.1, 3.5, 40], 1]].flatMap(([name, key, range, start]) => {
  const tier = tiers[key], list = mouthsOf(name, tier, range, start).filter(m => nextOf(tier, m.rows)), [off, low, top] = t.mouth.board[name], z = walkTo(key).z
  if (name === 'gate_main_up') for (const m of [-8, 7.6]) list.push({ name, tier, u0: m - 1.6, u1: m + 1.6, rows: list[0].rows })
  return list.map(m => {
    const next = nextOf(tier, m.rows), board = { s: next.s0 + off, low: Math.max(low, z + (name === 'gate_back_up' ? 0.3 : 1.5)), top: Math.min(top, next.z + t.mouth.cover) }
    return { ...m, z, next, front: tier.first.s0, board, panel: board, deep: t.mouth.deep, over: t.mouth.over_side[key] ?? t.mouth.over_side[tier.key[0]], flat: t.mouth.flat }
  })
})
const trenches = [['gate_north', 'N1'], ['gate_south', 'S2']].flatMap(([name, key]) => mouthsOf(name, tiers[key], [1.9, 3.6, 30]).map(m => ({ ...m, z: tiers[key].first.z, front: tiers[key].first.s0, walk: crosswalks.find(c => c.front === key) })))
const { W1, E1 } = tiers, pitchGates = [t.pitch_gate.south, t.pitch_gate.north].map(([u0, u1]) => {
  const rows = holeRows(W1, u0, u1, 1), next = nextOf(W1, rows); return { name: 'gate_main_pitch', tier: W1, u0, u1, rows, next, z: 0, front: wall2.at, panel: { s: next.s0, low: t.pitch_gate.lintel[0], top: Math.max(t.pitch_gate.lintel[1], next.z + 0.1) }, deep: t.pitch_gate.deep, thick: t.pitch_gate.thick, over: t.pitch_gate.over, flat: wall2.top }
})
const { VD } = tiers, cutRows = holeRows(VD, -1.4, 1.4), player = { name: 'gate_player_cut', tier: VD, u0: -t.player.side, u1: t.player.side, rows: cutRows, next: nextOf(VD, cutRows) }
const centre = (() => { const rows = E1.rows.filter(r => r.row <= 6), next = nextOf(E1, rows), c = t.back_center; return { name: 'gate_back_center', tier: E1, u0: -c.side, u1: c.side, rows, next, z: 0, front: wallBack.at, panel: { s: c.beam[0], low: c.beam[1], top: c.beam[2] }, deep: c.door_at - c.beam[0], over: c.over, flat: wallBack.top } })()
export const mouths = [...upwards, ...trenches, ...pitchGates, player, centre]

const special = stadium.shell.chairs.special.filter(({ kind }) => kind === 'no_chair').map(({ blocks: [code], rows, seats }) => {
  const b = blocks.find(b => b.code === code), tier = tiers[code.split('-')[0]], [lo, hi] = seats, runs = b.lines.get(rows[0]).runs.filter(r => r.first <= hi && r.first + r.count - 1 >= lo), over = ends(u => tier.belt.of(b.deck, u), runs.map(r => {
    const at = n => r.left - (n - r.first) * r.pitch, a = Math.max(lo, r.first), z = Math.min(hi, r.first + r.count - 1); return { left: at(a), right: at(z), pitch: r.pitch }
  }))
  return { name: 'seat_wheelchair_deck', tier, u0: Math.min(...over.map(o => o[0])), u1: Math.max(...over.map(o => o[1])), rows: tier.rows.filter(r => r.row >= rows[0] && r.row <= rows[1]) }
})
const premium = gapsOf(W1, W1.last).filter(([a, b]) => b - a > 6 && Math.abs(a + b) < 100 && Math.abs(a + b) > 30).map(([a, b]) => { const own = W1.rows.at(-3).runs.filter(([p, q]) => p > a && q < b).flat(); return { name: 'step_premium_deck', tier: W1, u0: Math.min(...own), u1: Math.max(...own), rows: W1.rows.slice(-2) } })
export const platforms = [...special, ...premium].map(p => ({ ...p, lip: p.name === 'step_premium_deck' ? t.premium.band : t.wheelchair.lip, z: crosswalks.find(c => c.front === p.tier.name).z, s0: p.rows[0].s0, s1: p.rows.at(-1).s1 }))

const MORE_AISLES = [['E3b', 62, 65, -34.75, -33.5], ['E3b', 62, 65, 33.4, 34.6]]
const overlap = (a, b, p, q) => Math.min(b, q) - Math.max(a, p)
function split(tier, r, i) {
  const kept = tier === W1 ? VD : tier === tiers.W2 ? tiers.VP : null, cuts = [...(kept ? [{ a: Math.min(...kept.rows.map(r => r.runs[0][0])), b: Math.max(...kept.rows.map(r => r.runs.at(-1)[1])), kind: 'none' }] : []), ...mouths.filter(m => m.tier === tier && m.rows.includes(r)).map(m => ({ a: m.u0, b: m.u1, kind: 'hole' })), ...platforms.filter(p => p.tier === tier && p.rows.includes(r)).map(p => ({ a: p.u0, b: p.u1, kind: 'deck' })), ...MORE_AISLES.filter(([name, from, to]) => name === tier.name && r.row >= from && r.row <= to).map(([, , , a, b]) => ({ a, b, kind: 'aisle' }))].sort((p, q) => p.a - q.a)
  const out = [], put = (a, b, kind) => { if (b - a > 0.02) out.push({ a, b, kind }) }
  const parts = (a, b, kind) => { let at = a; for (const c of cuts) { if (overlap(a, b, c.a, c.b) < 0.05) continue; if (c.a > at) put(at, c.a, kind(at, c.a)); if (!out.some(o => o.a === c.a && o.kind === c.kind)) put(c.a, c.b, c.kind); at = Math.max(at, c.b) } if (b > at) put(at, b, kind(at, b)) }
  const near = [tier.rows[i - 1], tier.rows[i + 1]].filter(Boolean).map(n => gapsOf(tier, n)), corner = ([a, b]) => tier.belt.corners.some(([p, q]) => overlap(a, b, p, q) > 0)
  r.runs.forEach(([a, b], n) => {
    if (n) {
      const from = r.runs[n - 1][1], w = wide(tier, r.at, from, a), limit = tier.fill && i ? Infinity : i || tier.name === 'S1a' ? WIDE : FIRST_GAP
      if (w < limit || cuts.some(c => overlap(from, a, c.a, c.b) > 0)) parts(from, a, (p, q) => {
        const v = wide(tier, r.at, p, q); return v > gap && v < (corner([p, q]) ? FLOOR_GAP : 2) && near.some(list => list.some(([x, y]) => overlap(p, q, x, y) > 0.4)) ? 'aisle' : v < 1 ? 'rows' : v < limit ? 'bare' : 'none'
      })
    }
    parts(a, b, () => 'rows')
  })
  return out.filter(c => c.kind !== 'none').sort((p, q) => p.a - q.a).reduce((list, c) => { const last = list.at(-1); if (last && last.kind === 'rows' && c.kind === 'rows' && c.a - last.b < 0.02) last.b = c.b; else list.push({ ...c }); return list }, [])
}
for (const tier of Object.values(tiers)) tier.rows.forEach((r, i) => { r.cells = split(tier, r, i) })
for (const { cells } of tiers.W3a.rows) { cells.findLast(c => c.b < 0).b = t.upper.center.from; cells.find(c => c.a > 0).a = t.upper.center.to }

function hull(points) {
  const list = points.toSorted((p, q) => p.x - q.x || p.y - q.y), chain = (out, p) => { while (out.length > 1 && cross(out.at(-2), out.at(-1), p) <= 0) out.pop(); out.push(p); return out }
  return [...list.reduce(chain, []).slice(0, -1), ...list.toReversed().reduce(chain, []).slice(0, -1)]
}
const seatPoints = keys => keys.flatMap(key => Object.values(tiers).filter(x => x.key === key).flatMap(({ belt, rows }) => rows.flatMap(r => r.runs.flatMap(run => run.map(u => ({ ...belt.at(u, r.at + behind), z: r.z }))))))
const tall = x => { const list = t.behind.top, i = (list.findIndex(([at]) => at >= Math.max(0.1, Math.abs(x))) + list.length) % list.length || list.length - 1, [[a, p], [b, q]] = [list[i - 1], list[i]]; return mix(p, q, Math.min(1, (Math.abs(x) - a) / (b - a))) }
const push = (p, mid, out) => { const k = out / far(p, mid); return { x: p.x + (p.x - mid.x) * k, y: p.y + (p.y - mid.y) * k } }
const { N2, S3 } = tiers
const away = (p, n) => p.x * n.x + p.y * n.y > 0
const slants = Object.fromEntries(Object.entries(t.behind.corner).map(([name, ends]) => {
  const [p, q] = ends.map(([x, y, z]) => ({ x, y, z })), long = far(p, q), way = { x: (q.x - p.x) / long, y: (q.y - p.y) / long }, k = away(p, { x: way.y, y: -way.x }) ? 1 : -1, n = { x: way.y * k, y: -way.x * k }
  const near = seatPoints([name[0] === 'n' ? 'N2' : 'S3', name[1] === 'e' ? 'E2' : 'W2']).filter(v => { const along = (v.x - p.x) * way.x + (v.y - p.y) * way.y; return along > -1 && along < long + 1 }), out = Math.max(0, ...near.map(v => (v.x - p.x) * n.x + (v.y - p.y) * n.y + t.behind.out))
  return [name, [p, q].map(v => ({ x: v.x + n.x * out, y: v.y + n.y * out, z: v.z }))]
}))
const curve = (keys, sign, first, last) => {
  const seats = seatPoints(keys), all = hull([...seats, ...seats.map(p => ({ ...p, x: -p.x }))]), mid = { x: 0, y: sign * 30 }, turn = p => Math.atan2(p.x, sign * (p.y - mid.y)), { out, up, top } = t.behind, list = all.filter(p => sign * p.y > sign * (p.x < 0 ? first : last).y).sort((p, q) => turn(p) - turn(q)), widest = dir => list.reduce((i, p, n) => dir * p.x > dir * list[i].x ? n : i, 0)
  const points = [first, ...list.slice(widest(-1), widest(1) + 1).map(p => ({ ...push(p, mid, out), z: p.z + up })), last].map((p, i, { length }) => ({ ...p, z: i % (length - 1) ? Math.max(p.z, tall(p.x)) : tall(p.x) }))
  const bends = [...new Set(top.flatMap(([x]) => [x, x && -x]))].sort((a, b) => a - b); return [...pairs(points).flatMap(([p, q]) => [p, ...bends.filter(x => x > p.x + 0.05 && x < q.x - 0.05).map(x => { const k = (x - p.x) / (q.x - p.x); return { x, y: mix(p.y, q.y, k), z: Math.max(tall(x), mix(p.z, q.z, k)) } })]), points.at(-1)]
}
export const backWalls = { back: curve(['E2', 'E3'], 1, slants.se[0], slants.ne[0]), main: curve(['W2', 'W3'], -1, slants.sw[0], slants.nw[0]) }
export const endWalls = [['north', 1, N2], ['south', -1, S3]].map(([name, sign, { last }]) => ({ name, x: sign * Math.max(t.behind.end_at, Math.abs(last.s1) + 0.05), end: t.behind.window[name] }))

const { corner } = t
// edge は、塀の上の縁の点 [x, y, z]。門の側の端から梁まで。
export const corners = Object.fromEntries(['ne', 'nw', 'sw', 'se'].map(name => {
  const c = corner[name], [x, y, z] = c.low, [[X, Y]] = c.beam, t = (c.level ?? 0) / Math.hypot(X - x, Y - y)
  return [name, { name, thick: corner.thick, ...c, edge: [...c.foot ?? [], c.low, ...t ? [[mix(x, X, t), mix(y, Y, t), z]] : [], [X, Y, c.z[1]]] }]
}))
export const cornerWalls = Object.values(slants).map(([p, q]) => [p, q, { ...q, x: endWalls[q.x > 0 ? 0 : 1].x }])
const blanks = endWalls.flatMap(({ x, end: [y0, y1] }) => { const [w, e] = x > 0 ? [slants.nw, slants.ne] : [slants.sw, slants.se]; return [[y0, w[1].y], [y1, e[1].y]].map(list => list.map(y => ({ x, y, z: t.behind.blank_top }))) })
const lines = [...cornerWalls, ...blanks, ...endWalls.map(({ x, end: [y0, y1] }) => [y0, y1].map(y => ({ x, y }))), ...Object.values(backWalls), ...Object.values(corners).flatMap(c => [[...c.foot ?? [], c.low, c.beam[0]].map(([x, y]) => ({ x, y })), [c.tri, c.tip].map(([x, y]) => ({ x, y }))])]
const meets = (p, q, a, b) => cross(p, q, a) * cross(p, q, b) < 0 && cross(a, b, p) * cross(a, b, q) < 0
const CLEAR = 0.03
function hit(at, most, step = 0.1) {
  let p = at(0)
  for (let k = step; k <= most; k += step) {
    const q = at(k), cuts = lines.flatMap(line => pairs(line).filter(([a, b]) => meets(p, q, a, b)).map(([a, b]) => { const m = cross(a, b, p); return m / (m - cross(a, b, q)) }))
    if (cuts.length) return Math.max(0, k - step + Math.min(...cuts) * step - CLEAR); p = q
  }
}
const SIDE = 2.6, LOW = 4
for (const { belt, rows } of Object.values(tiers)) for (const r of rows) {
  r.tails = []; r.patches = []
  for (const [cell, key, dir] of [[r.cells[0], 'a', -1], [r.cells.at(-1), 'b', 1]]) {
    const u = cell[key], corner = [r.s0, r.s1].map(s => belt.at(u, s)), inner = belt.at(u - dir * 0.3, r.s0), long = far(corner[0], inner), way = { x: (corner[0].x - inner.x) / long, y: (corner[0].y - inner.y) / long }
    const [c0, c1] = corner, k = -dir * (r.s1 - r.s0), square = { x: c0.x - way.y * k, y: c0.y + way.x * k }; if (far(square, c1) > 0.15) { r.patches.push([c0, square, c1]); corner[1] = square }
    const run = corner.map(p => hit(k => ({ x: p.x + way.x * k, y: p.y + way.y * k }), (belt === belts.W1 || belt === belts.E1) && r.row <= 3 ? LOW : SIDE)), most = Math.max(...run.map(k => k ?? 0))
    if (most) r.tails.push({ dir, points: corner.map((p, i) => ({ x: p.x + way.x * (run[i] ?? most), y: p.y + way.y * (run[i] ?? most) })), from: corner })
    r[dir < 0 ? 'shutRight' : 'shutLeft'] = most > 0
  }
}

const PLANK = 0.1
for (const [key, row] of [['E2', 22], ['E3', 42]]) tiers[key === 'E2' ? 'E2' : 'E3a'].rows.find(r => r.row === row).boxes = blocks.filter(b => b.code.startsWith(`${key}-`) && b.lines.has(row)).flatMap(b => ends(u => belts[key].of(b.deck, u), b.lines.get(row).runs.filter(r => r.count === 4))).sort((p, q) => p[0] - q[0]).reduce((out, [a, b]) => { const last = out.at(-1); if (last && a - last[1] < 1.3) last[1] = b; else out.push([a, b]); return out }, [])

const APRON = [['ne', 'E2', 22, 'a'], ['nw', 'W1', 16, 'b'], ['sw', 'W1', 16, 'a'], ['se', 'E1', 8, 'b']]

export const light = {
  step_rows: 0xa29c90, step_bare: 0xa29c90, step_aisle_half: 0x988f82, step_aisle_grey: 0x8a8175, step_side: 0xa9a7a1, step_aisle: 0x988f82, step_aisle_riser: 0x875654, step_crosswalk: 0x9d978b, step_deck_front: 0xa9adb0, step_landing: 0x9d978b, step_box_deck: 0x9a8676, step_box_edge: 0x7d5a55, seat_terrace_band: 0x7a2c38, seat_wheelchair_deck: 0xb0b2b2, seat_wheelchair_box: 0x9aa0a2, step_premium_deck: 0xb0b2b2, step_south_added: 0xa7abad, step_south_side: 0x5b6064, step_south_stair: 0x9aa0a4,
  step_mouth_dark: 0x232427, step_mouth_floor: 0x4a4c4d, step_mouth_day: 0xc9cfd2,
  gate_back_low: 0x2f8a62, gate_back_up: 0x2f8a62, gate_main_low: 0x5b4f8e, gate_main_up: 0x363a63, gate_north: 0xd99a2b, gate_south: 0x8a3a42, gate_back_curb: 0xc4c2ba, gate_main_pitch: 0x8a434a, gate_player: 0x8a3440, gate_player_edge: 0xe8e6e0, gate_player_roof: 0x7d2f3b, gate_player_cut: 0x8a434a,
  wall_main_front: 0x9b4a4a, wall_main_mid: 0x8f4148, wall_main_inner: 0xb1aca2, wall_front_top: 0xc9c2b3, wall_back_front: 0xb7b8b4, gate_back_center: 0xb1b1ab, gate_back_center_door: 0x5b1b22, gate_back_center_beam: 0xe2e2dc,
  wall_north_parapet: 0xd2c8ae, wall_north_recess: 0x6b7c86, wall_north_pillar: 0x87949b, wall_north_door: 0xd9dad6, wall_north_hole: 0x17181a, wall_north_panel: 0xc6cac8, wall_north_end: 0xbab8ae, wall_south_old: 0xb4b3ad, wall_south_stage: 0x1d1e21, wall_south_lip: 0xdadcdb, gate_south_door: 0x2a2c2f,
  wall_upper_center: 0xb9c0ba, wall_upper_wing: 0xa3a6a5, wall_main_end: 0x9b9e9e, far_back_wall: 0x8c8b85, far_main_box: 0x7f7c77, far_main_cloth: 0x7b4a50, far_main_wall: 0xa09d94, far_end_wall: 0xc6c6c0, far_end_blank: 0xcfcfc9, far_corner_wall: 0x9aa1a7,
  gate_corner_beam_ne: 0x9aa5ac, gate_corner_beam_se: 0x9aa5ac, gate_corner_beam_nw: 0x7a3f46, gate_corner_beam_sw: 0x7a3f46, gate_corner_fence: 0xa3a4a0, gate_corner_fence_red: 0x7f434a, gate_corner_tri: 0xc9c9c2, gate_corner_door: 0x8d8f8c, gate_corner_side: 0x8f9294, gate_corner_shutter: 0x8b9093, gate_corner_dark: 0x1b1c1f
}

const added = name => name === 'S1a' || name === 'S1b', metal = name => added(name) ? 'step_south_added' : 'step_rows', red = key => 'WE'.includes(key[0]) ? 'step_aisle_riser' : 'step_aisle_grey'

function steps(add, tier, fine) {
  const { belt, rows, name, key } = tier, { band, fin } = onDeck(add, belt), base = walkTo(name)?.z ?? (key === 'N1' || key === 'S2' ? rows[0].z - 1.9 : name === 'W3a' ? t.upper.wing_south.low : 0), face = metal(name)
  rows.forEach((r, i) => {
    const prev = rows[i - 1], { cells } = r
    for (const { a, b, kind } of cells) {
      if (kind === 'hole') continue
      const own = belt.run((a + b) / 2, r.s0), { band: way } = onDeck((name, points, uv) => add(name, points, uv.map((v, i) => i % 2 ? v : v - own)), belt), plain = kind === 'bare' && !added(name) ? 'step_bare' : face
      const deck = platforms.find(p => kind === 'deck' && p.tier === tier && Math.abs(p.u0 - a) < 0.01), z = deck?.z ?? r.z
      const under = (prev?.cells ?? []).filter(c => overlap(a, b, c.a, c.b) > 0.01), stops = [...new Set([a, b, ...under.flatMap(c => [c.a, c.b]).filter(u => u > a && u < b)])].sort((p, q) => p - q)
      for (const [p, q] of pairs(stops)) {
        const over = under.find(c => overlap(p, q, c.a, c.b) > 0.005), low = over?.kind === 'deck' && deck || over?.kind === 'hole' ? z : over ? prev.z : base
        if (z - low < 0.01) continue
        if (kind === 'aisle' && over?.kind === 'aisle' && fine) { const mid = (low + z) / 2; way(red(key), [r.s0 - half, low], [r.s0 - half, mid], p, q); way('step_aisle_half', [r.s0 - half, mid], [r.s0, mid], p, q); way(red(key), [r.s0, mid], [r.s0, z], p, q); for (const u of [p, q]) fin(red(key), u, [[r.s0 - half, low], [r.s0, low], [r.s0, mid], [r.s0 - half, mid]]) }
        else if (deck) band('step_side', [r.s0, low], [r.s0, z], p, q)
        else (kind === 'aisle' ? way : band)(kind === 'aisle' && (over || wide(tier, r.s0, a, b) < t.landing.most) ? red(key) : plain, [r.s0, low], [r.s0, z], p, q)
      }
      const wood = kind === 'rows' ? (r.boxes ?? []).filter(([p, q]) => overlap(a, b, p, q) > 0.5) : [], plate = fine ? PLANK : 0
      for (const [p, q] of wood) { band('step_box_deck', [r.s0, z], [r.s1, z], p + plate, q - plate); if (fine) for (const u of [p, q - plate]) band('step_box_edge', [r.s0, z], [r.s1, z], u, u + plate) }
      for (const [p, q] of pairs([a, ...wood.flat(), b]).filter((_, i) => i % 2 === 0)) if (q - p > 0.01) (kind === 'aisle' ? way : band)(kind === 'aisle' ? 'step_aisle' : deck?.name ?? plain, [r.s0, z], [r.s1, z], p, q)
    }
    for (const { from: [p, q], points: [P, Q] } of r.tails) { const w = far(p, P), low = Math.max(base, r.z - 1.2), face = 'step_bare'; add(face, [xy(p.x, p.y, r.z), xy(P.x, P.y, r.z), xy(Q.x, Q.y, r.z), xy(q.x, q.y, r.z)], [0, 0, w, 0, w, 1, 0, 1]); for (const [m, n] of [[p, P], [P, Q]]) add(face, [xy(m.x, m.y, low), xy(n.x, n.y, low), xy(n.x, n.y, r.z), xy(m.x, m.y, r.z)], [0, 0, far(m, n), 0, far(m, n), 1, 0, 1]) }
    for (const [p, q, e] of r.patches) { quad(add, 'step_bare', [p, q, e, e], r.z); add('step_side', [xy(p.x, p.y, r.z - 2.5), xy(q.x, q.y, r.z - 2.5), xy(q.x, q.y, r.z), xy(p.x, p.y, r.z)], [0, 0, 1, 0, 1, 1, 0, 1]) }
    cells.forEach((c, n) => {
      for (const [u, other, shut] of [[c.a, cells[n - 1], !n && r.shutRight], [c.b, cells[n + 1], n === cells.length - 1 && r.shutLeft]]) if (!shut && c.kind !== 'hole' && (!other || Math.abs((u === c.a ? other.b : other.a) - u) > 0.02)) { const low = added(name) ? 0 : Math.max(base, r.z - 2.5); fin(added(name) ? 'step_south_side' : 'step_side', u, [[r.s0, low], [r.s1, low], [r.s1, r.z], [r.s0, r.z]]) }
    })
  })
}
function floorBack(add, name, belt, a, b, from, z, within, each = 2.5, sides = [], low = 0) {
  const n = Math.max(1, Math.ceil((b - a) / each)), { band, fin } = onDeck(add, belt), cut = Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)), long = cut.map(u => typeof within === 'number' ? within : hit(k => belt.at(u, from + k), 14, 0.25) ?? within?.(u) ?? 0)
  for (let i = 0; i < n; i++) { const k = Math.max(long[i], long[i + 1]); if (k > 0.02) band(name, [from, z], [from + k + (typeof within === 'number' ? 0 : 0.1), z], cut[i], cut[i + 1]) }
  for (const u of sides) { const k = u === a ? Math.max(long[0], long[1]) : Math.max(long[n - 1], long[n]); if (k > 0.02) fin('step_side', u, [[from, low], [from + k, low], [from + k, z], [from, z]]) }
}
const HIDDEN = 1.5
function walks(add) {
  for (const { front, back, z, s0, s1 } of crosswalks) {
    const { belt, last, name } = tiers[front], { band } = onDeck(add, belt), face = added(front) ? 'step_south_added' : 'step_crosswalk', behind = tiers[back], [a, b] = [behind.first.cells[0].a, behind.first.cells.at(-1).b]
    for (const c of last.cells) if (c.kind !== 'hole' && c.kind !== 'deck') band(added(front) ? 'step_south_added' : 'step_bare', [s0, last.z], [s0, z], c.a, c.b)
    const spans = name === 'W3a' ? [[last.cells[0].a, t.upper.center.from], [t.upper.center.to, last.cells.at(-1).b]] : [[last.cells[0].a, last.cells.at(-1).b]]
    for (const [p, q] of spans) for (const [x, y] of pairs([...new Set([p, ...[a, b].filter(u => u > p && u < q), q])])) { const m = (x + y) / 2; if (m > a && m < b || belt.corners.length && behind.belt.corners.length) band(face, [s0, z], [s1 + HIDDEN, z], x, y); else floorBack(add, face, belt, x, y, s0, z, () => s1 - s0) }
    if (name === 'W1') for (const c of VD.last.cells) band('step_bare', [s0, VD.last.z], [s0, z], c.a, c.b)
    if (name === 'W3a') band(face, [t.upper.center.at + t.upper.center.thick, z], [s1 + HIDDEN, z], t.upper.center.from, t.upper.center.to)
  }
}
function rears(add) {
  for (const tier of Object.values(tiers)) for (const [i, r] of tier.rows.entries()) {
    if (r === tier.last && crosswalks.some(c => c.front === tier.name)) continue
    const next = tier.rows[i + 1]?.cells ?? []
    for (const c of r.cells) {
      if (c.kind === 'hole') continue
      let spans = [[c.a, c.b]]; for (const n of next) spans = spans.flatMap(([a, b]) => overlap(a, b, n.a, n.b) > 0 ? [[a, Math.min(b, n.a)], [Math.max(a, n.b), b]] : [[a, b]]).filter(([a, b]) => b - a > 0.05)
      const outer = [r.cells[0].a, r.cells.at(-1).b], low = walkTo(tier.name)?.z ?? r.z - 1.5
      for (const [a, b] of spans) {
        for (const [from, to, at] of tier.key === 'W2' ? [[-Infinity, t.rear[0][0]], ...t.rear, [t.rear.at(-1)[1], Infinity]] : [[-Infinity, Infinity]]) {
          const p = Math.max(a, from), q = Math.min(b, to), sides = outer.filter(u => u === p || u === q); if (q - p < 0.02) continue
          if (at) floorBack(add, 'step_bare', tier.belt, p, q, r.s1, r.z, at - r.s1, 99, [p, q].filter(u => u === a || u === b), r.z - 2.5); else floorBack(add, added(tier.name) ? 'step_south_added' : 'step_bare', tier.belt, p, q, r.s1, r.z, tier.name === 'S1b' ? d.front_wall_south - r.s1 : tier === VD ? W1.last.s1 - r.s1 : undefined, 2.5, sides, low)
        }
      }
    }
  }
}
function ramp(add, belt, name, [u0, u1], top, low, cap = name) {
  const { band, at } = onDeck(add, belt), [s0, z0] = top[0], [s1, z1] = top.at(-1)
  for (const [[p, y], [q, z]] of pairs(top)) { for (const u of [u0, u1]) add(name, [at(u, p, low), at(u, q, low), at(u, q, z), at(u, p, y)], [p, 0, q, 0, q, 1, p, 1]); band(cap, [p, y], [q, z], u0, u1) }
  band(name, [s0, low], [s0, z0], u0, u1); band(name, [s1, low], [s1, z1], u0, u1)
}
// 口の側の壁の上の縁。通路の側は平らで、途中から段の前の縁の線に沿って上がる。
export function mouthTop(m, end) {
  const { tier, front, flat = 0, over } = m, level = (m.z ?? 0) + flat, z = s => nose(tier, s) + over, list = [[front, Math.max(level, z(front))]]
  if (z(front) < level) { const [a, b] = [z(front), z(end)], s = front + (end - front) * (level - a) / (b - a); if (s < end) list.push([s, level]) }
  return [...list, [end, Math.max(level, z(end))]]
}
const playerEnd = player.next.s0 - 0.15
export const playerCut = {
  side: [[wall3.at + t.front.thick, wall3.top], ...mouthTop({ ...player, front: player.rows[0].s0, over: t.mouth.over }, playerEnd)],
  wing: [[wall2.at + t.front.thick, wall2.top], [wall3.at + t.front.thick / 2, wall3.top]],
  end: playerEnd, top: Math.max(t.player.cut_top, player.next.z + 0.15)
}
function mouth(add, m) {
  const { tier: { belt }, name, u0, u1, z, next, panel, thick = t.mouth.thick } = m, { band, box } = onDeck(add, belt), [a, b] = [u0 + thick, u1 - thick], sides = [[u0, a], [b, u1]], dark = 'step_mouth_dark'
  const inside = (s0, s1, low, high, face = dark) => { for (const u of [a, b]) add(face, [[s0, low], [s1, low], [s1, high], [s0, high]].map(([s, h]) => p3(...Object.values(belt.at(u, s)), h)), [s0, 0, s1, 0, s1, 1, s0, 1]); band(face, [s0, high], [s1, high], a, b) }
  if (name === 'gate_player_cut') {
    const { end, top } = playerCut
    for (const side of sides) ramp(add, belt, name, side, playerCut.side, 0, 'gate_player_edge')
    box(name, [u0, u1], [end, next.s0], [2.4, top], ['bottom']); band(dark, [end + 0.1, 0], [end + 0.1, 2.4], a, b); return
  }
  const trench = m.walk, end = trench ? m.walk.s0 : panel.s
  for (const side of sides) ramp(add, belt, name, side, mouthTop(trench ? { ...m, over: t.mouth.trench } : m, end), trench ? z - 0.4 : z)
  if (trench) {
    const head = z + 2, deep = end + t.mouth.deep + 1.5
    box(name, [a, b], [end, end + 0.12], [head, m.walk.z + 0.9], []); inside(end, deep, z, head); band('step_mouth_day', [deep, z], [deep, head], a, b); band('step_crosswalk', [m.front, z], [end, z], a, b); band('step_mouth_floor', [end, z], [deep, z], a, b); return
  }
  const deep = end + m.deep, wall = name === 'gate_back_center' ? 'gate_back_center_beam' : name
  box(wall, [u0, u1], [end, end + 0.12], [panel.low, panel.top], []); if (next.s0 - end > 0.13) band('step_bare', [end + 0.12, next.z], [next.s0, next.z], u0, u1)
  inside(end, deep, z, panel.low, name === 'gate_back_center' ? name : dark)
  if (name === 'gate_back_center') { band('gate_back_center_door', [deep, 0], [deep, panel.low], a, b); band('gate_back_center_door', [deep - 0.03, 0], [deep - 0.03, t.back_center.door_top], -1.6, 1.6) }
  else { band(dark, [deep, z], [deep, panel.low], a, b); band('step_mouth_floor', [z ? m.front + HIDDEN : end, z ? z : -0.02], [deep, z ? z : -0.02], a, b) }
  if (next.s0 - end > 0.13 && z) for (const side of sides) box(name, side, [end, next.s0], [z, next.z], ['bottom', 'back', 'front'])
  if (name === 'gate_back_up') box(name, [a, b], [end, end + 0.1], [z, panel.low])
  if (name === 'gate_back_low') box('gate_back_curb', [a + 0.6, b - 0.6], [crosswalks[3].s0 + 0.1, crosswalks[3].s0 + 0.28], [z, z + 0.8])
}
const { landing: land } = t
export const landings = crosswalks.filter(({ back }) => !['S1b', 'N2', 'S3'].includes(back)).flatMap(({ back, z: low, s0 }) => {
  const tier = tiers[back], out = [], seen = []
  for (const r of tier.rows.slice(0, 3)) for (const c of r.cells) if (c.kind === 'aisle' && !seen.some(m => overlap(m.a, m.b, c.a, c.b) > 0)) {
    seen.push(c); const prev = tier.rows[tier.rows.indexOf(r) - 1], alone = !prev || !prev.cells.some(p => overlap(c.a, c.b, p.a, p.b) > 0.2); if (!alone || wide(tier, r.s0, c.a, c.b) > land.most) continue
    const front = Math.max(r.s0 - land.out, s0 + 0.9)
    if (r.z - low <= land.rise || wide(tier, front, c.a, c.b) < gap) continue
    const z = r.z - r.rise / 2, u0 = c.a - land.side, u1 = c.b + land.side, n = Math.min(3, Math.max(1, Math.round((z - low) / 0.17) - 1))
    const sides = [-1, 1].flatMap(dir => {
      const from = dir < 0 ? u0 : u1, end = prev?.cells.map(p => dir < 0 ? p.b : p.a).find(u => Math.abs(u - from) < land.tread)
      if (end !== undefined) return dir * (end - from) > 0.01 ? [{ from, to: end, z: prev.z }] : []
      return Array.from({ length: n }, (_, i) => ({ from: from + i * dir * land.tread, to: from + (i + 1) * dir * land.tread, z: mix(z, low, (i + 1) / (n + 1)) }))
    })
    out.push({ tier: back, u0, u1, s0: front, s1: r.s0, z, low, sides: sides.filter(({ from, to }) => Math.abs(wide(tier, r.s0, from, to)) > 0.01) })
  }
  return out
})
function platformsUp(add, fine) {
  for (const { tier, u0, u1, s0, s1, z, low, sides } of landings) {
    const { belt } = tiers[tier], { box, at } = onDeck(add, belt), mid = (u0 + u1) / 2
    box('step_landing', [u0, u1], [s0, s1], [low, z], fine ? ['bottom', 'back', 'top'] : ['bottom', 'back'])
    if (!fine) continue
    for (const { from, to, z: h } of [...sides, { from: mid, to: u0, z }, { from: mid, to: u1, z }]) {
      if (from !== mid) box('step_landing', from < to ? [from, to] : [to, from], [s0, s1], [low, h], ['bottom', 'back', 'top', from < to ? 'right' : 'left'])
      for (const [a, b] of pairs(belt.facets(from, to))) {
        const d = u => Math.abs(to - u)
        add('step_landing', [at(a, s0, h), at(a, s1, h), at(b, s1, h), at(b, s0, h)], [s0, d(a), s1, d(a), s1, d(b), s0, d(b)])
      }
    }
  }
  for (const { name, tier, rows, u0, u1, s0, s1, z, lip } of platforms) {
    const { box, fin } = onDeck(add, tier.belt), prev = tier.rows[tier.rows.indexOf(rows[0]) - 1], { thick, box: [wide, long, high], box_at, box_back } = t.wheelchair, face = 'step_deck_front'
    for (const u of [u0, u1]) fin('step_side', u, [[s0, prev.z], [s1, prev.z], [s1, z], [s0, z]])
    box(face, [u0, u1], [s0, s0 + thick], [z, z + lip], ['bottom']); for (const u of [u0, u1 - thick]) box(face, [u, u + thick], [s0 + thick, s1], [z, z + lip], ['bottom', 'front'])
    if (fine && name === 'seat_wheelchair_deck') for (const k of box_at) { const u = mix(u0, u1, k), s = s0 + box_back; box('seat_wheelchair_box', [u - wide / 2, u + wide / 2], [s - long / 2, s + long / 2], [z, z + high], ['bottom']) }
  }
}
// 1列目の前の壁 { belt, u は両端、at は奥行き、top は上の端 }。手すりも、ここを読む。u は belt の u。
const within = most => u => Math.max(-most, Math.min(most, u))
export const frontWalls = {
  main: [-1, 1].flatMap(k => { const row = W1.rows[0], list = row.cells.filter(c => k * (c.a + c.b) > 0); return [{ belt: W1.belt, u: [list[0].a, list.at(-1).b].map(within(t.front.main_end)), ...wall1 }] }),
  back: [[-t.front.back_end, -t.back_center.side], [t.back_center.side, t.front.back_end]].map(u => ({ belt: decks.back, u, ...wallBack })),
  north: [{ belt: tiers.N1.belt, u: [tiers.N1.first.cells[0].a, tiers.N1.first.cells.at(-1).b], at: d.front_wall_north, top: Math.max(d.front_wall_top_north, tiers.N1.first.z + 0.35) }],
  south: [{ belt: tiers.S2.belt, u: [tiers.S2.first.cells[0].a, tiers.S2.first.cells.at(-1).b], at: d.front_wall_south, top: Math.max(d.front_wall_top_south, tiers.S2.first.z + 0.2) }],
  added: [{ belt: tiers.S1a.belt, u: [tiers.S1a.first.cells[0].a, tiers.S1a.first.cells.at(-1).b], at: t.south.stage_at, top: tiers.S1a.first.z }]
}
function fronts(add, fine) {
  const { thick } = t.front, { side } = t.player, [one, two] = W1.rows, five = W1.rows.find(r => r.row === 5), main = onDeck(add, W1.belt), back = onDeck(add, decks.back)
  const wall = (pen, face, u0, u1, s0, s1, z0, z1, cap = 'wall_front_top') => { const inner = pen === main; pen.box(face, [u0, u1], [s0, s1], [z0, z1], ['bottom', 'top', ...inner ? ['back'] : []]); if (inner) pen.band('wall_main_inner', [s1, z0], [s1, z1], u0, u1); pen.band(cap, [s0, z1], [s1, z1], u0, u1) }
  const wallFloor = (pen, face, u0, u1, { at, top }, row) => { wall(pen, face, u0, u1, at, at + thick, 0, Math.max(top, row.z + 0.1)); pen.band('step_bare', [at + thick, row.z], [row.s0, row.z], u0, u1) }
  const order = list => list.toSorted((a, b) => a - b)
  for (const k of [-1, 1]) {
    const span = frontWalls.main[k < 0 ? 0 : 1].u.map(u => u * k), far1 = Math.max(...span), [step2, step1] = t.front.step, gate = pitchGates[k < 0 ? 0 : 1], [g0, g1] = order([gate.u0 * k, gate.u1 * k]), put = (a, b) => order([a * k, b * k])
    wallFloor(main, 'wall_main_front', ...put(step1, far1), wall1, one); main.fin('wall_main_inner', k * (far1 + 0.005), [[wall1.at, 0], [wall1.at + thick, 0], [wall1.at + thick, wall1.top], [wall1.at, wall1.top]]); opening(add, W1, k, corners[k > 0 ? 'nw' : 'sw'], frontWalls.main[k < 0 ? 0 : 1])
    for (const [a, b] of [[g1, step1], [step2, g0]]) wallFloor(main, 'wall_main_front', ...put(a, b), wall2, two)
    wall(main, 'wall_main_front', ...put(step1 - thick, step1), wall1.at, two.s0, 0, wall2.top)
    ramp(add, W1.belt, 'wall_main_front', put(step2, step2 + thick), [...playerCut.wing, [five.s0, Math.max(five.z + 0.5, wall3.top)]], 0, 'wall_front_top')
    const vip = Math.max(...VD.first.runs.flat().map(Math.abs)); wall(main, 'wall_main_mid', ...put(side, step2), wall3.at, wall3.at + thick, 0, wall3.top)
    for (const [a, b, r] of [[side, vip, VD.first], [vip, step2, five]]) main.band('step_bare', [wall3.at + thick, r.z], [r.s0, r.z], ...put(a, b))
  }
  for (const w of frontWalls.back) wallFloor(back, 'wall_back_front', ...w.u, wallBack, E1.rows[0])
  opening(add, E1, -1, corners.ne, frontWalls.back[0]); opening(add, E1, 1, corners.se, frontWalls.back[1])
  north(add, fine); south(add, fine)
  const { terrace: [[edge, high]], room } = stadium.shell.rooms.south, w2 = onDeck(add, tiers.W2.belt); w2.box('seat_terrace_band', [room[0].x[0], room.at(-1).x[1]], [edge - 0.06, edge - 0.01], [tiers.W2.rows.find(r => r.row === 30).z, high + 0.06], ['bottom'])
  const up = t.upper, belt = tiers.W3a.belt, pen = onDeck(add, belt), front = tiers.W3a.first.s0
  wall(pen, 'wall_upper_center', up.center.from, up.center.to, up.center.at, up.center.at + up.center.thick, up.center.low, up.center.top, 'step_bare')
  pen.band('wall_upper_center', [stadium.shell.rooms.center.at, up.center.low], [up.center.at, up.center.low], up.center.from, up.center.to)
  for (const [w, dir] of [[up.wing_south, -1], [up.wing_north, 1]]) {
    const at = Math.min(w.at, front - up.thick), inside = dir < 0 ? w.to : w.from, outside = dir < 0 ? w.from : w.to
    wall(pen, 'wall_upper_wing', w.from, w.to, at, front, w.low, w.top, 'step_bare'); ramp(add, belt, 'wall_upper_wing', [inside - (dir > 0 ? 0 : up.thick), inside + (dir > 0 ? up.thick : 0)], [[front, w.top], [up.center.at, up.center.top]], w.low)
    const rear = front + (hit(k => belt.at(outside, front + k), 16) ?? 6), z = s => Math.max(w.top, nose(tiers.W3b, Math.max(s, tiers.W3b.first.s0)) + 1.2)
    const side = [outside - (dir > 0 ? 0 : up.thick), outside + (dir > 0 ? up.thick : 0)], { at: room, pillar_z: [foot] } = stadium.shell.rooms.south, under = dir > 0 ? at : room
    ramp(add, belt, 'wall_main_end', side, [[at, w.top], [tiers.W3a.last.s1, tiers.W3a.last.z + 1.1], [rear, Math.max(z(rear), tiers.W3a.last.z + 1.3)]], w.low); ramp(add, belt, 'wall_main_end', side, [[under, w.low], [rear, w.low]], foot)
  }
}
function opening(add, { belt, rows: [row] }, dir, { foot = [], low }, { belt: wall, u, at }) {
  const end = u[dir < 0 ? 0 : 1], { box, fin } = onDeck(add, foot.length ? decks.main : wall), { steps, out, wide, deep, post } = t.pitch_exit, [bottom, head] = foot, points = [spot(wall, end, at), ...[...head ? [head] : [], low].map(([x, y]) => ({ x, y })), row.tails.find(x => x.dir === dir)?.points[0] ?? belt.at(dir < 0 ? row.cells[0].a : row.cells.at(-1).b, row.s0)], inner = spot(wall, end, row.s0)
  for (const [m, n] of pairs(points)) quad(add, 'step_bare', [inner, m, n, n], row.z)
  const across = (p, q) => [p, q].toSorted((a, b) => a - b)
  if (head) {
    const n = i => mix(dir * Math.abs(head[0]), dir * Math.abs(bottom[0]), i / steps), z = i => row.z * (1 - i / (steps + 1)), front = Math.abs(head[1]) + 0.01
    for (let i = 0; i < steps; i++) { fin('step_bare', n(i), [[front, z(i + 1)], [at, z(i + 1)], [at, z(i)], [front, z(i)]]); box('step_bare', across(n(i), n(i + 1)), [front, at], [0, z(i + 1)], ['bottom', 'front', 'back', 'left', 'right']) }
    fin('step_bare', n(steps), [[front, 0], [at, 0], [at, z(steps)], [front, z(steps)]])
  }
  else { const far = end + dir * wide; box('step_bare', across(end, far), [out, at], [row.z - deep, row.z], []); quad(add, 'step_bare', [spot(wall, end, at), spot(wall, far, at), { x: low[0], y: low[1] }, { x: low[0], y: low[1] }], row.z); box('step_side', across(far - dir * post, far), [out, out + post], [0, row.z - deep], ['bottom', 'top']) }
}
const STRAIGHT = 35.5
function north(add, fine) {
  const { belt, first: { s0: row, z, cells } } = tiers.N1, n = t.north, { band, box } = onDeck(add, belt), [{ at: out, top: northFront }] = frontWalls.north, s0 = out + n.thick, deep = out + n.recess_in, [a, b] = [cells[0].a, cells.at(-1).b]; band('step_bare', [s0, z], [row, z], a, b)
  box('wall_north_parapet', [-STRAIGHT, STRAIGHT], [out, s0], [n.low, northFront], ['bottom']); band('wall_north_parapet', [out, n.low], [deep, n.low], -STRAIGHT, STRAIGHT); band('wall_north_recess', [deep, 0], [deep, n.low], -STRAIGHT, STRAIGHT)
  for (const [p, q] of [[a, -STRAIGHT], [STRAIGHT, b]]) box('wall_north_end', [p, q], [out, s0], [0, northFront], ['bottom'])
  for (const u of [-STRAIGHT, STRAIGHT]) box('wall_north_end', u < 0 ? [u - 0.05, u] : [u, u + 0.05], [out, deep + 0.1], [0, n.low], ['bottom'])
  for (const y of n.pillar) box('wall_north_pillar', [y - n.pillar_wide / 2, y + n.pillar_wide / 2], [deep - 0.3, deep], [0, n.low], ['bottom', 'top', 'back'])
  for (const y of n.door) band('wall_north_door', [deep - 0.03, 0], [deep - 0.03, n.door_top], y - n.door_wide / 2, y + n.door_wide / 2)
  band('wall_north_hole', [deep - 0.03, 0], [deep - 0.03, n.hole_top], ...n.hole); for (const [p, q] of n.panel) box('wall_north_panel', [p, q], [out + 0.05, out + 0.1], [n.panel_low, n.low], ['top', 'back'])
}
function south(add, fine) {
  const { belt, first: { s0, z: floor } } = tiers.S2, c = t.south, { band, box } = onDeck(add, belt), [{ at: old, top: high, u: [u0, u1] }] = frontWalls.south; box('wall_south_old', [u0, u1], [old, old + 0.25], [0, high], ['bottom']); band('step_bare', [old + 0.25, floor], [s0, floor], u0, u1)
  band('gate_south_door', [old - 0.03, 0], [old - 0.03, c.door_top], ...c.door)
  const { S1a, S1b } = tiers, [{ u: [a, b], at, top }] = frontWalls.added, stage = onDeck(add, S1a.belt)
  stage.band('wall_south_stage', [at, 0], [at, top - c.lip], a, b); stage.band('wall_south_lip', [at, top - c.lip], [at, top], a, b); stage.band('step_south_added', [at, top], [S1a.first.s0, top], a, b)
  const walk = walkTo('S1b'), n = fine ? 7 : 3; for (const [edge, dir] of [[S1b.first.cells[0].a, -1], [S1b.first.cells.at(-1).b, 1]]) for (let i = 0; i < n; i++) { const u = [edge + dir * c.stair_out * i / n, edge + dir * c.stair_out * (i + 1) / n].sort((p, q) => p - q), top = walk.z * (1 - (i + 1) / (n + 1)); stage.box('step_south_stair', u, c.stair, [top - 0.06, top], []) }
}
const wallAlong = (add, name, points, low, thick, out) => {
  let run = 0; for (const [p, q] of pairs(points)) {
    const long = far(p, q), n = { x: (q.y - p.y) / long, y: -(q.x - p.x) / long }, side = out(p, n) ? 1 : -1, move = ({ x, y }) => ({ x: x + n.x * side * thick, y: y + n.y * side * thick }), [r, s] = [move(p), move(q)], u = [run, run += long]
    add(name, [xy(p.x, p.y, low), xy(q.x, q.y, low), xy(q.x, q.y, q.z), xy(p.x, p.y, p.z)], [u[0], 0, u[1], 0, u[1], 1, u[0], 1]); add(name, [xy(p.x, p.y, p.z), xy(q.x, q.y, q.z), xy(s.x, s.y, q.z), xy(r.x, r.y, p.z)], [u[0], 0, u[1], 0, u[1], 1, u[0], 1])
  }
}
function around(add, fine) {
  for (const [key, name] of [['back', 'far_back_wall'], ['main', 'far_main_wall']]) wallAlong(add, name, backWalls[key], 5, 0.35, away)
  const { x: [a, b], at: front, top, cloth } = t.behind.box, last = tiers.W3c.last, high = onDeck(add, tiers.W3c.belt), rear = Math.min(...backWalls.main.filter(p => p.x > a && p.x < b).map(p => -p.y))
  high.box('far_main_box', [a, b], [front, rear], [last.z, top], ['bottom', 'back']); high.band('far_main_cloth', [cloth.at, cloth.z[0]], [cloth.at, cloth.z[1]], ...cloth.x)
  for (const { x, end: [y0, y1, z] } of endWalls) wallAlong(add, 'far_end_wall', [xy(x, y0, z), xy(x, y1, z)], 5, 0.35, away)
  for (const line of blanks) wallAlong(add, 'far_end_blank', line, 5, 0.35, away)
  for (const w of cornerWalls) wallAlong(add, 'far_corner_wall', w, 5, 0.3, away)
  for (const c of Object.values(corners)) gate(add, c, fine)
}
function gate(add, c, fine) {
  const [[ax, ay], [bx, by]] = c.beam, [z0, z1] = c.z, long = Math.hypot(bx - ax, by - ay), n = { x: (by - ay) / long, y: (ax - bx) / long }, k = n.x * ax + n.y * ay > 0 ? 1 : -1, at = (t, back, z) => xy(ax + (bx - ax) * t + n.x * k * back, ay + (by - ay) * t + n.y * k * back, z), beam = `gate_corner_beam_${c.name}`
  const plane = (name, t0, t1, s0, s1, low, high) => add(name, [at(t0, s0, low), at(t1, s1, low), at(t1, s1, high), at(t0, s0, high)], [0, 0, long * (t1 - t0) || s1 - s0, 0, long * (t1 - t0) || s1 - s0, 1, 0, 1]), flat = (name, s0, s1, z) => add(name, [at(0, s0, z), at(1, s0, z), at(1, s1, z), at(0, s1, z)], [0, 0, long, 0, long, 1, 0, 1])
  plane(beam, 0, 1, 0, 0, z0, z1); plane('gate_corner_side', 0, 1, c.thick, c.thick, z0, z1); flat('gate_corner_side', 0, c.thick, z1); flat(beam, 0, c.thick, z0); for (const t of [0, 1]) plane('gate_corner_side', t, t, 0, c.thick, z0, z1)
  plane('gate_corner_dark', 0, 1, corner.dark, corner.dark, 0, z0); plane('gate_corner_dark', 0, 0, 0, corner.dark, 0, z0); plane('gate_corner_dark', 1, 1, 0, corner.dark, 0, z0); flat('gate_corner_dark', c.thick, corner.dark, z0 + 0.01); flat('step_mouth_floor', 0, corner.dark, -0.02)
  if (c.shutter) plane('gate_corner_shutter', 0, 1, c.thick * 0.6, c.thick * 0.6, z0 * (1 - c.shutter), z0)
  const [lx, ly] = c.low, fence = c.name[1] === 'w' ? 'gate_corner_fence_red' : 'gate_corner_fence', [tx, ty, tz] = c.tri, [px, py] = c.tip, f = Math.hypot(ax - lx, ay - ly), m = { x: (ay - ly) / f * corner.fence, y: (lx - ax) / f * corner.fence }, inward = m.y * Math.sign(ay) > 0 ? 1 : -1, w = [m.x * inward, m.y * inward]
  const inside = 'gate_corner_fence', run = c.edge.map(([x, y, z], i, all) => [x, y, z, pairs(all.slice(0, i + 1)).reduce((sum, [p, q]) => sum + Math.hypot(q[0] - p[0], q[1] - p[1]), 0)])
  for (const [[x, y, z, u], [X, Y, Z, U]] of pairs(run)) { for (const [name, dx, dy] of [[fence, 0, 0], [inside, ...w]]) add(name, [xy(x + dx, y + dy, 0), xy(X + dx, Y + dy, 0), xy(X + dx, Y + dy, Z), xy(x + dx, y + dy, z)], [u, 0, U, 0, U, 1, u, 1]); add(inside, [xy(x, y, z), xy(X, Y, Z), xy(X + w[0], Y + w[1], Z), xy(x + w[0], y + w[1], z)], [u, 0, U, 0, U, 1, u, 1]) }
  const [[x0, y0, top]] = c.edge; add(inside, [xy(x0, y0, 0), xy(x0 + w[0], y0 + w[1], 0), xy(x0 + w[0], y0 + w[1], top), xy(x0, y0, top)], [0, 0, corner.fence, 0, corner.fence, 1, 0, 1])
  for (const [from, to, high] of c.doors ?? []) { const [p, q] = [from, to].map(t => [lx + (ax - lx) * t / f - w[0] * 0.07, ly + (ay - ly) * t / f - w[1] * 0.07]); add('gate_corner_door', [xy(...p, 0), xy(...q, 0), xy(...q, high), xy(...p, high)], [0, 0, to - from, 0, to - from, 1, 0, 1]) }
  add('gate_corner_tri', [xy(tx, ty, 0), xy(px, py, 0), xy(px, py, 0.05), xy(tx, ty, tz)], [0, 0, 5, 0, 5, 1, 0, 1])
  if (c.side) {
    const [p, q] = c.side.map(([x, y, z]) => ({ x, y, z })), w = far(p, q), out = { x: (q.y - p.y) / w * corner.fence, y: (p.x - q.x) / w * corner.fence }, turn = out.y * p.y < 0 ? 1 : -1, [r, s] = [p, q].map(({ x, y, z }) => ({ x: x + out.x * turn, y: y + out.y * turn, z })), face = 'gate_corner_side'
    for (const [a, b] of [[p, q], [r, s], [p, r], [q, s]]) { const l = far(a, b); add(face, [xy(a.x, a.y, a.z - 1.6), xy(b.x, b.y, b.z - 1.6), xy(b.x, b.y, b.z), xy(a.x, a.y, a.z)], [0, 0, l, 0, l, 1, 0, 1]) }
    add(face, [p, q, s, r].map(({ x, y, z }) => xy(x, y, z)), [0, 0, w, 0, w, 1, 0, 1])
  }
  cornerFloor(add, c, at, long)
}
const quad = (add, name, points, z) => add(name, points.map(p => xy(p.x, p.y, z)), [0, 0, far(points[0], points[1]), 0, far(points[0], points[1]), 1, 0, 1])
function cornerFloor(add, c, at, long) {
  const [, tier, row, side] = APRON.find(([name]) => name === c.name), { belt, rows } = tiers[tier], r = rows.find(r => r.row === row), last = side === 'a', z = tier === 'E2' ? walkTo('E2').z : r.z, cell = last ? r.cells[0] : r.cells.at(-1), start = last ? cell.a : cell.b
  const inner = last ? r.cells.find(x => x.b - start > 5).b : r.cells.findLast(x => start - x.a > 5).a, A = at(0, c.thick / 2, z), B = at(1, c.thick / 2, z), q = belt.at(start, r.s0 + 0.05), n = Math.ceil(Math.abs(inner - start) / 3), row0 = Array.from({ length: n + 1 }, (_, i) => belt.at(mix(inner, start, i / n), r.s0 + 0.05)), beam = row0.map((_, i) => ({ x: mix(A.x, B.x, i / n), y: mix(A.y, B.y, i / n) }))
  for (let i = 0; i < n; i++) quad(add, 'step_crosswalk', [beam[i], beam[i + 1], row0[i + 1], row0[i]], z)
  const near = tiers[c.name[0] === 'n' ? 'N1' : 'S2'], walk = crosswalks.find(w => w.front === near.name), own = tier === 'E2' ? { s: r.s0, z } : { s: tiers[tier].last.s1, z: crosswalks.find(w => w.front === tier).z }
  const right = near.belt.at(near.first.cells[0].a, near.first.s0).y * c.beam[0][1] > 0, end = r => right ? r.cells[0].a : r.cells.at(-1).b, reachU = near.rows.map(end).reduce((p, q) => right ? Math.min(p, q) : Math.max(p, q)), foot = near.belt.at(reachU, near.first.s0), u2 = reachU, front = near.belt.at(u2, walk.s0), rear = near.belt.at(u2, walk.s0 + 10), wide = tier === 'E1' ? tiers.E1.last.cells.at(-1).b : start, front1 = belt.at(wide, own.s), rear1 = belt.at(wide, own.s + 10)
  const stand = (name, p, q, low, high, high0 = high) => { const w = far(p, q); add(name, [xy(p.x, p.y, low), xy(q.x, q.y, low), xy(q.x, q.y, high), xy(p.x, p.y, high0)], [0, 0, w, 0, w, 1, 0, 1]) }
  stand('gate_corner_side', { x: c.tri[0], y: c.tri[1] }, B, 0, Math.max(z, c.z[0]), c.tri[2]); stand('gate_corner_side', foot, B, near.first.z - 1.5, z, Math.min(z, near.first.z)); stand('step_side', front1, front, z, own.z); if (tier === 'W1') stand('step_side', q, front1, z, own.z); stand('step_side', front, rear, Math.min(own.z, walk.z) - 0.01, Math.max(own.z, walk.z)); stand('step_side', front1, rear1, Math.min(own.z, walk.z) - 0.01, own.z)
  stand('gate_corner_side', foot, front, near.first.z - 1.5, Math.max(z, walk.z) - 0.01, Math.max(z, near.first.z) - 0.01); quad(add, 'step_crosswalk', [B, foot, front, q], z - 0.01); quad(add, 'step_crosswalk', [q, front, front, front1], z - 0.01); quad(add, 'step_crosswalk', [front1, front, rear, rear1], Math.min(own.z, walk.z) - 0.01)
  const up = tiers[walk.back], tip = r => up.belt.at(right ? r.cells[0].a : r.cells.at(-1).b, r === up.last ? r.s1 : r.s0), k = Math.sign(c.beam[0][0]), post = slants[c.name][0]; quad(add, 'step_crosswalk', [near.belt.at(u2, walk.s1), tip(up.first), tip(up.last), rear], walk.z - 0.02); quad(add, 'step_crosswalk', [rear, tip(up.last), { x: endWalls[k > 0 ? 0 : 1].x, y: tip(up.last).y }, post], walk.z - 0.02)
  if (tier !== 'E2') return
  const from = E1.last.cells[0].a, corner = E1.belt.at(from, walkTo('E2').s0), us = [from + 1.5, from - 1, from - 3, from - 6, inner].map(u => belt.at(u, r.s0 + 0.05)); stand('step_side', A, corner, E1.last.z - 1, z); quad(add, 'step_crosswalk', [A, corner, us[0], us[1]], z); for (const [m, n] of pairs(us.slice(1))) quad(add, 'step_crosswalk', [A, A, m, n], z)
}
export function build(add, fine) {
  for (const tier of Object.values(tiers)) steps(add, tier, fine)
  walks(add); rears(add); platformsUp(add, fine); for (const m of mouths) mouth(add, m); door(add); fronts(add, fine); around(add, fine)
}
function door(add) {
  const p = t.player, { box, at, band } = onDeck(add, W1.belt), { from, to, frame, frame_at: s, frame_top: z } = p
  box('gate_player', [from, from + frame], [s, s + 0.3], [0, z]); box('gate_player', [to - frame, to], [s, s + 0.3], [0, z]); box('gate_player', [from + frame, to - frame], [s, s + 0.3], [z - frame, z], []); band('gate_player_edge', [s - 0.01, z - 0.12], [s - 0.01, z], from, to)
  for (const [a, b] of [[from, from + 0.12], [to - 0.12, to]]) band('gate_player_edge', [s - 0.01, 0], [s - 0.01, z - 0.12], a, b)
  const mid = (from + to) / 2, eave = z - frame, { end } = playerCut; for (const u of [from, to]) add('gate_player_roof', [at(u, s + 0.3, eave), at(u, end, eave), at(mid, end, p.roof_top), at(mid, s + 0.3, p.roof_top)], [0, 0, end - s, 0, end - s, 1, 0, 1])
  add('gate_player_roof', [at(from, s + 0.3, eave), at(to, s + 0.3, eave), at(mid, s + 0.3, p.roof_top), at(mid, s + 0.3, p.roof_top)], [0, 0, 3, 0, 1.5, 1, 1.5, 1])
}
