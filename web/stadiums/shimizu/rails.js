import { pen } from '../../src/pen.js'
import { d, decks, stadium, toPitch } from './geometry.js'

const { rails: R, stands: { decks: stands } } = stadium.shell
const [, B, W1, E1] = d.fronts, lower = { B, W1, E1 }
export const light = { stand_walk_wall: 0xd7d6d2, stand_fence_base: 0xc8c7c3 }

export const walks = Object.entries(R.walk).map(([name, { spans, wall, top }]) => {
  const { edge, floor } = stands[name].walk
  return { deck: decks[name], at: edge, floor, spans, wall, top }
})

export const fences = Object.entries(lower).flatMap(([name, at]) => {
  const deck = decks[name], floor = deck.rows.get(1).floor, { span: [a, b], pods } = stands[name]
  const panel = (right, left, door = 0) => ({ deck, at, floor, span: [right, left], wall: door ? floor : floor + R.curb, top: floor + R.fenceHeight, door })
  const start = a + R.gate, end = b - R.gate
  const fixed = pods ? [panel(start, pods.pair[0]), panel(pods.pair[1], end)] : [panel(start, end)]
  return [panel(a, start, -1), ...fixed, panel(end, b, 1)]
})

export function build(add, fine) {
  const on = deck => pen(add, { at: (u, s, z) => ({ ...toPitch(deck, u, s), z }) })
  for (const { deck, spans, at, floor, wall } of walks) {
    const draw = on(deck), top = fine && deck === decks.M ? wall - R.cap : wall
    for (const span of spans) draw.box('stand_walk_wall', span, [at, at + R.depth], [floor, top])
  }
  for (const [name, at] of Object.entries(lower)) {
    const deck = decks[name]
    on(deck).band('stand_fence_base', [at, 0], [at, deck.rows.get(1).floor], ...stands[name].span)
  }
  for (const { deck, span, at, floor, wall, door } of fences) {
    if (!door) on(deck).box('stand_fence_base', span, [at, at + R.depth], [floor, wall])
  }
}
