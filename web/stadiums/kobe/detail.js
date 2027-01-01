import { shapes } from './build.js'
import { CHAIRS } from './chair.js'
import { crowd, supporterFlags } from './crowd.js'
import { decks, stadium } from './geometry.js'
import { kinds } from './kinds.js'
import { lamps } from './lamps.js'
import { pieces } from './pieces.js'
import { pipe } from './rails-fine.js'
import { benches } from './rows.js'
import { hidden, shade } from './shade.js'
import { stepFinish } from './stands-fine.js'
import { compose } from '../../src/detail/compose.js'
import { farChairs } from '../../src/detail/far-chairs.js'
import { KIND } from '../../src/detail/mesh.js'

const times = {
  day: { expose: 0.95, stripe: 0, check: .128, light: { sky: [0.2, 0.27, 0.36], bounce: [0.24, 0.25, 0.245] } },
  cloudy: { stripe: 0, check: .103, light: { sky: [0.92, 0.95, 1.02], bounce: [0.07, 0.073, 0.078] } },
  evening: { stripe: 0, check: .097, expose: 1.4, sky: 1.25, stands: 1.5, light: { bounce: [0.036, 0.037, 0.04], top: [0.04, 0.1, 0.28], low: [0.13, 0.18, 0.27], cloud: [0.14, 0.145, 0.17, 0.72] } },
  dusk: { stripe: 0, check: .074 },
  night: { stripe: 0, check: .051, expose: 1.8, stands: 0.4, light: { bounce: [0.17, 0.18, 0.18] } }
}
const { bands, side } = stadium.shell.rooms.mowing
const mowing = `
vec3 mowing(vec2 p) {
  vec2 width = vec2(${bands[0].toFixed(2)}, ${side[0].toFixed(2)});
  vec2 outer = vec2(${bands[1].toFixed(2)}, ${side[1].toFixed(2)});
  vec2 edge = vec2(6., 3.) * width;
  vec2 cycles = sign(p) * (min(abs(p), edge) / width + max(abs(p) - edge, 0.) / outer);
  vec2 a = cycles * 3.14159, band2 = clamp(sin(a) / max(fwidth(a), vec2(.109)), -1., 1.);
  vec2 way = normalize(p - uEye.xy);
  float sun = uSunCol.r > 0. ? sunlit(vec3(p, 0.)) : 0.;
  vec2 grain = vec2(.82 * way.y, way.x * (1. + .4 * sun) - 1.04 * uSun.x * sun);
  return 1. + uCheck*dot(band2*vec2(.784,1.052),grain) * vec3(1.19, 1., 1.46);
}`
const floor = { ...pieces.floor, head: mowing, tint: 'mowing(p) * (uFlood > .5 ? vec3(.66, .8, .78) : vec3(.69, .8, .8))', paint: pieces.floor.paint + 'if (uSunCol.r <= 0.) c *= .6;' }, { rows } = decks.main

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const split = [[KIND.step], [50, 56, 64], [51, 52, 53, 54, 55, 67], range(70, 89), [91, 92, 105, 106, 107, 109, 110, 112], range(93, 104).concat(90, 108), [KIND.steel, ...range(130, 139)]]

const chairs = farChairs(benches, Object.fromEntries(Object.entries(CHAIRS).map(([kind, { far }]) => [kind, far])), { backByNormal: true })

export async function createDetail(renderer, { kit }) {
  return compose(renderer, {
    kit, shapes, pieces: { ...pieces, floor }, kinds, times, lamps, hidden, glare: 1.75, shade: shade(), crowd: crowd(), flags: supporterFlags(kit).geometry(), floors: [21, 41, 71].map(row => rows.get(row).floor),
    chairs,
    always: { sides: ['home', 0.2], empty: 0 }, pipe, poles: null, surface: { split, finish: stepFinish, pane: '.42 + .14 * (1. - abs(dot(n, normalize(uEye - vP))))' }
  })
}
