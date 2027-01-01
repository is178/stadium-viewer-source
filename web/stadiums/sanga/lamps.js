import { lamps as spots } from './roof.js'
import { hidden } from './shade.js'
import * as THREE from '../../vendor/three.used.min.js'

export const lamps = spots.map(spot => spot.row === 'main' || spot.row === 'back'
  ? { ...spot, row: `${spot.row} ${spot.at[2].toFixed(1)}`, power: 1.8 }
  : { ...spot, power: .28 }).sort((a, b) => a.at[0] - b.at[0])

const strength = [['1.', 7], ['.6', 4.5], ['.3', 1.9], ['.05', 1.3]].map(([least, k]) => `uFlood > ${least} ? ${k.toFixed(1)}`).join(' : ')
export function bloom() {
  const part = (pick, size) => new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(pick)), size), geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.setAttribute('at', part(({ at }) => at, 3)); geometry.setAttribute('aim', part(({ aim }) => aim, 3)); geometry.instanceCount = spots.length
  return {
    geometry, order: 1001, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fragmentHead: 'varying vec2 vQ; varying float vOn;',
    vertexHead: `attribute vec3 at, aim; varying vec2 vQ; varying float vOn; uniform vec3 uEye, uSunCol; uniform float uFlood;\n${hidden}`,
    vertexMain: `
vec3 way = uEye - at; float far = length(way); way /= far; vec3 r = normalize(cross(vec3(0., 0., 1.), way)), u = cross(way, r), to = normalize(aim - at); float face = dot(way, to);
bool cage = abs(at.x) > 60.; float pick = pow(.5 + .5 * sin(at.x * .31 + at.z * .9 + atan(way.y, way.x) * 6.), 4.);
vOn = (${strength} : 0.) * smoothstep(-.1, .3, face) * (.04 + pick * exp((face - 1.) * 7.)) * (cage ? .04 : 1.) * (1. - hidden(at, uEye)); float wide = vOn > 1. ? .075 : .04, size = far * wide, ahead = min(far * .3, 6.);
vQ = position.xy * wide * 57.3; gl_Position = vOn > .02 ? place(at + way * ahead + (r * position.x + u * position.y) * size * (1. - ahead / far)) : vec4(0., 0., 2., 1.);`,
    paint: `float q = length(vQ), edge = vOn > 1. ? 4.3 : 2.3;
float core = exp(-q * q * 12.), halo = .065 * exp(-q * .79);
float glow = (core + halo) * (1. - smoothstep(.5, 1., q / edge));
gl_FragColor = vec4(mix(vec3(1.), vec3(.82, .94, 1.15), smoothstep(.25, 1.5, q)) * glow * vOn, 1.);`
  }
}
