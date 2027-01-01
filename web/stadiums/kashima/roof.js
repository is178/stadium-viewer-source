// 一周する膜の屋根と、骨、柱、照明の骨組み、大型画面。骨の番号 r は、北の中央が 0、東まわりに増えて東の中央が 24、南の中央が 48。西は負。
import { lap, seated, stadium, upperFloor, upperFront } from './geometry.js'
import { aisles, decks, mix, onto, pairs } from './pen.js'
import { parapetAt, parapetTop } from './stands.js'

export const { roof } = stadium.shell
const { arch, rib: bone, beams, masts, truss, screens: boards } = roof, COUNT = 96, upper = decks.upper
export const every = (from, to, step = 1) => Array.from({ length: Math.floor((to - from) / step + 1e-6) + 1 }, (_, i) => from + i * step)
export const read = ([xs, ...lists], k, n = 0) => { const at = Math.min(Math.max(k, xs[0]), xs.at(-1)), i = Math.max(1, xs.findIndex(v => v >= at)); return mix(lists[n][i - 1], lists[n][i], (at - xs[i - 1]) / (xs[i] - xs[i - 1])) }
const wrap = r => r - COUNT * Math.ceil((r - 48) / COUNT)
export const fold = r => { const q = Math.abs(wrap(r)); return q > 24 ? 48 - q : q }
export const blend = (p, q, t) => p.map((v, i) => mix(v, q[i], t))
export const raise = ([x, y, z], up) => [x, y, z + up]

// 骨。at(s, z, 横) は、先から外へ s（m）、右の骨の側へ横（m）の場所。top(s) は、骨の上の縁の高さ。
const spots = every(-47, 48).map(r => {
  const k = fold(r), place = ([x, y, z]) => [Math.abs(r) > 24 ? -x : x, r < 0 ? -y : y, z], tip = place(roof.tips[k]), end = place(roof.ends[k]), long = Math.hypot(end[0] - tip[0], end[1] - tip[1]), way = [0, 1].map(i => (end[i] - tip[i]) / long)
  return { r, k, tip, end, way, long, top: s => mix(tip[2], end[2] + bone.head, s / long), at: (s, z, aside = 0) => [tip[0] + way[0] * s - way[1] * aside, tip[1] + way[1] * s + way[0] * aside, z] }
})
export const ribs = new Map(spots.map(rib => [rib.r, rib])), ribAt = r => ribs.get(wrap(r))
// 骨と骨の間の場所（r は小数でよい）。under は、骨の先からの高さの差、below は、骨の上の縁からの差。
const between = (r, pick) => { const a = Math.floor(r); return a === r ? pick(ribAt(r)) : blend(pick(ribAt(a)), pick(ribAt(a + 1)), r - a) }
export const under = (r, s, dz) => between(r, rib => rib.at(s, rib.tip[2] + dz)), below = (r, s, dz) => between(r, rib => rib.at(s, rib.top(s) + dz))

// 弧。骨 r と r + 1 の、先から s（m）の点を結ぶ線から、上とピッチの側へふくらむ。t は 0〜1。
export function arc(r, [sa, sb], down = 0, lift = 0, push = 0) {
  const a = ribAt(r), b = ribAt(r + 1), p = a.at(sa, a.top(sa) - down), q = b.at(sb, b.top(sb) - down), k = Math.min(a.k, b.k) + 0.5, rise = read(arch.rise, k) + lift, reach = read(arch.reach, k) + push
  const chord = Math.hypot(...q.map((v, i) => v - p[i])), radius = (chord * chord / 4 + rise * rise) / (2 * rise), out = [0, 1].map(i => (a.way[i] + b.way[i]) / 2)
  return t => { const h = Math.sqrt(radius * radius - (chord * (t - 0.5)) ** 2) - radius + rise, on = blend(p, q, t); return [on[0] - out[0] * h / rise * reach, on[1] - out[1] * h / rise * reach, on[2] + h] }
}
export function lip(r) {
  const { foot, sink, crown } = arch.lip, [back, down] = crown[south(r) ? 'south' : 'membrane'], fall = [r, r + 1].reduce((sum, q) => sum + (ribAt(q).top(0) - ribAt(q).top(foot)) / 2, 0)
  return arc(r, [foot, foot], sink, fall + sink - down, foot - back)
}
export const middles = r => { const longs = [ribAt(r).long, ribAt(r + 1).long], n = Math.round(((longs[0] + longs[1]) / 2 - arch.first - arch.last) / arch.gap); return every(0, n).map(i => longs.map(l => mix(arch.first, l - arch.last, i / n))) }
export const nodes = n => every(0, n).map(i => i / n)
export const south = r => fold(r) + fold(r + 1) < 16 && Math.abs(wrap(r + 0.5)) > 24

const rowAt = (u, s) => every(1, 40).findLast(row => upperFront(row) <= s && seated(row, u))
const ways = aisles.filter(way => way.deck === upper), { thick: wallThick } = stadium.shell.stands.parapet
export const near = v => ((v + lap / 2) % lap + lap) % lap - lap / 2
const wall = u => ({ s: parapetAt(u), z: parapetTop(u) })
// 後ろの柱の足もと。骨の外の端から、内へ寄りながら、低い壁の後ろを DEEP（m）下まで通る。先に壁の厚みの真ん中へ着けばそこで止め、壁の上の縁より低い所に足を置く。
const DEEP = 1.6, SUNK = 0.1
function footing(rib, { down, inward }) {
  let room = 0, at
  for (let i = 0; i < 8; i++) { const [x, y] = rib.at(rib.long - room); at = onto(upper, { x, y }); room += at.s - parapetAt(at.u) - wallThick / 2 }
  const fall = rib.end[2] - parapetTop(at.u), drop = Math.max(fall + SUNK, Math.min(fall + DEEP, room * down / inward))
  return rib.at(rib.long - Math.min(room, drop * inward / down), rib.end[2] - drop)
}
export const goalSide = r => fold(r) <= masts.goal_to
export const columns = spots.map(rib => {
  const kind = rib.k <= masts.goal_to ? 'front' : 'short', { top, foot } = masts[kind], head = rib.long - read(top, rib.k), on = onto(upper, { x: rib.at(rib.long - read(foot, rib.k))[0], y: rib.at(rib.long - read(foot, rib.k))[1] })
  const shift = ways.map(({ line }) => near(line(on.s) - on.u)).reduce((a, b) => Math.abs(b) < Math.abs(a) ? b : a), u = on.u + shift, { x, y } = upper.at(u, on.s), side = masts.rear[kind === 'front' ? 'goal' : 'side']
  return { ...rib, kind, u, head: rib.at(head, rib.tip[2] + read(top, rib.k, 1)), foot: [x, y, upperFloor(rowAt(u, on.s)) - 0.05], rear: footing(rib, side), rearThick: side.thick }
})
const columnAt = r => columns[(wrap(r) + 47) % COUNT]
// 骨の番号 r（小数でよい）の後ろの、低い壁の内の面から後ろへ out、壁の上の縁から上へ up の場所。aside は左へ（m）。
export function berth(r, out, up, aside = 0) { const a = Math.floor(r), from = columnAt(a).u, u = upper.aside(from + near(columnAt(a + 1).u - from) * (r - a), 25, aside), { s, z } = wall(u), { x, y } = upper.at(u, s + out); return [x, y, z + up] }
export const stars = columns.filter(({ r, kind }) => kind === 'short' && r % 2 === 0).map(rib => ({ ...rib, node: rib.at(rib.long - read(masts.star.at, rib.k), rib.tip[2] + read(masts.star.at, rib.k, 1)) }))

// 照明の骨組みの断面。level は、上の縁を 0、下の縁を 1 とした高さ、deep は奥への長さ（m）。
export const trussAt = (r, level, deep = 0) => under(r, mix(...truss.s, level) + deep, read(truss.top, fold(r)) - truss.high * level)
export const trussSides = [1, -1], { levels } = truss
const { runs, each, size } = truss.lamps
export const floods = trussSides.flatMap(side => runs.flatMap(([from, to], run) => {
  const count = Math.round((to - from) * each)
  return every(0, count - 1).flatMap(i => ['upper', 'lower'].map((tier, j) => {
    const r = side * mix(from, to, (i + 0.5) / count), at = trussAt(r, levels[tier], 0.25), spread = (i * 0.618 + j * 0.31) % 1
    return { r, at, tier, row: `${side}-${run}`, power: 1, aim: [Math.max(-48, Math.min(48, at[0] * 0.7 + (spread - 0.5) * 30)), -side * (tier === 'upper' ? 4 + 26 * spread : 26 * spread - 22), 0] }
  }))
}))
export const lamps = floods.map(({ at, aim, row, power }) => ({ at, aim, row, power }))

export const through = { membrane: roof.skin.membrane, south: roof.skin.south }

export const light = {
  roof_membrane: 0xe6e2d6, roof_membrane_south: 0xe2e1d8, roof_front_arch: 0xb4b9bb, roof_inner_arches: 0x77756f, roof_rear_ring: 0xaab0b1, roof_ribs: 0x8d8a83, roof_rib_tips: 0xc3c8ca, roof_beam_goal: 0x868580, roof_beam_side: 0x77766f,
  mast_front: 0x9aa09f, mast_rear: 0xa4aaa8, mast_short: 0x8f9695, mast_rear_side: 0xa4aaa8, mast_outer_truss: 0xaab0b1, lamp_truss: 0x4a4e5a, lamp_catwalk: 0x3e424c, lamp_floods: 0x8f9a8e,
  screen_north: 0x17181b, screen_south: 0x17181b, screen_frame: 0x5b6066, screen_sign_north: 0xe9eaea, screen_sign_south: 0xe9eaea
}
export const screens = ['screen_north', 'screen_south']

export function build(add, fine) {
  const quad = (name, a, b, c, e, uv) => add(name, [a, b, c, e].map(([x, y, z]) => ({ x, y, z })), uv)
  const bar = (name, points, wide, high = wide, faces = 'tfbo') => {
    let u = 0
    for (const [p, q] of pairs(points)) {
      const run = [q[0] - p[0], q[1] - p[1]], level = Math.hypot(...run) || 1, out = [-run[1] / level * wide / 2, run[0] / level * wide / 2], v = u + Math.hypot(level, q[2] - p[2]), uv = [u, 0, v, 0, v, 1, u, 1]
      const at = (e, i, j) => [e[0] + i * out[0], e[1] + i * out[1], e[2] + j * high / 2], face = (i, j, i2, j2) => quad(name, at(p, i, j), at(q, i, j), at(q, i2, j2), at(p, i2, j2), uv)
      if (faces.includes('t')) face(-1, 1, 1, 1); if (faces.includes('b')) face(-1, -1, 1, -1); if (faces.includes('f')) face(1, -1, 1, 1); if (faces.includes('o')) face(-1, -1, -1, 1)
      u = v
    }
  }
  const post = (name, p, q, wide, [cx, cy]) => {
    const h = wide / 2, at = (e, i, j) => [e[0] + (i * cx - j * cy) * h, e[1] + (i * cy + j * cx) * h, e[2]], long = Math.hypot(...q.map((v, i) => v - p[i]))
    for (const [i, j, i2, j2] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) quad(name, at(p, i, j), at(p, i2, j2), at(q, i2, j2), at(q, i, j), [0, 0, 1, 0, 1, long, 0, long])
  }

  for (const rib of spots) {
    const { r, long, top, at } = rib, next = ribAt(r + 1), both = f => [f(long), f(next.long)], skin = south(r) ? 'roof_membrane_south' : 'roof_membrane', cuts = fine ? 8 : 6, ts = nodes(cuts), on = (s, down) => ts.map(arc(r, s, down))
    const lines = (fine ? [0, 1 / 3, 2 / 3, 1] : [0, 1]).map(v => both(l => mix(arch.lip.foot, l, v))), curves = lines.map((s, i) => i ? on(s) : ts.map(lip(r)))
    for (const [[p, q], [s0, s1]] of pairs(curves).map((c, i) => [c, [lines[i][0], lines[i + 1][0]]])) for (let i = 0; i < cuts; i++) quad(skin, p[i], p[i + 1], q[i + 1], q[i], [ts[i], s0, ts[i + 1], s0, ts[i + 1], s1, ts[i], s1].map((v, j) => j % 2 ? v : v + r + COUNT))
    const outer = on([0, 0]), inner = curves[0]
    if (fine) {
      bar('roof_front_arch', outer, arch.tube, arch.tube, 'tfb'); bar('roof_front_arch', inner, arch.tube, arch.tube, 'fbo')
      if (!south(r)) for (const s of middles(r)) {
        const keel = on(s, 0.02 + arch.inner), edge = e => on(s.map(v => v + e * arch.inner * 0.6), 0.02)
        for (const e of [-1, 1]) { const side = edge(e); for (let j = 0; j < cuts; j++) quad('roof_inner_arches', side[j], side[j + 1], keel[j + 1], keel[j], [0, 0, 1, 0, 1, 1, 0, 1]) }
      }
      bar('roof_rear_ring', on(both(l => l)), 0.22, 0.22, 'fb')
      quad('roof_rear_ring', ...[[-0.22, -0.22], [0.22, -0.22], [0.22, 0.22], [-0.22, 0.22]].map(([a, z]) => at(long - 0.3, rib.end[2] + z, a)))
    } else for (let i = 0; i < cuts; i++) quad('roof_front_arch', outer[i], outer[i + 1], inner[i + 1], inner[i])
    bar('roof_rear_ring', [rib.end, next.end], 0.2, 0.2, fine ? 'tfbo' : 'fb')
    const cut = fine ? [0, 0.25, 0.8, 1] : [0, 1], half = bone.wide / 2, ends = cut.map(v => { const s = mix(0.25, long - 0.1, v), deep = read(bone.deep, v); return { s, z: top(s), low: top(s) - (fine ? deep : 0.8) } })
    for (const [p, q] of pairs(ends)) {
      for (const e of [-1, 1]) quad('roof_ribs', at(p.s, p.low, e * half), at(q.s, q.low, e * half), at(q.s, q.z, e * half), at(p.s, p.z, e * half), [p.s, 0, q.s, 0, q.s, 1, p.s, 1])
      quad('roof_ribs', at(p.s, p.low, -half), at(q.s, q.low, -half), at(q.s, q.low, half), at(p.s, p.low, half), [p.s, 2, q.s, 2, q.s, 2, p.s, 2])
    }
    if (fine) { const box = (e, s, z) => at(s, top(s) + z, e * 0.25); for (const [a, b, c, e] of [[[-1, -0.1, -0.5], [1, -0.1, -0.5], [1, -0.1, 0.12], [-1, -0.1, 0.12]], [[-1, -0.1, -0.5], [-1, 0.75, -0.5], [-1, 0.75, 0.12], [-1, -0.1, 0.12]], [[1, -0.1, -0.5], [1, 0.75, -0.5], [1, 0.75, 0.12], [1, -0.1, 0.12]], [[-1, -0.1, -0.5], [1, -0.1, -0.5], [1, 0.75, -0.5], [-1, 0.75, -0.5]]]) quad('roof_rib_tips', box(...a), box(...b), box(...c), box(...e))
      for (const e of [-1, 1]) for (const s of [0.05, arch.lip.foot]) { const p = at(s, top(s) - 0.02, e * 0.2), q = at(s, top(s) + 0.05, e * 0.6), low = at(s + 0.1, top(s) - 0.5, e * 0.24); quad('roof_front_arch', p, q, low, low) } }
  }

  for (const { r, k, kind, way, head, foot, rear, rearThick, end, long, top, at } of columns) {
    const next = columns[(r + 48) % COUNT], across = [-way[1], way[0]]
    if (kind === 'front') { post('mast_front', foot, head, masts.front.thick, across); post('mast_rear', rear, end, rearThick, across) }
    else { post('mast_short', foot, raise(head, -masts.short.crown), masts.short.thick, across); post('mast_rear_side', rear, end, rearThick, across) }
    if (kind !== next.kind) continue
    if (kind === 'front') { const { down, high, wide } = beams.goal, line = [[r, long], [next.r, next.long]].map(([q, l]) => { const s = l - read(masts.front.top, fold(q)); return below(q, s, -down - high / 2) }); bar('roof_beam_goal', line, wide, high, fine ? 'tfbo' : 'fb') }
    else {
      const { down, thick, braced } = beams.side, at = middles(r).at(-2), line = [r, next.r].map((q, i) => below(q, at[i], -down)), over = arc(r, at, 0.05), strut = (t, v) => bar('roof_beam_side', [blend(...line, t), over(v)], 0.09, 0.09, 'fbo')
      bar('roof_beam_side', line, thick, thick, fine ? 'tfb' : 'fb')
      if (fine) { strut(0.5, 0.5); if (braced.includes(Math.min(Math.abs(r), Math.abs(next.r)))) for (const [t, v] of [[0.17, 0.09], [0.22, 0.33], [0.46, 0.37], [0.54, 0.63], [0.78, 0.67], [0.83, 0.91]]) strut(t, v) }
    }
  }
  if (fine) for (const { r, node, end } of stars) for (const p of [ribAt(r - 1).end, end, ribAt(r + 1).end]) bar('mast_outer_truss', [node, p], masts.star.thick, masts.star.thick, 'tfbo')

  for (const side of trussSides) {
    const marks = every(truss.from, truss.to).map(r => r * side), line = (level, deep) => marks.map(r => trussAt(r, level, deep)), all = fine ? 'tfbo' : 'fo'
    bar('lamp_truss', line(levels.tube, 0.35), truss.tube, truss.tube, all); bar('lamp_truss', line(levels.floor, 0.1), 0.12, truss.floor, all); bar('lamp_truss', line(levels.foot), 0.12, 0.12, all); bar('lamp_truss', line(levels.foot, truss.deep), 0.18, 0.2, all); bar('lamp_truss', line(0.05, truss.deep), 0.2, 0.3, all)
    for (const [p, q] of pairs(marks)) quad('lamp_catwalk', ...[[p, 0.1], [q, 0.1], [q, truss.deep], [p, truss.deep]].map(([r, deep]) => trussAt(r, levels.floor, deep)))
    if (!fine) bar('lamp_truss', line(levels.rail), 0.1, 0.1, 'fo')
  }
  const [wide, high] = size
  for (const { r, at } of floods) {
    const { way } = ribAt(Math.round(r)), side = [-way[1] * wide / 2, way[0] * wide / 2], tilt = high * 0.35
    quad('lamp_floods', ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([e, j]) => [at[0] + e * side[0] - way[0] * j * tilt / 2, at[1] + e * side[1] - way[1] * j * tilt / 2, at[2] + j * high / 2]))
  }

  const { thick, edge, sill, signs, lit } = boards
  const slab = (name, x, [y0, y1], [z0, z1], deep, faces) => {
    const at = (i, j, k) => [x + i * deep, j ? y1 : y0, k ? z1 : z0]
    for (const [key, a, b, c, e] of [['front', [0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]], ['back', [1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], ['left', [0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], ['right', [0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], ['top', [0, 0, 1], [0, 1, 1], [1, 1, 1], [1, 0, 1]], ['under', [0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]]) if (faces.includes(key)) quad(name, at(...a), at(...b), at(...c), at(...e))
  }
  for (const [name, { x, y: [y0, y1], z: [z0, z1] }] of Object.entries(lit)) {
    const out = Math.sign(x), wide = [y0 - edge, y1 + edge]
    slab('screen_frame', x, wide, [z0, z1 + edge], out * thick, ['front', 'back', 'left', 'right', 'top', 'under']); slab('screen_frame', x - out * 0.1, wide, [z0 - sill[name], z0], out * 0.5, ['front', 'left', 'right', 'top', 'under'])
    const sign = signs[name]; slab(`screen_sign_${name}`, sign.x, sign.y, sign.z, out * 0.12, ['front', 'left', 'right', 'top', 'back'])
  }
  for (const [name, { x, y: [y0, y1], z: [z0, z1] }] of Object.entries(boards.lit)) {
    const out = Math.sign(x), face = x - out * 0.03, [left, right] = out > 0 ? [y0, y1] : [y1, y0]
    quad(`screen_${name}`, [face, left, z0], [face, right, z0], [face, right, z1], [face, left, z1], [0, 0, 1, 0, 1, 1, 0, 1])
  }
}
