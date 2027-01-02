import { blocks, d, toDeck } from './geometry.js'

export const benches = []
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
for (const { stand, lines } of blocks) for (const [row, seats] of lines) {
  for (let start = 0, end; start < seats.length; start = end) {
    end = start + 1
    while (end < seats.length && end - start < 28 && distance(seats[end], seats[end - 1]) < .7) end++
    const group = seats.slice(start, end), count = group.length
    const pitch = count > 1 ? distance(group[0], group[1]) : .46
    const angle = p => {
      if (stand === 'pitch') return Math.PI
      const u = toDeck(null, p).u, [turn] = d[stand + '_wings']
      const a = Math.sign(u) * Math.max(0, Math.abs(u) - turn) / 75
      return stand === 'main' ? a : Math.PI - a
    }
    function at(i, back, z) {
      const j = Math.max(0, Math.min(count - 1, Math.round(i))), p = group[j]
      const a = angle(p), x = (i - j) * pitch
      return [p.x + x * Math.cos(a) + back * Math.sin(a), p.y + x * Math.sin(a) - back * Math.cos(a), p.floor + z]
    }
    benches.push({ group, row, stand, count, pitch, line: benches.length, kinds: group.map(() => stand), edge: i => i - .5, at, angle })
  }
}

export const palette = { chair_main: 0x21534a, chair_back: 0x387967, chair_pitch: 0x39454c }
const pan = { from: [-.065, .45], to: [.325, .45], flat: true, half: [.20, .20] }
const back = { from: [.325, .45], to: [.37, .79], round: .23, half: [.2, .195] }
export const looks = Object.fromEntries(['main', 'back', 'pitch'].map(k => [k, {
  colour: palette['chair_' + k], sheets: k === 'back' ? [pan] : [pan, back]
}]))
export function buildChairs(add) {
  for (const { stand, count, at, pitch } of benches) for (let i = 0; i < count; i++) {
    const point = (side, pos) => {
      const [x, y, z] = at(i + side * .20 / pitch, ...pos)
      return { x, y, z }
    }
    for (const { from, to } of looks[stand].sheets) add('chair_' + stand, [point(-1, from), point(1, from), point(1, to), point(-1, to)])
  }
}
