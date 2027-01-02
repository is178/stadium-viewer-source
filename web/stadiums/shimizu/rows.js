import { blocks, stadium, toPitch } from './geometry.js'
import { hash } from '../../src/detail/random.js'

const { kinds, frontRows } = stadium.shell.chairs
const visitors = stadium.ticket_areas.items.find(area => area.name.startsWith('ビジター')).blocks
export function sideOf({ code, stand, tier }) {
  const away = visitors.includes(code), cheer = away || (stand === 'west' && tier === 2)
  return { team: away ? 'away' : 'home', cheer, fans: cheer ? 0.96 : stand === 'west' ? 0.82 : 0.64 }
}

function colour(block, row, r) {
  const { code, stand, tier } = block
  if (code === 'SSS') return 'seat_sss'
  if (stand === 'west' || stand === 'east') return tier === 1 ? 'seat_metal' : r < 0.72 ? 'seat_peach' : 'seat_blush'
  const low = block.label === 'A' || block.label === 'F' || (row > frontRows && (code === 'K' || code === 'N'))
  if (stand === 'main') return low ? 'seat_low' : 'seat_orange'
  if (r < 0.68) return low ? 'seat_low' : 'seat_orange'
  if (r < 0.85) return low ? 'seat_gold' : 'seat_yellow'
  return low ? 'seat_cream' : 'seat_white'
}

const batch = 32
export const benches = blocks.flatMap(block => block.rows.flatMap(row => {
  const { deck } = block, { runs, at: s, floor } = block.lines.get(row)
  function at(u, back, up) {
    const { x, y } = toPitch(deck, u, s + back)
    return [x, y, floor + up]
  }
  return runs.flatMap(({ count, right, pitch }) => Array.from({ length: Math.ceil(count / batch) }, (_, k) => {
    const middle = i => right + (k * batch + i) * pitch
    return { block, row, count: Math.min(batch, count - k * batch), pitch, at, way: [deck.c, deck.s], middle, edge: i => middle(i - 0.5) }
  }))
})).map((b, line) => ({ ...b, line, kinds: Array.from({ length: b.count }, (_, i) => colour(b.block, b.row, hash(line + 1, i + 1, 21))) }))

export const height = { fold: 0.79, low: 0.58, pan: 0.44, bench: 0.43, pad: 0.96 }
export function chairs(add) {
  for (const { count, at, kinds: list, edge } of benches) for (let i = 0, j; i < count; i = j) {
    for (j = i + 1; j < count && list[j] === list[i]; j++);
    const top = height[kinds[list[i]].form], point = (n, back, z) => {
      const [x, y, up] = at(edge(n), back, z)
      return { x, y, z: up }
    }
    add(list[i], [point(i, -0.21, 0.35), point(j, -0.21, 0.35), point(j, 0.15, top), point(i, 0.15, top)])
  }
}
