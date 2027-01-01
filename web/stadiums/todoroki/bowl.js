import { besideGate, decks, lines, locate, stadium, stretch, upright } from './geometry.js'
import { facets, mix, p3, pairs, pen } from './pen.js'

const { bowl: rim } = stadium.shell, line = lines.bowl, ground = -0.02, { bowl1, bowl2 } = decks
const { wall, walk, low_walls: lowWalls, steps1, end1, concourse, steps2_front: front, walk2, steps2_rear: rear, slope, gates, recess, gaps, cut, box, mouths, columns } = rim, floor = concourse.z
export const holes = bowl2.voids.filter(v => v.stair).map(v => v.w)

export const light = {
  frontwall: 0x78bee8, whitepanel: 0xe6ecea, front_walk: 0xb9b8aa, bowl1_tread: 0xb4b3a6, bowl1_riser: 0x84837a, bowl1_terrace: 0xc4c3b4, bowl1_terrace_riser: 0x8d8c82,
  cornerslope: 0x74b6dd, cornerslope_bare: 0xcbcab9, gate: 0x6cabd0, gate_door: 0x4a86b8, gate_top: 0x8b8a80, cornergap: 0x4d565b, gap_apron: 0x60bbdb, cornergap_wall: 0x55564f, concparapet: 0xa3a296, cornerbox: 0x9fd0ea, cornerbox_dark: 0x1d2226, cornerwall: 0x78bee8, cornerbanner: 0x4a5fb0, cornerbanner_low: 0xf0623c,
  concourse: 0x6f6e67, conccolumn: 0x8f8e84, ceiling: 0x5f5e57, ceiling_rib: 0x4a4740, concbox: 0x3a3d3c, concbox_door: 0x2f6ea8, shop: 0x6b4a2e, shoplamp: 0xf2d27c, understair: 0x6d6a60,
  band2: 0xd8dad2, band2_under: 0x8c8e86, band2_beam: 0xaab2a5, bandsign_white: 0xf0f2f0, bandsign_sky: 0x3f9be0, bandsign_red: 0xd8342c, bandsign_teal: 0x35566b, bandsign_violet: 0x4b3fa0, bandsign_crimson: 0xc4303a, bandsign_black: 0x1c1c1c,
  bowl2_tread: 0x9b9c96, bowl2_riser: 0x74756f, bowl2_walk: 0x9fa19b, bowl2_vom: 0x64a3cf, bowl2_vom_wall: 0x9b9c92, bowl2_vom_dark: 0x23272a, backwall2: 0x9a9a8c, backwall2_out: 0x8b8b7e, bowl2_end_wall: 0x9a9a8c, bowl2_end_cap: 0xeef0ec, bowl2_yellow_box: 0xd5b385
}

export function cells(from, to, { aisles, aisle }, s, gone = []) {
  const cuts = aisles.filter(w => w > from && w < to).map(w => { const half = aisle / 2 / stretch(line, w, s); return [Math.max(from, w - half), Math.min(to, w + half), true] }), out = []
  let at = from
  for (const [a, b, aisle] of [...cuts, ...gone.map(([a, b]) => [a, b, false])].sort((p, q) => p[0] - q[0])) {
    if (a > at + 1e-3) out.push([at, a, false])
    if (aisle) out.push([Math.max(a, at), b, true])
    at = Math.max(at, b)
  }
  if (to > at + 1e-3) out.push([at, to, false])
  return out
}
function climb(start, steps) {
  const list = [start], lumps = []
  let [s, z] = start
  for (const [s1, z1] of steps) { const half = (z1 - z) / 2, m = (s + s1) / 2; if (half * 2 > rim.half_step) { list.push([m, z], [m, z + half], [s1, z + half]); lumps.push([m, s1, z, z + half]) } else list.push([s1, z]); list.push([s1, z1]); [s, z] = [s1, z1] }
  return { legs: pairs(list).filter(([p, q]) => p[0] !== q[0] || p[1] !== q[1]), lumps }
}
const flanks = ({ fin }, name, lumps, a, b) => { for (const [s0, s1, z0, z1] of lumps) for (const w of [a, b]) fin(name, w, [[s0, z0], [s1, z0], [s1, z1], [s0, z1]]) }
const flanksAt = (add, at, name, lumps, edges) => { for (const [s0, s1, z0, z1] of lumps) for (const w of edges) add(name, [at(w(s0), s0, z0), at(w(s1), s1, z0), at(w(s1), s1, z1), at(w(s0), s0, z1)], [s0, 0, s1, 0, s1, 1, s0, 1]) }

const south = s => { const { from, radius } = lines.bowl[3]; return from + radius * Math.acos(Math.min(1, cut.y / (radius - lines.bowl.inset + s))) }, [[inA], [inB, inS], [inC], [inD]] = recess.line
export const edgeOf = w => gates.straight.some(i => gates.w[i].includes(w)) ? s => upright(w, Math.max(s, 0)) : () => w
function limits([from, to]) {
  const [a, b] = [from, to].map(edgeOf)
  if (to === box.w[0]) return s => [a(s), s < 1.4 ? cut.walk_to : Math.min(to, south(s))]
  if (to === gates.w[3][0]) return s => [from, s < inS ? mix(inA, inB, Math.max(s, 0) / inS) : to]
  if (from === gates.w[3][1]) return s => [s < inS ? mix(inD, inC, Math.max(s, 0) / inS) : from, to]
  return s => [a(s), b(s)]
}
const reach = limit => { const all = Array.from({ length: 15 }, (_, i) => limit(end1 * i / 14)); return [Math.min(...all.map(([a]) => a)), Math.max(...all.map(([, b]) => b))] }
function bays(stand, limit) {
  const [e0, e1] = stand.map(besideGate), seats = s => { const [a, b] = limit(s); return [e0 ? e0(s) : a, e1 ? e1(s) : b] }, stair = within => { const [a, b] = reach(within); return { a, b, aisle: true, within, edges: [s => within(s)[0], s => within(s)[1]] } }
  return [...e0 ? [stair(s => [limit(s)[0], e0(s)])] : [], ...cells(...reach(seats), bowl1, 7.3).map(([a, b, aisle]) => ({ a, b, aisle, within: seats, edges: [() => a, () => b] })), ...e1 ? [stair(s => [e1(s), limit(s)[1]])] : []]
}
function clipped(add, draw, name, [s0, z0], [s1, z1], from, to, limit) {
  const flat = s0 !== s1, [lo0, hi0] = limit(flat ? s0 + 0.02 : s0 - 0.02), [lo1, hi1] = limit(s1 - 0.02), hold = (w, lo, hi) => Math.min(hi, Math.max(lo, w))
  for (const [a, b] of pairs(facets('bowl', from, to))) {
    const [a0, b0, a1, b1] = [hold(a, lo0, hi0), hold(b, lo0, hi0), hold(a, lo1, hi1), hold(b, lo1, hi1)]
    if (b0 - a0 < 1e-3 && b1 - a1 < 1e-3) continue
    add(name, [draw.at(a0, s0, z0), draw.at(b0, s0, z0), draw.at(b1, s1, z1), draw.at(a1, s1, z1)], [draw.run(a0, s0), 0, draw.run(b0, s0), 0, draw.run(b1, s0), 1, draw.run(a1, s0), 1])
  }
}

const nose = s => { const at = steps1.findLastIndex(([v]) => v <= s), [s0, z0] = steps1[Math.max(at, 0)], [s1, z1] = steps1[at + 1] ?? [end1, floor]; return s < s0 ? z0 : mix(z0, z1, (s - s0) / (s1 - s0)) }
const spot = (w, s) => { const { x, y } = pen(null, 'bowl').at(w, s, 0); return [x, y] }
export const slopes = rim.stands1.flatMap(([from, to], i) => [[from, -1, 0], [to, 1, 1]].map(([w, way, end]) => {
  const look = rim.ends1[i][end], south3 = gates.w[3].includes(w), corner = w === box.w[0], straight = gates.straight.some(i => gates.w[i].includes(w)), start = south3 ? inS : straight ? gates.way.from : 0
  const above = s => straight ? gates.way.above[0] + gates.way.above[1] * s : slope.above
  const profile = (corner ? [6.37, 8, cut.steep_to] : [start, ...[1.45, 3.9, 5.5, 7.2, 9.61, ...straight ? [gates.s + 0.1] : [11.5, end1]].filter(s => s > start)]).map(s => [...spot(edgeOf(w)(s), s), Math.max(nose(s) + above(s), s < 0.1 ? wall.top : 0, south3 && s === start ? recess.top : 0)])
  if (corner) { const s0 = 1.3, a = spot(south(s0), s0); profile.forEach(p => { p[2] += cut.above - slope.above }); profile.unshift([...a, nose(s0) + cut.above]); profile.at(-1)[2] = box.z[1] }
  const mid = edgeOf(w)(5), out = spot(mid + way, 5), [px, py] = spot(mid, 5), away = [out[0] - px, out[1] - py]
  return { w, look, corner, straight, profile, away }
}))
function ridge(add, name, { profile, away, straight }, thick) {
  const top = straight ? 'whitepanel' : name
  const side = ([x0, y0], [x1, y1]) => { const l = Math.hypot(x1 - x0, y1 - y0), n = [-(y1 - y0) / l * thick, (x1 - x0) / l * thick]; return n[0] * away[0] + n[1] * away[1] > 0 ? n : n.map(v => -v) }
  let u = 0
  const turn = pairs(profile).map(([p, q]) => side(p, q)), off = profile.map((_, i) => turn[Math.min(i, turn.length - 1)])
  pairs(profile).forEach(([p, q], i) => {
    const v = u + Math.hypot(q[0] - p[0], q[1] - p[1]), at = (e, k, z, o) => p3(e[0] + off[o][0] * k, e[1] + off[o][1] * k, z), uv = [u, 0, v, 0, v, 1, u, 1]
    for (const k of [0, 1]) add(name, [at(p, k, ground, i), at(q, k, ground, i + 1), at(q, k, q[2], i + 1), at(p, k, p[2], i)], uv)
    add(top, [at(p, 0, p[2], i), at(q, 0, q[2], i + 1), at(q, 1, q[2], i + 1), at(p, 1, p[2], i)], uv); u = v
    if (!i) add(name, [at(p, 0, ground, 0), at(p, 1, ground, 0), at(p, 1, p[2], 0), at(p, 0, p[2], 0)], [0, 0, thick, 0, thick, 1, 0, 1])
  })
}

const crown = [[wall.s[0], wall.top], [wall.s[1], wall.top]]
function facade({ band }, low, from, to) { band('frontwall', [wall.s[0], ground], crown[0], from, to); band('whitepanel', ...crown, from, to); band('frontwall', crown[1], [wall.s[1], low], from, to) }

function lower(add, draw, fine) {
  const { band, at } = draw
  for (const stand of rim.stands1) {
    const [from, to] = stand, limit = limits(stand), terrace = to <= gaps.w[0][0] || from >= gaps.w[1][1], tread = terrace ? 'bowl1_terrace' : 'bowl1_tread', riser = terrace ? 'bowl1_terrace_riser' : 'bowl1_riser'
    const [lo, hi] = reach(limit), ends = to === box.w[0] ? [edgeOf(from)(0), cut.front_from] : to === gates.w[3][0] ? [from, inA] : from === gates.w[3][1] ? [inD, to] : stand.map(w => edgeOf(w)(0))
    facade(draw, walk.z, ...ends)
    clipped(add, draw, 'front_walk', [walk.s[0], walk.z], [walk.s[1] + 0.06, walk.z], lo, hi, limit)
    for (const { a, b, aisle, within, edges } of fine ? bays(stand, limit) : [{ a: lo, b: hi, within: limit }]) {
      if (aisle) { const { legs, lumps } = climb([walk.s[1], walk.z], [...steps1, [end1, floor]]); for (const [p, q] of legs) clipped(add, draw, 'bowl1_aisle', p, q, a, b, within); flanksAt(add, at, 'bowl1_aisle', lumps.filter(([s]) => limit(s)[0] <= edges[0](s) + 1e-6 && limit(s)[1] >= edges[1](s) - 1e-6), edges); continue }
      steps1.forEach(([s, z], i) => { clipped(add, draw, riser, [s, i ? steps1[i - 1][1] : walk.z], [s, z], a, b, within); clipped(add, draw, tread, [s, z], [steps1[i + 1]?.[0] ?? end1, z], a, b, within) })
      band(riser, [end1, steps1.at(-1)[1]], [end1, floor], Math.max(a, within(end1)[0]), Math.min(b, within(end1)[1]))
    }
  }
  for (const i of gates.straight) facade(draw, ground, ...gates.w[i].map(w => edgeOf(w)(0)))
  for (const part of slopes) ridge(add, part.look === 'blue' ? 'cornerslope' : 'cornerslope_bare', part, slope.thick)
  const [low, high] = [wall.top, recess.top], thick = wall.s[1]
  for (const [name, a, b, za, zb] of [['whitepanel', [inA, 0], [inB, inS], low, high], ['frontwall', [inB, inS], [gates.w[3][0], inS], high, high], ['frontwall', [gates.w[3][1], inS], [inC, inS], high, high], ['frontwall', [inC, inS], [inD, 0], high, low]]) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), put = (k, z, d) => at(mix(a[0], b[0], k), mix(a[1], b[1], k) + d, z), uv = [0, 0, long, 0, long, 1, 0, 1]
    add(name, [put(0, ground, 0), put(1, ground, 0), put(1, zb, 0), put(0, za, 0)], uv); add('frontwall', [put(0, za, 0), put(1, zb, 0), put(1, zb, thick), put(0, za, thick)], uv); add('frontwall', [put(0, walk.z, thick), put(1, walk.z, thick), put(1, zb, thick), put(0, za, thick)], uv)
  }
  const start = at(cut.front_from, 0, 0), y = cut.front_y, x = cut.front_to_x, t = wall.s[1], long = start.x - x, run = [0, 0, long, 0, long, 1, 0, 1], turn = at(cut.walk_to, 1.3, 0)
  const plate = (name, z0, z1, [xa, ya], [xb, yb]) => add(name, [p3(xa, ya, z0), p3(xb, yb, z0), p3(xb, yb, z1), p3(xa, ya, z1)], run)
  plate('frontwall', ground, wall.top, [start.x, y], [x, y]); plate('frontwall', walk.z, wall.top, [start.x, y + t], [x, y + t]); plate('frontwall', ground, wall.top, [x, y], [x, cut.y]); plate('frontwall', walk.z, wall.top, [x + t, y], [x + t, cut.y])
  add('frontwall', [p3(start.x, y, wall.top), p3(x, y, wall.top), p3(x, y + t, wall.top), p3(start.x, y + t, wall.top)], run); add('frontwall', [p3(x, y, wall.top), p3(x + t, y, wall.top), p3(x + t, cut.y, wall.top), p3(x, cut.y, wall.top)], run)
  add('front_walk', [p3(turn.x + 0.4, y + 0.02, walk.z), p3(x, y, walk.z), p3(x, cut.y + 0.02, walk.z), p3(turn.x + 0.4, cut.y + 0.02, walk.z)], run)
}

function mouthsBelow(add, draw) {
  const { strip, band, fin, box: chest } = draw
  for (const [a, b] of [...gates.w, ...gaps.w]) {
    const limit = s => [edgeOf(a)(s), edgeOf(b)(s)], paved = gates.straight.some(i => gates.w[i][0] === a), [z0, z1] = gates.way.z
    if (paved) clipped(add, draw, 'front_walk', [wall.s[1], z0], [gates.s, z1], ...reach(limit), limit); else clipped(add, draw, 'gap_apron', [0, 0.005], [gaps.s[0] + 0.3, 0.005], ...reach(limit), limit)
  }
  for (const [a, b] of gates.w) {
    band('gate_door', [gates.s, ground], [gates.s, gates.door_top], a, b); band('gate', [gates.s, gates.door_top], [gates.s, gates.top], a, b); if (gates.straight.every(i => gates.w[i][0] !== a)) { strip('gate_top', [[gates.s, gates.top], [end1, gates.top], [end1, floor]], a, b); continue }
    const limit = s => [edgeOf(a)(s), edgeOf(b)(s)], up = steps1.filter(([s]) => s > gates.s), base = steps1[steps1.length - up.length - 1][1], back = gates.s + 0.15, put = (name, p, q) => clipped(add, draw, name, p, q, ...reach(limit), limit)
    put('gate_top', [gates.s, gates.top], [back, gates.top]); put('gate_top', [back, base], [back, gates.top]); put('bowl1_tread', [back, base], [up[0][0], base])
    up.forEach(([s, z], i) => { put('bowl1_riser', [s, i ? up[i - 1][1] : base], [s, z]); put('bowl1_tread', [s, z], [up[i + 1]?.[0] ?? end1, z]) }); put('bowl1_riser', [end1, up.at(-1)[1]], [end1, floor])
  }
  const { s: [s0, s1], slab_bottom: under } = gaps
  for (const [a, b] of gaps.w) {
    band('cornergap', [s0, 0.015], [s1, 0.015], a, b); band('ceiling', [end1, under], [concourse.s[1], under], a, b); band('cornergap_wall', [concourse.s[1], under], [concourse.s[1], floor], a, b)
    for (const w of [a, b]) fin('cornergap_wall', w, [[end1, ground], [gaps.shut, ground], [gaps.shut, floor], [end1, floor]])
    band('cornerbox_dark', [gaps.shut, ground], [gaps.shut, under], a, b)
  }
  for (const [a, b] of gaps.parapet) strip('concparapet', [[end1, under], [end1, concourse.rail_top], [end1 + 0.15, concourse.rail_top], [end1 + 0.15, floor]], a, b)
  band('concparapet', [end1, under], [end1, floor], gaps.w[1][0], gaps.parapet[1][0])
  const { w: [w0, w1], s: [b0, b1], z: [z0, z1], wall_to: post, pillar } = box
  chest('cornerbox', [w0, w1], [b0, b1], [z0, z1], ['back', 'right', 'top']); band('gate_top', [b0, z1], [b1, z1], w0, w1); band('cornerbox', [b0, ground], [b0, z0], w0, post); chest('cornerbox', pillar, [b0, b0 + 0.6], [ground, z0], ['top', 'bottom']); band('cornerbox_dark', [b1 - 0.1, ground], [b1 - 0.1, under], w0, w1); fin('cornerbox_dark', post, [[b0, ground], [b1, ground], [b1, z0], [b0, z0]])
  band('concparapet', [end1, z1], [end1, under], w0, w1)
  for (const [a, b] of lowWalls) { strip('cornerwall', [[0, ground], [0, wall.top], [wall.s[1], wall.top], [wall.s[1], ground]], a, b); for (const w of [a, b]) fin('cornerwall', w, [[0, ground], [wall.s[1], ground], [wall.s[1], wall.top], [0, wall.top]]) }
  const { s: [hang, foot], z: [zTop, zLow], seam, w: cloths } = rim.drapes, k = seam, mid = [mix(hang, foot, k), mix(zTop, zLow, k)]
  for (const [a, b] of cloths) { const quad = (name, [sa, za], [sb, zb]) => add(name, [draw.at(a, sa, za), draw.at(b, sa, za), draw.at(b, sb, zb), draw.at(a, sb, zb)], [0, 0, b - a, 0, b - a, 1, 0, 1]); quad('cornerbanner', mid, [hang, zTop]); quad('cornerbanner_low', [foot, zLow], mid) }
}

const rest = (from, to, gone) => { const out = []; let at = from; for (const [a, b] of gone) { if (a > at) out.push([at, a]); at = Math.max(at, b) } if (to > at) out.push([at, to]); return out }

function middle(add, draw, fine) {
  const { band, strip, fin, box: chest } = draw, [from, to] = rim.ends2, { s: [c0, c1], box: { s: [x0, x1], top } } = concourse, { rib, hanger, front: beamA, rear: beamB } = rim.beams2, { beam } = rim.front2, soffit = rim.soffit
  band('concourse', [c0, floor], [c1, floor], from, to)
  const roof = s => { const i = Math.max(1, soffit.findIndex(([v]) => v >= s)), [p, q] = [soffit[i - 1], soffit[i]]; return mix(p[1], q[1], (s - p[0]) / (q[0] - p[0])) }, well = [15.7, mouths.landing.s[1]]
  for (const [a, b] of rest(from, to, rim.box_gaps)) { strip('concbox', [[x0, floor], [x0, top], [x1, top], [x1, roof(x1)]], a, b); for (const w of [a, b]) if (w !== from && w !== to) fin('concbox', w, [[x0, floor], [x1, floor], [x1, top], [x0, top]]) }
  const { w: doors, width, height } = rim.doors, { stalls, lamps, bright } = rim.shops, pane = (name, [a, b], [low, high], uv) => add(name, [[a, low], [b, low], [b, high], [a, high]].map(([v, z]) => draw.at(v, x0 - 0.04, floor + z)), uv)
  for (const w of doors) band('concbox_door', [x0 - 0.03, floor], [x0 - 0.03, floor + height], w - width / 2, w + width / 2)
  for (const { w: [a, b], z } of stalls) pane('shop', [a, b], z, [0, 0, b - a, 0, b - a, 1, 0, 1])
  for (const [w, z, wide, tall] of lamps) pane('shoplamp', [w - wide / 2, w + wide / 2], [z - tall / 2, z + tall / 2], [bright, 0, bright, 0, bright, 1, bright, 1])
  const line2 = [...soffit.filter(([s]) => s < well[0]), [well[0], roof(well[0])], ...soffit.filter(([s]) => s > well[0] && s < well[1]), [well[1], roof(well[1])], ...soffit.filter(([s]) => s > well[1])]
  for (const [p, q] of pairs(line2)) { const open = p[0] >= well[0] && q[0] <= well[1]; for (const [a, b] of open ? rest(from, to, holes) : [[from, to]]) band('ceiling', p, q, a, b) }
  strip('ceiling_rib', [[beamA.s[0], 7.82], [beamA.s[0], beamA.bottom], [beamA.s[1], beamA.bottom], [beamA.s[1], 7.85]], from, to)
  if (fine) strip('ceiling_rib', [[beamB.s[0], 11.4], [beamB.s[0], beamB.bottom], [beamB.s[1], beamB.bottom], [beamB.s[1], rim.back.outer_bottom[1]]], from, to)
  const sill = beam.s[1], behind = i => { const ends = [columns.w[i - 1], columns.w[i + 1]]; if (i % 2 === 0 || ends.includes(undefined)) return sill; const [p, q] = ends.map(w => draw.at(w, sill, 0)); return locate(line, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }).s }
  columns.w.forEach((w, i) => {
    const deep = i % 2 === 0, { width } = deep ? rib : hanger, half = width / 2, from = behind(i), path = deep ? rib.line : hanger.line.map(([s, z]) => [from + s, z]), base = gaps.w.some(([a, b]) => w > a && w < b) ? ground : floor
    if (deep) { chest('conccolumn', [w - columns.front_width / 2, w + columns.front_width / 2], [columns.front_s - 0.27, columns.front_s + 0.27], [base, 6.4], ['top', 'bottom']); chest('conccolumn', [w - columns.width / 2, w + columns.width / 2], [columns.s - columns.width / 2, columns.s + columns.width / 2], [base, 11.2], ['top', 'bottom']) }
    if (!deep && !fine) return
    const inHole = holes.some(([a, b]) => w > a - half && w < b + half)
    for (const [p, q] of pairs(path)) { if (inHole && q[0] > well[0]) continue; band('ceiling_rib', p, q, w - half, w + half); if (fine) for (const v of [w - half, w + half]) fin('ceiling_rib', v, [p, q, [q[0], roof(q[0])], [p[0], roof(p[0])]]) }
    if (!fine) return
    const [wide, long, low] = deep ? [rib.head.half, rib.head.deep, beam.bottom - 0.005] : [hanger.seat.width / 2, hanger.seat.deep, hanger.seat.z]
    chest('ceiling_rib', [w - wide, w + wide], [from - 0.1, from + long], [low, roof(from + long)], ['top', 'front'])
  })
}

function edge(add, fine) {
  const { strip, band } = pen(add, 'bowl', 2), [from, to] = rim.ends2, { tip, beam: { s: [b0, b1], bottom } } = rim.front2, { lip, ledge } = rim.edge2, sole = tip[1], [s1, z1] = [front[0][0] + 0.2, front[0][1] - 0.004]
  strip('band2_beam', [[b1, sole], [b1, bottom], [b0, bottom], [b0, sole]], from, to); band('band2_under', [b0, sole], tip, from, to); band('band2', tip, lip, from, to); if (fine) strip('band2_ledge', [lip, [ledge, lip[1]], [ledge, z1], [s1, z1]], from, to); else band('band2_under', lip, [s1, z1], from, to)
  const { s, z: [low, high], items } = rim.signs
  for (const [a, b, tone] of items) { band('bandsign_' + tone, [s - 0.05, low], [s - 0.05, high], a, b); band('bandsign_' + tone, [s - 0.05, high], [b0, high], a, b) }
}

function upper(add, draw, fine) {
  const { band, strip, fin } = draw, [from, to] = rim.ends2, back = rim.back, [walkA, walkB] = walk2.s, row = mouths.wall.s
  const stairs = (steps, low, end, a, b) => steps.forEach(([s, z], i) => { if (low !== null || i) band('bowl2_riser', [s, i ? steps[i - 1][1] : low], [s, z], a, b); band('bowl2_tread', [s, z], [steps[i + 1]?.[0] ?? end, z], a, b) })
  const passage = ({ legs, lumps }, a, b) => { for (const [p, q] of legs) band('bowl2_aisle', p, q, a, b); flanks(draw, 'bowl2_aisle', lumps, a, b) }
  for (const [a, b, aisle] of fine ? cells(from, to, bowl2, 12) : [[from, to]]) {
    if (aisle) { passage(climb(front[0], [...front.slice(1), [walkA, walk2.z]]), a, b); continue }
    stairs(front, null, walkA, a, b); band('bowl2_riser', [walkA, front.at(-1)[1]], [walkA, walk2.z], a, b)
  }
  band('bowl2_walk', [walkA, walk2.z], [walkB, walk2.z], from, to)
  const near = rear.filter(([s]) => s < row), far = rear.filter(([s]) => s >= row)
  for (const [a, b, aisle] of fine ? cells(from, to, bowl2, 17, holes) : rest(from, to, holes).map(v => [...v, false])) {
    if (!aisle) { stairs(near, walk2.z, row, a, b); band('bowl2_riser', [row, near.at(-1)[1]], far[0], a, b) }
  }
  for (const [a, b, aisle] of fine ? cells(from, to, bowl2, 21) : [[from, to, false]]) {
    if (aisle) { const way = climb([walkB - 0.6, walk2.z], rear); passage({ legs: [...way.legs.slice(1), [rear.at(-1), [back.s, rear.at(-1)[1]]]], lumps: way.lumps }, a, b) } else stairs(far, null, back.s, a, b)
  }
  const [foot, crown] = back.fin
  strip('backwall2', [[back.s, rear.at(-1)[1]], foot, crown, [crown[0] + 0.18, crown[1]]], from, to); band('backwall2_out', back.outer_bottom, [crown[0] + 0.18, crown[1]], from, to)
  const { top, cap, thick } = rim.end_wall, sole = s => s < 10.33 ? 5.43 : s < 14.64 ? 6.4 : Math.min(7.8 + (s - 15.7) * 0.5, 11)
  for (const [w, way] of [[from, -1], [to, 1]]) {
    const cuts = [top[0], top[1], ...[12.5, 15.65, 18.13, 21, 24.2].map(s => [s, mix(top[1][1], top[2][1], (s - top[1][0]) / (top[2][0] - top[1][0]))]), top[3]]
    for (const [[s0, z0], [s1, z1]] of pairs(cuts)) {
      for (const v of [w, w + way * thick]) { fin('bowl2_end_wall', v, [[s0, sole(s0)], [s1, sole(s1)], [s1, z1 - cap], [s0, z0 - cap]]); fin('bowl2_end_cap', v + (v === w ? -way : way) * 0.02, [[s0, z0 - cap], [s1, z1 - cap], [s1, z1], [s0, z0]]) }
      band('bowl2_end_cap', [s0, z0], [s1, z1], Math.min(w, w + way * thick), Math.max(w, w + way * thick))
    }
    band('bowl2_end_wall', [top[0][0], sole(top[0][0])], top[0], Math.min(w, w + way * thick), Math.max(w, w + way * thick))
  }
  const { w: spots, s, width, top: high } = rim.yellow
  for (const w of spots) {
    const [w0, w1] = [w - width / 2, w + width / 2], base = rear.at(-1)[1], bend = 0.18
    band('bowl2_yellow_box', [s[0], base], [s[0], high - bend], w0, w1); band('bowl2_yellow_box', [s[0], high - bend], [s[0], high], w0 + bend, w1 - bend); band('bowl2_yellow_box', [s[0], high], [s[1], high], w0 + bend, w1 - bend)
    for (const [a, b] of [[w0, w0 + bend], [w1, w1 - bend]]) { fin('bowl2_yellow_box', a, [[s[0], base], [s[1], base], [s[1], high - bend], [s[0], high - bend]]); const { at } = draw; add('bowl2_yellow_box', [at(a, s[0], high - bend), at(a, s[1], high - bend), at(b, s[1], high), at(b, s[0], high)]); add('bowl2_yellow_box', [at(a, s[0], high - bend), at(b, s[0], high - bend), at(b, s[0], high), at(b, s[0], high)]) }
  }
}

function wells(add, draw, fine) {
  const { band, strip, fin, at } = draw, { wall: { s: row, thick, side_top: [[s0, z0], [s1, z1]] }, board, landing, flight } = mouths, [near, far] = landing.s, [zLow, zHigh] = board.z
  for (const [a, b] of holes) {
    for (const [w, way] of [[a, 1], [b, -1]]) {
      const in2 = w + way * thick, wide = [Math.min(w, in2), Math.max(w, in2)]
      for (const v of [w, in2]) { fin('bowl2_vom_wall', v, [[s0, 7.2], [s1, 7.2], [s1, z1], [s0, z0]]); fin('bowl2_vom_dark', v, [[s1, 7.2], [far, 7.2], [far, 9.8], [s1, 9.8]]) }
      band('bowl2_vom_wall', [s0, z0], [s1, z1], ...wide); band('bowl2_vom_wall', [s0, 7.2], [s0, z0], ...wide)
    }
    const [l, r] = [a + thick, b - thick], quad = (name, s, list) => add(name, list.map(([k, h]) => at(mix(l, r, k), s, mix(zLow, zHigh, h))), list.flatMap(([k, h]) => [k * (r - l), h])), [cx, cz] = board.cut
    band('bowl2_vom_dark', [row, 9.0], [row, zHigh], a, b); strip('bowl2_vom_wall', [[row, zHigh], [row + 0.15, zHigh], [row + 0.15, rear[3][1]]], a, b)
    quad('bowl2_vom', row - 0.03, [[0, 0], [1 - cx, 0], [1, cz], [0, 1 - cz]]); quad('bowl2_vom', row - 0.03, [[0, 1 - cz], [1, cz], [1, 1], [cx, 1]])
    const n = 6, tread = (near - s0) / n, drop = (walk2.z - landing.z) / n, down = []
    for (let i = 0; i <= n; i++) down.push([s0 + i * tread, walk2.z - i * drop], ...(i < n ? [[s0 + i * tread, walk2.z - (i + 1) * drop]] : []))
    strip('bowl2_vom_dark', down, a, b); band('bowl2_vom_dark', [near, landing.z], [far, landing.z], a, b); band('bowl2_vom_dark', [far, landing.z - 0.3], [far, 9.8], a, b); strip('understair', [[s0, 7.86], [near, 7.2], [far, 7.2]], a, b)
    const mid = (a + b) / 2, { slope: k, half: [h0, h1], thick: deep, s: [f0, f1] } = flight, steps = fine ? 20 : 1, top = h => landing.z - k * h
    for (const way of [-1, 1]) {
      const w = h => mid + way * h, face = (name, s, h, g, [za, zb], [zc, zd]) => add(name, [at(w(h), s, za), at(w(g), s, zb), at(w(g), s, zd), at(w(h), s, zc)], [h, 0, g, 0, g, 1, h, 1])
      for (let i = 0; i < steps; i++) {
        const [h, g] = [i, i + 1].map(v => mix(h0, h1, v / steps)), z = top(h)
        for (const s of [f0, f1]) face('understair', s, h, g, [top(h) - deep, top(g) - deep], [z, fine ? z : top(g)])
        add('bowl2_vom_dark', [at(w(h), f0, z), at(w(g), f0, fine ? z : top(g)), at(w(g), f1, fine ? z : top(g)), at(w(h), f1, z)])
        if (fine) add('understair', [at(w(g), f0, z), at(w(g), f1, z), at(w(g), f1, top(g)), at(w(g), f0, top(g))])
      }
      add('understair', [at(w(h0), f0, top(h0) - deep), at(w(h1), f0, top(h1) - deep), at(w(h1), f1, top(h1) - deep), at(w(h0), f1, top(h0) - deep)])
      if (fine) for (const s of [f0 - 0.02, f1 + 0.02]) face('understair_edge', s, h0, h1, [top(h0) - deep, top(h1) - deep], [top(h0) - deep + 0.09, top(h1) - deep + 0.09])
    }
  }
}

export function build(add, fine) {
  const draw = pen(add, 'bowl')
  lower(add, draw, fine); mouthsBelow(add, draw); middle(add, draw, fine); edge(add, fine); upper(add, draw, fine); wells(add, draw, fine)
}
