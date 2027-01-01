import { lines, place, stadium } from './geometry.js'
import { p3, pairs, pen } from './pen.js'
import { columns, pillar } from './roof.js'

export const a = Object.fromEntries(Object.entries(stadium.shell.annex).filter(([, entry]) => entry.value).map(([key, entry]) => [key, entry.value]))
export const sides = ['south', 'north']

export const light = {
  windowlow: 0x647476, windowup: 0x5c6e73, windownorth: 0x4e626d, beltgrey: 0x829599, beltcap: 0x97a7a9, boxsill: 0x39484f, boxunder: 0x0a121b, boxend: 0x6f7b7e, boxfloor: 0x6c7573, upwall: 0x515956, uppillar: 0x737b77, corridor: 0x10151a,
  blackwall: 0x08121d, blackdoor: 0x262f38, lowstep: 0x8b9088, reardeck: 0x8d938d, backbrown: 0x3a322b, boxpost: 0x6d736d, annexstair: 0x0b1016, northshade: 0x060b11,
  mediadeck: 0x9da69f, mediawall: 0x575f59, medialattice: 0x6d7274, deckpillar: 0x3f4643, mediabox: 0x6c7367, greybox: 0x82878a,
  stairtower: 0x728283, walkroof: 0xd0d6d3, lookout: 0x5f6b6d, passage: 0x7fbbd4, passagefloor: 0x7b8486, gapbox: 0x7fbbd4, gapmouth: 0x2b2a26, gapfloor: 0x6b6a5f, gaphedge: 0x3a4a2a,
  ramp: 0xccd3cf, rampbeam: 0x707878, rampwall: 0x616663, rampcolumn: 0x898c86, rampdoor: 0xc2ced2, rampgate: 0x144383, rampmouth: 0x0d1216, mainendwall: 0xa7a9a3, endhollow: 0x7d817c, endmouth: 0x14181b
}

const both = z => Array.isArray(z) ? z : [z, z]
function frame(add, at) {
  const face = (name, points, [u0, u1] = [0, 1]) => add(name, points.map(p => at(...p)), [u0, 0, u1, 0, u1, 1, u0, 1])
  const heights = (line, x) => { const [p, q] = pairs(line).find(([, q]) => x <= q[0] + 1e-9) ?? pairs(line).at(-1); return p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]) }
  return {
    face,
    box(name, [a0, a1], [b0, b1], [low, high], skip = 'bottom') {
      const [[l0, l1], [h0, h1]] = [both(low), both(high)], draw = (key, points, u) => skip.includes(key) || face(name, points, u)
      draw('front', [[a0, b0, l0], [a1, b0, l1], [a1, b0, h1], [a0, b0, h0]], [a0, a1]); draw('back', [[a0, b1, l0], [a1, b1, l1], [a1, b1, h1], [a0, b1, h0]], [a0, a1])
      draw('right', [[a0, b0, l0], [a0, b1, l0], [a0, b1, h0], [a0, b0, h0]], [b0, b1]); draw('left', [[a1, b0, l1], [a1, b1, l1], [a1, b1, h1], [a1, b0, h1]], [b0, b1])
      draw('top', [[a0, b0, h0], [a1, b0, h1], [a1, b1, h1], [a0, b1, h0]], [a0, a1]); draw('bottom', [[a0, b0, l0], [a1, b0, l1], [a1, b1, l1], [a0, b1, l0]], [a0, a1])
    },
    curtain(name, high, low, [from, to], point) {
      const cuts = [from, ...new Set([...high, ...low].map(([x]) => x).filter(x => x > from + 1e-6 && x < to - 1e-6).sort((x, y) => x - y)), to]
      for (const [x, y] of pairs(cuts)) face(name, [point(x, heights(low, x)), point(y, heights(low, y)), point(y, heights(high, y)), point(x, heights(high, x))], [x, y])
    }
  }
}

const main = lines.main, [, straight, bend] = main
// w は、両端の弧の所でも、まっすぐな所と同じに x に沿って数える。
export const middle = (w, s, z) => p3(straight.x + w - straight.from, straight.y - s, z)
const turn = bend.turn + (bend.to - bend.from) / bend.radius, along = Math.cos(turn), out = Math.sin(turn), corner = place(main, main.end, 0)
// メインの両端の先の座標。t は端の面から外へ、s は前の壁から後ろへ（m）。
export const end = side => (t, s, z) => p3((side === 'north' ? 1 : -1) * (corner.x + t * along + s * out), corner.y + t * out - s * along, z)

// s は end と同じ。t は s = 0 の所で測り、t が一定の面は、弧の半径の向きに立つ（後ろほど外へ出る）。
export const endWall = side => { const at = end(side); return (t, s, z) => at(t * (1 + s / bend.radius), s, z) }

const [rampFrom, rampTo] = a.ramp.w_s.map(([w, s]) => place(main, w, s)), rampLong = Math.hypot(rampTo.x - rampFrom.x, rampTo.y - rampFrom.y), rampX = (rampTo.x - rampFrom.x) / rampLong, rampY = (rampTo.y - rampFrom.y) / rampLong
// 北のスロープの壁に沿う座標。k は壁に沿う長さ、b は壁の面から後ろへ（m）。
export const rampAt = (k, b, z) => p3(rampFrom.x + k * rampX + b * rampY, rampFrom.y + k * rampY - b * rampX, z)

function upper(add) {
  const { box, face } = frame(add, middle), { w: [w0, w1], s: [front, rear], z: [z0, z1, z2, z3], belt, belt_w: beltW, top_z: top } = a.box, { corridor: c, balcony: b, window_low: low } = a, floor = b.floor_z
  const wall = (name, [from, to], s, [z, t]) => face(name, [[from, s, z], [to, s, z], [to, s, t], [from, s, t]], [from, to])
  face('boxunder', [[w0, front, z0], [c.w[1], front, z0], [c.w[1], rear, z0], [w0, rear, z0]], [w0, c.w[1]]); wall('boxunder', [w0, w1], front, [z0, z1]); wall('boxsill', [w0, low.w[1]], front, [z1, z2]); wall('windowlow', low.w, front, [z2, z3])
  wall('boxsill', [w0, low.w[0]], front, [z2, z3]); wall('boxsill', c.w, front, [z1, c.floor_z[1]])
  box('corridor', c.w, [front, c.back_s], [c.floor_z[1], z3], 'front left'); face('corridor', [[c.w[0], front, c.floor_z[1]], [c.w[1], front, c.floor_z[1]], [c.w[1], c.back_s, c.floor_z[1]], [c.w[0], c.back_s, c.floor_z[1]]])
  face('boxend', [[w0, front, z0], [w0, rear, z0], [w0, rear, floor], [w0, front, floor]], [front, rear]); face('boxend', [[c.w[1], front, z0], [c.w[1], rear, z0], [c.w[1], rear, c.floor_z[1]], [c.w[1], front, c.floor_z[1]]], [front, rear]); face('boxend', [[c.w[1], c.back_s, c.floor_z[1]], [c.w[1], rear, c.floor_z[1]], [c.w[1], rear, floor], [c.w[1], c.back_s, floor]], [c.back_s, rear]); wall('corridor', [beltW[1], c.w[1]], c.back_s, [z3, floor]); face('corridor', [[beltW[1], front, z3], [c.w[1], front, z3], [c.w[1], c.back_s, z3], [beltW[1], c.back_s, z3]])
  belt.slice(1).forEach(([s, z], i) => face(i ? 'beltcap' : 'beltgrey', [[beltW[0], ...belt[i]], [beltW[1], ...belt[i]], [beltW[1], s, z], [beltW[0], s, z]], beltW))
  for (const w of beltW) face('beltgrey', [[w, ...belt[0]], [w, c.back_s, z3], [w, c.back_s, floor], [w, ...belt[2]]], [0, 3])
  face('boxfloor', [[beltW[0], belt[2][0], floor], [beltW[1], belt[2][0], floor], [beltW[1], b.wall.s, floor], [beltW[0], b.wall.s, floor]], beltW)
  const { glass, wall: plain, north } = b
  wall('windowup', glass.w, glass.s, [floor, top]); wall('boxsill', [w0 - 0.6, glass.w[0]], glass.s, [floor, top]); face('boxend', [[w0, glass.s, floor], [w0, rear, floor], [w0, rear, top], [w0, glass.s, top]], [glass.s, rear])
  face('boxsill', [[plain.w[0], glass.s, floor], [plain.w[0], plain.s, floor], [plain.w[0], plain.s, top], [plain.w[0], glass.s, top]]); wall('upwall', plain.w, plain.s, [floor, top]); for (const pillar of plain.pillars) box('uppillar', pillar, [plain.s - 0.35, plain.s], [floor, top], 'back top bottom')
  wall('windownorth', north.w, north.s, [floor, top]); face('boxsill', [[north.w[0], north.s, floor], [north.w[0], plain.s, floor], [north.w[0], plain.s, top], [north.w[0], north.s, top]]); face('boxend', [[w1, north.s, floor], [w1, rear, floor], [w1, rear, top], [w1, north.s, top]], [north.s, rear])
}

function behind(add, fine) {
  const draw = pen(add, 'main')
  const { box, face } = frame(add, middle), { black: k, deck: d, rear: r } = a, roof = a.box.z[0], [near, deep, last] = k.s, [r1, r2] = r.s, floor = r.floor_z
  const wall = (name, [from, to], s, [z, t]) => face(name, [[from, s, z], [to, s, z], [to, s, t], [from, s, t]], [from, to]), side = (name, w, [s0, s1], [z, t]) => face(name, [[w, s0, z], [w, s1, z], [w, s1, t], [w, s0, t]], [s0, s1]), level = (name, [from, to], [s0, s1], z) => face(name, [[from, s0, z], [to, s0, z], [to, s1, z], [from, s1, z]], [from, to])
  box('blackwall', k.south, [k.south_s, last], [k.south_floor_z, roof], 'top bottom')
  for (const w of k.front) wall('blackwall', w, near, [k.floor_z, roof])
  for (const w of k.recess) { wall('blackwall', w, deep, [k.step_z, roof]); wall('lowstep', w, near, [k.floor_z, k.step_z]); level('lowstep', w, [near, deep], k.step_z); for (const at of w) if (at !== d.w[0]) side('blackwall', at, [near, deep], [k.step_z, roof]) }
  for (const w of [[k.front[0][0], d.w[1]], k.front[1], k.recess[1]]) level('lowstep', w, [18.75, near], k.floor_z); wall('blackwall', [d.w[1] - 0.3, d.w[1]], near, [k.floor_z, d.z[0]]); wall('lowstep', [d.w[0], d.w[0] + 0.3], near, [k.floor_z, k.step_z])
  side('blackwall', k.front[0][0], [near, last], [k.floor_z, roof]); side('blackwall', k.recess[1][1], [deep, r2], [k.step_z, roof]); wall('backbrown', k.brown_w, r2, [floor, roof])
  for (const [from, to, top] of k.doors) wall('blackdoor', [from, to], deep - 0.03, [k.step_z, top])
  { const [from, to, top] = k.door_north; wall('blackdoor', [from, to], near - 0.03, [k.floor_z, top]) }

  const [d0, d1] = d.w, [f, back] = d.s, [z0, z1] = d.z, { lattice } = d
  box('mediadeck', d.w, [f, back], d.z, ''); wall('mediawall', [d0 + 0.3, d1 - 0.3], near, [k.floor_z, z0]); for (const w of [d0 + 0.3, d1 - 0.3]) side('mediawall', w, [near, deep], [k.floor_z, z0])
  wall('boxunder', d.w, f + 1.6, [d.ceiling_z, roof]); level('boxunder', d.w, [f + 1.6, back], d.ceiling_z)
  wall('medialattice', lattice.w, back, [z1, d.ceiling_z]); wall('blackwall', [d0, lattice.w[0]], back, [z1, d.ceiling_z]); wall('blackwall', [lattice.w[1], d1], back, [z1, d.ceiling_z]); side('blackwall', d0, [deep, back], [z1, roof]); side('blackwall', d1, [near, back], [z1, roof])
  for (const w of d.pillars) box('deckpillar', w, [20.2, 20.9], [z1, d.ceiling_z], 'top bottom'); for (const w of d.hung) box('deckpillar', w, [20.2, 20.7], [19, d.ceiling_z], 'top')
  for (const [from, to, top] of d.boxes) box('mediabox', [from, to], d.boxes_s, [z1, top])

  for (const [from, to] of r.w) draw.band('reardeck', [r1, floor], [r2, floor], from, to)
  { const [w0, w1, w2] = r.south_edge, [shelf, over] = r.south_z; wall('lowstep', [w0, w1], r1, [shelf, floor]); wall('lowstep', [w1, w2], r.beam_s, [over, floor]); level('reardeck', [w1, w2], [r.beam_s, r1], floor); wall('lowstep', [w1, w2], r1, [13.66, over]) }
  for (const [key, { w, s, z, foot_z: foot }] of Object.entries(a.booths)) {
    box('greybox', w, s, z, 'top'); box('greybox', [w[0] + 0.1, w[1] - 0.1], [s[0] + 0.1, s[1] - 0.1], [z[0], z[1] - 0.05], 'top bottom'); level('greybox', w, s, z[0] + 0.02)
    if (key === 'south') { level('greybox', w, [s[0], s[1]], foot + 0.45); for (const p of [0, 1, 2, 3]) { const at = w[0] + 0.06 + (w[1] - w[0] - 0.12) * p / 3; if (fine) box('greybox', [at - 0.05, at + 0.05], [s[0], s[0] + 0.1], [foot, z[0]], 'top bottom') } }
  }
  for (const w of columns.box_w) pillar(add, 'boxpost', 'south', w, roof)
  a.posts.w.forEach((w, i) => box('boxpost', w, a.posts.s, [a.posts.foot_z[i], roof], 'top bottom'))
  { const { w: [w0, w1], top: [ts, tz], foot: [es, ez] } = a.stair_north, thick = 0.45; for (const h of [0, thick]) face('annexstair', [[w0, es, ez + h], [w1, es, ez + h], [w1, ts, tz + h - thick], [w0, ts, tz + h - thick]]); for (const w of [w0, w1]) face('annexstair', [[w, es, ez], [w, ts, tz - thick], [w, ts, tz + 0.9], [w, es, ez + thick + 0.9]]) }

  const n = a.shade_north, low = n.low_w_z, last26 = end('north')
  for (const [[p, z], [q, t]] of pairs(low)) if (z === t) draw.band('northshade', [n.s, z], [n.s, n.top_z], p, q); else add('northshade', [draw.at(p, n.s, z), draw.at(q, n.s, t), draw.at(q, n.s, n.top_z), draw.at(p, n.s, n.top_z)], [p, 0, q, 0, q, 1, p, 1])
  const [, edge] = low.at(-1), [t, s] = n.corner; add('northshade', [draw.at(low.at(-1)[0], n.s, edge), last26(t, s, edge - 0.1), last26(t, s, n.top_z), draw.at(low.at(-1)[0], n.s, n.top_z)])
  const { blue_bottom: upper, low_north: [turnAt] } = stadium.shell.roof.main.ends; add('northshade', [last26(t, s, edge - 0.1), p3(...turnAt), p3(...upper), last26(t, s, n.top_z)])
}

function tower(add, side) {
  const c = a.ends, e = c[side], at = end(side), { box } = frame(add, at), [front, rear] = c.s, half = c.column / 2, sign = side === 'north' ? 1 : -1, thick = c.roof_thick
  const roofAt = t => { const [p, q] = pairs(e.roof).find(([, q]) => t <= q[0]) ?? pairs(e.roof).at(-1); return p[1] + (q[1] - p[1]) * Math.max(0, t - p[0]) / (q[0] - p[0]) }
  for (const [t, s] of [...e.columns, ...e.rear_columns]) box('stairtower', [t - half, t + half], [s - half, s + half], [0, roofAt(t) - thick], 'top bottom')
  for (const [t0, t1, z0, z1] of [e.floor1, e.floor2]) box('stairtower', [t0, t1], [front, rear - 0.2], [z0, z1], '')
  for (const [[t0, z0], [t1, z1]] of pairs(e.stair)) box('stairtower', [t0, t1], c.stair_s, [[z0 - c.beam, z1 - c.beam], [z0, z1]], '')
  for (const [[t0, z0], [t1, z1]] of pairs(e.roof)) {
    box('walkroof', [t0, t1], [front, rear], [[z0 - c.sheet, z1 - c.sheet], [z0, z1]], '')
    for (const s of [front + 0.02, rear - 0.24]) box('stairtower', [t0, t1], [s, s + 0.22], [[z0 - thick, z1 - thick], [z0 - c.sheet, z1 - c.sheet]], 'top')
  }

  const flat = (x, y, z) => p3(sign * x, y, z), low = frame(add, flat), z = e.low_z, [tEnd] = e.roof.at(-1), eaves = [front, rear].map(s => { const { x, y } = at(tEnd, s, 0); return [Math.abs(x), y] })
  const slab = (name, corners, [z0, z1]) => { for (const h of [z0, z1]) low.face(name, corners.map(([x, y]) => [x, y, h])); corners.forEach((p, i) => { const q = corners[(i + 1) % 4]; low.face(name, [[...p, z0], [...q, z0], [...q, z1], [...p, z1]], [0, Math.hypot(q[0] - p[0], q[1] - p[1])]) }) }
  const [p0, p1, p2, p3low] = c.low_roof_xy
  slab('walkroof', [eaves[0], eaves[1], p1, p0], [z - 0.3, z]); slab('walkroof', [p0, p1, p2, p3low], [z - 0.3, z]); if (side === 'south') low.box('walkroof', [p1[0], c.low_roof_south_x], [-55, p2[1]], [z - 0.3, z], '')
  for (const [x, y] of c.low_columns_xy) low.box('stairtower', [x - half, x + half], [y - half, y + half], [0, z - thick], 'top bottom')
  box('lookout', e.lookout, c.lookout_s, c.lookout_z, ''); for (const [t, s] of e.lookout_columns) box('stairtower', [t - half, t + half], [s - half, s + half], [0, c.lookout_z[0]], 'top bottom')

  const g = a.gap, x0 = g.front_x[side], [f0, f1] = g.side_floor.map(v => x0 + v), [y0, y1] = g.band_y, [q0, q1] = g.floor_y, floor = g.floor_z, [under] = g.band_z, [tf, , , zf] = [e.floor1[1], 0, 0, e.floor1[3]]
  low.box('passage', [x0, x0 + 0.2], [y0, y1], g.band_z, ''); low.box('passagefloor', [x0 + 0.2, f0], [y0, y1], [under, floor], 'left'); low.box('passagefloor', [f0, f1], [q0, q1], [under, floor], '')
  const [s0, s1] = [front, rear - 0.2].map(s => { const { x, y } = at(tf, s, 0); return [Math.abs(x), y] })
  for (const h of [0, floor - under]) { low.face('passagefloor', [[...s0, zf - h], [...s1, zf - h], [f0, q0, floor - h], [f0, y0, floor - h]]); low.face('passagefloor', [[...s0, zf - h], [f0, y0, floor - h], [(s0[0] + f0) / 2, y0, floor - h], [s0[0], y0, floor - h]]) }
  low.face('passagefloor', [[...s0, zf - floor + under], [s0[0], y0, under], [s0[0], y0, floor], [...s0, zf]]); low.face('passagefloor', [[...s1, zf - floor + under], [f0, q0, under], [f0, q0, floor], [...s1, zf]])

  const [b0, b1] = g.box_y, [m0, m1] = g.mouth_y, x1 = x0 + g.depth, xf = x0 + 0.12, plate = (name, x, [ya, yb], [za, zb]) => low.face(name, [[x, ya, za], [x, yb, za], [x, yb, zb], [x, ya, zb]], [ya, yb])
  plate('gapbox', xf, [b0, m0], [0, under]); plate('gapbox', xf, [m1, b1], [0, under]); plate('gapbox', xf, [m0, m1], [g.mouth_z, under]); low.face('gapbox', [[xf, b0, 0], [x1, b0, 0], [x1, b0, under], [xf, b0, under]]); low.face('gapbox', [[xf, b1, 0], [x1, b1, 0], [x1, b1, under], [xf, b1, under]]); plate('gapbox', x1, [b0, b1], [0, under])
  low.box('gapmouth', [xf, x0 + 2.4], [m0, m1], [0, g.mouth_z], 'right bottom'); { const [dx, y, wide] = g.column; low.box('stairtower', [x0 + dx - wide / 2, x0 + dx + wide / 2], [y - wide / 2, y + wide / 2], [0, under], 'top bottom') }
  const [far, deepY] = g.ground_far, line = g.ground[side], gz = g.ground_z
  if (side === 'south') low.face('gapfloor', [[-line[0][0], line[0][1], gz], [far, line[1][1], gz], [far, deepY, gz], [80, deepY, gz]])
  else { low.face('gapfloor', [[...line[0], gz], [...line[1], gz], [far, line[2][1], gz], [far, deepY, gz]]); low.face('gapfloor', [[...line[0], gz], [far, deepY, gz], [92, deepY, gz], [84, -60, gz]]); for (const [p, q] of pairs(g.hedge)) low.face('gaphedge', [[...p, 0], [...q, 0], [...q, g.hedge_z], [...p, g.hedge_z]], [p[0], q[0]]) }
}

function ramp(add, fine) {
  const r = a.ramp, { box, face, curtain } = frame(add, rampAt), [, long] = [0, r.top.at(-1)[0]], back = r.set_back, plane = b => (k, z) => [k, b, z], zero = [[0, 0], [long, 0]], lower = r.top.map(([k, z]) => [k, z - 1.1])
  curtain('ramp', r.top, r.low, [0, long], plane(0)); curtain('ramp', r.top, lower, [0, long], plane(r.thick))
  for (const [[k0, z0], [k1, z1]] of pairs(r.top)) face('ramp', [[k0, 0, z0], [k1, 0, z1], [k1, r.thick, z1], [k0, r.thick, z0]], [k0, k1])
  for (const [[k0, z0], [k1, z1]] of pairs(r.low)) face('rampbeam', [[k0, 0, z0], [k1, 0, z1], [k1, back, z1], [k0, back, z0]], [k0, k1])
  for (const k of [0, long]) curtain('ramp', [[0, r.top.find(([v]) => v === k)[1]], [1, r.top.find(([v]) => v === k)[1]]], [[0, r.low.find(([v]) => v === k)[1]], [1, r.low.find(([v]) => v === k)[1]]], [0, back], (b, z) => [k, b, z])
  curtain('rampbeam', r.low, r.beam, [r.beam[0][0], long], plane(back)); curtain('rampwall', r.low, zero, [r.wall[0], r.beam[0][0]], plane(back)); curtain('rampwall', r.beam, zero, [r.beam[0][0], r.wall[1]], plane(back))
  for (const [name, [k0, k1, z]] of [['rampdoor', r.white_door], ['rampgate', r.blue_door]]) face(name, [[k0, back - 0.03, 0], [k1, back - 0.03, 0], [k1, back - 0.03, z], [k0, back - 0.03, z]])
  const [m0, m1] = r.mouth; box('rampmouth', [m0, m1], [back + 0.02, r.depth], [0, [1.95, 3.15]], 'front bottom'); box('rampcolumn', r.column, [0.02, 0.62], [0, r.beam.at(-1)[1] + 0.05], 'top bottom')
  if (fine) for (const k of r.joints) curtain('rampbeam', r.top, r.low, [k - 0.012, k + 0.012], plane(-0.006))
}

function ends(add, side) {
  const e = a.end_wall, { box, face, curtain } = frame(add, endWall(side)), plane = t => (s, z) => [t, s, z], zero = [[-1, 0], [30, 0]], south = side === 'south', t2 = e.top2_t[side]
  const cap = (name, line, [t0, t1], [from, to]) => { for (const [[p, z], [q, y]] of pairs(line)) if (q > from && p < to) { const at = s => z + (y - z) * (s - p) / (q - p), [u, v] = [Math.max(p, from), Math.min(q, to)]; face(name, [[t0, u, at(u)], [t1, u, at(u)], [t1, v, at(v)], [t0, v, at(v)]]) } }
  if (south) {
    const t = e.t, inner = t - e.thick, [m0, m1] = e.mouth, [w0] = e.wall1, [c0, c1] = e.cross_z, [r0, r1] = e.rear, [p0, p1] = e.pier, h0 = e.hollow[0][0], h1 = e.hollow.at(-1)[0]
    curtain('mainendwall', e.nose, e.low, [0, p0], plane(t)); curtain('mainendwall', e.nose, [[p0, c0], [h0, c0]], [p0, h0], plane(t)); curtain('mainendwall', [...e.nose, [h1, e.rear_top]], e.hollow, [h0, h1], plane(t)); face('mainendwall', [[t, h0, c0], [t, h1, c0], [t, h1, c1], [t, h0, c1]], [h0, h1])
    curtain('endhollow', e.hollow, [[h0, c1], [h1, c1]], [h0, h1], plane(t))
    face('mainendwall', [[t, p0, 0], [t, p1, 0], [t, p1, c0], [t, p0, c0]], [p0, p1]); curtain('endhollow', e.low, zero, [w0, p0], plane(t)); curtain('endmouth', e.low, zero, [e.pier_front[1], w0], plane(t)); face('endmouth', [[t, m0, 0], [t, m1, 0], [t, m1, c0], [t, m0, c0]], [m0, m1]); face('mainendwall', [[t, r0, 0], [t, h1, 0], [t, h1, c0], [t, r0, c0]], [r0, h1]); curtain('mainendwall', [[h1, e.rear_top], [r1, e.rear_top]], zero, [h1, r1], plane(t))
    box('mainendwall', [inner, t], e.pier_front, [0, 1.7], 'top bottom'); box('mainendwall', [-0.02, t], [0, 0.2], [1.7, 2.65], 'right')
    cap('mainendwall', [...e.nose, [h1, e.rear_top]], [inner + 0.3, t], [0, h1])
  } else {
    curtain('mainendwall', [[0, e.rear_top], [30, e.rear_top]], zero, [17.4, e.rear[1]], plane(0.2))
    const { back_north: [top, low] } = stadium.shell.roof.main.ends, at = z => endWall(side)(t2, 26, z); add('mainendwall', [at(low[2]), p3(...low), p3(...top), at(e.nose2.at(-1)[1])])
    curtain('mainendwall', e.low2, [[0, e.middle[2][1]], [30, e.middle[2][1]]], [e.middle_back_s, 26], plane(t2))
  }

  curtain('mainendwall', e.nose2, e.low2, [e.nose2[0][0], e.nose2.at(-1)[0]], plane(t2)); const [q0, q1, q2] = e.middle, z2 = q0[1]
  face('mainendwall', [[t2, ...q1], [t2, ...q2], [t2, q2[0], z2 + 0.6], [t2, ...q0]], [0, 3]); face('mainendwall', [[t2, ...q2], [t2, e.middle_back_s, q2[1]], [t2, e.middle_back_s, z2 + 2], [t2, q2[0], z2 + 2]], [0, 4])
  face('mainendwall', [[t2, 9.6, 11], [-0.2, 9.6, 11], [-0.2, 9.6, 12], [t2, 9.6, 12]]); cap('mainendwall', e.nose2, [0, t2], [e.nose2[0][0], 26])
}

export function build(add, fine) {
  upper(add); behind(add, fine); ramp(add, fine)
  for (const side of sides) { tower(add, side); ends(add, side) }
}
