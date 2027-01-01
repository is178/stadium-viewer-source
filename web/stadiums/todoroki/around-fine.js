import { stadium } from './geometry.js'
import { wide } from './around.js'
import { Mesher } from '../../src/detail/mesh.js'
import { hash } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'

const { trees } = stadium.shell.around, FRONT = 120, GLASS = 121, LAND = 122, TOWN = 123, BANDS = 124
export const looks = {
  towerbrown: [albedo(0x8a7576), BANDS], towernavy: [albedo(0x646c88), GLASS], towerbeige: [albedo(0xb4baac), GLASS], towergray: [albedo(0xa3aab6), BANDS], towerwhite: [albedo(0xe2e6e6), BANDS], towerblack: [albedo(0x1c1e2a), GLASS], towerglass: [albedo(0x7fb0e0), GLASS],
  lowbuildings: [albedo(0xa87a6c), FRONT], lowcream: [albedo(0xd9d2bf), FRONT], land: [albedo(0x8f9389), LAND], town: [albedo(0xb2b9bb), TOWN]
}

export const pieces = {}
export const kinds = `if (kind == ${FRONT} || kind == ${GLASS}) {
  vec2 cell = vec2(kind == ${GLASS} ? 1.6 : 3.4, 3.1), q = u / cell, g = fract(q) - .5; float thin = smoothstep(1.2, .5, max(fwidth(q.x), fwidth(q.y))), one = hash(floor(q) + 3.);
  if (u.y > 0.) {
    float win = kind == ${GLASS} ? (1. - .8 * band(g.y - .42, .12)) * (1. - .5 * band(g.x - .48, .06)) : step(abs(g.y + .05), .3) * step(abs(g.x), .36);
    vec3 pane = kind == ${GLASS} ? mix(c, c * 1.35 + uLow * .02, one) : vec3(.05, .065, .08) * (.6 + one); c = mix(c * (kind == ${GLASS} ? 1. : .78), mix(c, pane, kind == ${GLASS} ? win : win * .85), thin);
    if (uFlood > .5) add = vec3(1., .78, .48) * step(.88, one) * (kind == ${GLASS} ? .1 : win * .18) * mix(.4, 1., thin);
  }
  if (uFlood > .5) c *= .3;
}
else if (kind == ${BANDS}) {
  vec2 q = u / vec2(6.4, 3.1), g = fract(q) - .5; float thin = smoothstep(1.1, .4, fwidth(q.y)), one = hash(floor(q) + 5.);
  if (u.y > 0.) { float slab = mix(.55, smoothstep(.02, .1, abs(g.y) - .22), thin); c *= mix(mix(.86, .42, smoothstep(.15, .5, c.r)), 1., slab) * (1. - .25 * band(g.x, .04) * thin); if (uFlood > .5) { c *= .3; add = vec3(1., .78, .48) * step(.84, one) * (1. - slab) * .18; } }
}
else if (kind == ${LAND}) { c = mix(c, vec3(.05, .085, .03), smoothstep(.45, .62, fbm(vP.xy * .012))) * (.8 + .4 * fbm(vP.xy * .3)) * (uFlood > .5 ? .16 : 1.); }
else if (kind == ${TOWN}) { float one = hash(vec2(floor(u.x / 11.), 1.)); c = mix(c, one < .4 ? vec3(.1, .13, .06) : vec3(.36, .33, .3), .75) * (.7 + .5 * hash(vec2(floor(u.x / 11.), 4.))); if (uFlood > .5) { c *= .12; add = vec3(1., .8, .5) * step(.95, hash(floor(u / vec2(3., 2.8)))) * .03; } }`

const [ROUND, RINGS, LOW] = [20, 12, 1.2], greens = [albedo(0x4f5a30), albedo(0x7a9040), albedo(0x44592f)]
export function crowns() {
  const mesh = new Mesher()
  mesh.reserveVertices(trees.length * (RINGS + 1) * (ROUND + 1))
  mesh.reserveIndices(trees.length * RINGS * ROUND * 6)
  trees.forEach((tree, at) => {
    const [x, y, r, top, kind] = tree, colour = greens[kind], first = mesh.vertices, away = Math.atan2(y, x), cone = kind === 2
    for (let i = 0; i <= RINGS; i++) for (let k = 0; k <= ROUND; k++) {
      const z = top - (top - LOW) * (i / RINGS) ** (cone ? 1 : 1.5), a = away + k / ROUND * 2 * Math.PI, turn = (k % ROUND) / ROUND * 2 * Math.PI
      const lump = cone ? 0.8 + 0.3 * (i % 2) + 0.12 * Math.sin(turn * 5 + i * 1.7 + at) + 0.1 * Math.sin(turn * 3 - i + at * 2) : 1 + 0.16 * Math.sin(turn * 3 + i * 0.9 + at * 1.7) + 0.12 * Math.sin(turn * 5 - i * 1.4 + at) + 0.09 * Math.sin(turn * 8 - i * 1.9 + at * 2)
      const w = Math.max(0.05, wide(tree, z, LOW) * lump), up = cone ? 0.35 : Math.max(-0.3, 1 - (top - z) / r), flat = 1 - Math.abs(up) * 0.6, l = Math.hypot(flat, up)
      const normal = [Math.cos(a) * flat, Math.sin(a) * flat, up].map(v => v / l * 127)
      mesh.vertex(x + w * Math.cos(a), y + w * Math.sin(a), z, normal[0], normal[1], normal[2], colour, hash(at, 3) * 0.99 + (cone ? 1 : 0), k / ROUND * 2 * Math.PI * r, z)
      if (i < RINGS && k < ROUND) { const q = first + i * (ROUND + 1) + k; mesh.face(q, q + ROUND + 1, q + ROUND + 2, q + 1) }
    }
  })
  return mesh.geometry()
}
export const leaf = `
vec3 v = normalize(uEye - vP), n = normalize(vN); vec2 u = vI.yz; bool cone = vI.x >= 1.; float seed = fract(vI.x) * 90., tone = fract(vI.x), far = distance(vP, uEye);
vec2 w = cone ? vec2(u.x * .9, u.y * 2.1 + .35 * sin(u.x * 1.3 + seed)) : u; float big = fbm(u * .42 + seed), tuft = fbm(w * 1.3 + seed * 1.7) * .5 + fbm(w * 4.7 + seed) * .5 + (fbm(w * 17. + seed) - .5) * .6 * smoothstep(90., 25., far);
float rim = dot(n, v) - .05 - (cone ? 1.15 : 1.05) * max(tuft - .36, 0.), cover = smoothstep(-.5, .5, rim / max(fwidth(rim), 1e-4)); if (cover < .02) discard;
n = normalize(n + 1.1 * (vec3(noise(u * 1.5 + seed), noise(u * 1.5 + seed + 9.), noise(u * 1.5 + seed + 17.)) - .5));
vec3 c = vC * mix(vec3(.95, .92, 1.1), vec3(1.3, 1.08, 1.4), tone) * (.62 + .85 * tuft) * (.7 + .6 * big); float shade = mix(.62, 1., smoothstep(.34, .62, tuft)) * mix(.4, 1., smoothstep(1., 9., vP.z)) * (uFlood > .5 ? .05 : 1.); sunny = .3 + .45 * smoothstep(.4, .62, tuft);
if (uFlood > .5) c *= .3; gl_FragColor = vec4(grade(light(c, vP, n, shade), vP), cover);`
