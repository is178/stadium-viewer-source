import { EXTRA } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'

const step = `if (kind == ${KIND.step}) {
  bool tread = n.z > .5, night = uFlood > .5; float away = smoothstep(14., 45., far); c *= .8 + .3 * fbm(vec2(u.x * .7, vP.z * 1.3));
  shade = tread ? mix(night ? .62 : .8, night ? .4 : .5, smoothstep(.1, .8, u.y)) : .5; sunny = tread ? mix(.6, .3, smoothstep(.45, .8, u.y)) : .3; if (uSunCol.r > 0.) { shade *= .42; sunny *= 1.12; }
  c = mix(c, night ? vec3(.05, .055, .06) : vec3(.24, .245, .25), away * (tread ? .55 : .9)); shade = night ? shade * mix(1., .6, away) : mix(shade, .65, away);
}`
export const kinds = [step]

export const finish = `float eve = uSunCol.r > 0. ? 0. : smoothstep(.2, .56, uFlood) * (1. - smoothstep(.56, .85, uFlood));
if (kind != ${KIND.seat} && kind != 13) spill = kind > 89 && kind < 101 ? vec2(0.) : vec2(1., kind == ${KIND.step} ? 3. - 3. * smoothstep(14., 45., far) : 0.);
if ((uFlood < .5 || eve > 0.) && kind != ${KIND.seat} && kind != 13 && (kind < 90 || kind > 100)) {
  bool day = uSunCol.r > 0., aisle = kind == ${EXTRA.aisle}, tread = kind == ${KIND.step};
  float middle = smoothstep(8., 11., vP.z), high = smoothstep(15., 18., vP.z);
  if (kind == ${EXTRA.pane}) add *= .45;
  lift = day ? mix(mix(1., 1.25, middle), tread ? 1.25 : kind == 51 ? 2.8 : 2.1, high) * (aisle ? mix(2.3, 3., high) : 1.) : mix(aisle ? 1.7 : 1., aisle ? 3.2 : 2.2, eve);
}`
