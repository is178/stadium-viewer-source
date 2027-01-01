import { ring, stadium } from './geometry.js'
import { at, facets, mix, pen } from './shape.js'

const { ground, shell } = stadium, [halfLength, halfWidth, bend] = ground.grass, rad = Math.PI / 180, grassLevel = -0.012, far = 5000
export const landLevel = shell.ground_edge

export function buildGround(add, fine) {
  const draw = pen(add)
  for (const part of [grass, land, entrance, benches, ...fine ? [] : [boards], outside]) part(draw, fine)
}

// 天然芝の縁の点。原点から見た向き a（度）の先。
function grassEdge(a) {
  const [c, s] = [Math.cos(a * rad), Math.sin(a * rad)], [ox, oy] = [halfLength - bend, halfWidth - bend], straight = Math.min(halfLength / Math.abs(c), halfWidth / Math.abs(s)), p = { x: c * straight, y: s * straight }
  if (Math.abs(p.x) <= ox || Math.abs(p.y) <= oy) return p
  const b = Math.abs(c) * ox + Math.abs(s) * oy, r = b + Math.sqrt(b * b - ox * ox - oy * oy + bend * bend)
  return { x: c * r, y: s * r }
}
// 天然芝の縁と、その外の人工芝の縁を、同じ向きの点で並べる。人工芝は、溝の縁まで下がる。
const rim = shell.gutter[0], around = facets(0, 360).flatMap((b, i, all) => i ? [mix(all[i - 1], b, 0.5), b] : [b]).map(b => { const outer = at(b, rim, landLevel); return { outer, inner: { ...grassEdge(Math.atan2(outer.y, outer.x) / rad), z: grassLevel } } })
export const grassOutline = around.slice(1).map(p => p.inner)
function grass({ quad }) {
  const middle = { x: 0, y: 0, z: grassLevel }
  for (let i = 1; i < around.length; i++) quad('grass', middle, around[i - 1].inner, around[i].inner, middle)
}
function land({ quad }, fine) {
  const under = ({ x, y, z }) => fine ? { x: x * 0.993, y: y * 0.99, z: z - 0.01 } : { x, y, z }
  for (let i = 1; i < around.length; i++) quad('land', under(around[i - 1].inner), under(around[i].inner), around[i].outer, around[i - 1].outer)
}

// 選手の出入口。溝の底から、地面へ上がる階段と、溝をまたぐ布の屋根。
function entrance({ box, quad }) {
  const { x: [x0, x1], y: [y0, y1], cover } = ground.entrance, bottom = -stadium.dims.gutter_depth.value, steps = 14
  for (let i = 0; i < steps; i++) { const [a, b] = [mix(y0 + 1.6, y1, i / steps), mix(y0 + 1.6, y1, (i + 1) / steps)], z = mix(bottom, landLevel, (i + 1) / steps); quad('step', { x: x0, y: a, z }, { x: x1, y: a, z }, { x: x1, y: b, z }, { x: x0, y: b, z }) }
  for (const x of [x0, x1]) box('gutter', [x - 0.1, x + 0.1], [y0 + 2.4, y1], [bottom, landLevel + 0.02])
  box('cover', cover.x, cover.y, [cover.top - 0.06, cover.top])
}

export const benchRoof = ground.bench.roof
function benches({ quad, box }, fine) {
  const { items, pit_y: [y0, y1], floor, rim: top, steps, tread } = ground.bench
  for (const { x: [x0, x1], pit: [a, b] } of items) {
    const p = (x, y, z) => ({ x, y, z }), front = y1 - steps * tread
    quad('pit', p(a, y0, floor), p(b, y0, floor), p(b, front, floor), p(a, front, floor)); quad('pit', p(a, y0, floor), p(b, y0, floor), p(b, y0, landLevel + 0.1), p(a, y0, landLevel + 0.1))
    for (const x of [a, b]) quad('pit', p(x, y0, floor), p(x, y1, floor), p(x, y1, top), p(x, y0, landLevel + 0.1))
    for (let i = 0; i < steps; i++) { const y = front + i * tread, [low, high] = [i, i + 1].map(k => mix(floor, top, k / steps)); quad('pit', p(a, y, low), p(b, y, low), p(b, y, high), p(a, y, high)); quad('pit', p(a, y, high), p(b, y, high), p(b, y + tread, high), p(a, y + tread, high)) }
    for (let i = 1; i < benchRoof.length; i++) { const [[ya, za], [yb, zb]] = [benchRoof[i - 1], benchRoof[i]]; quad('benchRoof', p(x0, ya, za), p(x1, ya, za), p(x1, yb, zb), p(x0, yb, zb)) }
    if (!fine) box('benchSeat', [a + 0.2, b - 0.2], [ground.bench.seat_y - 0.25, ground.bench.seat_y + 0.15], [floor + 0.35, floor + 1.0])
  }
}

function boards({ box }) {
  const { goal, rear, back } = ground.boards, level = -0.1
  for (const way of [-1, 1]) { box('board', [way * goal.x, way * (goal.x + 0.12)], goal.y, [level, level + goal.height]); box('board', [way * rear.x, way * (rear.x + 0.12)], rear.y, [level - 0.15, level - 0.15 + rear.height]) }
  box('board', back.x, [back.y, back.y + 0.12], [level, level + back.height])
}

// スタジアムの外の地面。客席の輪の下から、遠くまで続く。
export const outsideLevel = -0.6
function outside({ quad }) {
  const edge = b => ({ ...ring(b, 24.5), z: outsideLevel }), distant = b => ({ x: far * Math.cos(b * rad), y: far * Math.sin(b * rad), z: outsideLevel })
  for (let b = 0; b < 360; b += 6) quad('outside', edge(b), edge(b + 6), distant(b + 6), distant(b))
}
