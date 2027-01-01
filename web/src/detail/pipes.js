// 丸い棒。三角形2つの板を、いつも目の方へ向けて描き、管の丸みと、丸い端は、画素ごとに計算する。どこまで近づいても角が出ない。目のすぐ前（0.25〜0.35 m）では、薄く消す。
import * as THREE from '../../vendor/three.used.min.js'

export class Pipes {
  constructor() { this.at = []; this.axis = []; this.way = []; this.info = []; this.colour = []; this.idx = [] }
  // p から q へ。r は半径。ways は両端での管の向き（曲がりの途中のつなぎ目で、板の端をそろえる）。round は、丸い端を付けるか（始まり、終わり）。
  add(p, q, r, colour, { ways, round = [1, 1] } = {}) {
    const axis = q.map((v, i) => v - p[i]), long = Math.hypot(...axis), k = this.info.length / 3; if (long < 1e-4) return
    const along = ways ?? [axis, axis].map(v => v.map(x => x / long))
    for (const [end, side] of [[0, -1], [0, 1], [1, 1], [1, -1]]) { this.at.push(...p); this.axis.push(...axis); this.way.push(...along[end].map(v => Math.round(v * 127)), 0); this.info.push(end + 2 * round[0] + 4 * round[1], side, r * 1.0073); this.colour.push(colour >> 16, colour >> 8 & 255, colour & 255, 255) }
    this.idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  geometry() {
    const g = new THREE.BufferGeometry(); for (const [name, list] of [['position', this.at], ['axis', this.axis], ['info', this.info]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), 3))
    g.setAttribute('way', new THREE.BufferAttribute(new Int8Array(this.way), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.colour), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.idx), 1)); return g
  }
}

// assemble.js の layers の1つ。色の掛け方は、共通の鉄の棒（surface.js の kind 5）と同じで、近くだけ、管の上の光と下の影を足す。
// gain は、光に掛ける数（GLSL。vP は、その画素の場所）で、head は、その式が使う関数。vEnd は、両端の先へはみ出した長さ（半径で割った数）。
// mirror は、磨いた棒に映る景色（GLSL の vec4。rgb が色、a が映る割合。n は面の向き）。書かなければ、どの棒も映さない。
export const pipes = (geometry, { head = '', gain = '1.', mirror } = {}) => ({
  geometry, order: 1, alphaToCoverage: true,
  vertexHead: 'uniform vec3 uEye; attribute vec3 axis, way, info, color; varying vec3 vC, vSide, vFace; varying vec2 vEnd; varying float vAcross;',
  vertexMain: `
float code = info.x, end = mod(code, 2.), all = length(axis); vec2 capped = vec2(mod(floor(code * .5), 2.), floor(code * .25)); vec3 dir = axis / all, to = uEye - position, turn = normalize(way);
vec2 over = info.z / max(vec2(length(cross(dir, normalize(to))), length(cross(dir, normalize(to - axis)))), .25) * capped * step(length(to - axis * end), 15.); float s = mix(-over.x, all + over.y, end);
vec3 side = cross(turn, to - axis * end); side = dot(side, side) < 1e-8 ? vec3(1., 0., 0.) : normalize(side);
vEnd = vec2(over.x > 0. ? -s / over.x : -1., over.y > 0. ? (s - all) / over.y : -1.); vAcross = info.y; vSide = side; vFace = cross(side, turn); vC = pow(color.rgb, vec3(2.2)); gl_Position = place(position + dir * s + side * info.y * info.z);`,
  fragmentHead: 'varying vec3 vC, vSide, vFace; varying vec2 vEnd; varying float vAcross;' + head,
  paint: `
float far = distance(vP, uEye), end = max(max(vEnd.x, vEnd.y), 0.), d = length(vec2(vAcross, end)), a = end > 0. ? clamp((1. - d) / max(fwidth(d), 1e-4) + .5, 0., 1.) : 1.; a *= smoothstep(.25, .35, far); if (a < .05) discard;
vec3 n = normalize(normalize(vSide) * vAcross + normalize(vFace) * sqrt(max(1. - vAcross * vAcross, 0.))), v = normalize(uEye - vP); if (dot(n, v) < 0.) n = reflect(n, normalize(vFace));
vec3 soft = normalize(n * .7 + vec3(inward(vP.xy) * .4, .6)), c = vC * (uFlood > .5 ? mix(.55, .34, smoothstep(8., 40., far)) : uSunCol.r > 0. ? .6 : .34), lit = light(c, vP, soft, .95); if (uFlood <= .5) lit += c * (uBounce * 1.1 + uSky * .22);
lit *= ${gain}; float near = 1. - smoothstep(6., 25., far); lit *= mix(1., .62 + .5 * smoothstep(-.4, 1., n.z), near); lit += (gloss(vP, n, v) * .5 + light(vec3(.26), vP, n, .95) * smoothstep(.78, .92, n.z)) * near;
${mirror ? `vec4 seen = ${mirror}; lit = mix(lit, seen.rgb, seen.a);\n` : ''}gl_FragColor = vec4(grade(lit, vP), a);`
})
