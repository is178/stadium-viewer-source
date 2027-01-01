import { blocks, stadium } from './geometry.js'
import { onDeck } from './pen.js'

const { upper_back: R } = stadium.shell.rails, TERRACE = 50
export const listed = b => b.deck.name === 'balcony' ? [] : b.rows.filter(row => row < TERRACE)
export const runEdges = ({ left, right, pitch }) => [right - pitch / 2, left + pitch / 2]

export const backs = blocks.filter(b => b.tier === 3).flatMap(b => {
  const rows = listed(b), done = [], out = []
  for (const row of rows.toReversed()) {
    const line = b.lines.get(row), all = line.runs.map(runEdges), from = Math.min(...all.map(r => r[0])), to = Math.max(...all.map(r => r[1]))
    let free = [[from, to]]
    for (const [a, c] of done) free = free.flatMap(([p, q]) => [[p, Math.min(q, a)], [Math.max(p, c), q]].filter(([x, y]) => y - x > 0.3))
    for (const [p, q] of free) { out.push({ deck: b.deck, u: [p, q], s: line.at + R.behind, z: line.floor }); done.push([p, q]) }
  }
  return out
})

export const light = { rail_upper_back: 0xb9c6d0 }
export const clear = ['rail_upper_back']
export function build(add, fine) {
  if (!fine) return
  for (const { deck, u: [from, to], s, z } of backs) {
    const n = Math.max(1, Math.round((to - from) / R.wide)), at = i => from + (to - from) * i / n
    for (let i = 0; i < n; i++) onDeck(add, deck).band('rail_upper_back', [s, z + R.low], [s, z + R.high], at(i) + 0.02, at(i + 1) - 0.02)
  }
}
