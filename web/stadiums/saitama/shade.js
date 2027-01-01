import * as THREE from '../../vendor/three.used.min.js'
import { ring, stadium, visitors } from './geometry.js'
import { lampsOf, roofs } from './roof.js'
import { upperRim } from './shape.js'

const f = x => x.toFixed(4), { plan: { middle, corner, side }, shell, roof, screens } = stadium, slope = degrees => f(Math.tan(degrees * Math.PI / 180))
const cornerFrom = middle.facet * middle.facets, sideFrom = cornerFrom + corner.facet * corner.facets, byRoof = pick => `w < 0. ? ${pick(roofs[0])} : ${pick(roofs[1])}`
const curve = ([z, a, b]) => `${f(z)} - t * (${f(a)} + ${f(b)} * t)`

const groups = roofs.flatMap(side => {
  const all = lampsOf(side), rows = [...Array.from({ length: 5 }, (_, i) => all.filter(l => l.row === 'front' && l.group === i)), all.filter(l => l.row === 'inner')]
  return rows.map(list => { const [x, y, z] = [0, 1, 2].map(k => list.reduce((sum, l) => sum + l.at[k], 0) / list.length), p = side.place(x, y, z); return { at: new THREE.Vector3(p.x, p.y, p.z), power: list.length / all.length } })
})

// 上の段の後ろの壁。上から見ると円弧で、上の端は、1列目からの距離に比例して高くなる。[中心の y, 半径, 上の端の高さの切片と傾き]（y は外向きが正）。
const rears = [upperRim[0], upperRim[2]].map(line => {
  const spots = line.map(p => { const { x, y } = ring(p.b, p.s); return { x: Math.abs(x), y: Math.abs(y), s: p.s, top: p.top } }).filter(p => p.y > 66), mid = spots.at(-1), far = spots.find(p => p.x < 72), low = spots.find(p => p.x < 95)
  const radius = (far.x ** 2 + (mid.y - far.y) ** 2) / (2 * (mid.y - far.y)), slope = (mid.top - low.top) / (mid.s - low.s)
  return [mid.y - radius, radius, mid.top - slope * mid.s, slope]
}), ends = shell.ends_wall

export const places = `
float ringOf(vec2 p) {
  vec2 q = abs(p); float y = q.y + ${f(middle.centre)}, x = q.x + ${f(side.centre)};
  return q.x <= y * ${slope(cornerFrom)} ? length(vec2(q.x, y)) - ${f(middle.radius)} : x >= q.y * ${slope(sideFrom)} ? length(vec2(x, q.y)) - ${f(side.radius)} : length(q - vec2(${corner.centre.map(f)})) - ${f(corner.radius)};
}
bool decked(vec2 p) { return abs(p.y) > (abs(p.x) + ${f(side.centre)}) * ${slope(shell.fold[0])}; }
bool visitor(vec3 p) { return p.x < 0. && ${visitors.map((b, i) => { const { x, y } = ring(b, 0), far = ring(b, 60); return `(${f(far.x - x)} * (p.y - ${f(y)}) - ${f(far.y - y)} * (p.x - ${f(x)})) * ${i ? '-1.' : '1.'} > 0.` }).join(' && ')}; }
const float DECK = ${f(shell.fascia.s)}, LID = ${f(shell.soffit.z)};
float hood(vec3 p) { return p.z < LID + .2 && decked(p.xy) ? ringOf(p.xy) - DECK : -30.; }
float edgeOf(float w) { return ${byRoof(r => f(r.front))}; }
float tipOf(float w) { return ${byRoof(r => f(r.tip))}; }
vec2 rimOf(float w, float x) { float t = x * x * 1e-4; return ${byRoof(r => `vec2(${curve(r.top)}, ${curve(r.chord)})`)}; }
float lampside(vec3 p) { return mix(abs(p.y) < 80. ? 1.35 : max(.36, 1.35 * exp((80. - abs(p.y)) / 26.)), .68, smoothstep(45., 75., abs(p.x))); }
bool aloft(vec3 p) { float w = sign(p.y); return abs(p.y) > edgeOf(w) - 1. && p.z > rimOf(w, p.x).y - 3.2 && p.z > 20.; }
`

const glsl = `
${places}
float bowl(vec2 p) { return ringOf(p); }
float under(float w, vec3 p, vec2 k) {
  float y = p.y * w, v = k.y * w, up = (edgeOf(w) - y) / (abs(v) < 1e-4 ? 1e-4 : v), x = p.x + k.x * up, soft = .1 + up * .006; vec2 h = rimOf(w, x);
  if (y < edgeOf(w)) return v <= 0. ? 0. : smoothstep(-soft, soft, h.x - p.z - up) * step(abs(x), tipOf(w));
  // 屋根の下。日の来る方へ、屋根の縁（前か、後ろか、横の端）まで進んだ所が、屋根の裏より高ければ、屋根に当たる。
  const float END = ${f(roof.skin_end)}; if (abs(p.x) > END) return 0.; v = max(v, 1e-4);
  // 後ろの縁も、横の半分ずつが円弧。日の来る側の円弧と交わる所を、じかに解く。
  float way = k.x < 0. ? -1. : 1., side = abs(k.x) < 1e-4 ? 1e4 : (way * END - p.x) / k.x; vec3 a = ${byRoof(r => `vec3(${r.arc.map(f)})`)}; vec2 q = vec2(p.x * way + a.x, y + a.y), d = vec2(abs(k.x), v); float b = dot(q, d), c = dot(d, d), rear = (sqrt(max(b * b - c * (dot(q, q) - a.z * a.z), 0.)) - b) / c;
  up = max(min(side, k.y * w < 0. ? up : rear), 0.); soft = .1 + up * .006; return smoothstep(-soft, soft, p.z + up - rimOf(w, p.x + k.x * up).y + .057 * max(y + k.y * w * up - 78., 0.));   // 屋根の裏は、奥ほど低い
}
// 後ろの段と壁の影。日がスタンドの傾きより低いと、後ろの列そのものが日をさえぎる。日の来る方へ、後ろの壁まで進んだ所が、壁の上の端より低いか。
float behindRim(float w, vec3 p, vec2 k) {
  vec4 a = w < 0. ? vec4(${rears[0].map(f)}) : vec4(${rears[1].map(f)}); vec2 q = vec2(p.x, p.y * w - a.x), v = vec2(k.x, k.y * w); float b = dot(q, v), c = dot(v, v), up = (sqrt(max(b * b - c * (dot(q, q) - a.y * a.y), 0.)) - b) / c; q += v * up;
  return q.y + a.x < 60. ? 0. : smoothstep(-.1, .1, a.z + a.w * ringOf(vec2(q.x, q.y + a.x)) - p.z - up);
}
float sunlit(vec3 p) {
  if (uSunCol.r <= 0.) return 0.; vec2 k = uSun.xy / uSun.z; if (aloft(p)) return uSun.y * p.y < 0. && abs(p.y) < edgeOf(sign(p.y)) + 5. ? 1. : 0.;
  float lit = (1. - under(-1., p, k)) * (1. - under(1., p, k));
  if (p.z < LID && lit > 0.) for (int i = 0; i < 2; i++) { vec2 q = p.xy + k * ((i == 0 ? LID : ${f(shell.fascia.top)}) - p.z); if (decked(q)) lit *= smoothstep(-.1, .1, DECK - ringOf(q)); }
  if (lit > 0.) lit *= 1. - behindRim(uSun.y < 0. ? -1. : 1., p, k);
  if (p.z < ${f(ends.top)} && lit > 0.) { vec2 q = p.xy + k * (${f(ends.top)} - p.z); if (!decked(q)) lit *= smoothstep(-.1, .1, ${f(ends.s[0])} - ringOf(q)); }   // 両ゴール裏の後ろの壁
  { float up = (${f(screens.x)} * sign(k.x) - p.x) / k.x, off = max(abs(p.y + k.y * up) - ${f(screens.y)}, p.z + up - ${f(screens.z[1])}); if (abs(k.x) > 1e-3 && up > 0.) lit *= smoothstep(-.15, .15, off); }   // 大きな画面
  return lit;
}
float skyPart(vec3 p, vec3 n) {
  float w = p.y < 0. ? -1. : 1., y = abs(p.y), h = hood(p); vec2 way = vec2(0., -w), near2 = rimOf(w, p.x), far2 = rimOf(-w, p.x), own = normalize(vec2(y - edgeOf(w), max((y > edgeOf(w) ? near2.y : near2.x) - p.z, .4))), far = normalize(vec2(y + edgeOf(-w), max(far2.x - p.z, 1.)));
  if (h > 0.) { way = inward(p.xy); vec2 c = normalize(vec2(h, max(LID - p.z, .3))); if (c.x > own.x) own = c; }
  if (own.x > far.x) return 0.; float beside = abs(dot(n.xy, vec2(-way.y, way.x))) * (atan(own.y, own.x) - atan(far.y, far.x)) * .159;
  return .5 * max(0., n.z * (far.x - own.x) + dot(n.xy, way) * (own.y - far.y)) + max(0., beside);
}
float cave(vec3 p) { return mix(1., .3, smoothstep(-3., 9., hood(p))); }
float canopy(vec3 p, vec3 n) { float w = sign(p.y); return smoothstep(-6., 26., abs(p.y) - edgeOf(w)) * step(abs(p.x), tipOf(w)) * (.5 + .5 * n.z) * step(hood(p), 0.); }
bool dusky() { return uSunCol.r <= 0. && uFlood > .15 && uFlood < .5; }
vec2 ambient(vec3 p, vec3 n) {
  float face = max(0., dot(n.xy, inward(p.xy)));
  if (aloft(p)) return vec2(.5 * max(n.z, 0.) + (uSunCol.r > 0. ? .1 : .28) * face, (.55 - .35 * n.z) * mix(.7, 2.4, face) * (uSunCol.r > 0. ? 2.2 : 1.));
  float lit = uFlood > .5 ? 0. : canopy(p, n); return vec2(skyPart(p, n) + .04 * cave(p), (.5 + .5 * face) * (.9 - .2 * n.z) * cave(p) + lit * 1.5) * (uSunCol.r > 0. ? vec2(1.3, 2.2) * (p.z < .4 ? 1.35 : 1.) : vec2(uFlood > .2 ? 1. : 1.3));
}
const float POWER[${groups.length}] = float[${groups.length}](${groups.map(g => f(g.power))});
float floodlight(vec3 p, vec3 n) {
  float e = 0., h = hood(p), over = h > .05 ? (LID - p.z) / h : 99.;
  for (int i = 0; i < ${groups.length}; i++) {
    vec3 v = uLamp[i] - p; float r = length(v), s = sign(uLamp[i].y), aim = dot(v, vec3(0., s * .866, .5)) / r;
    e += POWER[i] * max(dot(n, v) / r, 0.) / max(r * r, 900.) * smoothstep(.3, .85, aim) * smoothstep(over + .05, over - .05, v.z / length(v.xy));
  }
  return e * (uFlood > .95 ? 18500. : 13000.) * (p.z > .5 ? uStands * mix(1., .4, smoothstep(66., 100., abs(p.x))) : 1.) * (aloft(p) ? .3 : 1.);
}
vec3 indoor(vec3 p, vec3 n) { float h = hood(p); return h < 0. ? vec3(0.) : uIndoor * vec3(1., .9, .72) * .05 * smoothstep(0., 9., h) * (uFlood > .5 ? 1.6 : 1.); }
vec3 veil(vec3 p) { return uFlood > .5 ? vec3(.008, .012, .019) * smoothstep(30., 130., distance(p, uEye)) : vec3(0.); }
vec3 farCrowd(vec3 p) { return mix(.6, 1.4, hash(floor(p.xy * 2.7) + .5)) * (uFlood > .5 ? vec3(mix(.78, .58, smoothstep(60., 75., abs(p.x)))) : uSunCol.r > 0. ? vec3(1.08, 1.05, .85) : vec3(1., 1., .82)); }
float nearCrowd(vec3 p) { return uFlood > .5 ? .78 : 1.; }
float opening(vec3 p, vec3 r) { if (r.z < .02) return 0.; vec2 q = p.xy + r.xy * max(48. - p.z, 0.) / r.z; return smoothstep(48., 42., abs(q.y)); }
`

export const lampSpots = groups.map(g => g.at)
// x は真北を向いている。
const suns = { day: [232, 42], cloudy: [232, 42], evening: [280, 6], dusk: [285, 1] }
export const shade = () => ({ glsl, lamps: lampSpots, suns })
