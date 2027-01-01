import { arcEnds, lap, ring, stadium } from './geometry.js'
import { at, mix, sAt, wallAt } from './pen.js'
import { sToward } from './rooms-concourse.js'
import { R } from './rooms-front.js'
import { wallFar } from './upper.js'

const { signs: S, screens: B, cabins: K, name_sign: N, outside: O } = R, spot = (x, y, z, u, v) => ({ x, y, z, u, v })
// 北か南の線 far の上で、その y になる s。
export function sAcross(y, far, north) { let [low, high] = [arcEnds[0], arcEnds[1]]; for (let i = 0; i < 50; i++) { const s = (low + high) / 2; if (ring(s, far).y < y) low = s; else high = s } return north ? low : lap / 2 - low }

export function buildFar(draw, fine) {
  for (const part of [signs, screenFoot, screenSides, cabins, nameSign, trees, buildings, land]) part(draw, fine)
}

const boards = [...S.band, ...S.low, ...S.north, ...S.south, ...B.north.boards, ...B.south.boards], numbered = board => boards.indexOf(board) * 2
function board({ quad }, name, id, [a, b], far, [z0, z1], thick, fine, on = at) {
  const n = Math.max(1, Math.round((b - a) / 5)), put = (k, z, v) => ({ ...on(mix(a, b, k), far - thick, z), u: id + mix(0.002, 0.998, k), v }), edge = name.split(':')[0] + ':edge'
  for (let i = 0; i < n; i++) { const [k0, k1] = [i / n, (i + 1) / n]; quad(name, put(k0, z0, 0), put(k1, z0, 0), put(k1, z1, 1), put(k0, z1, 1)) }
  if (!fine) return
  for (const z of [z0, z1]) for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map(k => mix(a, b, k / n)); quad(edge, on(p, far - thick, z), on(q, far - thick, z), on(q, far, z), on(p, far, z)) }
  for (const s of [a, b]) quad(edge, on(s, far - thick, z0), on(s, far, z0), on(s, far, z1), on(s, far - thick, z1))
}
function signs(draw, fine) {
  const wall = stadium.front_wall.outer
  for (const one of S.band) { const [x0, x1, tint] = one; board(draw, 'main_band_signs:' + tint, numbered(one), [sAt(x0, 3.35), sAt(x1, 3.35)], stadium.bay.front, S.band_z, 0.06, fine) }
  for (const one of S.low) { const [x0, x1, z0, z1, tint] = one; board(draw, 'main_low_signs:' + tint, numbered(one), [x0, x1].map(x => sAt(x, wall)), wall, [z0, z1], 0.05, fine) }
  for (const [name, list, north] of [['upper_signs_north', S.north, true], ['upper_signs_south', S.south, false]]) for (const one of list) { const [y0, y1, tint] = one; board(draw, name + ':' + tint, numbered(one), [y0, y1].map(y => sAcross(y, wallFar, north)).sort((a, b) => a - b), wallFar, S.z, 0.06, fine, wallAt) }
}

function screenFoot({ box, quad }) {
  for (const [side, way] of [['north', 1], ['south', -1]]) {
    const { x, z: [z0, z1], boards: shown, wall } = B[side], name = 'screen_board_' + side
    box('screen_base_walls' + (way > 0 ? '' : ':south'), [x + way * 0.12, x + way * 0.3], wall, [15.95, B.top])
    for (const one of shown) { const [y0, y1, tint] = one, id = numbered(one), p = (k, z, v) => spot(x, mix(y0, y1, k), z, id + mix(0.002, 0.998, way > 0 ? 1 - k : k), v); quad(name + ':' + tint, p(0, z0, 0), p(1, z0, 0), p(1, z1, 1), p(0, z1, 1)); const at = (k, y, z) => spot(x + way * 0.1 * k, y, z); for (const z of [z0, z1]) quad(name + ':edge', at(0, y0, z), at(0, y1, z), at(1, y1, z), at(1, y0, z)); for (const y of [y0, y1]) quad(name + ':edge', at(0, y, z0), at(1, y, z0), at(1, y, z1), at(0, y, z1)) }
  }
}

function screenSides({ block, band, fin }) {
  const { s: list, far: [front, rear], z: [low, high], slot } = B.north.sides, name = 'screen_side_walls'
  for (const [a, b] of list) { band(name, front, low, front, high, a, b); band(name + ':top', front, high, rear, high, a, b); for (const s of [a, b]) fin(name, s, front, [low, high], rear, [low, high]); block(name + ':slot', [a, b], [front - 0.08, front], slot) }
}

function cabins({ block, band, fin }, fine) {
  const name = 'rear_light_panels', { far: [f0, f1], z: [z0, z1], glass } = K
  for (const [a, b] of K.s) {
    block(name, [a, b], [f0, f0 + 0.08], [z0, z1], true); for (const s of [a, b]) block(name, [s - 0.03, s + 0.03], [f0, f1], [z0, z1], false)
    if (!fine) continue
    band(name + ':pane', f0 + 0.04, z1, f0 + 0.04, glass, a, b); for (const s of [a, b]) fin(name + ':pane', s, f0 + 0.04, [z1, glass], f1, [z1, glass]); block(name + ':frame', [a, b], [f0, f0 + 0.08], [glass, glass + 0.06])
  }
}

const strokes = [[0.55, 0.3, 0, 0.5], [0.95, 0.36, 0.2, 1], [1.4, 0.3, 0, 1], [1.95, 0.24, 0, 1], [2.4, 0.24, 0, 1], [2.85, 0.24, 0, 1], [3.17, 0.24, 0.3, 0.7], [3.5, 0.24, 0, 1], [4.02, 0.28, 0.1, 0.9], [4.4, 0.4, 0, 0.18], [4.4, 0.4, 0.82, 1], [4.78, 0.28, 0.1, 0.9], [5.2, 0.24, 0, 1], [5.58, 0.28, 0.35, 0.9], [5.98, 0.24, 0, 1], [6.4, 0.28, 0.1, 0.9], [6.76, 0.4, 0, 0.18], [6.76, 0.4, 0.82, 1], [7.12, 0.28, 0.1, 0.9], [7.6, 0.24, 0, 0.82], [7.6, 0.66, 0.82, 1], [8.1, 0.28, 0.1, 0.9], [8.46, 0.4, 0, 0.18], [8.46, 0.4, 0.82, 1], [8.82, 0.28, 0.1, 0.9],
  [9.95, 0.24, 0.5, 0.9], [10.05, 0.5, 0.82, 1], [10.05, 0.5, 0, 0.18], [10.2, 0.24, 0.1, 0.5], [10.75, 0.24, 0, 0.82], [10.75, 0.66, 0.82, 1], [11.25, 0.26, 0, 0.8], [11.5, 0.3, 0.6, 1], [11.75, 0.26, 0, 0.8], [12.2, 0.24, 0, 1], [12.5, 0.4, 0, 0.18], [12.5, 0.4, 0.82, 1], [12.8, 0.26, 0.1, 0.9], [13.2, 0.24, 0, 1], [13.6, 0.24, 0.1, 1], [13.95, 0.4, 0, 0.18], [14.28, 0.24, 0.1, 1], [14.7, 0.24, 0, 1], [15.15, 0.32, 0.35, 0.9], [15.6, 0.24, 0, 1]]
function nameSign({ quad, box }, fine) {
  const { x: [x0, x1], y, z: [z0, z1] } = N, name = 'back_name_sign', face = (tone, [a, b], [low, high], y) => quad(name + tone, spot(a, y, low), spot(b, y, low), spot(b, y, high), spot(a, y, high))
  face('', [x0, x1], [z0, z1], y); { const low = z0 + 0.55, high = z1 - 0.35; for (const [m, wide, a, b] of fine ? strokes : [[8.15, 15.6, 0, 1]]) face(':text', [x1 - m - wide / 2, x1 - m + wide / 2], [mix(low, high, a), mix(low, high, b)], y - 0.07) } box(name + ':edge', [x0, x1], [y + 0.07, y + 0.2], [z0, z1])
  for (let i = 0; i < 6; i++) { const x = mix(x0 + 0.4, x1 - 0.4, i / 5); box(name + ':edge', [x - 0.05, x + 0.05], [y + 0.12, y + 0.22], [stadium.upper.rear, z0 + 0.1]) }
}

const rough = v => { const t = Math.sin(v * 127.1) * 43758.5453; return t - Math.floor(t) }, crown = s => { const k = Math.floor(s / 4.3), t = s / 4.3 - k; return 1.5 * Math.sqrt(1 - (2 * t - 1) ** 2) + 1.3 * rough(k) - 1.8 }
function trees({ quad, band }, fine) {
  band('outside_trees', 400, 0, 400, 16, 0, lap)
  for (const [a0, a1, far, top] of O.trees) {
    const [a, b] = [sToward(a0, far), sToward(a1, far)], n = Math.max(2, Math.round((b - a) * (fine ? 1.8 : 0.18))), head = s => top + crown(s) + (fine ? 0.9 * (rough(s) - 0.5) : 0)
    for (let i = 0; i < n; i++) { const [p, q] = [mix(a, b, i / n), mix(a, b, (i + 1) / n)]; quad('outside_trees', { ...at(p, far, 0), v: 0 }, { ...at(q, far, 0), v: 0 }, { ...at(q, far, head(q)), v: 1 }, { ...at(p, far, head(p)), v: 1 }) }
  }
}

function buildings({ band, quad, fence }) {
  for (const [a0, a1, far, top] of O.low) { const [a, b] = [sToward(a0, far), sToward(a1, far)]; band('outside_building_east', far, 0, far, top, a, b); band('outside_building_east', far, top, far + 9, top, a, b) }
  const { line, tops, band: [w0, w1], depth } = O.arena, name = 'outside_arena', layer = (tone, low, high) => fence(name + tone, line.map(([x, y], i) => ({ x, y, low: low(tops[i]), high: high(tops[i]) })))
  const drop = O.arena.tops[1] - w0, under = O.arena.tops[1] - w1
  layer('', t => t - drop, t => t); layer(':window', t => t - under, t => t - drop); layer('', () => 0, t => t - under)
  const away = ([x, y], t) => { const l = Math.hypot(x, y); return spot(x + x / l * depth, y + y / l * depth, t + 5) }
  for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]]; quad(name, spot(...p, tops[i - 1]), spot(...q, tops[i]), away(q, tops[i]), away(p, tops[i - 1])) }
}

function land({ band }) {
  const all = [0, lap]
  band('outside_ground', 34.3, 0, 90, 0, ...all); band('outside_ground', 90, 0, 420, 0, ...all)
}
