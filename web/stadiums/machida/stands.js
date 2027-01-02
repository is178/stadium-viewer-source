import { p3, pen } from '../../src/pen.js'
import { bands, blockOf, blocks, mix, point, step } from './geometry.js'

export const light = {
  tread: 0xa6a8a7, riser: 0x858c90, stair: 0xb6b9bd, landing: 0x95999c,
  underDeck: 0x59636a, front: 0xedece6, curb: 0xb2b7b8, rear: 0xc4c9cb, tunnel: 0x16222d, lintel: 0xd4d8d8
}

export const onDeck = (add, stand) => pen(add, {
  at: (u, s, z) => p3(...point(stand, u, s, z)),
  facets(a, b) {
    const count = Math.max(1, Math.ceil((b - a) / (stand === 'back' ? 2 : stand === 'main' ? 3 : 1)))
    return Array.from({ length: count + 1 }, (_, i) => mix(a, b, i / count))
  }
})

const behind = .23
export const lintelDepth = .52
export function levels(b) {
  const first = step(b, bands(b)[0].row), last = step(b, bands(b).at(-1).row)
  return { first, last, front: first.depth - first.tread + behind, rear: last.depth + 1.35 }
}

export function stairways(b, row) {
  const { seats, width } = row, scale = (b.span[1] - b.span[0]) / width
  const edges = [[b.span[0], b.span[0] + .42 * scale], [b.span[1] - .42 * scale, b.span[1]]]
  for (let i = 1; i < seats.length; i++) {
    const a = seats[i - 1].u, c = seats[i].u
    if (c - a > .99 * scale && c - a < 2.5 * scale) edges.push([a + .29 * scale, c - .29 * scale])
  }
  return edges
}

function terrace(add, b) {
  const deck = onDeck(add, b.stand), { first, last, front, rear } = levels(b)
  const gates = entrances.filter(g => g.stand === b.stand && g.tier === b.tier && g.u > b.span[0] && g.u < b.span[1])
  const strip = (name, ...profile) => {
    let start = b.span[0]
    for (const g of gates) {
      if (name === 'front' || profile[0][0] < g.start - .01 || profile[0][0] >= g.depth + lintelDepth) continue
      deck.strip(name, profile, start, g.u - g.width / 2)
      start = g.u + g.width / 2
      const end = g.depth + lintelDepth
      if (name === 'tread' && end < profile[1][0]) {
        deck.band(name, [end, profile[1][1]], profile[1], start - g.width, start)
        deck.band('lintel', [end, profile[1][1]], [end, g.floor + g.height], start - g.width + .11, start - .11)
      }
    }
    deck.strip(name, profile, start, b.span[1])
  }
  let edge = front, height = first.floor
  for (const row of bands(b)) {
    const { depth, floor, tread } = step(b, row.row), start = depth - tread + behind
    if (start > edge + .01) strip('landing', [edge, height], [start, height])
    if (floor > height) {
      strip('riser', [start, height], [start, floor])
      for (const interval of stairways(b, row)) {
        if (gates.some(g => start >= g.start && start < g.depth + lintelDepth && interval[1] > g.u - g.width / 2 && interval[0] < g.u + g.width / 2)) continue
        const z = (floor + height) / 2
        deck.strip('stair', [[start - .31, height], [start - .31, z], [start, z]], ...interval)
      }
    }
    edge = depth + behind
    height = floor
    strip('tread', [start, floor], [edge, floor])
  }
  const base = b.tier === 1 ? 0 : Math.min(first.floor - .53, ...gates.map(g => g.floor - .08))
  strip(b.tier === 1 ? 'curb' : 'front', [front, base], [front, first.floor + .31], [front + .1, first.floor + .31], [front + .1, first.floor])
  strip('landing', [edge, height], [rear, height])
  strip('rear', [rear, height], [rear, height + 1.32])
  const tail = b.tier === 1 ? 0 : height - 1.15
  const knee = gates.length ? Math.max(...gates.map(g => g.depth)) : front
  const bottom = gates.length ? gates[0].floor - .08 : base
  const low = s => s < knee ? mix(base, bottom, (s - front) / (knee - front)) : mix(bottom, tail, (s - knee) / (rear - knee))
  if (b.tier > 1) {
    if (knee > front) deck.band('underDeck', [front, base], [knee, bottom], ...b.span)
    deck.band('underDeck', [knee, bottom], [rear, tail], ...b.span)
  }
  if (b.tier === 1) strip('rear', [rear, 0], [rear, height])
  for (const u of b.span) {
    edge = front
    let prev = first.floor
    const side = (a, c, z) => {
      if (a < knee && knee < c) {
        side(a, knee, z)
        side(knee, c, z)
      } else deck.fin('underDeck', u, [[a, low(a)], [c, low(c)], [c, z], [a, z]])
    }
    for (const { row } of bands(b)) {
      const { depth, floor, tread } = step(b, row), a = depth - tread + behind, c = depth + behind
      if (a - edge > .01 && b.tier === 3) side(edge, a, prev)
      side(a, c, floor)
      edge = c
      prev = floor
    }
    side(edge, rear, height)
  }
}

function mainFront(u) {
  const block = blocks.find(b => b.stand === 'main' && b.tier === 2 && b.span[0] < u && u < b.span[1])
  return levels(block).front
}

const backRow = step(blockOf('ZD'), 12)
const crossAisle = step(blockOf('ZD'), 11)
export const entrances = [
  ...[-32.1, -13.18, 12.21, 31.28].map((u, i) => ({
    stand: 'main', tier: 2, u, start: mainFront(u), depth: [71.13, 71.51, 72.12, 72.25][i],
    floor: 3.58, width: 4.32, height: 2.16
  })),
  ...[-34.25, -20.73, -6.32, 6.65, 21.02, 35.05].map(u => ({
    stand: 'back', tier: 3, u, start: backRow.depth - backRow.tread + behind, depth: 71.83, floor: 12.51, width: 2.5, height: 2.23
  }))
]

function gate(add, { stand, u, start, depth, floor, width, height }) {
  const { box, band, fin } = onDeck(add, stand), a = u - width / 2, b = u + width / 2, z = floor + height
  band('tunnel', [depth, floor], [depth, z], a, b)
  band('landing', [start, floor], [depth, floor], a, b)
  if (stand === 'back') band('riser', [start, crossAisle.floor], [start, floor], a, b)
  for (const v of [a, b]) {
    fin('lintel', v, [[start, floor - .08], [depth, floor - .08], [depth, z + .85], [start, floor + .26]])
    const front = depth - .08, rear = depth + lintelDepth
    band('lintel', [front, floor], [front, z], v - .11, v + .11)
    band('lintel', [rear, floor + .5], [rear, z], v - .11, v + .11)
    for (const u of [v - .11, v + .11]) fin('lintel', u, [[front, floor], [rear, floor + .5], [rear, z], [front, z]])
  }
  box('lintel', [a - .11, b + .11], [depth - .08, depth + lintelDepth], [z, z + .85], [])
}
export function build(add) {
  for (const b of blocks) terrace(add, b)
  for (const g of entrances) gate(add, g)
}
