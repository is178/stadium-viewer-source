import { alongRing, bearingOf, decks, rowDistance, rowFloor } from './geometry.js'
import { chairKind } from './seats.js'

const SIZE = 32
export const benches = []
for (const [deck, rows] of Object.entries(decks)) for (const [row, runs] of rows) {
  const s = rowDistance(deck, row), z = rowFloor(deck, row)
  for (const { first, count, from, chair } of runs) {
    const start = alongRing(from, s)
    for (let i = 0; i < count; i += SIZE) {
      const n = Math.min(SIZE, count - i), spot = k => bearingOf(start + (i + k) * chair, s)
      benches.push({ deck, row, s, z, line: benches.length, count: n, chair, kinds: Array.from({ length: n }, (_, k) => chairKind({ deck, row, number: first + i + k })), edge: k => spot(k - 0.5), middle: spot })
    }
  }
}
