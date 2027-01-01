import { decks, stadium } from './geometry.js'
import { block, mix, p3, pairs } from './pen.js'

const { main, back, north, screen, masts } = stadium.shell.roof, { end_line: ends } = stadium.shell.stands.north
export { back, main, masts, north, screen }
const last = deck => { const [, { at, floor }] = [...deck.rows].at(-1); return { floor, back: at + stadium.shell.chairs.riser_behind } }
const top = { main: last(decks.main_upper), back: last(decks.back_upper), north: last(decks.north_upper), south: last(decks.south) }
export const by = s => top.back.back + s, wall = top.north.back + north.rear[0], wallFoot = top.north.floor, face = -(top.south.back + screen.back_of_row)
const count = (n, make) => Array.from({ length: n }, (_, i) => make(i)), signs = [-1, 1]
const height = line => s => { const i = Math.max(1, line.findIndex(([v]) => v >= s) === -1 ? line.length - 1 : line.findIndex(([v]) => v >= s)), [a, b] = [line[i - 1], line[i]]; return mix(a[1], b[1], (s - a[0]) / (b[0] - a[0])) }

export const light = {
  roof_main_deck: 0x24221f, roof_main_verge: 0x8d8d89, roof_main_fascia: 0xc8c8c4, roof_main_fascia_slot: 0x3d3c39, roof_main_rear_beam: 0x55534e, roof_main_top_chords: 0x3a3a36, roof_main_strut: 0xc9c7bf, roof_main_rear_legs: 0x8f8d86, roof_main_rear_posts: 0x6f6d67,
  roof_main_purlins: 0x33322e, roof_main_catwalk_front: 0x4a4a46, roof_main_catwalk_rear: 0x3c3c39, roof_main_catwalk_cross: 0x3c3c39,
  roof_back_deck: 0xd9dce2, roof_back_fascia: 0xd9dce2, roof_back_soffit: 0x584f36, roof_back_rear_beam: 0x4a4432, roof_back_front_posts: 0xb8b6b0, roof_back_rear_posts: 0x41423e, roof_back_frame: 0xdfe3e6, roof_back_centre_frame: 0x8a7a68, roof_back_gear_boxes: 0x55595c,
  roof_north_deck: 0x25292a, roof_north_verge: 0x6d7274, roof_north_fascia: 0x8b9092, roof_north_truss: 0x70777a, roof_north_cross_truss: 0x5a6163, roof_north_top_pipe: 0xe4e7e8, roof_north_top_feet: 0xdfe2e3, roof_north_end_posts: 0xcfd2d2, roof_north_outriggers: 0xe4e7e8, roof_north_side_walls: 0x4b5052, roof_north_back_wall: 0x2c342c,
  screen_box: 0x2b3c56, screen_box_side: 0xbfc0d2, screen_display: 0x1b3f86, screen_name_board: 0xd5d7da, screen_sponsor_boards: 0xd5d7da, screen_feet: 0xb5b2aa, mast_southeast_poles: 0x8c9094, mast_southwest_courts: 0x6a5547
}
export const screens = ['screen_display']

export const mainTop = height([main.front, main.back]), backUnder = height(back.under), backTop = height([back.front, back.rear])
export const northTop = height([...north.line, [wall, north.rear[1]]]), northLower = height(north.truss.lower)
export const trusses = count(2 * main.truss.each + 1, i => (i - main.truss.each) * main.truss.step + main.truss.shift)
export const northTrusses = count(north.truss.count, i => north.truss.from + i * north.truss.step)
export const strutLine = height([main.strut.tip, main.strut.fork, main.strut.rear].map(([y, z]) => [-y, z]))
export const under = main.sheet + main.purlins.size[1]
const chordDrop = under + main.truss.chord[1] / 2

// 日かげの計算に使う、屋根の覆う範囲。line は、across の向きに沿った上の面の高さ（折れ線）。
export const covers = [
  { name: 'main', across: 'y', x: [-main.half, main.half], y: [main.back[0], main.front[0]], line: [main.back, main.front], transmission: 0 },
  { name: 'back', across: 'y', x: back.x, y: [by(back.front[0]), by(back.rear[0])], line: [back.front, back.rear].map(([s, z]) => [by(s), z]), transmission: 0 },
  { name: 'north', across: 'x', x: [north.line[0][0], wall], y: north.y, line: [...north.line, [wall, north.rear[1]]], transmission: 0 }
]
// (x, y) の上にある屋根。{ z 上の面の高さ, transmission 日を通す割合 }。屋根が無ければ null。
export function roofAt(x, y) {
  const over = covers.find(c => x >= c.x[0] && x <= c.x[1] && y >= c.y[0] && y <= c.y[1])
  return over ? { z: height(over.line)(over.across === 'x' ? x : y), transmission: over.transmission } : null
}

const minus = (a, b) => a.map((v, k) => v - b[k]), unit = v => { const l = Math.hypot(...v); return v.map(x => x / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const move = (p, v, k) => p.map((x, i) => x + v[i] * k)
function rod(add, name, p, q, w, { sides = 4, h = w, ends = false } = {}) {
  const dir = unit(minus(q, p)), side = Math.hypot(dir[0], dir[1]) < 1e-3 ? [1, 0, 0] : unit([-dir[1], dir[0], 0]), up = cross(dir, side), long = Math.hypot(...minus(q, p)), turn = Math.tan(Math.PI / sides)
  const ring = e => count(sides, i => { if (sides === 4) return move(move(e, side, [-1, 1, 1, -1][i] * w / 2), up, [-1, -1, 1, 1][i] * h / 2); const a = (i + 0.5) / sides * 2 * Math.PI, r = w / 2 / Math.cos(Math.PI / sides); return move(move(e, side, Math.cos(a) * r), up, Math.sin(a) * r) })
  const [a, b] = [ring(p), ring(q)], face = points => add(name, points.map(v => p3(...v)), [-turn, 0, turn, 0, turn, long, -turn, long])
  for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; face([a[i], a[j], b[j], b[i]]) }
  if (ends) for (const r of [a, b]) for (let i = 1; i + 2 < sides; i += 2) add(name, [r[0], r[i], r[i + 1], r[i + 2]].map(v => p3(...v)), [0, 0, 0, 0, 0, 0, 0, 0])
}

function mainRoof(add) {
  const { half, front, back: rear, sheet, edge, fascia, truss, strut, legs, posts, purlins, walk } = main, bar = (name, p, q, w, options) => rod(add, name, p, q, w, options)
  const slope = (name, [x0, x1], [y0, y1], drop) => add(name, [p3(x0, y0, mainTop(y0) - drop), p3(x1, y0, mainTop(y0) - drop), p3(x1, y1, mainTop(y1) - drop), p3(x0, y1, mainTop(y1) - drop)], [x0, -y0, x1, -y0, x1, -y1, x0, -y1])
  for (const [a, b] of pairs([-half, ...trusses, half])) slope('roof_main_deck', [a, b], [front[0], rear[0]], sheet)
  for (const k of signs) {
    const [a, b] = [front, rear].map(([y]) => [k * half, y, mainTop(y)])
    add('roof_main_verge', [a, b, move(b, [0, 0, -1], edge), move(a, [0, 0, -1], edge)].map(p => p3(...p)), [0, 0, 36, 0, 36, 1, 0, 1])
  }
  const [y, z] = front, tip = y + fascia.out, split = z - fascia.cap, inner = tip - fascia.deep, low = split - fascia.drop
  const strip = (name, [y0, z0], [y1, z1]) => add(name, [p3(-half, y0, z0), p3(half, y0, z0), p3(half, y1, z1), p3(-half, y1, z1)], [-half, 0, half, 0, half, 1, -half, 1])
  strip('roof_main_fascia', [tip, split], [tip, z]); strip('roof_main_fascia_slot', [inner, low], [tip, split]); strip('roof_main_deck', [inner, low], [inner, z - sheet])
  for (const k of signs) add('roof_main_fascia', [[tip, split], [tip, z], [inner, z], [inner, low]].map(([a, b]) => p3(k * (half + 0.01), a, b)), [0, 0, 0, 1, 1, 1, 1, 0])
  bar('roof_main_rear_beam', [-half, main.rear_beam.y, main.rear_beam.z], [half, main.rear_beam.y, main.rear_beam.z], main.rear_beam.size)
  for (const v of purlins.y) { const [w, h] = purlins.size, at = x => [x, v, mainTop(v) - sheet - h / 2]; bar('roof_main_purlins', at(-half), at(half), w, { h }) }
  for (const x of trusses) {
    const slim = Math.abs(x) > trusses.at(-1) - 0.1, [trunk, foot, branch] = strut.size.map(w => slim ? strut.end_size : w), at = ([v, h]) => [x, v, h], round = { sides: 8 }
    for (const k of signs) bar('roof_main_top_chords', [x + k * truss.gauge, truss.from, mainTop(truss.from) - chordDrop], [x + k * truss.gauge, rear[0] + 0.1, mainTop(rear[0] + 0.1) - chordDrop], truss.chord[0], { h: truss.chord[1] })
    bar('roof_main_strut', at(strut.tip), at(strut.fork), trunk, { ...round, ends: true }); bar('roof_main_strut', at(strut.fork), at(strut.foot), foot, round); bar('roof_main_strut', at(strut.fork), at(strut.rear), branch, round)
    for (const k of signs) bar('roof_main_rear_legs', [x + k * legs.gauge, strut.foot[0] - 0.2, strut.foot[1] - 0.15], [x + k * legs.gauge, ...strut.rear], legs.size, round)
    bar('roof_main_rear_posts', [x, posts.y, posts.bottom], [x, posts.y, mainTop(posts.y) - chordDrop], posts.size)
  }
  const floor = (name, [x0, x1], [y0, y1], z) => block(add, name, [x0, x1], [y0, y1], [z, z + walk.thick], [])
  floor('roof_main_catwalk_front', walk.front.x, walk.front.y, walk.front.z); floor('roof_main_catwalk_rear', walk.rear.x, walk.rear.y, walk.rear.z)
  const [x0, x1] = walk.across.x
  for (const [[a, p], [b, q]] of pairs(walk.across.line)) add('roof_main_catwalk_cross', [p3(x0, a, p), p3(x1, a, p), p3(x1, b, q), p3(x0, b, q)], [x0, -a, x1, -a, x1, -b, x0, -b])
}

export const frameHalves = [[back.centre.x[0], -1], [back.centre.x[1], 1]].map(([x, k]) => count(back.frame.bays + 1, i => x + k * i * back.frame.post))
export const framePipes = count(back.frame.pipes, i => mix(back.frame.z[0] + 0.25, back.frame.z[1], i / (back.frame.pipes - 1)))
function backRoof(add, fine) {
  const { x: [x0, x1], fascia, under, border, rear_beam: beam, front_posts: posts, rear_posts: piers, frame } = back, [y, z] = [by(back.front[0]), back.front[1]], low = under[0][1], split = z - fascia.cap, far = by(back.rear[0])
  const strip = (name, a, b, [s0, h0], [s1, h1], v0 = 0, v1 = 1) => add(name, [p3(a, s0, h0), p3(b, s0, h0), p3(b, s1, h1), p3(a, s1, h1)], [a, v0, b, v0, b, v1, a, v1])
  const [a, b] = [x0 + fascia.end, x1 - fascia.end], lip = y - fascia.out
  strip('roof_back_fascia', a, b, [y, low], [y, split]); strip('roof_back_fascia', x0, x1, [lip, split], [lip, z], 2, 3); strip('roof_back_fascia', x0, x1, [lip, split], [y + fascia.recess, split], 2, 2); strip('roof_back_fascia', x0, x1, [lip, z], [y + 0.4, z], 3, 3)
  for (const [p, q] of [[x0, a], [b, x1]]) { strip('roof_back_fascia', p, q, [y + fascia.recess, low], [y + fascia.recess, split], 2, 2.2); strip('roof_back_fascia', p, q, [y, low], [y, low + 0.12], 2, 3) }
  for (const x of [a, b]) add('roof_back_fascia', [p3(x, lip, low), p3(x, y + fascia.recess, low), p3(x, y + fascia.recess, split), p3(x, lip, split)], [0, 2.6, 0, 2.6, 0, 3, 0, 3])
  for (const [[s0, h0], [s1, h1]] of pairs(under)) for (const [u, v] of pairs([x0, x0 + border, x1 - border, x1])) strip('roof_back_soffit', u, v, [by(s0), h0], [by(s1), h1], s0 - under[0][0], s1 - under[0][0])
  for (const x of [x0, x1]) for (const [[s0, h0], [s1, h1]] of pairs(under)) add('roof_back_deck', [p3(x, by(s0), h0), p3(x, by(s1), h1), p3(x, by(s1), backTop(s1)), p3(x, by(s0), backTop(s0))])
  strip('roof_back_deck', x0, x1, [far, under.at(-1)[1]], [far, back.rear[1]])
  block(add, 'roof_back_rear_beam', [-1, 1].map(k => k * (Math.max(...piers.x) + piers.size[0] / 2 - 0.02)), [by(beam.y) - beam.size / 2, by(beam.y) + beam.size / 2], [beam.z, under.at(-1)[1]], ['top'])
  for (const x of posts.x) {
    const s = posts.size / 2, z = [top.back.floor, backUnder(posts.y) + 0.05], part = (x0, x1, deep, skip) => block(add, 'roof_back_front_posts', [x + x0, x + x1], [by(posts.y) - deep, by(posts.y) + deep], z, ['bottom', 'top', ...skip])
    part(-s, posts.flange - s, s, []); part(s - posts.flange, s, s, []); part(posts.flange - s, s - posts.flange, s - posts.groove, ['low_x', 'high_x'])
  }
  for (const x of piers.x.flatMap(v => [-v, v])) {
    const [wide, deep] = piers.size, lean = piers.lean / (piers.z[1] - piers.z[0]), at = (i, s, h) => p3(x + i * wide / 2, by(piers.y) + (h - piers.z[0]) * lean + s, h), [h0, h1] = [piers.bottom, under.at(-1)[1]]
    for (const s of [0, deep]) add('roof_back_rear_posts', [at(-1, s, h0), at(1, s, h0), at(1, s, h1), at(-1, s, h1)])
    for (const i of signs) add('roof_back_rear_posts', [at(i, 0, h0), at(i, deep, h0), at(i, deep, h1), at(i, 0, h1)])
  }
  for (const x of back.gear.x) { const [wide, deep, high] = back.gear.size, s = by(back.gear.y); block(add, 'roof_back_gear_boxes', [x - wide / 2, x + wide / 2], [s, s + deep], [backTop(back.gear.y), backTop(back.gear.y) + 0.4 + high]) }
  const c = back.centre, s = by(frame.y[0])
  for (const h of c.z) rod(add, 'roof_back_centre_frame', [c.x[0], s, h], [c.x[1], s, h], c.size)
  if (!fine) return
  for (const x of c.x) rod(add, 'roof_back_centre_frame', [x, s, c.z[0]], [x, s, c.z[1]], c.size)
  for (const line of frameHalves) {
    for (const [i, v] of frame.y.entries()) {
      for (const x of line) rod(add, 'roof_back_frame', [x, by(v), backTop(v)], [x, by(v), frame.z[1]], frame.size)
      for (const h of framePipes) rod(add, 'roof_back_frame', [line[0], by(v), h], [line.at(-1), by(v), h], frame.size)
      if (!i) for (const [k, [p, q]] of pairs(line).entries()) if (k % frame.brace === 1) rod(add, 'roof_back_frame', [p, by(v), framePipes[0]], [q, by(v), frame.z[1]], frame.size)
    }
    for (const x of line) for (const h of [framePipes[0], framePipes.at(-1)]) rod(add, 'roof_back_frame', [x, by(frame.y[0]), h], [x, by(frame.y[1]), h], frame.size)
  }
}

function northRoof(add, fine) {
  const { y: [y0, y1], line, rear, sheet, edge, fascia, truss, cross: girder, pipe, posts, outrigger: rig, side_wall: side, back_wall: rearWall } = north, x0 = line[0][0], bar = (name, p, q, w, options) => rod(add, name, p, q, w, options)
  const nodes = [...line, [wall, rear[1]]], slope = drop => { for (const [[a, p], [b, q]] of pairs(nodes)) for (const [u, v] of pairs([y0, ...northTrusses, y1])) add('roof_north_deck', [p3(a, u, p - drop), p3(a, v, p - drop), p3(b, v, q - drop), p3(b, u, q - drop)], [u, a, v, a, v, b, u, b]) }
  slope(sheet)
  for (const y of [y0, y1]) for (const [[a, p], [b, q]] of pairs(nodes)) add('roof_north_verge', [p3(a, y, p - edge), p3(b, y, q - edge), p3(b, y, q), p3(a, y, p)], [a, 0, b, 0, b, 1, a, 1])
  const z = line[0][1], face = (s, h0, h1) => add('roof_north_fascia', [p3(s, y0, h0), p3(s, y1, h0), p3(s, y1, h1), p3(s, y0, h1)], [y0, 0, y1, 0, y1, 1, y0, 1])
  face(x0, z - fascia, z); face(x0 + 0.2, z - fascia, z - sheet); add('roof_north_fascia', [p3(x0, y0, z - fascia), p3(x0, y1, z - fascia), p3(x0 + 0.2, y1, z - fascia), p3(x0 + 0.2, y0, z - fascia)], [y0, 0, y1, 0, y1, 0, y0, 0])
  for (const y of northTrusses) for (const [i, [[a, p], [b, q]]] of pairs(truss.lower).entries()) bar('roof_north_truss', [a, y, p], [b, y, q], truss.size[i])
  const [g0, g1] = [rig.top[1], rig.top[2]], mids = count(truss.count + 1, i => Math.min(g1, Math.max(g0, northTrusses[0] + (i - 0.5) * truss.step))), x = girder.x, half = truss.step / 2
  bar('roof_north_cross_truss', [x, posts.y[0], girder.z], [x, posts.y[1], girder.z], girder.size); bar('roof_north_top_pipe', [pipe.x, g0, pipe.z], [pipe.x, g1, pipe.z], pipe.size, { sides: 8, ends: true })
  for (const y of northTrusses) for (const k of signs) {
    const m = mids.reduce((a, b) => Math.abs(b - (y + k * half)) < Math.abs(a - (y + k * half)) ? b : a)
    bar('roof_north_top_feet', [pipe.x, m, pipe.z], [x, y, girder.joint], pipe.feet, { sides: fine ? 8 : 4 }); if (fine) bar('roof_north_cross_truss', [x, m, girder.z], [x, y, girder.joint], girder.web)
  }
  for (const [i, k] of signs.entries()) {
    const y = posts.y[i], s = posts.size / 2, at = ([u, a, b, h]) => [u, i ? b : a, h], [foot, knee, head] = [rig.foot, rig.knee, rig.top].map(at)
    block(add, 'roof_north_end_posts', [posts.x - s, posts.x + s], [y - s, y + s], posts.z, ['bottom', 'top'])
    bar('roof_north_outriggers', foot, knee, rig.size, { sides: 8 }); bar('roof_north_outriggers', knee, head, rig.size, { sides: 8 }); bar('roof_north_outriggers', knee, [posts.x, y, rig.tie], rig.thin); bar('roof_north_outriggers', knee, [posts.x, y, knee[2] - 0.2], rig.thin)
    const w = i ? y1 : y0, foot0 = ends[i ? 'east' : 'west'].at(-1)[1], under = u => northTop(u) - edge
    add('roof_north_side_walls', [p3(side.x, w, foot0), p3(wall, w, foot0), p3(wall, w, under(wall)), p3(side.x, w, under(side.x))], [0, 0, wall - side.x, 0, wall - side.x, 1, 0, 1])
  }
  add('roof_north_back_wall', [p3(wall, y0, top.north.floor), p3(wall, y1, top.north.floor), p3(wall, y1, rear[1]), p3(wall, y0, rear[1])], [y0, 0, y1, 0, y1, 1, y0, 1])
  for (const y of fine ? northTrusses : []) block(add, 'roof_north_back_wall', [wall - rearWall.pier[1], wall], [y - rearWall.pier[0] / 2, y + rearWall.pier[0] / 2], [top.north.floor, rear[1]], ['high_x', 'bottom', 'top'])
}

export const footOf = ([y0, y1]) => [(y0 + y1 - screen.feet.wide) / 2, (y0 + y1 + screen.feet.wide) / 2]
function southScreen(add) {
  const { y: [y0, y1], z: [z0, z1], display, name_board: plate, boards, feet } = screen, near = face, far = face - screen.depth
  const sheet = (name, [a, b], [p, q], out) => add(name, [p3(near + out, b, p), p3(near + out, a, p), p3(near + out, a, q), p3(near + out, b, q)], [0, 0, 1, 0, 1, 1, 0, 1])
  add('screen_box', [p3(near, y0, z0), p3(near, y1, z0), p3(near, y1, z1), p3(near, y0, z1)], [y0, 0, y1, 0, y1, 1, y0, 1])
  block(add, 'screen_box_side', [far, near], [y0, y1], [z0, z1], ['high_x'])
  sheet('screen_display', display.y, display.z, 0.05)
  sheet('screen_name_board', plate.y, plate.z, 0.06)
  for (const y of boards.y) sheet('screen_sponsor_boards', y, boards.z, 0.06)
  for (const y of feet.y) block(add, 'screen_feet', [far, near - feet.inset], footOf(y), [feet.bottom, z0], ['bottom', 'top'])
}

function outerMasts(add) {
  for (const [x, y, z0, z1] of masts.southeast) rod(add, 'mast_southeast_poles', [x, y, z0], [x, y, z1], masts.size, { sides: 8 })
  for (const [x, y, z] of masts.courts.at) rod(add, 'mast_southwest_courts', [x, y, 0], [x, y, z - 0.8], masts.courts.size, { sides: 8 })
}

export function build(add, fine) { mainRoof(add); backRoof(add, fine); northRoof(add, fine); southScreen(add); outerMasts(add) }

const spread = (i, n) => ((i * n) % 1 - 0.5)
const { front, rear, down } = main.lamps
export const frontLamps = count(2 * front.bays, i => (i - front.bays + 0.5) * main.truss.step + main.truss.shift).flatMap(x => front.columns.flatMap((dx, c) => (c % 3 ? [0, 1] : [front.single]).map(tier => ({ at: [x + dx, front.y, front.z[tier]], tier }))))
export const rearLamps = [...rear.low.map(x => ({ at: [x, rear.y, rear.z[0]], tier: 0 })), ...rear.high.map(x => ({ at: [x, rear.y, rear.z[1]], tier: 1 }))].sort((a, b) => a.at[0] - b.at[0])
export const topLamps = frameHalves.flatMap(line => {
  const k = Math.sign(line[1] - line[0]), columns = line.flatMap((x, i) => i ? [x - k * back.lamps.pair, x + k * back.lamps.pair] : [x + k * back.lamps.pair])
  return columns.slice(0, back.lamps.high).flatMap((x, i) => (i < back.lamps.low ? [0, 1] : [1]).map(tier => ({ at: [x, by(back.frame.y[0]) - 0.35, back.lamps.z[tier]], tier, side: line.some(v => Math.abs(x - back.lamps.pair - v) < 0.01) ? 1 : -1 })))
}).sort((a, b) => a.at[0] - b.at[0])
const aimed = (row, list, reach, turn) => list.map(({ at, tier, side }, i) => ({ at, row, power: 1, aim: [at[0] * 0.95 + (side ? side * turn : spread(i, 0.618) * turn), -Math.sign(at[1]) * (reach[tier] + spread(i, 0.37) * 24), 0] }))
export const lamps = [...aimed('main_front', frontLamps, [2, 18], 26), ...aimed('main_rear', rearLamps, [-14, 4], 26), ...aimed('back_top', topLamps, [-6, 16], 22)]
export const downLamps = down.x.map(x => [x, down.y, down.z])
