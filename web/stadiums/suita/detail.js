import { shapes } from './build.js'
import { CHAIRS } from './chair.js'
import { crowd, supporterFlags } from './crowd.js'
import { d, stadium } from './geometry.js'
import { finish, kinds } from './kinds.js'
import { lamps, hidden } from './lamps.js'
import { pieces } from './pieces.js'
import { benches } from './rows.js'
import { shade } from './shade.js'
import { compose } from '../../src/detail/compose.js'
import { EXTRA } from '../../src/detail/extras.js'
import { farChairs } from '../../src/detail/far-chairs.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const { rooms, turf } = stadium.shell
const { apronX, apronY, apron, paving, main } = rooms.ground
const [x, y] = turf.lawn, f = n => n.toFixed(4)
const colour = ([r, g, b], light) => { const hex = albedo(r << 16 | g << 8 | b, light); return `vec3(${[16, 8, 0].map(k => f(((hex >> k & 255) / 255) ** 2.2))})` }
const grey = [paving[0] * 1.1, paving[1], paving[2] * .87].map(Math.round)
const ground = {
  size: [2 * d.front_wall_short, 2 * d.front_wall_long], edge: 0,
  head: `vec2 swath(vec2 p) { vec2 a = p * ${f(2 * Math.PI / turf.mowing)}; return clamp(-sin(a) / max(fwidth(a), vec2(.12)), -1., 1.); }
    vec3 mowing(vec2 p) { vec2 s = swath(p), lean = normalize(p - uEye.xy); return 1. + uCheck * (uSunCol.r>0.?1.26:uFlood>.8?1.42:1.07)*dot(s,lean.yx) * vec3(1.3, 1., 2.1); }`,
  paint: `lawn = inside(max(q.x - ${f(x)}, q.y - ${f(y)}));
    float grass = inside(max(q.x - ${f(apronX)}, p.y - ${f(apronY)}));
    float beside = inside(q.x - ${f(apronX)}) * max(inside(p.y + ${f(y)}), inside(${f(apronY)} - p.y));
    c = mix(mix(${colour(grey, 1)}, ${colour(apron, 1.6)}, grass), ${colour(main, .9)}, beside) * grain;
    spread = uFlood > .5 ? mix(.8, mix(1.3, .46, smoothstep(6., 38., q.y)), lawn) : 1.;
    wet = .16;`,
  tint: 'mowing(p) * (uSunCol.r > 0. ? mix(vec3(.6,.515,.46), vec3(.425,.481,.704), smoothstep(.3, .7, uSun.z)) : uFlood < .2 ? vec3(.54,.68,.42) : mix(mix(vec3(1.05,.9,.48), vec3(1.06,1.1,.6), smoothstep(.56, .85, uFlood)), vec3(1.,1.,.97), smoothstep(.85, 1.2, uFlood)))'
}
const times = {
  day: { expose: .96, sky: 1.33, stripe: 0, check: .09, light: { sky: [.5,.66,.95], bounce: [.135,.15,.175], sunCol: [3,2.95,2.44] } },
  cloudy: { expose: 1.18, sky: .61, stripe: 0, check: .105, stands: .42, light: { sky: [1.02,1.04,1.1], bounce: [.2,.21,.25], flood: .08, haze: [.32,.4,.52,.000045] } },
  evening: { expose: 1.35, sky: 1.55, stripe: 0, check: .062, stands: .4, light: { flood: .56, sky: [.18,.19,.25], bounce: [.061,.067,.078], top: [.012,.048,.262], low: [.312,.327,.27], fade: [2.95,2.6,3,.5], glow: [.115,.07,.01], cloud: [.18,.22,.27,.12] } },
  dusk: { expose: 1.8, sky: 1.2, stands: .58, stripe: 0, check: .062, light: { flood: .85, top: [.022,.04,.17], low: [.13,.17,.32] } },
  night: { expose: 2.05, sky: .6, stands: .5, stripe: 0, check: .025, light: { flood: 1.24, bounce: [.064,.065,.062] } }
}
const low = [1.42, .95, .42], full = times.day.light.sunCol, lamplit = { flood: .06, sky: [.42, .51, .65], bounce: [.1, .11, .12], cloud: [.78, .84, .94, .14], top: [.064, .098, .205], low: [.479, .596, .856], fade: [5, 4, 2.6, .23], glow: [.44, .3, .1] }
function warmth(look) {
  const altitude = look.sun?.[1] ?? 90, k = Math.min(1, Math.max(0, (altitude - 12) / 22))
  if (look.time === 'day' && altitude < 8.3) return { ...look, time: 'evening' }
  return (look.time ?? 'day') === 'day' && k < 1 ? { ...look, light: { sunCol: low.map((v, i) => v + (full[i] - v) * k), ...altitude < 25 ? lamplit : {}, ...look.light } } : look
}
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => i + a)
const split = [[KIND.step, KIND.concrete], [EXTRA.aisle], [KIND.steel, 100], range(50, 64), range(70, 85), [90, 99], range(91, 98)]

export async function createDetail(renderer, { kit }) {
  const detail = await compose(renderer, {
    kit, shapes, pieces, kinds, lamps, hidden, glare:1.237, shade: shade(), crowd: crowd(), flags: supporterFlags().geometry(),
    chairs: farChairs(benches, Object.fromEntries(Object.entries(CHAIRS).map(([kind, { far }]) => [kind, far])), { gap: .64 }),
    floors: [d.lower_walk, d.upper_walk, d.levels[5]].map(h => h + d.pitch_offset),
    ground, poles: rooms.poles, times, head: 'float opacity = .3;', surface: { split, finish, pane: 'opacity', clothFront: 'id < 0. ? vec2(0., -1.) : vec2(-sign(vP.x), 0.)' }, pipe: { gain: 'mix(.3, 1., smoothstep(.5, 1., uFlood))' },
    always: { sides: ['home', .43], reserved: 0 }
  })
  return { ...detail, setLook: (look = {}) => detail.setLook(warmth(look)) }
}
