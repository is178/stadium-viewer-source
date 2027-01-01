import { blocks, standing, stadium, toPitch } from './geometry.js'
import { flat } from '../../src/pen.js'

const { decks: usual, special, letters, kinds, reach } = stadium.shell.chairs
const between = (row, [from, to]) => row >= from && row <= to
export function kindOf({ deck: { name } }, row, number) {
  if (name === letters.deck && letters.rows[row]?.[letters.from - number] === '#') return letters.kind
  return special.find(s => s.deck === name && between(row, s.rows))?.kind ?? usual[name]
}

// 椅子の並び。立見は、1人分の場所の並び。1つは、通路で切れる所までで、多くても 32 席。席は、座って右から数える。
//   edge(i) と middle(i) は、椅子の右の端と真ん中の u。at(u, s, z) は、席の印からの場所（[x, y, z]）。way は、座って前になる向き（[x, y]）。order(i) は、通路で切れる所の右の端から何番目か。
const SIZE = 32
export const benches = []
for (const block of blocks) for (const row of block.rows) {
  const { deck } = block, { at: s, floor, runs } = block.lines.get(row), { x, y } = toPitch(deck, 0, -1)
  for (const { first, step, count, right, pitch } of runs) for (let from = 0; from < count; from += SIZE) {
    const n = Math.min(SIZE, count - from), middle = i => right + (from + i) * pitch
    const number = i => first + (count - 1 - from - i) * step
    benches.push({
      block, row, line: benches.length, count: n, pitch, number, order: i => from + i, middle, edge: i => middle(i - 0.5), way: [x, y], upright: standing(block),
      at: (u, back, up) => flat({ ...toPitch(deck, u, s + back), z: floor + up }), kinds: Array.from({ length: n }, (_, i) => kindOf(block, row, number(i)))
    })
  }
}

const FRONT = -0.05
export function chairs(add) {
  for (const { upright, count, kinds: list, edge, at } of benches) if (!upright) for (let i = 0, j; i < count; i = j) {
    for (j = i + 1; j < count && list[j] === list[i]; j++);
    const { seat, top } = kinds[list[i]], corner = (u, s, z) => { const [x, y, up] = at(u, s, z); return { x, y, z: up } }
    add(list[i], [corner(edge(i), FRONT, seat), corner(edge(j), FRONT, seat), corner(edge(j), reach, top), corner(edge(i), reach, top)])
  }
}
