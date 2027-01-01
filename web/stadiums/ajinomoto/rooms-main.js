import { edgeOf, floorOf, stadium } from './geometry.js'
import { at, facets, mix, sAt, shift } from './pen.js'
import { R } from './rooms-front.js'

const { lower_rooms: L, upper_rooms: U, concourse: C } = R
export const roomRange = [L.wings[0][0], L.wings[1][1]].map(x => sAt(x, L.far))
export const roomSteps = [[stadium.aisles.M[17], roomRange[0]], [roomRange[1], stadium.aisles.M[7]]]
export const glassWalls = [L.south, L.north].flatMap(list => list.map(([x0, x1, kind]) => ({ from: sAt(x0, L.glass), to: sAt(x1, L.glass), kind })))

export function buildMain(draw, fine) {
  for (const part of [lowerWalls, lowerCentre, lowerGlass, upperFacade, upperEnds]) part(draw, fine)
}

function lowerWalls({ band, block, fin }, fine) {
  const wall = 'main_room_wall', dark = 'main_room_gaps', { far, glass, back, foot, floor, wing_top: top, ceiling: lid } = L, thick = far + 0.14, rear = edgeOf(1, 25), base = floorOf(1, 24), beside = floorOf(1, 25) + 0.02
  band(wall + ':floor', rear - 0.02, base, far, base, ...roomRange)
  for (const [x0, x1] of L.wings) {
    const [a, b] = [sAt(x0, far), sAt(x1, far)]
    band(wall, far, foot, far, top, a, b); band(wall + ':cap', far, top, thick, top, a, b); band(wall, thick, floor, thick, top, a, b); band(wall + ':floor', thick, floor, glass, floor, a, b)
    for (const [s, out] of [[a, x0 < -30], [b, x1 > 30]]) { fin(wall, s, far, [foot, top], glass, [foot, top]); fin(wall, s, far + 0.4, [top, lid], glass, [top, lid]); if (out) { fin(wall, s, glass, [foot, lid], C.back, [foot, C.ceiling]); fin(wall, s, rear - 0.02, [base, beside], far, [base, beside]) } }
  }
  for (const [x0, x1] of L.tiles) block('main_room_tile_walls', [sAt(x0, far), sAt(x1, far)], [far - 0.1, far], L.tile_z, true)
  for (const [x0, x1] of [[L.wings[0][1], L.middle[0]], [L.middle[1], L.wings[1][0]]]) {
    const [a, b] = [sAt(x0, far), sAt(x1, far)], z = L.gap_floor
    band(dark, far - 0.1, base, far - 0.1, z, a, b); band(dark, far - 0.1, z, back, z, a, b)
    band(dark, back, z, back, C.ceiling, a, b)
    for (const s of [a, b]) fin(dark, s, far, [z, C.ceiling], back, [z, C.ceiling])
  }
}

function lowerCentre({ band, fin, quad }, fine) {
  const { front, middle, middle_top: top, foot, glass, ceiling: lid } = L, name = 'main_room_centre', [a, b] = middle.map(x => sAt(x, front)), rear = glass - 0.6, thick = front + 0.16
  band('main_room_wall', front, foot, front, top, a, b); band('main_room_wall:cap', front, top, thick, top, a, b); band('main_room_wall', thick, top - 0.9, thick, top, a, b); band('main_room_wall:floor', thick, top - 0.9, rear, top - 0.9, a, b)
  for (const s of [a, b]) { fin('main_room_wall', s, front, [foot, top], rear, [foot, top]); fin(name, s, thick, [top, lid], rear + 3, [top, lid]) }
  let last = a
  for (const [x0, x1, z0, z1, posts] of L.windows) {
    const [p, q] = [sAt(x0, rear), sAt(x1, rear)], deep = rear + 0.2
    band(name, rear, top - 0.9, rear, lid, last, p); band(name, rear, top - 0.9, rear, z0, p, q); band(name, rear, z1, rear, lid, p, q); band(name + ':window', deep, z0, deep, z1, p, q); last = q
    for (const k of posts) { const s = mix(p, q, k), [l, r] = [-0.07, 0.07].map(m => shift(s, m, deep)); band(name + ':post', deep - 0.03, z0, deep - 0.03, z1, l, r) }
    band(name + ':post', deep - 0.03, z1 - 0.42, deep - 0.03, z1 - 0.34, p, q); if (z0 > top) band(name + ':post', rear - 0.02, z0 - 0.08, rear - 0.02, z0, p, q)
    if (fine) { band(name, rear, z0, deep, z0, p, q); band(name, rear, z1, deep, z1, p, q); for (const s of [p, q]) fin(name, s, rear, [z0, z1], deep, [z0, z1]) }
  }
  band(name, rear, top - 0.9, rear, lid, last, b)
  band(name, rear, lid, rear, C.ceiling, a, b)
}

function lowerGlass({ band, block, fin }, fine) {
  const { glass, back, floor, ceiling: lid } = L, inside = 'main_room_glass:in', [low, high] = [floor + 0.02, lid - 0.15]
  for (const [x0, x1] of L.wings) { const [a, b] = [sAt(x0, glass), sAt(x1, glass)]; band(inside, glass, floor, back, floor, a, b); band(inside, back, floor, back, lid, a, b); band(inside, glass, high, back, high, a, b); band('main_room_wall', glass, high, glass, C.ceiling, a, b); for (const s of [a + 0.02, b - 0.02]) fin(inside, s, glass, [floor, lid], back, [floor, lid]) }
  for (const { from, to, kind } of glassWalls) {
    if (kind === 'glass') {
      if (!fine) continue
      band('main_room_glass', glass, low, glass, high, from, to); const frame = 'main_room_glass:frame', near = glass - 0.05; for (const [z0, z1] of [[low, low + 0.08], [high - 0.42, high - 0.34], [high - 0.06, high]]) band(frame, near, z0, near, z1, from, to)
      for (const s of [from, to]) { const [a, b] = [-0.05, 0.05].map(m => shift(s, m, near)); band(frame, near - 0.005, low, near - 0.005, high, a, b) }
      continue
    }
    if (kind === 'door') {
      const w = 0.1, frame = 'main_room_doors', [a, b] = [shift(from, w, glass), shift(to, -w, glass)]
      for (const range of [[from, a], [b, to]]) block(frame, range, [glass - 0.06, glass + 0.06], [floor, high], false); block(frame, [a, b], [glass - 0.06, glass + 0.06], [high - 0.45, high - 0.35], true); band(frame + ':dark', glass + 0.03, floor, glass + 0.03, high, a, b); continue
    }
    const n = 4, wide = (to - from) / n; band('main_room_dividers:back', glass + 0.25, floor, glass + 0.25, high, from, to)
    for (let i = 0; i < n; i++) block('main_room_dividers', [from + wide * (i + 0.14), from + wide * (i + 0.86)], [glass - 0.02, glass + 0.06], [floor, high], false)
  }
}

export const facadeSeats = floorOf(2, 12)
// 幕と映り込みの境を各窓の端に合わせる。u は窓番号の2倍＋窓の中での位置（0〜1）。
function windowPane(quad, name, far, low, high, from, to) {
  const cuts = facets(from, to), edge = (s, z) => at(s, far, z, Math.round(from * 10) * 2 + (s - from) / (to - from))
  for (let i = 1; i < cuts.length; i++) quad(name, edge(cuts[i - 1], low), edge(cuts[i], low), edge(cuts[i], high), edge(cuts[i - 1], high))
}
function upperFacade({ band, block, fin, quad, sweep }, fine) {
  const { front, s: [a, b], z: [low, high], window: [sill, head], inset, recess, back, trim } = U, wall = 'main_upper_facade', pane = front + inset
  const [bottom, top] = trim.groove, frame = front + 0.06
  band(wall, front, low, front, sill, a, b)
  sweep(wall, a, b, [[front, head], [front, bottom], [frame, bottom], [frame, top], [front, top], [front, high]])
  band(wall + ':under', front, low, recess, low, a, b); band(wall + ':top', front, high, back, high, a, b)
  band(wall + ':sill', front, sill, pane, sill, a, b); band(wall + ':under', front, head, pane, head, a, b)
  for (const s of [a, b]) { fin(wall, s, front, [low, high], back, [low, high]) }
  band('main_upper_recess', recess, facadeSeats - 0.5, recess, low, U.ends[0] - 2, U.ends[1] + 2); band('main_upper_recess', edgeOf(2, 13) - 0.02, facadeSeats, recess, facadeSeats, U.ends[0] - 2, U.ends[1] + 2)
  const glass = 'main_upper_windows', mid = (sill + head) / 2
  const unit = (from, to, kind = 'pane') => {
    if (to <= from) return
    if (kind === 'open' || kind === 'half') {
      const deep = pane + 1.6, end = kind === 'half' ? mid : head, name = glass + ':open'
      band(name, deep, sill, deep, end, from, to)
      for (const s of [from, to]) fin(name, s, pane, [sill, end], deep, [sill, end])
      for (const z of [sill, end]) band(name, pane, z, deep, z, from, to)
      if (kind === 'open') return
    }
    windowPane(quad, kind === 'blind' ? glass + ':blind' : glass, pane, kind === 'half' ? mid : sill, head, from, to)
  }
  for (const [s0, s1, kind] of U.plain) unit(Math.max(a, s0), Math.min(b, s1), kind)
  unit(a, U.plain[0][0]); unit(U.plain.at(-1)[1], b)
  U.framed.forEach((kind, i) => unit(U.frames[i], U.frames[i + 1], kind))
  for (const s of U.frames) block(glass + ':frame', [shift(s, -trim.frame / 2, pane), shift(s, trim.frame / 2, pane)], [frame, pane + 0.02], [sill, head], false)
  for (const z of [sill + 0.07, trim.bar, head - 0.07]) if (fine) block(glass + ':frame', [U.frames[0], U.frames.at(-1)], [pane - 0.08, pane + 0.02], [z - 0.06, z + 0.06]); else band(glass + ':frame', pane - 0.08, z - 0.06, pane - 0.08, z + 0.06, U.frames[0], U.frames.at(-1))
  for (const s of U.posts) block(glass + ':post', [shift(s, -0.06, pane), shift(s, 0.06, pane)], [pane - 0.08, pane + 0.02], [sill, head], false)
}

function upperEnds({ band, block, fin, quad }, fine) {
  const { ends, end_far: far, end_foot: foot, z: [, high], back, end_window: [sill, head], inset, recess } = U, name = 'main_upper_end_walls', pane = far + inset, glass = 'main_upper_end_windows'
  const { rooms } = stadium.upper; [[rooms[0][0], ends[0]], [ends[1], rooms.at(-1)[1]]].forEach(([a, b], i) => {
    const [w0, w1, m0, m1] = U.end_windows[i], outer = i ? b : a, inner = i ? a : b
    const top = head + U.trim.panel
    band(name, far, foot, far, sill, a, b); band(name, far, top, far, high, a, b); band(name, far, sill, far, top, a, w0); band(name, far, sill, far, top, w1, b); band(name + ':top', far, high, back, high, a, b)
    fin(name, outer, far, [foot, high], back, [foot, high]); fin(name, inner, far, [foot, high], recess, [foot, high])
    for (const [z, face] of [[sill, name + ':top'], [top, name]]) band(face, far, z, pane, z, w0, w1)
    for (const s of [w0, w1]) fin(name, s, far, [sill, top], pane, [sill, top])
    band(name, pane, head, pane, top, w0, w1)
    windowPane(quad, glass, pane, sill, head, w0, w1)
    block(glass + ':post', [m0, m1], [pane - 0.1, pane], [sill, head], false)
    const edge = i ? [a, U.s[1]] : [U.s[0], b]; if (edge[1] > edge[0]) band(name, far, foot, far, U.z[0], ...edge)
    band('main_upper_recess', edgeOf(2, 11) - 0.03, floorOf(2, 10), far, floorOf(2, 10), a, b)
  })
}
