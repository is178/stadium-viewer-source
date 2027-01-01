import { blocks, decks, stadium } from './geometry.js'
import { frontOf, onDeck, tread, walksOf } from './pen.js'

export const size = stadium.shell.rails
const hex = name => parseInt(size.colours[name].slice(1), 16)

export const runsOf = (deck, row) => blocks.filter(b => b.deck === deck && b.lines.has(row)).flatMap(b => b.lines.get(row).runs.map(({ left, right, pitch }) => [right - pitch / 2, left + pitch / 2])).sort((a, b) => a[0] - b[0])
export const seatsOf = (deck, row) => blocks.filter(b => b.deck === deck && b.lines.has(row)).flatMap(b => b.lines.get(row).runs.flatMap(({ first, count, left, step, pitch }) => Array.from({ length: count }, (_, i) => ({ number: first + i * step, u: left - i * pitch }))))
export function climb(deck, first, last) {
  const line = [], ways = walksOf(deck).map(w => w.after)
  for (let row = first; row <= last; row++) {
    const { front, back, floor } = tread(deck, row), end = row === last || ways.includes(row)
    if (row === first || ways.includes(row - 1) || end) line.push([front, floor])
    if (end) line.push([back, floor])
  }
  return line
}
export const mouths = (deck, open, above) => runsOf(deck, above).filter(([a, b]) => !runsOf(deck, open).some(([c, e]) => c < b && e > a))

const { back, glass, ss } = size
export const panes = { home: { deck: decks.terrace, s: frontOf('terrace_glass').s, ...glass.home }, visitor: { deck: decks.away, s: frontOf('away_glass').s, ...glass.visitor } }
export const backGates = mouths(decks.back, back.gate.rows[1], back.gate.back)

export const light = { rail_vis_panel: hex('white'), rail_home_panel: hex('white'), gate_ss_signs: hex('sign'), rail_back_gate_board: hex('yellow') }
export const clear = ['rail_vis_glass', 'rail_home_glass']
export function build(add, fine) {
  for (const [name, key] of [['rail_vis', 'visitor'], ['rail_home', 'home']]) {
    const { deck, s, top, u } = panes[key], { band } = onDeck(add, deck)
    for (const [a, b] of u) { band(`${name}_panel`, [s, 0.06], [s, glass.mid[0]], a, b); if (fine) band(`${name}_glass`, [s, glass.mid[1]], [s, top], a, b) }
  }
  for (const [a, b] of ss.signs.u) onDeck(add, decks.ss).band('gate_ss_signs', [ss.signs.s, ss.signs.red[0]], [ss.signs.s, ss.signs.red[1]], a, b)
  const { front, floor } = tread(decks.back, back.gate.back), foot = floor + back.gate.foot
  for (const [a, b] of backGates) { const mid = (a + b) / 2, half = back.gate.board.wide / 2; onDeck(add, decks.back).band('rail_back_gate_board', [front - 0.05, foot], [front - 0.05, foot + back.gate.board.tall], mid - half, mid + half) }
}
