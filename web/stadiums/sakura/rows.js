import { blockOf, blocks, d, specialChair, stadium, toPitch } from './geometry.js'
import { flat } from '../../src/pen.js'

const { decks: usual, paint, kinds, extra } = stadium.shell.chairs
const painted = (deck, row, number) => { const p = paint[deck]; return p && (p.marks[p.rows[row]?.[number - 1]] ?? p.own) }
export const kindOf = (b, row, number) => specialChair(b.code, row, number) ?? painted(b.deck.name, row, number) ?? usual[b.deck.name]
// 椅子の背の上の端の、床からの高さ。
export const topOf = kind => { const { top } = kinds[kind]; return typeof top === 'string' ? d[top] : top }

// 椅子の並び。1つは、通路で切れる所までで、多くても 32 席（観客が座っている席の表が、1つに 32 席ぶん）。席は、座って右から数える。
//   edge(i) と middle(i) は、椅子の右の端と真ん中の u。at(u, s, z) は、席の印からの場所（[x, y, z]）。way は、座って前になる向き（[x, y]）。
//   order(i) は、通路で切れる所の右の端から何番目か、size は、そこの椅子の数。seatless は、番号が無くて選べない椅子（block は無い）。
const SIZE = 32
export const benches = []
function bench({ deck, s, floor, right, count, pitch, kind, ...rest }) {
  const { x, y } = toPitch(deck, 0, -1)
  for (let from = 0; from < count; from += SIZE) {
    const n = Math.min(SIZE, count - from), middle = i => right + (from + i) * pitch
    benches.push({ ...rest, line: benches.length, count: n, size: count, order: i => from + i, pitch, middle, edge: i => middle(i - 0.5), at: (u, back, up) => flat({ ...toPitch(deck, u, s + back), z: floor + up }), way: [x, y], kinds: Array.from({ length: n }, (_, i) => kind(from + i)) })
  }
}
for (const block of blocks) for (const row of block.rows) {
  const { at: s, floor, runs } = block.lines.get(row), { deck } = block
  for (const { first, count, right, pitch } of runs) bench({ block, row, deck, s, floor, right, count, pitch, kind: i => kindOf(block, row, first + (count - 1 - i) * deck.way) })
}
for (const { kind, over, behind, up, sets, step, count, pitch } of extra) for (const b of over.map(blockOf)) {
  const last = b.lines.get(b.rows.at(-1)), middle = (b.right + b.left) / 2
  for (let k = 0; k < sets; k++) bench({ seatless: true, deck: b.deck, s: last.at + behind, floor: last.floor + up, right: middle + (k - (sets - 1) / 2) * step - (count - 1) / 2 * pitch, count, pitch, kind: () => kind })
}

const FRONT = -0.1
export function chairs(add) {
  for (const { count, kinds: list, edge, at } of benches) for (let i = 0, j; i < count; i = j) {
    for (j = i + 1; j < count && list[j] === list[i]; j++);
    const low = kinds[list[i]].seat, top = topOf(list[i]), spot = (u, s, z) => { const [x, y, up] = at(u, s, z); return { x, y, z: up } }
    add(list[i], [spot(edge(i), FRONT, low), spot(edge(j), FRONT, low), spot(edge(j), d.eye_from_back, top), spot(edge(i), d.eye_from_back, top)])
  }
}
