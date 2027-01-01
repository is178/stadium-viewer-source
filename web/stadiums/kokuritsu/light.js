import * as THREE from '../../vendor/three.used.min.js'
import { tiers } from './geometry.js'
import { build, chairs } from './shape.js'

const betweenSunAndShade = {
  track: 0xb0675a, lane: 0xefdcd4, black: 0x3a3f45, cover: 0xd5d2cd, turf: 0x86a659, grass: 0x57a043, grating: 0x8d979c,
  white: 0xb4b9bc, back1: 0x8d9294, grey: 0x949a9d, gate: 0x9aa4a9, gateSide: 0x757a7b, gateBack: 0x3a3d3b, pier: 0x8b9092, mouth: 0x949a9d, dark: 0x232423, slats: 0x23282b, passage1: 0x23282b, passage2: 0x5e5a50, doorway: 0x23282b, deckDoor: 0x5e5a50, floor: 0x7d8589, step: 0x9aa1a5, tread: 0x6d7478, riser: 0x545b5e, soffit: 0x5d6468, lounge: 0x5e5a50, ribbon: 0x1b2f4b,
  deck: 0x3d3630, timber: 0x8f6a45, beam: 0x8f9a9d, truss: 0x5a6466, steel: 0x87918f, glass: 0xa9c4c9, post: 0x767c7e, lamp: 0xffffff, frame: 0x262b2e, screen: 0x2b5aa3
}
const cloth = Object.fromEntries(Object.entries({ white: 0xe2e6e3, green: 0x26463a, lime: 0xb3c489, grey: 0x9aa09d, brown: 0x74402f }).map(([name, c]) => [name, new THREE.Color(c)]))
const clothShare = {
  1: { white: .34, green: .3, lime: .14, grey: .08, brown: .14 },
  2: { white: .44, green: .28, lime: .16, grey: .08, brown: .04 },
  3: { white: .62, green: .18, lime: .1, grey: .09, brown: .01 }
}
let seed = 1
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
function clothOf({ tier, row }) {
  const extraBrownInFront = tier === 1 ? 0.35 * Math.max(0, 1 - row / 14) : 0
  if (random() < extraBrownInFront) return 'brown'
  let left = random()
  return Object.keys(cloth).find(name => (left -= clothShare[tier][name]) <= 0) ?? 'brown'
}
function daylightUnderRoof({ tier, row }) {
  const depth = row / tiers[tier].rows
  return tier === 3 ? 0.74 : depth > 0.7 ? 0.5 : depth > 0.5 ? 0.62 : 0.76
}
const chairColour = seat => cloth[clothOf(seat)].clone().multiplyScalar(daylightUnderRoof(seat) * (0.92 + 0.12 * random()))

export function createLight() {
  const at = [], colours = [], palette = Object.fromEntries(Object.entries(betweenSunAndShade).map(([name, c]) => [name, new THREE.Color(c)]))
  const add = (name, [a, b, c, e], seat) => {
    const colour = name === 'chair' ? chairColour(seat) : palette[name], rgb = [colour.r, colour.g, colour.b].map(v => Math.round(65535 * Math.min(1, v)))
    for (const p of [a, b, c, a, c, e]) { at.push(p.x, p.y, p.z); colours.push(...rgb) }
  }
  seed = 1; build(add); chairs(add)
  const shape = new THREE.BufferGeometry()
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  shape.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(colours), 3, true))
  const group = new THREE.Group()
  group.scale.x = -1
  group.add(new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })))
  return group
}
