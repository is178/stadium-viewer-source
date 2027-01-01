import { blocks, decks, stadium, toDeck, toPitch } from './geometry.js'
import { flat, mix } from '../../src/pen.js'

const { plain, letters, extra, kinds } = stadium.shell.chairs
const kindOf = (code, row, number) => letters.blocks[code]?.[letters.top - row]?.[number - 1] === '#' ? letters.kind : plain

// 椅子の並び。1つは、通路で切れる所までで、多くても 32 席。席は、座って右から数える。
//   edge(i) と middle(i) は、椅子の右の端と真ん中の u。at(u, s, z) は、席の印からの場所（[x, y, z]）。way は、座って前になる向き（[x, y]）。
//   ends は、この並びの右の端と左の端で、椅子の列が本当に切れるか（32 席で分けただけの所は偽）。
//   seatless は、番号が無くて選べない椅子（block は無い）。
const SIZE = 32
export const benches = []
function bench({ deck, s, floor, right, count, pitch, first, kind, ...rest }) {
  const { x, y } = toPitch(deck, 0, -1)
  for (let from = 0; from < count; from += SIZE) {
    const n = Math.min(SIZE, count - from), middle = i => right + (from + i) * pitch
    benches.push({ ...rest, line: benches.length, count: n, ends: [!from, from + n === count], pitch, seatNo: i => first == null ? 0 : first + count - 1 - from - i, middle, edge: i => middle(i - 0.5), at: (u, back, up) => flat({ ...toPitch(deck, u, s + back), z: floor + up }), way: [x, y], kinds: Array.from({ length: n }, (_, i) => kind(from + i)) })
  }
}
for (const block of blocks) for (const row of block.rows) {
  const { at: s, floor, runs } = block.lines.get(row)
  for (const { first, count, right, pitch } of runs) bench({ block, row, deck: block.deck, s, floor, right, count, pitch, first, kind: i => kindOf(block.code, row, first + count - 1 - i) })
}

function floorAt({ rows }, s) {
  const list = [...rows.values()], i = Math.max(1, list.findIndex(({ at }) => at >= s - 0.01)), [a, b] = [list[i - 1], list[i]]
  return mix(a.floor, b.floor, (s - a.at) / (b.at - a.at))
}
for (const { from, deck: name, kind } of extra) {
  const deck = decks[name], places = stadium.others[from].map(([x, y]) => toDeck(deck, { x, y })).filter(p => p.s > 0)
  for (const [s, list] of Map.groupBy(places, p => +p.s.toFixed(2))) {
    const across = list.map(p => p.u).sort((a, b) => a - b), step = Math.min(...across.slice(1).map((u, i) => u - across[i]))
    for (let i = 0, j; i < across.length; i = j) {
      for (j = i + 1; j < across.length && across[j] - across[j - 1] < step * 1.5; j++);
      bench({ seatless: true, deck, s, floor: floorAt(deck, s), right: across[i], count: j - i, pitch: j - i > 1 ? (across[j - 1] - across[i]) / (j - i - 1) : step, kind: () => kind })
    }
  }
}

// 1列ごとの帯。椅子は、座面の前から背もたれの上まで、1枚の斜めの面にする。
export function chairs(add) {
  for (const { count, kinds: list, edge, at } of benches) for (let i = 0, j; i < count; i = j) {
    for (j = i + 1; j < count && list[j] === list[i]; j++);
    const { high: [low, top], deep: [front, back] } = kinds[list[i]], spot = (u, s, z) => { const [x, y, up] = at(u, s, z); return { x, y, z: up } }
    add(list[i], [spot(edge(i), front, low), spot(edge(j), front, low), spot(edge(j), back, top), spot(edge(i), back, top)])
  }
}
