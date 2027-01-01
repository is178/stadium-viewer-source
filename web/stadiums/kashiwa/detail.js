import { architecture } from './build.js'
import { CHAIRS } from './chair.js'
import { crowd, supporterFlags } from './crowd.js'
import { decks } from './geometry.js'
import { kinds } from './kinds.js'
import { lamps } from './lamps.js'
import { pieces } from './pieces.js'
import { frontGrille, pipe } from './rails-fine.js'
import { trees } from './rooms-fine.js'
import { benches } from './rows.js'
import { castFar, hidden, shade, suns } from './shade.js'
import { compose } from '../../src/detail/compose.js'
import { farChairs } from '../../src/detail/far-chairs.js'

const head = `
vec3 mowing(vec2 p) {
  float x = abs(p.x), t = x < 36. ? x / 6. : 6. + (x - 36.) / 5.5, w = p.y / 4.857; vec2 band2 = clamp(vec2(sin(3.14159 * t) * sign(p.x), sin(3.14159 * w)) / max(3.14159 * vec2(fwidth(t), fwidth(w)), vec2(.14)), -1., 1.), way = normalize(p - uEye.xy);
  return 1. + uCheck * (.843*band2.y*way.x-.649*band2.x*way.y) * vec3(1.15, 1., 1.5);
}`
const tint = 'mowing(p) * (uSunCol.r > 0. ? vec3(.196,.202,.206) : uFlood > .95 ? vec3(1.37, 1.49, 1.44) : uFlood > .7 ? vec3(1.8, 1.8, 1.1) : uFlood > .3 ? vec3(.9, .7, .77) : vec3(.352, .417, .02))'
const times = {
  day: { stripe: 0, check: 0.18, light: { sky: [0.42, 0.52, 0.72], top: [0.035, 0.05, 0.005], low: [0.245, 0.325, 0.543], fade: [5.76, 3.97, 1.57, 0.108], glow: [0.05, 0.04, 0.03], cloud: [0.6, 0.66, 0.76, 0.32] } },
  cloudy: { expose: 1.55, sky: 0.225, stripe: 0, check: 0.135, light: { lit: 0.6 } },
  evening: { sky: 1.4, stripe: 0, check: 0.09, light: { lit: 1, flood: 0.55 } },
  dusk: { stripe: 0, check: 0.06, light: { top: [0.0008, 0.0016, 0.0032], low: [0.27, 0.12, 0.09] } },
  night: { stands: 1.4, sky: 1.1, stripe: 0, check: 0.05, light: { top: [0.0016, 0.003, 0.009], low: [0.0026, 0.0042, 0.0095] } }
}

export async function createDetail(renderer, { kit }) {
  return compose(renderer, {
    kit, shapes: architecture, cornerCloth: (u, v) => u > .9 || v > .83 ? 0xf6f5e7 : 0x22232a, pipe, layers: [frontGrille(), trees()], pieces: { ...pieces, floor: { ...pieces.floor, head: (pieces.floor.head ?? '') + head, tint } }, kinds, times, lamps, hidden, shade: shade(), crowd: crowd(), flags: supporterFlags().geometry(), floors: [decks.sunrise.rows.get(1).floor - 0.5],
    chairs: farChairs(benches, Object.fromEntries(Object.entries(CHAIRS).flatMap(([kind, { far }]) => far ? [[kind, far]] : []))),
    always: { sides: ['home', 0.6], empty: 0 }, poles: { back: 5, y: 6.2, top: 3.1, tie: 2.6, colour: 0x17181b },
    look: ({ time = 'day', sun = suns[time] ?? suns.evening }) => castFar(sun)
  })
}
