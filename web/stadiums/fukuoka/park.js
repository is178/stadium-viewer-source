import { rooms } from './rooms.js'
import { mix, p3, pairs } from '../../src/pen.js'
import { hash } from '../../src/detail/random.js'

export const light = { southBank: 0x8f854e, slope: 0x6f733f, grove: 0x375834, northTrees: 0x456837 }

function hilltop(dir, y) {
  return (dir > 0 ? 16.8 : 10.4) + Math.cos(y * 0.071) + 2 * Math.sin(y * 0.12 + dir)
}

function hill(add, dir) {
  const points = Array.from({ length: 45 }, (_, k) => {
    const y = (k - 22) * 5
    const z = hilltop(dir, y)
    const row = (x, h) => p3(x * dir, y, h)
    return [row(105, 0), row(109, 4), row(112, 4.2), row(125, z * 0.75), row(142, z), row(162, z + 2)]
  })
  for (const [a, b] of pairs(points)) for (let i = 0; i < a.length - 1; i++) {
    add('slope', [a[i], b[i], b[i + 1], a[i + 1]], [i, 0, i, 0, i, 1, i, 1])
  }
}

function crown(add, x, y, top, width, height, seed, fine) {
  const n = fine ? 8 : 5, phase = hash(seed, 82, 2) * 6.28
  const layers = fine ? [[0.015, 0], [0.61, 0.046], [0.96, 0.19], [1, 0.52], [0.72, 1]] : [[0.08, 0], [1, 0.29], [0.74, 1]]
  const rings = layers.map(([r, h], j) => Array.from({ length: n }, (_, k) => {
    const a = phase + Math.PI * 2 * k / n + 0.14 * j
    const radius = width * r * (0.76 + 0.46 * hash(seed, j, k))
    return p3(x + radius * Math.cos(a), y + radius * Math.sin(a), top - height * h * (0.88 + 0.24 * hash(seed, k, 0)))
  }))
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < n; k++) {
    const next = (k + 1) % n, a = rings[i - 1], b = rings[i]
    add('grove', [a[k], a[next], b[next], b[k]], [seed, i - 1, seed, i - 1, seed, i, seed, i])
  }
}

const slopes = {
  north: [[-106, 14], [-63, 11], [-42, 10], [-33, 13], [-25, 19], [-7, 24], [7, 28], [21, 31.3], [35, 32.9], [58, 30.1], [70, 29.9], [91, 34.4], [115, 37], [137, 39]],
  south: [[-106, 27.6], [-79, 26.4], [-55, 11.1], [-39, 11.7], [-30, 21.3], [-21, 23.6], [0, 25.7], [10, 25.5], [24, 27.9], [40, 31.9], [53, 33.8], [70, 34.5], [84, 37.2], [107, 39], [119, 41], [137, 41]],
  back: [[-142, 42], [-128, 40], [-118, 41], [-99, 43.6], [-80, 42], [-65, 42.6], [-51, 38.4], [-36, 40], [-9, 40.8], [5, 38], [38, 33.6], [61, 32.5], [87, 33], [104, 36.3], [119, 39.4], [144, 40]],
  main: [[-132, 27.8], [-109, 27.5], [-91, 24.3], [-75, 13], [-24, 18], [25, 20], [91, 14], [135, 10]]
}
function summit(band, u) {
  for (const [[a, z], [b, h]] of pairs(slopes[band])) {
    if (u <= b) return mix(z, h, Math.max(0, (u - a) / (b - a)))
  }
  return slopes[band].at(-1)[1]
}
function trees(add, band, fine) {
  const end = band === 'north' || band === 'south'
  const sign = band === 'north' || band === 'back' ? 1 : -1
  const salt = (end ? 0 : 313) + (sign > 0 ? 0 : 184)
  for (let row = 0; row < (band === 'main' ? 1 : 2); row++) {
    for (let i = -20; i <= 23; i++) {
      const seed = i + 21 + row * 57 + salt, rand = k => hash(k, seed, 93)
      const u = i * 5.81 + rand(1) * 3, s = (band === 'main' ? 106 : 114 + 16 * row) + rand(2) * 4
      if (band === 'south' && !row && u > 1 && u < 37) continue
      const fac = row === 0 && band !== 'main' ? 0.61 + 0.13 * rand(5) : 1
      const top = summit(band, u) * fac + (rand(3) - 0.5) * 1.5
      const radius = 5.1 + rand(4) * 4.6
      const at = (v, d) => end ? [d * sign, v] : [v, d * sign]
      crown(add, ...at(u, s), top, radius, Math.max(7, top * 0.72), seed, fine)
      if (band === 'north' && !row && u < -17) {
        const peak = Math.min(12, summit(band, u) - 0.6)
        crown(add, ...at(u + 1.8, 120), peak, 6, 10.5, seed + 900, fine)
        const rise = hilltop(1, u)
        crown(add, ...at(u, 140), rise + 1.02, 7, 8, seed + 910, fine)
        crown(add, ...at(u + 2.5, 134), rise * 0.93, 6, 7, seed + 944, fine)
      }
      if (fine) {
        const high = top - 0.65 + 1.2 * rand(6)
        crown(add, ...at(u + radius * 0.26, s - 3.3), high, radius * 0.68, high * 0.42, seed + 971, true)
        if (top > 13) {
          const h = top * (0.54 + rand(7) * 0.35)
          const pos = at(u - 1.8 + rand(8) * 4.4, s - radius * 0.93)
          crown(add, ...pos, h, 3 + rand(9) * 2.9, 5 + 5 * rand(10), seed + 1571, true)
        }
      }
    }
  }
}
function bank(add) {
  const cross = [[0, 0], [3, 0.73], [9, 1.05], [26, 1], [35, 0.81], [42, 0]]
  for (const [[a, lo], [b, hi]] of pairs(cross)) {
    const at = (y, gain) => [
      p3(-104, y, 0.2), p3(-108, y, 4.6), p3(-109.7, y, 4.83),
      p3(-114, y, 5.1 + 7.54 * gain), p3(-119.7, y, 4.6 + 7.59 * gain)
    ]
    const u = at(a, lo), v = at(b, hi)
    for (let k = 0; k < 4; k++) add('southBank', [u[k], v[k], v[k + 1], u[k + 1]], [k, a, k, b, k, b, k, a])
  }
}
export function build(add, fine) {
  bank(add)
  for (const dir of [1, -1]) {
    hill(add, dir)
  }
  for (const side of Object.keys(slopes)) trees(add, side, fine)
  if (fine) {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const seed = 2245 + i * 7 + sign
        crown(add, sign * (93.4 + i * 1.53), 55.4 + i, 9.1 + 5.2 * hash(i, sign, 3), 3.8, 7, seed, true)
      }
    }
  }
  for (const [p, q] of pairs(rooms.north.ridge)) {
    const ridge = (point, t, side) => p3(point[0] + t * side * 4.2, point[1] - t * 0.5, point[2] - t * t * 7)
    for (const side of [-1, 1]) for (const [a, b] of pairs([0, 0.38, 0.7, 1])) {
      add('northTrees', [ridge(p, a, side), ridge(q, a, side), ridge(q, b, side), ridge(p, b, side)])
    }
  }
}
