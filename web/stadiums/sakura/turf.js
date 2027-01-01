import { d, stadium } from './geometry.js'
import { p3 } from './pen.js'
import { PITCH } from '../../src/field.js'

const { lawn: [low, high], zones } = stadium.shell.turf
export const edges = { side_lawn: 0x599748, ...Object.fromEntries(zones.map(({ name, colour }) => [name, parseInt(colour.slice(1), 16)])) }
export function edge(add) {
  const x = PITCH.length / 2, y = PITCH.width / 2, [south, north] = [-d.front_wall_south, d.front_wall_north]
  const tile = (name, [x0, y0], [x1, y1]) => add(name, [p3(x0, y0, 0), p3(x1, y0, 0), p3(x1, y1, 0), p3(x0, y1, 0)])
  for (const [from, to] of [[[south, low[1]], [-x, high[1]]], [[x, low[1]], [north, high[1]]], [[-x, low[1]], [x, -y]], [[-x, y], [x, high[1]]]]) tile('side_lawn', from, to)
  for (const { name, from, to } of zones) tile(name, from, to)
}
