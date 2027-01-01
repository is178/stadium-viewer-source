// 国立の作り込み版。客席の形は shape.js、屋根は roof.js、付属の物は fittings.js、面と床の描き方は paint.js、光は shade.js、観客は crowd.js。ここで1つにまとめて、共通の組み立て（web/src/detail/assemble.js）へ渡す。
import * as THREE from '../../vendor/three.used.min.js'
import { crowd } from './crowd.js'
import { buildFittings } from './fittings.js'
import { alongRing, unring } from './geometry.js'
import { KINDS } from './kinds.js'
import { lampGlow } from './lamps.js'
import { farChair, farChairs, gateTexture, ground, surface, toneTexture } from './paint.js'
import { buildRoof } from './roof.js'
import { passage, shade } from './shade.js'
import { buildStands } from './shape.js'
import { assemble, linear } from '../../src/detail/assemble.js'
import { scoreOnly } from '../../src/detail/signs.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'

// 面の名前ごとの、色（光を掛ける前）と描き方。
const looks = {
  tread: [0x8b8f8f, KIND.step], riser: [0x7f8383, KIND.step], step: [0x918f8a, KINDS.aisle], floor: [0x8f9190, KIND.concrete],
  white: [0x9a9c9b, KIND.concrete], back1: [0x858786, KINDS.rearWall], grey: [0x929494, KIND.concrete], gate: [0x9a9c9b, KIND.concrete], gateSide: [0x6e6f6d, KIND.concrete], gateBack: [0x4c4f4c, KINDS.gateBack], pier: [0x95969a, KINDS.mouth], mouth: [0x929494, KINDS.mouth], dark: [0x2a2927, KIND.plain], slats: [0x3a3f42, KINDS.slats],
  soffit: [0x5f6466, KINDS.ceiling], ribbon: [0x1b2f4b, KINDS.ribbon], passage1: [0x3b3630, KINDS.passage], passage2: [0x8a7157, KINDS.passage], doorway: [0x6b6458, KINDS.doorway], deckDoor: [0xc4b190, KINDS.doorway], lounge: [0x4d443a, KIND.concrete], frame: [0x1b1e21, KIND.plain]
}

const usual = {
  day: crowd => ({ light: { haze: [0.24, 0.4, 0.66, 0.00004], ...crowd > 0.02 && { flood: 0.12 } } }),
  cloudy: () => ({ turf: 2, sky: 1.2, cloud: 1.12, light: { haze: [0.4, 0.46, 0.55, 0.00002] } }),
  evening: () => ({ expose: 1.75, sky: 2.1, light: { haze: [0.12, 0.14, 0.17, 0.00004] } }),
  dusk: () => ({ light: { haze: [0.045, 0.06, 0.085, 0.00006] } }),
  night: () => ({ sky: 0.3, turf: 1.4, stripe: 0.07, light: { haze: [0.06, 0.07, 0.065, 0.00008], top: [0.0008, 0.001, 0.002], low: [0.0016, 0.0021, 0.0036] } })
}

// 横の位置は、輪に沿った長さと輪の半径の和（輪の面でも、半径の向きの面でも、続いた数になる）。
function stands() {
  const mesh = new Mesher(), screens = new Mesher(), lap = alongRing(360)
  buildStands((name, corners) => {
    const p = corners.map(({ x, y, z }) => [x, y, z])
    if (name === 'screen') return screens.quad(...(p[0][0] > 0 ? p : [p[1], p[0], p[3], p[2]]), 0xffffff, 0, scoreOnly)
    if (!looks[name]) return
    const u = corners.map(q => { const { bearing, r } = unring(q); return alongRing(bearing) + (name === 'ribbon' || name === 'soffit' ? 0 : r) }), wraps = Math.max(...u) - Math.min(...u) > lap / 2
    mesh.quad(...p, ...looks[name], u.flatMap((v, i) => [wraps && v < lap / 2 ? v + lap : v, i >> 1]))
  })
  return { mesh, screens }
}

export async function createDetail(renderer, { kit }) {
  const { mesh, screens } = stands(), { roof, glass, lamps } = buildRoof(), { fittings, glass: shelters, exitLamps } = buildFittings({ step: looks.step[0], gate: looks.gate[0] }), clear = new Mesher()
  clear.append(glass); clear.append(shelters)
  const uniforms = { uTone: { value: toneTexture() }, uGates: { value: gateTexture() }, uTeam: { value: new THREE.Vector3() } }
  const detail = await assemble(renderer, {
    kit, shade: shade(), crowd: crowd(), surface: { ...surface, split: [[KINDS.timber], [KINDS.aisle], [KINDS.roofSteel], [KIND.step, KIND.concrete], [KIND.steel, KIND.loop]] }, ground, lamps: [], uniforms, head: 'uniform sampler2D uTone, uGates; uniform vec3 uTeam;',
    solids: [mesh.geometry(), roof.geometry(), fittings.geometry()], floors: [11.1, 21.2, 36], glass: clear.geometry(), screens: screens.geometry(),
    layers: [{ geometry: farChairs(), paint: farChair, order: 1, alphaToCoverage: true }, lampGlow(lamps, exitLamps)],
    look(look) {
      passage.value = look.inside ?? ((look.crowd ?? 0.6) > 0.02 ? 1 : 0)   // 通路の明かりは、試合の日は昼も点いている
      uniforms.uTeam.value.fromArray(linear(look.home ?? kit.home))
    }
  })
  return { ...detail, setLook(look = {}) { const own = usual[look.time ?? 'day']?.(look.crowd ?? 0.6); detail.setLook({ ...own, ...look, light: { ...own?.light, ...look.light } }) } }
}
