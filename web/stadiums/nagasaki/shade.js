import * as THREE from '../../vendor/three.used.min.js'
import { bunches } from '../../src/detail/glow.js'

import { sections, section } from './geometry.js'
import { southSoffit } from './bowl.js'
import { roof, roofPlanes } from './roof.js'

export const lamps = []
roof((name, points) => {
  if (name !== 'roofLamp') return
  const at = ['x', 'y', 'z'].map(axis => points.reduce((sum, p) => sum + p[axis], 0) / points.length)
  const [x, y] = at, end = Math.abs(x) > 65
  const row = end ? (x > 0 ? 'north' : 'south') : y > 0 ? 'back' : 'main'
  lamps.push({ at, row, aim: [end ? Math.sign(x) * 32 : x * 0.72, end ? y * 0.6 : 0, 0] })
})

const f = n => n.toFixed(4)
const roofs = roofPlanes.filter(p => !p.glass).map(({ line, z }) => {
  const edges = line.map(([x, y], i) => {
    const [u, v] = line[(i + 1) % line.length]
    return `dot(q, vec2(${f(y - v)}, ${f(u - x)})) >= ${f(u * y - v * x)}`
  })
  return `q = p.xy + k * (${f(z)} - p.z); if (p.z < ${f(z)} && ${edges.join(' && ')}) return 0.;`
}).join('\n')
const groups = bunches(lamps, 37)
const tier = `
float upper(vec2 q) {
  vec2 a = abs(q);
  return max(min(-q.y - 53.85, 71. - a.x), min(a.x - 72.4, 46. - a.y));
}`
export const hidden = `${tier}
float hidden(vec3 lamp, vec3 eye) {
  if (eye.z >= 10.75) return 0.;
  vec2 a = mix(eye.xy, lamp.xy, (10.75 - eye.z) / (lamp.z - eye.z));
  return smoothstep(-.1, .1, upper(a));
}`

function rearEdge(stand) {
  const { last, tread } = sections[stand][1]
  return section(stand, 2, last).depth + tread / 2
}
const mainRear = f(rearEdge('main'))
const endRear = f((rearEdge('north') + rearEdge('south')) / 2)
const glsl = `${tier}
float bowl(vec2 p) { return max(abs(p.x) - 57.5, max(p.y - 39.9, -p.y - 39.1)); }
bool deck(vec3 p, vec2 k, float z, float x, float start, float end) {
  vec2 q = p.xy + k * (z - p.z);
  return z > p.z && abs(q.x) < x && q.y > start && q.y < end;
}
bool wall(vec3 p, vec2 k, float y, float x, float lo, float hi) {
  if (abs(k.y) < .001) return false;
  float t = (y - p.y) / k.y;
  return t > 0. && p.z + t > lo && p.z + t < hi && abs(p.x + t * k.x) < x;
}
float openSky(vec3 p, vec2 k) {
  vec2 a = p.xy + k * (10.7 - p.z);
  if (p.z < 10.7 && (a.x > 71.1 || a.x < -${f(southSoffit)}) && abs(a.x) < 78.9 && abs(a.y) < 46.85) return 0.;
  if (deck(p,k,10.8,70.,-61.5,-53.6) || wall(p,k,-53.6,66.6,10.8,11.7)) return 0.;
  if (deck(p,k,10.85,64.,50.18,56.5) || wall(p,k,50.18,63.,10.85,11.55)
      || deck(p,k,16.42,64.,50.09,57.) || deck(p,k,32.36,49.,48.05,56.5)) return 0.;
  if (wall(p,k,-${mainRear},71.,19.25,20.95) || wall(p,k,-63.35,30.5,22.1,25.3)
      || wall(p,k,-62.63,13.,16.,22.1) || deck(p,k,22.1,30.5,-69.4,-63.35)) return 0.;
  if (abs(k.x) > .01) {
    float t = (${endRear} - sign(k.x) * p.x) / abs(k.x);
    if (t > 0. && abs(p.y + k.y * t) < 46.85 && p.z + t > 18.97 && p.z + t < 20.62) return 0.;
  }
  if (k.y < -1.72 && p.y < -53.5 && p.z > 10.75 && p.z < 21. && abs(p.x) < 69. && p.y > -${mainRear}) return 0.;
  vec2 q;
  ${roofs}
  if (k.y > .001 && p.y < 54.) {
    float t = (54. - p.y) / k.y;
    if (p.z + t < 58.8 && abs(p.x + k.x * t + 3.) < (p.z + t > 32. ? 47. : 73.)) return 0.;
  }
  return 1.;
}
float sunlit(vec3 p) { return openSky(p, uSun.xy / max(uSun.z, .001)); }
float opening(vec3 p, vec3 r) { return r.z < .03 ? 0. : openSky(p, r.xy / r.z); }
vec2 ambient(vec3 p, vec3 n) {
  float deep = smoothstep(1., 28., bowl(p.xy)), face = max(0., dot(n.xy, inward(p.xy)));
  float cover = 1. - .65 * smoothstep(-3., 4., max(upper(p.xy), p.y - 54.)) * step(p.z, 10.75);
  float soffit = mix(1., .45, smoothstep(9., 18., p.z) * max(0., -n.z));
  return cover * soffit * vec2((.44 + .44 * n.z + .21 * face) * (1. - .71 * deep), .44 + .64 * face + .27 * max(-n.z, 0.));
}
vec3 indoor(vec3 p, vec3 n) {
  float h = smoothstep(7., 11., p.z);
  return uFlood * vec3(.085, .078, .07) * (h + .65 * max(-n.z, 0.));
}
float floodlight(vec3 p, vec3 n) {
  float sum = 0.;
  for (int i = 0; i < ${groups.length}; i++) {
    vec3 v = uLamp[i] - p;
    float d = max(dot(v, v), 550.);
    sum += max(0., dot(n, v)) / (sqrt(d) * d);
  }
  return sum * ${(8200 / groups.length).toFixed(3)} * mix(1., uStands, smoothstep(0., 3., p.z));
}`
export const shade = () => ({
  glsl, lamps: groups.map(g => new THREE.Vector3(...g.at)),
  suns: { day: [225, 43], cloudy: [225, 43], evening: [301, 6], dusk: [303, 1] }
})
