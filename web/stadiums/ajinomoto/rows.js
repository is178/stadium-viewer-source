import { alongAt, blocks, chairFar, floorOf, metresAt, rowFloor, stadium } from './geometry.js'
import { point, sAt } from './pen.js'

// 椅子の種類は KINDS のキーで区別する。例えば press_seats は、出典表（sources/values.tsv）の /parts/press_seats に対応する。colour は軽い3Dと遠い椅子の色、seat と back は、席の印から後ろへの長さと床からの高さで、座面の前の縁と、背もたれの上の縁。lit は、色を読んだ写真の場所に届いていた光（無い物は 1.4）。
export const KINDS = {
  lower_seats: { colour: 0xc4c2c4, seat: [-0.2, 0.465], back: [0.2, 0.82] },
  upper_seats: { colour: 0xc4c2bd, seat: [-0.2, 0.6], back: [0.2, 0.96] },
  press_seats: { colour: 0xc2c2cc, lit: 1.2, seat: [-0.2, 0.44], back: [0.2, 0.82] },
  purple_seats: { colour: 0x5f4a8f, lit: 0.74, seat: [-0.22, 0.46], back: [0.24, 0.95] },
  pair_seats: { colour: 0x5f4a8f, lit: 1.04, seat: [-0.22, 0.46], back: [0.24, 0.95] },
  box_seats: { colour: 0x5f4a8f, lit: 2.2, seat: [-0.22, 0.46], back: [0.24, 0.95] }
}

const SIZE = 32, { desks, purple, pairs, boxes, far: middleFar } = stadium.centre
// 椅子の並び。32席までに区切る。番号 i は、座って右の端からで、edge(i) は席と席の境目、middle(i) は席の真ん中。at(番号, 後ろへ, 床から上へ) は場所。ends は、通路に面した端の番号。gloom は、椅子の下の暗がりが見える所。whole は並びの端から端まで（すぐ前に席の列が無い列と、上層の5列）、ends は通路のわきだけ、none は無し（メインの中央の席の、まとまりのいちばん前の列）。
export const benches = []
const sit = stadium.seats.chair
function put(kind, { tier, stand, row, far, z, code, gloom = 'ends' }, from, count, chair) {
  const [behind, low] = tier === 1 && code ? [sit.back, sit.low[stand]] : [0, 0]
  for (let first = 0; first < count; first += SIZE) {
    const n = Math.min(SIZE, count - first), at = (i, back, up) => point(alongAt(from + (first + i) * chair, far), far + back + behind, z + up - low)
    benches.push({ tier, stand, row, code, gloom, line: benches.length, z, count: n, pitch: chair, kinds: Array(n).fill(kind), ends: [...first ? [] : [-0.44], ...first + n < count ? [] : [n - 0.56]], at, edge: i => i - 0.5, middle: i => i })
  }
}
for (const b of blocks) for (const [row, runs] of b.lines) for (const { far, from, count, chair } of runs) put(b.tier === 1 ? 'lower_seats' : 'upper_seats', { tier: b.tier, stand: b.stand, row, far, z: rowFloor(b, row), code: b.code, gloom: !b.lines.has(row - 1) || b.tier === 2 && row === 5 ? 'whole' : 'ends' }, from - (count - 1) * chair, count, chair)

for (const [kind, list, seats] of [['press_seats', desks, () => 3], ['purple_seats', purple, wide => Math.round(wide / 0.5)], ['pair_seats', pairs, () => 2]]) for (const [x0, x1, from, to] of list) for (let k = from; k <= to; k++) {
  const far = chairFar(1, k), [a, b] = [x0, x1].map(x => metresAt(sAt(x, middleFar), far)), n = seats(x1 - x0), chair = (b - a) / n
  put(kind, { tier: 1, stand: 'main', row: k - 1, far, z: floorOf(1, k), gloom: k === from ? 'none' : 'ends' }, a + chair / 2, n, chair)
}
for (const [x0, x1] of boxes) { const far = 23.1, [a, b] = [x0, x1].map(x => metresAt(sAt(x, far), far)), n = Math.round((b - a) / 0.5); put('box_seats', { tier: 1, stand: 'main', row: 25, far, z: 10.55 }, a + 0.25, n, (b - a) / n) }

// 椅子の面。座面の前から背の上までの、ななめの板1枚。join 脚までを1枚につなげる。
export function chairs(add, join = 1) {
  const half = join > 1 ? 0.5 : 0.45
  for (const { count, kinds, at } of benches) for (let first = 0; first < count; first += join) {
    const last = Math.min(count, first + join) - 1, { seat, back } = KINDS[kinds[first]], spot = (i, [far, z]) => { const [x, y, up] = at(i, far, z); return { x, y, z: up } }
    add(kinds[first], [spot(first - half, seat), spot(last + half, seat), spot(last + half, back), spot(first - half, back)])
  }
}
