import { shapes } from './build.js'
import { CHAIRS } from './chair.js'
import { crowd } from './crowd.js'
import { lamps } from './lamps.js'
import { pieces } from './pieces.js'
import { benches } from './rows.js'
import { hidden, shade } from './shade.js'
import { finish } from './stands-fine.js'
import { compose } from '../../src/detail/compose.js'
import { farChairs } from '../../src/detail/far-chairs.js'

const times = {
  day: { expose: 1, sky: 1.15, stripe: 0, check: 1, light: { haze: [0.24, 0.38, 0.56, 0.000038], sunCol: [3.5, 3.27, 2.74], sky: [0.46, 0.56, 0.8], bounce: [0.114, 0.103, 0.084] } },
  cloudy: { stripe: 0, check: 0.8 },
  evening: { stripe: 0, check: 0.6 },
  dusk: { expose: 1.5, stands: 0.8, stripe: 0, check: 0.3 },
  night: { stands: 0.5, stripe: 0, check: 0.35 }
}

const pipe = {
  head: `
float facing(vec3 side, vec3 face) { vec2 s = vec2(dot(uSun, side), dot(uSun, face)); float l = max(length(s), 1e-4), k = clamp(s.y / l, -1., 1.); return l * ((3.1416 - acos(k)) * k + sqrt(1. - k * k)) * .25; }
vec3 onTop(vec3 c, vec3 p, vec3 side, vec3 face) { return p.z < 33.9 ? c * uBounce * 3. : c * (uSunCol * facing(side, face) + uSky * .3 + uBounce); }
vec3 onBench(vec3 c, vec3 p, float across, vec3 side, vec3 face) {
  vec3 n = normalize(side * across + face * sqrt(max(1. - across * across, 0.))), v = normalize(uEye - p); float near = smoothstep(1.2, .3, fwidth(across)), sun = sunlit(p); c *= 1. - .72 * smoothstep(-50.05, -50.35, p.y) * smoothstep(-.05, .3, dot(v.xy, inward(p.xy)));
  return c * (uSunCol * sun * mix(facing(side, face), max(dot(n, uSun), 0.), near) + uSky * (.35 + .25 * n.z) + uBounce * 2.) + uSunCol * sun * near * .4 * pow(max(dot(reflect(-v, n), uSun), 0.), 30.);
}
vec4 polish(vec3 c, vec3 p, float across, vec3 side, vec3 face) {
  if (uSunCol.r <= 0.) return vec4(0.); if (bowl(p.xy) < -1.5) return vec4(onBench(c, p, across, side, face), 1.); if (p.z > 32.5) return vec4(onTop(c, p, side, face), 1.); if (darkPaint(c)) return vec4(matte(c, p, normalize(side * across + face * sqrt(max(1. - across * across, 0.)))), 1.); Around a = around(p); vec3 v = normalize(p - uEye);
  float wide = fwidth(across), low = clamp(across - wide * .5, -.97, .6), high = clamp(across + wide * .5, -.6, .97); vec3 seen = vec3(0.);
  for (float i = .5; i < 5.; i++) { float t = mix(low, high, i / 5.); seen += scenery(p, reflect(v, side * t + face * sqrt(1. - t * t)), a) / 5.; }
  return vec4(c * 8.1 * seen * mix(1., .4, smoothstep(2.5, 8., wide)) * mix(1., mix(.5, 1., a.sun), smoothstep(25., 50., distance(p, uEye))), 1.);
}`,
  gain: '(uSunCol.r > 0. ? mix(.6, 1., sunlit(vP)) : 1.)',
  mirror: 'polish(vC, vP, vAcross, normalize(vSide), normalize(vFace))'
}

export async function createDetail(renderer, { kit }) {
  return compose(renderer, {
    kit, shapes, pieces, times, lamps, hidden, shade: shade(), crowd: crowd(), floors: [12, 25],
    chairs: farChairs(benches, Object.fromEntries(Object.entries(CHAIRS).map(([kind, { base, sheets }]) => [kind, { colour: base, sheets }])), { gap: 0.35 }),
    pipe, poles: null, cornerCloth: (u, v) => (u < .5) === (v < .5) ? 0xf1f2e7 : 0x212331, surface: { finish, pane: 'canopyVeil' }
  })
}
