// 南のガラス屋根の影。斜材と桟は、描画に使う断面を日射の方向へ投影する。
// どの席にも共通の影なので、太陽の向きが変わったときだけ作る。
import * as THREE from '../../vendor/three.used.min.js'
import { build, glassFrame } from './roof.js'

const width = 1024, height = 2048

function panels() {
  const data = []
  build((name, points) => {
    if (!glassFrame(name, points)) return
    for (let j = 2; j < points.length; j++) {
      for (const p of [points[0], points[j - 1], points[j]]) data.push(p.x, p.y, p.z)
    }
  }, true)
  return new Float32Array(data)
}

// 横一列ずつ、三角形の左右の辺の間にある画素の中心を塗る。
function triangle(data, ax, ay, bx, by, cx, cy) {
  if (by < ay) { const x = ax, y = ay; ax = bx; ay = by; bx = x; by = y }
  if (cy < by) { const x = bx, y = by; bx = cx; by = cy; cx = x; cy = y }
  if (by < ay) { const x = ax, y = ay; ax = bx; ay = by; bx = x; by = y }
  const start = Math.ceil(ay), end = Math.ceil(cy)
  if (start >= end) return
  const long = (cx - ax) / (cy - ay), top = by === ay ? 0 : (bx - ax) / (by - ay), bottom = cy === by ? 0 : (cx - bx) / (cy - by)
  for (let i = start; i < end; i++) {
    const x = ax + (i - ay) * long
    const y = i < by ? ax + (i - ay) * top : bx + (i - by) * bottom
    const from = i * width + Math.ceil(Math.min(x, y)), to = i * width + Math.ceil(Math.max(x, y))
    if (to - from > 16) data.fill(255, from, to)
    else for (let j = from; j < to; j++) data[j] = 255
  }
}

export function skylight() {
  const points = panels(), xy = new Float32Array(points.length / 3 * 2)
  const data = new Uint8Array(width * height), box = new THREE.Vector4()
  const mask = new THREE.DataTexture(data, width, height, THREE.RedFormat)
  mask.minFilter = THREE.LinearMipmapLinearFilter
  mask.magFilter = THREE.LinearFilter
  mask.generateMipmaps = true
  mask.needsUpdate = true
  let x, y
  function setSun(sun, { sunCol, flood }) {
    if (!sunCol[0] && !(flood > .3 && flood < .5)) return
    const z = Math.max(sun.z, .02), a = sun.x / z, b = sun.y / z
    if (x === a && y === b) return
    x = a; y = b
    let left = Infinity, right = -Infinity, low = Infinity, high = -Infinity
    for (let i = 0, j = 0; i < points.length; i += 3) {
      const u = points[i] - x * points[i + 2], v = points[i + 1] - y * points[i + 2]
      left = Math.min(left, u); right = Math.max(right, u)
      low = Math.min(low, v); high = Math.max(high, v)
      xy[j++] = u; xy[j++] = v
    }
    // 縁の外で投影を引き延ばさないよう、周囲に余白を置く。
    box.set(left - 2, low - 2, 1 / (right - left + 4), 1 / (high - low + 4))
    data.fill(0)
    for (let i = 0; i < xy.length; i += 2) {
      xy[i] = (xy[i] - box.x) * box.z * width - .5
      xy[i + 1] = (xy[i + 1] - box.y) * box.w * height - .5
    }
    for (let i = 0; i < xy.length; i += 6) triangle(data, xy[i], xy[i + 1], xy[i + 2], xy[i + 3], xy[i + 4], xy[i + 5])
    mask.needsUpdate = true
  }
  return { setSun, uniforms: { uFrame: { value: mask }, uFrameBox: { value: box } } }
}

export const shadeFrame = `
uniform sampler2D uFrame;
uniform vec4 uFrameBox;
float clearFrame(vec3 p, vec2 k, float soft) {
  vec2 uv = (p.xy - p.z * k - uFrameBox.xy) * uFrameBox.zw;
  vec2 density = vec2(textureSize(uFrame, 0)) * uFrameBox.zw;
  float pixel = sqrt(density.x * density.y) * soft;
  float shade = textureLod(uFrame, uv, log2(max(1., pixel))).r;
  return 1. - shade * (1. - smoothstep(19.8, 23., p.z));
}`
