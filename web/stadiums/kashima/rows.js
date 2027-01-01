import { bayEdges, d, lowerFloor, lowerFront, stadium, upperFloor, upperFront } from './geometry.js'
import { blocks, decks, point } from './pen.js'

export const { kinds } = stadium.shell.chairs
const { paint, front, text, replaced, extra } = stadium.shell.chairs, { lower, upper } = stadium, executive = lower.stands.main.executive
const roll = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v) }, within = ([from, to], v) => v >= from && v <= to
const swapped = new Map(Object.entries(replaced).flatMap(([kind, list]) => list.map(seat => [seat.join(), kind])))

function columnOf({ tier, stand, bays = [], numbers: [first] }, number) {
  const last = tier === 1 && lower.stands[stand].gates.reduce((sum, [, n]) => sum + n, 0) - 1
  for (const bay of bays) { const seats = tier === 2 ? upper.chairs[bay] : bay === 0 || bay === last ? lower.end_chairs : lower.chairs; if (number < first + seats) return { bay, column: first + seats - 1 - number }; first += seats }
  return {}
}
const aged = (b, row, kind) => b.tier === 1 && within(front.rows, row) && front.kinds[kind] || kind
function kindOf(b, row, number) {
  const found = swapped.get([b.code, row, number].join()); if (found) return found
  const { bay, column } = columnOf(b, number), stand = b.corner ? 'corner' : b.stand
  if (stand === 'main' && b.tier === 1 && executive.bays.includes(bay) && within(executive.rows, row)) return 'executive'
  for (const { stand: place, tier, bays, rows: [top, low], art, on, off, plain } of text) {
    if (place !== stand || tier !== b.tier || !bays.includes(bay) || row > top || row < low) continue
    const [mark, ground] = plain?.[bay] ?? [on, off], kind = art[top - row][bays.indexOf(bay)][column] === '#' ? mark : ground; if (kind) return Array.isArray(kind) ? kind.find(([from]) => row >= from)[1] : kind
  }
  const { mix } = paint.find(rule => (!rule.tier || rule.tier === b.tier) && (!rule.stand || rule.stand === stand && b.tier === 1) && (!rule.bays || within(rule.bays, bay)) && (!rule.rows || within(rule.rows, row)))
  let left = roll(number, row + b.tier * 57); const kind = Object.entries(mix).find(([, share]) => (left -= share) < 0)?.[0] ?? Object.keys(mix).at(-1)
  return kind
}

const lone = 0.8, { executive: guests, box_row: box, press_rear: press } = extra
const spare = [
  ...guests.groups.flatMap(({ bays, rows: [front, back] }) => bays.flatMap(bay => Array.from({ length: back - front + 1 }, (_, i) => front + i).map(row => {
    const [right, left] = bayEdges(guests.stand, bay), over = (left - right - guests.slots.at(-1)) / 2
    return { deck: decks[guests.stand], row, s: lowerFront(guests.stand, row) + d.chair_from_edge, z: lowerFloor(row) + d.executive_raise, chairs: guests.slots.map(slot => ({ u: left - over - slot })).reverse(), pitch: lone, kind: guests.kind, split: true }
  }))),
  ...box.starts.map(right => ({ deck: decks[box.stand], row: box.row, s: lowerFront(box.stand, box.row) + d.chair_from_edge, z: lowerFloor(box.row), chairs: Array.from({ length: box.count }, (_, i) => ({ u: right + (i + 0.5) * d.chair_width })), pitch: d.chair_width, kind: box.kind })),
  ...press.spans.map(([row, right, left]) => { const n = Math.round((left - right) / press.gap), pitch = (left - right) / n; return { deck: decks.upper, row, s: upperFront(row) + d.chair_from_edge, z: upperFloor(row), chairs: Array.from({ length: n }, (_, i) => ({ u: right + (i + 0.5) * pitch })), pitch, kind: press.kind } })
]

// 椅子の並び。1つは、椅子が途切れる所までで、多くても 32 席（観客が座っている席の表が、1つに 32 席ぶん）。席は、座って右から数える。
//   block  ブロック。選べない椅子では null
//   edge(i) と middle(i) は、椅子の右の端と真ん中の u。at(u, s, z) は、席の印からの場所（[x, y, z]）。s は列の線に直角に、後ろへ。
const SIZE = 32, few = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, k) => list.slice(k * size, (k + 1) * size))
const bench = ({ block = null, deck, row, s, z, chairs, pitch, kinds }) => few(chairs, SIZE).map((part, k) => ({
  block, deck, row, s, z, pitch, count: part.length, kinds: kinds.slice(k * SIZE, (k + 1) * SIZE), seatNo: i => block ? part[i].number : 0, middle: i => part[i].u,
  edge: i => i < part.length ? deck.aside(part[i].u, s, -pitch / 2) : deck.aside(part.at(-1).u, s, pitch / 2), at: (u, back, up) => point(deck, deck.behind(u, s, back), s + back, z + up)
}))
export const benches = [
  ...blocks.flatMap(b => b.rows.flatMap(row => { const { at, floor, runs } = b.lines.get(row); return runs.flatMap(({ chairs, count, pitch }) => bench({ block: b, deck: b.deck, row, s: at, z: floor, chairs, pitch: count > 1 ? pitch : lone, kinds: chairs.map(({ number }) => aged(b, row, kindOf(b, row, number))) })) })),
  ...spare.flatMap(({ split, chairs, kind, ...line }) => (split ? chairs.map(chair => [chair]) : [chairs]).flatMap(chairs => bench({ ...line, chairs, kinds: chairs.map(() => kind) })))
].map((each, line) => ({ ...each, line }))

export function chairs(add) {
  for (const { count, kinds: list, edge, at } of benches) for (let i = 0, j; i < count; i = j) {
    for (j = i + 1; j < count && list[j] === list[i]; j++);
    const [low, top] = kinds[list[i]].high, spot = (u, s, z) => { const [x, y, up] = at(u, s, z); return { x, y, z: up } }
    add(list[i], [spot(edge(i), -0.12, low), spot(edge(j), -0.12, low), spot(edge(j), 0.25, top), spot(edge(i), 0.25, top)])
  }
}
