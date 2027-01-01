import assert from 'node:assert/strict'
import { finish, labels, pairs, views } from './detail-views.mjs'
import { stadiums } from '../web/stadiums/index.js'

const [target, other] = Object.keys(stadiums)
let count = 0
const data = []
for (const load of Object.values(stadiums)) {
  const { default: s } = await load(), rows = views(s)
  data.push(...rows.map(({ id, key }) => ({ id, key, same: id !== target })))
  assert.equal(pairs(rows, views(s).reverse()).length, Object.keys(labels).length)
  const [day, high, goal] = rows, night = rows.at(-1)
  assert.deepEqual(day.seat, { ...s.first, t: 0.5 })
  assert.deepEqual({ ...day, key: 'night', look: { ...day.look, time: 'night' } }, night)
  assert.ok(high.eye[2] > day.eye[2] && goal.eye[0] > 52.5)
  assert.equal(rows.find(r => r.key === 'vision').look.time, 'night')
  assert.equal(rows.find(r => r.key === 'net').seat, goal.seat)
  assert.equal(day.number, s.seatNumber?.(day.seat) ?? null)
  for (const { seat, eye } of rows) {
    assert.ok(s.rows(seat.block, seat.t).includes(seat.row))
    const { x, y, z } = s.eye(seat)
    assert.deepEqual(eye, [x, y, z])
    count++
  }
  for (const change of [
    r => r.pop(), r => r.push(day), r => { r[0].id = '../' }, r => { r[0].eye[2] = NaN }, r => r[0].seat.row++,
    r => r[0].number++, r => r[0].eye[0]++, r => r[0].aim.pitch++, r => r[0].fov++, r => r[0].size[0]++, r => r[0].look.crowd--,
    r => { r[0].look.time = 'night' }
  ]) {
    const changed = structuredClone(rows)
    change(changed)
    assert.throws(() => pairs(rows, changed))
  }
}
finish(data, [target])
for (const id of [target, 'toyota', 'kokuritsu']) {
  assert.throws(() => finish(data.filter(s => s.id !== id || s.key !== 'roof'), [target]), /撮影が不足/)
}
if (other) assert.throws(() => finish(data, [target, other]), /全て変更前と同じ/)
console.log(count + '通りの撮影位置を確認。条件違い、撮影漏れ、仕上げ時の比較元の不足や全く同じ組を拒否')
