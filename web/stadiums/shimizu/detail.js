import { compose } from '../../src/detail/compose.js'
import { farChairs } from '../../src/detail/far-chairs.js'
import { shapes } from './build.js'
import { chairs } from './chair.js'
import { crowd, flags } from './crowd.js'
import { pieces } from './pieces.js'
import { lamps } from './roof.js'
import { distantView } from './rooms-fine.js'
import { benches } from './rows.js'
import { hidden, shade } from './shade.js'

const far = Object.fromEntries(Object.entries(chairs).map(([name, chair]) => [name, chair.far]))

export function createDetail(renderer, { kit }) {
  return compose(renderer, {
    kit, ...distantView(shapes), pieces, lamps, hidden, shade: shade(), crowd: crowd(), flags: flags(), floors: [3, 8, 14],
    chairs: farChairs(benches, far, { gap: 0.64, backByNormal: true }), poles: null,
    always: { sides: ['home', 0.4], empty: 0 }, times: {
      day: { sky: .68, expose: .86, stripe: .048, light: {
        top: [.028, .102, .31], low: [.34, .54, .84], fade: [7, 6, 4, 0], cloud: [.62, .72, .87, .13],
        sunCol: [2.65, 2.48, 1.96], sky: [.23, .37, .78], bounce: [.13, .14, .16]
      } },
      cloudy: { expose: 1.13, stripe: .044 },
      night: { stands: 1.25 }
    }
  })
}
