import { block, mix, p3, pairs, pen } from '../../src/pen.js'
import { stadium } from './geometry.js'

const { back: B, main: M, towers: T } = stadium.shell.roof
export const light = {
  canopyMain: 0xcdc9b5, canopyPiers: 0xe4e2da, canopySoffit: 0xaaa69f,
  canopyBack: 0xeeeade, canopyTruss: 0xe1ded6, canopyPost: 0xe4e2da, canopyRibs: 0xe8e6dd,
  floodMast: 0x383233, floodPlinth: 0x86817c, floodRack: 0x282629, floodLamp: 0xd2d5d6
}

const range = (n, f) => Array.from({ length: n }, (_, i) => f(i))
const span = (x, width) => [x - width / 2, x + width / 2]
const curve = t => 4 * t * (1 - t)
const circle = (n, at) => range(n, i => at(Math.cos(i * 2 * Math.PI / n), Math.sin(i * 2 * Math.PI / n)))
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]

function join(add, name, a, b, uv) {
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length
    add(name, [a[i], a[j], b[j], b[i]], uv)
  }
}

// x、y は柱の芯の座標。
function post(add, name, x, y, low, high, width, depth, [extra, neck] = [0, 0]) {
  const ring = (z, flare) => corners.map(([i, j]) => p3(x + i * (width / 2 + flare), y + j * (depth / 2 + flare), z))
  const base = ring(low, 0), top = ring(high, extra), stem = neck ? ring(high - neck, 0) : top
  join(add, name, base, stem)
  if (neck) join(add, name, stem, top)
  add(name, base)
  add(name, top)
  add(name, [base[0], base[2], top[2], top[0]])
}

const axis = i => B.east + B.pitch * i
export function backPoint(i, t, u = 0) {
  const [y, z] = B.front, [end, rear] = B.rear
  return [axis(i + u), mix(y, end, t), mix(z, rear, t) + B.rise * curve(u)]
}

function arch(add, i, fine) {
  const segments = fine ? 16 : 8
  for (let j = 0; j < segments; j++) {
    const a = j / segments, b = (j + 1) / segments
    const at = (u, t) => p3(...backPoint(i, t, u))
    add('canopyBack', [at(a, 0), at(b, 0), at(b, 1), at(a, 1)], [a, 0, b, 0, b, 1, a, 1])
  }
  for (let k = 0; k <= B.ribGaps; k++) {
    const end = k === 0 || k === B.ribGaps
    if (!fine && !end) continue
    const t = k / B.ribGaps, r = B.ribDiameter[end ? 0 : 1] / 2
    const rings = range(segments + 1, j => {
      const u = j / segments, [x, y, z] = backPoint(i, t, u)
      const angle = Math.atan(4 * B.rise * (1 - 2 * u) / B.pitch)
      return circle(fine ? 8 : 4, (c, s) => p3(x - r * s * Math.sin(angle), y + r * c, z - r * 0.8 + r * s * Math.cos(angle)))
    })
    for (const [a, b] of pairs(rings)) join(add, 'canopyRibs', a, b)
    if (!end) continue
    const [x, y, z] = backPoint(i, t, 0.5)
    block(add, 'canopyRibs', span(x, B.kingPost), span(y, B.kingPost), [z - B.rise, z - r], ['top', 'bottom'])
    if (!k) block(add, 'canopyRibs', [axis(i), axis(i + 1)], span(y, B.sill), [z - B.rise - B.sill, z - B.rise], ['low_x', 'high_x'])
  }
}

function truss(add, i, fine) {
  const name = 'canopyTruss', x = axis(i), vip = i < B.vipCount, [y0, z0] = B.front, [y1, z1] = B.rear
  const [w, h] = B.chord, [nose, length] = B.nose, [front, rear] = B.postY
  const height = (y, a, b) => mix(a, b, (y - y0) / (y1 - y0))
  const high = y => height(y, z0, z1), low = y => height(y, B.low[0], vip ? B.vipLow : B.low[1])
  const draw = pen(add, { at: p3 })
  for (const [a, b] of [[y => high(y) - h, high], [low, y => low(y) + h]]) {
    const cross = [[y0, a(y0)], [y1, a(y1)], [y1, b(y1)], [y0, b(y0)]]
    draw.strip(name, [...cross, cross[0]], ...span(x, w))
    for (const u of span(x, w)) draw.fin(name, u, cross)
  }
  block(add, name, span(x, nose), [y0 - length / 2, y0 + length / 2], [low(y0), high(y0)], [])
  block(add, name, span(x, w), [y1 - length, y1], [low(y1) + h, z1 - h], ['bottom', 'top'])
  if (fine) {
    const web = (...path) => {
      const sections = path.map(([y, z], i) => {
        const a = path[i - 1] ?? path[i], b = path[i + 1] ?? path[i]
        const dy = b[0] - a[0], dz = b[1] - a[1], f = B.diagonal / (2 * Math.hypot(dy, dz))
        return corners.map(([u, v]) => p3(x + u * B.diagonal / 2, y - dz * f * v, z + dy * f * v))
      })
      for (const [a, b] of pairs(sections)) join(add, name, a, b)
    }
    const bottom = y => [y, low(y) + h * 0.75], top = y => [y, high(y) - h * 0.75]
    for (let k = 0; k < B.peaks; k++) {
      const a = mix(y0, front, k / B.peaks), b = mix(y0, front, (k + 1) / B.peaks), m = (a + b) / 2
      const crest = top(m), left = between(crest, bottom(a), 0.12), right = between(crest, bottom(b), 0.12)
      const bend = t => between(between(left, crest, t), between(crest, right, t), t)
      web(bottom(a), left, bend(0.25), bend(0.5), bend(0.75), right, bottom(b))
    }
    web(bottom(front), top(rear))
    for (const y of [front, rear]) web(bottom(y), top(y))
  }
  for (const y of vip ? B.postY : [B.openY, rear]) {
    post(add, 'canopyPost', x, y, vip ? B.vipFoot : B.postFoot, vip ? z1 : low(y), B.postWidth, B.postWidth)
  }
  const [wide, deep] = B.tie, z = low(rear)
  block(add, 'canopyPost', span(x, wide), [front, rear], [z - deep, z], ['low_y', 'high_y'])
}

function back(add, fine) {
  for (let i = 0; i < B.bays; i++) arch(add, i, fine)
  for (let i = 0; i <= B.bays; i++) truss(add, i, fine)
  const [y, z] = B.rear, [width, bottom] = B.rearTie
  block(add, 'canopyRibs', [axis(0), axis(B.bays)], span(y, width), [bottom, z], [])
}

function main(add, fine) {
  const [front, top, lip] = M.front, [rear, end, hem] = M.rear
  const [px, py, foot, head] = M.pier, w = M.half, panel = 2 * w / M.panels
  const crown = x => M.crown * (1 - (x / w) ** 2)
  const edge = mix(lip, hem, (py - front) / (rear - front))
  const profile = [[-w, lip, edge, hem], ...M.ridges.map(([x, z]) => [x, z, head, M.rearRidge]), [w, lip, edge, hem]]
  const uv = (a, b, y = 0) => [a, y, b, y, b, y + 1, a, y + 1]
  for (const [k, [left, right]] of pairs(profile).entries()) {
    const side = k === 0 || k === M.ridges.length, cuts = (fine ? 16 : 4) / (side ? 2 : 1)
    const sections = range(cuts + 1, i => {
      const t = i / cuts, x = mix(left[0], right[0], t), rise = crown(x)
      const lift = M.rise * (side ? t * (1 - t) : curve(t))
      const bottom = j => mix(left[j], right[j], t) + lift
      return [
        p3(x, front, lip + rise), p3(x, front, top + rise), p3(x, rear, end + rise),
        p3(x, rear, bottom(3)), p3(x, py, bottom(2)), p3(x, front, bottom(1))
      ]
    })
    for (const [a, b] of pairs(sections)) {
      const sheet = (name, j, l, tex) => add(name, [a[j], b[j], b[l], a[l]], tex)
      sheet('canopyMain', 0, 1, uv(a[0].x / panel, b[0].x / panel))
      sheet('canopyMain', 1, 2, uv(a[0].x / panel, b[0].x / panel, -2))
      sheet('canopyMain', 3, 2, uv(a[0].x / panel, b[0].x / panel))
      sheet('canopyMain', 5, 0, uv(a[0].x / panel, b[0].x / panel, -2))
      for (const j of [3, 4]) {
        const tex = [a[j], b[j], b[j + 1], a[j + 1]].flatMap(p => [p.x, 2 + front - p.y])
        sheet(side ? 'canopyMain' : 'canopySoffit', j, j + 1, tex)
      }
    }
  }
  for (const sign of [-1, 1]) {
    const x = sign * w, start = -(front - rear) / (2 * panel)
    add('canopyMain', [p3(x, front, lip), p3(x, rear, hem), p3(x, rear, end), p3(x, front, top)], uv(start, -start))
    post(add, 'canopyPiers', sign * px, py, foot, head, ...M.pierSize, M.flare)
  }
}

const between = (a, b, t) => a.map((v, k) => mix(v, b[k], t))
const move = (p, axis, d) => p.map((v, k) => v + axis[k] * d)
const unit = a => {
  const length = Math.hypot(...a)
  return a.map(v => v / length)
}
function basis(p, q) {
  const dir = unit(q.map((v, i) => v - p[i])), [x, y, z] = dir, flat = Math.hypot(x, y)
  const across = flat ? [-y / flat, x / flat, 0] : [1, 0, 0]
  return { dir, across, up: [-z * across[1], z * across[0], flat] }
}

function rack(row) {
  const [bl, br, tr, tl] = T.corners[row]
  const at = (u, v) => between(between(bl, tl, v), between(br, tr, v), u)
  const { across } = basis(tl, tr), [x, y] = T.feet[row]
  const point = (u, v, d = 0) => move(at(u, v), across, d)
  const levels = T.rows.map((v, i) => {
    const reach = mix(...T.reach, i / (T.rows.length - 1))
    const lights = range(T.count, j => {
      const u = (j + 0.5) / T.count, swing = T.spread * (u - 0.5) * Math.min(1, reach)
      const aim = [x * (1 - reach) + across[1] * swing, y * (1 - reach) - across[0] * swing, 0]
      return { at: point(u, v, T.rackDepth), aim, row }
    })
    return { v, lights }
  })
  return { x, y, point, levels }
}
const towers = Object.keys(T.feet).map(rack)
export const lamps = towers.flatMap(({ levels }) => levels.flatMap(({ lights }) => lights))

function mast(add, x, y, fine) {
  const n = fine ? 24 : 10, [r0, r1, r2] = T.radii
  const ring = (r, z) => circle(n, (c, s) => p3(x + r * c, y + r * s, z))
  block(add, 'floodPlinth', span(x, T.baseWidth), span(y, T.baseWidth), [0, T.baseTop])
  const top = ring(r2, T.top)
  const rings = [ring(r0, 0), ring(r0, T.baseTop), ring(r1, T.neck), ring(r2, T.neck + T.rackDepth), top]
  for (const [a, b] of pairs(rings)) {
    join(add, 'floodMast', a, b)
    add('floodMast', [a[0], a[n / 2], b[n / 2], b[0]])
  }
  for (let i = 0; i < n; i += 2) add('floodMast', [p3(x, y, T.top), top[i], top[i + 1], top[(i + 2) % n]])
}

const housing = [0, 2, 1, 2, 1, 3, 0, 3], bracket = [0, 4, 1, 4, 1, 5, 0, 5]
function bar(add, name, a, b, w, h = w) {
  const { across, up } = basis(a, b)
  const end = p => corners.map(([u, v]) => p3(...move(move(p, across, w * u / 2), up, h * v / 2)))
  join(add, name, end(a), end(b), bracket)
}

function lamp(add, fine, { at, aim }, mount) {
  const { dir, across, up } = basis(at, aim), [w, h, depth] = T.lamp
  const face = p => corners.map(([u, v]) => p3(...move(move(p, across, w * u / 2), up, h * v / 2)))
  const front = face(at)
  add('floodLamp', front)
  if (!fine) return
  const pivot = move(at, dir, -depth), rear = face(pivot)
  add('floodLamp', rear, housing)
  join(add, 'floodLamp', front, rear, housing)
  bar(add, 'floodLamp', mount, pivot, T.stay)
}

function floodlights(add, fine) {
  for (const { x, y, point, levels } of towers) {
    mast(add, x, y, fine)
    const frame = (a, b, w, h) => bar(add, 'floodRack', a, b, w, h)
    for (const side of [0, 1]) {
      frame(point(side, 0), point(side, 1), T.edge, T.edge * 0.7)
      frame(point(0, side), point(1, side), T.rail)
    }
    if (fine) {
      const back = -T.rackDepth / 2, front = T.rackDepth / 2
      for (const u of [0, 0.25, 0.5, 0.75, 1]) {
        frame(point(u, 0, back), point(u, 1, back), T.rail)
        for (const v of [0, ...T.rows, 1]) frame(point(u, v, back), point(u, v, front), T.stay)
      }
      for (const v of [0, 1]) for (const d of [back, front]) frame(point(0, v, d), point(1, v, d), T.rail)
    }
    for (const { v, lights } of levels) {
      bar(add, fine ? 'floodLamp' : 'floodRack', point(0, v), point(1, v), T.rail)
      if (fine) frame(point(0, v, T.rackDepth / 2), point(1, v, T.rackDepth / 2), T.stay)
      lights.forEach((one, j) => lamp(add, fine, one, point((j + 0.5) / lights.length, v, T.rackDepth / 2)))
    }
  }
}

export function build(add, fine = true) {
  back(add, fine)
  main(add, fine)
  floodlights(add, fine)
}
