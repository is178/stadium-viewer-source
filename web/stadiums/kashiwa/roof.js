import { stadium } from './geometry.js'
import { block, mix, p3, pairs } from './pen.js'

export const { roof } = stadium.shell
const walls = stadium.shell.stands?.rear?.items, shift = (part, along, name, sign, keys) => { const move = sign * ((walls?.[name]?.s ?? part.wall) - part.wall), add = v => Array.isArray(v) ? v.map(add) : v + move; return { ...part, ...Object.fromEntries(keys.map(key => [key, { ...part[key], [along]: add(part[key][along]) }])) } }
export const mr = shift(roof.mr, 'y', 'wall_mr_rear', -1, ['boards', 'lamps', 'speakers', 'scaffold']), visitor = shift(roof.visitor, 'x', 'wall_away_rear', 1, ['boards', 'lamps', 'speakers'])
const { deck: D, ribs: R, front_beam: F, cross: C, rafter: J, rear: B, penthouse: H, wall: W, masts: M, screen: S, back: K, home: O, vseat: G, corner: N } = roof, V = visitor
export const range = (n, make = i => i) => Array.from({ length: n }, (_, i) => make(i)), sum = (p, q, k) => p.map((v, i) => mix(v, q[i], k))
const hex = text => parseInt(text.slice(1), 16), across = (y, [a, b], [from, to]) => mix(from, to, (y - a) / (b - a))

export const deckTop = y => across(y, D.y, D.top), deckAt = y => deckTop(y) - D.deep, ribLow = y => across(y, R.y, R.low)
export const cover = (x, y) => x < D.x[0] || x > D.x[1] || y > D.y[0] || y < D.y[1] ? null : { z: deckAt(y) }

const inks = { board_red: 0xb8323b, board_maroon: 0x8c2a30, board_navy: 0x27407f, board_blue: 0x3a5fa6, board_sky: 0x4aa0cf, board_teal: 0x2f8c96, board_deep_green: 0x2b5a4c, board_green: 0x5d7a4e, board_ink: 0x2a3140, board_black: 0x1d2023, board_olive: 0x3a382c, board_yellow: 0xd9b92c }
const apart = (a, b) => [16, 8, 0].reduce((sum, k) => sum + ((a >> k & 255) - (b >> k & 255)) ** 2, 0)
const paint = (white, text) => { const c = hex(text); return Math.min(c >> 16, c >> 8 & 255, c & 255) > 190 ? white : Object.keys(inks).reduce((best, name) => apart(inks[name], c) < apart(inks[best], c) ? name : best) }
export const light = {
  ...inks, sky_visitor_boards: 0xdfe1e2, sky_back_boards: 0xdfe1e2, sky_home_boards: 0xdfe1e2, sky_mr_boards: 0xdfe1e2, sky_vseat_boards: 0xdfe1e2, roof_wall_boards: 0xdfe1e2, screen_side_boards: 0xdfe1e2,
  roof_deck: 0x3a2f28, roof_deck_edge: 0x383b39, roof_gable: 0x8c9092, roof_ribs: 0x6c5c4b, roof_ribs_web: 0x4b4037, roof_ribs_cap: 0xc9c6bf, roof_front_beam: 0x5e5446, roof_cross_beams: 0x5d5045, roof_rafter: 0x5d5045, roof_rear_support: 0xc4c6c4, roof_wall_head: 0x5e574c,
  roof_penthouse: 0xd9dbdb, roof_penthouse_door: 0x2b2e30, mast_poles: 0x2e2b2b, mast_joints: 0x3d3a39, mast_bands: 0xc96a68, mast_bands_rust: 0x4c2f28, mast_bands_brown: 0x7a4638, mast_frames: 0x1a1a1c, mast_walkways: 0x232324, mast_lamps: 0x8d8a82, mast_lamps_back: 0x3f4142,
  screen_main: 0x14171c, screen_band: 0x8f1d2c, screen_case: 0xe3e5e6, screen_side_case: 0xe3e5e6, screen_legs: 0x8d9396, board_back: 0xa8acad, board_edge: 0xc9cccd, corner_band_back: 0xb9bcbc
}
export const screens = ['screen_main']

const flatBox = (add, name, x, y, z, skip = []) => block(add, name, x, y, z, skip)
export function bar(add, name, p, q, w, h = w) {
  const d = q.map((v, i) => v - p[i]), l = Math.hypot(...d), level = Math.hypot(d[0], d[1]), s = level < l * 1e-3 ? [1, 0, 0] : [-d[1] / level, d[0] / level, 0], t = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]].map(v => v / l)
  const at = (e, i, j) => p3(...e.map((v, k) => v + s[k] * i * w / 2 + t[k] * j * h / 2))
  for (const [i, j, i2, j2] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) add(name, [at(p, i, j), at(p, i2, j2), at(q, i2, j2), at(q, i, j)], [0, 0, 0, 1, l, 1, l, 0])
}

// 柱の芯から、ピッチの中央の方へ n、ピッチから見て右へ t、高さ z。
export const mastAt = name => {
  const [x, y] = M.feet[name], l = Math.hypot(x, y), a = [-x / l, -y / l], b = [a[1], -a[0]]
  return { a, b, low: M.low[name], at: (n, t, z) => [x + a[0] * n + b[0] * t, y + a[1] * n + b[1] * t, z] }
}
const masts = Object.keys(M.feet), L = M.lamps, X = M.frame
export const poleRadius = z => M.radius[0] - M.radius[1] * z
export const lampOut = v => mix(...L.out, v), frameOut = v => X.back + mix(...X.deep, v)
export const lamps = masts.flatMap(name => { const { at, a, b, low } = mastAt(name), [fx, fy] = M.feet[name], far = Math.hypot(fx, fy); return range(L.rows * L.columns, i => {
  const c = i % L.columns, r = i / L.columns | 0, side = c / (L.columns - 1) - 0.5, v = r / (L.rows - 1), reach = far * mix(0.45, 1.25, v) + (i * 0.618 % 1 - 0.5) * 14, swing = side * 0.9
  return { at: at(lampOut(v), side * L.wide, low + v * L.high), aim: [fx + (a[0] + b[0] * swing) * reach, fy + (a[1] + b[1] * swing) * reach, 0], row: `${name}${c * 3 / L.columns | 0}`, power: 1.5 }
}) })
// 灯の向き。光の出る方が w、横が r、上が u。
export function facing({ at: p, aim }) {
  const v = aim.map((c, i) => c - p[i]), l = Math.hypot(...v), w = v.map(c => c / l), level = Math.hypot(w[0], w[1])
  return { w, r: [-w[1] / level, w[0] / level, 0], u: [-w[2] * w[0] / level, -w[2] * w[1] / level, level] }
}
const frameLevels = [0, ...range(L.rows - 2, r => (X.foot - .3 + (r + 1) / (L.rows - 1) * L.high) / X.high), 1]
export function lampBracket(i, side) {
  const row = Math.floor(i / L.columns), mast = masts[Math.floor(row / L.rows)]
  const { at, low } = mastAt(mast), v = frameLevels[row % L.rows]
  return at(frameOut(v), (i % L.columns / (L.columns - 1) - .5) * L.wide + side, low - X.foot + v * X.high)
}
export const frameBars = masts.flatMap(name => {
  const { at, low } = mastAt(name), z = v => low - X.foot + v * X.high, half = X.wide / 2, ts = range(5, i => (i / 4 - 0.5) * X.wide), tiers = M.walks.map(h => (h + X.foot) / X.high)
  const front = (t, v) => at(frameOut(v), t, z(v)), back = (t, v) => at(X.back, t, z(v))
  return [
    ...ts.flatMap(t => [[front(t, 0), front(t, 1), 0.13], [back(t, 0), back(t, 1), 0.13]]), ...frameLevels.map(v => [front(-half, v), front(half, v), 0.11]), ...tiers.map(v => [back(-half, v), back(half, v), 0.13]),
    ...ts.flatMap(t => tiers.map(v => [back(t, v), front(t, v), 0.08])), [at(0, 0, low + M.walks[1]), at(0, 0, low + M.walks[2]), M.neck]
  ]
})

function roofShape(add, fine) {
  const [x0, x1] = D.x, [y0, y1] = D.y, wave = [[0, 0], [0.16, 0], [0.26, D.deep], [0.36, D.deep], [0.42, 0]].map(([x, z]) => [x / 0.42 * D.step, z])
  const sheet = (a, za, b, zb) => {
    const p = (x, y, h) => p3(x, y, deckAt(y) + h), u = p(a, y0, za), v = p(b, y0, zb)
    add('roof_deck', [u, v, p(b, y1, zb), p(a, y1, za)], [a, 0, b, 0, b, 1, a, 1])
    if (fine) add('roof_deck_edge', [p(a, y0, za - .015), p(b, y0, zb - .015), v, u])
  }
  if (fine) {
    for (let x = x0; x < x1; x += D.step) for (const [[a, za], [b, zb]] of pairs(wave)) {
      if (x + a >= x1) break
      const end = Math.min(x + b, x1)
      sheet(x + a, za, end, mix(za, zb, (end - x - a) / (b - a)))
    }
  } else {
    sheet(x0, .06, x1, .06)
    add('roof_deck_edge', [p3(x0, y0, deckAt(y0)), p3(x1, y0, deckAt(y0)), p3(x1, y0, deckTop(y0)), p3(x0, y0, deckTop(y0))])
  }
  const { low: lows, top: tops, lip: lips } = D.gable
  for (const [x, out, key] of [[x0, -0.06, 'mr'], [x1, 0.06, 'visitor']]) {
    const lip = lips[key], low = y => across(y, D.y, lows[key]), top = y => across(y, D.y, tops[key]), face = (at, a, b, up = 0) => add('roof_gable', [p3(at, a, low(a)), p3(at, b, low(b)), p3(at, b, top(b)), p3(at, a, top(a) + up)], [y0 - a, 0, y0 - b, 0, y0 - b, 1, y0 - a, 1])
    for (const at of [x, x + out]) { face(at, y0, y0 - 0.5, lip); face(at, y0 - 0.5, y1) }
    add('roof_gable', [p3(x, y0, low(y0)), p3(x + out, y0, low(y0)), p3(x + out, y0, top(y0) + lip), p3(x, y0, top(y0) + lip)]); add('roof_gable', [p3(x, y0, low(y0)), p3(x, y1, low(y1)), p3(x + out, y1, low(y1)), p3(x + out, y0, low(y0))])
  }
  const [ry0, ry1] = R.y, w = R.flange / 2
  for (const x of R.x) {
    const low = ribLow(ry0), end = ribLow(ry1), plate = (name, a, b, za, zb) => add(name, [p3(a, ry0, low + za), p3(b, ry0, low + zb), p3(b, ry1, end + zb), p3(a, ry1, end + za)], [0, 0, 0, 1, ry0 - ry1, 1, ry0 - ry1, 0])
    plate('roof_ribs', x - w, x + w, 0, 0); if (fine) { plate('roof_ribs', x - w, x - w, 0, 0.03); plate('roof_ribs', x + w, x + w, 0, 0.03) }
    add('roof_ribs_web', [p3(x, ry0, low), p3(x, ry1, end), p3(x, ry1, deckAt(ry1)), p3(x, ry0, deckAt(ry0))], [0, 0, ry0 - ry1, 0, ry0 - ry1, 1, 0, 1])
    add('roof_ribs_cap', [p3(x - w, ry0 + 0.01, low), p3(x + w, ry0 + 0.01, low), p3(x + w, ry0 + 0.01, low + 0.45), p3(x - w, ry0 + 0.01, low + 0.45)])
  }
  flatBox(add, 'roof_front_beam', [x0, x1], [F.y - F.wide / 2, F.y + F.wide / 2], F.z, ['low_x', 'high_x', ...fine ? [] : ['top']])
  const beam = (y, a, b) => flatBox(add, 'roof_cross_beams', [a, b], [y - 0.1, y + 0.1], C.z, ['low_x', 'high_x', ...fine ? [] : ['top']])
  for (const [a, b] of pairs(R.x)) beam(C.y, a, b)
  for (const [bay, y] of C.more) beam(y, R.x[bay], R.x[bay + 1])
  for (const y of [C.y, C.end_y]) { beam(y, x0, R.x[0]); beam(y, R.x.at(-1), x1) }
  if (fine) for (const [a, b] of pairs(R.x)) {
    const m = (a + b) / 2, [y, end] = [F.y, W.y], at = (side, y, drop) => p3(m + side * J.wide / 2, y, deckAt(y) - drop)
    add('roof_rafter', [at(-1, y, J.deep), at(1, y, J.deep), at(1, end, J.deep), at(-1, end, J.deep)]); for (const e of [-1, 1]) add('roof_rafter', [at(e, y, J.deep), at(e, end, J.deep), at(e, end, 0), at(e, y, 0)])
  }
  const rear = B.beam; flatBox(add, 'roof_rear_support', rear.x, rear.y, rear.z, fine ? [] : ['top', 'bottom'])
  for (const x of R.x) flatBox(add, 'roof_rear_support', [x - B.column / 2, x + B.column / 2], [B.column_y - B.column / 2, B.column_y + B.column / 2], [B.foot, rear.z[0]], ['top', 'bottom'])
  const { x: [h0, h1], y, foot, front: brow, sides: [s0, s1], back } = W.head, seal = y => deckAt(y) + (fine ? D.deep - 0.01 : 0.06)
  for (const [x, y0, x2, y2, low] of [[h0, y, h1, y, brow], [s0, y, s0, back, foot], [s1, y, s1, back, foot], [s0, back, s1, back, foot]]) { const l = Math.hypot(x2 - x, y2 - y0); add('roof_wall_head', [p3(x, y0, low), p3(x2, y2, low), p3(x2, y2, seal(y2)), p3(x, y0, seal(y0))], [0, 0, l, 0, l, 1, 0, 1]) }
  const [a, b] = H.x, [front, end] = H.y, wavy = x => { const t = (x - x0) % D.step; return fine ? t > 0.16 && t < 0.42 ? D.deep : 0 : 0.06 }, base = deckTop(front), side = x => add('roof_penthouse', [p3(x, front, deckAt(front) + wavy(x)), p3(x, end, deckAt(end) + wavy(x)), p3(x, end, H.back), p3(x, front, H.top)])
  side(a); side(b); add('roof_penthouse', [p3(a, front, base), p3(b, front, base), p3(b, front, H.top), p3(a, front, H.top)]); add('roof_penthouse', [p3(a, front, H.top), p3(b, front, H.top), p3(b, end, H.back), p3(a, end, H.back)])
  if (fine) add('roof_penthouse_door', [p3(a + 0.45, front + 0.01, base + 0.2), p3(b - 0.35, front + 0.01, base + 0.2), p3(b - 0.35, front + 0.01, H.top - 0.25), p3(a + 0.45, front + 0.01, H.top - 0.25)])
}

const bandName = { main_away: 'mast_bands', back_away: 'mast_bands_rust', back_home: 'mast_bands_rust', main_home: 'mast_bands_brown' }
function mastShape(add, fine) {
  const sides = fine ? 24 : 10
  for (const name of masts) {
    const [x, y] = M.feet[name], { a, low } = mastAt(name), band = M.bands[name], top = low + M.walks[1], start = Math.atan2(a[1], a[0]) - Math.PI / 2, outer = [0, Math.sign(y)]
    const cuts = [0, ...M.joints.flatMap(z => fine ? [z - 0.05, z + 0.05] : [z]), top]
    const at = (k, z, more = 0) => { const turn = start + k / sides * Math.PI * 2, r = poleRadius(z) + more; return p3(x + Math.cos(turn) * r, y + Math.sin(turn) * r, z) }
    for (const [i, [z0, z1]] of pairs(cuts).entries()) for (let k = 0; k < sides; k++) {
      const joint = fine && i % 2 === 1, turn = start + (k + 0.5) / sides * Math.PI * 2, faces = band.side === 'all' || Math.cos(turn) * (band.side === 'pitch' ? a[0] : outer[0]) + Math.sin(turn) * (band.side === 'pitch' ? a[1] : outer[1]) > 0
      const face = joint ? 'mast_joints' : z0 > band.z[0] - 0.2 && z1 < band.z[1] + 0.2 && faces ? bandName[name] : 'mast_poles', more = joint ? 0.025 : 0
      add(face, [at(k, z0, more), at(k + 1, z0, more), at(k + 1, z1, more), at(k, z1, more)], [k / sides, z0, (k + 1) / sides, z0, (k + 1) / sides, z1, k / sides, z1])
      if (joint) for (const z of [z0, z1]) {
        add(face, [at(k, z), at(k + 1, z), at(k + 1, z, more), at(k, z, more)], [k / sides, z, (k + 1) / sides, z, (k + 1) / sides, z, k / sides, z])
      }
    }
  }
  for (const [p, q, w] of frameBars) if (fine || w > 0.1) bar(add, 'mast_frames', p, q, w)
  for (const name of masts) { const { at, low } = mastAt(name), half = X.wide / 2; for (const h of fine ? M.walks.slice(1) : M.walks) { const v = (h + X.foot) / X.high, z = low + h, corner = (n, t) => p3(...at(n, t, z)); add('mast_walkways', [corner(X.back, -half), corner(X.back, half), corner(frameOut(v), half), corner(frameOut(v), -half)], [0, 0, X.wide, 0, X.wide, 1, 0, 1]) } }
  const [bw, bh] = L.box.map(v => v / 2), [near, deep] = L.thick
  for (const [i, one] of lamps.entries()) {
    const { w, r, u } = facing(one), at = (i, j, k) => p3(...one.at.map((v, e) => v + r[e] * bw * i + u[e] * bh * j + w[e] * k))
    add('mast_lamps', [at(-1, -1, near), at(1, -1, near), at(1, 1, near), at(-1, 1, near)], [i, 0, i + 1, 0, i + 1, 1, i, 1]); if (!fine) continue
    add('mast_lamps_back', [at(-1, -1, deep), at(1, -1, deep), at(1, 1, deep), at(-1, 1, deep)])
    for (const [i, j, i2, j2] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) add('mast_lamps_back', [at(i, j, deep), at(i2, j2, deep), at(i2, j2, near), at(i, j, near)])
  }
}

export const BIG = 100, BOARD_STEP = 16
function screenShape(add, fine) {
  const { x: [front, rear], y: [y0, y1], z: [z0, z1], band, rim, beam, boards: side } = S, slab = (name, x, a, b, c, d, uv = [0, 0, 1, 0, 1, 1, 0, 1]) => add(name, [p3(x, a, c), p3(x, b, c), p3(x, b, d), p3(x, a, d)], uv)
  flatBox(add, 'screen_case', [front, rear], [y0, y1], [z0, z1])
  slab('screen_main', front - 0.04, y1 - rim, y0 + rim, z0 + rim, band); slab('screen_band', front - 0.03, y0 + rim, y1 - rim, band, z1 - rim)
  for (const y of [y0 + 1, (y0 + y1) / 2, y1 - 1]) flatBox(add, 'screen_legs', [front + 0.3, front + 0.6], [y - 0.15, y + 0.15], [4, z0], ['top', 'bottom'])
  flatBox(add, 'screen_legs', [front + 0.2, front + 0.5], [y0, y1], beam, ['top'])
  for (const [i, [a, b, up, down]] of side.items.entries()) {
    const [low, high] = side.z, half = up === down ? high - 0.12 : (low + high) / 2 - 0.1
    flatBox(add, 'screen_side_case', side.x, [a, b], side.z); slab(paint('screen_side_boards', down), side.x[0] - 0.02, a + 0.12, b - 0.12, low + 0.12, half, sheet(BIG + i, b - a - 0.24))
    if (up !== down) slab(paint('screen_side_boards', up), side.x[0] - 0.02, a + 0.12, b - 0.12, half, high - 0.12, sheet(BIG + i + 4, b - a - 0.24))
    for (const y of [mix(a, b, 0.2), mix(a, b, 0.8)]) flatBox(add, 'screen_legs', [front + 0.25, front + 0.45], [y - 0.1, y + 0.1], [4, low], ['top', 'bottom'])
  }
}

const THICK = 0.09
const sheet = (id, long) => { const middle = (id + 0.5) * BOARD_STEP, [from, to] = [middle - long / 2, middle + long / 2]; return [from, 0, to, 0, to, 1, from, 1] }
function board(add, fine, name, id, face, [u0, u1], [z0, z1]) {
  const quad = (part, ...at) => add(part, at.map(([u, z, d]) => face(u, z, d)), sheet(id, Math.abs(u1 - u0)))
  quad(name, [u0, z0, 0], [u1, z0, 0], [u1, z1, 0], [u0, z1, 0]); quad('board_back', [u0, z0, THICK], [u1, z0, THICK], [u1, z1, THICK], [u0, z1, THICK])
  if (fine) { quad('board_edge', [u0, z1, 0], [u1, z1, 0], [u1, z1, THICK], [u0, z1, THICK]); quad('board_edge', [u0, z0, 0], [u1, z0, 0], [u1, z0, THICK], [u0, z0, THICK]); for (const u of [u0, u1]) quad('board_edge', [u, z0, 0], [u, z0, THICK], [u, z1, THICK], [u, z1, 0]) }
}
const gap = 0.05, cut = list => pairs(list).map(([a, b]) => { const way = Math.sign(b - a) * gap; return [a + way / 2, b - way / 2] })
export const rowsOfBoards = [
  { white: 'sky_visitor_boards', spans: cut(V.boards.cuts), colours: V.boards.colours, z: V.boards.z, face: (u, z, d) => p3(V.boards.x + d, u, z) },
  { white: 'sky_back_boards', spans: cut(K.boards.cuts), colours: K.boards.colours, z: K.boards.z, face: (u, z, d) => p3(u, K.boards.y + d, z) },
  { white: 'sky_home_boards', spans: O.boards.items.map(([a, b]) => [a - gap / 2, b + gap / 2]), colours: O.boards.items.map(item => item[2]), z: O.boards.z, face: (u, z, d) => p3(O.boards.x - d, u, z) },
  { white: 'sky_mr_boards', spans: cut(mr.boards.cuts), colours: mr.boards.colours, z: mr.boards.z, face: (u, z, d) => p3(u, mr.boards.y - d, z) },
  { white: 'sky_vseat_boards', spans: G.boards.items.map(item => item.slice(0, 2)), colours: G.boards.items.map(item => item[2]), z: G.boards.z, face: (u, z, d) => p3(u, G.boards.y - d, z) },
  { white: 'roof_wall_boards', spans: W.boards.items.map(item => item.slice(0, 2)), colours: W.boards.items.map(item => item[2]), z: W.boards.z, face: (u, z, d) => p3(u, W.y + THICK - d, z) }
]
function boardShape(add, fine) {
  let id = 0; for (const { white, spans, colours, z, face } of rowsOfBoards) spans.forEach((span, i) => board(add, fine, paint(white, colours[i]), id++, face, span, z))
}

export const bandAt = (k, z, d = 0) => { const { from, to } = N.band, l = Math.hypot(to[0] - from[0], to[1] - from[1]); return p3(mix(from[0], to[0], k) - (from[1] - to[1]) / l * d, mix(from[1], to[1], k) - (to[0] - from[0]) / l * d, z) }
const stripe = i => i ? `sky_corner_band_${i}` : 'sky_corner_band'
N.band.colours.forEach((colour, i) => { light[stripe(i)] = hex(colour) })
function cornerShape(add) {
  const { z: [low, high], colours } = N.band, n = colours.length, face = (name, k0, k1, z0, z1, d0, d1) => add(name, [bandAt(k0, z0, d0), bandAt(k1, z0, d0), bandAt(k1, z1, d1), bandAt(k0, z1, d1)], [k0 * 15, 0, k1 * 15, 0, k1 * 15, 1, k0 * 15, 1])
  colours.forEach((_, i) => face(stripe(i), i / n, (i + 1) / n, low, high, 0, 0)); face('corner_band_back', 0, 1, low, high, 0.18, 0.18); face('corner_band_back', 0, 1, high, high, 0, 0.18); face('corner_band_back', 0, 1, low, low, 0, 0.18)
}

export function build(add, fine) { for (const draw of [roofShape, mastShape, screenShape, boardShape, cornerShape]) draw(add, fine) }
