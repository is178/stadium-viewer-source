// ガラスの屋根の影と、表の鉄骨に当てた光線を、同じ地面の点で比べる。
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { skylight } from '../../web/stadiums/sanga/skylight.js'
import { openTable } from '../../web/src/sun.js'
import stadium from '../../web/stadiums/sanga/index.js'

const sky = JSON.parse(readFileSync(new URL('../../web/sky/sanga.json', import.meta.url)))
const table = openTable({ ...stadium, eye: p => p }, sky)
const { setSun, uniforms } = skylight(), mask = uniforms.uFrame.value, box = uniforms.uFrameBox.value
const { width, height, data } = mask.image
const day = { sunCol: [3], flood: 0 }
let checks = 0, edges = 0
for (const [az, alt] of [[180, 90], [142, 62], [212, 61], [236, 42], [263, 11]]) {
  const rad = Math.PI / 180, a = az * rad, h = alt * rad
  const sun = { x: Math.cos(a) * Math.cos(h), y: Math.sin(a) * Math.cos(h), z: Math.sin(h) }
  const start = mask.version
  setSun(sun, { sunCol: [0], flood: 1 })
  assert.equal(mask.version, start)
  setSun(sun, day)
  setSun(sun, day)
  assert.equal(mask.version, start + 1)
  assert.equal(mask.image.data, data)
  const sample = (x, y) => table.shaded({ x, y, z: 0 }, az + sky.frame.angle, alt)
  let shaded = 0
  for (let i = 0; i < 512; i++) {
    const u = (127 * i + 6) % width, v = (157 * i + 27) % height
    const x = box.x + (u + .5) / (box.z * width), y = box.y + (v + .5) / (box.w * height)
    const ink = data[v * width + u] === 255
    shaded += ink
    checks++
    if (ink === sample(x, y)) continue
    // 表は頂点をミリ単位に丸める。低い日ほど高さの丸めが影の横ずれに効く。
    const drift = .002 / sun.z
    assert.ok([[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => sample(x + drift * dx, y + drift * dy) === ink))
    edges++
  }
  assert.ok(shaded && shaded < 512)
  for (let i = 0; i < data.length; i += width) assert.equal(data[i] + data[i + width - 1], 0)
  for (let u = 0; u < width; u++) assert.equal(data[u] + data[data.length - width + u], 0)
}
console.log(`南の屋根の影と光線を${checks}か所で照合（表の丸め幅内のずれは${edges}か所）`)
