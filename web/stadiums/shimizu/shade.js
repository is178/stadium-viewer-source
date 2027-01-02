import * as THREE from '../../vendor/three.used.min.js'
import { lamps } from './roof.js'

const cover = `
float slab(vec3 p, vec3 r, vec4 bounds, float front, float slope) {
  float along = r.z - r.y * slope;
  if (abs(along) < .0001) return 0.;
  float t = (front + (p.y - bounds.y) * slope - p.z) / along;
  vec2 at2 = p.xy + r.xy * t;
  vec2 over = max(bounds.xy - at2, at2 - bounds.zw);
  return t < .05 ? 0. : 1. - smoothstep(-.06, .06, max(over.x, over.y));
}
float coverAt(vec3 p, vec3 r) {
  float mainRoof = slab(p, r, vec4(-12.15, -67.87, 12.15, -52.89), 18.73, .093);
  float backRoof = slab(p, r, vec4(-16.66, 46.08, 70.75, 63.46), 20.44, -.104);
  vec3 side = vec3(p.y, abs(p.x), p.z), way = vec3(r.y, sign(p.x) * r.x, r.z);
  float upper = p.x > 0. ? slab(side, way, vec4(-38.5, 71., 38.5, 91.), 5.88, .55) : slab(side, way, vec4(-38.5, 69.29, 38.5, 89.), 6.4, .51);
  return max(max(mainRoof, backRoof), upper);
}`

export const hidden = cover + `
float hidden(vec3 lamp, vec3 eye) { return coverAt(eye, normalize(lamp - eye)); }`

const glsl = cover + `
float bowl(vec2 p) { return max(max(-71.3 - p.x, p.x - 68.8), max(-40.5 - p.y, p.y - 39.3)); }
float wall(vec3 p, vec3 r, float back, float left, float right, float top) {
  if (abs(r.y) < .0001) return 0.;
  float t = (back - p.y) / r.y;
  float x = p.x + r.x * t, soft = .01 + max(0., t) * .004;
  return t < .03 || x < left || x > right ? 0. : 1. - smoothstep(-soft, soft, p.z + t * r.z - top);
}
float panelShade(vec3 p, vec2 a, vec2 b, vec2 top, float bottom) {
  vec2 width = b - a, perp = vec2(-width.y, width.x);
  float along = dot(uSun.xy, perp);
  if (abs(along) < .0001) return 0.;
  float t = dot(a - p.xy, perp) / along;
  vec3 q = p + uSun * t;
  float k = dot(q.xy - a, width) / dot(width, width);
  if (t < .03 || k < 0. || k > 1.) return 0.;
  float soft = .01 + t * .004;
  return 1. - smoothstep(-soft, soft, max(q.z - mix(top.x, top.y, k), bottom - q.z));
}
float sunlit(vec3 p) {
  float dark = coverAt(p, uSun);
  dark = max(dark, panelShade(p, vec2(97.85, 13.19), vec2(97.34, -7.16), vec2(31.305), 17.305));
  dark = max(dark, panelShade(p, vec2(-57.46, -53.04), vec2(-71.65, -43.74), vec2(31.63), 22.));
  dark = max(dark, panelShade(p, vec2(69.53, -43.5), vec2(43.95, -62.47), vec2(5.52, 15.46), 0.));
  dark = max(dark, panelShade(p, vec2(-69.53, -43.5), vec2(-44.35, -62.47), vec2(5.52, 15.46), 0.));
  float end = uSun.y > 0. ? 38.5 : -38.5;
  dark = max(dark, panelShade(p, vec2(71., end), vec2(90.82, end), vec2(7.97, 18.65), 0.));
  dark = max(dark, panelShade(p, vec2(-69.29, end), vec2(-88.67, end), vec2(7.61, 18.38), 0.));
  dark = max(dark, wall(p, uSun, -62.5, -44.3, 43.9, 15.45));
  dark = max(dark, wall(p, uSun, -62.47, -9.74, 8.98, 17.3));
  dark = max(dark, wall(p, uSun, 56.89, -16.93, 17.27, 16.54));
  dark = max(dark, wall(p, uSun, 52.4, -68.1, -16.93, 9.6));
  dark = max(dark, wall(p, uSun, 61.68, 17.27, 69.36, 12.96));
  dark = max(dark, wall(p.yxz, uSun.yxz, -88.67, -38.5, 38.5, 18.38));
  dark = max(dark, wall(p.yxz, uSun.yxz, 90.8, -38.5, 38.5, 18.6));
  return 1. - dark;
}
vec2 ambient(vec3 p, vec3 n) {
  float side = smoothstep(68., 74., abs(p.x)) * (1. - smoothstep(5., 8., p.z));
  float under = max(side, max(step(46., p.y) * step(-16.66, p.x) * step(p.z, 18.), step(p.y, -53.) * step(abs(p.x), 12.) * step(p.z, 18.)));
  return vec2((.46 + .43 * n.z) * (1. - .74 * under), (.89 - .38 * n.z) * (1. - .28 * under));
}
float opening(vec3 p, vec3 r) { return smoothstep(.07, .42, r.z) * (1. - coverAt(p, r)); }
float glare(vec3 p) { return uFlood > .5 ? 1. : 0.; }
float floodlight(vec3 p, vec3 n) {
  float lightAt = 0.;
  for (int i = 0; i < 4; i++) {
    vec3 v = uLamp[i] - p;
    float d = length(v);
    lightAt += max(dot(n, v) / d, 0.) / max(900., d * d);
  }
  float field = pow(6000. * lightAt, .4);
  return mix(field, 1750. * uStands * lightAt, smoothstep(-2., 1., bowl(p.xy))) * (1. - .96 * smoothstep(18., 36., bowl(p.xy)));
}`

export function shade() {
  const towers = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sy]) => {
    const group = lamps.filter(({ at }) => at[0] * sx > 0 && at[1] * sy > 0)
    return group.reduce((sum, { at }) => sum.add(new THREE.Vector3(...at)), new THREE.Vector3()).divideScalar(group.length)
  })
  return { glsl, lamps: towers, suns: { day: [276, 38], cloudy: [276, 38], evening: [3, 6], dusk: [8, 1] } }
}
