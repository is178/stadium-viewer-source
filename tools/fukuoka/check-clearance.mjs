import assert from 'node:assert/strict'
import { sides, supports } from '../../web/stadiums/fukuoka/roof.js'
import { chairSets, setOf } from '../../web/stadiums/fukuoka/chair.js'
import { stadium } from '../../web/stadiums/fukuoka/geometry.js'
import { bars } from '../../web/stadiums/fukuoka/rails.js'
import { benches } from '../../web/stadiums/fukuoka/rows.js'

const posts = new Map()
for (const side of sides) {
  const boxes = []
  supports(side, (name, [u0, u1], [s0, s1], [z0, z1]) => boxes.push({ name, u0, u1, s0, s1, z0, z1 }))
  assert.ok(boxes.some(b => b.name === 'archPost'))
  posts.set(side.deck, boxes)
}
const chairs = chairSets().map(({ open }) => {
  const mesh = open[0]
  mesh.computeBoundingBox()
  const { min, max } = mesh.boundingBox, eye = stadium.shell.chairs.eye_forward
  return { width: Math.max(-min.x, max.x), front: eye + max.y, rear: -eye - min.y, height: max.z }
})

const lower = 0.37, upper = 1.33, radius = 0.23
const rails = []
bars((name, a, b, r) => {
  const half = [radius + r, radius + r, (upper - lower) / 2 + r]
  const delta = a.map((v, j) => b[j] - v)
  const min = a.map((v, j) => Math.min(v, b[j]) - half[j])
  const max = a.map((v, j) => Math.max(v, b[j]) + half[j])
  rails.push({ name, a, delta, half, min, max })
}, true)

function overlaps(c, { a, delta, half }) {
  let start = 0, end = 1
  for (let j = 0; j < 3; j++) {
    if (!delta[j]) continue
    const t = (c[j] - a[j]) / delta[j], d = half[j] / Math.abs(delta[j])
    start = Math.max(start, t - d)
    end = Math.min(end, t + d)
  }
  return start <= end
}

let checked = 0
assert.ok(rails.length)
for (const { block, row, count, at, middle, first, kinds, s, floor } of benches) {
  const boxes = (posts.get(block.deck) ?? []).filter(b => b.z1 > floor && b.z0 < floor + upper)
  const mid = i => at(middle(i), 0, (upper + lower) / 2)
  const a = mid(0), b = mid(count - 1)
  const near = rails.filter(({ min, max }) => a.every((v, j) => Math.max(v, b[j]) >= min[j] && Math.min(v, b[j]) <= max[j]))
  for (let i = 0; i < count; i++) {
    const u = middle(i), chair = chairs[setOf(block, kinds[i])]
    for (const b of boxes) {
      if (u + chair.width <= b.u0 || u - chair.width >= b.u1) continue
      if (s + chair.rear <= b.s0 || s - chair.front >= b.s1) continue
      assert.ok(floor + chair.height <= b.z0, [block.code, row, first + i, b.name].join('/'))
    }
    const c = mid(i)
    for (const rail of near) {
      if (c.some((v, j) => v < rail.min[j] || v > rail.max[j])) continue
      assert.ok(!overlaps(c, rail), [block.code, row, first + i, rail.name].join('/'))
    }
    checked++
  }
}
console.log('福岡の座席と屋根の柱・手すりの干渉を確認', checked, '席', rails.length, '本')
