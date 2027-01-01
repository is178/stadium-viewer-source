import { bayEdges, cornerFloor, cornerFront, d, lap, lowerFloor, lowerFront, parapetAbove, stadium, upperBay, upperFloor, upperFront } from './geometry.js'
import { aisles, beside, blocks, decks, mix, onDeck, pairs, spot } from './pen.js'

export const light = {
  step_tier_lower: 0x8e8b84, step_tier_upper: 0xaaa89f, step_tier_corner: 0x8e8b84, step_aisle_lower: 0xa09c93, step_aisle_upper: 0xb9b6ac, step_walk_lower: 0x9a968d, step_walk_upper: 0xb0ada4, step_riser_upper: 0xb3aea4, step_riser_shade: 0x3a3835, step_landing_upper: 0xc9c8c6, step_front_platform: 0xa09c93, step_press: 0xb2afa6, screen_side_steps: 0xa39c91,
  side_main_passage: 0x9a9589, seat_wheelchair_floor: 0x9a9c9b, seat_wheelchair_curb: 0x868886, step_front_back: 0x3e3d39, step_upper_under: 0x77736d,
  wall_front_main: 0xc6c3bd, wall_front_back: 0xbbb4a9, wall_front_back_low: 0xc0bbb4, wall_front_back_inner: 0x81766a, wall_front_back_top: 0x4e4943, wall_front_north: 0xc3bbb0, wall_front_south: 0xbfb8ae, wall_end_box: 0x9da2a5, wall_end_door: 0xc3bbb0, wall_main_window: 0x121314, wall_main_blind: 0xb5b2ac, gate_main_side: 0x8d9698, gate_main_center: 0xb9b6b0,
  side_stand_flank: 0xa9a49a, wall_lower_back: 0xc4c0b9, wall_main_vip_front: 0xd2d0cb, wall_main_exec_end: 0xc4c1ba, gate_main_vip: 0xd4d3ce,
  side_corner_seat_backwall: 0xc9ccc9, side_corner_seat_sidewall: 0xb9b7b0, side_corner_front_wall: 0xc4c5c3, step_corner_landing: 0xa19d95,
  wall_upper_cap: 0xe6dfd4, wall_upper_led: 0x25282e, wall_upper_foot: 0xd0c8be, wall_upper_soffit: 0x6b5c56, wall_main_white_infill: 0xe1e6eb, roof_back_parapet: 0xaeb0b0, step_aisle_upper_end: 0x9a9b9a,
  gate_mid_mouth: 0xa9a498, gate_mid_door: 0xb6babb, gate_upper_mouth: 0xc9c5bc, gate_upper_panel: 0xc9c7c3, gate_dark: 0x141517, gate_upper_door: 0x55595b
}

const own = stadium.shell.stands, { lower, upper } = stadium, { walks, aisle, front_wall: wall, flank, back_wall: rear, corner, mouth_lower: mid, mouth_upper: high, exec, vip, upper_wall: brow, parapet } = own
const table = ([at, ...lists], v) => { const i = Math.max(0, Math.min(at.length - 2, at.findLastIndex(a => a <= v))), k = Math.max(0, Math.min(1, (v - at[i]) / (at[i + 1] - at[i]))); return lists.map(list => mix(list[i], list[i + 1], k)) }
const of = (edge, s) => typeof edge === 'function' ? edge(s) : edge
const without = (from, to, cuts) => { const left = []; let at = from; for (const [a, b] of cuts.filter(([a, b]) => b > from && a < to).sort((p, q) => p[0] - q[0])) { if (a > at + 1e-6) left.push([at, a]); at = Math.max(at, b) } if (to > at + 1e-6) left.push([at, to]); return left }

function sheet(add, deck, name, [s0, z0], [s1, z1], from, to) {
  const [a0, a1, b0, b1] = [of(from, s0), of(from, s1), of(to, s0), of(to, s1)], inner = deck.facets((a0 + a1) / 2, (b0 + b1) / 2).slice(1, -1), near = Math.min(s0, s1)
  for (const [p, q] of pairs([[a0, a1], ...inner.map(u => [u, u]), [b0, b1]])) if (q[0] - p[0] > 1e-6 || q[1] - p[1] > 1e-6) {
    const [u, v] = [deck.run(Math.min(...p), near), deck.run(Math.max(...q), near)]; add(name, [spot(deck, p[0], s0, z0), spot(deck, q[0], s0, z0), spot(deck, q[1], s1, z1), spot(deck, p[1], s1, z1)], [u, 0, v, 0, v, 1, u, 1])
  }
}
const fin = (add, deck, name, u, corners) => add(name, corners.map(([s, z]) => spot(deck, of(u, s), s, z)), corners.flatMap(([s], i) => [s, i >> 1]))
function block(add, deck, name, [u0, u1], [s0, s1], [z0, z1]) {
  sheet(add, deck, name, [s0, z0], [s0, z1], u0, u1); sheet(add, deck, name, [s0, z1], [s1, z1], u0, u1)
  for (const u of [u0, u1]) fin(add, deck, name, u, [[s0, z0], [s1, z0], [s1, z1], [s0, z1]])
}

const flip = name => name === 'south' ? ([a, b]) => [-b, -a] : list => list
const straight = Object.fromEntries(['main', 'north', 'back', 'south'].map(name => {
  const side = name === 'main' || name === 'back', kind = side ? 'side' : 'goal', turn = flip(name), { inner, from, to } = flank[kind], ends = turn(side ? [-inner, inner] : inner), nose = turn(side ? [-wall.ends.side, wall.ends.side] : wall.ends.goal), face = lower.stands[name].wall, start = face + wall.thick
  const edge = i => s => s >= from ? ends[i] : mix(nose[i], ends[i], (s - start) / (from - start))
  return [name, { name, side, deck: decks[name], ends, from, to, face, start, right: edge(0), left: edge(1), first: name === 'back' ? 2 : 1 }]
}))
const LAST = 29, turnRow = lower.walk_after, front = (name, row) => lowerFront(name, row), backOf = (name, row) => lowerFront(name, row) + d.row_depth
export function flankTop(name, s) {
  const start = front(name, 1), turn = front(name, turnRow + 1), low = v => lowerFloor(1) + (v - start) * d.lower_front_rise / d.row_depth, up = v => lowerFloor(turnRow + 1) + (v - turn) * d.lower_back_rise / d.row_depth
  const z = s < backOf(name, turnRow) ? low(s) : s < turn ? mix(low(backOf(name, turnRow)), up(turn), (s - backOf(name, turnRow)) / (turn - backOf(name, turnRow))) : up(s) + (s > turn + flank.jog.after ? flank.jog.up : 0)
  return Math.min(z + flank.above, flank.flat) + flank.cap.high
}
const mouthsOf = name => lower.stands[name].mouths.map(i => { const [a, b] = bayEdges(name, i); return [(a + b - mid.wide) / 2, (a + b + mid.wide) / 2] })
const vips = [-vip.u, vip.u].map(u => [u - vip.wide / 2, u + vip.wide / 2])

function lowerTiers(add, stand) {
  const { name, side, deck, start, right, left, first } = stand, draw = (face, a, b, from = right, to = left) => sheet(add, deck, face, a, b, from, to), holes = mouthsOf(name), sunk = name === 'back' && walks.front.back, base = walks.front.floor
  const spread = (face, a, b, cuts, from, to) => { if (!cuts.length) return draw(face, a, b, from, to); for (const [u, v] of without(-99, 99, cuts)) draw(face, a, b, u < -98 ? from : u, v > 98 ? to : v) }
  const step = (s0, s1, cut = stand.from) => cut > s0 && cut < s1 ? [[s0, cut], [cut, s1]] : [[s0, s1]]
  const lip = sunk ? sunk.edge : front(name, first); if (!sunk) for (const [s0, s1] of step(start, lip)) draw(name === 'main' ? 'side_main_passage' : 'step_walk_lower', [s0, base], [s1, base])
  const central = name === 'main' ? [[-exec.half - exec.side.thick / 2, exec.half + exec.side.thick / 2]] : [], tier = 'step_tier_lower'
  for (let row = first; row <= LAST; row++) {
    const s = row === first ? lip : front(name, row), end = backOf(name, row), z = lowerFloor(row), below = row === first ? base : row === turnRow + 1 ? walks.lower.floor : lowerFloor(row - 1), cuts = [...row > turnRow && row <= lower.mouth.rows[1] ? holes : [], ...row > 22 ? central : []]
    if (!sunk || row > first) spread(tier, [s, below], [s, z], cuts)
    if (sunk && row === first) { const paved = s + sunk.paved; draw('step_front_back', [s, z], [paved, z]); draw(tier, [paved, z], [end, z]) } else for (const [a, b] of step(s, end)) spread(tier, [a, z], [b, z], cuts)
    if (row === turnRow) { const z2 = walks.lower.floor; draw(tier, [end, z], [end, z2]); draw('step_walk_lower', [end, z2], [front(name, row + 1), z2]) }
  }
  const end = backOf(name, LAST), z = rear.floor, last = lowerFloor(LAST)
  if (name === 'back') { const half = 2 * lower.bay; draw(tier, [end, last], [end, z], -half, half); draw(tier, [end, z], [72.5, z], -half, half); for (const u of [-half, half]) fin(add, deck, tier, u, [[end, last], [72.5, last], [72.5, z], [end, z]]); return }
  const { s, thick, top } = rear[name === 'main' ? 'main' : 'goal'], low = 15.1, cap = 'wall_lower_back'
  draw(tier, [end, last], [end, z]); draw('step_walk_lower', [end, z], [s, z])
  for (const [a, b] of without(-99, 99, central)) { const [from, to] = [a < -98 ? right : a, b > 98 ? left : b]; draw(cap, [s, z], [s, top], from, to); draw(cap, [s, top], [s + thick, top], from, to); draw(cap, [s + thick, top], [s + thick, z - 1], from, to) }
  if (name === 'main') { const half = exec.half; draw(cap, [s, z], [s, low], -half, half); draw(cap, [s, low], [72, low], -half, half) }
}

const inner = exec.half - exec.side.thick / 2, between = Array.from({ length: 13 }, (_, i) => (i - 6) * lower.bay)
const alcoves = between.map(u => {
  const half = aisle.wide / 2, edge = Math.abs(Math.abs(u) - exec.half) < 0.01, shut = side => edge && side * u > 0 || vips.some(([a, b]) => side * (u + side * lower.bay / 2 - a) > 0 === (side * (b - u - side * lower.bay / 2) > 0) && Math.abs(u + side * lower.bay / 2 - (a + b) / 2) < 0.1)
  return { right: edge && u < 0 ? -inner : u - (edge ? 0.7 : half), left: edge && u > 0 ? inner : u + (edge ? 0.7 : half), shut: [shut(-1), shut(1)] }
})
function executive(add) {
  const { deck } = straight.main, draw = (name, a, b, from = -inner, to = inner) => sheet(add, deck, name, a, b, from, to), [s0, z0, s1, z1] = [backOf('main', 22), exec.floor, exec.wall.s, exec.wall.top], tier = 'step_tier_lower', face = 'wall_main_vip_front', { treads, tread } = exec.alcove, rise = (z1 - z0) / (treads + 1), deep = front('main', 25), run = treads * tread
  draw(tier, [s0, lowerFloor(22)], [s0, z0]); draw('step_walk_lower', [s0, z0], [s1, z0])
  const open = alcoves.map(a => [a.right - (a.shut[0] ? 0 : run), a.left + (a.shut[1] ? 0 : run)])
  for (const [a, b] of without(-inner, inner, open)) { draw(face, [s1, z0], [s1, z1], a, b); draw('step_walk_lower', [s1, z1], [deep, z1], a, b) }
  for (const { right, left, shut } of alcoves) {
    draw('step_walk_lower', [s1, z0], [deep, z0], right, left); draw(face, [deep, z0], [deep, z1], right, left)
    for (const [side, u] of [[-1, right], [1, left]]) {
      if (shut[side < 0 ? 0 : 1]) { if (Math.abs(u) < inner - 0.01) fin(add, deck, face, u, [[s1, z0], [deep, z0], [deep, z1], [s1, z1]]); continue }
      for (let i = 0; i <= treads; i++) {
        const [near, far] = [u + side * tread * i, u + side * tread * (i + 1)], z = z0 + rise * (i + 1), [a, b] = [Math.min(near, far), Math.max(near, far)]
        fin(add, deck, 'step_aisle_lower', near, [[s1, z - rise], [deep, z - rise], [deep, z], [s1, z]]); if (i === treads) break
        draw('step_aisle_lower', [s1, z], [deep, z], a, b); draw(face, [s1, z0], [s1, z], a, b); draw(face, [deep, z], [deep, z1], a, b)
      }
    }
  }
  for (let row = 25; row <= LAST; row++) {
    const s = front('main', row), z = lowerFloor(row), cuts = row < LAST ? vips : []
    for (const [a, b] of without(-inner, inner, cuts)) { if (row > 25) draw(tier, [s, lowerFloor(row - 1)], [s, z], a, b); draw(tier, [s, z], [backOf('main', row), z], a, b) }
  }
  const { thick, from, to, above } = exec.side, top = s => lowerFloor(25) + (s - deep) * d.lower_back_rise / d.row_depth + above, sill = lowerFloor(23), name = 'wall_main_exec_end'
  for (const sign of [-1, 1]) {
    const [a, b] = [sign * exec.half - thick / 2, sign * exec.half + thick / 2]
    draw(name, [s0, z0 - 0.5], [s0, sill], a, b); draw(name, [s0, sill], [from, sill], a, b); draw(name, [from, sill], [from, top(from)], a, b)
    for (const [p, q] of [[from, to]]) { draw(name, [p, top(p)], [q, top(q)], a, b); for (const u of [a, b]) fin(add, deck, name, u, [[p, z0 - 0.5], [q, z0 - 0.5], [q, top(q)], [p, top(p)]]) }
  }
}

function mouth(add, deck, name, { u: [right, left], s: [s0, s1], wall: thick, top: [low, tall], head, floor, first, tread, drop, base, beyond = 1.5 }, fine) {
  const draw = (face, a, b, from = right + thick, to = left - thick) => sheet(add, deck, face, a, b, from, to), back = s1 - thick, end = s1 + beyond
  for (const [out, into] of [[right, right + thick], [left, left - thick]]) {
    const [a, b] = [Math.min(out, into), Math.max(out, into)], foot = floor - drop * Math.floor((back - first) / tread + 1)
    fin(add, deck, name, out, [[s0, base], [s1, base], [s1, tall], [s0, low]]); fin(add, deck, name, into, [[s0, foot], [s1, foot], [s1, tall], [s0, low]])
    draw(name, [s0, base], [s0, low], a, b); draw(name, [s0, low], [s1, tall], a, b)
    fin(add, deck, 'gate_dark', into, [[s1, foot - 1], [end, foot - 1], [end, head], [s1, head]])
  }
  draw(name, [back, head], [back, tall]); draw(name, [back, tall], [s1, tall], right, left); draw(name, [s1, tall - 1], [s1, tall], right, left); draw('gate_dark', [back, head], [end, head]); draw('gate_dark', [end, floor - 4], [end, head])
  draw(name, [s0, floor + 0.015], [first, floor + 0.015])
  const steps = Math.ceil((end - first) / tread)
  if (fine) for (let i = 0; i < steps; i++) { const [s, z] = [first + i * tread, floor - drop * (i + 1)], face = s > back ? 'gate_dark' : name; draw(face, [s, z + drop], [s, z]); draw(face, [s, z], [s + tread, z]) }
  else draw(name, [first, floor], [end, floor - drop * steps])
}
function lowerMouths(add, fine) {
  for (const stand of Object.values(straight)) for (const [a, b] of mouthsOf(stand.name)) {
    const turn = front(stand.name, turnRow + 1), [s0, s1] = mid.s.map(s => turn + s), c = (a + b) / 2, half = mid.door.wide / 2, s = s1 - mid.wall - 0.02
    mouth(add, stand.deck, 'gate_mid_mouth', { ...mid, u: [a, b], s: [s0, s1], floor: walks.lower.floor, first: turn, base: walks.lower.floor - 0.3 }, fine)
    sheet(add, stand.deck, 'gate_mid_door', [s, mid.head - 0.03], [s, mid.door.top], c - half, c + half); if (fine) sheet(add, stand.deck, 'gate_dark', [s, mid.door.top], [s, mid.door.top + 0.05], c - half, c + half)
  }
}
function vipMouths(add, fine) {
  const { deck } = straight.main, { s: [s0, s1], canopy: { s, z: [z0, z1] }, wall: thick } = vip
  for (const [a, b] of vips) {
    mouth(add, deck, 'gate_main_vip', { ...vip, u: [a, b], floor: exec.wall.top, base: exec.wall.top - 0.4 }, fine)
    const draw = (p, q) => sheet(add, deck, 'gate_main_vip', p, q, a + thick, b - thick); draw([s, z0], [s, z1]); draw([s, z1], [s1, z1]); draw([s, z0], [s1 - thick, z0])
  }
}

function flight(add, deck, name, [u0, u1], [s, below, z], { treads, tread, flat } = { treads: 1, tread: aisle.step }) {
  const rise = (z - below) / (treads + 1), over = 0.02
  for (let i = 0; i < treads; i++) { const from = s - tread * (treads - i); block(add, deck, name, [u0, u1], [from, from + tread], [below, below + rise * (i + 1)]) }
  sheet(add, deck, name, [s - over, z - rise], [s - over, z + over], u0, u1); if (!flat) sheet(add, deck, name, [s - over, z + over], [s + d.row_depth - aisle.step, z + over], u0, u1)
}
function lowerAisles(add) {
  for (const stand of Object.values(straight)) {
    const { name, deck, ends, first } = stand, half = aisle.wide / 2, lines = [...aisles.filter(a => a.deck === deck).map(({ line }) => ({ u: line(0) })), ...ends.map((u, i) => ({ u: u + (i ? -1 : 1) * (half + 0.015), end: true }))], tag = 'step_aisle_lower'
    for (const { u, end } of lines) {
      const both = [u - half, u + half], inside = name === 'main' && Math.abs(u) < exec.half - 0.1, edge = name === 'main' && Math.abs(Math.abs(u) - exec.half) < 0.1, z = row => lowerFloor(row)
      for (let row = first; row <= LAST; row++) {
        const s = front(name, row)
        if (end && s < stand.from + 0.5 || row === first && name === 'back' || inside && row > 23 && row < 26) continue
        const wide = edge && row > 23 && row < 26 ? u > 0 ? [u + exec.side.thick / 2, u + half] : [u - half, u - exec.side.thick / 2] : both
        if (row === turnRow + 1) flight(add, deck, tag, wide, [s, walks.lower.floor, z(row)], walks.lower); else flight(add, deck, tag, wide, [s, row === first ? walks.front.floor : z(row - 1), z(row)])
      }
      flight(add, deck, tag, both, [backOf(name, turnRow), z(turnRow), walks.lower.floor], { treads: 1, tread: aisle.step, flat: true })
      if (name !== 'back') flight(add, deck, tag, both, [backOf(name, LAST), z(LAST), rear.floor], { treads: 1, tread: aisle.step, flat: true })
      if (edge) block(add, deck, 'step_front_platform', both, [front(name, 1) - aisle.step - own.platform.deep, front(name, 1) - aisle.step], [walks.front.floor, walks.front.floor + own.platform.high])
    }
  }
}

const corners = Object.entries(lower.corners.places).map(([letter, { wide }]) => {
  const deck = decks[letter], goal = wide === 'right' ? 1 : -1, end = goal > 0 ? 90 : 0, fold = goal > 0 ? 67.5 : 22.5, off = (u, m) => s => deck.aside(u, s, goal * m)
  const pair = (a, b) => goal > 0 ? [a, b] : [b, a], main = off(90 - end, -corner.right)
  return { deck, goal, fold, off, full: pair(main, off(end, corner.left)), kept: pair(main, off(fold, corner.side.off)), outer: pair(main, off(fold, corner.side.off + corner.side.thick)), gap: (a, b) => pair(off(fold, a), off(end, b)) }
})
function cornerStand(add, place, fine) {
  const { deck, goal, fold, off, full, kept, outer, gap } = place, draw = (name, a, b, [from, to] = full) => sheet(add, deck, name, a, b, from, to), { walk_after: turn, rows } = lower.corners, tier = 'step_tier_corner', back = row => row === rows ? corner.back.s : row === turn ? cornerFront(row) + d.row_depth : cornerFront(row + 1), z2 = walks.corner.floor
  for (let row = 1; row <= rows; row++) {
    const s = cornerFront(row), z = cornerFloor(row), wide = row > turn ? kept : full
    if (row > 1) draw(tier, [s, row === turn + 1 ? z2 : cornerFloor(row - 1)], [s, z], wide)
    draw(tier, [s, z], [back(row), z], wide)
    if (row === turn) { draw(tier, [back(row), z], [back(row), z2]); draw(tier, [back(row), z2], [cornerFront(row + 1), z2]) }
  }
  const { s, thick, z: [z0, z1] } = corner.front, hung = 'side_corner_front_wall'
  draw(hung, [s, z0], [s, z1]); draw(hung, [s, z1], [s + thick, z1]); draw(hung, [s + thick, z1], [s + thick, cornerFloor(1)]); draw('gate_dark', [s, z0], [11.3, z0]); draw('gate_dark', [11.3, z0 - 1.2], [11.3, z0])
  const { s: far, thick: deep, top } = corner.back, plate = 'side_corner_seat_backwall'
  draw(plate, [far, cornerFloor(rows)], [far, top], kept); draw(plate, [far, top], [far + deep, top], outer); draw(plate, [far + deep, top], [far + deep, 5], outer)
  const { off: edge, thick: wide, from, above } = corner.side, name = 'side_corner_seat_sidewall', high = v => Math.min(top, cornerFloor(turn + 1) + (v - cornerFront(turn + 1)) * d.corner_back_rise / d.row_depth + above), knee = cornerFront(turn + 1) + (top - above - cornerFloor(turn + 1)) / d.corner_back_rise * d.row_depth
  const [a, b] = [off(fold, edge), off(fold, edge + wide)], sorted = goal > 0 ? [a, b] : [b, a]
  for (const [p, q] of pairs([from, Math.min(knee, far), far + deep])) { draw(name, [p, high(p)], [q, high(q)], sorted); for (const u of [a, b]) fin(add, deck, name, u, [[p, 5], [q, 5], [q, high(q)], [p, high(p)]]) }
  draw(name, [from, 5], [from, high(from)], sorted)
  const { deep: long, treads, tread, drop } = corner.landing, turnS = cornerFront(turn + 1), edgeS = turnS + long, inner = -3.76, lane = goal > 0 ? [off(90, inner), off(90, corner.left)] : [off(0, corner.left), off(0, inner)], floor = 'step_corner_landing'
  draw(floor, [turnS, z2], [edgeS, z2], gap(edge + wide, corner.left))
  for (let i = 0; i < treads; i++) { const [v, z] = [edgeS + i * tread, z2 - drop * (i + 1)]; draw(floor, [v, z + drop], [v, z], lane); draw(floor, [v, z], [v + tread, z], lane) }
  const low = z2 - drop * (treads + 1), foot = edgeS + treads * tread; draw(floor, [foot, low + drop], [foot, low], lane); draw(floor, [foot, low], [foot + 2, low], lane)
  const guard = off(goal > 0 ? 90 : 0, inner), rim = off(goal > 0 ? 90 : 0, inner - 0.18), sill = goal > 0 ? [rim, guard] : [guard, rim]
  draw(name, [edgeS, 5], [edgeS, z2 + 0.15], sill); draw(name, [edgeS, z2 + 0.15], [foot + 2, z2 + 0.15], sill); for (const u of [guard, rim]) fin(add, deck, name, u, [[edgeS, 4.5], [foot + 2, 4.5], [foot + 2, z2 + 0.15], [edgeS, z2 + 0.15]])
  if (fine) for (const { line } of aisles.filter(a => a.deck === deck)) {
    const along = beside(deck, line), half = aisle.wide / 2, plain = Math.abs(line(0) - 45) < 1, more = half + lower.corners.steps, tag = 'step_aisle_lower'
    for (const span of [[plain || line(0) > 45 ? -half : -more, 0], [0, plain || line(0) < 45 ? half : more]]) {
      for (let row = 2; row <= rows; row++) if (row === turn + 1) flight(add, along, tag, span, [cornerFront(row), z2, cornerFloor(row)], walks.corner); else flight(add, along, tag, span, [cornerFront(row), cornerFloor(row - 1), cornerFloor(row)])
      flight(add, along, tag, span, [back(turn), cornerFloor(turn), z2], { treads: 1, tread: aisle.step, flat: true })
    }
  }
}

function frontWall(add, { name, deck, face, right, left }, holes = []) {
  const tag = 'wall_front_' + name, near = face - wall.out, [from, to] = [right(face + wall.thick), left(face + wall.thick)], draw = (a, b, u = from, v = to) => sheet(add, deck, tag, a, b, u, v), sorted = holes.toSorted((p, q) => p[0] - q[0])
  for (const [a, b] of without(from, to, sorted)) draw([near, wall.foot], [near, wall.ledge], a, b)
  for (const [a, b, z0, z1] of sorted) { if (z0 > wall.foot + 0.01) draw([near, wall.foot], [near, z0], a, b); if (z1 < wall.ledge - 0.01) draw([near, z1], [near, wall.ledge], a, b) }
  const inner = face + wall.thick; draw([near, wall.ledge], [face, wall.ledge]); draw([face, wall.ledge], [face, wall.top]); draw([face, wall.top], [inner, wall.top]); draw([inner, wall.top], [inner, walks.front.floor])
  for (const u of [from, to]) { fin(add, deck, tag, u, [[near, wall.foot], [inner, wall.foot], [inner, wall.ledge], [near, wall.ledge]]); fin(add, deck, tag, u, [[face, wall.ledge], [inner, wall.ledge], [inner, wall.top], [face, wall.top]]) }
}
// バックの前。ピッチぎわの低い壁、車いすの床と両端の坂、その奥の、金網の下の壁。高さは u で変わるので、z を u の関数で渡す
function backFront(add) {
  const { deck, ends: [, half] } = straight.back, { floor, edge, curb: [deep, high], wall: { s: [out, inner], top, flat, end: [last, low] }, ramp: [from, to] } = walks.front.back
  const fall = ([u0, z0], [u1, z1]) => u => mix(z0, z1, Math.max(0, Math.min(1, (Math.abs(u) - u0) / (u1 - u0)))), crest = fall([flat, top], [last, low]), level = fall([from, floor], [to, 0]), foot = () => wall.foot, up = v => u => level(u) + v, bends = [from, flat, last, to].flatMap(u => [-u, u])
  const strip = (name, [a, b], [s0, z0], [s1, z1]) => {
    for (const [u, v] of pairs([a, ...bends.filter(u => u > a && u < b).sort((p, q) => p - q), b])) { const [p, q] = [u, v].map(u => deck.run(u, Math.min(s0, s1))); add(name, [spot(deck, u, s0, z0(u)), spot(deck, v, s0, z0(v)), spot(deck, v, s1, z1(v)), spot(deck, u, s1, z1(u))], [p, 0, q, 0, q, 1, p, 1]) }
  }
  const wide = [-last, last], face = 'wall_front_back_low'
  strip(face, wide, [out, foot], [out, crest]); for (const [a, b, name] of [[-last, -flat, face], [-flat, flat, 'wall_front_back_top'], [flat, last, face]]) strip(name, [a, b], [out, crest], [inner, crest]); strip('wall_front_back_inner', wide, [inner, crest], [inner, level])
  for (const side of [-1, 1]) { fin(add, deck, face, side * last, [[out, wall.foot], [inner, wall.foot], [inner, low], [out, low]]); strip(face, side < 0 ? [-to, -last] : [last, to], [inner, foot], [inner, level]) }
  for (const [[s0, z0], [s1, z1]] of pairs([0, 0.3, 0.6, 0.85, 1].map(t => [inner + deep * Math.sin(t * Math.PI / 2), high * Math.cos(t * Math.PI / 2)]))) strip('seat_wheelchair_curb', [-flat, flat], [s0, up(z0)], [s1, up(z1)])
  strip('seat_wheelchair_floor', [-to, to], [inner, level], [edge, level]); strip('wall_front_back', [-half, half], [edge, level], [edge, () => lowerFloor(straight.back.first)])
}
function recess(add, deck, [a, b, z0, z1], s, deep, frame, pane, fine) {
  sheet(add, deck, pane, [s + deep, z0], [s + deep, z1], a, b); if (!fine && deep < 0.3) return
  sheet(add, deck, frame, [s, z1], [s + deep, z1], a, b); sheet(add, deck, frame, [s, z0], [s + deep, z0], a, b); for (const u of [a, b]) fin(add, deck, frame, u, [[s, z0], [s + deep, z0], [s + deep, z1], [s, z1]])
}
function frontWalls(add, fine) {
  const { window: pane, blind, side, centre } = own.main_wall, { deck, face } = straight.main, near = face - wall.out, both = ([a, b], [z0, z1]) => [[a, b, z0, z1], [-b, -a, z0, z1]], tag = 'wall_front_main'
  const windows = pane.at.flatMap(x => both([x - pane.wide / 2, x + pane.wide / 2], pane.z)), doors = both(side.x, side.z), gates = both(centre.x, centre.z), marks = both(blind.x, blind.z)
  frontWall(add, straight.main, [...windows, ...doors, ...gates, ...marks])
  for (const hole of windows) recess(add, deck, hole, near, pane.deep, tag, 'wall_main_window', fine)
  for (const hole of marks) recess(add, deck, hole, near, blind.deep, tag, 'wall_main_blind', fine)
  const step = (name, [wide, deep, high], u, from) => onDeck(add, deck).box(name, [u - wide / 2, u + wide / 2], [near - from - deep, near - from], [wall.foot, wall.foot + high])
  for (const hole of doors) {
    const u = (hole[0] + hole[1]) / 2, s = near + side.deep; recess(add, deck, hole, near, side.deep, tag, 'wall_main_window', fine); step('gate_main_side', side.step, u, 0.1)
    if (fine) { const post = (a, b, z0, z1) => onDeck(add, deck).box('gate_main_side', [a, b], [s - 0.05, s], [z0, z1], ['back', 'bottom']); for (const v of [hole[0], u - 0.05, hole[1] - 0.1]) post(v, v + 0.1, hole[2], hole[3]); post(hole[0], hole[1], hole[3] - 0.1, hole[3]) }
  }
  for (const hole of gates) { recess(add, deck, hole, near, centre.deep, 'gate_dark', 'gate_dark', true); step('gate_main_center', centre.step, (hole[0] + hole[1]) / 2, 0.15) }
  if (fine) for (const [a, b, , z1] of gates) for (const [u, v, z0] of [[a - 0.12, a, wall.foot], [b, b + 0.12, wall.foot], [a - 0.12, b + 0.12, z1]]) onDeck(add, deck).box('gate_main_center', [u, v], [near - 0.03, near], [z0, z0 === z1 ? wall.ledge - 0.02 : z1], ['back', 'bottom'])
  for (const name of ['north', 'south']) frontWall(add, straight[name]); backFront(add)
  const { box, small, door } = own.end_wall
  for (const name of ['north', 'south']) {
    const { deck, face } = straight[name], s = face - wall.out, hang = ({ y: [a, b], z, out }) => onDeck(add, deck).box('wall_end_box', [a, b], [s - out, s], z, ['back'])
    hang(box); if (fine) hang(small)
    const [a, b] = flip(name)(door.y); onDeck(add, deck).box('wall_end_door', [a, b], [s - 0.04, s], door.z, ['back']); if (fine) sheet(add, deck, 'gate_dark', [s - 0.02, door.z[0]], [s - 0.02, door.z[1]], b, b + door.gap)
  }
}

function flanks(add, fine) {
  const tag = 'side_stand_flank', { thick, cap, foot } = flank
  for (const { name, deck, ends, from, to } of Object.values(straight)) for (const [i, u] of ends.entries()) {
    const out = i ? 1 : -1, far = u + out * thick, turn = front(name, turnRow + 1), jog = turn + flank.jog.after, level = turn + (flank.flat - flank.above - flank.jog.up - lowerFloor(turnRow + 1)) * d.row_depth / d.lower_back_rise, top = s => flankTop(name, s) - cap.high, span = (a, b) => out > 0 ? [a, b] : [b, a]
    for (const [p, q] of [[from, backOf(name, turnRow)], [backOf(name, turnRow), turn], [turn, jog], [jog + 1e-4, level], [level, to]]) {
      const [z0, z1] = [top(p), top(q)], lid = span(u - out * cap.out, far + out * cap.out)
      fin(add, deck, tag, u, [[p, z0 - 2.4], [q, z1 - 2.4], [q, z1], [p, z0]]); fin(add, deck, tag, far, [[p, foot], [q, foot], [q, z1], [p, z0]])
      sheet(add, deck, tag, [p, z0 + cap.high], [q, z1 + cap.high], ...lid)
      if (fine) for (const v of lid) fin(add, deck, tag, v, [[p, z0], [q, z1], [q, z1 + cap.high], [p, z0 + cap.high]])
    }
    const lid = span(u - out * cap.out, far + out * cap.out); sheet(add, deck, tag, [from, foot], [from, top(from) + cap.high], ...span(u, far)); sheet(add, deck, tag, [to, foot], [to, top(to) + cap.high], ...span(u, far)); sheet(add, deck, tag, [jog, top(jog)], [jog, top(jog + 1e-4) + cap.high], ...lid)
  }
}

const START = -79.5, END = START + lap, ring = decks.upper, wrap = u => u - Math.floor((u - START) / lap) * lap, away = u => { const at = (u % lap + lap) % lap; return Math.min(at, lap - at) }, reach = u => Math.min(away(u), lap / 2 - away(u))
export const parapetAt = u => table(parapet.line, reach(u))[0]
export const parapetTop = u => d.upper_back_floor + (parapetAt(u) - upperFront(upper.front_rows + 1)) * d.upper_rise / d.row_depth + parapetAbove(u)
const knots = (() => { const quarter = parapet.line[0], list = [0, lap / 2].flatMap(m => quarter.flatMap(v => [m + v, m - v])).map(wrap); return [...new Set([START, END, ...list].map(v => +v.toFixed(4)))].sort((a, b) => a - b) })()
function clipped(from, to, s0, s1) {
  const cuts = [from, ...knots.filter(u => u > from && u < to), to], at = []
  for (const [a, b] of pairs(cuts)) { at.push(a); const [p, q] = [parapetAt(a), parapetAt(b)]; at.push(...[s0, s1].filter(s => (p - s) * (q - s) < 0).map(s => mix(a, b, (s - p) / (q - p))).sort((x, y) => x - y)) }
  const out = []
  for (const [a, b] of pairs([...at, to])) {
    if (b - a < 1e-6) continue; const middle = parapetAt((a + b) / 2); if (middle <= s0 + 1e-4) continue
    const ends = middle >= s1 - 1e-4 ? [s1, s1] : [a, b].map(u => Math.max(s0, Math.min(s1, parapetAt(u)))), last = out.at(-1)
    if (last && last[1] === a && ends[0] === s1 && ends[1] === s1 && last[2] === s1 && last[3] === s1) last[1] = b; else out.push([a, b, ...ends])
  }
  return out
}
function shelf(add, name, from, to, [s0, s1], [below, z], face = name) {
  for (const [a, b, p, q] of clipped(from, to, s0, s1)) {
    if (below !== null) sheet(add, ring, face, [s0, below], [s0, z], a, b)
    if (p === q) sheet(add, ring, name, [s0, z], [p, z], a, b)
    else { const u = [ring.run(a, s0), ring.run(b, s0)]; add(name, [spot(ring, a, s0, z), spot(ring, b, s0, z), spot(ring, b, q, z), spot(ring, a, p, z)], [u[0], 0, u[1], 0, u[1], (q - s0) / (s1 - s0), u[0], (p - s0) / (s1 - s0)]) }
  }
}
const first = upper.front_rows + 1, ports = upper.mouths.spans.map(span => span.map(wrap)), pits = upper.stairs.spans.map(span => span.map(wrap)), TOP = 31
const bare = s => upper.screens.shapes.flatMap(line => { const at = line.flatMap(([u, v], i) => { const [w, x] = line.at(i - 1); return (v > s) !== (x > s) ? [u + (w - u) * (s - v) / (x - v)] : [] }); return at.length ? [[Math.min(...at), Math.max(...at)]] : [] })
const [[w0, v0], [w1, v1]] = upper.press.wall, notch = s => mix(w0, w1, Math.max(0, Math.min(1, (s - v0) / (v1 - v0))))
const pressBays = row => row <= upper.front_rows ? [] : Array.from({ length: 12 }, (_, i) => i + 8).filter(bay => row > (upper.press.limits[bay]?.[1] ?? 3)).map(bay => { const { left: [high], right: [low] } = upperBay('W', bay), gap = aisle.wide / 2; return [low + gap, high - gap] })
function upperTiers(add) {
  const tier = 'step_tier_upper'
  for (let row = 1; row <= TOP; row++) {
    const s = row === 1 ? brow.cap.at(-1)[0] : upperFront(row), end = row === upper.front_rows ? s + d.row_depth : upperFront(row + 1), z = upperFloor(row), below = row === 1 ? null : row === upper.front_rows + 1 ? walks.upper.floor : upperFloor(row - 1)
    const [m0, m1] = upper.mouths.rows, [p0, p1] = upper.stairs.rows, cuts = [...row >= m0 && row <= m1 ? ports : [], ...row >= p0 && row <= p1 ? pits : [], ...pressBays(row), ...row <= upper.front_rows ? [[-26, 26]] : []], dull = bare((s + end) / 2)
    for (const [a, b] of without(START, END, cuts)) {
      for (const [p, q] of without(a, b, dull)) shelf(add, tier, p, q, [s, end], [below, z], { [first]: 'step_riser_upper', [first + 1]: 'step_riser_shade' }[row] ?? tier)
      for (const [p, q] of dull.map(([p, q]) => [Math.max(a, p), Math.min(b, q)]).filter(([p, q]) => q > p)) shelf(add, 'screen_side_steps', p, q, [s, end], [below, z])
    }
    if (row <= upper.front_rows) for (const sign of [-1, 1]) { const [from, to] = sign > 0 ? [notch, 26] : [-26, v => -notch(v)]; if (below !== null) sheet(add, ring, tier, [s, below], [s, z], from, to); sheet(add, ring, tier, [s, z], [end, z], from, to) }
  }
  const s = upperFront(upper.front_rows) + d.row_depth, next = upperFront(upper.front_rows + 1), z = walks.upper.floor
  sheet(add, ring, 'step_walk_upper', [s, z], [next, z], START, END); for (const [a, b] of without(START, END, [[-19, 19]])) sheet(add, ring, 'step_walk_upper', [s, upperFloor(upper.front_rows)], [s, z], a, b)
  for (let row = upper.front_rows + 1; row < TOP; row += own.press.rows) for (const [a, b] of pressBays(row)) {
    const [s0, s1, z] = [upperFront(row), upperFront(row + 2), upperFloor(row + 1)], first = !pressBays(row - 1).some(([p]) => Math.abs(p - a) < 0.01), below = row === upper.front_rows + 1 ? walks.upper.floor : upperFloor(row - 1)
    shelf(add, 'step_press', a, b, [s0, s1], [first ? below : z - 2 * d.upper_rise, z]); for (const u of [a, b]) if (parapetAt(u) > upperFront(row + 1)) fin(add, ring, 'step_press', u, [[s0, z - d.upper_rise], [upperFront(row + 1), z - d.upper_rise], [upperFront(row + 1), z], [s0, z]])
  }
}
// 縦の通路の、右（-1）か左（1）の隣に、4列目か5列目の椅子があるか。出入口の口の側と、記者席の側には無い。
export const stairSide = (line, side) => [first, first + 1].some(row => { const s = upperFront(row) + d.chair_from_edge, near = ring.aside(line(s), s, side * (d.aisle + d.chair_width) / 2); return blocks.some(b => b.deck === ring && b.lines.get(row)?.runs.some(run => [0, lap, -lap].some(turn => near + turn > run.right && near + turn < run.left))) })
function landing(add, line, along) {
  const { s, half, treads, tread } = own.landing_upper, back = upperFront(first), floor = walks.upper.floor, top = upperFloor(first), rise = (top - floor) / (treads + 1), tag = 'step_landing_upper'
  const post = (from, to, z) => { sheet(add, along, tag, [s, floor], [s, z], from, to); sheet(add, along, tag, [s, z], [back, z], from, to) }, wall = (u, low, z) => fin(add, along, tag, u, [[s, low], [back, low], [back, z], [s, z]])
  post(-half, half, top)
  for (const side of [-1, 1]) {
    if (!stairSide(line, side)) { wall(side * half, floor, top); continue }
    for (let i = 0; i <= treads; i++) { const near = side * (half + tread * i), far = side * (half + tread * (i + 1)), z = top - rise * (i + 1); wall(near, z, z + rise); if (i < treads) post(Math.min(near, far), Math.max(near, far), z) }
  }
}
const lastBeside = (line, half) => {
  const rows = blocks.filter(b => b.deck === ring).flatMap(b => b.rows.filter(row => { const { at, runs } = b.lines.get(row), u = line(at); return runs.some(({ right, left }) => [right - half, left + half].some(edge => Math.abs(wrap(edge) - wrap(u)) < 0.5)) })), wall = Array.from({ length: TOP }, (_, i) => i + 1).findLast(row => upperFront(row) < parapetAt(line(upperFront(row)))), last = Math.max(0, ...rows)
  return last < wall - 5 ? wall - 3 : last
}
function upperAisles(add) {
  const tag = 'step_aisle_upper', half = aisle.wide / 2
  for (const { deck, line } of aisles) {
    if (deck !== ring) continue
    const along = beside(ring, line), clear = s => Math.abs(wrap(line(s))) > notch(s) + half, last = lastBeside(line, half)
    for (let row = 2; row <= TOP; row++) {
      const s = upperFront(row); if (s > parapetAt(line(s)) - 0.05 || row < first && !clear(s)) continue
      if (row > last) {
        const end = parapetAt(line(s)), slope = v => upperFloor(row) + (v - s) / d.row_depth * d.upper_rise + 0.06, tag = 'step_aisle_upper_end'; sheet(add, along, tag, [s, upperFloor(row - 1)], [s, slope(s)], -half, half); sheet(add, along, tag, [s, slope(s)], [end, slope(end)], -half, half); for (const u of [-half, half]) fin(add, along, tag, u, [[s, slope(s) - 1.2], [end, slope(end) - 1.2], [end, slope(end)], [s, slope(s)]]); break
      }
      if (row === first) { if (stairSide(line, 1) || stairSide(line, -1)) landing(add, line, along); else flight(add, along, tag, [-half, half], [s, walks.upper.floor, upperFloor(row)], walks.upper) } else flight(add, along, tag, [-half, half], [s, upperFloor(row - 1), upperFloor(row)], { treads: 1, tread: aisle.step, flat: s + d.row_depth - aisle.step > parapetAt(line(s)) })
    }
    const s = upperFront(first - 1) + d.row_depth; if (clear(s)) flight(add, along, tag, [-half, half], [s, upperFloor(first - 1), walks.upper.floor], { treads: 1, tread: aisle.step, flat: true })
  }
}
function upperMouths(add, fine) {
  for (const [a, b] of ports) {
    const [s0, s1] = high.s, band = high.top[1] - high.band, back = s1 - high.wall, draw = (name, p, q) => sheet(add, ring, name, p, q, a + high.wall, b - high.wall)
    mouth(add, ring, 'gate_upper_mouth', { ...high, u: [a, b], floor: walks.upper.floor, first: 5.1, base: walks.upper.floor - 0.4 }, fine)
    draw('gate_upper_panel', [back - 0.02, high.head], [back - 0.02, band]); if (fine) { draw('gate_upper_mouth', [back - 0.12, band], [back - 0.12, high.top[1]]); draw('gate_upper_mouth', [back - 0.12, high.top[1]], [back, high.top[1]]); draw('gate_upper_mouth', [back - 0.12, band], [back, band]) }
  }
  const { treads, tread, drop, cover } = own.stairs_upper, [row, last] = upper.stairs.rows, s0 = upperFront(row), s1 = upperFront(last + 1), z = upperFloor(row - 1), low = z - drop * treads
  for (const [a, b] of pits) {
    const draw = (name, p, q) => sheet(add, ring, name, p, q, a, b)
    for (let i = 0; i < treads; i++) { const s = s0 + i * tread; draw('step_aisle_upper', [s, z - drop * i], [s, z - drop * (i + 1)]); draw('step_aisle_upper', [s, z - drop * (i + 1)], [i === treads - 1 ? s1 : s + tread, z - drop * (i + 1)]) }
    for (const u of [a, b]) fin(add, ring, 'gate_upper_mouth', u, [[s0, low], [s1, low], [s1, upperFloor(last)], [s0, upperFloor(row)]]); draw('gate_upper_door', [s1 - 0.015, low], [s1 - 0.015, upperFloor(last + 1)])
    const m = (a + b) / 2, back = upperFront(last + 2) - 0.015; block(add, ring, 'gate_upper_door', [m - cover, m + cover], [back, parapetAt(m)], [upperFloor(last + 1), parapetTop(m)])
  }
}

export const soffitAt = u => { const v = reach(u), [s, z] = table(brow.soffit, v); if (away(u) < lap / 4 || v > 62) return [s, z]; const k = Math.max(0, Math.min(1, (v - 45) / 17)); return [mix(brow.back_soffit[0], s, k), mix(brow.back_soffit[1], z, k)] }
const bends = [...knots, ...[0, lap / 2].flatMap(m => brow.soffit[0].flatMap(v => [m + v, m - v])).map(wrap)]
function brows(add, fine) {
  const strip = (name, profile, from, to) => { for (const [p, q] of pairs(profile)) sheet(add, ring, name, p, q, from, to) }, { ends, led_ends: dark, led, cap, foot } = brow, corner = foot.at(-1)
  strip('wall_upper_cap', fine ? cap : [cap[0], cap[2], cap[5], cap[6], cap[7]], ends, lap - ends); strip('wall_upper_foot', fine ? foot : [foot[1], foot[3]], ends, lap - ends)
  sheet(add, ring, 'wall_upper_led', [led.s, led.z[0]], [led.s, led.z[1]], dark, lap - dark); for (const [a, b] of [[ends, dark], [lap - dark, lap - ends]]) sheet(add, ring, 'wall_main_white_infill', [led.s, led.z[0]], [led.s, led.z[1]], a, b)
  const breaks = (from, to) => { const list = [...new Set([...ring.facets(from, to), ...bends.concat(bends.map(u => u + lap)).filter(u => u > from && u < to)])]; return list.sort((a, b) => a - b) }
  const long = (name, from, to, near, far) => { for (const [a, b] of pairs(breaks(from, to))) { const [p, q, r, t] = [[a, ...near(a)], [b, ...near(b)], [b, ...far(b)], [a, ...far(a)]], u = [ring.run(a, 0), ring.run(b, 0)]; add(name, [p, q, r, t].map(v => spot(ring, ...v)), [u[0], 0, u[1], 0, u[1], 1, u[0], 1]) } }
  long('wall_upper_soffit', ends, lap - ends, () => corner, soffitAt)
  const thick = parapet.thick, sink = 1.6, tag = 'roof_back_parapet', inside = u => parapetAt(u), over = parapetTop
  long(tag, START, END, u => [inside(u), over(u) - 0.9], u => [inside(u), over(u)]); long(tag, START, END, u => [inside(u), over(u)], u => [inside(u) + thick, over(u)]); long(tag, START, END, u => [inside(u) + thick, over(u) - sink], u => [inside(u) + thick, over(u)])
  const fold = [10.2, 18.8]; long('step_upper_under', START, END, soffitAt, () => fold); long('step_upper_under', START, END, () => fold, u => [inside(u) + thick, over(u) - sink])
}

export function build(add, fine) {
  for (const stand of Object.values(straight)) lowerTiers(add, stand)
  executive(add); lowerMouths(add, fine); vipMouths(add, fine); frontWalls(add, fine); flanks(add, fine); upperTiers(add); upperMouths(add, fine); brows(add, fine)
  for (const place of corners) cornerStand(add, place, fine)
  if (fine) { lowerAisles(add); upperAisles(add) }
}
