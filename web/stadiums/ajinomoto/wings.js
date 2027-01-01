import { d, ring, stadium, unring } from './geometry.js'
import { clamp, mix } from './pen.js'
import { pairs } from '../../src/pen.js'
import { lowerFloor } from './steps.js'

const { lines, gate, wing: rule } = stadium.corners, W = stadium.front_wall, farOf = p => unring(p).far
export const gateThick = 0.25

function straight(p, q, way) {
  const long = Math.hypot(q.x - p.x, q.y - p.y), [ux, uy] = [(q.x - p.x) / long, (q.y - p.y) / long]
  return { long, ux, uy, spot: (u, depth = 0) => ({ x: p.x + ux * u - way * uy * depth, y: p.y + uy * u + way * ux * depth }) }
}
// 途中で1回だけ折れる線。奥の線も、折れ目の u で折れる。
function kneed(points, way) {
  const [a, b] = pairs(points).map(([p, q]) => straight(p, q, way)); if (!b) return { ...a, knees: [] }
  const lean = way * (a.ux * b.uy - a.uy * b.ux) / (1 + a.ux * b.ux + a.uy * b.uy)
  return { long: a.long + b.long, knees: [a.long], spot: (u, depth = 0) => u < a.long ? a.spot(u - lean * depth * u / a.long, depth) : b.spot(u - a.long + lean * depth * (1 - (u - a.long) / b.long), depth) }
}
const flat = p => { const { s, far } = unring(p); return [s, far] }
const bent = (spot, depth, from, to) => { const n = Math.ceil(Math.abs(to - from) / 1.5); return Array.from({ length: n + 1 }, (_, i) => flat(spot(mix(from, to, i / n), depth))) }

const slope = far => { const k = Math.max(0, (far - d.lower_edge) / d.row_depth + 1), i = Math.floor(k); return mix(lowerFloor(i), lowerFloor(i + 1), k - i) }
const curb = far => mix(d.lower_wall_top, W.rim, clamp((W.inner - far) / (W.inner - W.outer), 0, 1))

const corners = Object.entries(lines).map(([corner, list]) => {
  const [tipA, a, b, ...on] = list.map(([s, far]) => ring(s, far)), test = straight(a, b, 1), way = farOf(test.spot(1, 1)) > farOf(test.spot(1)) ? 1 : -1
  return { corner, main: corner[1] === 'W', door: straight(a, b, way), sides: [['a', kneed([a, tipA], -way)], ['b', kneed([b, ...on], way)]] }
})

// 門の両わきの壁。u は門の角からの長さ、depth は壁のピッチの側の面から席の側への長さ。
//   top(u)      外の縁の高さ
//   level(u)    内の縁の高さ。u は内の縁の上の長さで、inner はその両端
//   facing(u)   外の縁の u と向かい合う、内の縁の u
//   meet(depth, deep)   depth の線が、門の壁から deep 奥の線と出会う u
//   reach(depth, far)   depth の線が、前の壁から far の線と出会う u
//   jamb                口のわきの、門と平行な壁の幅。nook は、その端から奥へ deep だけ入った点
export const wings = corners.flatMap(({ corner, main, door, sides }) => sides.map(([side, { long: length, spot, knees }]) => {
  const ends = side === 'a', code = corner + side, { thick, foot, over, lamp } = rule[ends ? 'a' : main ? 'main' : 'back'], [jamb, deep] = [rule.jamb[side], rule.nook[side]], [high, heel, low] = rule.under[code]
  const [o, n] = [door.spot(0), door.spot(0, 1)], into = p => (p.x - o.x) * (n.x - o.x) + (p.y - o.y) * (n.y - o.y)
  const meet = (depth, deep) => { const [p, q] = [0, 1].map(u => into(spot(u, depth))); return (deep - p) / (q - p) }
  const reach = (depth, far) => { let [from, to] = [0, length + 4]; for (let i = 0; i < 40; i++) { const u = (from + to) / 2; if (farOf(spot(u, depth)) > far) from = u; else to = u } return from }
  const inner = [meet(thick, gateThick), reach(thick, ends ? W.inner : W.outer)], facing = u => mix(...inner, u / length), across = u => (u - inner[0]) / (inner[1] - inner[0]) * length
  const rise = u => { const far = farOf(spot(u, thick)); return far < W.inner ? curb(far) : slope(far) + mix(...over, clamp(far / 5, 0, 1)) }
  const short = main ? 0 : gate[corner].wall + 0.03 - rise(inner[0]), level = u => rise(u) + short * clamp(1 - (u - inner[0]) / 3, 0, 1)
  const under = u => mix(high, low, u / heel), bends = [...Array.from({ length: 6 }, (_, i) => inner[0] + 3 * (i + 1)), ...[1.1, 0.25, W.inner].map(far => reach(thick, far)), ...knees].filter(u => u < inner[1] - 0.1).sort((p, q) => p - q)
  return {
    code, corner, ends, main, length, heel, foot, thick, inner, bends, lamp, spot, facing, level, under, meet, reach, jamb, nook: { deep, ...door.spot(ends ? -jamb : door.long + jamb, deep) }, post: rule.post[code],
    top: u => level(facing(u)), beam: u => Math.min(rule.arch, under(u) - rule.beam),
    stops: [...bends.map(across), heel * (high - rule.beam - rule.arch) / (high - low)].filter(u => u > 0).sort((p, q) => p - q)
  }
}))
// 門。k は a の側の角から b の側の角へ 0〜1、depth は奥への長さ。inner は、壁の内の縁の両端の k。
export const gates = corners.map(({ corner, main, door: { long: wide, spot } }) => {
  const sides = wings.filter(wing => wing.corner === corner), [p, q] = [spot(0), spot(wide)]
  return { corner, main, wide, sides, ...gate[corner], spot: (k, depth = 0) => spot(k * wide, depth), inner: sides.map(({ spot: at, inner: [u], thick }) => { const { x, y } = at(u, thick); return ((x - p.x) * (q.x - p.x) + (y - p.y) * (q.y - p.y)) / wide ** 2 }) }
})

// 隅の切り欠き（[s, far] の折れ線）。insides は客席の段、walls は前の壁、rails は前の手すりが切れる線。
const ends = corners.map(({ corner }) => wings.filter(wing => wing.corner === corner)), lineOf = ({ spot, thick, inner }) => bent(spot, thick, ...inner)
export const insides = ends.map(([a, b]) => [...bent(a.spot, a.thick, a.reach(a.thick, W.outer), a.inner[0]), ...lineOf(b)])
export const cuts = {
  walls: ends.map(([a, b]) => [flat(a.spot(a.length)), ...lineOf(a).reverse(), ...lineOf(b)]),
  rails: ends.map(([a, b]) => [flat(a.spot(a.length)), ...lineOf(a).reverse(), ...bent(b.spot, 0, 0, b.length)])
}
