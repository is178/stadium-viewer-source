// 印字のある椅子は座席図と同じ番号か。開閉と距離で番号札が反転したり、宙に浮いたりしないか。
import assert from 'node:assert/strict'
import { Bvh } from './lib/bvh.mjs'

function checkPlate(g, sides, label) {
  const { position: p, sticker: uv, normal } = g.attributes
  assert(uv && uv.count === p.count, label)
  const base = g.index.array.filter(k => uv.getX(k) < 0)
  const surface = new Bvh(p.array, base)
  const seen = new Set()
  for (let i = 0; i < g.index.count; i += 3) {
    const [a, b, c] = g.index.array.subarray(i, i + 3)
    if (uv.getX(a) < 0) continue
    const side = Math.sign(normal.getY(a))
    const center = get => (get(a) + get(b) + get(c)) / 3
    const x = center(k => p.getX(k)), y = center(k => p.getY(k)), z = center(k => p.getZ(k))
    const gap = surface.cast(x, y + .005 * side, z, 0, -side, 0, .012, false) - .005
    assert(gap > 0 && gap < .004, `${label} 札と板の隙間 ${(gap * 1000).toFixed(2)} mm`)
    for (const k of [a, b, c]) {
      const u = uv.getX(k), v = uv.getY(k)
      assert(u >= 0 && u <= 1 && v >= 0 && v <= 1, label)
      assert((p.getX(k) - x) * (u - center(j => uv.getX(j))) * side <= 0, label)
      assert((p.getZ(k) - z) * (v - center(j => uv.getY(j))) >= -1e-8, label)
    }
    seen.add(side)
  }
  assert.deepEqual(seen, new Set(sides), label)
}

for (const [id, expected] of Object.entries({ sanga: 21065, suita: 38053, kashima: 3414 })) {
  const from = part => import(`../../web/stadiums/${id}/${part}.js`)
  const { crowd } = await from('crowd'), { benches } = await from('rows')
  const geo = await from('geometry'), { default: venue } = await from('index')
  const { seats, chair } = crowd()
  assert(chair.numbered)
  const tested = new Set()
  let count = 0
  for (const { p, f, line, place, row, number, chair: model } of seats) {
    const { block, middle } = benches[line]
    const set = chair.sets[model]
    if (!block || !set.open[0].attributes.sticker) continue
    if (!tested.has(model)) {
      const label = `${id} 椅子${model}`
      for (const g of set.open) checkPlate(g, id === 'kashima' ? [1] : [-1], label + ' 着座')
      for (const g of set.folded) checkPlate(g, id === 'kashima' ? [1] : [-1, 1], label + ' 空席')
      tested.add(model)
    }
    const x = p[0] + f[0] * chair.eye, y = p[1] + f[1] * chair.eye
    // 鹿島では角の席も含め、その列でこの椅子に最も近い座席図の点を選ぶ。
    const distance = point => Math.hypot(point.x - x, point.y - y)
    const t = id === 'kashima'
      ? geo.blockOf(block.code).lines.get(row).map(c => ({ ...geo.chairSpot(block, row, c), t: c.t })).reduce((a, b) => distance(a) < distance(b) ? a : b).t
      : geo.placeOf(block, middle(place))
    const seat = { block: block.code, row, t }
    assert(distance(venue.eye(seat)) < .11, JSON.stringify(seat))
    assert(number >= 1 && number <= 999 && Number.isInteger(number), JSON.stringify(seat))
    assert.equal(number, venue.seatNumber(seat), JSON.stringify(seat))
    count++
  }
  assert.equal(count, expected, id)
  console.log(`${id} ${count} 席の番号が座席図と一致、${tested.size} 種の番号札を検査`)
}
