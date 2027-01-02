import { shapes } from './build.js'
import { chairs, crowd } from './crowd.js'
import { Mesher } from '../../src/detail/mesh.js'
import { lamps, shade, hidden } from './shade.js'
import { compose } from '../../src/detail/compose.js'
import { pieces } from './pieces.js'

const ground = {
  size: [124, 88], edge: 3, stripe: 5.5, tint: 'vec3(.84, .87, .82)',
  paint: `
lawn = inside(box(p, vec2(0.), vec2(55.35, 36.85)));
c = vec3(.056, .098, .037) * (.85 + .25 * mottle) * grain;`
}
const times = {
  day: { expose: 1.23, check: .55, stripe: .083, light: { sky: [0.4, 0.61, 0.89], bounce: [0.21, 0.25, 0.29] } },
  cloudy: { expose: 1.16, stripe: .11, check: .68, light: { cloud: [.72, .76, .83, .81], bounce: [.116, .128, .144] } },
  night: { stands: 0.48, stripe: 0.046 }
}

export async function createDetail(renderer, { kit }) {
  const flags = new Mesher()
  const people = crowd(flags)
  return compose(renderer, {
    kit, shapes, pieces, ground, lamps, shade: shade(), hidden, crowd: people, flags: flags.geometry(), chairs: chairs(),
    clockScreens: ['screenNorth', 'screenSouth'], floors: [5, 11, 19, 27], times,
    surface: { seatDay: 'vec3(1.)', seatShine: '.08' },
    poles: { back: 3.7, y: 5.2, top: 2.95, tie: 2.2, colour: 0x212227 }
  })
}
