import { decks, spot, stadium } from './geometry.js'
import { onDeck } from './stands.js'
import { block, flat, mix, p3, pairs } from '../../src/pen.js'

const { behind, side, dugout, tech } = stadium.shell.field
export const light = {
  endLed: 0x172130, sideBoards: 0xf0f0f1, boardCase: 0x898a89, boardFeet: 0x373b3e,
  benchCap: 0xd7dcdb, canopy: 0xb0c6ce, dugoutFloor: 0x575859, fourth: 0xdadcd9, dashes: 0xf1f1eb
}
export const clear = ['canopy']
export const boards = [
  { deck: decks.south, front: behind.south, top: behind.height, from: -behind.y, to: behind.y },
  { deck: decks.north, front: behind.x, top: behind.height, from: -behind.y, to: behind.y },
  ...[[ -side.span, side.breaks[0] - 0.2 ], [side.breaks[0] + 0.2, side.breaks[1] - 0.2], [side.breaks[1] + 0.2, side.span]]
    .map(([from, to]) => ({ deck: decks.back, front: side.front, top: side.height, from, to }))
]
const [a, b, y, h] = dugout.south
export const booths = [
  { left: -b, right: -a, y, h, bays: dugout.bays },
  { left: dugout.inner, right: dugout.outer, y: dugout.front, h: dugout.height, bays: dugout.bays },
  { left: -1.72, right: 1.72, y: -40.32, h: 1.85, bays: 3, referee: true }
]
export const profile = ({ h, y }) => {
  const points = [[y, h], [y - 0.49, h]]
  const rear = y - dugout.depth, radius = dugout.depth - 0.49
  for (let i = 1; i <= 8; i++) {
    const t = Math.PI * i / 16
    points.push([y - 0.49 - radius * Math.sin(t), h - (h - 0.68) * (1 - Math.cos(t))])
  }
  return [...points, [rear, 0.08]]
}
export const places = ({ left, right, y, bays, referee }) => {
  const n = referee ? 4 : bays * 2
  return Array.from({ length: n }, (_, i) => [mix(left, right, (i + 0.5) / n), y - 0.84])
}
export const baseAt = ({ deck, front }, u, behind, z) => flat(spot(deck, u, front + behind, z))

function advertising(add, board) {
  const { deck, front, top, from, to } = board, back = deck === decks.back
  const p = onDeck(add, deck), lean = back ? 0.19 : 0.08, width = back ? 0.046 : 0.116
  const point = (u, off, z) => spot(deck, u, front + off, z)
  const sign = back ? 'sideBoards' : 'endLed'
  const n = Math.round((to - from) / 5.8)
  add(sign, [point(to, -lean, 0.025), point(from, -lean, 0.025), point(from, 0, top), point(to, 0, top)],
    [0, 0, 5.8 * n, 0, 5.8 * n, 1, 0, 1])
  p.strip('boardCase', [[front, top], [front + width, top], [front - lean + width, 0.025]], from, to)
  for (const u of [from, to]) p.fin('boardFeet', u, [[front - lean, 0.025], [front - lean + width, 0.025], [front + width, top], [front, top]])
}
function booth(add, item, fine) {
  const { left, right, y, h, referee } = item, rear = y - dugout.depth
  block(add, 'dugoutFloor', [left, right], [rear, y], [0, 0.081])
  block(add, referee ? 'fourth' : 'benchCap', [left, right], [y - 0.08, y + 0.015], [h - 0.096, h + 0.012], [])
  const path = profile(item)
  if (fine) {
    for (const [[v, z], [w, k]] of pairs(path)) {
      add('canopy', [p3(left, w, k), p3(right, w, k), p3(right, v, z), p3(left, v, z)], [0, k / h, right - left, k / h, right - left, z / h, 0, z / h])
    }
    for (const x of [left, right]) for (const [[v, z], [w, k]] of pairs(path.slice(0, -1))) {
      add('canopy', [p3(x, w, 0.08), p3(x, v, 0.08), p3(x, v, z), p3(x, w, k)])
    }
  } else block(add, 'dugoutFloor', [left, right], [rear + 0.45, y - 0.5], [0.14, 0.74])
}

function line(add, a, b) {
  const length = Math.hypot(a[0] - b[0], a[1] - b[1]), n = Math.round(length / 0.78)
  const at = (distance, side) => p3(mix(a[0], b[0], distance / length) + (b[1] - a[1]) * side / length, mix(a[1], b[1], distance / length) - (b[0] - a[0]) * side / length, 0.019)
  for (let i = 0; i < n; i++) {
    const start = i * length / n + (i ? 0.12 : 0), stop = (i + 1) * length / n - (i + 1 < n ? 0.12 : 0)
    add('dashes', [at(start, -0.05), at(stop, -0.05), at(stop, 0.05), at(start, 0.05)])
  }
}
export function build(add, fine) {
  for (const board of boards) advertising(add, board)
  for (const item of booths) booth(add, item, fine)
  for (const dir of [-1, 1]) {
    const inner = dir * tech.inner, outer = dir * tech.outer
    for (const [a, b] of pairs([[inner, dugout.front], [inner, tech.front], [outer, tech.front], [outer, dugout.front]])) line(add, a, b)
  }
}
