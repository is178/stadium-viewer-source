import { blocks, rows, line } from './geometry.js'

const segments = new Map()
const project = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const shapes = blocks.map(({ code, stand, tier }) => {
  const shift = tier === 1 ? [0, 0] : stand === 'main' ? [0, 11] : [stand === 'north' ? -9 : 9, 0]
  const onMap = ([x, y]) => [shift[0] - x, shift[1] - y]
  const band = rows(code).map(row => {
    const { right, left } = line(code, row), a = onMap(right), b = onMap(left)
    const x = b[0] - a[0], y = b[1] - a[1], length = Math.hypot(x, y)
    return { row, a, b, x, y, length }
  })
  segments.set(code, band)
  const edge = key => band.flatMap(s => [-0.395, 0.395].map(k => [s[key][0] + s.y * k / s.length, s[key][1] - s.x * k / s.length]))
  const centre = band[band.length >> 1]
  return { code, tier, line: [...edge('a'), ...edge('b').reverse()], middle: project(centre.a, centre.b, 0.5) }
})

function place({ block, row, t }) {
  const { a, b } = segments.get(block).find(s => s.row === row)
  return project(a, b, 0.03 + t * 0.94)
}

function at([x, y], loose) {
  let best, least = loose ? Infinity : 4
  for (const [block, band] of segments) for (const s of band) {
    const dx = x - s.a[0], dy = y - s.a[1]
    const f = Math.max(0, Math.min(1, (dx * s.x + dy * s.y) / (s.length * s.length)))
    const d = (dx - f * s.x) ** 2 + (dy - f * s.y) ** 2
    if (d < least) {
      least = d
      best = { block, row: s.row, t: Math.max(0, Math.min(1, (f - 0.03) / 0.94)) }
    }
  }
  return best ?? null
}

export const map = {
  size: [98, 81], shapes, place, at, text: 0,
  labels: [{ text: 'メイン', at: [0, 26] }, { text: 'バック', at: [0, -26] }, { text: '北', at: [-44, 0] }, { text: '南', at: [44, 0] }]
}
