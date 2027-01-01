import { d, stadium } from './geometry.js'
import { p3 } from './pen.js'
import { PITCH } from '../../src/field.js'

const [x, y] = stadium.shell.turf?.lawn ?? [55.5, 37]
export const ground = {
  size: [2 * d.front_wall_short, 2 * d.front_wall_long], edge: 0,
  paint: `lawn = inside(max(q.x - ${x.toFixed(3)}, q.y - ${y.toFixed(3)})); c = vec3(.06, .11, .06) * grain;`
}

export function lawnEdge(add) {
  const a = PITCH.length / 2, b = PITCH.width / 2
  const strip = (x0, y0, x1, y1) => add('lawn_edge', [p3(x0, y0, 0), p3(x1, y0, 0), p3(x1, y1, 0), p3(x0, y1, 0)])
  for (const side of [-1, 1]) {
    strip(side * a, -b, side * x, b)
    strip(-x, side * b, x, side * y)
  }
}
