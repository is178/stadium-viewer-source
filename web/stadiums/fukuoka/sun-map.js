import * as THREE from '../../vendor/three.used.min.js'
import { shapes } from './build.js'
import { chairs } from './rows.js'

const size = 1280, span = 272, scale = size / span
const red = 1028, float = 1015, nearest = 1003

function faces() {
  const xyz = []
  function take(name, points) {
    if (shapes.ground.has(name) || shapes.clear.has(name)) return
    for (const p of points) xyz.push(p.x, p.y, p.z)
  }
  shapes.build(take)
  chairs(take)
  return new Float32Array(xyz)
}

function triangle(map, a, b, c) {
  if (a[1] > b[1]) { const t = a; a = b; b = t }
  if (a[1] > c[1]) { const t = a; a = c; c = t }
  if (b[1] > c[1]) { const t = b; b = c; c = t }
  const y0 = Math.max(0, Math.ceil(a[1])), y1 = Math.min(size, Math.ceil(c[1]))
  if (y1 <= y0) return
  const dx = (c[0] - a[0]) / (c[1] - a[1]), dz = (c[2] - a[2]) / (c[1] - a[1])
  for (let y = y0; y < y1; y++) {
    const e = y < b[1] ? a : c, t = (y - e[1]) / (b[1] - e[1])
    const x = a[0] + dx * (y - a[1]), z = a[2] + dz * (y - a[1]), other = e[0] + (b[0] - e[0]) * t
    const lo = Math.max(0, Math.ceil(Math.min(x, other))), hi = Math.min(size, Math.ceil(Math.max(x, other)))
    if (lo >= hi) continue
    const slope = (e[2] + (b[2] - e[2]) * t - z) / (other - x)
    let depth = z + (lo - x) * slope
    for (let i = y * size + lo, end = y * size + hi; i < end; i++, depth += slope) {
      if (map[i] < depth) map[i] = depth
    }
  }
}

export function sunMap() {
  const source = faces(), map = new Float32Array(size * size), image = new THREE.DataTexture(map, size, size, red, float)
  image.magFilter = image.minFilter = nearest
  const right = new THREE.Vector3(), up = new THREE.Vector3(), last = new THREE.Vector3()
  const quad = Array.from({ length: 4 }, () => new Float32Array(3))
  function setSun(sun, time) {
    if (last.equals(sun) || !time.sunCol[0] || sun.z < 0) return
    last.copy(sun)
    right.set(-sun.y, sun.x, 0).normalize()
    up.crossVectors(sun, right)
    map.fill(-500)
    for (let k = 0; k < source.length;) {
      for (let j = 0; j < 4; j++) {
        const x = source[k++], y = source[k++], z = source[k++], v = quad[j]
        v[0] = (x * right.x + y * right.y) * scale + size / 2 - 0.5
        v[1] = (x * up.x + y * up.y + z * up.z) * scale + size / 2 - 0.5
        v[2] = x * sun.x + y * sun.y + z * sun.z
      }
      triangle(map, quad[0], quad[1], quad[2])
      triangle(map, quad[0], quad[2], quad[3])
    }
    image.needsUpdate = true
  }
  return { uniforms: { uCast: { value: image }, uAcross: { value: right }, uHigh: { value: up } }, setSun }
}

export const sunCode = `
uniform highp sampler2D uCast;
uniform vec3 uAcross, uHigh;
float sunlit(vec3 p) {
  if (uSun.z < 0.) return 0.;
  vec2 uv = vec2(dot(p, uAcross), dot(p, uHigh)) * ${scale.toFixed(7)} + ${(size / 2 - 0.5).toFixed(1)};
  if (min(uv.x, uv.y) < 0. || max(uv.x, uv.y) >= ${(size - 1).toFixed(1)}) return 1.;
  ivec2 at = ivec2(uv);
  vec4 fog = vec4(texelFetch(uCast, at, 0).r, texelFetch(uCast, at + ivec2(1, 0), 0).r,
                  texelFetch(uCast, at + ivec2(0, 1), 0).r, texelFetch(uCast, at + ivec2(1), 0).r);
  float bias = p.z < .07 ? .04 : .23;
  vec4 occluded = smoothstep(vec4(bias), vec4(bias + .2), fog - dot(p, uSun));
  vec2 a = mix(occluded.xz, occluded.yw, fract(uv.x));
  return 1. - mix(a.x, a.y, fract(uv.y));
}`
