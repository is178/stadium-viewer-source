import { d, edgeOf, stadium, unring } from './geometry.js'
import { lowerLanes } from './lower.js'
import { at, mix, pen, shift } from './pen.js'
import { lowerFloor, turned, upperFloor } from './steps.js'
import { upperLanes } from './upper.js'
import { gates } from './wings.js'
import { pairs } from '../../src/pen.js'

const { thick, lower, upper } = stadium.border_walls, doors = gates.map(({ spot }) => unring(spot(0.5, 0.1)))
const levelOf = (tier, floor) => far => { const step = (far - edgeOf(tier, 1)) / d.row_depth + 1, k = Math.floor(step + 1e-6); return mix(floor(k), floor(k + 1), step - k) }

export function buildBorders(add) {
  const { quad } = pen(add)
  const wall = (name, lane, level, high, fars) => {
    const ends = fars.map(far => { const [a, b] = lane.at(far), z = level(far); return { far, low: z - 0.4, top: z + high, sides: [-1, 1].map(way => shift((a + b) / 2, way * thick / 2, far)) } }), p = (end, i, z, u = end.far) => at(end.sides[i], end.far, z, u)
    for (const [e, f] of pairs(ends)) {
      for (const i of [0, 1]) quad(name, p(e, i, e.low), p(f, i, f.low), p(f, i, f.top), p(e, i, e.top))
      quad(name + ':cap', p(e, 0, e.top), p(e, 1, e.top), p(f, 1, f.top), p(f, 0, f.top))
    }
    for (const e of [ends[0], ends.at(-1)]) quad(name, p(e, 0, e.low, 0), p(e, 1, e.low, thick), p(e, 1, e.top, thick), p(e, 0, e.top, 0))
  }
  for (const lane of lowerLanes) if (lane.border) wall('border_walls', lane, levelOf(1, lowerFloor), lower.high, [doors.find(door => Math.abs(turned(door.s) - lane.s) < 2).far, ...lower.rows.map(k => edgeOf(1, k))])
  for (const lane of upperLanes) if (lane.border) for (const rows of upper.rows) wall('border_walls:upper', lane, levelOf(2, upperFloor), upper.high, rows.map(k => edgeOf(2, k)))
}
