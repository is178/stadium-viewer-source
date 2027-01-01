import { stadium } from './geometry.js'
import { block, flat, mix, p3, pairs } from './pen.js'

const { roof } = stadium.shell, { edge, wing, keel, south_keel: rear, south_ribs: ribs, north_ribs: beams, north_wall: wall, struts_north: props, screens: boards, walks, canopy } = roof
const sides = [-1, 1], range = (n, make = i => i) => Array.from({ length: n }, (_, i) => make(i)), sum = (p, q, k) => p.map((v, i) => mix(v, q[i], k))
const lerp = (line, x) => { const i = Math.max(1, Math.min(line.length - 1, line.findIndex(([v]) => v >= x) < 0 ? line.length : line.findIndex(([v]) => v >= x))), [p, q] = [line[i - 1], line[i]]; return mix(p[1], q[1], Math.max(0, Math.min(1, (x - p[0]) / (q[0] - p[0])))) }
const smooth = line => x => {
  const i = Math.max(0, Math.min(line.length - 2, line.findLastIndex(([v]) => v <= x))), slope = k => k <= 0 || k >= line.length - 1 ? 0 : (line[k + 1][1] - line[k - 1][1]) / (line[k + 1][0] - line[k - 1][0]), [[a, p], [b, q]] = [line[i], line[i + 1]], w = b - a, t = (x - a) / w
  const end = (q - p) / w, m = i ? slope(i) : 1.5 * end - slope(1) / 2, n = i < line.length - 2 ? slope(i + 1) : 1.5 * end - slope(i) / 2
  return p * (1 + 2 * t) * (1 - t) ** 2 + m * w * t * (1 - t) ** 2 + q * t * t * (3 - 2 * t) + n * w * t * t * (t - 1)
}
const [southX, northX] = edge.x, rimLong = smooth(edge.z), chordAt = smooth(keel.chord), rimY = x => lerp(edge.y, x), outerY = x => x > northX ? x > wall.corner_x ? wall.until : wall.side : lerp(roof.outer.line, x), tilt = y => roof.drop * Math.max(0, Math.abs(y) - roof.drop_from)
const bend = roof.south.line, drop = (x, y) => tilt(y) * Math.max(0, Math.min(1, (x - bend[3][0]) / (bend[5][0] - bend[3][0])))
const kink = roof.drop_from
const crown = x => x <= southX ? lerp(roof.south.line, x) : x >= northX ? lerp(roof.north.line, x) : rimLong(x) + edge.deck
// 屋根の下の面の高さ。
export const deckAt = (x, y) => crown(x) - drop(x, y)

// 日かげの計算に使う。屋根が (x, y) を覆うなら、その高さ。覆わなければ null。through は、日を通す割合（骨の影は別）。
export function cover(x, y) {
  const q = Math.abs(y); if (x < roof.south.line[0][0] || x > roof.outer_north) return null
  const inside = x > southX && x < northX && q < rimY(x); if (inside || q > outerY(x)) return null
  return { z: deckAt(x, y), through: x > canopy.x[0] && x < canopy.x[1] && q < canopy.y ? canopy.through : 0 }
}
// 庇の影の、縞の元。骨（x の向き、y = step × k）と桁（y の向き、x の並び）の太さ。
export const canopyBars = { ribs: { step: ribs.step, width: 0.3 }, purlins: { x: range(6, i => mix(...canopy.x, (i + 0.5) / 6)), width: 0.15 }, gutters: { step: ribs.step * 2, width: 0.4 } }

export const light = {
  roof_wing_deck: 0x8f928d, roof_wing_edge: 0xe4e8ea, roof_wing_rafter: 0xb9bcb8, roof_wing_purlin: 0xb9bcb8, roof_rear_girder: 0xb9bcb8, roof_rear_edge: 0xb4b8b6, roof_keel: 0xd3d6d4, roof_strut: 0xd3d6d4, roof_rear_column: 0xd6d6d4, roof_keel_box: 0xc9cbc4, roof_corner_trim: 0xc6cac9,
  mast_south: 0xcdd3d6, mast_south_head: 0xc6cbcd, mast_north: 0xd3d8da, roof_corner_wall: 0x7f8b94, roof_north_wall: 0xa9b0b3, roof_north_deck: 0x969a92, roof_north_edge: 0xe4e8ea, roof_north_rafter: 0xbfc2bd, roof_north_purlin: 0xb5b8b2, roof_north_strut: 0xd3d8da,
  roof_south_canopy: 0xe3edf3, roof_south_edge: 0xeef2f4, roof_south_rafter: 0xd8dde4, roof_south_purlin: 0xd2d9e0, roof_south_gutter: 0x8f9aa2, roof_south_keel: 0xdfe3e6, roof_south_string: 0xe8ecee, roof_south_wall: 0x9aa3a8, roof_south_rib: 0xb9c0c4, roof_south_girt: 0xb4bbbf,
  screen_north: 0x15181f, screen_south: 0x15181f, screen_clock: 0x1f3a63, screen_north_frame: 0x7d858a, screen_south_frame: 0x7d858a, screen_back: 0x2b2f33, screen_north_floor: 0x7d858a, lamp_face: 0xe9ead8, roof_speaker_wing: 0x202327, roof_speaker_north: 0x202327, roof_speaker_south: 0x202327
}
export const screens = ['screen_north', 'screen_south']
export const clear = ['roof_south_canopy']

const lamp = (row, at, aim, power = 1) => ({ at, aim, row, power })
const { lamps: rows } = roof
const pairsOf = ({ first, step, pair, count }, make) => range(count, i => i).flatMap(i => [0, 1].map(k => make(first - step * i - pair * k, i, k)))
const frontLamps = sides.flatMap(s => pairsOf(rows.front, (x, i, k) => lamp(`front_${s}`, [x, s * rows.front.y, rimLong(x) - rows.front.down], k ? [x * 0.7 + (i % 3 - 1) * 14, s * -12, 0] : [x * 0.95, s * 14, 0])))
const keelLamps = sides.flatMap(s => pairsOf(rows.keel, (x, i, k) => lamp(`keel_${s}`, [x, s * (keel.y - 0.6), chordAt(x) + rows.keel.up], k ? [x * 0.95, s * 4, 0] : [x * 0.6 + (i % 3 - 1) * 16, s * -20, 0])))
const cluster = (name, s, { line: [a, b], z, rows: counts, tall }, aim) => counts.flatMap((n, k) => range(n, i => { const most = Math.max(...counts), [x, y] = sum(a, b, (i + 0.5 + (most - n) / 2) / most); return lamp(`${name}_${s}`, [x, s * y, z + tall * (counts.length - 1 - k)], aim(i, k, s)) }))
export const lamps = [...frontLamps, ...keelLamps, ...sides.flatMap(s => [...cluster('south', s, rows.south, (i, k) => [-30 + i * 12, s * (16 - k * 14), 0]), ...cluster('north', s, rows.north, (i, k) => [32 - i * 13, s * (14 - k * 13), 0])])]

const rafterX = range(wing.count, k => wing.first - wing.step * k), deepAt = y => lerp(wing.deep, Math.abs(y)), firstY = x => x < southX ? canopy.y : rimY(x) + 0.3
export const girderY = x => outerY(x) - lerp(wing.girder_in, x)
export const columns = rafterX.filter((_, k) => k % wing.column_every === 0).flatMap(x => sides.map(s => { const y = girderY(x), top = deckAt(x, y) - 0.55; return { x, foot: [x, s * (y - lerp(wing.lean, x) * (top - wing.column_low)), wing.column_low], top: [x, s * y, top] } }))
const nodes = rafterX.filter(x => x < 58 && x > -76), low = (x, y) => [x, y, chordAt(x) + 0.12], high = (x, y) => [x, y, Math.max(chordAt(x) + 0.35, deckAt(x, y) - 0.7)], halfStep = wing.step / 2
const keelWeb = sides.flatMap(s => [-1, 1].flatMap(k => { const y = s * (keel.y + k * keel.half); return nodes.flatMap(x => [-halfStep, halfStep].filter(h => x + h > -76 && x + h < 57).map(h => [high(x, y), low(x + h, y), 0.125])) }))
const northRibs = [...beams.y].reverse().map(y => -y).concat(beams.y), under = (x, y, down) => [x, y, deckAt(x, y) - down]
const northWeb = pairs(northRibs).flatMap(([a, b]) => { const stops = beams.nodes, far = Math.abs(a + b) / 2 > 40; return pairs(far ? [...stops, 77.2] : stops).flatMap(([p, q], i) => { const m = (a + b) / 2; if (q > wall.corner_x && Math.abs(m) > wall.until) return []; return [a, b].map(y => i % 2 ? [under(p, m, 0.5), under(q, y, 0.6), 0.1] : [under(p, y, 0.6), under(q, m, 0.5), 0.1]) }) })
const southLine = roof.south.line.slice(0, 7), legs = pairs(southLine).map(([p, q]) => ({ p, q, l: Math.hypot(q[0] - p[0], q[1] - p[1]) })), whole = legs.reduce((s, { l }) => s + l, 0)
// 曲がった壁に沿う長さで、内側へ down だけ離れた点。
export function onWall(t, y, down = 0) {
  let k = 0, left = Math.min(t, whole - 1e-6); while (left > legs[k].l) left -= legs[k++].l
  const { p, q, l } = legs[k], [x, z] = sum(p, q, left / l), [dx, dz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [x + dz * down, y, z - dx * down - drop(x, y)]
}
const southRibs = [-ribs.end, ...range(2 * ribs.wall + 1, i => (i - ribs.wall) * ribs.step), ribs.end], levels = [0.4, 3.9, 9.9, 13.2, 16.6, 20.2, 23.8, 27.4].map(t => t + legs[0].l).filter(t => t < whole)
const wallNodes = [-ribs.end, ...range(2 * ribs.wall + 3, i => (i - ribs.wall - 1) * ribs.step), ribs.end]
const southWeb = pairs(wallNodes).flatMap(([a, b], i) => pairs(levels).map(([s, t], k) => (i + k) % 2 === 0 ? [onWall(s, a, 0.6), onWall(t, b, 0.6), 0.1] : [onWall(s, b, 0.6), onWall(t, a, 0.6), 0.1]))
const canopyWeb = sides.flatMap(s => { const at = (y, t) => under(mix(canopy.x[1] - 0.4, canopy.x[0], t), s * y, 0.65), [a, b, c, d, e] = [at(canopy.y, 0), at(38.25, 0.25), at(34, 0.47), at(29.75, 0.77), at(25.5, 1)], [f, g, h] = [at(canopy.y, 0.52), at(38.25, 0.72), at(34, 0.97)]; return [[a, b], [b, c], [c, d], [d, e], [b, f], [f, g], [g, c], [g, h], [h, d]].map(pair => [...pair, 0.1]) })
const wingWeb = sides.flatMap(s => pairs(rafterX).flatMap(([a, b], i) => {
  const end = i < 3 || i > wing.count - 5, start = end ? 43.5 : 58.5, stop = girderY(b) - 0.4, n = Math.max(2, Math.round((stop - start) / 5.4)), at = (x, k) => { const y = mix(start, Math.min(stop, girderY(x)), k / n); return under(x, s * y, deepAt(y) * 0.75) }
  return range(n, k => (i + k) % 2 ? [at(a, k), at(b, k + 1), 0.09] : [at(b, k), at(a, k + 1), 0.09])
}))
const cable = sides.flatMap(s => [-0.25, 0.25].flatMap(k => { const y = s * (keel.y + k), stops = [keel.clamps[0], ...keel.struts, keel.clamps[1], [rear.head[0] + 1, 33.9]]; return pairs(stops).map(([p, q]) => [[p[0], y, p[1]], [q[0], y, q[1]], 0.06]) }))
const wingStruts = sides.flatMap(s => keel.struts.flatMap(([x, z]) => [[-halfStep, -1], [halfStep, -1], [0, 1]].map(([h, k]) => [[x + h, s * (keel.y + k * keel.half), chordAt(x + h)], [x, s * keel.y, z], 0.125])))
const southStruts = sides.flatMap(s => rear.struts.flatMap(([y, z]) => rear.x.map(x => [[x, s * y, rear.low], [rear.foot_x, s * y, z], 0.1])))
const southNodes = range(2 * ribs.wall + 2, i => (i - ribs.wall - 0.5) * ribs.step), southKeelWeb = rear.x.flatMap(x => southNodes.flatMap(y => [-1, 1].map(k => [[x, y, rear.low], [x, y + k * ribs.step / 2, rear.high], 0.11])))
const posts = [-props.end, ...northRibs.filter(y => Math.abs(y) < 40), props.end]
// 丸い材。[端, 端, 半径] の並び。
export const tubes = {
  roof_keel_web: keelWeb, roof_strut: wingStruts, roof_string: cable, roof_wing_brace: wingWeb, roof_north_brace: northWeb, roof_south_brace: canopyWeb, roof_south_wall_brace: southWeb, roof_south_strut: southStruts, roof_south_keel_web: southKeelWeb,
  roof_north_pipe: [...[14.9, 16.05].map(z => [[wall.x - 0.3, -wall.until, z], [wall.x - 0.3, wall.until, z], 0.07]), ...sides.flatMap(s => [[[wall.corner_x - 0.12, s * wall.until, wall.pipe], [wall.corner_x - 0.12, s * wall.side, wall.pipe], 0.06], [[wall.side_from + 2, s * (wall.side - 0.12), wall.pipe - 0.9], [wall.corner_x, s * (wall.side - 0.12), wall.pipe - 0.9], 0.06]])],
  roof_north_post: posts.map(y => [[props.post_x, y, wall.floor], under(props.post_x, y, 0.5), 0.1]),
  roof_north_strut: posts.map(y => [[props.foot[0], y, props.foot[1]], [props.head[0], y, props.head[1] - tilt(y)], props.radius]),
  roof_rear_column: columns.map(({ foot, top }) => [foot, top, wing.column]),
  mast_south: sides.flatMap(s => roof.masts.south.map(([a, b]) => [...[a, b].map(([x, y, z]) => [x, s * y, z]), roof.masts.radius])),
  mast_north: sides.map(s => [...roof.masts.north.map(([x, y, z]) => [x, s * y, z]), roof.masts.north_radius])
}
const plainTubes = { roof_keel_web: 'roof_keel', roof_strut: 'roof_strut', roof_south_strut: 'roof_strut', roof_south_keel_web: 'roof_south_keel', roof_north_strut: 'roof_north_strut', roof_rear_column: 'roof_rear_column', mast_south: 'mast_south', mast_north: 'mast_north' }

const ladder = s => [[57.6, s * 57.6, 27.6], [62.5, s * 58.6, 25.2], [67.2, s * 59.2, 22.6], [73.4, s * 57, 17.2], [75, s * 56.6, 16.2]]
const { front, north } = walks
export const paths = {
  roof_walk_front: sides.map(s => ({ line: range(17, i => { const x = mix(...front.x, i / 16); return [x, s * front.y, rimLong(x) - front.under] }), wide: front.wide, hang: true })),
  roof_walk_keel: [...sides.map(s => ({ line: nodes.filter(x => x > -75).map(x => [x, s * keel.y, chordAt(x) + 0.35]), wide: 1 })), { line: [[-75.65, -46, rear.low + 0.3], [-75.65, 46, rear.low + 0.3]], wide: 1 }],
  roof_walk_cross: [{ line: [[29, -43, rimLong(29) - front.under], [29, -55, chordAt(29) + 0.4]], wide: 0.8 }],
  roof_walk_corner: sides.map(s => ({ line: [[-72.6, s * 39.6, 32.75], [-70.2, s * 41.4, 33.05], [-65.4, s * 48.8, 33.2], [-62.6, s * 55, 34.6]], wide: 1 })),
  roof_north_walk: [...sides.map(s => ({ line: [[north.x, s * 16.6, north.z], [north.x, s * north.end, north.z]], wide: 0.8, hang: true })), { line: [[north.behind, -17, north.z - 0.3], [north.behind, 17, north.z - 0.3]], wide: 0.8 }],
  roof_ladder: sides.map(s => ({ line: ladder(s), wide: 0.8, steps: true }))
}

// 先の縁の下で、骨の先を受ける金具の場所。along は縁の向き。
export const beamsUnder = [...sides.flatMap(s => rafterX.filter(x => x > southX && x < northX).map(x => ({ at: [x, s * (rimY(x) + 0.24), rimLong(x)], along: [1, 0] }))), ...northRibs.filter(y => Math.abs(y) < 40).map(y => ({ at: [northX + 0.24, y, edge.north_z], along: [0, 1] }))]
export const cornerFrames = sides.flatMap(s => [['south', 0.9], ['north', 0.6]].flatMap(([key, up]) => { const { line: [a, b], z, rows: counts, tall } = rows[key], at = (k, h) => { const [x, y] = sum(a, b, k); return [x + (key === 'south' ? -0.35 : 0.35), s * y, h] }, top = z + tall * (counts.length - 1) + up; return [...range(7, i => [at(i / 6, z - 0.5), at(i / 6, top)]), ...counts.map((_, i) => [at(0, z + tall * i - 0.45), at(1, z + tall * i - 0.45)])] }))

const speakers = {
  roof_speaker_wing: sides.flatMap(s => { const at = (x, half, high) => ({ x: [x - half, x + half], y: [s * 58.3, s * 59.1], z: [chordAt(x) - 0.8 - high, chordAt(x) - 0.8 + high] }); return [...[-56, -38.5, -34.1, -16, -11.5, 11.1, 33.7].map(x => at(x, 0.4, 0.68)), ...[6.8, 24.8, 38.3].flatMap(x => [at(x - 0.53, 0.49, 0.45), at(x + 0.53, 0.49, 0.45)])] }),
  roof_speaker_north: [...[-37, -22, 22, 37].map(y => ({ x: [65.4, 66.3], y: [y - 0.6, y + 0.6], z: [21.2, 22.05] })), ...[-43, -11, 14].map(y => ({ x: [74.6, 75.5], y: [y - 0.55, y + 0.55], z: [14, 14.8] }))],
  roof_speaker_south: [...[2.8, 0.6, -1.3].map(y => ({ x: [-74.6, -73.8], y: [y - 0.5, y + 0.5], z: [22.2, 22.95] })), ...[10.7, -17, -24, -40.5, -44.5, 25, 40].map(y => ({ x: [-78.2, -77.3], y: [y - 0.55, y + 0.55], z: [31.1, 31.95] }))]
}

export function build(add, fine) {
  const face = (name, corners, uv) => add(name, corners.map(p => p3(...p)), uv), ordered = (a, b) => a < b ? [a, b] : [b, a]
  const beam = (name, line, half, across) => { let u = 0; for (const [[p, a], [q, b]] of pairs(line)) { const l = Math.hypot(...q.map((v, i) => v - p[i])), shift = (e, k) => e.map((v, i) => v + across[i] * half * k); face(name, [p, q, b, a], [u, 0, u + l, 0, u + l, 1, u, 1]); face(name, [shift(a, -1), shift(b, -1), shift(b, 1), shift(a, 1)], [u, 0, u + l, 0, u + l, 1, u, 1]); u += l } }
  const stick = (name, p, q, half) => { const v = q.map((c, i) => c - p[i]), l = Math.hypot(...v), level = Math.hypot(v[0], v[1]), s = level < l * 1e-3 ? [half, 0, 0] : [-v[1] / level * half, v[0] / level * half, 0], t = [v[1] * s[2] - v[2] * s[1], v[2] * s[0] - v[0] * s[2], v[0] * s[1] - v[1] * s[0]].map(c => c / l), at = (e, i, j) => e.map((c, k) => c + i * s[k] + j * t[k]); for (const [i, j, m, n] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) face(name, [at(p, i, j), at(p, m, n), at(q, m, n), at(q, i, j)], [0, 0, l, 0, l, 1, 0, 1]) }

  const cuts = (from, to, ...more) => [...new Set([from, to, ...more.flat().filter(x => x > from + 0.05 && x < to - 0.05)])].sort((a, b) => a - b), deck = (name, a, b, ya, yb) => { const at = (x, y) => [x, y, deckAt(x, y)]; face(name, [at(a, ya[0]), at(b, yb[0]), at(b, yb[1]), at(a, ya[1])], [a, 0, b, 0, b, 1, a, 1]) }
  const outline = roof.outer.line.map(([x]) => x), bends = roof.south.line.map(([x]) => x), slopes = roof.north.line.map(([x]) => x)
  for (const s of sides) {
    for (const [a, b] of pairs(cuts(southX, northX, rafterX))) deck('roof_wing_deck', a, b, [rimY(a), outerY(a)].map(y => s * y), [rimY(b), outerY(b)].map(y => s * y))
    for (const [a, b] of pairs(cuts(canopy.x[0], southX, rafterX, outline))) deck('roof_wing_deck', a, b, [canopy.y, outerY(a)].map(y => s * y), [canopy.y, outerY(b)].map(y => s * y))
    for (const [a, b] of pairs(cuts(-86, canopy.x[0], outline, bends))) deck('roof_wing_deck', a, b, [roof.south.side, outerY(a)].map(y => s * y), [roof.south.side, outerY(b)].map(y => s * y))
    for (const [a, b] of pairs(cuts(northX, wall.corner_x, slopes))) deck('roof_north_deck', a, b, [kink, wall.side].map(y => s * y), [kink, wall.side].map(y => s * y))
  }
  for (const [a, b] of pairs(cuts(northX, wall.x, slopes, [wall.corner_x]))) { deck('roof_north_deck', a, b, [-kink, kink], [-kink, kink]); if (a >= wall.corner_x) for (const s of sides) deck('roof_north_deck', a, b, [kink, wall.until].map(y => s * y), [kink, wall.until].map(y => s * y)) }
  let far = 0
  for (const [p, q] of pairs(roof.south.line.slice(0, 8))) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), at = ([x, z], y) => [x, y, z - drop(x, y)]; for (const [c, d] of [[-roof.south.side, -kink], [-kink, kink], [kink, roof.south.side]]) face('roof_south_wall', [at(p, c), at(p, d), at(q, d), at(q, c)], [c, far, d, far, d, far + l, c, far + l]); far += l }
  { const n = fine ? 6 : 1; for (const [a, b] of pairs(range(n + 1, i => mix(...canopy.x, i / n)))) face('roof_south_canopy', [[a, -canopy.y, crown(a)], [a, canopy.y, crown(a)], [b, canopy.y, crown(b)], [b, -canopy.y, crown(b)]], [-canopy.y, a, canopy.y, a, canopy.y, b, -canopy.y, b]) }

  const band = (name, a, b, out) => {
    const at = (p, deep, up) => [p[0] + out[0] * deep, p[1] + out[1] * deep, p[2] + up], l = Math.hypot(b[0] - a[0], b[1] - a[1]), uv = [0, 0, l, 0, l, 1, 0, 1], strip = (...path) => { for (const [p, q] of pairs(path)) face(name, [at(a, ...p), at(b, ...p), at(b, ...q), at(a, ...q)], uv) }
    strip([0.55, edge.deck], [0.03, 0.2], [0, edge.band], [0.8, edge.band - 0.02]); strip([0.12, 0], [0.32, 0], [0.32, 0.2], [0.12, 0.2], [0.12, 0])
  }
  for (const s of sides) for (const [a, b] of pairs(cuts(southX, northX, rafterX, rafterX.map(x => x + halfStep)))) band('roof_wing_edge', [a, s * rimY(a), rimLong(a)], [b, s * rimY(b), rimLong(b)], [0, s])
  band('roof_north_edge', [northX, -rimY(northX), edge.north_z], [northX, rimY(northX), edge.north_z], [1, 0])
  block(add, 'roof_south_edge', [southX - 0.06, southX + 0.06], [-canopy.y, canopy.y], [edge.south_z + 0.12, edge.south_z + 0.4], []); block(add, 'roof_south_edge', [southX - 0.66, southX - 0.5], [-canopy.y, canopy.y], [edge.south_z - 0.1, edge.south_z + 0.2], [])
  const fringe = (name, line, tall, deep) => { let u = 0; for (const [p, q] of pairs(line)) { const l = Math.hypot(...q.map((v, i) => v - p[i])), up = ([x, y, z], v) => [x, y, z + v], back = ([x, y, z]) => { const r = Math.hypot(y, 1), k = 1 - deep / r; return [x, y * k, z - 0.02] }; face(name, [up(p, -0.05), up(q, -0.05), up(q, tall), up(p, tall)], [u, 0, u + l, 0, u + l, 1, u, 1]); face(name, [up(p, -0.05), up(q, -0.05), back(q), back(p)], [u, 0, u + l, 0, u + l, 1, u, 1]); u += l } }
  const along = (from, to) => cuts(from, to, outline, bends, rafterX)
  for (const s of sides) {
    const on = x => [x, s * outerY(x), deckAt(x, outerY(x))]; fringe('roof_rear_edge', along(-74.6, northX).map(on), 0.5, 0.35); fringe('roof_corner_trim', along(-86, -74.6).map(on), 0.55, 0.5)
    for (const [p, q] of pairs(southLine)) { if (q[0] > -84) continue; const [dx, dz] = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(dx, dz), y = s * roof.south.side, at = ([x, v]) => [x, y, v - drop(x, y)], out = p => { const [x, , v] = at(p); return [x - dz / l * 0.9, y, v + dx / l * 0.9] }; face('roof_corner_trim', [at(p), at(q), out(q), out(p)], [0, 0, l, 0, l, 1, 0, 1]) }
  }

  for (const s of sides) {
    for (const x of rafterX) { const at = y => { const p = [x, s * y, deckAt(x, y)]; return [p, [x, s * y, p[2] - deepAt(y)]] }; beam('roof_wing_rafter', [firstY(x), keel.y, outerY(x) - 0.25].map(at), 0.15, [1, 0, 0]) }
    beam('roof_rear_girder', [northX, ...rafterX.slice(1), -74.4].map(x => { const y = x < -74 ? outerY(x) - 0.35 : girderY(x), deep = x < -74 ? 0.5 : 0.8; return [[x, s * y, deckAt(x, y)], [x, s * y, deckAt(x, y) - deep]] }), 0.15, [0, 1, 0])
    beam('roof_wing_rafter', range(4, i => i / 3).map(t => [mix(-73.9, -74.3, t), s * mix(outerY(-73.9) - 0.9, roof.masts.south[1][1][1], t)]).map(([x, y]) => [under(x, y, 0), under(x, y, 0.5)]), 0.13, [1, 0, 0])
    if (fine) for (const [a, b] of pairs(rafterX)) for (let k = 1; k * wing.purlin < 60; k++) { const [p, q] = [a, b].map(x => [x, rimY(x) + k * wing.purlin]); if (p[1] < outerY(a) - 0.2 && q[1] < outerY(b) - 0.2 && (b > southX || Math.min(p[1], q[1]) > canopy.y)) beam('roof_wing_purlin', [p, q].map(([x, y]) => [under(x, s * y, 0), under(x, s * y, 0.27)]), 0.1, [0, 1, 0]) }
    for (const y of [46.75, ribs.end, 63.75]) { const xs = cuts(Math.max(-77.5, y > 57 ? -79 : -99), -67.5, [-74.1, -76]).filter(x => outerY(x) > y); beam('roof_wing_rafter', xs.map(x => [under(x, s * y, 0), under(x, s * y, 0.7)]), 0.15, [0, 1, 0]) }
  }
  const chord = (name, line, half) => { for (const [p, q] of pairs(line)) stick(name, p, q, half) }
  for (const s of sides) for (const k of sides) { const y = s * (keel.y + k * keel.half), xs = [58.2, ...nodes, -75.4]; chord('roof_keel', (fine ? xs : xs.filter((_, i) => i % 3 === 0 || i === xs.length - 1)).map(x => low(x, y)), 0.17); if (fine) chord('roof_keel', nodes.map(x => high(x, y)), 0.11) }
  for (const x of rear.x) { chord('roof_south_keel', [[x, -54, rear.low], [x, 54, rear.low]], 0.18); chord('roof_south_keel', [[x, -50, rear.high], [x, 50, rear.high]], 0.14) }
  for (const s of sides) for (const x of keel.boxes) block(add, 'roof_keel_box', [x - 1.75, x + 1.75], ordered(s * 54.9, s * 56.3), [chordAt(x) + 0.5, Math.min(chordAt(x) + 2.6, deckAt(x, 56) - 0.3)], [])
  for (const s of sides) { const [x, y] = rear.head; block(add, 'mast_south_head', [x - 1.35, x + 1.35], ordered(s * (y - 0.9), s * (y + 1.5)), [32.35, 33.1], []); block(add, 'mast_south_head', [x - 0.75, x + 0.75], ordered(s * (y - 0.1), s * (y + 1)), [33.1, 35.4], []) }

  const northXs = [...slopes.filter(x => x > northX + 1 && x < wall.x)], stop = y => Math.abs(y) > wall.until ? wall.corner_x : wall.x
  for (const y of northRibs) beam('roof_north_rafter', cuts(Math.abs(y) < 40.5 ? northX + 0.35 : 58.5, stop(y), northXs).map(x => [under(x, y, 0), under(x, y, beams.deep)]), 0.15, [0, 1, 0])
  const bays = pairs([-wall.side, ...northRibs, wall.side])
  for (const x of beams.purlins) for (const [a, b] of bays) if (fine || x === beams.purlins[1] || x === beams.purlins[3]) beam('roof_north_purlin', [a, b].map(y => [under(x, y, 0), under(x, y, 0.3)]), 0.09, [1, 0, 0])
  if (fine) for (const [a, b] of bays) for (const k of b - a > 4 ? [1, 2, 3] : [1]) { const y = mix(a, b, k / (b - a > 4 ? 4 : 2)); for (const [p, q] of pairs(cuts(northX + 0.4, stop(y), northXs))) face('roof_north_purlin', [under(p, y, 0), under(q, y, 0), under(q, y, 0.16), under(p, y, 0.16)]) }
  const panel = (name, [x0, y0], [x1, y1], top, u0 = 0) => { const l = Math.hypot(x1 - x0, y1 - y0); face(name, [[x0, y0, wall.floor], [x1, y1, wall.floor], [x1, y1, top(x1, y1)], [x0, y0, top(x0, y0)]], [u0, 0, u0 + l, 0, u0 + l, 1, u0, 1]) }, lid = (x, y) => deckAt(x, y) + 0.02
  panel('roof_north_wall', [wall.x, -kink], [wall.x, kink], lid)
  for (const s of sides) {
    panel('roof_north_wall', [wall.x, s * kink], [wall.x, s * wall.until], lid); panel('roof_north_wall', [wall.corner_x, s * wall.until], [wall.corner_x, s * wall.side], lid)
    face('roof_north_wall', [[wall.corner_x, s * wall.until, wall.floor], [wall.x, s * wall.until, wall.floor], [wall.x, s * wall.until, lid(wall.x, wall.until)], [wall.corner_x, s * wall.until, lid(wall.corner_x, wall.until)]])
    for (const [a, b] of pairs(cuts(wall.side_from, wall.corner_x, slopes))) panel('roof_corner_wall', [a, s * wall.side], [b, s * wall.side], lid, a)
  }

  const [x0, x1] = canopy.x, ribY = range(2 * ribs.canopy + 1, i => (i - ribs.canopy) * ribs.step)
  for (const y of [...ribY, -canopy.y, canopy.y]) beam('roof_south_rafter', [[-77, 0.8], [x0, 0.75], [x1 + 0.1, 0.5]].map(([x, deep]) => [under(x, y, 0.08), under(x, y, 0.08 + deep)]), 0.15, [0, 1, 0])
  for (const x of canopyBars.purlins.x) for (const [a, b] of fine ? pairs([-canopy.y, ...ribY, canopy.y]) : [[-canopy.y, canopy.y]]) beam('roof_south_purlin', [a, b].map(y => [under(x, y, 0.06), under(x, y, 0.32)]), 0.075, [1, 0, 0])
  for (const y of ribY.filter((_, i) => i % 2)) block((name, p, uv) => add(name, p.map(({ x, y: v, z }) => p3(x, v, z + crown(x) - 0.42)), uv), 'roof_south_gutter', [x0, x1 - 0.7], [y + 0.18, y + 0.58], [0, 0.26], ['top'])
  const bendsAt = southLine.map((_, i) => legs.slice(0, i).reduce((s, { l }) => s + l, 0))
  for (const y of southRibs) beam('roof_south_rib', bendsAt.map((t, i) => { const [p, q] = [onWall(Math.max(0, t - 0.01), y, ribs.deep), onWall(Math.min(whole, t + 0.01), y, ribs.deep)]; return [onWall(Math.min(t, whole - 0.01), y), sum(p, q, 0.5)] }), 0.15, [0, 1, 0])
  if (fine) {
    for (const t of [-4.4, -1.4, 1.6, ...levels.slice(1).map(t => t - legs[0].l), 6.9].map(t => t + legs[0].l)) for (const [a, b] of pairs(southRibs)) beam('roof_south_girt', [a, b].map(y => [onWall(t, y, 0.15), onWall(t, y, 0.42)]), 0.09, sum(onWall(t, 0), onWall(t + 0.01, 0), 100).map((v, i) => v - onWall(t, 0)[i]))
    for (const [a, b] of pairs(southRibs)) for (const k of b - a > 5 ? [1, 2, 3] : [1]) { const y = mix(a, b, k / (b - a > 5 ? 4 : 2)); for (const [s, t] of pairs(bendsAt)) face('roof_south_girt', [onWall(s + 0.01, y, 0.02), onWall(t - 0.01, y, 0.02), onWall(t - 0.01, y, 0.24), onWall(s + 0.01, y, 0.24)]) }
  }
  { const x = rear.foot_x, [[y1, z1], [y2, z2]] = rear.struts, line = [[-51.5, 33.3], [-y2, z2], [-y1, z1], [boards.south.y[0], 23.5]], other = [[boards.south.tower, 24.1], [y1, z1], [y2, z2], [51.5, 33.3]]; for (const [p, q] of [...pairs(line), ...pairs(other)]) block((name, c, uv) => add(name, c.map(({ x: v, y, z }) => p3(v, y, z + mix(p[1], q[1], (y - p[0]) / (q[0] - p[0])))), uv), 'roof_south_string', [x - 0.25, x + 0.25], [p[0], q[0]], [-0.22, 0.13], ['low_y', 'high_y']) }

  const seen = [0, 0, 1, 0, 1, 1, 0, 1], { north: N, south: S } = boards
  face('screen_north', [[N.x, N.y[0], N.z[0]], [N.x, N.y[1], N.z[0]], [N.x, N.y[1], N.z[1]], [N.x, N.y[0], N.z[1]]], seen)
  face('screen_south', [[S.x, S.y[1], S.z[0]], [S.x, S.y[0], S.z[0]], [S.x, S.y[0], S.z[1]], [S.x, S.y[1], S.z[1]]], seen)
  face('screen_clock', [[S.x, S.clock[1], S.z[0]], [S.x, S.clock[0], S.z[0]], [S.x, S.clock[0], S.z[1]], [S.x, S.clock[1], S.z[1]]], [0, 0, S.clock[1] - S.clock[0], 0, S.clock[1] - S.clock[0], S.z[1] - S.z[0], 0, S.z[1] - S.z[0]])
  const rack = (name, x, way, [y0, y1], [z0, z1], stops, deep, half) => {
    block(add, 'screen_back', ordered(x, x + way * 0.3), [y0, y1], [z0, z1], [way > 0 ? 'low_x' : 'high_x'])
    const [near, far] = [x + way * 0.45, x + way * deep], tall = range(5, i => mix(z0 + half, Math.min(z1, deckAt(far, 0) - 0.5), i / 4))
    for (const y of stops) for (const v of [near, far]) stick(name, [v, y, z0], [v, y, Math.min(z1 + (v === far ? 0.8 : 0), deckAt(v, y) - 0.2)], half * (v === far ? 1 : 0.7))
    for (const [k, z] of tall.entries()) { if (fine || k % 2 === 0) stick(name, [far, y0, z], [far, y1, z], half); if (fine) for (const y of stops) stick(name, [near, y, z], [far, y, z], half * 0.6) }
    if (fine) for (const [k, [p, q]] of pairs(tall).entries()) for (const [i, [a, b]] of pairs(stops).entries()) stick(name, [far, (i + k) % 2 ? a : b, p], [far, (i + k) % 2 ? b : a, q], half * 0.45)
  }
  rack('screen_north_frame', N.x, 1, N.y, N.z, [N.y[0] + 0.5, ...range(7, i => (i - 3) * ribs.step), N.y[1] - 0.5], boards.north.deep, 0.12); rack('screen_south_frame', S.x, -1, [S.y[0], S.clock[1]], S.z, range(6, i => mix(S.y[0], S.clock[1], i / 5)), 1.55, 0.09)
  face('screen_north_floor', [[N.x + 0.3, N.y[0], N.z[0] + 0.06], [N.x + 0.3, N.y[1], N.z[0] + 0.06], [N.x + boards.north.deep, N.y[1], N.z[0] + 0.06], [N.x + boards.north.deep, N.y[0], N.z[0] + 0.06]])
  if (fine) for (const up of [0.8, 1.15]) stick('screen_north_frame', [N.x + boards.north.deep, N.y[0], N.z[0] + up], [N.x + boards.north.deep, N.y[1], N.z[0] + up], 0.035)
  const tower = (name, xs, y0, y1, [z0, z1], n) => { for (const x of xs) for (const y of [y0, y1]) stick(name, [x, y, z0], [x, y, z1], 0.07); if (fine) for (const [i, [a, b]] of pairs(range(n + 1, k => mix(z0, z1, k / n))).entries()) for (const x of xs) { stick(name, [x, y0, a], [x, y1, a], 0.04); stick(name, [x, i % 2 ? y0 : y1, a], [x, i % 2 ? y1 : y0, b], 0.04) } }
  tower('screen_south_frame', [S.x - 0.1, S.x - 1.5], S.clock[1] + 0.1, S.tower, S.z, 8)
  for (const s of sides) for (const [i, [a, b]] of pairs(range(7, k => mix(N.z[0] + 0.05, N.z[1], k / 6))).entries()) if (fine) stick('screen_north_frame', [N.x + (i % 2 ? 0.45 : boards.north.deep), s * 16.02, a], [N.x + (i % 2 ? boards.north.deep : 0.45), s * 16.02, b], 0.05)
  for (const y of range(9, i => mix(...N.y, i / 8))) stick('screen_north_frame', [N.x + 0.45, y, N.z[1]], [N.x + 0.45, y, deckAt(N.x + 0.45, y)], 0.06)
  for (const y of range(5, i => mix(S.y[0] + 0.4, S.clock[1] - 0.4, i / 4))) for (const k of [-0.25, 0.25]) stick('screen_south_frame', [S.x - 0.45, y + k, S.z[1]], [S.x - 1.2, y + k, rear.high], 0.05)
  block(add, 'screen_south_frame', [S.x - 1.6, S.x - 0.3], [S.y[0], S.tower], [S.z[0] - 0.22, S.z[0] - 0.08], [])

  for (const [name, list] of Object.entries(speakers)) for (const { x, y, z } of list) block(add, name, x, ordered(...y), z, [])
  for (const { at, aim } of lamps) {
    const v = aim.map((c, i) => c - at[i]), l = Math.hypot(...v), w = v.map(c => c / l), level = Math.hypot(w[0], w[1]), r = [-w[1] / level, w[0] / level, 0], u = [w[1] * r[2] - w[2] * r[1], w[2] * r[0] - w[0] * r[2], w[0] * r[1] - w[1] * r[0]].map(c => -c), put = (a, b) => at.map((c, i) => c + r[i] * a + u[i] * b + w[i] * 0.06)
    for (const [b, h] of fine ? [[-0.3, 0.12], [0, 0.12], [0.3, 0.12]] : [[0, 0.42]]) face('lamp_face', [put(-0.44, b - h), put(0.44, b - h), put(0.44, b + h), put(-0.44, b + h)])
  }
  if (!fine) {
    for (const [from, name] of Object.entries(plainTubes)) for (const [p, q, r] of tubes[from]) stick(name, p, q, r * 0.85)
    for (const [key, name] of [['roof_walk_front', 'roof_north_purlin'], ['roof_north_walk', 'roof_north_purlin']]) for (const { line, wide } of paths[key]) for (const [p, q] of pairs(line)) { const across = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) ? [0, wide / 2, 0] : [wide / 2, 0, 0]; face(name, [p.map((v, i) => v - across[i]), q.map((v, i) => v - across[i]), q.map((v, i) => v + across[i]), p.map((v, i) => v + across[i])]) }
  }
}
