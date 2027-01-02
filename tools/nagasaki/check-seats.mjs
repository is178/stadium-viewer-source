import assert from 'node:assert/strict'
import { seatFit } from '../../web/src/detail/seat-fit.js'
import { benches } from '../../web/stadiums/nagasaki/rows.js'
import { crowd } from '../../web/stadiums/nagasaki/crowd.js'
import stadium from '../../web/stadiums/nagasaki/index.js'
import { lamps } from '../../web/stadiums/nagasaki/shade.js'
import { shapes } from '../../web/stadiums/nagasaki/build.js'
import './verify.mjs'

const { chair, seats } = crowd()
assert.equal(seats.length, benches.reduce((n, b) => n + b.count, 0))
const chairs = seatFit(chair.models.open[0])
assert(chairs && chairs.seat > 0.35 && chairs.seat < 0.46 && chairs.back < chair.eye)
const tickets = stadium.areas.flatMap(a => a.blocks)
assert.deepEqual(new Set(tickets), new Set(stadium.blocks.map(b => b.code)))
assert.deepEqual(tickets.filter((code, i) => tickets.indexOf(code) !== i), ['133', '134', '135', '136', '137'])
const rearEye = row => stadium.eye({ block: '139', row, t: .5 }).z
assert(Math.abs(rearEye(10) - rearEye(9) - .373) < 1e-6)
assert(Math.abs(rearEye(19) - rearEye(10) - 9 * .452) < 1e-6)
function blueSeats(block) {
  return benches.find(b => b.block.code === block && b.row === 11).kinds.filter(kind => kind === 'blueChair').length
}
assert(blueSeats('146') > blueSeats('149'), '北のRの縦棒がピッチから見て右半分にある')
assert(blueSeats('125') > blueSeats('121'), '南のEがピッチから見て左から2文字目にある')
for (const b of benches) {
  assert(b.count <= 32)
  for (let i = 0; i < b.count; i++) {
    const seat = { block: b.block.code, row: b.row, t: (i + 0.5) / b.count }
    const p = stadium.eye(seat)
    const [x, y, z] = b.at(b.middle(i), 0, 1.2)
    assert(Math.hypot(p.x - x, p.y - y, p.z - z) < 1e-6)
    assert.deepEqual(stadium.eye(stadium.map.at(stadium.map.place(seat), true)), p)
  }
}
const counts = {}
shapes.build((name, points) => {
  counts[name] = (counts[name] ?? 0) + 1
  if (!shapes.screens.has(name)) return
  const [left, right, top] = points
  const [width, height] = name === 'screenNorth' ? [18, 6] : [14.4, 8.2]
  assert(Math.abs(Math.hypot(left.x - right.x, left.y - right.y) - width) < 0.01)
  assert(Math.abs(top.z - right.z - height) < 0.01)
})
assert.equal(counts.screenNorth, 1)
assert.equal(counts.screenSouth, 1)
assert.equal(lamps.length, counts.roofLamp)
assert.equal(lamps.length, 2 * 9 * 7 + 14 * 6 + 12 * 6)
console.log('全席の地図との往復、着座位置、2面の寸法と投光器', lamps.length, '灯を確認')
