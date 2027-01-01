import assert from 'node:assert/strict'
import { PALE } from '../../web/src/detail/chair-maker.js'
import { crowd } from '../../web/stadiums/kashiwa/crowd.js'
import { placeOf } from '../../web/stadiums/kashiwa/geometry.js'
import stadium from '../../web/stadiums/kashiwa/index.js'
import { benches } from '../../web/stadiums/kashiwa/rows.js'

const { seats, chair } = crowd()
assert.ok(chair.numbered)
let labels = 0
for (const { line, place, number, chair: model } of seats) {
  const { upright, block, row, middle } = benches[line]
  if (upright) {
    assert.equal(number, 0)
    assert.equal(model, 0)
    continue
  }
  const seat = { block: block.code, row, t: placeOf(block, middle(place)) }
  assert.equal(number, stadium.seatNumber(seat), JSON.stringify(seat))
  assert.ok(Number.isInteger(number) && number > 0 && number < 1000 && model > 0)
  labels++
}
assert.equal(labels, benches.reduce((n, b) => n + (b.upright ? 0 : b.count), 0))
for (const model of chair.sets.slice(1)) for (const { attributes: { position, info, sticker }, index } of [...model.open, ...model.folded]) {
  assert.equal(sticker.count, position.count)
  let area = 0
  for (let i = 0; i < index.count; i += 3) {
    const triangle = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    if (triangle.every(k => sticker.getY(k) < 0)) continue
    for (const k of triangle) {
      assert.equal(info.getX(k), PALE)
      assert.ok(sticker.getX(k) >= -1e-6 && sticker.getX(k) <= 1 + 1e-6)
      assert.ok(sticker.getY(k) >= 0 && sticker.getY(k) <= 1)
    }
    const [a, b, c] = triangle
    area += Math.abs((sticker.getX(b) - sticker.getX(a)) * (sticker.getY(c) - sticker.getY(a)) -
      (sticker.getY(b) - sticker.getY(a)) * (sticker.getX(c) - sticker.getX(a))) / 2
  }
  assert.ok(Math.abs(area - 1) < 1e-5, `番号札の面積が ${area}`)
}
console.log(`日立台の椅子 ${labels} 席の番号が座席図と一致。立見 ${seats.length - labels} 席は番号札なし`)
