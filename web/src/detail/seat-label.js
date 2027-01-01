import * as THREE from '../../vendor/three.used.min.js'
import { PALE } from './chair-maker.js'
import { chairSide } from './seat-fit.js'

// 同じ椅子でも、近くと遠くでは省く面が違う。板の表面を測って札を沿わせる。
export function labelSeat(g, plates) {
  const { position } = g.attributes
  const xyz = [], n = [], data = [], uv = [], idx = []
  for (const { x = 0, z, width, height, side, oval = false } of plates) {
    const cols = oval ? 8 : 4, rows = 2
    const points = [], center = chairSide(g, x, side)(z)
    for (let i = 0; i <= cols; i++) {
      const u = oval ? .5 - .5 * Math.cos(i * Math.PI / cols) : i / cols, a = x - side * (u - .5) * width
      const y = chairSide(g, a, side), h = oval ? Math.sqrt(1 - (2 * u - 1) ** 2) : 1
      for (let j = 0; j <= rows; j++) {
        const v = .5 + h * (j / rows - .5), b = z + (v - .5) * height
        points.push([a, y(b, center, height) + side * .0015, b, u, v])
      }
    }
    if (points.some(p => !Number.isFinite(p[1]))) continue
    const base = position.count + xyz.length / 3
    points.forEach(([x, y, z, u, v], i) => {
      xyz.push(x, y, z); data.push(PALE, 1); uv.push(u, v)
      const next = points[i + 1], prev = points[i - 1]
      const lo = i % (rows + 1) ? prev : points[i], hi = i % (rows + 1) === rows ? points[i] : next
      const dy = hi[1] - lo[1], dz = hi[2] - lo[2], len = Math.hypot(dy, dz)
      n.push(0, len ? side * dz / len : side, len ? -side * dy / len : 0)
      if (i < rows + 1 || !(i % (rows + 1))) return
      const d = base + i, a = d - rows - 2, b = d - 1, c = a + 1
      if (!oval || u !== 1) idx.push(a, b, d)
      if (!oval || i >= (rows + 1) * 2) idx.push(a, d, c)
    })
  }
  const tags = new Float32Array(position.count * 2 + uv.length).fill(-1)
  tags.set(uv, position.count * 2)
  for (const [name, extra] of [['position', xyz], ['normal', n], ['info', data]]) {
    const { array, itemSize } = g.attributes[name]
    const values = new Float32Array(array.length + extra.length)
    values.set(array); values.set(extra, array.length)
    g.setAttribute(name, new THREE.BufferAttribute(values, itemSize))
  }
  g.setAttribute('sticker', new THREE.BufferAttribute(tags, 2))
  g.setIndex([...g.index.array, ...idx])
  return g
}
