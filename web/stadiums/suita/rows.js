import { blocks, cornerWall, d, decks, specialChair, stadium } from './geometry.js'
import { onDeck, point } from './pen.js'
import { pressRows } from './rooms.js'

const { chairs: spec, rooms } = stadium.shell
export const seatKinds = spec.kinds
export const benches = []

function run(deck, row, { at: depth, floor }, right, count, pitch, kind, block, first) {
  const at = (u, back, up) => point(deck, u, depth + back, floor + up)
  for (let start = 0; start < count; start += 32) {
    const n = Math.min(32, count - start), middle = i => right + (start + i) * pitch
    const kinds = Array.from({ length: n }, (_, i) => {
      if (kind === 'seat_vip_center' && (row > 1 || !spec.centre.includes(Math.round((Math.abs(middle(i)) - 1) / pitch)))) return 'seat_table'
      if (kind === 'seat_vc_pair' && (row + i) % 2 === 0) return 'seat_vip'
      return kind
    })
    benches.push({ block, deck, row, depth, floor, line: benches.length, count: n, pitch, seatNo: i => first == null ? 0 : first + count - 1 - start - i, middle, edge: i => middle(i - .5), at, way: [deck.c, deck.s], kinds })
  }
}

for (const block of blocks) for (const [row, line] of block.lines) {
  const kind = specialChair(block.code, row) ?? 'seat_shell'
  for (const { count, pitch, right, first } of line.runs.toReversed()) run(block.deck, row, line, right, count, pitch, kind, block, first)
}

function fill(deck, row, line, a, b, pitch, kind) {
  const n = Math.floor((b - a + 1e-5) / pitch)
  if (n > 0) run(deck, row, line, (a + b - (n - 1) * pitch) / 2, n, pitch, kind)
}

for (const [side, aisles] of [['south', 4], ['north', 5]]) {
  const deck = decks[side + '_upper']
  for (const row of [1, 2, 3]) {
    const line = deck.rows.get(row)
    const end = Math.SQRT2 * cornerWall(3) - deck.edge + (Math.SQRT2 - 1) * (line.front - deck.edge) - d.aisle / 2
    for (let i = 0; i <= aisles; i++) {
      const a = i ? i * d.bay + d.aisle / 2 : rooms.press.mediaHalf[side]
      const b = i < aisles ? (i + 1) * d.bay - d.aisle / 2 : end
      for (const [left, right] of [[a, b], [-b, -a]]) fill(deck, row, line, left, right, d.chair_width, 'seat_shell')
    }
  }
}
for (const [i, { a, b, t, z }] of pressRows.entries()) {
  fill(decks.main_upper, i + 1, { at: t - d.riser_behind, floor: z }, a, b, spec.pressPitch, 'seat_press')
}

export function chairs(add) {
  for (const { deck, depth, floor, count, kinds, edge } of benches) {
    const pen = onDeck(add, deck)
    for (let i = 0, j; i < count; i = j) {
      const kind = kinds[i]
      for (j = i + 1; j < count && kinds[j] === kind; j++);
      if (kind === 'seat_wheel') continue
      pen.band(kind, [depth - .09, floor + .28], [depth + .15, floor + seatKinds[kind].height], edge(i), edge(j))
    }
  }
}
