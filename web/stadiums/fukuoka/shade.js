import * as THREE from '../../vendor/three.used.min.js'
import { shapes } from './build.js'
import { d } from './geometry.js'
import { sunCode, sunMap } from './sun-map.js'
import { facing } from '../index.js'
import { bunches } from '../../src/detail/glow.js'

const n = v => v.toFixed(5), vec = v => 'vec3(' + v.toArray().map(n) + ')'
const groups = bunches(shapes.lamps, 27)
const total = groups.reduce((s, g) => s + g.power, 0)
const lights = groups.map(g => new THREE.Vector3(...g.at))
const aim = groups.map((g, i) => vec(new THREE.Vector3(...g.aim).sub(lights[i]).normalize()))
const glsl = `
${sunCode}
float bowl(vec2 p) { return max(abs(p.x) - ${n(d.end_first)}, abs(p.y) - (p.y < 0. ? ${n(d.main_first)} : ${n(d.back_first)})); }
float eave(float x) { const float r = ${n(d.arch_radius)}; return ${n(d.arch_top - d.arch_depth)} - r + sqrt(max(1., r * r - x * x)); }
float covered(vec3 p) {
  float side = smoothstep(${n(d.arch_front - 16)}, ${n(d.arch_front + 21)}, abs(p.y));
  float ends = 1. - smoothstep(62., ${n(d.arch_span / 2)}, abs(p.x));
  return side * ends * (1. - smoothstep(eave(p.x), eave(p.x) + 5., p.z));
}
float opening(vec3 p, vec3 r) {
  float t = (eave(p.x) - p.z) / max(.001, r.z);
  vec2 hit = abs(p.xy + r.xy * max(0., t));
  return smoothstep(.01, .08, r.z) * (t > 0. && hit.x < ${n(d.arch_span / 2)} && hit.y > ${n(d.arch_front)} && hit.y < 87. ? 0. : 1.);
}
vec2 ambient(vec3 p, vec3 n) {
  float face = max(0., dot(inward(p.xy + vec2(.01)), n.xy));
  float lid = covered(p), outside = smoothstep(2., 10., -bowl(p.xy));
  return vec2((.32 + .26 * n.z + .095 * face + .08 * outside) * (1. - .79 * lid),
              (.52 + .44 * face) * (.92 - .27 * n.z) * (1. - .36 * lid));
}
const vec3 AIM[${groups.length}] = vec3[${groups.length}](${aim});
const float POWER[${groups.length}] = float[${groups.length}](${groups.map(g => n(g.power / total))});
float floodlight(vec3 p, vec3 n) {
  float e = 0.;
  for (int i = 0; i < ${groups.length}; i++) {
    vec3 d = uLamp[i] - p;
    float r2 = max(1., dot(d,d));
    d *= inversesqrt(r2);
    float beam = smoothstep(.25, .89, dot(AIM[i], -d));
    e += POWER[i] * max(0., dot(n,d)) * beam / max(r2, 1150.);
  }
  return e * (p.z < .5 ? 8700. : 9300. * uStands);
}
float hiddenLight(vec3 p) { return smoothstep(43., 52., abs(p.y)) * (1. - smoothstep(63., 85., abs(p.x))); }
vec3 indoor(vec3 p, vec3 n) {
  return vec3(.105, .09, .074) * uFlood * hiddenLight(p) * (.46 + .54 * max(0., -n.z));
}`

export const hidden = `
float hidden(vec3 lamp, vec3 eye) {
  return smoothstep(${n(d.arch_front - 0.5)}, ${n(d.arch_front + 0.5)}, eye.y * sign(lamp.y));
}`
const north = facing.fukuoka, day = [215 - north, 42]
export const suns = { day, cloudy: day, evening: [277 - north, 6], dusk: [282 - north, 1] }
export const shade = () => ({ glsl, lamps: lights, suns, ...sunMap() })

export function bloom() {
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  for (const key of ['at', 'aim']) {
    const xyz = shapes.lamps.flatMap(lamp => lamp[key])
    geometry.setAttribute(key, new THREE.InstancedBufferAttribute(new Float32Array(xyz), 3))
  }
  geometry.instanceCount = shapes.lamps.length
  const varying = 'varying vec2 vQ; varying float vLight;'
  return {
    geometry, order: 1001, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    fragmentHead: varying,
    vertexHead: `${varying} attribute vec3 at, aim; uniform vec3 uEye; uniform float uFlood;\n${hidden}`,
    vertexMain: `
vec3 bulb = at - vec3(0., sign(at.y) * .12, .18);
vec3 dir = normalize(uEye - bulb), right = normalize(cross(vec3(0.,0.,1.), dir));
float align = max(0., dot(dir, normalize(aim - at)));
float blaze = .5 + .5 * sin(at.x * 2.462 + 11. * dir.x + 5. * at.z);
float direct = pow(align, 15.) * (.19 + 2.35 * blaze * blaze);
float amount = smoothstep(.02, .09, uFlood) * (1. - smoothstep(.45, .78, uFlood));
vLight = amount * (1. - hidden(at, uEye)) * (.38 * align + 1.52 * direct);
vQ = position.xy;
float range = min(3.1, length(bulb - uEye) * .024);
vec3 corner = (right * vQ.x + cross(dir, right) * vQ.y) * range;
gl_Position = vLight > .003 ? place(bulb + dir * 2.3 + corner) : vec4(0.,0.,2.,1.);`,
    paint: `
float r = length(vQ);
float glow = (2.31 * exp(-r * r * 57.) + .22 * exp(-r * 4.8)) * (1. - smoothstep(.67, 1., r));
gl_FragColor = vec4(vec3(1., .95, .82) * glow * vLight, 1.);`
  }
}
