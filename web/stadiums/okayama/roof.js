import { chairs, d } from './geometry.js'

function sample(table, x, k) {
  let j = 1
  while (j < table.length - 1 && x > table[j][0]) j++
  const a = table[j - 1], b = table[j]
  return a[k] + (b[k] - a[k]) * (x - a[0]) / (b[0] - a[0])
}

export const lip = x => sample(d.roof_lip, x, 2)
export const rear = x => Math.min(-68, sample(d.roof_rearPlan, x, 1))
export const height = (x, y) => lip(x) + .155 * (y + 67.5)
export const roofPoint = (x, t, drop = 0) => {
  const y = -67.5 + (rear(x) + 67.5) * t
  return [x, y, height(x, y) - drop]
}
export const pressY = -89.1
export const poles = d.roof_posts.flatMap(([x, y]) => {
  const near = chairs.filter(s => s.stand === 'main' && Math.abs(s.x - x) < 1.6)
  const behind = Math.min(y, ...near.map(s => s.y - 1))
  return [-1, 1].map(side => [x + side * d.roof_postGrid[3] / 2, behind])
})
export const towers = [[78.02, 77.38], [-75.90, 76.38]]
export const towerPoint = ([x, y], s, h) => [x + .866 * s, y - Math.sign(x) * .5 * s, h]
const lower = [[0, 26.11], [4.04, 26.07], [9.49, 25.91], [14.13, 25.71], [18.58, 25.46], [23.21, 25.09], [27.17, 24.77], [38.28, 24.03], [58.33, 21.15], [73.16, 19.03], [90, 16.96]]
export const chord = x => sample(lower, Math.abs(x), 1)
const nose = [[0, 26.86], [5, 26.79], [15, 26.44], [20, 26.09], [25, 25.69], [30, 25.35], [35, 24.85], [40, 24.24], [45, 23.51], [50, 22.82], [55, 22], [60, 21.16], [65, 20.46], [70, 19.8], [75, 19.38], [90, 17.15]]
export const leading = x => [x, -66.5, sample(nose, Math.abs(x), 1) + .16]
export const towerRim = [[-8.45, 45.32], [-4, 45.97], [0, 46.14], [4, 45.97], [8.45, 45.32], [8.45, 41.92], [4, 37.88], [-4, 37.88], [-8.45, 41.92], [-8.45, 45.32]]
export const lamps = []
for (let i = -12; i <= 12; i++) for (let j = -2; j <= 2; j++) {
  const x = i * 6.6 + j * .61
  lamps.push({ at: [x, -67.3, lip(x) - 1.32], row: 'edge', aim: [x * .46, 6, 0] })
}
for (const tower of towers) for (let j = 0; j < 8; j++) for (let i = -8; i <= 8; i++) {
  if (Math.abs(i) > j + 4) continue
  const at = towerPoint(tower, i * .94, 38.45 + j * .93)
  lamps.push({ at, row: tower[0] + '/' + j, aim: [tower[0] * .36 + i * 2, -6, 0], power: .85 })
}

export function build(add) {
  roof((name, ...points) => add(name, points.map(([x, y, z]) => ({ x, y, z }))), () => {})
}

export function roof(face, box) {
  const stations = [...new Set([...d.roof_lip, ...d.roof_rearPlan].map(p => p[0]))].sort((a, b) => a - b)
  for (let j = 1; j < stations.length; j++) {
    const a = (t, h) => roofPoint(stations[j - 1], t, h), b = (t, h) => roofPoint(stations[j], t, h)
    face('canopy', a(0), b(0), b(1), a(1))
    face('soffit', a(0, .34), b(0, .34), b(1, .34), a(1, .34))
    for (const t of [0, 1]) face('canopy', a(t), b(t), b(t, .34), a(t, .34))
  }
  for (const [x, y] of poles) box('posts', x, y, 12, .25, .25, height(x, y) - .34)
  const [[l, y, z], [r, v]] = d.roof_press
  const a = -42.4, b = 31.3
  face('press', [l, y, z], [r, v, z], [b, pressY, z], [a, pressY, z])
  const wall = (x, h, t) => [x, pressY - t, h]
  for (const x of [a, b]) face('press', wall(x, 16.7, 0), wall(x, z, 0), wall(x, z, 7), wall(x, 16.7, 7))
  for (const t of [0, 7]) face('press', wall(a, 16.7, t), wall(b, 16.7, t), wall(b, z, t), wall(a, z, t))
  face('press', wall(a, z, 0), wall(b, z, 0), wall(b, z, 7), wall(a, z, 7))
  for (const tower of towers) for (const side of [-1, 1]) {
    const [x, y] = towerPoint(tower, 1.69 * side, 0)
    box('tower', x, y, 0, 1.05, 1.05, 45.9)
  }
}
