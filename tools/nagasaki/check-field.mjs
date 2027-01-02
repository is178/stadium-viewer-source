import assert from 'node:assert/strict'
import { PITCH } from '../../web/src/field.js'
import { build } from '../../web/stadiums/nagasaki/field.js'

// 軽い3Dは共通のピッチと周囲の芝で1面にする。同じ高さの面が重なると、芝の色がちらつく。
for (const fine of [false, true]) {
  const tiles = [], x = PITCH.length / 2, y = PITCH.width / 2
  if (!fine) tiles.push([-x, -y, x, y])
  build((name, points) => {
    if (name !== 'lawn') return
    const xs = [...new Set(points.map(p => p.x))].sort((a, b) => a - b)
    const ys = [...new Set(points.map(p => p.y))].sort((a, b) => a - b)
    assert(points.every(p => p.z === 0) && xs.length === 2 && ys.length === 2)
    tiles.push([xs[0], ys[0], xs[1], ys[1]])
  }, fine)
  let area = 0
  for (const [i, [l, b, r, t]] of tiles.entries()) {
    assert(l >= -59 && r <= 59 && b >= -41 && t <= 42, '外周を超えた')
    for (const [a, h, c, k] of tiles.slice(0, i)) {
      assert(r <= a || l >= c || t <= h || b >= k, 'ピッチと芝、または芝どうしが重なった')
    }
    area += (r - l) * (t - b)
  }
  assert.equal(area, 118 * 83, '芝に隙間がある')
}
console.log('長崎の芝は、軽い3Dでも作り込みでも、ピッチと外周の間に重なり・隙間がない')
