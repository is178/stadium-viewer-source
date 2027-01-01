import { shapes } from './build.js'
import { CHAIRS } from './chair.js'
import { crowd, supporterFlags } from './crowd.js'
import { kinds } from './kinds.js'
import { lamps } from './lamps.js'
import { pieces } from './pieces.js'
import { benches } from './rows.js'
import { hidden, shade } from './shade.js'
import { compose } from '../../src/detail/compose.js'
import { farChairs } from '../../src/detail/far-chairs.js'

const floor = {
  ...pieces.floor, stripe: 1e6, head: `${pieces.floor.head ?? ''}
float mow(vec2 p, vec2 to) {
  vec2 q = abs(p), n = vec2(q.x < 19.2 ? q.x / 4.8 : 4. + (q.x - 19.2) / 5.55, (q.y - 3.6) / 5.5), s = smoothstep(-.12, .12, sin(n * 3.14159)) * 2. - 1.;
  return s.x * sign(p.x) * to.y + s.y * to.x + .25 * sin(p.y * 3.49);
}
float mown2() { return uStripe*(uSunCol.r>0.?mix(.774,1.206,sunlit(vP)):uFlood<.15?.61:1.1); }`,
  tint: 'cool(vec3(.47, .46, .8)) * vec3(.909,.926,.851) * (uSunCol.r > 0. ? vec3(1.) : uFlood > .5 ? vec3(.86, 1., .95) : vec3(1., 1., .55)) * (1. + mown2() * mow(p, normalize(p - uEye.xy)) * vec3(1.3, 1., 2.1)) / (1. + uStripe * 1.1 * way.y * vec3(1.3, 1., 2.1))'
}
const times = {
  day: { expose: 1.55, stripe: 0.09, light: { sky: [0.226, 0.538, 0.81], bounce: [0.172, 0.236, 0.265], top: [0.058, 0.161, 0.315], low: [0.47, 0.477, 0.52], fade: [3.05, 2.17, 1.47, 0.118], glow: [0.287, 0.236, 0.201] } },
  cloudy: { expose: 1.8, stripe: 0.1 },
  evening: { light: { bounce: [0.09, 0.096, 0.1] } },
  night: { stands: 0.42, stripe: 0.045 }
}

export async function createDetail(renderer, { kit }) {
  return compose(renderer, {
    kit, shapes, clockScreens: ['screen_north'], pieces: { ...pieces, floor }, kinds, lamps, hidden, shade: shade(), crowd: crowd(), flags: supporterFlags().geometry(), floors: [6, 14, 22],
    chairs: farChairs(benches, Object.fromEntries(Object.entries(CHAIRS).map(([kind, { far }]) => [kind, far]))),
    times, always: { sides: ['home', 0.4], empty: 0 }, poles: { back: 3.9, y: 5.2, top: 2.9, tie: 2.2, colour: 0x1b1d1f }
  })
}
