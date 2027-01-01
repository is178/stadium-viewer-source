import { shapes } from './build.js'
import { CHAIRS } from './chair.js'
import { crowd, supporterFlags } from './crowd.js'
import { d } from './geometry.js'
import { kinds } from './kinds.js'
import { bloom, lamps } from './lamps.js'
import { pieces } from './pieces.js'
import { benches } from './rows.js'
import { hidden, shade } from './shade.js'
import { compose } from '../../src/detail/compose.js'
import { farChairs } from '../../src/detail/far-chairs.js'

const tint = '(uSunCol.r > 0. ? mix(mix(vec3(.564,.6,.466), vec3(.62, .64, .6), smoothstep(20., 110., far)), vec3(.61, .6, .8) * mix(vec3(.74, .8, .72), vec3(1.14, 1.12, 1.), smoothstep(8., 110., far)), direct(vP)) : uFlood > .97 ? vec3(.345, .31, .39) : uFlood > .5 ? vec3(1.05, 1.08, 1.) : uFlood > .2 ? vec3(.5, .54, .6) : vec3(.66,.709,.468)) * mix(1., .85, smoothstep(0., .4, max(q.x - 52.5, q.y - 34.)))'
const bare = 'c *= mix(uSunCol.r > 0. ? mix(vec3(.51, .66, .31), vec3(.6, .66, .72), direct(vP)) : uFlood < .5 ? vec3(.92, .96, .68) : uFlood < .97 ? vec3(1.1, 1.2, .72) : vec3(.52, .54, .34), vec3(1.), lawn);'
const times = {
  day: { expose: 1.05, sky: 1.65, light: { top: [.14, .28, .72], low: [.78, .94, 1], sky: [.38, .54, .92], bounce: [.21, .225, .24] } },
  cloudy: { sky: .4, light: { cloud: [.68, .72, .79, 1.6] } },
  evening: { sky: 3.1, stands: .65, light: { glow: [.27, .21, .1] } },
  dusk: { expose: 1.5, sky: 1, stands: .75, light: { flood: .94, top: [.0011, .0011, .0085], low: [.09, .085, .115] } },
  night: { sky: .45, light: { bounce: [.09, .1, .125] } }
}

const floor = { ...pieces.floor, stripe:5.22, tint:tint+'* (1.+.074*way.x*clamp(sin(p.y*.419)/max(.141,fwidth(p.y)*.3),-1.,1.)*vec3(1.214,1.,1.65))', paint: `${pieces.floor.paint}\n${bare}` }

const dyed = `{ float sun = uSunCol.r > 0. ? direct(vP) : 0.; bool day = uSunCol.r > 0., violet = c.b > c.g * 2., gold = c.r > c.b * 2.;
if (violet) c *= day ? rear ? mix(vec3(.85, .72, 1.06), vec3(1.25, 1.2, 1.2), sun) : mix(vec3(.8, 1.02, 1.), vec3(1.12, .86, 1.28), sun) : uFlood < .2 ? vec3(1.12, 1.22, .98) : vec3(1.);
else if (gold) {
  if (day) c *= .83 * mix(vec3(.9, .92, .6), vec3(1.2, .95, .36), sun);
  else c *= uFlood < .2 ? vec3(1.25, 1.25, .85) : uFlood < .97 ? vec3(1.2, 1.2, .6) : vec3(.34, .37, .45);
} }
`
const chairs = farChairs(benches, Object.fromEntries(Object.entries(CHAIRS).map(([kind, { far }]) => [kind, far])), { beforeLight: dyed })

export function createDetail(renderer, { kit }) {
  return compose(renderer, {
    kit: { ...kit, shirts: 0x55246a }, shapes, pieces: { ...pieces, floor }, kinds, lamps, hidden, layers: [bloom()], times, shade: shade(), crowd: crowd(), flags: supporterFlags().geometry(), floors: [d.floor_2 + 1, d.floor_3 + 1, d.floor_4 + 1],
    chairs,
    always: { sides: ['home', 0.4], empty: 0 }, head: 'float paneAlpha = .3;', surface: { pane: 'paneAlpha' }, pipe: { gain: 'mix(.45, 1., smoothstep(5., 30., distance(vP, uEye)))' },
    poles: { back: 4.3, y: 5.7, top: 2.8, tie: 2.4, colour: 0x16172e }
  })
}
