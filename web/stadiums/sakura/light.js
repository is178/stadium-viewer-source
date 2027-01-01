import * as THREE from '../../vendor/three.used.min.js'
import { shapes } from './build.js'
import { stadium } from './geometry.js'
import { benches, chairs } from './rows.js'
import { kit, sideOf } from './support.js'
import { edge, edges } from './turf.js'
import { plainModel } from '../../src/plain.js'

const seats = Object.fromEntries(Object.entries(stadium.shell.chairs.kinds).map(([kind, { colour }]) => [kind, colour]))

function spectators() {
  const places = [], cloth = [], greys = [0x2a2c33, 0x5b5f66, 0xa4a6a8, 0x23293a]; let seed = 1
  const roll = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  for (const { block, seatless, count, middle, at } of benches) {
    if (seatless) continue
    const side = sideOf(block), full = side?.cheer ? 0.85 : 0.5, dyed = side?.fans ?? 0.4
    for (let i = 0; i < count; i++) {
      if (roll() > full) continue
      const shirt = roll() < dyed * 0.75 ? kit[side?.team ?? 'home'] : greys[roll() * greys.length | 0]
      places.push(...at(middle(i), -0.1, 0.4 + roll() * 0.08)); cloth.push(shirt >> 16, shirt >> 8 & 255, shirt & 255)
    }
  }
  const board = new THREE.InstancedBufferGeometry()
  board.setAttribute('position', new THREE.Float32BufferAttribute([-0.21, 0, 0, 0.21, 0, 0, 0.21, 0.8, 0, -0.21, 0.8, 0], 3)); board.setIndex([0, 1, 2, 0, 2, 3])
  board.setAttribute('seat', new THREE.InstancedBufferAttribute(new Float32Array(places), 3)); board.setAttribute('shirt', new THREE.InstancedBufferAttribute(new Uint8Array(cloth), 3, true)); board.instanceCount = places.length / 3
  const mesh = new THREE.Mesh(board, new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 seat, shirt; varying vec3 vCloth; varying vec2 vAt; void main() { vCloth = shirt; vAt = position.xy; vec4 p = modelViewMatrix * vec4(seat, 1.); gl_Position = p.z < -3. ? projectionMatrix * (p + modelViewMatrix[2] * vAt.y + vec4(vAt.x, 0., 0., 0.)) : vec4(0., 0., 2., 1.); }',
    fragmentShader: 'varying vec3 vCloth; varying vec2 vAt; void main() { bool head = distance(vAt, vec2(0., .68)) < .115; if (!head && length(vec2(vAt.x, max(0., vAt.y - .41))) > .21) discard; gl_FragColor = vec4(head ? vec3(.13, .11, .1) : vCloth, 1.); }'
  }))
  mesh.frustumCulled = false
  return mesh
}

export function createLight() {
  const model = plainModel({ ...edges, ...seats, ...shapes.light }, shapes.build, chairs, ...shapes.ground.size ? [] : [edge])
  model.add(spectators())
  return model
}
