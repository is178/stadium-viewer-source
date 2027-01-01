import * as THREE from '../../vendor/three.used.min.js'
import { shapes } from './build.js'
import { benches, chairs, seatKinds } from './rows.js'
import { kit, sides } from './support.js'
import { plainModel } from '../../src/plain.js'

const seats = Object.fromEntries(Object.entries(seatKinds).map(([kind, { colour }]) => [kind, colour]))

function spectators() {
  const geometry = new THREE.InstancedBufferGeometry(), positions = [], colours = []
  let seed = 1
  const roll = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  for (const { block, count, middle, at } of benches) {
    if (!block) continue
    const team = sides.get(block.code)
    for (let i = 0; i < count; i++) {
      if (roll() > (team === 'home' ? 0.9 : 0.55)) continue
      const shirt = roll() < (team ? 0.7 : 0.3) ? kit[team ?? 'home'] : roll() < 0.7 ? kit.shorts : 0xa4a6a8
      positions.push(...at(middle(i), -0.1, 0.44 + roll() * 0.08))
      colours.push(shirt >> 16, shirt >> 8 & 255, shirt & 255)
    }
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-0.21, 0, 0, 0.21, 0, 0, 0.21, 0.8, 0, -0.21, 0.8, 0], 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.setAttribute('seat', new THREE.InstancedBufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('shirt', new THREE.InstancedBufferAttribute(new Uint8Array(colours), 3, true))
  geometry.instanceCount = positions.length / 3
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, vertexShader: `
attribute vec3 seat, shirt;
varying vec3 cloth;
varying vec2 local;
void main() {
  cloth = shirt; local = position.xy;
  vec4 p = modelViewMatrix * vec4(seat, 1.);
  vec4 offset = modelViewMatrix[2] * local.y + vec4(local.x, 0., 0., 0.);
  gl_Position = p.z < -3. ? projectionMatrix * (p + offset) : vec4(0., 0., 2., 1.);
}`,
    fragmentShader: `
varying vec3 cloth;
varying vec2 local;
void main() {
  bool head = distance(local, vec2(0., .68)) < .115;
  if (!head && length(vec2(local.x, max(0., local.y - .41))) > .21) discard;
  gl_FragColor = vec4(head ? vec3(.13, .11, .10) : cloth, 1.);
}`
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  return mesh
}

export function createLight() {
  const group = plainModel({ ...seats, ...shapes.light }, shapes.build, chairs)
  group.add(spectators())
  return group
}
