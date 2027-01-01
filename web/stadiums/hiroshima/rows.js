import { blocks, specialChair, stadium, toPitch } from './geometry.js'
import { flat, mix } from '../../src/pen.js'

const { mix: mixes, kinds } = stadium.shell.chairs, southRear = 26, rad = Math.PI / 180
const roll = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v) }

function shares(table, row) {
  const i = table.findIndex(([at]) => at >= row); if (i < 1) return table.at(i).slice(1)
  const [[from, ...a], [to, ...b]] = [table[i - 1], table[i]]; return a.map((v, k) => mix(v, b[k], (row - from) / (to - from)))
}
const mixOf = ({ stand, tier }, row) => tier === 2 ? 'terrace' : tier === 3 ? 'upper' : stand === 'south' && row >= southRear ? 'south' : stand === 'south' || stand === 'north' ? 'ends' : 'lower'
export function plainKind(b, row, u) {
  const [blue, grey] = shares(mixes[mixOf(b, row)], row), r = roll(Math.round((u - b.right) * 2) + 1, row + b.tier * 127)
  return r < blue ? 'seat_blue' : r < blue + grey ? 'seat_grey' : 'seat_purple'
}

// 机やソファを囲む席の組。u と s は組の原点（shell.tables.sets の置き方の原点）、turn は何組めか。
export const sets = blocks.flatMap(b => Object.entries(stadium.shell.tables.sets).filter(([, set]) => set.blocks.includes(b.code)).flatMap(([name, { rows: [from, to], ...set }]) => {
  const seats = b.rows.filter(row => row >= from && row <= to).flatMap(row => { const { runs } = b.lines.get(row); return runs.map(run => ({ row, run, turn: runs.filter(r => r.first === run.first).indexOf(run) })) })
  return [...Map.groupBy(seats, seat => seat.turn)].map(([turn, list]) => {
    const across = list.map(({ run }) => run.left), first = b.lines.get(list[0].row)
    return { name, set, block: b, turn, u: (Math.min(...across) + Math.max(...across)) / 2, s: first.at, z: first.floor, runs: new Set(list.map(({ run }) => run)) }
  })
}))
const setOf = new Map(sets.flatMap(set => [...set.runs].map(run => [run, set])))

// 椅子の並び。1つは、通路で切れる所までで、多くても 32 席（観客が座っている席の表が、1つに 32 席ぶん）。席は、座って右から数える。
//   edge(i) と middle(i) は、椅子の右の端と真ん中の u。at(u, s, z) は、席の印からの場所（[x, y, z]）。way は、座って前になる向き（[x, y]）。
const SIZE = 32
export const benches = blocks.flatMap(b => b.rows.flatMap(row => {
  const { at: s, floor, runs } = b.lines.get(row)
  return runs.flatMap(run => Array.from({ length: Math.ceil(run.count / SIZE) }, (_, k) => {
    const { first, count, right } = run, group = setOf.get(run), pitch = group?.set.wide ?? run.pitch, from = right + k * SIZE * pitch, n = Math.min(SIZE, count - k * SIZE), middle = i => from + i * pitch
    const [left, back, turn] = group?.set.seats[first] ?? [from - (group?.u ?? 0), 0, 0], [u0, s0] = group ? [group.u + left, group.s + back] : [from, s], [c, d] = [Math.cos(turn * rad), Math.sin(turn * rad)], ahead = toPitch(b.deck, d, -c)
    const kind = i => group?.set.kinds?.[group.turn % 2] ?? specialChair(b.code, row, first + count - 1 - k * SIZE - i) ?? plainKind(b, row, middle(i))
    return { block: b, row, count: n, pitch, middle, edge: i => middle(i - 0.5), at: (u, off, up) => flat({ ...toPitch(b.deck, u0 + (u - from) * c - off * d, s0 + (u - from) * d + off * c), z: floor + up }), way: [ahead.x, ahead.y], kinds: Array.from({ length: n }, (_, i) => kind(i)) }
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
