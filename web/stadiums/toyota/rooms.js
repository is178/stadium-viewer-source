import { stadium } from './geometry.js'
import { block, deckOf, facets, locate, mix, onDeck, p3, pairs, spot } from './pen.js'

const S = stadium.shell.rooms, { concourse: C, corner: K, gate: G, main: M, super: B, press: D, bench: W, far: F } = S, rad = Math.PI / 180
const range = n => Array.from({ length: n }, (_, i) => i), spread = (a, b, n) => range(n + 1).map(i => mix(a, b, i / n)), odd = i => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v) }

export const light = {
  room_concourse: 0x4a4744, room_concourse_wall: 0x55504b, room_concourse_recess: 0x3c3a38, room_concourse_columns: 0x5a5652, room_concourse_glass: 0xc9d6cf, room_concourse_frame: 0x1d1e20, room_concourse_panel: 0x6f5a35, room_concourse_gap: 0xf4f6f4, room_concourse_stair: 0x1d1c1b, room_concourse_brace: 0x3f4042, room_concourse_mouth: 0xeef2f0,
  room_corner_pane: 0xa9bcc0, room_corner_hut: 0x5d6063, room_corner_column: 0x9b9a97,
  gate_corner_floor: 0x5f8f78, gate_corner_tunnels: 0x23211f, gate_corner_back: 0x858785, gate_corner_recess: 0x8f938f, gate_corner_wall: 0xd0d2cc, gate_corner_beam: 0xb4b7b3, gate_corner_piers: 0xc3c5bf, gate_corner_signs: 0xd23a35, gate_corner_signs_white: 0xdfe2e0, gate_corner_door: 0x25282a,
  gate_players: 0x689a90, gate_players_door: 0x2f3133, gate_players_fascia: 0xc2cbd0, gate_players_fascia_low: 0xadbfd3, gate_players_walls: 0xd0d4d2,
  room_white_box: 0xccd1d0, room_lounge_wall: 0xc6cccb, room_lounge_floor: 0x8b8f8f, room_lounge_glass: 0x8fa294, room_lounge_dark: 0x2b2827, room_lounge_grey: 0x7f8b8c, room_lounge_pale: 0xb5c4c8, room_lounge_shade: 0x353535, room_lounge: 0x55534f,
  room_balcony: 0xb3bbc2, room_balcony_lip: 0xc9cfd2, room_balcony_floor: 0x9da2a4, room_balcony_under: 0x4b4b4a, room_balcony_stair: 0x9aa1a4, room_balcony_back: 0x7d7977, room_white_wall: 0xa9b1b7, room_white_plate: 0x5b4d4b,
  room_glass_strip: 0x0a0c10, room_glass_pale: 0x9ab4b5, room_glass_post: 0xb9c0c4, room_glass_eave: 0x9a9f9f, room_glass_under: 0x55595b, room_glass_blank: 0x9ba4a9,
  room_top_box: 0x9aa0a0, room_top_box_window: 0x111419, room_top_box_roof: 0xa9b1b4,
  room_super: 0x9fb0a6, room_super_door: 0xb9beb9, room_super_frame: 0x8f9695, room_super_terrace: 0x8a8387, room_super_side: 0x7c8385,
  seat_p1_p4_table: 0xa8a3a1, seat_p1_p4_front: 0xa8a1a3, seat_p5_p8_table: 0xb9b6b4, seat_p5_p8_front: 0xb9b6b9, seat_desk_shade: 0x4c4644,
  room_bench_roof: 0xcfe0e4, room_bench_seat: 0xb3202c,
  side_turf_edge: 0x5ea243, side_blue_band: 0x689a90, side_green_floor: 0x78b094,
  far_deck: 0xcac6bb, far_fields: 0xa9bd86, far_hills_se: 0x9fbfc3, far_hills_n: 0xb2d6ed, far_town: 0xcdd8e0, far_white_building_ne: 0xe4e8ea, far_white_building_nw: 0xc9d2da, far_bridge: 0xeef2f4, far_trees: 0x6f8f4c
}
export const clear = ['room_corner_pane', 'room_bench_roof']
export const ground = ['side_turf_edge', 'side_blue_band', 'side_green_floor']

const flatWall = (add, name, [x0, y0], [x1, y1], z0, z1, from = 0) => { const long = Math.hypot(x1 - x0, y1 - y0); add(name, [p3(x0, y0, z0), p3(x1, y1, z0), p3(x1, y1, z1), p3(x0, y0, z1)], [from, 0, from + long, 0, from + long, 1, from, 1]) }
const beside = ([x0, y0], [x1, y1]) => { const l = Math.hypot(x1 - x0, y1 - y0), [ux, uy] = [(x1 - x0) / l, (y1 - y0) / l]; return { long: l, at: (t, o) => [x0 + ux * t - uy * o, y0 + uy * t + ux * o] } }
function slab(add, name, line, [t0, t1], [o0, o1], [z0, z1], skip = ['bottom']) {
  const { at } = line, side = (key, p, q, from) => skip.includes(key) || flatWall(add, name, at(...p), at(...q), z0, z1, from), lid = (key, z) => { if (!skip.includes(key)) add(name, [[t0, o0], [t1, o0], [t1, o1], [t0, o1]].map(p => p3(...at(...p), z)), [t0, 0, t1, 0, t1, 1, t0, 1]) }
  side('front', [t0, o0], [t1, o0], t0); side('back', [t0, o1], [t1, o1], t0); side('start', [t0, o0], [t0, o1], 0); side('end', [t1, o0], [t1, o1], 0); lid('top', z1); lid('bottom', z0)
}

function ceiling(add, stand, near, far, spans) {
  const upper = deckOf(stand, stand === 'main' ? '2F後' : '2F前'), lower = deckOf(stand, '1F後'), { top } = C, inner = (u, z) => spot(upper, u, near, z), outer = u => spot(lower, locate(lower, spot(upper, u, far, top)).u, far, top)
  for (const [from, to] of spans) for (const [a, b] of pairs([...new Set([...facets(upper, from, to), ...spread(from, to, 24)])].sort((p, q) => p - q))) {
    add('room_concourse', [inner(a, top), inner(b, top), outer(b), outer(a)], [a, 0, b, 0, b, 1, a, 1]); add('room_concourse', [inner(a, top - 0.25), inner(b, top - 0.25), inner(b, top), inner(a, top)], [a, 0, b, 0, b, 1, a, 1])
  }
}
const longWalls = { back: C.recess.map(([x, wide]) => [-x, wide]), main: C.main.flatMap(([x, wide]) => [[-x, wide], [x, wide]]) }
export const sideU = [-1, 1]
export function recesses(stand) { return longWalls[stand].map(([u, wide]) => [u - wide / 2, u + wide / 2]).sort((a, b) => a[0] - b[0]) }
function concourse(add, fine) {
  const { floor, top, long: L, side: E } = C, z = [floor, top]
  for (const stand of ['back', 'main']) {
    const draw = onDeck(add, deckOf(stand, '1F後')), holes = recesses(stand), spans = stand === 'main' ? [[-L.end, -L.main_from], [L.main_from, L.end]] : [[-L.end, L.end]]
    for (const [from, to] of spans) {
      draw.band('room_concourse', [L.front, floor], [L.wall, floor], from, to);
      let u = from
      for (const [a, b] of holes.filter(([a]) => a > from && a < to)) {
        draw.band('room_concourse_wall', [L.wall, z[0]], [L.wall, z[1]], u, a); u = b
        for (const e of [a, b]) draw.fin('room_concourse_recess', e, [[L.wall, z[0]], [L.wall + L.deep, z[0]], [L.wall + L.deep, z[1]], [L.wall, z[1]]])
        draw.band('room_concourse_recess', [L.wall + L.deep, z[0]], [L.wall + L.deep, z[1]], a, b); draw.band('room_concourse', [L.wall, z[0]], [L.wall + L.deep, z[0]], a, b); draw.band('room_concourse', [L.wall, z[1] - 0.25], [L.wall + L.deep, z[1] - 0.25], a, b); draw.band('room_concourse_recess', [L.wall, z[1] - 0.25], [L.wall, z[1]], a, b)
      }
      draw.band('room_concourse_wall', [L.wall, z[0]], [L.wall, z[1]], u, to)
    }
  }
  ceiling(add, 'back', L.ceiling, L.wall, [[-L.roofed, L.roofed]]); ceiling(add, 'main', L.ceiling, L.wall, [[-L.roofed, -L.main_from], [L.main_from, L.roofed]])
  const main = onDeck(add, deckOf('main', '1F後')), back = L.wall + L.deep - 0.05
  for (const [x, wide, low, high] of C.mouth) for (const s of sideU) main.band('room_concourse_mouth', [back, low], [back, high], s * x - wide / 2, s * x + wide / 2)
  const [X, [X1, shut]] = E.wall, under = stadium.shell.stands.end_face.short
  for (const stand of ['north', 'south']) {
    const deck = deckOf(stand, '1F後'), upper = deckOf(stand, '2F前'), way = stand === 'north' ? 1 : -1, inner = E.inner[stand], put = (x, y) => [way * x, y], deep = u => { let [a, b] = [E.front, E.front + 40]; for (let i = 0; i < 20; i++) { const mid = (a + b) / 2; Math.abs(spot(deck, u, mid, 0).x) < X ? a = mid : b = mid } return b }
    const roofAt = ([x, y]) => { const { s } = locate(upper, { x, y, z: top }), i = under.findIndex(([v]) => v > s); if (i < 1) return top; const [[a, za], [b, zb]] = [under[i - 1], under[i]]; return mix(za, zb, (s - a) / (b - a)) }
    for (const [a, b] of pairs(facets(deck, -E.end, E.end))) add('room_concourse', [spot(deck, a, E.front, floor), spot(deck, b, E.front, floor), spot(deck, b, deep(b), floor), spot(deck, a, deep(a), floor)], [a, 0, b, 0, b, 1, a, 1])
    for (const s of sideU) {
      const [a, b, high] = [put(X, s * inner), put(X1, s * shut), put(mix(X, X1, 0.8), s * mix(inner, shut, 0.8))]
      flatWall(add, 'room_concourse_wall', a, b, floor, top); flatWall(add, 'room_concourse_wall', a, put(X + 0.5, s * inner), floor, top)
      add('room_concourse_wall', [p3(...high, top), p3(...b, top), p3(...b, roofAt(b)), p3(...high, roofAt(high))], [0, 0, 8, 0, 8, 1, 0, 1]); flatWall(add, 'room_concourse_wall', b, put(X1 + 0.3, s * shut), floor, roofAt(b))
      const [edge, flat] = under[4], far = range(9).map(i => put(mix(X, X1, i / 8), s * mix(inner, shut, i / 8))).filter(([x, y]) => locate(upper, { x, y, z: flat }).s > edge - 0.6), near = far.map(([x, y]) => spot(upper, locate(upper, { x, y, z: flat }).u, edge, flat))
      for (let i = 1; i < far.length; i++) add('room_concourse_wall', [near[i - 1], near[i], p3(...far[i], top), p3(...far[i - 1], top)], [0, 0, 1, 0, 1, 1, 0, 1])
    }
    const across = beside(put(X, -inner), put(X, inner)), at = y => y + inner
    flatWall(add, 'room_concourse_glass', across.at(0, -way * 0.35), across.at(across.long, -way * 0.35), floor, top)
    for (const z of [[floor, floor + 0.12], [top - 0.4, top]]) slab(add, 'room_concourse_frame', across, [0, across.long], [-0.05, 0.05], z)
    if (fine) for (const y of spread(-inner, inner, Math.round(2 * inner / E.mullion))) slab(add, 'room_concourse_frame', across, [at(y) - 0.03, at(y) + 0.03], [-0.05, 0.05], [floor + 0.12, top - 0.4], ['bottom', 'top', way > 0 ? 'front' : 'back'])
    const side = (list, name, o, z) => { for (const span of list) { const [a, b] = span.map(u => at(way > 0 ? -u : u)).sort((p, q) => p - q); slab(add, name, across, [a, b], [way * o, way * (o - 0.08)].sort((p, q) => p - q), z) } }
    side(E.panels[stand], 'room_concourse_panel', 0.3, [floor, top]); side(E.gaps[stand], 'room_concourse_gap', 0.16, [floor, top])
    const pen = onDeck(add, deck); for (const u of E.posts[stand]) for (const s of u ? sideU : [1]) pen.box('room_concourse_columns', [s * u - E.wide / 2, s * u + E.wide / 2], [E.post - E.wide / 2, E.post + E.wide / 2], [floor, top], ['bottom', 'top'])
    for (const u of E.piers) for (const s of sideU) { const { x, y } = spot(deck, s * u, E.pier, 0), n = fine ? 12 : 6, ring = range(n + 1).map(i => [x + E.wide / 2 * Math.cos(i / n * 2 * Math.PI), y + E.wide / 2 * Math.sin(i / n * 2 * Math.PI)]); for (const [p, q] of pairs(ring)) flatWall(add, 'room_concourse_columns', p, q, floor, roofAt([x, y]) + 0.3) }
    if (stand === 'south') {
      if (fine) for (const s of sideU) for (const [i, [a, b]] of E.brace.entries()) { const w = 0.16, [low, high] = i ? [floor, top] : [top, floor], at = (u, z) => spot(deck, s * u, E.pier + 0.4, z); add('room_concourse_brace', [at(a - w, low), at(a + w, low), at(b + w, high), at(b - w, high)]) }
      const { line, solid, z: [z0, z1, z2] } = E.stair; for (const s of sideU) for (const [i, [a, b]] of pairs(line.map(([x, y]) => put(x, y * s))).entries()) flatWall(add, 'room_concourse_stair', a, b, solid === i ? z0 : z1, z2)
    }
  }
}

// 四隅。line は P から Q への線で、外（客席の奥）が正の側。
export const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => {
  const put = ([x, y]) => [x * sx, y * sy], turn = sx * sy > 0 ? 1 : -1, key = `${sx > 0 ? 'north' : 'south'}_${sy > 0 ? 'back' : 'main'}`
  const inward = (a, b) => { const { long, at } = beside(put(a), put(b)); return { long, at: (t, o) => at(t, -turn * o) } }, line = inward(K.p, K.q)
  return { sx, sy, put, key, type: K.type[key], long: line.long, line, fold: inward(K.front, K.p) }
})
function cornerGates(add) {
  const [ux, uy] = [K.q[0] - K.f[0], K.q[1] - K.f[1]].map((v, i, both) => v / Math.hypot(...both)), away = K.back / ((ux * (K.p[1] - K.q[1]) - uy * (K.p[0] - K.q[0])) / -Math.hypot(K.p[0] - K.q[0], K.p[1] - K.q[1])), inside = [K.q[0] + ux * away, K.q[1] + uy * away], start = [K.q[0] - ux * 0.4, K.q[1] - uy * 0.4]
  const under = ([x, y]) => [x - uy * 0.5, y + ux * 0.5]
  for (const { put, key, type, line, long, fold, sx } of corners) {
    const [wide, thick, high] = K.pier, [low, top] = K.beam, ink = sx < 0 ? 'red' : 'white', [t0, t1, z0, z1] = K.sign[ink], [side, f0, f1] = K.fold, at = (t, o, z) => p3(...line.at(t, o), z), end = long + (inside[0] - K.q[0]) * -0.75 + (inside[1] - K.q[1]) * 0.661
    for (const quad of [[K.f, K.q, K.p, K.front], [under(K.f), under(K.q), K.q, K.f]]) add('gate_corner_floor', quad.map(put).map(([x, y]) => p3(x, y, 0.012)), [0, 0, 1, 0, 1, 1, 0, 1])
    for (const o of [0, side]) add('gate_corner_recess', [[0, o, 0], [fold.long, o, 0], [fold.long, o, f1], [0, o, f0]].map(([t, o, z]) => p3(...fold.at(t, o), z)), [0, 0, fold.long, 0, fold.long, 1, 0, 1])
    add('gate_corner_beam', [[0, -0.03, f0], [fold.long, -0.03, f1], [fold.long, side, f1], [0, side, f0]].map(([t, o, z]) => p3(...fold.at(t, o), z)), [0, 0, fold.long, 0, fold.long, 1, 0, 1])
    slab(add, 'gate_corner_piers', fold, [-0.05, wide], [-0.06, thick], [0, high])
    if (type === 'wall') slab(add, 'gate_corner_wall', line, [0, long + 0.1], [0, 0.4], [0, K.wall])
    else {
      const mouth = type === 'tunnel' ? K.tunnel : 0, back = type === 'tunnel' ? 'gate_corner_back' : 'gate_corner_recess', dark = 'gate_corner_tunnels', deep = mouth ? K.deep : K.back
      slab(add, 'gate_corner_beam', line, [-0.1, long + 0.1], [0, 0.8], [low, top], [])
      add('gate_corner_floor', [at(0, 0, 0.012), at(long, 0, 0.012), at(end, K.back, 0.012), at(0, K.back, 0.012)], [0, 0, long, 0, long, 1, 0, 1])
      add(dark, [at(0, 0.8, low), at(end, 0.8, low), at(end, deep, low), at(0, deep, low)], [0, 0, long, 0, long, 1, 0, 1])
      flatWall(add, back, line.at(mouth, K.back), line.at(end, K.back), 0, low); flatWall(add, back, put(start), put(inside), 0, low); flatWall(add, mouth ? dark : back, line.at(0, 0), line.at(0, deep), 0, low)
      if (mouth) { add('gate_corner_floor', [at(0, K.back, 0.012), at(mouth, K.back, 0.012), at(mouth, deep, 0.012), at(0, deep, 0.012)], [0, 0, mouth, 0, mouth, 1, 0, 1]); flatWall(add, dark, line.at(mouth, K.back), line.at(mouth, deep), 0, low); flatWall(add, dark, line.at(0, deep), line.at(mouth, deep), 0, low) }
      if (key === K.lamp_at) { const [t, wide] = K.groove; slab(add, 'gate_corner_tunnels', line, [t - wide / 2, t + wide / 2], [K.back - 0.12, K.back], [0, low], ['bottom', 'top', 'back']) }
    }
    slab(add, ink === 'red' ? 'gate_corner_signs' : 'gate_corner_signs_white', line, [t0, t1], [-0.1, 0], [z0, z1], ['back'])
  }
  const { put } = corners.find(c => c.type === 'recess'), [a, b, high] = K.door, line = beside(put(a), put(b)); slab(add, 'gate_corner_door', line, [0, line.long], [-0.08, 0.05], [0, high], ['back', 'bottom'])
}
export const paneTop = key => key === K.hut.at ? K.glass.z[1] : K.glass.low
export const paneLine = key => key === K.hut.at ? K.glass.line.slice(0, 2) : K.glass.line
function cornerRooms(add, fine) {
  const { glass: { z }, hut, column: [cx, cy, r] } = K
  for (const { put, sx, sy, key } of corners) {
    for (const [a, b] of pairs(paneLine(key))) flatWall(add, 'room_corner_pane', put(a), put(b), z[0], paneTop(key))
    if (key === hut.at) { const box = beside(put(hut.line[0]), put(hut.line[1])); slab(add, 'room_corner_hut', { at: (t, o) => box.at(t, sx * sy * o) }, [0, box.long], [0, hut.deep], [C.floor, hut.top]) }
    if (key !== hut.at) { const [a, b] = K.side.map(put), wall = beside(a, b); slab(add, 'room_concourse_columns', { at: (t, o) => wall.at(t, sx * sy * o) }, [0, wall.long], [0, 0.3], [C.floor, hut.top]) }
    const n = fine ? 12 : 6, ring = range(n + 1).map(i => [cx * sx + r * Math.cos(i / n * 2 * Math.PI), cy * sy + r * Math.sin(i / n * 2 * Math.PI)]); for (const [p, q] of pairs(ring)) flatWall(add, 'room_corner_column', p, q, C.floor, hut.top)
  }
}

function playersGate(add) {
  const { x: [x0, x1], door, open, fascia: [f0, f1], split, walls, low, high, thick } = G, edge = -43.6
  block(add, 'gate_players_door', [x0, x1], [door - 0.1, door], [0, open], ['low_y', 'bottom', 'top']); add('gate_players', [p3(-2.8, edge, 0.012), p3(2.7, edge, 0.012), p3(x1, door, 0.012), p3(x0, door, 0.012)], [0, 0, 5, 0, 5, 6, 0, 6])
  block(add, 'gate_players_fascia', [x0 - 0.5, x1 + 0.5], [door - 1.2, door + 0.35], [split, f1], ['bottom', 'low_y']); block(add, 'gate_players_fascia_low', [x0 - 0.5, x1 + 0.5], [door - 0.6, door + 0.28], [f0, split], ['low_y', 'top'])
  for (const [i, [x, y]] of walls.entries()) {
    const s = i ? 1 : -1, near = [x, y], far = [i ? x1 : x0, door + 0.28], out = ([a, b]) => [a + s * thick, b], face = (p, q) => add('gate_players_walls', [p3(...p, 0), p3(...q, 0), p3(...q, high), p3(...p, low)], [0, 0, 4, 0, 4, 1, 0, 1])
    face(near, far); face(out(near), out(far)); add('gate_players_walls', [p3(...near, low), p3(...out(near), low), p3(...out(far), high), p3(...far, high)]); flatWall(add, 'gate_players_walls', near, out(near), 0, low)
  }
}

const panel = (add, name, [x0, x1], y, [z0, z1]) => add(name, [p3(x0, y, z0), p3(x1, y, z0), p3(x1, y, z1), p3(x0, y, z1)], [x0, 0, x1, 0, x1, 1, x0, 1])
function mainRooms(add, fine) {
  const { white_box: X, lounge_wall: V, lounge: L, balcony: Y, stair: R, white_wall: A, strip: T, pilaster: [px, pw], top_box: O } = M
  { const [x0, x1] = X.x, f = X.front, t = 0.16; block(add, 'room_white_box', [x0, x1], [f - t, f], X.z); for (const x of [x0, x1 - t]) block(add, 'room_white_box', [x, x + t], [f, X.side], X.z, ['bottom', 'low_y']) }
  { const [x0, x1] = V.x, b = V.front - V.thick; block(add, 'room_lounge_wall', [x0, x1], [b, V.front], V.z); const [a, c] = V.outer; for (const s of sideU) { block(add, 'room_lounge_wall', [s * a, s * c].sort((p, q) => p - q), [b, V.front], [V.z[0], V.outer_top]); const e = s < 0 ? x0 : x1; add('room_lounge_shade', [p3(e, V.front + 1.5, 9.9), p3(s * a, V.front + 1.5, 9.9), p3(s * a, b, L.z[0]), p3(e, b, L.z[0])]) } }
  {
    const y = L.front, [z0, z1] = L.z, [out] = L.south, last = L.north[1], b = V.front - V.thick
    add('room_lounge_floor', [p3(out, b + 0.3, z0 - 0.02), p3(last, b + 0.3, z0 - 0.02), p3(last, y - 0.6, z0 - 0.02), p3(out, y - 0.6, z0 - 0.02)])
    for (const [a, c] of L.glass) { panel(add, 'room_lounge_glass', [a, c], y - 0.1, [z0, z1]); block(add, 'room_lounge', [a - 0.02, c + 0.02], [y - 0.1, y - 0.02], [z0, z0 + 0.1], ['low_y', 'bottom']); if (fine) for (const x of spread(a, c, L.panes)) block(add, 'room_lounge', [x - 0.03, x + 0.03], [y - 0.1, y - 0.03], [z0, z1], ['low_y', 'bottom', 'top']) }
    const [d0, d1] = L.door; panel(add, 'room_lounge_dark', [d0, d1], y - 0.35, [z0, z1 - 0.35]); block(add, 'room_lounge', [d0, d1], [y - 0.35, y], [z1 - 0.35, z1], ['low_y', 'top']); for (const [a, c] of [[L.glass[0][1], d0], [d1, L.glass[1][0]]]) block(add, 'room_lounge', [a, c], [y - 0.4, y + 0.06], [z0, z1], ['low_y', 'bottom', 'top'])
    for (const [a, c] of L.side) panel(add, 'room_lounge_dark', [a, c], y - 0.6, [z0, z1])
    for (const [span, high, name] of [[L.south, L.south_top, 'room_lounge_grey'], [L.north, L.north_top, 'room_lounge_pale']]) { const [a, c] = span; panel(add, name, span, y - 0.3, [z0, high]); block(add, 'room_lounge_shade', span, [y - 0.4, y - 0.05], [high, z1], ['low_y', 'top', 'low_x', 'high_x']); if (fine) for (const x of spread(a, c, 4)) block(add, 'room_lounge', [x - 0.04, x + 0.04], [y - 0.3, y - 0.2], [z0, high], ['low_y', 'bottom', 'top']) }
    for (const x of [out - 0.1, last + 0.1]) add('room_lounge_shade', [p3(x, y + 0.6, z0), p3(x, -72, z0), p3(x, -72, z1), p3(x, y + 0.6, z1)])
    for (const [a, c] of [[L.south[1], L.side[0][0]], [L.side[0][1], L.glass[0][0]], [L.glass[1][1], L.side[1][0]], [L.side[1][1], L.north[0]]]) block(add, 'room_lounge', [a, c].sort((p, q) => p - q), [y - 0.62, y - 0.02], [z0, z1], ['low_y', 'bottom', 'top'])
  }
  {
    const [x0, x1] = Y.x, f = Y.front, [z0, z1] = Y.z, b = f - Y.thick, w = A.y
    block(add, 'room_balcony', [x0, x1], [b, f], [z0, z1], ['bottom']); for (const x of [x0, x1 - Y.thick]) block(add, 'room_balcony', [x, x + Y.thick], [w, b], [z0, z1], ['bottom', 'low_y'])
    block(add, 'room_balcony_lip', [x0 - 0.05, x1 + 0.05], [f, f + 0.07], [z0, z0 + 0.16], ['low_y']); block(add, 'room_balcony_lip', [x0 - 0.05, x1 + 0.05], [b - 0.05, f + 0.05], [z1 - 0.07, z1 + 0.01], [])
    add('room_balcony_floor', [p3(x0, b, Y.floor), p3(x1, b, Y.floor), p3(x1, w, Y.floor), p3(x0, w, Y.floor)]); add('room_balcony_under', [p3(-px, f, L.z[1] + 0.05), p3(px, f, L.z[1] + 0.05), p3(px, w - 1, L.z[1] + 0.05), p3(-px, w - 1, L.z[1] + 0.05)].map((p, i) => i < 2 ? { ...p, y: f - 0.02 } : p))
    block(add, 'room_balcony_lip', [-px, x0], [w, w + 0.18], [A.z[0], A.z[0] + 0.2], ['low_y', 'bottom'])
  }
  {
    const [[x0, x1], [y0, y1], z] = R.roof; block(add, 'room_balcony_stair', [x0, x1], [y1, y0], z, []); panel(add, 'room_balcony_back', [x0 - 0.1, px], R.back, [R.floor, z[0] + 0.02]); block(add, 'room_balcony_lip', [x0, px], [y1 - 0.2, Y.front - 0.35], [R.floor - 0.3, R.floor], ['low_y', 'bottom'])
    const [[a, za], [c, zc]] = R.slope, y = A.y + 1.15, side = v => [p3(a, v, za), p3(c, v, za), p3(c, v, zc + 0.95), p3(a, v, za + 0.95)]; add('room_balcony_stair', side(y)); add('room_balcony_stair', side(y - 0.12)); add('room_balcony_stair', [p3(a, y, za + 0.95), p3(c, y, zc + 0.95), p3(c, y - 0.12, zc + 0.95), p3(a, y - 0.12, za + 0.95)])
    const n = fine ? 8 : 3; for (const i of range(n)) { const [u0, u1] = [i, i + 1].map(k => mix(a, c, k / n)), h = mix(za, zc, (i + 1) / n); block(add, 'room_balcony_floor', [u0, u1], [A.y, y - 0.12], [mix(za, zc, i / n), h], ['bottom', 'low_y', 'high_y', 'high_x']) }
    for (const x of [c, px]) add('room_balcony_stair', [p3(x, R.back, zc), p3(x, A.y, zc), p3(x, A.y, z[1]), p3(x, R.back, z[1])])
  }
  {
    const [x0] = A.x, x1 = px; panel(add, 'room_white_wall', [x0, x1], A.y, A.z); if (fine) for (const [a, c, z0, z1] of M.plates) block(add, 'room_white_plate', [a, c], [A.y, A.y + 0.05], [z0, z1], ['low_y'])
    const [z0, z1] = T.z, y = T.y, deep = y - 0.4, [p0, p1] = T.pale
    block(add, 'room_glass_post', [x0, x1], [deep, y + 0.05], [z0 - 0.1, z0], ['low_y', 'bottom']); panel(add, 'room_glass_pale', [p0, p1], y - 0.12, T.z); panel(add, 'room_glass_strip', [p1, T.blank[0]], deep, T.z); block(add, 'room_glass_blank', [T.blank[0] - 0.01, T.blank[1] + 0.01], [deep, y - 0.05], T.z, ['low_y', 'bottom', 'top'])
    if (fine) for (const x of [...spread(p0, p1, 6), ...T.bars]) block(add, 'room_glass_post', [x - 0.045, x + 0.045], [deep, y - 0.04], T.z, ['low_y', 'bottom', 'top']); for (const span of T.posts) block(add, 'room_glass_post', span, [deep, y], T.z, ['low_y', 'bottom', 'top']); block(add, 'room_glass_post', [p1 - 0.06, p1 + 0.16], [deep, y], T.z, ['low_y', 'bottom', 'top'])
    block(add, 'room_glass_eave', [-px, px], [y - 1.6, T.eave], [z1, T.top], ['low_y', 'bottom']); add('room_glass_under', [p3(-px, T.eave, z1), p3(px, T.eave, z1), p3(px, deep, z1 - 0.02), p3(-px, deep, z1 - 0.02)])
    for (const s of sideU) block(add, 'room_glass_blank', [s * px - pw / 2, s * px + pw / 2], [y - 1.22, y + 0.55], [A.z[0], T.top + 0.25], ['bottom'])
  }
  {
    const [x0, x1] = O.x, [z0, z1] = O.z, [a, c] = O.window, [s0, s1] = O.sill, f = O.front; for (const span of [[x0, a], [c, x1]]) block(add, 'room_top_box', span, [O.back, f], O.z, ['low_y', 'bottom']); block(add, 'room_top_box', [a, c], [f - 0.3, f], [z0, s0], ['low_y', 'bottom']); block(add, 'room_top_box', [a, c], [f - 0.3, f], [s1, z1], ['low_y', 'top'])
    panel(add, 'room_top_box_window', [a, c], f - 0.18, O.sill);
    const middle = (a + c) / 2; block(add, 'room_top_box', [middle - 0.16, middle + 0.16], [f - 0.18, f], O.sill, ['low_y', 'top', 'bottom']); if (fine) for (const x of [...spread(a, middle, 3).slice(1, -1), ...spread(middle, c, 3).slice(1, -1)]) block(add, 'room_top_box_roof', [x - 0.03, x + 0.03], [f - 0.18, f - 0.12], O.sill, ['low_y', 'top', 'bottom'])
    const { x: [r0, r1], low, high, thick } = O.cover, up = ([y, z], x, drop = 0) => p3(x, y, z - drop), plate = (...p) => add('room_top_box_roof', p)
    plate(up(low, r0), up(low, r1), up(high, r1), up(high, r0)); plate(up(low, r0, thick), up(low, r1, thick), up(high, r1, thick), up(high, r0, thick)); for (const e of [low, high]) plate(up(e, r0, thick), up(e, r1, thick), up(e, r1), up(e, r0)); for (const x of [r0, r1]) plate(up(low, x, thick), up(high, x, thick), up(high, x), up(low, x))
    for (const x of spread(r0 + 0.3, r1 - 0.3, fine ? 7 : 3)) block(add, 'room_top_box', [x - 0.05, x + 0.05], [low[0] - 0.25, low[0] - 0.15], [z1, low[1]], ['top', 'bottom'])
  }
}

const extra = kind => stadium.shell.chairs.extra.filter(e => e.kind === kind && e.stand === 'main')
const [box] = extra('seat_box_front'), boxDeck = deckOf('main', box.part)
export const rooms = box.runs.map(([a, b], i, all) => {
  const near = (j, mine, theirs) => { const other = all[j]; return other && Math.sign(other[0]) === Math.sign(a) ? (mine + other[theirs]) / 2 : null }, inner = M.pilaster[0] + 0.25
  return { run: [a, b], from: near(i - 1, a, 1) ?? (a > 0 ? inner : a - 0.5), to: near(i + 1, b, 0) ?? (b < 0 ? -inner : b + 0.5) }
})
export const wings = [-1, 1].map(s => { const list = rooms.filter(r => Math.sign(r.run[0]) === s); return [Math.min(...list.map(r => r.from)), Math.max(...list.map(r => r.to))] })
export const terrace = box.rows.map(([row, z]) => ({ at: boxDeck.line(row).at, z }))
function superRooms(add, fine) {
  const draw = onDeck(add, boxDeck), last = terrace.at(-1), G0 = B.glass
  for (const [a, b] of wings) {
    draw.box('room_super_frame', [a, b], [G0 - 0.1, G0 + 0.06], [last.z, last.z + 0.1], ['bottom', 'back']); draw.box('room_super_frame', [a, b], [G0 - 0.05, G0 + 0.06], [B.top - 0.14, B.top - 0.01], ['back'])
    const e = a > 0 ? a : b, [low, front, back] = B.fin, t = 0.18, side = u => [[B.front - 0.35, low], [G0, low], [G0, back], [G0 - 0.4, back], [B.front - 0.35, front]].map(([s, z]) => spot(boxDeck, u, s, z))
    for (const u of [e, e - Math.sign(e) * t]) { const [p, q, r, v, w] = side(u); add('room_super_side', [p, q, r, v]); add('room_super_side', [p, v, w, w]) }
    draw.band('room_super_side', [B.front - 0.35, front], [G0 - 0.4, back], ...[e - Math.sign(e) * t, e].sort((p, q) => p - q)); draw.band('room_super_side', [B.front - 0.35, low], [B.front - 0.35, front], ...[e - Math.sign(e) * t, e].sort((p, q) => p - q))
  }
  for (const [i, { run: [r0, r1], from, to }] of rooms.entries()) {
    const door = [to - B.wall / 2 - B.door, to - B.wall / 2]
    draw.band('room_super', [G0, last.z + 0.1], [G0, B.top - 0.14], from, door[0]); draw.box('room_super_door', [door[0] - 0.012, door[1] + 0.012], [G0 - 0.05, G0], [last.z + 0.08, B.top - 0.14], ['back', 'bottom', 'top'])
    if (fine) for (const u of [(from + door[0]) / 2, door[0]]) draw.box('room_super_frame', [u - 0.03, u + 0.03], [G0 - 0.07, G0], [last.z + 0.1, B.top - 0.14], ['back', 'bottom', 'top'])
    if (rooms[i + 1] && Math.sign(rooms[i + 1].run[0]) === Math.sign(r0)) {
      const { high, low, gap: [off, wide] } = B.screen, floorAt = s => terrace[0].z + (s - terrace[0].at) * (last.z - terrace[0].z) / (last.at - terrace[0].at), [v0, v1] = [to - B.wall / 2, to + B.wall / 2], cuts = terrace.map(({ at }) => at + off)
      for (const [k, c] of cuts.entries()) {
        const s0 = c + wide / 2, s1 = k + 1 < cuts.length ? cuts[k + 1] - wide / 2 : G0, [b0, b1, t0, t1] = [floorAt(s0) + low, floorAt(s1) + low, floorAt(s0) + high, floorAt(s1) + high]
        for (const v of [v0, v1]) draw.fin('room_super_terrace', v, [[s0, b0], [s1, b1], [s1, t1], [s0, t0]])
        draw.band('room_super_frame', [s0, t0], [s1, t1], v0, v1); if (fine) for (const [s, z0, z1] of [[s0, b0, t0], ...(s1 < G0 ? [[s1, b1, t1]] : [])]) draw.band('room_super_terrace', [s, z0], [s, z1], v0, v1)
      }
    }
  }
}
function pressDesks(add, fine) {
  for (const [kind, open] of [['seat_p1_p4', 0], ['seat_p5_p8', D.open]]) for (const { part, rows, runs } of extra(kind)) {
    const deck = deckOf('main', part), draw = onDeck(add, deck)
    for (const [row, z] of rows) for (const [a, b] of runs) {
      const { at, floor } = deck.line(row), low = z ?? floor, s = at - D.front, e = 0.08, back = s + D.depth, under = low + D.high - 0.05, foot = low + open
      draw.box(kind + '_table', [a - e, b + e], [s, back], [under, low + D.high], fine ? [] : ['bottom', 'left', 'right', 'back']); draw.band(kind + '_front', [s + 0.04, foot], [s + 0.04, under], a - e, b + e)
      if (open) draw.band('seat_desk_shade', [back - 0.05, low], [back - 0.05, under], a - e, b + e)
      if (fine) for (const u of [a - e + 0.03, b + e - 0.03]) draw.fin('seat_desk_shade', u, [[s + 0.04, foot], [back - 0.06, foot], [back - 0.06, under], [s + 0.04, under]])
    }
  }
}

// ベンチの断面。後ろの足もとから、背、丸い肩、前の軒まで。[芝の側への長さ, 高さ]
export const hood = [[0, 0.12], [0, 1.25], [0.12, 1.62], [0.36, 1.87], [0.7, 1.98], [1.05, 1.96], [1.3, 1.86]].map(([a, z]) => [a * W.deep / 1.25, z * W.high / 1.98])
function benches(add) {
  for (const [x0, x1] of W.x) {
    for (const [[a, za], [b, zb]] of pairs(hood)) add('room_bench_roof', [p3(x0, W.back + a, za), p3(x1, W.back + a, za), p3(x1, W.back + b, zb), p3(x0, W.back + b, zb)], [x0, 0, x1, 0, x1, 1, x0, 1])
    for (const x of [x0, x1]) add('room_bench_roof', [p3(x, W.back, 0.12), p3(x, W.back + W.deep * 0.62, 0.12), p3(x, W.back + W.deep * 0.62, 1.93), p3(x, W.back, 1.25)], [0, 0, 1, 0, 1, 1, 0, 1])
    block(add, 'room_bench_seat', [x0 + 0.15, x1 - 0.15], [W.back + 0.22, W.back + 0.68], [0.36, 0.44], []); block(add, 'room_bench_seat', [x0 + 0.15, x1 - 0.15], [W.back + 0.14, W.back + 0.22], [0.44, 0.86], [])
  }
}

function floors(add) {
  const { lawn: [lx, ly], corner, band } = stadium.shell.turf, [wide, round] = S.ground.round, z = -0.02
  const loop = (hx, hy, r) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], q) => range(5).map(i => { const a = (sx * sy > 0 ? i : 4 - i) / 4 * Math.PI / 2; return p3(sx * (hx - r + r * Math.cos(a)), sy * (hy - r + r * Math.sin(a)), z) }))
  const rings = [loop(52.5, 34, 0.01), loop(lx, ly, corner), loop(band, wide, round), loop(71, 45.05, 9)]
  for (const [i, name] of ground.entries()) for (const k of range(20)) { const [a, b] = [rings[i], rings[i + 1]], j = (k + 1) % 20; add(name, [a[k], a[j], b[j], b[k]]) }
}

const polar = (deg, far, z) => p3(far * Math.cos(deg * rad), far * Math.sin(deg * rad), z)
function outside(add, fine) {
  const { eye, range: R, land, deck, town } = F, step = fine ? 6 : 15, turns = spread(0, 360, 360 / step), edge = deg => { const [c, s] = [Math.cos(deg * rad), Math.sin(deg * rad)].map(Math.abs), corner = 1 / Math.max(c / 100, s / 73.5); return Math.min(corner, 96 / (c * 0.72 + s * 0.72)) }
  for (const [a, b] of pairs(turns)) {
    add('far_deck', [polar(a, edge(a), deck.z), polar(b, edge(b), deck.z), polar(b, deck.radius, deck.z), polar(a, deck.radius, deck.z)]); add('far_deck', [polar(a, deck.radius, land - 0.5), polar(b, deck.radius, land - 0.5), polar(b, deck.radius, deck.z), polar(a, deck.radius, deck.z)])
    for (const [near, far] of [[deck.radius - 2, 520], [520, 1200], [1200, R + 60]]) add('far_fields', [polar(a, near, land), polar(b, near, land), polar(b, far, land), polar(a, far, land)])
  }
  for (const name of ['hills_se', 'hills_n']) for (const [[a, ea], [b, eb]] of pairs(F[name])) for (const [p, q] of pairs(spread(0, 1, fine ? 3 : 1))) {
    const at = k => polar(mix(a, b, k), R, eye + R * Math.tan((mix(ea, eb, k) + (k % 1 ? 0.09 * (odd(a + k * 7) - 0.5) : 0)) * rad)), [d, e] = [at(p), at(q)]; add(`far_${name}`, [{ ...d, z: land }, { ...e, z: land }, e, d], [mix(a, b, p), 0, mix(a, b, q), 0, mix(a, b, q), 1, mix(a, b, p), 1])
  }
  for (const [from, to] of [[54, 84], [156, 344]]) for (const [a, b] of pairs(spread(from, to, Math.round((to - from) / 4)))) { const [za, zb] = [a, b].map(v => eye + R * Math.tan((0.15 + 0.25 * odd(Math.round(v))) * rad)); add('far_hills_n', [polar(a, R, land), polar(b, R, land), polar(b, R, zb), polar(a, R, za)], [a, 0, b, 0, b, 1, a, 1]) }
  for (const [from, to] of town.arcs) for (const [i, [a, b]] of pairs(spread(from, to, Math.round((to - from) / (fine ? 1.4 : 4)))).entries()) { const pick = odd(i + from), far = town.range + 260 * odd(i * 3 + from), h = mix(town.z[0], town.z[1], pick * pick * pick) * (odd(i + 7) > 0.25 ? 1 : 0.55); add('far_town', [polar(a, far, land), polar(b - 0.12, far, land), polar(b - 0.12, far, h), polar(a, far, h)], [i * 100, 0, i * 100 + (b - a) * rad * far, 0, i * 100 + (b - a) * rad * far, h, i * 100, h]) }
  const house = (name, { at: [x, y], size: [w, d], turn, z: [z0, z1] }) => { const line = beside([x - Math.cos(turn * rad) * w / 2, y - Math.sin(turn * rad) * w / 2], [x + Math.cos(turn * rad) * w / 2, y + Math.sin(turn * rad) * w / 2]); slab(add, name, line, [0, w], [-d / 2, d / 2], [z0, z1]) }
  house('far_white_building_ne', F.building_ne); house('far_white_building_nw', F.building_nw); { const [at, size, z] = F.building_nw.side; house('far_white_building_nw', { at, size, turn: F.building_nw.turn, z }) }
  { const { arches, z: [z0, z1], deck: road, wide } = F.bridge, n = fine ? 20 : 8; for (const [p, q] of arches) { const at = t => [mix(p[0], q[0], t), mix(p[1], q[1], t)], rise = t => z0 + (z1 - z0) * (1 - (2 * t - 1) ** 2), line = beside(p, q); for (const [a, b] of pairs(spread(0, 1, n))) for (const o of [-wide / 2, wide / 2]) { const [c, d] = [line.at(a * line.long, o), line.at(b * line.long, o)]; add('far_bridge', [p3(...c, rise(a) - wide), p3(...d, rise(b) - wide), p3(...d, rise(b)), p3(...c, rise(a))]) } for (const [a, b] of pairs(spread(0, 1, n))) { const [c, d, e, f] = [[a, -1], [b, -1], [b, 1], [a, 1]].map(([t, o]) => line.at(t * line.long, o * wide / 2)); add('far_bridge', [p3(...c, rise(a)), p3(...d, rise(b)), p3(...e, rise(b)), p3(...f, rise(a))]) } flatWall(add, 'far_bridge', at(-0.1), at(1.1), road - 1.4, road) } }
  const cut = fine ? [[0.1, 0.62], [0.32, 0.98], [0.6, 1], [0.84, 0.66], [1, 0.12]] : [[0.1, 0.8], [0.6, 1], [1, 0.3]], n = fine ? 9 : 5
  for (const [i, [x, y, top, r]] of F.trees.entries()) { const tall = r * 1.9, low = top - tall, at = (k, j) => { const [h, w] = cut[j], a = k / n * 2 * Math.PI, bump = 0.86 + 0.3 * odd(i * 31 + (k % n) * 7 + j * 3); return p3(x + Math.cos(a) * r * w * bump, y + Math.sin(a) * r * w * bump, low + tall * h) }; for (const j of range(cut.length - 1)) for (const k of range(n)) add('far_trees', [at(k, j), at(k + 1, j), at(k + 1, j + 1), at(k, j + 1)], [i * 10 + k, cut[j][0], i * 10 + k + 1, cut[j][0], i * 10 + k + 1, cut[j + 1][0], i * 10 + k, cut[j + 1][0]]) ; flatWall(add, 'far_trees', [x - 0.2, y], [x + 0.2, y], F.deck.z - 2, low + tall * 0.2, i * 10) }
}

export function build(add, fine) {
  concourse(add, fine); cornerGates(add); cornerRooms(add, fine); playersGate(add); mainRooms(add, fine); superRooms(add, fine); pressDesks(add, fine); benches(add); floors(add); outside(add, fine)
}
