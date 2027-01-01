import { d, decks, stadium } from './geometry.js'
import { block, mix, p3, pairs, pen } from '../../src/pen.js'

const { roof } = stadium.shell
const { edge, truss: t, support, grid, rear, walk, lighting, boards } = roof
const { roof_inner: inner, roof_outer: outer } = stadium.plan
const [[ax], [px, low, high], [mid], [qx], [bx]] = t.nodes
const py = t.sum - px, qy = t.sum - qx, by = t.sum - bx, eaveSum = outer[2][0] + outer[2][1]
const signs = [-1, 1], diagonal = Math.SQRT1_2
const split = (n, a, b) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n))
const sorted = list => [...new Set(list)].sort((a, b) => a - b)
const along = (p, q, k) => p.map((v, i) => mix(v, q[i], k))
const up = ([x, y, z], h) => [x, y, z + h]
const offset = ([x, y, z], [dx, dy], w) => [x + dx * w, y + dy * w, z]
const quad = (add, name, points, uv) => add(name, points.map(p => p3(...p)), uv)

export const light = {
  roof_rim: 0xa8b0b3, roof_fascia: 0xe0e4e4, roof_deck: 0x434854, roof_glass: 0xc6e2ef, roof_hip: 0x4b515d,
  roof_grid: 0x343c46, roof_t1: 0x929ca6, roof_t2: 0xa5acb1, roof_t3: 0x9ca5b1, roof_t4: 0x404650, roof_corner_wall: 0xdce1e6,
  mast_pillar: 0x818386, mast_bearing: 0x363b40, roof_skirt: 0x859198, roof_back: 0x30353b, roof_corner_gap: 0xbed0da,
  roof_walk_side: 0x525966, roof_walk_end: 0x525966, roof_walk_corner: 0x717980, roof_walk_link: 0x525966, roof_walk_other: 0x525966,
  screen_ne: 0x224899, screen_sw: 0x182c8d, screen_ne_frame: 0x52575e, screen_sw_frame: 0x171b23, screen_support: 0x21252a, screen_base: 0x898886
}
export const clear = ['roof_glass', 'roof_corner_gap']
export const screens = ['screen_ne', 'screen_sw']

function rim(line, u) {
  const s = Math.min(Math.abs(u), line.at(-1)[0])
  const i = Math.max(1, line.findIndex(([x]) => x >= s)), [a, b] = line[i - 1], [c, e] = line[i]
  return mix(b, e, (s - a) / (c - a))
}

export const sides = ['main', 'back', 'south', 'north'].map(name => {
  const long = name === 'main' || name === 'back', sign = name === 'main' || name === 'south' ? -1 : 1
  const profile = long ? edge.long : edge.short, span = profile.at(-1)[0], limit = long ? px : qy
  const front = long ? inner[2][1] : inner[1][0], back = long ? outer[2][1] : outer[1][0], chord = long ? py : qx
  const wall = [...decks[name + '_upper'].rows.values()].at(-1).back, count = grid.beams[long ? 0 : 1]
  const at = (u, s, z) => long ? [u, sign * s, z] : [sign * s, u, z]
  const z = (u, s) => rim(profile, u) + edge.soffit - (s - front) * edge.slope
  const end = u => Math.min(back, t.sum - Math.abs(u)), axes = split(count - 1, (1 - count) * d.bay / 2, (count - 1) * d.bay / 2)
  return { name, long, sign, profile, span, limit, front, back, chord, wall, at, z, end, axes }
})
export const corners = signs.flatMap(x => signs.map(y => {
  const at = (u, v, z) => [x * u, y * v, z]
  const face = (a, depth, z) => at(a + depth * diagonal, t.sum - a + depth * diagonal, z)
  return { x, y, at, face, normal: [x * diagonal, y * diagonal], tangent: [x * diagonal, -y * diagonal] }
}))

const stops = ({ profile, back }) => sorted([0, Math.abs(t.sum - back), by, ...profile.map(([u]) => u)])
const ridge = [[t.sum - outer[2][1], t.nodes[0][1], edge.eave], ...t.nodes, [t.sum, t.nodes[4][1], edge.eave]]
const overhang = (eaveSum - t.sum)/2 - t.returnRun
const hipEdge = t.returnEnd[1] - overhang * (high - t.returnEnd[1]) / t.returnRun
function hip({ at }, [u, , top]) {
  const v = t.sum - u, run = Math.min(outer[1][0] - u, outer[2][1] - v, (eaveSum - t.sum) / 2)
  const slope = Math.min(t.returnRun, run)
  const to = (distance, z) => at(u + distance, v + Math.min(v / by, 1) * distance, z)
  const eave = u === px ? at(...outer[2], edge.eave) : u === qx ? at(...outer[1], edge.eave) : to(run, u === mid ? hipEdge : edge.eave)
  return [at(u, v, top), to(slope, run > t.returnRun ? t.returnEnd[1] : edge.eave), eave]
}

export const roofPanels = []
function cover(name, points, uv) {
  roofPanels.push({ name, points, uv, transmission: name === 'roof_glass' ? grid.transmission : 0 })
}
for (const side of sides) {
  const { name, front, span, end, z, at } = side
  const glassEnd = u => mix(bx, front, Math.max(0, (u - by) / (span - by)))
  for (const k of signs) for (const [a, b] of pairs(stops(side))) {
    const panel = (part, first, last) => {
      const pt = (u, fn) => at(k * u, fn(u), z(u, fn(u)))
      cover(part, [pt(a, first), pt(b, first), pt(b, last), pt(a, last)], [a, 0, b, 0, b, 1, a, 1])
    }
    if (name === 'south') panel('roof_glass', () => front, glassEnd)
    panel('roof_deck', name === 'south' ? glassEnd : () => front, end)
  }
}
for (const corner of corners) {
  const [a, , b] = sides, from = a.span, to = b.span
  const point = (s, v) => s === a ? corner.at(from, v, a.z(from, v)) : corner.at(v, to, b.z(to, v))
  cover('roof_deck', [point(a, a.front), point(b, b.front), point(b, b.end(to)), point(a, a.end(from))])
  const ribs = ridge.map(node => hip(corner, node))
  for (const [i, [l, r]] of pairs(ribs).entries()) {
    cover('roof_hip', [l[0], r[0], r[1], l[1]])
    if (ridge[i][0] === px || ridge[i+1][0] === qx) {
      const [end, centre] = ridge[i][0] === px ? [l,r] : [r,l]
      const tip = along(end[2],centre[2],overhang/(mid-px))
      tip[2] = hipEdge
      cover('roof_hip', [end[1],centre[1],centre[2],tip])
      cover('roof_hip', [end[1],tip,end[2],end[2]])
    } else if (l[1][0] !== l[2][0] || r[1][0] !== r[2][0]) cover('roof_hip', [l[1], r[1], r[2], l[2]])
  }
}

export function roofAt(x, y) {
  for (const { points, transmission } of roofPanels) {
    const [a, b, c, e] = points
    for (const [q, r] of [[b, c], [c, e]]) {
      const ux = q[0] - a[0], uy = q[1] - a[1], vx = r[0] - a[0], vy = r[1] - a[1], det = ux * vy - uy * vx
      if (Math.abs(det) < 1e-8) continue
      const u = ((x - a[0]) * vy - (y - a[1]) * vx) / det, v = ((y - a[1]) * ux - (x - a[0]) * uy) / det
      if (u >= -1e-7 && v >= -1e-7 && u + v <= 1.0000001) return { z: a[2] + u * (q[2] - a[2]) + v * (r[2] - a[2]), transmission }
    }
  }
  return null
}

function beam(add, name, p, q, w, h = w, across, endHeight = h) {
  const [x, y, z] = q.map((v, i) => v - p[i]), length = Math.hypot(x, y, z)
  const [a, b] = across ?? [-y / Math.hypot(x, y), x / Math.hypot(x, y)]
  const perp = [-z * b, z * a, x * b - y * a]
  const face = (end, height) => [[-1,-1], [1,-1], [1,1], [-1,1]].map(([i, j]) => offset(end, [a, b], i * w / 2).map((v, k) => v + perp[k] * j * height / (2 * length)))
  const l = face(p,h), r = face(q,endHeight)
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(add, name, [l[i], r[i], r[j], l[j]]) }
}

function fascia(add, { profile, at, front }, k) {
  for (const [[a, z], [b, h]] of pairs(profile)) {
    const strip = (name, depth, bottom, height) => {
      const point = (u, v, s) => at(k * u, front + depth, v + s)
      quad(add, name, [point(a,z,bottom), point(b,h,bottom), point(b,h,bottom + height), point(a,z,bottom + height)])
    }
    strip('roof_rim', 0, 0, edge.beam)
    strip('roof_grid', edge.width / 2, edge.beam, edge.slot)
    strip('roof_grid', edge.width, 0, edge.soffit)
    strip('roof_fascia', 0, edge.beam + edge.slot, edge.cap)
    quad(add, 'roof_rim', [at(k*a, front, z), at(k*b, front, h), at(k*b, front+edge.width, h), at(k*a, front+edge.width, z)])
  }
}

function straight(add, side) {
  const { at, chord, limit, long } = side, name = long ? 'roof_t2' : 'roof_t3', n = long ? t.longV : t.shortV
  const upper = u => at(u, chord, mix(t.straightTop, high, Math.abs(u) / limit) - t.section / 2)
  const lower = u => at(u, chord, mix(t.straightBase, low, Math.abs(u) / limit) + t.section / 2)
  for (const end of [-limit, limit]) for (const point of [upper, lower]) beam(add, name, point(0), point(end), t.section)
  const joints = split(2 * n, -limit, limit).map((u, i) => (i % 2 ? lower : upper)(u))
  for (const [p, q] of pairs(joints)) beam(add, name, p, q, t.web)
}

function column(add, [x, y, bottom], roller, fine) {
  const { width, top, rubber, height, plate, neck } = support
  const box = (name, w, a, b) => block(add, name, [x-w/2, x+w/2], [y-w/2, y+w/2], [a,b])
  box('mast_pillar', width, d.levels[5] + d.pitch_offset, top)
  const foot = top + plate
  box('mast_pillar', width, top, foot)
  if (roller || !fine) box('mast_bearing', neck, foot, foot + height)
  else {
    const point = (a, z) => [x + rubber / 2 * Math.cos(a), y + rubber / 2 * Math.sin(a), z]
    for (const [a, b] of pairs(split(12, 0, 2*Math.PI))) quad(add, 'mast_bearing', [point(a,foot), point(b,foot), point(b,foot + height), point(a,foot + height)])
  }
  box('mast_bearing', width, foot + height, foot + height + plate)
  box('mast_pillar', neck, foot + height + plate, bottom)
}

// T1の斜材の節。壁に影を落とすときも、この芯の位置を使う。
export const cornerWeb = pairs(t.nodes).map(([a,b],i) => {
  const n = i === 0 || i === 3 ? t.wingV * 2 : t.middleV, half = t.diagonal[1]/2
  return split(n,0,1).map((k,j) => {
    const [x,base,top] = along(a,b,k)
    return [x, (j + (i === 2 ? 1 : 0)) % 2 ? base + half : top - half]
  })
})
function cornerTrusses(add, corner, fine) {
  const { face, normal, tangent, at } = corner, [bottom, top, web] = t.diagonal
  const lower = ([u, z]) => face(u, 0, z + top / 2), upper = ([u,,z]) => face(u, 0, z - top / 2)
  const bar = (p, q, width, depth = width) => beam(add, 'roof_t1', p, q, width, depth, normal)
  for (const [a, b] of pairs(ridge)) {
    bar(lower(a), lower(b), bottom, top); bar(upper(a), upper(b), top)
  }
  const crest = ridge.map(([u, , h]) => [u, h - top / 2]), [[first], [last]] = [ridge[0], ridge.at(-1)]
  const joints = sorted([...ridge.map(([u]) => u), ...edge.long.map(([u]) => u), ...edge.short.map(([u]) => t.sum - u)])
  const line = joints.filter(u => u >= first && u <= last).map(u => { const [x, y] = face(u, -0.01, 0); return [u, roofAt(x, y).z, rim(crest, u)] })
  for (const [a, b] of pairs(line)) {
    const [p, q] = [[a, b], [b, a]].map(([end, other]) => end[2] < end[1] ? along(end, other, (end[1] - end[2]) / (other[2] - end[2] + end[1] - other[1])) : end)
    if (p[2] < p[1] - 0.001 || q[2] < q[1] - 0.001) continue
    quad(add, 'roof_corner_wall', [face(p[0], t.wallOffset, p[1]), face(q[0], t.wallOffset, q[1]), face(q[0], t.wallOffset, q[2]), face(p[0], t.wallOffset, p[2])])
  }
  for (const [[a, z], [b, h]] of pairs(line)) quad(add, 'roof_deck', [face(a, 0, z), face(b, 0, h), face(b, t.wallOffset, h), face(a, t.wallOffset, z)])
  for (const node of t.nodes) if (node[0] !== mid) bar(lower(node), upper(node), web)
  for (const line of cornerWeb) for (const [[a,z],[b,h]] of pairs(line)) bar(face(a,0,z),face(b,0,h),web)
  for (const [u, z] of [t.nodes[0], t.nodes[4]]) column(add, face(u, 0, z), false, fine)
  for (const u of [px, qx]) {
    const [size, w] = t.returnSize, [endLow, endHigh] = t.returnEnd
    const foot = at(u + t.returnRun, t.sum - u + t.returnRun, endLow)
    column(add, foot, true, fine)
    const a = face(u, 0, low + size/2), b = up(foot, size/2), c = face(u, 0, high - size/2), e = up(foot, endHigh - endLow - size/2)
    const brace = (p, q, width = w) => beam(add, 'roof_t4', p, q, width, width, tangent)
    brace(a,b,size); brace(c,e,size); brace(b,e)
    const n = t.returnCount, points = split(n+1,0,1).map((k,i) => i%2 ? along(a,b,k) : along(c,e,k))
    for (const [p, q] of pairs(points)) brace(p,q)
    brace(along(c,e,n/(n+1)),b)
  }
  const p = at(sides[0].span, sides[0].front, edge.long.at(-1)[1] + edge.corner/2)
  const q = at(sides[2].front, sides[2].span, edge.short.at(-1)[1] + edge.corner/2)
  beam(add, 'roof_rim', p,q,edge.width,edge.corner,normal)
}

export const rearHeight = d.upper_wall_top + d.pitch_offset
export function gapLine({ at, x, y }) {
  const wall = sides[y < 0 ? 0 : 1].wall, end = sides[x < 0 ? 2 : 3].wall
  return [at(rear.sum - wall, wall, rearHeight), at(end, rear.sum - end, rearHeight)]
}

function outerWall(add, side, fine) {
  const { at, wall, long, back } = side, end = rear.sum - wall, limit = eaveSum - back
  for (const k of signs) {
    const a = at(k * rear.skirtTop, back, edge.eave), b = at(k * limit, back, edge.eave)
    const c = at(k * rear.skirtEnds[long ? 0 : 1], back-rear.skirtIn, rear.skirtZ), e = at(k * rear.skirtBottom, back-rear.skirtIn, rear.skirtZ)
    quad(add, 'roof_skirt', [e,c,b,a])
    const line = split(fine ? Math.ceil(end / (d.bay / 2)) : 8, 0, k * end).map(u => at(u, wall, rearHeight))
    for (const [p, q] of pairs(line)) {
      const cap = v => up(v, roofAt(v[0], v[1]).z - rearHeight)
      quad(add, 'roof_back', [p, q, cap(q), cap(p)])
    }
  }
}

export function build(add, fine) {
  for (const { name, points, uv } of roofPanels) if (fine || name !== 'roof_glass') quad(add, name, points, uv)
  for (const side of sides) {
    for (const k of signs) fascia(add, side, k)
    straight(add, side)
    outerWall(add, side, fine)
    const { axes, at, z, front, end } = side
    const pitch = (side.chord - front) / 3
    for (const u of axes) {
      const [width, height] = grid.girder
      const point = (s,h) => at(u, s, z(u, s) - h/2)
      const start = point(front,edge.soffit), joint = point(front+pitch,height), last = point(end(u),height)
      const web = fine ? grid.web : width
      beam(add, 'roof_grid', start, joint, web, edge.soffit, undefined, height)
      beam(add, 'roof_grid', joint, last, web, height)
      if (fine) for (const k of signs) {
        const flange = (p,h) => up(p,k*(h-grid.web)/2)
        beam(add, 'roof_grid', flange(start,edge.soffit), flange(joint,height), width, grid.web)
        beam(add, 'roof_grid', flange(joint,height), flange(last,height), width, grid.web)
      }
    }
    for (let s = front + pitch; s < side.back && s < t.sum; s += pitch) {
      if (Math.abs(s - side.chord) < 0.001) continue
      const u = Math.min(side.span, t.sum - s), cuts = sorted([-u, ...axes.filter(x => Math.abs(x) < u), u])
      const point = x => at(x, s, z(x, s) - grid.cross[1] / 2)
      for (const [a, b] of pairs(cuts)) if (b-a > 0.01) beam(add, 'roof_grid', point(a), point(b), ...grid.cross)
    }
  }
  for (const corner of corners) {
    cornerTrusses(add, corner, fine)
    const [p, q] = gapLine(corner), h = rear.gapTop - rearHeight
    if (fine) quad(add, 'roof_corner_gap', [p,q,up(q,h),up(p,h)])
    const line = split(8,0,1).map(k => along(p,q,k))
    for (const [a, b] of pairs(line)) {
      const cap = v => up(v, roofAt(v[0], v[1]).z - rearHeight)
      quad(add, 'roof_back', [up(a,h),up(b,h),cap(b),cap(a)])
    }
  }
  for (const { name, a, b, width } of paths) beam(add, name, up(a,walk.deck/2), up(b,walk.deck/2), width, walk.deck)
  for (const board of display) screen(add, board)
}

export const paths = [], lamps = []
for (const { name, long, sign, at } of sides) {
  const [half, front] = long ? walk.side : walk.end, centre = front + walk.width/2
  const point = (u, s) => at(u, s, walk.z)
  paths.push({ name: long ? 'roof_walk_side' : 'roof_walk_end', a: point(-half, centre), b: point(half, centre), width: walk.width, hang: true })
  for (const k of long ? signs : [1]) {
    const u = long ? ax * k : by, back = long ? t.sum - ax : bx
    const known = name === 'main' && k < 0 || name === 'south'
    paths.push({ name: known ? 'roof_walk_link' : 'roof_walk_other', a: point(u, front + walk.width), b: point(u, back - support.width/2), width: walk.returnWidth, hang: true })
    if (long) paths.push({ name: 'roof_walk_side', a: point(half * k, front + walk.width), b: point(half * k, front + walk.width + walk.turn), width: walk.width })
  }
  if (!long) continue
  const { lifts, targets, last, sideCount, reverse, reverseY, reverseZ, pitch } = lighting
  for (const [i, lift] of lifts.entries()) {
    for (const [j, x] of split(sideCount - 1, -last, last).entries()) {
      const turn = (j % 3 - 1) * d.bay
      lamps.push({ at: at(x, lighting.offset, lift), aim: at(x + turn, targets[i], 0), row: 'side_' + name + i, power: 1 })
    }
  }
  for (const k of signs) for (const x of reverse) for (const j of signs) {
    const u = k * (x + j * pitch/2)
    lamps.push({ at: at(u, reverseY, reverseZ), aim: at(u + j * d.bay, front + d.bay, d.levels[3]), row: 'reverse_' + name + k, power: 0.32 })
  }
}
for (const { x, y, at, face, tangent, normal } of corners) {
  const centre = -walk.cornerWidth / 2
  paths.push({ name: 'roof_walk_corner', a: face(px, centre, walk.cornerZ), b: face(qx, centre, walk.cornerZ), width: walk.cornerWidth })
  const { banks, corner, top, pitch, down, drop } = lighting
  for (const [i, n] of banks.entries()) {
    const z = top - drop * i, distance = z / Math.tan(mix(...down, i/(banks.length-1)) * Math.PI/180)
    for (const k of split(n-1, -(n-1)/2, (n-1)/2)) {
      const p = offset(at(...corner,z), tangent, pitch * k)
      const target = offset(offset(at(...corner,0), normal, -distance), tangent, k * d.bay / 2)
      lamps.push({ at: p, aim: target, row: 'corner_' + [x,y,i].join('_'), power: 1 })
    }
  }
}

export const display = ['ne','sw'].map(id => {
  const { center, angle, width, z, border, apron, clock } = boards[id], a = angle * Math.PI/180
  const at = (u, s, h) => [center[0] - u*Math.sin(a) + s*Math.cos(a), center[1] + u*Math.cos(a) + s*Math.sin(a), h]
  const left = -width/2 - (clock || border), right = width/2 + border
  return { id, at, left, right, width, z, bottom: z[0] - apron, top: z[1] + border, clock }
})

function screen(add, { id, at, left, right, width, z, top, bottom }) {
  const name = 'screen_' + id, draw = pen(add, { at: (...p) => p3(...at(...p)) }), half = width / 2
  const band = (a, b, c, e) => draw.band(name + '_frame', [0,c], [0,e], a, b)
  band(left, -half, z[0], z[1]); band(half, right, z[0], z[1])
  band(left, right, bottom, z[0]); band(left, right, z[1], top)
  quad(add, name, [at(-half,0,z[0]), at(half,0,z[0]), at(half,0,z[1]), at(-half,0,z[1])])
  draw.box('screen_support', [left,right], [0,boards.housing], [bottom,top], ['front'])
  draw.box('screen_base', [left - boards.base, right + boards.base], [-boards.base,boards.housing + boards.depth], [bottom-boards.base,bottom], [])
}
