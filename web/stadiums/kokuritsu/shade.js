// 国立の、光のさえぎられ方。大屋根の開口、下の階にかぶさる上の階の床、通路の明かり、屋根の先端に並ぶ照明。共通の式（web/src/detail/shade.js）が、面ごとに呼ぶ。
import * as THREE from '../../vendor/three.used.min.js'
import { d, degreesFor, ring, stadium, tiers } from './geometry.js'
import { at, roofEdgeHeight, rowInnerEdge, tip } from './shape.js'

const f = x => x.toFixed(4), { roof, shell } = stadium
const centresApart = Math.hypot(d.ring_end_centre, d.ring_side_centre), upperFloor = n => `${f(tiers[n].floor - 0.35)} + ${f(tiers[n].riser / tiers[n].depth)} * max(r - ${f(rowInnerEdge(n, 1))}, 0.)`

// 屋根の縁の高さを、縁の点の x から出す式。3か所で合わせた2次式で、ほかの角でも 0.1 m まで合う。
function rimFormula() {
  const [[a, p], [b, q], [c, r]] = [0, 60, 90].map(bearing => [ring(bearing, d.roof_edge_radius).x ** 2 / 1000, roofEdgeHeight(bearing)])
  const term = (value, x, y, z) => `${f(value / (x - y) / (x - z))} * (s - ${f(y)}) * (s - ${f(z)})`
  return `float rim(vec2 q) { float s = min(q.x * q.x / 1000., ${f(a)}); return ${term(p, a, b, c)} + ${term(q, b, a, c)} + ${term(r, c, a, b)}; }`
}

// 面の明るさを出すための、照明の場所。先端の列をメインとバックに5か所ずつと、四隅のかたまり。
const lamp = bearing => { const p = at(bearing, tip.r - 0.9, b => tip.z(b) + 1.6); return new THREE.Vector3(p.x, p.y, p.z) }
const lamps = [...[90, 270].flatMap(middle => [-31, -15.5, 0, 15.5, 31].map(x => lamp(middle + degreesFor(x, middle, tip.r)))), ...roof.racks.map(lamp)]

// 屋根の裏の灯具のかたまり（角、高さ、強さ）。
const inner = [...[54.5, 125.75, 234.5, 305.75].map(b => [b, 41.5, 40]), [90, 43.05, 24], [270, 43.05, 24]]

// 場所の見分け。照明のにじみ（lamps.js）も使う。
export const places = `
// 輪の中心から外へ何 m か（輪の半径）。geometry.js の unring と同じ式。
float ringOf(vec2 p) { float y = p.y - ${f(d.stand_centre)}, away = ${f(d.ring_side_centre)} + abs(y); return abs(p.x) * ${f(d.ring_side_centre)} <= away * ${f(d.ring_end_centre)} ? length(vec2(p.x, away)) - ${f(centresApart)} : length(vec2(abs(p.x) - ${f(d.ring_end_centre)}, y)); }
const float FRONT2 = ${f(tiers[2].r - d.tier2_front)}, FRONT3 = ${f(tiers[3].r - d.tier3_front)}, LID2 = ${f(d.tier2_band_bottom)}, LID3 = ${f(d.tier3_band_bottom)};
// 上の階の床の縁から、奥へ何 m 入っているか。上に床が無ければ負。
float hood(vec3 p) { float r = ringOf(p.xy); return p.z < ${upperFloor(2)} ? r - FRONT2 : p.z < ${upperFloor(3)} ? r - FRONT3 : -30.; }
float lid(vec3 p) { return p.z < ${f(shell.ceiling1 + 0.05)} ? LID2 : LID3; }
`

const glsl = `
uniform float uPassage;
${places}
float bowl(vec2 p) { return ringOf(p) - ${f(rowInnerEdge(1, 1))}; }
// 輪の上の角（度。北が 0、バックが 90）。SIDE はメインとバックの円の、真ん中から片側の角、APART は半径の差。
const float SIDE = ${f(Math.atan2(d.ring_end_centre, d.ring_side_centre) * 180 / Math.PI)}, APART = ${f(centresApart)};
float bearingOf(vec2 p) { float y = p.y - ${f(d.stand_centre)}, a = degrees(atan(p.x, ${f(d.ring_side_centre)} + abs(y))); return abs(a) <= SIDE ? (y > 0. ? 90. - a : 270. + a) : mod(degrees(atan(y, p.x - sign(p.x) * ${f(d.ring_end_centre)})), 360.); }
${rimFormula()}
const vec4 INNER[6] = vec4[6](${inner.map(([bearing, z, power]) => { const p = at(bearing, 79, z); return `vec4(${f(p.x)}, ${f(p.y)}, ${f(z)}, ${f(power)})` }).join(', ')});
const float EDGE = ${f(d.roof_edge_radius)};
float sunlit(vec3 p) {
  if (uSunCol.r <= 0. || p.z > 42. && ringOf(p.xy) > ${f(tip.r + 0.3)}) return 0.;   // 先端に並ぶ灯具が、屋根の裏への日をさえぎる
  vec2 k = uSun.xy / uSun.z, q = p.xy + k * max(0., 47. - p.z); float h = rim(q), t = max(0., h - p.z) / uSun.z; q = p.xy + k * max(0., h - p.z);
  float w = .12 + t * .005, e = ringOf(q) - EDGE, open = 1. - smoothstep(-w, w, e), through = .5 + .34 * exp(-w * w * 9.) * cos(e * ${f(2 * Math.PI * 5 / (roof.glass[0] - d.roof_edge_radius))}), lit = open + through * (1. - open) * (1. - smoothstep(-w, w, e - ${f(roof.glass[0] - d.roof_edge_radius)}));
  if (p.z < LID2) lit *= smoothstep(-.08, .08, FRONT2 - max(ringOf(p.xy + k * (LID2 - p.z)), ringOf(p.xy + k * (${f(d.tier2_wall_top)} - p.z))));
  if (p.z < LID3) lit *= smoothstep(-.08, .08, FRONT3 - max(ringOf(p.xy + k * (LID3 - p.z)), ringOf(p.xy + k * (${f(d.tier3_band_top)} - p.z))));
  return lit;
}
// 空が見える割合。自分の側の屋根（下の階の奥は、上の階の床）の縁から、向かいの屋根の縁までの帯として計算する。
float skyPart(vec3 p, vec3 n) {
  float r = ringOf(p.xy), h = hood(p); vec2 way = inward(p.xy), own = normalize(vec2(r - EDGE, max(46.8 - p.z, .4))), far = normalize(vec2(r + 51. + 74. * abs(way.x), max(46.8 - p.z, 1.)));
  if (h > 0.) { vec2 c = normalize(vec2(h, lid(p) - p.z)); if (c.x > own.x) own = c; }
  if (own.x > far.x) return 0.; float beside = abs(dot(n.xy, vec2(-way.y, way.x))) * (atan(own.y, own.x) - atan(far.y, far.x)) * .159;   // 横を向いた面が、帯を横から見る分
  return .5 * max(0., n.z * (far.x - own.x) + dot(n.xy, way) * (own.y - far.y)) + max(0., beside);
}
// 上の階の床の下は、外の明るさが細い帯からしか届かない。
float cave(vec3 p) { return mix(1., .22, smoothstep(-4., 9., hood(p))); }
// 屋根の裏。開口から遠いほど暗く、後ろの開口の近くで、また少し明るい。
float underRoof(vec3 p) { float r = ringOf(p.xy); return (mix(1., .42, smoothstep(55., 78., r)) + .3 * smoothstep(97., 109., r)) * (uSunCol.r > 0. ? 1. : uFlood < .15 ? .36 : .2); }
float backs(vec3 p, vec3 n) { return uFlood > .5 ? 1. : 1. - .7 * max(0., -dot(n.xy, inward(p.xy))) * smoothstep(-12., 4., max(hood(p), ringOf(p.xy) - 88.)) * (uSunCol.r > 0. ? 1. - sunlit(p) : 1.); }
// 昼の日かげは、写真では青くない。空の光（強い青）の一部を、白に近い照り返しへ移す。床は、まわりの日なたから届く分も足す。
vec2 whiter(vec2 k, float gain) { return uSunCol.r > 0. ? vec2(k.x * .4, k.y + k.x * gain) : k; }
float skyGain(vec3 p) { return uSunCol.r > 0. || uFlood > .5 ? 1. : mix(1.7, 2.6, smoothstep(9., 13., p.z)); }
bool dusky() { return uSunCol.r <= 0. && uFlood > .15 && uFlood < .5; }
vec2 ambient(vec3 p, vec3 n) {
  float face = max(0., dot(n.xy, inward(p.xy))); if (p.z > 37.2) return whiter(vec2(skyPart(p, n), underRoof(p) * mix(.7, .9, face) * (.95 - .35 * n.z)), 1.4);
  float deep = cave(p) * backs(p, n); return whiter(vec2(skyPart(p, n) * (p.z > .5 ? skyGain(p) : 1.) + .045 * deep, deep * mix(uFlood > .5 && p.z > .5 ? .2 : .4, 1., face) * (.95 - .25 * n.z)), p.z < .5 ? 3. : 1.9);
}
vec2 crowdAmbient(vec3 p, vec3 n) { return whiter(vec2(skyPart(p, n) * skyGain(p) + .04 * cave(p), (.35 + .65 * max(0., dot(n.xy, inward(p.xy)))) * (.7 + .5 * step(n.z, .5)) * cave(p)), 1.9); }
float floodlight(vec3 p, vec3 n) {
  float e = 0., h = hood(p), over = h > .05 ? (lid(p) - p.z) / h : 9.;
  for (int i = 0; i < ${lamps.length}; i++) { vec3 v = uLamp[i] - p; vec2 out2 = i < 10 ? vec2(0., sign(uLamp[i].y)) : normalize(uLamp[i].xy); float r = length(v), aim = dot(vec3(out2 * .88, .47), v) / r, up = v.z / length(v.xy);
    e += max(dot(n, v) / r, 0.) / max(r * r, 900.) * smoothstep(.5, .92, aim) * smoothstep(0., 42., dot(out2, v.xy)) * mix(.12, 1., smoothstep(.14, .36, v.z / r)) * (i < 10 ? 1. : .8) * smoothstep(over + .05, over - .05, up); }
  if (p.z > .04 && p.z < 4. && bowl(p.xy) < -1.) e = e * .6 + .00027;
  else if (p.z > .5) e *= mix(.42, p.z < 2.7 ? 1.3 : 2., max(0., dot(n.xy, inward(p.xy))));
  return e * 2050. * (p.z > .5 ? uStands : 1.) * (1. - .8 * smoothstep(33.6, 35., p.z));
}
// 1層と2層の後ろの通路の明かり。壁と柱を暖かい色に照らし、手前の数列にも少し届く。
vec3 indoor(vec3 p, vec3 n) {
  vec3 blue = dusky() ? vec3(.24, .25, .27) * step(.5, p.z) * step(p.z, 37.2) : vec3(0., .006, .05) * step(.5, uFlood) * smoothstep(9., 14., p.z) * step(p.z, 37.2);
  float h = hood(p); if (h < -6. || uPassage <= 0.) return blue; float low = step(p.z, ${f(shell.ceiling1 + 0.05)}), inside2 = mix(smoothstep(.5, 4., h) + step(.5, uFlood) * 1.8 * smoothstep(4., 5., h), smoothstep(1.5, 5., h), low);
  return blue + uPassage * vec3(1., .84, .6) * (.17 * inside2 * (.75 + .35 * n.z * n.z) + .05 * smoothstep(-6., 1., h) * (.5 + .5 * max(n.z, 0.)));
}
// 自分の側の照明が、前の列の人の頭と背中に、後ろの頭上から当たる分。
vec3 behind(vec3 p, vec3 n) {
  if (uFlood <= 0. || p.z > 10.) return vec3(0.);
  return vec3(.97, 1., .9) * uFlood * uStands * .6 * max(0., dot(n, normalize(vec3(-inward(p.xy) * .55, 1.)))) * smoothstep(20., 9., bowl(p.xy));
}
vec3 veil(vec3 p) {
  if (uFlood < .5) return vec3(0.);
  float h = max(distance(p.xy, uEye.xy), 1.), under = (48. - uEye.z) / max(h - 45., 40.) - (p.z - uEye.z) / h;
  return vec3(.5, .66, 1.25) * uFlood * .0025 * exp(-5. * max(under, 0.)) * smoothstep(50., 150., h) * mix(1., .55, smoothstep(35., 39., p.z));
}
// 屋根の裏に並ぶ灯具が、まわりの木を照らす分。
vec3 innerLamps(vec3 p) { float e = 0.; for (int i = 0; i < 6; i++) { vec4 q = INNER[i]; e += q.w / (dot(p - q.xyz, p - q.xyz) + 9.); } return vec3(1., .95, .9) * e; }
vec3 roofWash(vec3 p) {
  if (uFlood < .02) return vec3(0.);
  float r = ringOf(p.xy), level = uFlood > .5 ? .07 * mix(1., .12, smoothstep(76., 90., r)) : (dusky() ? .09 : .55) * mix(1., .5, smoothstep(76., 92., r));
  return (vec3(1., .97, .92) * level + innerLamps(p) * (uFlood > .5 ? .8 : dusky() ? .16 : .5)) * smoothstep(.02, .08, uFlood);
}
float opening(vec3 p, vec3 r) { return r.z > .02 ? smoothstep(3., -3., ringOf(p.xy + r.xy * (47. - p.z) / r.z) - EDGE) : 0.; }
float glare(vec3 p) { return mix(5., 1.6, step(11.5, p.z) * step(distance(p, uEye), 26.)); }
// 応援席は同じ色の服が多く、明るくしすぎると赤が桃色に飛ぶので、上を抑える。
float person(vec3 p) { float own = hash(floor(p.xy * 2.7) + .5); return .14 * exp(3.2 * min(own, abs(p.x) > 64. ? .8 : 1.)); }
vec3 farCrowd(vec3 p) { float s=hash(floor(p.xy*1.8)+vec2(19.,11.));vec3 cloth=mix(vec3(.847,.999,1.16),vec3(1.231,1.022,.845),s);return cloth*vec3(person(p) * (uFlood > .5 ? 1.4 * mix(1., .72, smoothstep(-6., 2., hood(p))) : dusky() ? 1.147 : .964)); }
float nearCrowd(vec3 p) { return uFlood < .5 ? mix(1., .4, smoothstep(-6., 3., hood(p))) : .85; }
`

const suns = { day: [248, 41], cloudy: [248, 41], evening: [270, 6], dusk: [262, 1] }
export const passage = { value: 1 }
export const shade = () => ({ glsl, lamps, suns, uniforms: { uPassage: passage } })
