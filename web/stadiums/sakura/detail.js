import { shapes } from './build.js'
import { CHAIRS } from './chair.js'
import { crowd, supporterFlags } from './crowd.js'
import { decks } from './geometry.js'
import { kinds } from './kinds.js'
import { lamps } from './lamps.js'
import { pieces } from './pieces.js'
import { benches } from './rows.js'
import { hidden, shade } from './shade.js'
import { compose } from '../../src/detail/compose.js'
import { farChairs } from '../../src/detail/far-chairs.js'

const mow = `
vec3 mowing(vec2 p, float mottle) {
  vec2 way = abs(normalize(p - uEye.xy)), wave = cos((p + 1.4 * mottle - vec2(2.7, 7.4)) * 6.28318 / vec2(10., 9.7)), band2 = smoothstep(-.55, .55, wave) * 2. - 1.;
  vec2 thin = vec2(noise(vec2(p.x * .9, p.y * .03)), noise(vec2(p.y * .9 + 40., p.x * .03))) + .7 * vec2(noise(vec2(p.x * 2.3, p.y * .06 + 9.)), noise(vec2(p.y * 2.3, p.x * .06 + 70.))) - .85;
  vec2 lean = band2 * vec2(.72, .6) + 1.3 * thin;
  return 1. + uCheck * .712 * (lean.x * way.y + lean.y * way.x) * vec3(1.2, 1., 1.8);
}`
const tint = 'mowing(p, mottle) * (uFlood > .5 ? vec3(.25, .395, .29) : vec3(.432,.44,.424))'
const times = {
  day: { stripe: 0, check: 0.1, light: { sky: [0.47, 0.6, 0.74], bounce: [0.31, 0.32, 0.3] } },
  cloudy: { expose: 2.1, stripe: 0, check: 0.07, light: { bounce: [0.11, 0.115, 0.12] } },
  evening: { stripe: 0, check: 0.06 }, dusk: { stripe: 0, check: 0.05 },
  night: { stripe: 0, check: 0.07, light: { haze: [0.06, 0.07, 0.065, 0.00002] }, stands: 0.4, sides: ['home', 0.93] }
}
const floor = { ...pieces.floor, tint, head: (pieces.floor.head ?? '') + mow, paint: pieces.floor.paint + 'if (c == fake) c *= .8;' }
const lowest = deck => Math.min(...[...deck.rows.values()].map(({ floor }) => floor)) - 0.5

export async function createDetail(renderer, { kit }) {
  return compose(renderer, {
    kit, shapes, pieces: { ...pieces, floor }, kinds, times, lamps, hidden, shade: shade(), crowd: crowd(), flags: supporterFlags().geometry(), floors: [decks.north_upper, decks.main_club, decks.main_upper].map(lowest),
    chairs: farChairs(benches, Object.fromEntries(Object.entries(CHAIRS).map(([kind, { far }]) => [kind, far]))),
    always: { sides: ['home', 0.4], empty: 0 }, poles: null
  })
}
