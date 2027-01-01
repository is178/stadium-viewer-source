import { blocks, onPitch, ringOf, rowFloor, stadium } from './geometry.js'
import { deckOf, lengthTo, mix, spot } from './pen.js'

const { paint, letters, extra, kinds } = stadium.shell.chairs, within = (list, v) => !list || list.some(([a, b]) => v >= a && v <= b)
const kindOf = (stand, part, row, number) => letters.stands.includes(stand) && within(letters.rows[row] ?? [], number) ? 'seat_letters'
  : paint.find(rule => rule.stands.includes(stand) && (!rule.decks || rule.decks.includes(part)) && within(rule.numbers, number)).kind

const SIZE = 32, SHORT = 4
// 椅子の並び。1つは、通路で切れる所までで、多くても 32 席（観客が座っている席の表が、1つに 32 席ぶん）。
//   edge(i) と middle(i) は、椅子の右の端と真ん中の、列の右の端から数えた番号（小数）。at(番号, s, z) は、席の印からの場所 [x, y, z]。
//   seatless は、席の表に無くて選べない席（記者席、貴賓席、スーパールームの前、付き添いの席）。
export const benches = []
function bench({ place, count, curved, z, kinds, ...rest }) {
  const size = curved ? SHORT : SIZE, at = (i, back, up) => { const { x, y } = place(i, back); return [x, y, z + up] }
  for (let from = 0; from < count; from += size) benches.push({ ...rest, z, at, line: benches.length, count: Math.min(size, count - from), kinds: kinds.slice(from, from + size), edge: i => from + i - 0.5, middle: i => from + i })
}
for (const block of blocks) for (const row of block.rows) for (const run of block.lines.get(row)) {
  const { stand, tier } = block, part = block.partOf(row), ring = ringOf(stand, part)
  const place = (i, back) => { const [u, v] = run.seat(i), [a, b] = run.seat(i - 0.5), [c, e] = run.seat(i + 0.5), k = back / Math.hypot(c - a, e - b); return onPitch(stand, [u + (e - b) * k, v - (c - a) * k]) }
  bench({ stand, tier, row, code: block.code, place, count: run.count, pitch: run.chair, curved: ring.bend && Math.max(Math.abs(run.right), Math.abs(run.left)) > ring.centre[0], z: rowFloor(block, row), kinds: Array.from({ length: run.count }, (_, i) => kindOf(stand, part, row, run.high - i)) })
}
for (const { kind, stand, part, behind, above = 0, rows, runs } of extra) for (const [row, z] of rows) for (const [right, left, count] of runs) {
  const deck = deckOf(stand, part), { at } = deck.line(row), { floor } = deck.line(behind ?? row), place = (i, back) => spot(deck, mix(right, left, (i + 0.5) / count), at + back, 0)
  bench({ stand, tier: +part[0], row, seatless: true, place, count, pitch: (lengthTo(deck, left, at) - lengthTo(deck, right, at)) / count, z: z ?? floor + above, kinds: Array(count).fill(kind) })
}

export function chairs(add) {
  for (const { count, kinds: list, edge, at } of benches) for (let i = 0, j; i < count; i = j) {
    for (j = i + 1; j < count && list[j] === list[i]; j++);
    const { high: [low, top], deep: [front, back] } = kinds[list[i]], spot = (i, s, z) => { const [x, y, up] = at(i, s, z); return { x, y, z: up } }
    add(list[i], [spot(edge(i), front, low), spot(edge(j), front, low), spot(edge(j), back, top), spot(edge(i), back, top)])
  }
}
