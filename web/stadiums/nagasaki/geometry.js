import data from '../../../data/nagasaki.json' with { type: 'json' }
export { data }

export const name = data.names.official, sections = data.sections
export const stands = { main: 'メイン', back: 'バック', north: '北サイド', south: '南サイド' }
export const blocks = []
const table = new Map()
const pitch = data.dims.seat_pitch.value
const interpolate = (a, b, t) => a + (b - a) * t
const along = (a, b, t) => a.map((v, i) => interpolate(v, b[i], t))
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

export function section(stand, tier, row) {
  const s = sections[stand][tier - 1]
  const rear = s.rear ? Math.max(0, row - s.rear.after) * (s.rear.rise - s.rise) : 0
  const step = s.aisle && row > s.aisle.after ? s.aisle : { depth: 0, rise: 0 }
  return {
    depth: s.first + (row - 1) * s.tread + step.depth,
    floor: s.floor + (row - 1) * s.rise + rear + step.rise
  }
}

function block(number, stand, tier, make) {
  const code = String(number), lines = new Map()
  for (let row = 1; row <= sections[stand][tier - 1].last; row++) {
    const { depth, floor } = section(stand, tier, row)
    const span = make(row, depth)
    if (!span) continue
    const [left, right, count = Math.round(distance(left, right) / pitch)] = span
    lines.set(row, { left, right, count, floor })
  }
  table.set(code, lines)
  blocks.push({ code, slug: code, name: code + 'ブロック', stand, tier })
}

const mainEnd = row => 53.7 + (row - 1) * 0.32
for (let i = -6; i <= 6; i++) {
  const k = Math.abs(i), sign = Math.sign(i)
  block(109 + i, 'main', 1, (row, d) => {
    if (k <= 1 && row < 10) return
    if (!k) return [[4.8, -d], [-4.8, -d], 16]
    const inner = [0, 6.1, row < 10 ? 17.3 : 14.8, 23.55, 31.45, 40, 49.6][k]
    const outer = k === 6 ? mainEnd(row) : [0, 13.3, 22.35, 30.55, 39.2, 48.9][k]
    const count = [0, 14, row < 10 ? 10 : 14, 14, 15, 17][k]
    return [[i < 0 ? outer : -inner, -d], [i < 0 ? inner : -outer, -d], count]
  })
  block(135 + i, 'back', 1, (row, d) => {
    if (k <= 3 && row > 18 || k <= 1 && row >= 10 && row <= 15) return
    const centre = i * 8.96, half = k < 3 ? 3.96 : 4.12
    if (k !== 6) return [[centre - half, d], [centre + half, d], k <= 2 ? 15 : 16]
    const edge = 52.8 + (row - 1) * 0.36
    return [[sign < 0 ? -edge : 49.9, d], [sign < 0 ? -49.9 : edge, d]]
  })
}

for (const side of [1, -1]) {
  const stand = side > 0 ? 'north' : 'south'
  for (let j = 0; j < 10; j++) {
    block(side > 0 ? 152 - j : 118 + j, stand, 1, (row, d) => {
      if (j === 0 && row < 18 || j === 1 && row < 3 || j === 2 && row < 4) return
      const centre = (j - 4.5) * 8.7
      const low = j === 1 && row < 18 ? -31 : centre - 3.65
      const high = j === 9 ? Math.min(42.8, 36.5 + (row - 1) * 0.35) : centre + 3.65
      return [[side * d, side > 0 ? high : low], [side * d, side > 0 ? low : high]]
    })
  }
  for (let j = 0; j < 11; j++) {
    block(side > 0 ? 338 - j : 317 + j, stand, 2, (row, d) => {
      const centre = (j - 5) * 8.7
      const edge = j === 0 || j === 10
      const opening = row === 4 && j % 2 === 1
      const half = edge ? Math.min(3, 1.8 + 0.13 * row) : opening ? 2.15 : row >= 12 ? 2.8 : row >= 8 ? 3.35 : 3.9
      return [[side * d, centre + side * half], [side * d, centre - side * half]]
    })
  }
  for (const half of [0, 1]) {
    block(side > 0 ? 102 - half : 116 + half, 'main', 1, (row, d) => {
      if (half && row < 10) return
      const a = [side * (mainEnd(row) + 0.55), -d]
      const b = [side * (57.2 + (row - 1) * 0.65), -35.2 - (row - 1) * 0.47]
      const middle = row < 10 ? 1 : 0.64
      const from = along(a, b, half ? middle + 0.02 : 0)
      const to = along(a, b, half ? 1 : middle - 0.02)
      return side > 0 ? [to, from] : [from, to]
    })
  }
  block(side > 0 ? 142 : 128, 'back', 1, (row, d) => {
    if (row < 12) return
    const a = [side * (53.5 + (row - 1) * 0.36), d]
    const b = [side * (57.2 + (row - 1) * 0.65), 39.4 + (row - 1) * 0.45]
    return side > 0 ? [a, b] : [b, a]
  })
}

for (let i = -7; i <= 7; i++) {
  const k = Math.abs(i)
  block(308 + i, 'main', 2, (row, d) => {
    if (row <= 3) {
      if (i === -7) return
      const x = (0.5 - i) * 9.55
      if (i === -6) return [[62.25, -d], [x - 4.35, -d], 8]
      return [[x + 4.35, -d], [x - 4.35, -d], 15]
    }
    if (row > [8, 8, 10, 12, 12, 12, 12, 14][k]) return
    const x = -i * 8.7, half = k === 7 ? Math.min(3.8, 2.8 + (row - 4) * 0.16) : 3.92
    if (i === -7 && row < 10) {
      const edge = 59.75 + (row - 4) * 0.74
      return [[edge, -d], [x - half, -d]]
    }
    return [[x + half, -d], [x - half, -d], Math.round(2 * half / 0.57)]
  })
}
block(316, 'main', 2, (row, d) => {
  if (row > 4) return
  const offset = d - section('main', 2, 1).depth
  return [[-67.3 - offset * 0.71, -54 - offset * 0.71], [-72.2 - offset * 0.71, -49.1 - offset * 0.71]]
})

blocks.sort((a, b) => a.code.localeCompare(b.code))
export const rows = code => [...table.get(code).keys()]
export const line = (code, row) => table.get(code).get(row)
export function width(code, row) {
  const { left, right } = line(code, row) ?? line(code, rows(code).reduce((a, b) => Math.abs(row - a) <= Math.abs(row - b) ? a : b))
  return distance(left, right)
}
export function eye({ block, row, t }) {
  const { left, right, count, floor } = line(block, row)
  const [x, y] = along(right, left, (Math.min(Math.floor(t * count), count - 1) + 0.5) / count)
  return { x, y, z: floor + data.dims.eye_height_seated.value }
}
export function beside(code, way) {
  const i = blocks.findIndex(b => b.code === code), next = blocks[i - way]
  return next && next.stand === blocks[i].stand && next.tier === blocks[i].tier ? next.code : null
}

export const decks = { lower: Object.fromEntries(Object.keys(stands).map(stand => [stand, section(stand, 1, 1).depth])) }
export function toDeck(first, { x, y }) {
  const d = [x - first.north, -x - first.south, y - first.back, -y - first.main]
  return { s: Math.max(...d) }
}
