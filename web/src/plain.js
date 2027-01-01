// 軽い3Dの形。面の名前ごとの色を頂点に付けるだけで、光の計算はしない。
import * as THREE from '../vendor/three.used.min.js'

export function plainModel(light, ...builds) {
  const at = [], colours = [], palette = Object.fromEntries(Object.entries(light).map(([name, hex]) => { const { r, g, b } = new THREE.Color(hex); return [name, [r, g, b].map(v => Math.round(65535 * v))] }))
  const add = (name, [a, b, c, e]) => {
    if (!palette[name]) throw Error('軽い3Dの色が無い面：' + name)
    for (const p of [a, b, c, a, c, e]) { at.push(p.x, p.y, p.z); colours.push(...palette[name]) }
  }
  for (const build of builds) build(add, false)
  const shape = new THREE.BufferGeometry()
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  shape.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(colours), 3, true))
  const group = new THREE.Group()
  group.scale.x = -1
  group.add(new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })))
  return group
}
