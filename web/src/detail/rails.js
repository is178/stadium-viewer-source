// 手すり、支柱、縦格子の柵、網。points は足もとの折れ線 [[x, y, z], …]（ピッチの座標、m）で、高さは足もとから測る。
import { KIND } from './mesh.js'
import { mix, pairs } from '../pen.js'

const up = ([x, y, z], h) => [x, y, z + h], long = ([p, q]) => Math.hypot(...q.map((v, i) => v - p[i]))

// 横に渡す棒。high は棒の中心の高さ、thick は太さ。
export const rail = (mesh, points, high, thick, colour) => { for (const [p, q] of pairs(points)) mesh.beam(up(p, high), up(q, high), thick, colour, KIND.steel) }
// 折れ線の上に、同じ間隔で並ぶ点。両端にも置く。gap は目安の間隔、edge は両端からの控え。
export function along(points, gap, edge = 0) {
  const legs = pairs(points), total = legs.reduce((sum, leg) => sum + long(leg), 0) - 2 * edge, n = Math.max(1, Math.round(total / gap))
  return Array.from({ length: n + 1 }, (_, i) => {
    let left = edge + total * i / n, k = 0
    while (k < legs.length - 1 && left > long(legs[k])) left -= long(legs[k++])
    const [p, q] = legs[k]; return p.map((v, j) => mix(v, q[j], left / long(legs[k])))
  })
}
export const posts = (mesh, points, gap, [low, high], thick, colour, edge = 0) => { for (const p of along(points, gap, edge)) mesh.beam(up(p, low), up(p, high), thick, colour, KIND.steel) }

// 柵と網は、棒を1本ずつ作ると遠くでちらつくので、1枚の面に、覆う割合で描く。間隔と太さは、面の種類の代わりに1つの数へ詰めて、下の fence へ渡す。
// 縦格子。gap は棒の間隔（0.99 まで）、bar は棒の太さ（0.099 まで）、post と width は太い柱の間隔（9.9 まで）と太さ。柱が無ければ書かない。
export const grille = (bars, points, high, { gap, bar, post = 0, width = 0 }, colour) => sheet(bars, points, high, Math.round(gap * 100) + 100 * Math.round(bar * 1000) + 1e4 * Math.round(post * 10) + 1e6 * Math.round(width * 100), colour)
// 縦横の網。gap は目の大きさ（0.999 まで）、bar は線の太さ。
export const net = (bars, points, high, { gap, bar }, colour) => sheet(bars, points, high, -(Math.round(gap * 1000) + 1000 * Math.round(bar * 1000)), colour)
function sheet(bars, points, [low, high], code, colour) {
  let u = 0
  for (const [p, q] of pairs(points)) { const v = u + long([p, q]); bars.quad(up(p, low), up(q, low), up(q, high), up(p, high), colour, code, [u, low, v, low, v, high, u, high]); u = v }
}

// bars に貯めた柵と網の描き方（assemble.js の layers の1つ）。
export const fence = geometry => ({
  geometry, order: 1, alphaToCoverage: true,
  vertexHead: 'attribute vec3 color, info; varying vec3 vN, vC; varying vec2 vU; varying vec4 vBar; varying float vNet;',
  vertexMain: `vN = normal; vC = pow(color, vec3(2.2)); vU = info.yz; float code = floor(abs(info.x) + .5); vNet = step(info.x, -.5);
vBar = vNet > .5 ? vec4(mod(code, 1000.) / 1000., floor(code / 1000.) / 1000., 0., 0.) : vec4(mod(code, 100.) / 100., mod(floor(code / 100.), 100.) / 1000., mod(floor(code / 1e4), 100.) / 10., floor(code / 1e6) / 100.); gl_Position = place(position);`,
  fragmentHead: `varying vec3 vN, vC; varying vec2 vU; varying vec4 vBar; varying float vNet;
float cover(float x, float p, float h, float e) { float d = abs(mod(x, p) - p * .5); return mix(max(min(d + e * .5, h) - max(d - e * .5, -h), 0.) / e, 2. * h / p, smoothstep(.4, .9, e / p)); }`,
  paint: `
float e = max(length(vec2(dFdx(vU.x), dFdy(vU.x))), 1e-4), t = max(length(vec2(dFdx(vU.y), dFdy(vU.y))), 1e-4), far = distance(vP, uEye), a = cover(vU.x, vBar.x, vBar.y * .5, e);
if (vNet > .5) a = max(a, cover(vU.y, vBar.x, vBar.y * .5, t)); else if (vBar.z > .05) a = max(a, cover(vU.x + vBar.z * .5, vBar.z, vBar.w * .5, e));
if (a < .05 || far < .6) discard;
vec3 c = vC * (uFlood > .5 ? mix(.55, .4, smoothstep(8., 40., far)) : uSunCol.r > 0. ? .7 : .5), lit = light(c, vP, normalize(vec3(inward(vP.xy + .01), .5)), .95); if (uFlood < .5) lit += c * (uBounce * .8 + uSky * .2);
gl_FragColor = vec4(grade(lit, vP), a);`
})
