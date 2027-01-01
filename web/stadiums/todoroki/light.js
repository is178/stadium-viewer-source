import * as THREE from '../../vendor/three.used.min.js'
import { build, chairs, parts } from './build.js'

const seats = { bowl1_plank: 0xcfcab5, bowl1_chair_red: 0xb3363a, bowl1_chair_blue: 0x5aa9d8, bowl2_chair_red: 0xb3363a, bowl2_chair_blue: 0x3f6fa8, bowl2_chair_yellow: 0xe8c867, main_chair: 0x3894d4, main_chair_deep: 0x23506f, main_wood_seat: 0xa98a78 }

export function createLight() {
  const at = [], colours = [], palette = Object.fromEntries(Object.entries(Object.assign({ screen: 0x1d2a3a }, seats, ...parts.map(part => part.light))).map(([name, c]) => [name, new THREE.Color(c)]))
  const add = (name, [a, b, c, e]) => {
    const colour = palette[name]; if (!colour) throw Error('軽い3Dの色が無い面：' + name)
    const rgb = [colour.r, colour.g, colour.b].map(v => Math.round(65535 * v))
    for (const p of [a, b, c, a, c, e]) { at.push(p.x, p.y, p.z); colours.push(...rgb) }
  }
  build(add, false); chairs(add)
  const shape = new THREE.BufferGeometry()
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  shape.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(colours), 3, true))
  const group = new THREE.Group()
  group.scale.x = -1
  group.add(new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })))
  return group
}
