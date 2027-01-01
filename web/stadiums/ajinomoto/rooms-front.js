import { lap, ring, stadium } from './geometry.js'
import { at, facets, mix, sAt, shift } from './pen.js'
import { gates as gateList, wings as wingList } from './wings.js'
import { pairs } from '../../src/pen.js'

export const R = stadium.shell.rooms
const { pitch_side: P, curb: C, gate: G, bay: B, canopy = B.canopy } = R, { corners, bay, front_wall: W } = stadium
export const both = [-1, 1], spot = (x, y, z, u, v) => ({ x, y, z, u, v })
const line = corners.lines, foot = key => line[key][0][0], tail = key => line[key].at(-1)[0]
export const curbs = [[foot('NW') - lap, foot('NE')], [shift(tail('NE'), 1.6, -1.4), shift(tail('SE'), -1.6, -1.4)], [foot('SE'), foot('SW')]]
export const bayRange = [bay.line[2][0], bay.line[5][0]]
export const boardRanges = C.boards.map(range => range.map(x => sAt(x, C.frame.far, false)).sort((a, b) => a - b))
const S = R.benches
const bend = (list, k) => list.length === 1 ? list[0] : bend(pairs(list).map(([p, q]) => p.map((v, i) => mix(v, q[i], k))), k)
const curve = (points, count) => Array.from({ length: count + 1 }, (_, i) => bend(points, i / count))
export const benchRib = [S.rear, ...curve([S.rail, [S.rail[0] + .14, 1.6], [S.rail[0] + .72, 2.03], S.tip], 7)]
export const benchLeg = curve([S.tip, [S.tip[0] - .3, 1.3], [S.tip[0] - .18, .7], S.foot], 4)
export const benchCover = { bottom: S.rail[1], front: S.tip[0] - .25 }
export function benchSeats({ x: [x0, x1], bays, seats }) {
  const middle = (x0 + x1) / 2, halves = bays > 4 ? [[x0 + 0.12, middle - 0.02], [middle + 0.11, x1 - 0.12]] : [[x0, x1]], each = seats / halves.length
  return halves.map(([from, to]) => ({ from, to, seats: Array.from({ length: each }, (_, i) => mix(from, to, (i + 0.5) / each)) }))
}
export const canopyShape = [[1, 0], [1, B.canopy.shoulder], [0, B.canopy.ridge]]

export function buildFront(draw, fine) {
  for (const part of [turf, paint, curb, gates, undercroft, ramps, canopyParts]) part(draw, fine)
}

const low = -0.02
function turf({ quad, band }) {
  const rim = facets(0, lap).map(s => ring(s, C.far[0])), centre = spot(0, 0, low - 0.02)
  for (let i = 1; i < rim.length; i++) quad('artificial_turf', centre, spot(rim[i - 1].x, rim[i - 1].y, low - 0.02), spot(rim[i].x, rim[i].y, low - 0.02), centre)
  for (const [from, to] of [[tail('SW'), bay.line[1][0]], [bay.line[6][0], tail('NW')]]) band('artificial_turf', C.far[0], low - 0.02, W.base + 0.1, low - 0.02, from, to)
  for (const [from, to] of [[curbs[0][1], curbs[1][0]], [curbs[1][1], curbs[2][0]], [curbs[2][1], tail('SW')], [tail('NW'), curbs[0][0] + lap]]) { band('artificial_turf', C.far[0], low - 0.02, 0, low - 0.02, from, to); band('artificial_turf', 0, low - 0.02, 26, low - 0.02, from - 4, to + 4) }
  const [[x, back, main], [a, b, w]] = [1, 0].map(k => P.natural.map(v => v + P.gap[k]))
  quad('turf_edge_strip', spot(-a, -w, low + 0.004), spot(a, -w, low + 0.004), spot(a, b, low + 0.004), spot(-a, b, low + 0.004)); quad('natural_turf', spot(-x, -main, low + 0.012), spot(x, -main, low + 0.012), spot(x, back, low + 0.012), spot(-x, back, low + 0.012))
}

function paint({ quad, band }) {
  const slab = (name, x0, x1, y0, y1, z = low) => quad(name, spot(x0, y0, z), spot(x1, y0, z), spot(x1, y1, z), spot(x0, y1, z)), stripe = (name, [x0, y0], [x1, y1], w = 0.12) => slab(name, Math.min(x0, x1) - w / 2, Math.max(x0, x1) + w / 2, Math.min(y0, y1) - w / 2, Math.max(y0, y1) + w / 2, low + 0.004)
  const frame = (name, x0, x1, y0, y1) => { for (const [p, q] of [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]]) stripe(name, p, q) }
  for (const [x0, x1, y0, y1] of P.patches) slab('new_turf_patches', x0, x1, y0, y1)
  const [long, wide] = P.court
  for (const [side, [across, ...middles]] of Object.entries(P.courts)) for (const m of middles) {
    const ends = side === 'north' || side === 'south', at = (u, v) => ends ? [across + v, m + u] : [m + u, across + v], [p, q] = [at(-long, -wide), at(long, wide)]
    frame('futsal_lines', p[0], q[0], p[1], q[1]); stripe('futsal_lines', at(0, -wide), at(0, wide))
  }
  for (const [x0, x1, y0, y1] of P.boxes) frame('faint_box_lines', x0, x1, y0, y1)
  const [cx, rx, ry] = P.loop, power = 2 / 2.1, loop = Array.from({ length: 97 }, (_, i) => { const a = i / 96 * 2 * Math.PI, [c, s] = [Math.cos(a), Math.sin(a)]; return [Math.sign(c) * (cx + rx * Math.abs(c) ** power), Math.sign(s) * ry * Math.abs(s) ** power] }).filter(([, y]) => y > -40)
  for (let i = 1; i < loop.length; i++) { const [[x0, y0], [x1, y1]] = [loop[i - 1], loop[i]], l = Math.hypot(x1 - x0, y1 - y0), [nx, ny] = [(y1 - y0) / l * 0.05, (x0 - x1) / l * 0.05]; if (l < 12) quad('running_loop_line', spot(x0 - nx, y0 - ny, low), spot(x0 + nx, y0 + ny, low), spot(x1 + nx, y1 + ny, low), spot(x1 - nx, y1 - ny, low)) }
  for (const range of [P.tech.south, P.tech.north]) for (let x = range[0]; x < range[1]; x += 3) stripe('tech_area_lines', [x, P.tech.y], [Math.min(x + 1, range[1]), P.tech.y])
  for (const [x0, x1, y0, y1] of [[-66.6, -60.5, -51, -50.5], [61.6, 64.7, -51, -50.5], [67.3, 69.8, 50.8, 51.1], [-70, -65.9, 50.8, 51.1]]) slab('wing_foot_strips', x0, x1, y0, y1)
  const [c0, c1] = B.curb.far, holes = B.ramps.flatMap(xs => xs.map(x => sAt(x, 2)).sort((a, b) => a - b)), cuts = [bay.line[1][0], ...holes, bay.line[6][0]]
  band('artificial_turf', C.far[0], low - 0.02, B.ramp.outer[0], low - 0.02, cuts[0], cuts.at(-1)); band('main_walk_floor', c1, low, B.far, low, ...bayRange)
  for (let i = 0; i < cuts.length; i += 2) band('artificial_turf', B.ramp.outer[0], low - 0.02, c1, low - 0.02, cuts[i], cuts[i + 1])
  for (const [a, b] of B.plates) band('main_walk_plates', c0 - 0.75, low + 0.004, c1 + 0.1, low + 0.004, sAt(a, 2), sAt(b, 2))
}

function curb({ block, band, fin }) {
  const [g0, deep] = C.gutter, g1 = W.base, [c0, c1] = C.far
  for (const [from, to] of curbs) {
    block('front_curb', [from, to], [c0, c1], [-0.03, C.top], false)
    band('front_gutter', g0, C.top - 0.02, g0, deep, from, to); band('front_gutter', g0, deep, g1, deep, from, to); band('front_gutter', g1, deep, g1, 0.02, from, to)
    for (const s of [from, to]) fin('front_gutter', s, g0, [deep, 0], g1, [deep, 0])
  }
  for (const range of boardRanges) block('front_white_boards', range, C.board.far, C.board.z)
}

function gates({ quad }) {
  for (const { floor, wide, exit: [end, edge], spot: place } of gateList) {
    const put = (u, depth, z) => ({ ...place(0.5 + u / wide, depth), z, u }), half = wide / 2 + 0.05, raised = floor > 0.1, name = raised ? 'gate_floors:raised' : 'gate_floors', z = raised ? floor : low + 0.01, side = half + G.beside
    quad('gate_floors:in', put(-half, 0.6, z + 0.005), put(half, 0.6, z + 0.005), put(half, end, z + 0.005), put(edge - half, end, z + 0.005)); quad(name, put(-half, -0.05, z), put(half, -0.05, z), put(half, 0.6, z), put(-half, 0.6, z))
    quad('gate_floors', put(-side, -G.front, low), put(side, -G.front, low), put(side, 0.1, low), put(-side, 0.1, low))
    if (!raised) continue
    const wider = side + 0.6; quad(name, put(-wider, -G.slope, 0), put(wider, -G.slope, 0), put(side, 0, z), put(-side, 0, z))
    for (const w of both) { quad(name, put(w * wider, -G.slope, 0), put(w * side, 0, 0), put(w * side, 0, z), put(w * wider, -G.slope, 0)); quad(name, put(w * half, 0, 0), put(w * side, 0, 0), put(w * side, 0, z), put(w * half, 0, z)) }
  }
  for (const { heel, spot: place } of wingList) for (let i = 0; i < 3; i++) { const p = (u, depth) => ({ ...place(u, depth), z: low + 0.01 }), [a, b] = [heel * i / 3, heel * (i + 1) / 3]; quad('gate_floors', p(a, 0), p(b, 0), p(b, 5), p(a, 5)) }
}

function undercroft({ band, block, fin, quad }, fine) {
  const { far, lid } = B, [from, to] = bayRange, clip = v => Math.max(from, Math.min(to, v)), front = bay.front
  band('main_undercroft:lid', front, lid, far + 1.4, lid, from, to)
  for (const s of [from, to]) fin('main_undercroft:dim', s, front, [0, lid], far, [0, lid])
  for (const [x0, x1, kind] of B.wall) {
    const [a, b] = [clip(sAt(x0, far)), clip(sAt(x1, far))]; if (b - a < 0.01) continue
    if (kind === 'glass') band('main_undercroft_doors', far, 0, far, lid, a, b)
    else if (kind !== 'door') band('main_undercroft:' + kind, far, 0, far, lid, a, b)
    else { band('main_undercroft_doors:way', far + 1.4, 0, far + 1.4, lid, a, b); band('main_walk_floor', far, low + 0.01, far + 1.4, low + 0.01, a, b); for (const s of [a, b]) fin('main_undercroft_doors:way', s, far, [0, lid], far + 1.4, [0, lid]) }
  }
  for (const [x, wide] of B.columns) block('main_undercroft_columns', [sAt(x - wide / 2, front), sAt(x + wide / 2, front)], B.column, [0, lid], false)
  const { far: [c0, c1], top, runs } = B.curb
  for (const [x0, x1] of runs) {
    const [a, b] = [sAt(x0, c0), sAt(x1, c0)]; block('main_walk_curb', [a, b], [c0, c1], [-0.03, top], false)
    if (fine) for (const [s, way] of [[a, -1], [b, 1]]) if (Math.abs(ring(s, c0).x) > 10) quad('main_walk_curb:end', at(s, c0, 0), at(s + way * 0.32, c1, 0), at(s + way * 0.32, c1, top), at(s, c0, top))
  }
}

export const rampEnds = B.ramps.map(([open, shut]) => ({ open, shut, way: Math.sign(shut - open) }))
function ramps({ band, block, fin, quad }) {
  const { outer: [o0, o1], inner, low: deep, beam } = B.ramp, top = B.curb.top
  for (const { open, shut, way } of rampEnds) {
    const spotAt = (x, far, z) => at(sAt(x, far), far, z), cells = 4, [a, b] = [open, shut].map(x => sAt(x, o0)).sort((p, q) => p - q)
    block('player_ramps:edge', [a, b], [o0, o1], [-0.03, top - 0.05], false)
    for (let i = 0; i < cells; i++) {
      const [p, q] = [mix(open, shut, i / cells), mix(open, shut, (i + 1) / cells)], [z0, z1] = [deep * i / cells, deep * (i + 1) / cells]
      quad('player_ramps', spotAt(p, o1, z0), spotAt(q, o1, z1), spotAt(q, inner, z1), spotAt(p, inner, z0))
      for (const far of [o1, inner]) quad('player_ramps:side', spotAt(p, far, z0), spotAt(q, far, z1), spotAt(q, far, 0.02), spotAt(p, far, 0.02))
    }
    const end = sAt(shut, o1), past = sAt(shut + way * 0.28, o1)
    fin('ramp_end_walls', end, o0, [deep, beam - 0.12], inner, [deep, beam - 0.12]); block('ramp_end_walls:beam', [Math.min(end, past), Math.max(end, past)], [o0, inner], [beam - 0.14, beam])
  }
}

function canopyParts({ quad }, fine) {
  const { x, y: [front, back], flat: [plain, rear], folds, fold } = B.canopy, half = [...canopyShape.map(([k, z]) => [-k, z]), ...canopyShape.slice(0, -1).reverse()], inner = 0.06
  const stops = [[front, 0], [front - plain, 0], [front - plain, B.canopy.drop]], step = (front - plain - (back + rear)) / folds
  for (let i = 0; i < folds; i++) stops.push([front - plain - step * (i + 0.5), B.canopy.drop + (fine ? fold : 0)], [front - plain - step * (i + 1), B.canopy.drop])
  stops.push([back, B.canopy.drop])
  const shell = (name, grow, list) => { for (let i = 1; i < list.length; i++) for (let k = 1; k < half.length; k++) { const [[y0, d0], [y1, d1]] = [list[i - 1], list[i]], p = ([kx, z], y, d, u, v) => spot(kx * (x - d - grow), y, z > 1 ? z - d * 0.6 - grow : z, u, v), z = half.map(h => h[1]); quad(name, p(half[k - 1], y0, d0, front - y0, z[k - 1]), p(half[k - 1], y1, d1, front - y1, z[k - 1]), p(half[k], y1, d1, front - y1, z[k]), p(half[k], y0, d0, front - y0, z[k])) } }
  shell('player_canopy', 0, stops); if (!fine) return
  shell('player_canopy:in', inner + fold, [[front - 0.02, 0], [front - plain, 0], [front - plain, B.canopy.drop], [back, B.canopy.drop]])
  for (let k = 1; k < half.length; k++) { const p = ([kx, z], grow) => spot(kx * (x - grow), front, z > 1 ? z - grow : z); quad('player_canopy', p(half[k - 1], 0), p(half[k], 0), p(half[k], inner + fold), p(half[k - 1], inner + fold)) }
}
