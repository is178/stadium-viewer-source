import * as THREE from '../../vendor/three.used.min.js'
import { buildAround } from './around.js'
import { colours } from './colours.js'
import { buildShape } from './shape.js'

// 透けて見える物。後ろを消さずに、薄く重ねる。
const clear = { mesh: 0.6, benchGlass: 0.6, benchSide: 0.25, shelter: 0.9 }
// 日の当たり方。よく晴れた日の昼過ぎで、日はアウェイ側（-x）とバック側（+y）の間の空にある。数は、面の向きごとの明るさ。
const lit = { x: [0.97, 0.84], y: [0.9, 0.93], z: [0.62, 1] }
const even = new Set(['far', 'land', 'screen', 'clock', 'lamp'])   // 向きで明るさを変えない物

const shade = ([x, y, z]) => x * x * lit.x[+(x > 0)] + y * y * lit.y[+(y > 0)] + z * z * lit.z[+(z > 0)]
function normal(a, b, c, e) {
  const u = [c.x - a.x, c.y - a.y, c.z - a.z], v = [e.x - b.x, e.y - b.y, e.z - b.z], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n)
  return l ? n.map(k => k / l) : [0, 0, 1]
}

// スタンドと、まわりの建物と木。光の計算はせず、面の裏と表それぞれに、日の当たり方を掛けた色を付けておく。
export function createLight() {
  const group = new THREE.Group(), sets = new Map(), paint = new Map()
  group.scale.x = -1
  for (const { name, p } of [...buildShape(), ...buildAround()]) {
    const alpha = clear[name] ?? 1
    if (!sets.has(alpha)) sets.set(alpha, { position: [], color: [] })
    if (!paint.has(name)) paint.set(name, new THREE.Color(colours[name]))
    const { position, color } = sets.get(alpha), { r, g, b } = paint.get(name), n = normal(...p)
    for (const [side, order] of [[1, [0, 1, 2, 0, 2, 3]], [-1, [0, 2, 1, 0, 3, 2]]]) {
      const k = even.has(name) ? 1 : shade(n.map(v => v * side))
      for (const i of order) { position.push(p[i].x, p[i].y, p[i].z); color.push(r * k, g * k, b * k) }
    }
  }
  for (const [alpha, { position, color }] of sets) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3))
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: alpha < 1, opacity: alpha, depthWrite: alpha === 1 }))
    mesh.renderOrder = alpha < 1 ? 1 : 0
    group.add(mesh)
  }
  return group
}
