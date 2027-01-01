import * as THREE from '../../vendor/three.used.min.js'
import { build, chairs } from './build.js'
import { chairKind } from './seats.js'

const betweenSunAndShade = {
  grass: 0x5fa049, land: 0x86ab78, outside: 0x8b9382, apron: 0xb9b098, gutter: 0x8c877c, pit: 0x2f7a5c, cover: 0xd2c9a8, benchRoof: 0xb9c0bd, benchSeat: 0x8c3a4c, board: 0x3a3b3c,
  tread: 0xc9c5b2, step: 0xd2cebb, riser: 0xa9a593, wall: 0xd0cbbb, walkFace: 0xd0cbbb, front: 0xd8d3c4, top: 0xe0dccd, mouth: 0x3b3a35, floor: 0xb7b19d, gateSide: 0xb9b3a2, inside: 0x9c9778, desk: 0xcfd9c2,
  bandMain: 0x3a74b4, bandBack: 0x3f8a80, bandNorth: 0xb5403c, bandSouth: 0xe8875f, fascia: 0xc6c1b1, ribbon: 0x1b2b57, soffit: 0x77746a, rear: 0xb1a695, endWall: 0xdac9bd,
  boxWall: 0x4b504c, windowFrame: 0x9fa3a0, glass: 0x26323b, balcony: 0xcbc6ba, broadcast: 0xdcdacf, vipFloor: 0x8f8878, vipRail: 0x26262a, vipWall: 0xd9cfb2, wood: 0x8a6248, concourse: 0x5b5a50, pillar: 0xcfcabd, frosted: 0x8fa09b, panel: 0x2b3f78,
  screenFrame: 0x1f2c36, screenBack: 0x8f8f8b, clockFace: 0x22303b, screen: 0x2b5aa3, bandScreen: 0x1d2c55, rail: 0xc9cbc8,
  roofBand: 0xe6e9e6, roofPlate: 0x7b837e, roofBox: 0x4c514d, roofScreen: 0x66655b, roofChord: 0xd9d6cd, roofGirder: 0x3f3d39, roofTop: 0xb4c0c6, roofSkin: 0xcfc9ae, roofHood: 0x403d3b, roofBar: 0x6d6650, roofLattice: 0x6a675d, tower: 0xdcdfd8, strut: 0x7c7b78, walk: 0x2a2b2e, lamp: 0xf2f2e8,
  woods: 0x74897a, lightPole: 0x6f7678, lightHead: 0x8b9396, annexGlass: 0x4b6470, annexBand: 0xc3d3da, pylon: 0xa9c4cb
}
const cloth = Object.fromEntries(Object.entries({ deep: 0x5a78b0, blue: 0x7598b8, green: 0x71b597, pale: 0xa3bdc4, padded: 0x7a89ab, upper: 0xb2baa3, letter: 0x4b8264, table: 0xb9c4a8 }).map(([name, c]) => [name, new THREE.Color(c)]))
let seed = 1
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647, chairColour = seat => cloth[chairKind(seat)].clone().multiplyScalar(0.93 + 0.12 * random())

export function createLight() {
  const at = [], colours = [], palette = Object.fromEntries(Object.entries(betweenSunAndShade).map(([name, c]) => [name, new THREE.Color(c)]))
  const add = (name, [a, b, c, e], seat) => {
    const colour = name === 'chair' ? chairColour(seat) : palette[name], rgb = [colour.r, colour.g, colour.b].map(v => Math.round(65535 * Math.min(1, v)))
    for (const p of [a, b, c, a, c, e]) { at.push(p.x, p.y, p.z); colours.push(...rgb) }
  }
  seed = 1; build(add, false); chairs(add)
  const shape = new THREE.BufferGeometry()
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  shape.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(colours), 3, true))
  const group = new THREE.Group()
  group.scale.x = -1
  group.add(new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })))
  return group
}
