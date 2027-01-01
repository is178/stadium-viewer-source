import { shapes } from './build.js'
import { CHAIRS } from './chair.js'
import { crowd, supporterFlags } from './crowd.js'
import { stadium } from './geometry.js'
import { kinds } from './kinds.js'
import { lamps } from './lamps.js'
import { pieces } from './pieces.js'
import { benches } from './rows.js'
import { hidden, shade } from './shade.js'
import { compose } from '../../src/detail/compose.js'
import { farChairs } from '../../src/detail/far-chairs.js'

const { mow } = stadium.shell.turf, base = pieces.floor, stripes = 'uStripe * 1.1 * vec3(1.3, 1., 2.1)'
const floor = {
  ...base, stripe: 1e6, head: `${base.head ?? ''}
float fukuariMow(vec2 p, vec2 to) { vec2 s = smoothstep(-.08, .08, sin(p * 3.14159 / vec2(${mow.x.toFixed(2)}, ${mow.y.toFixed(2)}))) * 2. - 1.; return s.x * to.y - (uSunCol.r > 0. ? ${mow.cross.toFixed(2)} : 0.) * s.y * to.x; }`,
  tint: `${mow.light} * (uSunCol.r > 0. ? vec3(.93, 1., 2.2) : vec3(1.)) * (${base.tint ?? 'vec3(1.)'}) * (1. + ${mow.strength.toFixed(2)} * ${stripes} * fukuariMow(p, normalize(p - uEye.xy))) / (1. + ${stripes} * (way.y + uCheck * way.x))`
}

const times = { cloudy: { stripe: 0.035 }, night: { stripe: 0.03, stands: 2.8, light: { bounce: [0.27, 0.24, 0.15] } } }

const pipe = {
  head: `
vec4 fukuariPipe(vec3 c, vec3 p, vec3 n, vec3 soft, float across) {
  if (p.z < 16.5) return vec4(0.);
  vec3 e = light(c, p, soft, .95); if (uFlood <= .5) e += c * (uBounce * 1.1 + uSky * .22);
  float y = dot(e, vec3(.3, .59, .11)), below = max(dot(n, normalize(vec3(inward(p.xy) * .7, -.7))), 0.);
  return vec4(vec3(1.06, 1., .86) * y * (.45 + .8 * below) * (.75 + .25 * sqrt(max(1. - across * across, 0.))), 1.);
}`,
  mirror: 'fukuariPipe(c, vP, n, soft, vAcross)'
}

export async function createDetail(renderer, { kit }) {
  return compose(renderer, {
    kit, shapes, pieces: { ...pieces, floor }, kinds, lamps, hidden, shade: shade(), crowd: crowd(), flags: supporterFlags().geometry(), floors: [4, 9, 14],
    chairs: farChairs(benches, Object.fromEntries(Object.entries(CHAIRS).map(([kind, { far }]) => [kind, far]))),
    poles: null,   // 支柱は rooms-fine.js の網と一緒に描く
    surface: { seatDay: 'vec3(1.) * (1. + .3 * away)', seatShine: '.05' },
    times, always: { sides: ['home', 0.4], empty: 0 }, pipe
  })
}
