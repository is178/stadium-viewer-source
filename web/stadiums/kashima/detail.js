import { shapes } from './build.js'
import { CHAIRS } from './chair.js'
import { crowd, supporterFlags } from './crowd.js'
import { fences, front } from './fences.js'
import { kinds } from './kinds.js'
import { lamps } from './lamps.js'
import { pieces } from './pieces.js'
import { benches } from './rows.js'
import { hidden, shade } from './shade.js'
import { compose } from '../../src/detail/compose.js'
import { farChairs } from '../../src/detail/far-chairs.js'

const mow = `
vec3 mow(vec2 p, vec3 eye) {
  float up = normalize(eye - vec3(p, 0.)).z, tall = smoothstep(9., 20., eye.z), sunny = step(1e-4, uSunCol.r), lit = smoothstep(.2, .8, uFlood); vec2 way = normalize(p - eye.xy), side = smoothstep(-.06, .06, sin(p * 3.14159 / vec2(6.1, 5.667))) * 2. - 1.;
  vec3 ground = mix(mix(vec3(1.07, 1.02, .67), vec3(1., 1.32, 1.6), lit), vec3(.91, .81, .753), sunny), band = mix(vec3(1.45, .6, 5.), vec3(2.5, 2.2, 5.6), sunny);
  ground *= mix(vec3(1.), vec3(.62, .66, .77), mix(.58, 1., tall) * smoothstep(.1, .36, up) * (1. - lit) * (1. - .5 * sunny));
  return ground * max(1. + uCheck * band * (side.x * way.y + .7 * side.y * way.x) * (1. - mix(.15, .85, tall) * smoothstep(.14, .3, up)), .1);
}`
const clay = 'c *= uSunCol.r > 0. ? vec3(1.58, 2, 2.14) : uFlood > .5 ? vec3(1.3, 1.55, 1.25) : vec3(1.15, 1.25, 1.2);'
const times = {
  day: { expose: 1.2, sky: 1.055, stripe: 0, check: 0.09, light: { sunCol: [1.36, 1.32, 1.18], sky: [0.115, 0.15, 0.235], bounce: [0.028, 0.029, 0.027] } },
  cloudy: { expose: 1.5, stripe: 0, check: 0.13, light: { cloud: [1.2, 1.37, 1.6, 2.2] } },
  evening: { stripe: 0, check: 0.08 },
  dusk: { stands: 0.8, stripe: 0, check: 0.04 },
  night: { stands: 0.42, stripe: 0, check: 0.05 }
}

export async function createDetail(renderer, { kit }) {
  const built = pieces.buildPieces()
  return compose(renderer, {
    kit, shapes, pipe: { head: front, gain: 'front(vP, vC)' }, layers: [fences(built.fences.geometry())], pieces: { ...pieces, buildPieces: () => built, floor: { ...pieces.floor, head: mow, tint: 'mow(p, uEye)', paint: pieces.floor.paint + clay, marks: `${pieces.floor.marks ?? ''} line *= .7;` } }, kinds, times, lamps, hidden, shade: shade(), crowd: crowd(), flags: supporterFlags().geometry(), floors: [6, 14, 22],
    chairs: farChairs(benches, Object.fromEntries(Object.entries(CHAIRS).map(([kind, { far }]) => [kind, far]))),
    poles: null,
    always: { sides: ['home', 0.4], empty: 0 }
  })
}
