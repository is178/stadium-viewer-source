import * as THREE from '../../vendor/three.used.min.js'
import { build } from './build.js'
import { crowd } from './crowd.js'
import { buildFittings, supporterFlags } from './fittings.js'
import { alongRing, unring } from './geometry.js'
import { KINDS } from './kinds.js'
import { lampGlow } from './lamps.js'
import { bars as barsPaint, barsHead, farChair, farChairs, ground, signTexture, surface } from './paint.js'
import { lampsOf, netSteel, roofs } from './roof.js'
import { shade } from './shade.js'
import { assemble, linear } from '../../src/detail/assemble.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'

const looks = {
  land: [0x47622f, KINDS.land], outside: [0x5d6656, KINDS.far], apron: [0x8b846c, KINDS.land], gutter: [0x6b685c, KIND.concrete], pit: [0x1f5a43, KIND.plain], cover: [0xb3aa8c, KIND.plain], benchSeat: [0x8c1a30, KIND.plain], board: [0x2a2b2c, KIND.plain],
  tread: [0x8c887a, KIND.step], riser: [0x868273, KIND.step], step: [0x98937f, KINDS.aisle], wall: [0x928c7e, KINDS.wall], walkFace: [0x928c7e, KINDS.hung], front: [0x989283, KINDS.hung], top: [0xa8a293, KIND.concrete], floor: [0x98937f, KIND.concrete], gateSide: [0x867f70, KINDS.gateSide], inside: [0x8d8862, KINDS.mouth], mouth: [0x4a483e, KINDS.mouth], desk: [0x97a58c, KINDS.desk],
  bandMain: [0x2a5d9c, KINDS.gateBand], bandBack: [0x2b6b62, KINDS.gateBand], bandNorth: [0x99302c, KINDS.gateBand], bandSouth: [0xcf6f46, KINDS.gateBand], fascia: [0x9a9486, KINDS.wall], ribbon: [0x0e1524, KINDS.ribbon], soffit: [0x7c786c, KINDS.soffit], rear: [0x8f8676, KINDS.wall], endWall: [0xa79a8b, KINDS.wall],
  boxWall: [0x3f433f, KIND.concrete], windowFrame: [0x86897f, KIND.plain], glass: [0x1a232a, KINDS.window], balcony: [0x9d988c, KINDS.wall], broadcast: [0xaba99d, KINDS.wall], vipFloor: [0x7a725f, KIND.concrete], vipRail: [0x18181b, KIND.plain], vipWall: [0xa89f86, KINDS.wall], wood: [0x6b4632, KIND.concrete], concourse: [0x6a6752, KINDS.mouth], pillar: [0x9b978b, KINDS.wall], frosted: [0x6d7b77, KINDS.frosted], panel: [0xb9bcbd, KIND.plain],
  screenFrame: [0x18222b, KIND.plain], screenBack: [0x757570, KIND.concrete], bandScreen: [0x141f42, KIND.plain], rail: [0xa5a7a4, KIND.steel],
  roofBand: [0xc4c6c0, KINDS.roofBand], roofPlate: [0x555c58, KINDS.roofPlate], roofBox: [0x4a4f4c, KINDS.roofBox], roofScreen: [0x5f5c52, KINDS.roofScreen], roofChord: [0xb9b6ab, KIND.plain], roofGirder: [0x6b6753, KINDS.girder], roofTop: [0x8a969c, KINDS.roofTop], roofSkin: [0x8f8a72, KINDS.membrane], roofHood: [0x2f2d2b, KINDS.hood], roofBar: [0x5a5542, KINDS.roofSteel], roofLattice: [0x57544a, KINDS.roofSteel], tower: [0x85877f, KINDS.tower], strut: [0x63625f, KINDS.roofSteel], walk: [0x26261f, KIND.plain], lamp: [0xa9abae, KINDS.lamp],
  woods: [0x3a4a34, KINDS.woods], lightPole: [0x54595a, KIND.plain], lightHead: [0x6f7678, KIND.plain], annexGlass: [0x33454e, KIND.plain], annexBand: [0x9aa8ae, KIND.plain], pylon: [0x84979d, KIND.plain]
}
const usual = {
  day: crowd => ({ expose: 1.1, light: { haze: [0.24, 0.4, 0.66, 0.00006], ...crowd > 0.02 && { flood: 0.1 } } }),
  cloudy: () => ({ expose: 1.4, turf: 1.1, sky: 1.25, cloud: 1.12, light: { haze: [0.4, 0.46, 0.55, 0.00003] } }),
  evening: () => ({ expose: 1.6, sky: 1.9, light: { haze: [0.12, 0.14, 0.17, 0.00005] } }),
  dusk: () => ({ expose: 1.25, sky: 2.2, turf: 1.8, light: { haze: [0.045, 0.06, 0.085, 0.00008] } }),
  night: () => ({ expose: 1.35, sky: 0.3, turf: 1.8, stripe: 0.09, light: { flood: 1, haze: [0.06, 0.07, 0.065, 0.0001], top: [0.0008, 0.001, 0.002], low: [0.0016, 0.0021, 0.0036] } })
}, always = { sides: ['home', 0.5] }

const straight = new Set(['roofBand', 'roofPlate', 'roofBox', 'roofScreen', 'roofGirder', 'roofTop', 'roofSkin', 'roofHood'])

function stands() {
  const mesh = new Mesher(), screens = new Mesher(), glass = new Mesher(), lap = alongRing(360, 0)
  let clock = null
  build((name, corners) => {
    const p = corners.map(({ x, y, z }) => [x, y, z])
    if (name === 'grass') return
    if (name === 'clockFace') return void (clock = p)
    if (name === 'screen') return screens.quad(clock[0], p[1], p[2], clock[3], 0xffffff, 0, [0, 0, 1, 0, 1, 1, 0, 1])
    if (name === 'benchRoof') return glass.quad(...p, 0xb9bdbb)
    if (!looks[name]) throw Error('色の無い面：' + name)
    const u = corners.map(q => { if (straight.has(name)) return q.x; const { bearing, s } = unring(q); return alongRing(bearing, s) }), wraps = Math.max(...u) - Math.min(...u) > lap / 2
    mesh.quad(...p, ...looks[name], name === 'lamp' ? [0, 0, 1, 0, 1, 1, 0, 1] : u.flatMap((v, i) => [wraps && v < lap / 2 ? v + lap : v, i >> 1]))
  })
  return { mesh, screens, glass }
}

export async function createDetail(renderer, { kit }) {
  const { mesh, screens, glass } = stands(), { fittings, bars, exits } = buildFittings(screens), net = new Mesher(), uniforms = { uTeam: { value: new THREE.Vector3() }, uPrint: { value: signTexture() } }
  netSteel(net, ...looks.roofBar, 0x39342a)
  const lamps = roofs.flatMap(side => lampsOf(side).map(lamp => { const { x, y, z } = side.place(...lamp.at); return { ...lamp, at: [x, y, z] } }))
  const detail = await assemble(renderer, {
    kit, shade: shade(), crowd: crowd(), surface: { ...surface, split: [[KINDS.membrane], [KINDS.roofSteel], [KINDS.aisle], [KIND.step, KIND.concrete], [KINDS.wall], [KIND.steel, KIND.loop]] }, ground, lamps: [], uniforms, head: 'uniform vec3 uTeam; uniform sampler2D uPrint;',
    solids: [mesh.geometry(), net.geometry(), fittings.geometry()], floors: [5.3, 16.8, 30], glass: glass.geometry(), screens: screens.geometry(), flags: supporterFlags().geometry(),
    layers: [{ geometry: farChairs(), paint: farChair, order: 1, alphaToCoverage: true }, { geometry: bars.geometry(), paint: barsPaint, fragmentHead: barsHead, order: 1, alphaToCoverage: true }, lampGlow(lamps, exits)],
    look(look) { uniforms.uTeam.value.fromArray(linear(look.home ?? kit.home)) }
  })
  return { ...detail, setLook(look = {}) { const own = usual[look.time ?? 'day']?.(look.crowd ?? 0.6); detail.setLook({ ...always, ...own, ...look, light: { ...own?.light, ...look.light } }) } }
}
