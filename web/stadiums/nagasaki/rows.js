import { blocks, rows, line, width } from './geometry.js'

export const colours = { navyChair: 0x213771, blueChair: 0x405e9a, skyChair: 0x577bac }

const strokes = {
  V: [17, 17, 17, 17, 17, 10, 4], '-': [0, 0, 0, 31, 0, 0, 0], A: [14, 17, 17, 31, 17, 17, 17],
  R: [30, 17, 17, 30, 20, 18, 17], E: [31, 16, 16, 30, 16, 16, 31], N: [17, 25, 25, 21, 19, 19, 17],
  W: [17, 17, 17, 21, 21, 21, 10], L: [16, 16, 16, 16, 16, 16, 31], C: [15, 16, 16, 16, 16, 16, 15],
  O: [14, 17, 17, 17, 17, 17, 14], M: [17, 27, 21, 21, 17, 17, 17]
}
function paint({ stand, tier }, row, x, y) {
  const end = stand === 'north' || stand === 'south'
  if (end && tier === 1) {
    const word = x > 0 ? 'V-VAREN' : 'WELCOME'
    const u = Math.floor(41 / 2 + Math.sign(x) * y / 1.5), v = Math.floor((15 - row) / 1.5)
    return (strokes[word[Math.floor(u / 6)]]?.[v] & (16 >> u % 6)) ? 'blueChair' : 'navyChair'
  }
  const level = tier === 2 ? row + 12 : row
  return level >= 19 ? 'skyChair' : level >= 10 ? 'blueChair' : 'navyChair'
}

export const benches = blocks.flatMap(block => rows(block.code).map(row => {
  const { left, right, count, floor } = line(block.code, row)
  const span = width(block.code, row), pitch = span / count
  const dx = (left[0] - right[0]) / span, dy = (left[1] - right[1]) / span
  const at = (u, back, up) => [right[0] + dx * u + dy * back, right[1] + dy * u - dx * back, floor + up]
  const middle = i => (i + 0.5) * pitch
  const kinds = Array.from({ length: count }, (_, i) => paint(block, row, ...at(middle(i), 0, 0)))
  return { block, row, count, kinds, pitch, middle, edge: i => i * pitch, at, way: [-dy, dx] }
})).map((b, line) => ({ ...b, line }))

export function chairs(add) {
  for (const { count, at, edge, kinds } of benches) {
    const point = (i, d, h) => {
      const [x, y, z] = at(edge(i), d, h)
      return { x, y, z }
    }
    for (let i = 0, j; i < count; i = j) {
      j = i + 1
      while (j < count && kinds[i] === kinds[j]) j++
      add(kinds[i], [point(i, 0.09, 0.36), point(j, 0.09, 0.36), point(j, 0.22, 0.79), point(i, 0.22, 0.79)])
    }
  }
}
