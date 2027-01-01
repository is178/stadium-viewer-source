import { blocks, specialChair, stadium, toPitch } from './geometry.js'
import { boxDesks } from './rooms.js'
import { flat } from '../../src/pen.js'

const { frames, kinds } = stadium.shell.chairs

const within = (v, [from, to]) => v >= from && v <= to, aisle = jump => jump > 4 && jump !== 9
export const sideSeats = new Map(blocks.map(b => {
  const all = [...new Set([...b.lines.values()].flatMap(({ runs }) => runs.flatMap(({ first, count }) => Array.from({ length: count }, (_, i) => first + i))))].sort((p, q) => p - q), ends = frames[b.stand.split('_')[0]]?.sides ?? 0
  const groups = all.reduce((list, n, i) => { if (!i || aisle(n - all[i - 1])) list.push([]); list.at(-1).push(n); return list }, []); return [b, new Set(groups.flatMap(g => [...g.slice(0, ends), ...g.slice(-ends)]))]
}))
const BENCH = 'seat_box_bench', DESK_ROW = { E2: 22, E3: 42 }, level = b => b.code.split('-')[0], benched = new Set(boxDesks.map(({ key, u }) => `${key} ${u.toFixed(2)}`))
const isDesk = (b, run) => run.count === 4 && benched.has(`${level(b)} ${((run.left + run.right) / 2).toFixed(2)}`), desked = new Set(blocks.filter(b => b.lines.get(DESK_ROW[level(b)])?.runs.some(run => isDesk(b, run))))
function plainKind(b, row, number) {
  const { bands, upper, ...frame } = frames[b.stand.split('_')[0]], { edge, inner } = upper && row >= upper.from ? upper : frame, band = bands.find(range => within(row, range)), rows = b.rows.filter(r => within(r, band)), at = rows.indexOf(row), [, , front, back] = band
  return at < front && !(desked.has(b) && within(DESK_ROW[level(b)], band)) || at >= rows.length - back || sideSeats.get(b).has(number) ? edge : inner
}
const kindOf = (b, row, run, number) => row === DESK_ROW[level(b)] && isDesk(b, run) ? BENCH : specialChair(b.code, row, number) ?? plainKind(b, row, number)

// 椅子の並び。1つは、通路で切れる所までで、多くても 32 席（観客が座っている席の表が、1つに 32 席ぶん）。席は、座って右から数える。
//   edge(i) と middle(i) は、椅子の右の端と真ん中の u。at(u, s, z) は、席の印からの場所（[x, y, z]）。way は、座って前になる向き（[x, y]）。number(i) は、run の中の席の番号、size は通路で切れる所の椅子の数。
const SIZE = 32
export const benches = blocks.flatMap(b => b.rows.flatMap(row => {
  const { at: s, floor, runs } = b.lines.get(row), ahead = toPitch(b.deck, 0, -1)
  return runs.flatMap(run => Array.from({ length: Math.ceil(run.count / SIZE) }, (_, k) => {
    const { first, count, right, pitch } = run, n = Math.min(SIZE, count - k * SIZE), middle = i => right + (k * SIZE + i) * pitch, number = i => first + count - 1 - k * SIZE - i
    return { block: b, row, count: n, size: count, order: i => k * SIZE + i, pitch, middle, number, edge: i => middle(i - 0.5), at: (u, back, up) => flat({ ...toPitch(b.deck, u, s + back), z: floor + up }), way: [ahead.x, ahead.y], kinds: Array.from({ length: n }, (_, i) => kindOf(b, row, run, number(i))) }
  }))
})).map((bench, line) => ({ ...bench, line }))

export function chairs(add) {
  for (const { count, kinds: list, edge, at } of benches) for (let i = 0, j; i < count; i = j) {
    for (j = i + 1; j < count && list[j] === list[i]; j++);
    if (!kinds[list[i]]) continue
    const [low, top] = kinds[list[i]].high, spot = (u, s, z) => { const [x, y, up] = at(u, s, z); return { x, y, z: up } }
    add(list[i], [spot(edge(i), -0.12, low), spot(edge(j), -0.12, low), spot(edge(j), 0.14, top), spot(edge(i), 0.14, top)])
  }
}
