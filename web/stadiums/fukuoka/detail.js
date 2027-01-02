import { shapes } from './build.js'
import { looks } from './chair.js'
import { crowd, supporterFlags } from './crowd.js'
import { d } from './geometry.js'
import { pieces } from './pieces.js'
import { benches } from './rows.js'
import { bloom, hidden, shade } from './shade.js'
import { compose } from '../../src/detail/compose.js'
import { farChairs } from '../../src/detail/far-chairs.js'

const mowing = `
float mowing(vec2 p) {
  float x = min(abs(p.x), 50.);
  float band = x < 9.15 ? x / 4.575 : (x < 36. ? 2. + (x - 9.15) / 5.37 : 7. + (x - 36.) / 5.5);
  vec2 turn = vec2(sign(p.x) * band, p.y / 6.68);
  vec2 stripe = smoothstep(-.048, .048, sin(turn * 3.14159)) * 2. - 1.;
  vec2 to = normalize(p - uEye.xy);
  return -stripe.x * to.y + .275 * stripe.y * clamp(to.x * 2.3, -1., 1.);
}`
const contrast = '1.1 * uStripe * vec3(1.3, 1., 2.1)'
const ground = {
  size: [300, 250], edge: 60, stripe: 1e6, head: mowing,
  tint: `(uSunCol.r > 0. ? vec3(.42,.395,.81) : uFlood > .5 ? vec3(.735,.75,.435) : vec3(.373,.33,.157))
    * (.81 + .303 * mottle + .096 * fbm(p * vec2(1.45, .42)))
    * (1. + ${contrast} * mowing(p)) / (1. + ${contrast} * way.y)`,
  marks: 'line *= uSunCol.r > 0. ? .5 : .63;',
  paint: `
    float border = max(q.x - ${(d.lawn_length / 2).toFixed(2)}, q.y - ${(d.lawn_width / 2).toFixed(2)});
    lawn = 1. - smoothstep(-.03, .03, border);
    wet = .14;
    c = mix(vec3(.112, .088, .069), vec3(.205, .16, .105), smoothstep(-.2, .18, border)) * grain;
    c *= .83 + .26 * mottle;
    spread = 1. - .19 * smoothstep(43., 76., q.x);`
}
const times = {
  day: {
    stripe: 0.169, sky: 1.26,
    light: { top: [0.075, 0.15, 0.32], low: [0.49, 0.64, 0.85], sky: [0.59, 0.69, 0.84], bounce: [0.18, 0.21, 0.20], cloud: [0.67, 0.72, 0.76, 0.44] }
  },
  cloudy: { stripe: 0.106, sky: 0.48, light: { cloud: [0.62, 0.67, 0.75, 1.038], top: [0.21, 0.235, 0.27], low: [0.63, 0.69, 0.75] } },
  night: { stripe: 0.062, stands: 1.55, light: { bounce: [0.22, 0.226, 0.235] } }
}

const seatLight = `
if (c.b > 1.3 * c.r) {
  float light = uFlood > .5 ? .16 : uSunCol.r > 0. ? .58 : 1.;
  float edge = smoothstep(18., 72., far) * (1. - .81 * sat);
  c += (vec3(.07, .107, .119) - .52 * c) * light * edge;
  float back = smoothstep(40., 46., vP.y) * edge * (1. - smoothstep(.35, .85, uFlood));
  c += vec3(.034, .129, .377) * back * (1. - .48 * smoothstep(5., 17., vP.z));
  c += vec3(.052, .073, .074) * lip * (1. - sat);
} else if (c.r > 1.6 * c.b) {
  c += vec3(.34, .31, .26) * smoothstep(15., 60., far) * (1. - sat) * (1. - .76 * smoothstep(.1, .6, uFlood));
}
`

export async function createDetail(renderer, { kit }) {
  return compose(renderer, {
    kit, shapes, pieces, ground, times, glare: 1.25, lamps: shapes.lamps, hidden, layers: [bloom()], shade: shade(),
    chairs: farChairs(benches, looks, { gap: 0.82, backByNormal: true, beforeLight: seatLight }), crowd: crowd(),
    always: { sides: ['home', 0.48] }, flags: supporterFlags(), floors: [4, 9, 14], clockScreens: [...shapes.screens],
    pipe: { gain: 'mix(1., .135, smoothstep(15., 19., vP.z))' }
  })
}
