import * as THREE from '../../vendor/three.used.min.js'
import { d } from './geometry.js'
import { lamps, towers } from './roof.js'

const groups = lamps.filter((lamp, i) => lamp.row === 'edge' && i % 25 === 12 || lamp.row.endsWith('/3') && towers.some(([x]) => lamp.at[0] === x))
const f = n => n.toFixed(5)
const profile = (table, column) => table.slice(1).map((point, i) => {
  const x = point[0], z = point[column], start = table[i][0], h = table[i][column]
  return `if (x < ${f(x)}) return ${f(h)} + (x - (${f(start)})) * ${f((z - h) / (x - start))};`
}).join('\n')

const glsl = `
float bowl(vec2 p) { return length(vec2(max(abs(p.x) - 43., 0.), p.y)) - 61.; }
float lipHeight(float x) {
  ${profile(d.roof_lip, 2)}
  return 19.78;
}
float rearY(float x) {
  ${profile(d.roof_rearPlan, 1)}
  return -68.;
}
float roofCover(vec3 p, vec3 r) {
  if (r.z <= .001 || (p.y > -67.5 && r.y >= 0.)) return 0.;
  float s = max(.03, r.z - .155 * r.y);
  float t = max(0., (-67.5 - p.y) / min(-.001, r.y));
  if (p.y < -67.5) t = 0.;
  for (int i = 0; i < 4; i++) t = (lipHeight(p.x + r.x * t) + .155 * (p.y + 67.5) - .24 - p.z) / s;
  vec2 q = p.xy + t * r.xy;
  return t > .05 && q.y <= -67.5 && q.y > rearY(q.x) && abs(q.x) < 91.7 ? 1. : 0.;
}
float mainShadow(vec3 p) {
  if (p.z > 20. || p.y > -20. || uSun.y > -.08) return 0.;
  for (int i = 0; i < 5; i++) {
    float r = 82.87 + float(i) * 1.82;
    float width = i == 0 ? 95. : i == 1 ? 79. : i == 2 ? 64. : i == 3 ? 49. : 46.;
    float t = (-r - p.y) / uSun.y;
    for (int k = 0; k < 2; k++) {
      float x = max(0., abs(p.x + uSun.x * t - .4) - 42.75);
      t = (-sqrt(max(0., r*r - x*x)) - p.y) / uSun.y;
    }
    vec3 q = p + uSun * t;
    if (t > .2 && abs(q.x - .4) < width && q.z < 14.52 + (r - 82.87) * .585) return 1.;
  }
  return 0.;
}
float sunlit(vec3 p) {
  if (roofCover(p, uSun) > .5 || mainShadow(p) > .5) return 0.;
  if (uSun.y < -.01) {
    vec3 q = p + uSun * ((-89.1 - p.y) / uSun.y);
    if (p.y > -89. && abs(q.x + 5.5) < 37. && q.z > 16.7 && q.z < 21.4) return 0.;
  }
  return 1.;
}
float opening(vec3 p, vec3 r) { return smoothstep(0., .03, r.z) * (1. - roofCover(p, r)); }
vec2 ambient(vec3 p, vec3 n) {
  float covered = smoothstep(65., 77., -p.y) * step(rearY(p.x),p.y) * step(p.z, lipHeight(p.x));
  float roof = step(16., p.z) * step(p.y, -67.) * (1. - smoothstep(0., .55, n.z));
  return vec2((.54 + .42 * n.z) * (1. - .7 * covered), (.49 + .23 * max(0., -n.z)) * (1. - .42 * covered)) * (1. - .46 * roof);
}
float floodlight(vec3 p, vec3 n) {
  float lightSum = 0.;
  for (int i = 0; i < ${groups.length}; i++) {
    vec3 v = uLamp[i] - p;
    lightSum += 1750. * (.06 + max(0., dot(normalize(v), n))) / max(dot(v,v), 4800.);
  }
  float back = smoothstep(43., 77., abs(p.y));
  return lightSum * (1. - .68 * back) * (1. - smoothstep(97., 157., length(p.xy)));
}`

export const shade = () => ({ glsl, lamps: groups.map(({ at }) => new THREE.Vector3(...at)) })
