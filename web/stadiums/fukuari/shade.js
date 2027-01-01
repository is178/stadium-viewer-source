import * as THREE from '../../vendor/three.used.min.js'
import { stadium } from './geometry.js'
import { lamps } from './lamps.js'
import { build as rooms, clear as glass } from './rooms.js'
import { build as roofParts, cover, frontAt, outerAt, rearAt, roof, walkAt } from './roof.js'
import { build as stands } from './stands.js'
import { bunches } from '../../src/detail/glow.js'

// 光の計算は、屋根（roof.js）と客席・部屋（stands.js、rooms.js）の形から、読み込むたびに作る。屋根の縁が動いても、ここは直さない。
const f = x => x.toFixed(4), vector = v => new THREE.Vector3(...v), vec3 = v => `vec3(${v.map(f).join(', ')})`, TAU = 2 * Math.PI
const [cx, cy] = roof.centre, radius = p => Math.hypot(p[0] - cx, p[1] - cy)

// 0.5 m の升の表。r は屋根の下の面の高さ（覆わない所は、縁の高さをそのまま延ばす）、g は日をさえぎる割合（光を通す板は、通す分を引く）、b は客席・壁・部屋の上の面の高さ、a は屋根の輪の内か外か。高さは 40 m を 255 にする。南東の煙突（y −108）まで入れる。
const CELL = 0.5, X0 = -112, Y0 = -110, NX = 448, NY = 404, TOP = 40
const ring = Array.from({ length: 720 }, (_, i) => { const a = i / 720 * TAU - Math.PI, front = frontAt(a), back = rearAt(a), out = outerAt(a); return { rf: radius(front), zf: front[2], rw: radius(walkAt(a)), rq: radius(back), zq: back[2], ro: radius(out), zo: out[2] } })
const ringAt = a => ring[(Math.round((a + Math.PI) / TAU * 720) % 720 + 720) % 720]
function underside(x, y) {
  const r = Math.hypot(x - cx, y - cy), { rw, zf, rq, zq, ro, zo } = ringAt(Math.atan2(y - cy, x - cx))
  return { z: r <= rw ? zf : r <= rq ? zf + (zq - zf) * (r - rw) / Math.max(rq - rw, 1e-6) : r <= ro ? zq + (zo - zq) * (r - rq) / Math.max(ro - rq, 1e-6) : zo, inside: r <= ro }
}
const data = new Uint8Array(NX * NY * 4), solid = new Float32Array(NX * NY), hang = new Float32Array(NX * NY).fill(Infinity)
const byte = z => Math.max(0, Math.min(255, Math.round(z / TOP * 255)))
// 屋根の裏の面（折れた面）の高さ。升ごとに一番高い所。屋根の裏は柱の頭から星の節（約 3.8 m 上）まで折れるので、先の縁と後ろの縁を結ぶ平らな面では足りない（折れた面がその 0.6 m 上より上に出て、空に開いた面として明るいまだらになっていた）。
const ceiling = new Float32Array(NX * NY).fill(-Infinity), UNDER = ['roof_underside', 'roof_underside_rise', 'roof_underside_sky', 'roof_underside_rise_sky', 'south_roof_skylight_under', 'roof_rear_zigzag', 'roof_rear_zigzag_more', 'roof_front_beam_under']
function stamp(x, y, z, into = solid) { const i = Math.floor((x - X0) / CELL), j = Math.floor((y - Y0) / CELL); if (i >= 0 && j >= 0 && i < NX && j < NY && z > into[j * NX + i]) into[j * NX + i] = z }
// 屋根から下がる物（柱、外の縁の板、大型ビジョン）は、下の端の高さで、日をすべてさえぎる屋根として数える。
function hangs(points) {
  const low = Math.min(...points.map(p => p.z))
  for (let k = 0; k < points.length; k++) {
    const p = points[k], q = points[(k + 1) % points.length], n = Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / (CELL / 2)) + 1
    for (let s = 0; s <= n; s++) { const i = Math.floor((p.x + (q.x - p.x) * s / n - X0) / CELL), j = Math.floor((p.y + (q.y - p.y) * s / n - Y0) / CELL); if (i >= 0 && j >= 0 && i < NX && j < NY) hang[j * NX + i] = Math.min(hang[j * NX + i], low) }
  }
}
const steep = ([a, b, c]) => { const u = [b.x - a.x, b.y - a.y, b.z - a.z], v = [c.x - a.x, c.y - a.y, c.z - a.z], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; return Math.abs(n[2]) < 0.5 * Math.hypot(...n) }
// 壁のように真上から見て幅の無い面も残るよう、縁をなぞってから中を塗る。
function face(points, into = solid) {
  for (let k = 0; k < points.length; k++) {
    const p = points[k], q = points[(k + 1) % points.length], n = Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / (CELL / 2)) + 1
    for (let s = 0; s <= n; s++) stamp(p.x + (q.x - p.x) * s / n, p.y + (q.y - p.y) * s / n, p.z + (q.z - p.z) * s / n, into)
  }
  for (let k = 2; k < points.length; k++) {
    const [a, b, c] = [points[0], points[k - 1], points[k]], d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y)
    if (Math.abs(d) < 1e-6) continue
    for (let i = Math.floor((Math.min(a.x, b.x, c.x) - X0) / CELL); i <= Math.floor((Math.max(a.x, b.x, c.x) - X0) / CELL); i++) for (let j = Math.floor((Math.min(a.y, b.y, c.y) - Y0) / CELL); j <= Math.floor((Math.max(a.y, b.y, c.y) - Y0) / CELL); j++) {
      const x = X0 + (i + 0.5) * CELL, y = Y0 + (j + 0.5) * CELL, u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / d, v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / d
      if (u >= -1e-3 && v >= -1e-3 && u + v <= 1.001) stamp(x, y, u * a.z + v * b.z + (1 - u - v) * c.z, into)
    }
  }
}
// 2階へ上がる階段は下が抜けていて、表では下まで詰まった塊になり、横の壁に三角の濃い影を落とすので、数えない（本物の細い影は描かない）。
const add = (name, points) => { if (!glass.includes(name) && !/_stairs/.test(name)) face(points) }
stands(add, false); rooms(add, false); roofParts((name, points) => { if (points.length > 2 && steep(points)) hangs(points); else if (UNDER.includes(name)) face(points, ceiling) }, false)
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
  const x = X0 + (i + 0.5) * CELL, y = Y0 + (j + 0.5) * CELL, { z: flat, inside } = underside(x, y), z = Math.max(flat, ceiling[j * NX + i]), held = cover(x, y), low = hang[j * NX + i]
  data.set([byte(Math.min(z, low)), low < Infinity ? 255 : held ? Math.round(255 * (1 - held.through)) : 0, byte(solid[j * NX + i]), inside ? 255 : 0], 4 * (j * NX + i))
}
const RGBA = 1023, BYTE = 1009, map = new THREE.DataTexture(data, NX, NY, RGBA, BYTE)   // RGBA の並びと、1つ 8 ビットの数を表す three.js の番号。名前の方は、使う部品だけの版に無い
map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true

// 屋根の先の縁（空が見える穴の縁）。空の見え方と、灯が屋根に隠れるかに使う。
const RIM = Array.from({ length: 36 }, (_, i) => frontAt(-Math.PI + i / 36 * TAU)), EDGE = Array.from({ length: 120 }, (_, i) => ring[i * 6].rf)
const total = lamps.reduce((sum, { power = 1 }) => sum + power, 0), groups = bunches(lamps, 30).map(({ at, aim, power }) => ({ at, aim: vector(aim).sub(vector(at)).normalize().toArray(), power: power / total }))
const LOW = Math.min(...ring.map(r => r.zf)) - 0.1

// 前の縁の、中心から見た向きごとの長さ（2 度ごと）。測った点を、向きでつなぐ。
const knots = stadium.plan.front.map(([x, y]) => [Math.atan2(y, x), Math.hypot(x, y)]).sort((p, q) => p[0] - q[0]), STEPS = 180
const loop = [[knots.at(-1)[0] - TAU, knots.at(-1)[1]], ...knots, [knots[0][0] + TAU, knots[0][1]]]
const reach = a => { const k = Math.max(1, loop.findIndex(([b]) => b > a)), [a0, r0] = loop[k - 1], [a1, r1] = loop[k]; return r0 + (r1 - r0) * (a - a0) / (a1 - a0) }
const FRONT = Array.from({ length: STEPS }, (_, i) => reach(-Math.PI + TAU * i / STEPS))

const edge = `
const float EDGE[120] = float[120](${EDGE.map(f)});
float pastRim(vec2 q) { vec2 d = q - vec2(${f(cx)}, ${f(cy)}); float k = (atan(d.y, d.x) + 3.14159265) / 6.28318531 * 120.; int i = int(floor(k)) % 120; return length(d) - mix(EDGE[i], EDGE[(i + 1) % 120], fract(k)); }
float throughRim(vec3 p, vec3 to) { if (p.z >= ${f(LOW)} || to.z <= ${f(LOW)}) return 0.; vec3 q = mix(p, to, (${f(LOW)} - p.z) / (to.z - p.z)); return smoothstep(-1.5, 0., pastRim(q.xy)); }`

const glsl = `
uniform sampler2D uShadeMap;
vec4 shadeAt(vec2 q) { return texture2D(uShadeMap, (q - vec2(${f(X0)}, ${f(Y0)})) / vec2(${f(NX * CELL)}, ${f(NY * CELL)})) * vec4(${f(TOP)}, 1., ${f(TOP)}, 1.); }
${edge}
// 升の表の屋根の高さは、本物の屋根の板と数十 cm ずれる。これより下は屋根の下として数える（屋根の上の板は 1 m ほど上にある）。
// 柱の所だけは、日ざしのために柱の下の端の高さが入っていて、そのすぐ上の屋根の裏まで屋根の上に数えてしまう。下を向く面は、屋根の上とは数えない（柱の頭のまわりだけ、曇りの裏に丸い暗がりが出ていた）。
const float SKIN = .6;
const float FRONT[${STEPS}] = float[${STEPS}](${FRONT.map(f)});
float bowl(vec2 p) { float k = (atan(p.y, p.x) + 3.14159265) / 6.28318531 * ${f(STEPS)}; int i = int(floor(k)) % ${STEPS}; return length(p) - mix(FRONT[i], FRONT[(i + 1) % ${STEPS}], fract(k)); }
float sunlit(vec3 p) {
  if (uSunCol.r <= 0.) return 0.;
  vec3 s = normalize(uSun); float wide = max(length(s.xy), 1e-4), k = wide / max(s.z, .02); vec2 dir = s.xy / wide;
  vec4 m = shadeAt(p.xy); float lit = 1., d = .6, last = 0., before = p.z - m.x - SKIN * m.y;
  for (int i = 0; i < 44; i++) {
    vec2 q = p.xy + dir * d; float z = p.z + d / k; m = shadeAt(q);
    if (m.z > z + .25) return 0.;
    float gap = z - m.x;
    if (gap > 0. && before <= 0.) { float t = before / (before - gap); lit *= 1. - shadeAt(p.xy + dir * mix(last, d, t)).y; if (lit < .01) return 0.; }
    if (z > ${f(TOP)}) break;
    before = gap; last = d; d = d * 1.12 + .15;
  }
  return lit;
}
vec3 side2(vec3 a, vec3 b) { float x = dot(a, b), y = abs(x), v = (.8543985 + (.4965155 + .0145206 * y) * y) / (3.417594 + (4.1616724 + y) * y); return cross(a, b) * (x > 0. ? v : .5 * inversesqrt(max(1. - x * x, 1e-7)) - v); }
const vec3 RIM[36] = vec3[36](${RIM.map(vec3)});
float skyPart(vec3 p, vec3 n) {
  vec4 m = shadeAt(p.xy); float open = .5 + .5 * n.z; if (m.w < .5 || p.z > m.x + SKIN && n.z > -.2) return open;
  vec3 v = vec3(0.), a = normalize(RIM[35] - p); for (int i = 0; i < 36; i++) { vec3 b = normalize(RIM[i] - p); v += side2(a, b); a = b; }
  float l = length(v); return max(0., (l * l + dot(v, n)) / (l + 1.));
}
float underRoof(vec3 p) { vec4 m = shadeAt(p.xy); return m.y * step(p.z, m.x + SKIN); }
const float WALK = ${f(stadium.dims.walk_floor.value)};
vec2 ambient(vec3 p, vec3 n) {
  vec4 m = shadeAt(p.xy);
  float face = max(dot(n.xy, inward(p.xy)), 0.), open = smoothstep(.85, 1., n.z), down = max(-n.z, 0.), below = smoothstep(.2, .6, m.y * down) * smoothstep(17.2, 17.6, p.z), under = m.y * max(step(p.z, m.x + SKIN), below); bool day = uSunCol.r > 0.;
  float upright = face * (1. - smoothstep(.05, .2, abs(n.z))) * smoothstep(WALK - .4, WALK - .2, p.z) * (1. - smoothstep(WALK + 3.25, WALK + 3.4, p.z)) * smoothstep(.5, .75, abs(n.x));
  float bounce = mix(mix(.35, 1., face) + .45 * down, (mix(.35, .5, face) + .8 * down + (day ? .6 * upright : 0.)) * .55, under);
  float cloudy = !day && uFlood < .2 && p.z >= .3 ? mix(.45, 1.3, smoothstep(.45, .9, n.z)) : 1., night = !day && uFlood > .95 ? 1. + 2. * under * down : 1.;
  if (day) bounce *= mix(1., pow(max(uSun.z, .5736) / .5736, .9), below); else if (uFlood < .2) cloudy = mix(cloudy, 1.5, below); else if (uFlood < .95) bounce *= mix(1., 14., below);
  return vec2(skyPart(p, n) + .03 * under, bounce * night) * cloudy * (day ? vec2(p.z < .3 ? .18 : mix(.26, .36, open), 3.3) : vec2(p.z < .3 ? .6 : mix(1., 1.15, open), 1.));
}
float opening(vec3 p, vec3 r) {
  if (r.z < .02) return 0.; vec4 m = shadeAt(p.xy); if (p.z > m.x + SKIN) return smoothstep(0., .04, r.z);
  vec2 q = p.xy + r.xy / r.z * max(m.x - p.z, 0.); m = shadeAt(q); q = p.xy + r.xy / r.z * max(m.x - p.z, 0.);
  return smoothstep(0., .04, r.z) * (1. - shadeAt(q).y);
}
const vec3 AIM[${groups.length}] = vec3[${groups.length}](${groups.map(g => vec3(g.aim))}); const float POWER[${groups.length}] = float[${groups.length}](${groups.map(g => f(g.power))});
float floodlight(vec3 p, vec3 n) {
  float e = 0., under = underRoof(p);
  for (int i = 0; i < ${groups.length}; i++) { vec3 v = uLamp[i] - p; float r = length(v); e += POWER[i] * max(dot(n, v) / r, 0.) / max(r * r, 900.) * smoothstep(.25, .85, dot(-v / r, AIM[i])) * (under > .01 ? 1. - under * throughRim(p, uLamp[i]) : 1.); }
  // 夜は、立った面（2階の前の壁、段の立ち上がり）に当たる照明を半分にする（推定）。
  return e * (uFlood > .95 ? 10000. : 7500.) * (p.z > .5 ? uStands * (uFlood > .95 ? mix(.5, 1., smoothstep(.15, .35, n.z)) : 1.) : 1.);
}`

// 灯のにじみ：目から灯への線が、灯より手前で屋根の先の縁の高さを越えたとき、その所が屋根の下なら隠れる。
export const hidden = `${edge}
float hidden(vec3 lamp, vec3 eye) { return throughRim(eye, lamp); }`

// 太陽の向きは、ピッチの座標の向き（+x が 0 度、+y が 90 度）。+x は方位 349 度（北のホーム側）なので、方位から 349 を引く。
const north = 349, toPitch = bearing => (bearing - north + 360) % 360
const suns = { day: [toPitch(200), 35], cloudy: [toPitch(200), 35], evening: [toPitch(250), 6], dusk: [toPitch(255), 1] }
export const shade = () => ({ glsl, lamps: groups.map(g => vector(g.at)), suns, uniforms: { uShadeMap: { value: map } } })
