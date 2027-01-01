// 作り込んだ3Dの木。場所と高さは、軽い3D（around.js）と同じ data/mitsuzawa.json の trees。丸い葉のかたまりの、ふちを葉の形にちぎって描く。
import { data } from './geometry.js'
import { Mesher } from '../../src/detail/mesh.js'
import { hash } from '../../src/detail/random.js'

const [ROUND, RINGS, LOW] = [20, 10, 1.2]
export function crowns(colour) {
  const mesh = new Mesher()
  mesh.reserveVertices(data.around.trees.length * (RINGS + 1) * (ROUND + 1))
  mesh.reserveIndices(data.around.trees.length * RINGS * ROUND * 6)
  data.around.trees.forEach(([x, y, r, top], tree) => {
    const wide = z => { const h = (top - z) / (1.15 * r); return r * (h < 1 ? Math.sqrt(1 - (1 - h) ** 2) : 1 - 0.28 * (top - 1.15 * r - z) / Math.max(1, top - 1.15 * r - LOW)) }, first = mesh.vertices, away = Math.atan2(y, x)
    for (let i = 0; i <= RINGS; i++) for (let k = 0; k <= ROUND; k++) {
      // 高さは、丸い頭ほど細かく分ける。角の 0 は、スタジアムから見て裏側に置く。
      const z = top - (top - LOW) * (i / RINGS) ** 1.5, a = away + k / ROUND * 2 * Math.PI, turn = (k % ROUND) / ROUND * 2 * Math.PI, lump = 1.02 + 0.09 * Math.sin(turn * 5 + i * 1.1 + tree) + 0.07 * Math.sin(turn * 8 - i * 1.9 + tree * 2) + 0.06 * Math.sin(i * 2.3 + turn * 3 + tree * 3), w = wide(z) * lump, up = Math.max(-0.3, 1 - (top - z) / r), l = Math.hypot(1 - Math.abs(up) * 0.6, up)
      const normal = [Math.cos(a) * (1 - Math.abs(up) * 0.6), Math.sin(a) * (1 - Math.abs(up) * 0.6), up].map(v => v / l * 127)
      mesh.vertex(x + w * Math.cos(a), y + w * Math.sin(a), z, normal[0], normal[1], normal[2], colour, hash(tree, 3), k / ROUND * 2 * Math.PI * r, z)
      if (i < RINGS && k < ROUND) { const q = first + i * (ROUND + 1) + k; mesh.face(q, q + ROUND + 1, q + ROUND + 2, q + 1) }
    }
  })
  return mesh.geometry()
}
// u.x は幹のまわりの長さ（m）、u.y は高さ（m）。種は木ごとに違う数。
export const paint = `
vec3 v = normalize(uEye - vP), n = normalize(vN); vec2 u = vI.yz; float seed = vI.x * 90., big = fbm(u * .5 + seed), leaf = fbm(u * 1.5 + seed * 1.7) * .45 + fbm(u * 5.3 + seed) * .55 + (fbm(u * 19. + seed) - .5) * .6 * smoothstep(70., 20., distance(vP, uEye)), rim = dot(n, v) - .06 - .8 * max(leaf - .4, 0.), cover = smoothstep(-.5, .5, rim / max(fwidth(rim), 1e-4));
if (cover < .02) discard;
n = normalize(n + 1.1 * (vec3(noise(u * 1.7 + seed), noise(u * 1.7 + seed + 9.), noise(u * 1.7 + seed + 17.)) - .5));
vec3 c = vC * (uFlood > .5 ? .3 : 1.) * mix(vec3(.8, .9, .75), vec3(1.25, 1.1, 1.), vI.x) * (.4 + 1.2 * leaf) * (.6 + .8 * big); float shade = mix(.3, 1., smoothstep(.34, .62, leaf)) * mix(.45, 1., smoothstep(2., 9., vP.z)); sunny = .2 + .8 * smoothstep(.4, .62, leaf);
gl_FragColor = vec4(grade(light(c, vP, n, shade), vP), cover);`
