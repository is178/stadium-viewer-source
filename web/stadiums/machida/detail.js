import { shapes } from './build.js'
import { CHAIRS } from './chair.js'
import { crowd, supporterFlags } from './crowd.js'
import { pieces } from './pieces.js'
import { benches } from './rows.js'
import { shade } from './shade.js'
import { compose } from '../../src/detail/compose.js'
import { farChairs } from '../../src/detail/far-chairs.js'

export async function createDetail(renderer, { kit }) {
  return compose(renderer, {
    kit, shapes, pieces, lamps: shapes.lamps, clockScreens: ['screen_west'],
    shade: shade(), crowd: crowd(), flags: supporterFlags().geometry(), floors: [5.7, 10, 16, 22],
    chairs: farChairs(benches, Object.fromEntries(Object.entries(CHAIRS).map(([kind, { far }]) => [kind, far]))),
    times: { day: { stripe: .113, check: .8 }, cloudy: { stripe: .105, check: .8 }, night: { stands: .55, stripe: .052 } }
  })
}
