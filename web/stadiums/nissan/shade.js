// 日産スタジアムの、光のさえぎられ方。屋根の開口、1階にかぶさる2階の床、天井の明かり、屋根の縁に並ぶ照明。共通の式（web/src/detail/shade.js）が、面ごとに呼ぶ。
import * as THREE from '../../vendor/three.used.min.js'
import { lampGroups, model, place, roofEdgeZ, roofFrameZ } from './geometry.js'

const { d } = model, f = x => x.toFixed(3)

// 屋根の縁と、骨組みの前の縁の高さを、原点からの向きで引く表。
function roofHeights() {
  const n = 256, heights = new Uint8Array(n * 4)
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * Math.PI * 2 - Math.PI
    heights.set([(roofEdgeZ(model, a) - 28) * 255 / 16, (roofFrameZ(model, a) - 28) * 255 / 16, 0, 255], i * 4)
  }
  const roof = new THREE.DataTexture(heights, n, 1)
  roof.wrapS = THREE.RepeatWrapping
  roof.minFilter = roof.magFilter = THREE.LinearFilter
  roof.needsUpdate = true
  return roof
}

// 照明は屋根の前の縁に並ぶ。ここでは14か所にまとめて、面の明るさだけを出す。はじめの10か所がメインとバック、残りが両端の四隅。
const lamp = (side, v) => { const p = place(model.roof, side, v, model.layout.lamps.setback); return new THREE.Vector3(p.x, p.y, roofEdgeZ(model, Math.atan2(p.y, p.x)) - 5.3) }
const ends = lampGroups(model).filter(([side]) => side in model.ends), lamps = ['main', 'back'].flatMap(side => [-66, -33, 1, 34, 67].map(x => lamp(side, x)))
for (let i = 0; i < ends.length; i += 2) lamps.push(lamp(ends[i][0], (ends[i][1] + ends[i + 1][1]) / 2))

// 4つの円弧の輪から外へ何 m か（内側は負）を返す GLSL。geometry.js の offsetOf と同じ式。
const ring = (name, { arcs: { north: n, south: s, main: m, back: b } }, offset = 0) => `
float ${name}(vec2 p) { vec2 e = p.x < 0. ? vec2(${f(s.cx)}, ${f(s.R)}) : vec2(${f(n.cx)}, ${f(n.R)}), w = p.y < 0. ? vec2(${f(m.cy)}, ${f(m.R)}) : vec2(${f(b.cy)}, ${f(b.R)});
  return max(length(vec2(p.x - e.x, p.y)) - e.y, length(vec2(p.x - ${f(b.cx)}, p.y - w.x)) - w.y) - ${f(offset)}; }`

const glsl = `
uniform sampler2D uRoof;
// bowl は最前列から、eave は屋根の内側の縁から。${ring('bowl', model)}${ring('eave', model.roof, d.roof_inner_edge_setback)}
// 2階の床の高さ。これより下が、1階の天井。
float deck(float o) { return max(${f(d.tier2_front_row_height - 0.1)} + (o - ${f(d.tier2_front_row_setback + d.tier2_row_depth / 2)}) * ${f(d.tier2_riser / d.tier2_row_depth)}, ${f(d.tier2_band_bottom_height + 0.1)}); }
vec2 roofAt(vec2 p) { return 28. + 16. * texture2D(uRoof, vec2(atan(p.y, p.x) * .15915494 + .5, .5)).rg; }
// 日が当たるか。屋根の開口と、1階の上にかぶさる2階の床で決まる。
float sunlit(vec3 p) {
  if (uSunCol.r <= 0.) return 0.;
  vec2 k = uSun.xy / uSun.z, q = p.xy + k * max(0., 39. - p.z);
  float h = roofAt(q).x, t = max(0., h - p.z) / uSun.z; q = p.xy + k * max(0., h - p.z);
  float w = .15 + t * .006, lit = p.z > h ? 1. - smoothstep(.4, 1., eave(p.xy)) : smoothstep(-w, w, -eave(q));
  if (p.z < ${f(d.tier2_band_bottom_height)}) { float u = .05 + .006 * (12. - p.z) / uSun.z;
    lit *= smoothstep(-u, u, ${f(d.tier2_front_edge_setback)} - max(bowl(p.xy + k * (${f(d.tier2_band_bottom_height)} - p.z)), bowl(p.xy + k * (${f(d.tier2_band_top_height)} - p.z)))); }
  return lit;
}
// ピッチとトラックの上か（1）、客席か（0）。
float field(float o) { return smoothstep(-2., -7., o); }
// 空が見える割合。自分の側の屋根（1階の後ろは2階の床）の縁から、向かいの屋根の縁までの帯として計算する。ピッチの上の物は、まわり中から空の光を受ける。
float skyPart(vec3 p, vec3 n) {
  float o = bowl(p.xy); vec2 own = normalize(vec2(eave(p.xy), max(mix(38.5, 35.2, smoothstep(24., 30., p.z)) - p.z, .4))), far = normalize(vec2(o + 146., max(38. - p.z, 1.)));
  if (p.z < 11.7 && o > 9.) { vec2 c = normalize(vec2(o - ${f(d.tier2_front_edge_setback)}, ${f(d.tier2_band_bottom_height)} + .1 - p.z)); if (c.x > own.x) own = c; }
  return mix(.5 * max(0., n.z * (far.x - own.x) + dot(n.xy, inward(p.xy)) * (own.y - far.y)), n.z > 0. ? mix(.34, .5 * (far.x - own.x), n.z) : .34 * (1. + n.z), field(o));
}
float reach(vec3 p) {
  float o = bowl(p.xy);
  vec2 k = p.z > 12.5 ? vec2(mix(.85, .29, smoothstep(16.5, 19.5, p.z)), mix(.75, 1.3, smoothstep(19.5, 22.5, p.z)) * mix(1., .8, smoothstep(26., 28., p.z)))
    : mix(vec2(1.), mix(vec2(.72, .95), vec2(.3, .37), smoothstep(12., 17., o)) * mix(1., .6, smoothstep(20., 25., o)), smoothstep(1., 4., o));
  return mix(k.x, k.y, smoothstep(52., 74., abs(p.x)));
}
vec3 veil(vec3 p) {
  if (uFlood < .5) return vec3(0.);
  vec2 d = p.xy - uEye.xy; float h = max(length(d), 1.), up = (33. - uEye.z) / max(h - 25., 40.) - (p.z - uEye.z) / h;
  return vec3(.97, 1., .93) * uFlood * uFlood * uFlood * .0145 * exp(-5. * max(up, 0.)) * smoothstep(75., 205., h) * mix(.3, 1., smoothstep(.35, .72, dot(-d / h, inward(p.xy))))
    * mix(1., .05 + .95 * smoothstep(45., 105., abs(p.y)), smoothstep(60., 90., abs(p.x))) * smoothstep(-25., 0., bowl(p.xy)) * mix(1., .35, smoothstep(28.5, 31., p.z));
}
float floodlight(vec3 p, vec3 n) {
  float e = 0.; if (p.z > 11.6 && p.z < 21.) { float o = bowl(p.xy); if (o > 15.9 && p.z < deck(o)) return 0.; }   // 1階の天井には届かない
  for (int i = 0; i < ${lamps.length}; i++) { vec3 v = uLamp[i] - p; vec2 h = i < 10 ? vec2(0., sign(uLamp[i].y)) : normalize(uLamp[i].xy); float r = length(v), aim = dot(vec3(h * .88, .47), v) / r;
    // 灯具はグラウンドへ向いているので、真下の客席にはほとんど届かず（前の列の背中には、少し後ろの頭上から当たる）、同じ高さにある向かいの2階や壁にも、弱い光しか届かない。
    e += max(dot(n, v) / r, 0.) / max(r * r, 900.) * smoothstep(.5, .92, aim) * smoothstep(0., 42., dot(h, v.xy)) * mix(.2, 1., smoothstep(.02, .26, v.z / r)) * (i < 10 ? 1. : .5); }
  if (p.z > .5) e *= mix(reach(p) * mix(.42, mix(mix(2., 2.7, smoothstep(9., 15., p.z)), 1.5, smoothstep(52., 74., abs(p.x))), max(0., dot(n.xy, inward(p.xy)))), 1., field(bowl(p.xy)));
  return e * 3600. * (p.z > .5 ? uStands : 1.) * mix(1., uFlood * .12, smoothstep(27., 31., p.z)) * (1. - .75 * smoothstep(36., 38., p.z));
}
vec3 indoor(vec3 p, vec3 n) {
  if (p.z < 5. || p.z > 21.) return vec3(0.);
  float o = bowl(p.xy), up = max(n.z, 0.), roomy = p.x > ${f(model.layout.boxes[0])} && p.x < ${f(model.layout.boxes[1])} && p.y < -80. ? 1. : 0.;
  if (p.z > 11.6) return p.z > deck(o) || o < 15.9 ? vec3(0.) : roomy > .5 && uFlood > .5 ? vec3(1., .84, .54) * smoothstep(34., 26., o) * .26 : uIndoor * vec3(1., .84, .58) * (.08 + .13 * max(-n.z, 0.));
  vec3 e = vec3(1., .82, .55) * (1. - .6 * max(0., -dot(n.xy, inward(p.xy)))) * (.055 + min(uFlood, 1.) * .4 * pow(up, 4.) * smoothstep(19., 27., o)) * smoothstep(5., 22., o) * (.15 + .85 * up + .3 * max(0., dot(n.xy, inward(p.xy))));
  return roomy > .5 && uFlood > .5 && p.z > 6. ? e + vec3(1., .79, .44) * smoothstep(13., 20., o) * smoothstep(34., 26., o) * (.22 - .15 * max(0., -dot(n.xy, inward(p.xy))) + .45 * up + .6 * pow(up, 9.)) : e;
}
// 1階の後ろの列は、2階の床が低くかぶさり、外の明るさが細い帯からしか届かない。
float cave(vec3 p) { return p.z > 21. ? 1. : mix(1., .3, smoothstep(12., 26., bowl(p.xy)) * step(p.z, deck(bowl(p.xy)))); }
vec3 behind(vec3 p, vec3 n) {
  if (uFlood <= 0. || p.z > 10.) return vec3(0.);
  return vec3(.97, 1., .9) * uFlood * uStands * .6 * max(0., dot(n, normalize(vec3(-inward(p.xy) * .55, 1.)))) * smoothstep(20., 9., bowl(p.xy));
}
float backs(vec3 p, vec3 n) { return uFlood > .5 || p.z > 28. ? 1. : 1. - .88 * max(0., -dot(n.xy, inward(p.xy))) * (p.z < 11.7 ? smoothstep(8., 22., bowl(p.xy)) : smoothstep(14., 26., eave(p.xy))) * (uSunCol.r > 0. ? 1. - sunlit(p) : 1.); }
vec2 ambient(vec3 p, vec3 n) {
  float toPitch = max(0., dot(n.xy, inward(p.xy))), deep = backs(p, n) * cave(p);
  return vec2(skyPart(p, n) + (p.z > 28. ? .015 : mix(.035, .08, smoothstep(11.5, 13., p.z))) * deep,
    deep * mix(mix(.35 - .24 * step(.5, uFlood) * step(12., p.z), 1., toPitch), 1., field(bowl(p.xy)) * (1. - max(n.z, 0.))) * (.95 - .25 * n.z) * (p.z > 28. && abs(n.z) < .3 ? uFlood <= 0. ? .5 : uFlood < .15 ? 1. : uFlood > .5 ? .4 : .5 : 1.));
}
vec2 crowdAmbient(vec3 p, vec3 n) { return vec2(skyPart(p, n) + .035 * cave(p), (.35 + .65 * max(0., dot(n.xy, inward(p.xy)))) * (.7 + .5 * step(n.z, .5)) * cave(p)); }
float opening(vec3 p, vec3 r) { return r.z > .02 ? smoothstep(3., -3., eave(p.xy + r.xy * (38. - p.z) / r.z)) : 0.; }
float glare(vec3 p) { return mix(5., 1.6, step(12., p.z) * step(distance(p, uEye), 26.)); }
vec3 farCrowd(vec3 p) { return vec3(uFlood > .5 && p.z < 11.7 ? mix(1., 1.25, smoothstep(12., 20., bowl(p.xy))) : 1.); }
float nearCrowd(vec3 p) { return uFlood < .5 && p.z < 11.7 ? mix(1., .3, smoothstep(13., 22., bowl(p.xy))) : 1.; }
`

export const shade = () => ({ glsl, lamps, uniforms: { uRoof: { value: roofHeights() } } })
