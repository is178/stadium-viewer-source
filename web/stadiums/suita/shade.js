import * as THREE from '../../vendor/three.used.min.js'
import { d, stadium } from './geometry.js'
import { cover } from './lamps.js'
import { lamps, rearHeight, roofPanels, sides } from './roof.js'
import { bunches } from '../../src/detail/glow.js'

const north = 15.6, noon = [221.6 - north, 66]
const suns = { day: noon, cloudy: noon, evening: [290 - north, 6], dusk: [294 - north, 1] }
const { stands, roof: { edge, truss, grid } } = stadium.shell
const [long, , short] = sides, f = x => x.toFixed(4)
const glass = roofPanels.find(p => p.name === 'roof_glass')
const end = truss.nodes.at(-1)[0], glazing = truss.sum - end, rim = short.z(0, short.front)
const flood = lamps.filter(l => !l.row.startsWith('reverse')).map(l =>
  ({ ...l, row: l.row.startsWith('corner') ? l.row.slice(0, -2) : l.row.slice(0, -1) + Math.round(l.at[0] / (long.limit * .6)) }))
const groups = bunches(flood, 100)
const scale = groups.reduce((sum, { at, power }) => sum + power * at[2] / Math.hypot(...at) ** 3, 0)
const beam = (side, count) => `steel(q.${side.long ? 'y' : 'x'}, k.${side.long ? 'y' : 'x'}, q.${side.long ? 'x' : 'y'}, k.${side.long ? 'x' : 'y'}, ${f(side.chord)}, ${f(side.limit)}, ${f(count)})`
const glsl = cover + `
float lift = 1.;
vec2 spill = vec2(1.);
float foot = 0.;
float blur(vec2 k, float z) { return .00465 * max(z - foot, .1) * sqrt(1. + dot(k, k)); }
float bar(float d, float width, float w) { return (clamp(d + width, -w, w) - clamp(d - width, -w, w)) / (2. * w); }
float steel(float s, float ds, float u, float du, float chord, float extent, float count) {
  if (abs(ds) < .0001) return 1.;
  float z = (sign(ds) * chord - s) / ds;
  if (z < ${f(truss.straightBase - truss.section)} || z > ${f(truss.straightTop + truss.section)}) return 1.;
  float x = u + z * du;
  if (abs(x) > extent) return 1.;
  float a = abs(x) / extent;
  float top = mix(${f(truss.straightTop)}, ${f(truss.nodes[1][2])}, a);
  float base = mix(${f(truss.straightBase)}, ${f(truss.nodes[1][1])}, a);
  float t = abs(fract((x / extent + 1.) * .5 * count) * 2. - 1.);
  float width = ${f(truss.section/2)} * (1. + 1. / abs(ds)), w = blur(vec2(ds, du), z) * sqrt(1. + 1. / (ds * ds));
  return (1. - bar(z - top + ${f(truss.section/2)}, width, w)) * (1. - bar(z - base - ${f(truss.section/2)}, width, w)) *
    (1. - bar(z - mix(base + ${f(truss.section/2)}, top - ${f(truss.section/2)}, t), ${f(truss.web)} * (1. + abs(du/ds)), w));
}
bool hip(vec2 q, vec2 k) {
  vec2 top = q + k * ${f(truss.nodes[2][2])};
  vec2 diag = sign(top);
  if (dot(top, diag) < ${f(truss.sum)}) return false;
  float z = (${f(truss.sum)} - dot(q, diag)) / max(.0001, dot(k, diag));
  float x = abs(q.x + z * k.x);
  float peak = ${f(truss.nodes[2][2])};
  float central = abs(x - ${f(truss.nodes[2][0])});
  float side = ${f(truss.nodes[3][0] - truss.nodes[2][0])};
  float wing = ${f(end - truss.nodes[3][0])};
  float h = mix(peak, ${f(truss.nodes[3][2])}, min(1., central / side));
  h = mix(h, ${f(truss.nodes[4][2])}, max(0., (central - side) / wing));
  return z >= ${f(truss.nodes[0][1])} && z < h;
}
float glassRoof(vec2 q, vec2 k) {
  float z = (${f(short.z(0, short.front))} + (q.x + ${f(short.front)}) * ${f(edge.slope)}) / max(1. - ${f(edge.slope)} * k.x, .1);
  vec2 a = q + z * k;
  float outwards = -a.x - ${f(short.front)};
  float inner = min(${f(end)} + a.x, mix(${f(short.span)}, ${f(glazing)}, outwards / ${f(end - short.front)}) - abs(a.y)), rim = blur(k, z) * sqrt(1. + .5 * dot(k, k));
  if (outwards < 0. || inner < -rim) return 0.;
  const float pitch = ${f((short.chord - short.front)/3)}, bay = ${f(d.bay)};
  vec2 v = a - k * vec2(${f(grid.cross[1]/2)}, ${f(grid.girder[1]/2)}), low = a - k * ${f(grid.girder[1])}, w = blur(k, z) * sqrt(1. + k * k);
  float s = -v.x - ${f(short.front)}, row = mod(-low.x - ${f(short.front)}, 3. * pitch), side = abs(mod(low.y + .5 * bay, bay) - .5 * bay);
  float diagonal = ((row < 2. * pitch ? abs(row - pitch) : 3. * pitch - row) * .5 * bay - side * pitch) / length(vec2(.5 * bay, pitch));
  float open = (1. - bar(abs(mod(v.y, bay) - .5 * bay), ${f(grid.girder[0]/2)} + ${f(grid.girder[1]/2)} * abs(k.y), w.y)) *
    (1. - bar(abs(mod(s + .5 * pitch, pitch) - .5 * pitch), ${f(grid.cross[0]/2)} + ${f(grid.cross[1]/2)} * abs(k.x), w.x)) *
    (1. - bar(diagonal, ${f(grid.brace/2)}, .5 * (w.x + w.y))) *
    (1. - bar(abs(mod(a.y + .125 * bay, .25 * bay) - .125 * bay), ${f(grid.sash/2)} + ${f(grid.sash)} * abs(k.y), w.y)) *
    (1. - bar(abs(mod(-a.x - ${f(short.front)}, pitch) - .5 * pitch), ${f(grid.sash/2)} * (1. + abs(k.x)), w.x));
  return ${f(glass.transmission)} * open * smoothstep(-rim, rim, inner);
}
float sunlit(vec3 p) {
  if (uSun.z <= 0.) return 0.;
  if (p.z > ${f(truss.straightTop)}) return 1.;
  vec2 k = uSun.xy / uSun.z, q = p.xy - k * p.z;
  if (gallery(p, k, ${f(rearHeight)}) || bridge(p, k)) return 0.;
  foot = p.z;
  vec2 under = q + k * ${f(edge.short[0][1])};
  vec2 upper = q + k * ${f(edge.long[0][1] + edge.beam + edge.slot + edge.cap)};
  float w = blur(k, ${f(edge.short[0][1])}) * sqrt(1. + .5 * dot(k, k));
  float shut = p.z < ${f(truss.straightBase)} ? smoothstep(-w, w, max(aperture(under), aperture(upper))) : 0.;
  float open = mix(1., shut > 0. && under.x < -${f(short.front - 1)} ? glassRoof(q, k) : 0., shut);
  if (open <= 0. || hip(q, k)) return 0.;
  return open * ${beam(short,truss.shortV)} * (shut < 1. ? ${beam(long,truss.longV)} : 1.);
}
float opening(vec3 p, vec3 r) {
  if (r.z <= 0.) return 0.;
  vec2 k = r.xy / r.z;
  if (gallery(p, k, ${f(rearHeight)})) return 0.;
  return 1. - smoothstep(-1., 1., aperture(p.xy + k * (${f(short.z(0, short.front))} - p.z)));
}
vec3 edge2(vec3 a, vec3 b) {
  float x = dot(a, b), y = abs(x), v = (.8543985 + (.4965155 + .0145206 * y) * y) / (3.417594 + (4.1616724 + y) * y);
  return cross(a, b) * (x > 0. ? v : .5 * inversesqrt(max(1. - x * x, 1e-7)) - v);
}
vec3 lens(vec3 p, vec4 near, vec4 far, float z) {
  vec3 a = normalize(vec3(near.xy, z) - p), b = normalize(vec3(near.zw, z) - p), c = normalize(vec3(far.xy, z) - p), d = normalize(vec3(far.zw, z) - p);
  return edge2(a, b) + edge2(b, c) + edge2(c, d) + edge2(d, a);
}
float seen(vec3 v, vec3 n) { float l = length(v); return max(0., (l * l + dot(v, n)) / (l + 1.)); }
float lid(vec3 p, float s) {
  if (p.x > ${f(d.front_wall_short)} && abs(p.y) < ${f(stands.home.half)}) return p.z < ${f(stands.home.underside[1])} && s > ${f(d.north_upper_start)} ? (${f(stands.home.underside[1])} - p.z) / (s - ${f(d.north_upper_start)}) : 99.;
  ${stands.balcony.underside.map((z, i) => `if (p.z < ${f(z)} && s > ${f(d.balcony_edges[i])}) return (${f(z)} - p.z) / (s - ${f(d.balcony_edges[i])});`).join(' ')}
  return 99.;
}
vec2 skyPart(vec3 p, vec3 n) {
  float above = lid(p, tiers(p.xy)), open = 1.;
  if (above < 90.) {
    vec2 q = abs(p.xy), near = q - vec2(${f(short.front)}, ${f(long.front)}), far = q + vec2(${f(short.front)}, ${f(long.front)});
    float up = ${f(rim)} - p.z, low = up / (near.x > near.y ? far.x : far.y);
    open = smoothstep(low * .7, max(up / max(max(near.x, near.y), .5), low * 1.2), above);
  }
  float sky = seen(lens(p, vec4(-${f(short.front)}, -${f(long.front)}, ${f(short.front)}, -${f(long.front)}), vec4(${f(short.front)}, ${f(long.front)}, -${f(short.front)}, ${f(long.front)}), ${f(rim)}), n) * open;
  float glass = p.x < 0. ? seen(lens(p, vec4(-${f(end)}, -${f(glazing)}, -${f(short.front)}, -${f(short.span)}), vec4(-${f(short.front)}, ${f(short.span)}, -${f(end)}, ${f(glazing)}), ${f(rim - .4)}), n) * open * open : 0.;
  return vec2(sky * .91, glass);
}
vec2 ambient(vec3 p, vec3 n) {
  bool day = uSunCol.r > 0.;
  float inside = max(dot(n.xy, inward(p.xy + .001)), 0.);
  bool lit = uFlood > .2;
  if (p.z > ${f(rim + .6)}) return vec2(.5 + .5 * n.z, .5 - .5 * n.z + .4 * inside) * (1. + (day ? .25 : lit ? 1.6 : 0.) * inside);
  vec2 sky = skyPart(p, n);
  float turf = n.z > .95 ? 0. : seen(-lens(p, vec4(-57., -38., 57., -38.), vec4(57., 38., -57., 38.), 0.), n);
  float lawn = day ? smoothstep(.3, .7, uSun.z) : 1., deep = smoothstep(${f(d.balcony_edges[0] - 6)}, ${f(d.upper_back_start + 14)}, bowl(p.xy));
  float high = smoothstep(${f(stands.balcony.underside[0])}, ${f(stands.balcony.upper + 4)}, p.z), away = max(-dot(n.xy, inward(p.xy + .001)), 0.);
  bool lawnside = max(abs(p.x) - ${f(stadium.shell.rooms.ground.apronX)}, abs(p.y) - ${f(stadium.shell.turf.lawn[1])}) < 0.;
  float upper = day ? .74 : lit ? .6 : 1.2, floor = lawnside ? 1.2 : mix(.68, 1.3, lawn);
  vec2 tier = n.z < -.5 ? vec2(day ? mix(.7, 1., lawn) : lit ? .5 : 1.) : mix(vec2(1.25, 1.15), vec2(.64, .52) * upper, high) * (1. - .65 * away) * (bowl(p.xy) > 0. ? 1. : day ? floor : .85);
  float rear = day && bowl(p.xy) > 0. ? smoothstep(.5, .85, uSun.z) * dot(spill, vec2(away * mix(.21, .4, high), max(n.z, 0.) * .24 * high)) : 0.;
  // 上層の横通路から後ろ。芝の照り返しと南のガラスから回る光は、後壁の上で消える。
  float rows = smoothstep(${f(d.upper_walk+d.pitch_offset)}, ${f(stands.exits.top)}, p.z) * (1. - smoothstep(${f(d.upper_floors.at(-1)+d.pitch_offset)}, ${f(rearHeight)}, p.z));
  float reflected = rows * (day ? lawn : lit ? 0. : .2) * (.28 + .72 * max(inside, max(n.z,0.)));
  vec2 bounce = reflected * vec2(.026 + .44 * sky.y, .13);
  return lift * tier * vec2(sky.x + ${f(glass.transmission * .5)} * sky.y, turf * mix(.5, 1.7, lawn) + (1. - sky.x - turf) * mix(.45, .04, deep) * mix(.6, 1., lawn)) + vec2(0., rear) + bounce;
}
float floodlight(vec3 p, vec3 n) {
  const float power[${groups.length}] = float[${groups.length}](${groups.map(g=>f(g.power/scale))});
  float sum = 0.;
  for (int i = 0; i < ${groups.length}; i++) {
    vec3 v = uLamp[i] - p;
    float r = inversesqrt(max(dot(v, v), 1.));
    float aim = dot(v * r, normalize(uLamp[i]));
    sum += power[i] * max(dot(n, v) * r, 0.) * smoothstep(.0, .85, aim) / max(dot(v, v), 1600.);
  }
  float depth = bowl(p.xy);
  float stand = smoothstep(-7., 1., depth);
  return mix(sum, (min(sum, 1.) * .72 + .34) * uStands * (1. - .72*smoothstep(0., ${f(d.upper_back_start)}, depth)), stand);
}
vec3 indoor(vec3 p, vec3 n) {
  float aisle = smoothstep(${f(d.balcony_edges[0]-2)}, ${f(d.balcony_edges[0]+3)}, bowl(p.xy));
  float under = 1. - smoothstep(${f(stands.balcony.underside[1])}, ${f(stands.balcony.upper)}, p.z);
  return vec3(.038, .035, .029) * aisle * under * max(uIndoor * .5, uFlood) * (.8 + .2*n.z);
}
vec3 veil(vec3 p) {
  return vec3(.005, .005, .007) * uFlood * smoothstep(30., 145., distance(p, uEye)) * smoothstep(2., ${f(rearHeight)}, p.z);
}
vec3 farCrowd(vec3 p) {
  return mix(vec3(.83,.84,.76), vec3(.97,1.02,.9), smoothstep(.2,.8,uFlood));
}`

export const shade = () => ({ glsl, lamps: groups.map(({ at }) => new THREE.Vector3(...at)), suns })
