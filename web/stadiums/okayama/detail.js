import { compose } from '../../src/detail/compose.js'
import { farChairs } from '../../src/detail/far-chairs.js'
import { shapes } from './build.js'
import { pieces } from './pieces.js'
import { crowd } from './crowd.js'
import { benches, looks } from './rows.js'
import { lamps } from './roof.js'
import { shade } from './shade.js'

const ground = {
  size: [420, 370], edge: 140, tint: 'vec3(.49, .46, .46)',
  paint: `
float r = length(vec2(max(q.x - 42.195, 0.), q.y));
float corner = length(max(q - vec2(50.3, 30.8), 0.));
lawn = 1. - smoothstep(5.35, 5.48, corner);
vec3 track = vec3(.173, .06, .054);
vec3 mat = vec3(.07, .123, .064);
c = mix(track, mat, smoothstep(47.5, 48., r)) * grain;
if (q.y > 47.8 && q.y < 54.5 && q.x < 29.) {
  c = track * grain;
  c = mix(c, vec3(.54), band(q.y - 49., .055) + band(q.y - 53., .055));
}
if (q.y > 48. && q.y < 54.5 && abs(q.x - 25.) < 5.) c = vec3(.42, .39, .32) * grain;
if (p.y < -36.3 && p.y > -62. && (q.x < 2. || (q.y > 43. && abs(q.x - 15.) < 5.2))) c = mat * grain;
if (r > 36.42 && r < 47.58) {
  float lane = (r - 36.5) / 1.22;
  float rule = band((lane - floor(lane + .5)) * 1.22, .05);
  if (q.x > 55. && q.x < 68.) rule = max(rule, band(q.y - .066 * q.x, .065));
  if (q.x > 31. && q.x < 42.2 && abs(fract(lane) - .5) < .21) rule = max(rule, band(q.x - 33. - 2. * fract(lane), .06));
  if (q.x < 42.2) rule = max(rule, band(q.x - 40., .07));
  if (p.y >= 0. || (q.x > 2. && (q.y < 43. || abs(q.x - 15.) > 5.2))) c = mix(c, vec3(.66), rule);
}
if (r > 56.) c = mix(c, vec3(.18, .17, .15) * grain, .45);
`
}

export function createDetail(renderer, { kit }) {
  return compose(renderer, {
    times: {
      day: { expose: .73, sky: .94, stripe: .14, light: { sunCol: [2.55, 2.29, 1.88], sky: [.31, .42, .66], haze: [.23, .27, .31, .000042] } },
      night: { expose: 1.32, stands: .42 }
    },
    kit, shapes, pieces, lamps, shade: shade(), crowd: crowd(), floors: [4, 9, 16],
    chairs: farChairs(benches, looks, { gap: .76 }), ground
  })
}
