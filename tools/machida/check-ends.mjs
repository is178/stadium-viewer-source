import { blocks, chairAt, blockOf, point, step } from '../../web/stadiums/machida/geometry.js'
import stadium from '../../web/stadiums/machida/index.js'
import { lintelDepth, entrances, levels } from '../../web/stadiums/machida/stands.js'
import { colours } from '../../web/stadiums/machida/rows.js'
import { outline } from '../shared/outline.mjs'
import { solids } from '../shared/rays.mjs'
import { finish, name, report, seatsOf } from '../shared/seats.mjs'

const people = seatsOf(stadium).map(seat => {
  const b = blockOf(seat.block), { u, x, y } = chairAt(seat), { depth } = step(b, seat.row)
  const [a, c] = point(b.stand, u, depth - 1, 0), length = Math.hypot(a - x, c - y)
  return { ...seat, fx: (a - x) / length, fy: (c - y) / length }
})
const BODY = { half: 0.2, front: 0.3, back: 0.1, low: -0.55, high: 0.1 }   // 座った人の体。目からの長さ（m）
const { cast, hit } = await solids('machida'), touched = new Map(), cells = new Map()
const cell = (x, y) => Math.floor(x) * 1000 + Math.floor(y)
const touch = (seat, what) => touched.set(name(seat), what)
for (const seat of people) {
  const { eye: { x, y, z }, fx, fy } = seat, c = cell(x, y), side = BODY.half + 0.06; cells.has(c) ? cells.get(c).push(seat) : cells.set(c, [seat])
  for (const down of [0, BODY.low / 2, BODY.low]) for (const [o, dx, dy, near] of [[{ x: x + fy * side, y: y - fx * side }, -fy, fx, side + BODY.half], [{ x, y }, fx, fy, BODY.front]]) if (cast({ ...o, z: z + down }, dx, dy, 0, near, 0) && !colours[hit.name]) touch(seat, hit.name)
}
const rails = await outline('machida', ['guard', 'aisleRail', 'passageRail', 'stairRail'])
for (const [part, points] of rails) {
  for (let k = 0; k < points.length; k += 9) {
    const triangle = [k, k + 3, k + 6].map(i => points.slice(i, i + 3))
    const bounds = [0, 1].map(i => {
      const a = triangle.map(p => p[i])
      return [Math.floor(Math.min(...a) - .4), Math.floor(Math.max(...a) + .4)]
    })
    for (let x = bounds[0][0]; x <= bounds[0][1]; x++) for (let y = bounds[1][0]; y <= bounds[1][1]; y++) {
      for (const seat of cells.get(cell(x, y)) ?? []) {
        const { eye, fx, fy } = seat
        const body = triangle.map(([a, b, z]) => {
          const dx = a - eye.x, dy = b - eye.y
          return [dx * fy - dy * fx, dx * fx + dy * fy, z - eye.z]
        })
        const outside = (axis, low, high) => body.every(v => v[axis] < low) || body.every(v => v[axis] > high)
        if (!outside(0, -BODY.half, BODY.half) && !outside(1, -BODY.back, BODY.front) && !outside(2, BODY.low, BODY.high)) touch(seat, part)
      }
    }
  }
}
report('座った人の体に、壁と手すりが入っていない', [...touched].map(([seat, what]) => `${seat} ${what}`), `${people.length} 席`)
const blocked = []
for (const { stand, tier, u, start, depth, width, floor } of entrances) {
  const block = blocks.find(b => b.stand === stand && b.tier === tier && b.span[0] < u && u < b.span[1])
  if (Math.abs(levels(block).front - start) > .01 && stand === 'main') blocked.push(block.code + 'の前壁')
  for (const side of [-.4, 0, .4]) {
    for (let s = start + .15; s < depth - .08; s += .15) {
      const [x, y] = point(stand, u + width * side, s, floor)
      if (!cast({ x, y, z: floor + 2 }, 0, 0, -1, 2.1, 0) || hit.name !== 'landing' || Math.abs(hit.far - 2) > .01) {
        blocked.push(block.code + 'の床 ' + hit.name)
        break
      }
    }
  }
}
for (const g of entrances) {
  const rear = g.depth + lintelDepth
  const [x, y] = point(g.stand, g.u + .31, rear + .02, 0)
  if (!cast({ x, y, z: g.floor + g.height + 1 }, 0, 0, -1, g.height + 1, 0) || hit.name !== 'tread') blocked.push(g.u + 'の出入口の後ろ ' + hit.name)
  const [a, b] = point(g.stand, g.u + .31, rear - .08, 0)
  if (!cast({ x: a, y: b, z: g.floor + g.height - .04 }, (x - a) * 10, (y - b) * 10, 0, .1, 0) || hit.name !== 'lintel') blocked.push(g.u + 'のひさし背面')
  if (g.tier === 3) {
    const { depth, floor } = step(blockOf('ZD'), 11)
    for (const side of [-1, 1]) {
      if (cast({ x: -g.u, y: depth + 1.35, z: floor + .5 }, side, 0, 0, g.width / 2 + .2, 0)) blocked.push(g.u + 'の横通路 ' + hit.name)
    }
  }
}
for (const b of blocks.filter(b => b.tier === 3)) {
  const { depth, floor } = step(b, 11)
  for (let u = b.span[0] + .3; u < b.span[1]; u += .4) {
    const [x, y] = point(b.stand, u, depth + 1.35, 0)
    if (!cast({ x, y, z: floor + 1 }, 0, 0, -1, 1.1, 0) || hit.name !== 'landing') {
      blocked.push(b.code + 'の横通路 ' + hit.name)
      break
    }
  }
}
report('出入口の頭上と、奥の段床・横通路がつながる', blocked, entrances.length + 'か所')
finish()
