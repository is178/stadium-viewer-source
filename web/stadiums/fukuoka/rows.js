import { blocks, stadium, spot } from './geometry.js'
import { flat } from '../../src/pen.js'

const { kinds, letters } = stadium.shell.chairs

// バックの前14列。7席ずつ3区画で1文字。行は下から、横はメインから見て左から。
function gold(index, row, i) {
  const panel = index - letters.start
  if (panel < 0 || row > letters.height) return false
  const letter = letters.text[Math.floor(panel / letters.across)]
  const x = panel % letters.across * 8 + i * 7 / 6, y = row - 1, side = Math.min(x, 23 - x)
  if (side < 1) return false
  if (letter === 'F') return x <= 6 || y >= 11 || (y === 6 || y === 7) && x < 19
  if (letter === 'U' || letter === 'O') {
    const bend = letter === 'O' ? Math.min(y, 13 - y) : y
    return bend < 2 ? side >= (bend ? 2 : 5) : bend === 2 ? side <= 8 : side <= 6
  }
  if (letter === 'K') return x <= 6 || Math.abs(x - 6 - Math.abs(y - 6.5) * 1.95) <= 3.2
  if (letter === 'A') return Math.abs(side - (3.1 + y * 0.55)) <= 3 || (y === 3 || y === 4) && side > 4
  return false
}

function kind(b, row, index, i) {
  if (b.group === 'end') return 'stool'
  if (b.group === 'centre' && row > stadium.plan.centre.cross) return 'vip'
  return b.group === 'back' && gold(index, row, i) ? 'gold' : 'blue'
}

export const benches = blocks.flatMap(b => b.rows.flatMap(row => {
  const { at: s, floor, runs } = b.lines.get(row)
  return runs.map(({ index, first, right, count, pitch }) => {
    const middle = i => right + i * pitch
    return {
      block: b, row, first, count, pitch, s, floor, middle, edge: i => middle(i - 0.5),
      at: (u, off, up) => flat(spot(b.deck, u, s + off, floor + up)), way: [-b.deck.y, b.deck.x],
      kinds: Array.from({ length: count }, (_, i) => kind(b, row, index, i))
    }
  })
})).map((bench, line) => ({ ...bench, line }))

export function chairs(add) {
  for (const { block: { deck }, count, s, floor, edge, kinds: list } of benches) {
    const at = (i, back, up) => spot(deck, edge(i), s + back, floor + up)
    for (let i = 0, j; i < count; i = j) {
      for (j = i + 1; j < count && list[j] === list[i]; j++);
      const name = list[i], top = kinds[name].height, low = name === 'stool' ? top : 0.39
      add(name, [at(i, -0.18, low), at(j, -0.18, low), at(j, 0.22, top), at(i, 0.22, top)])
    }
  }
}
