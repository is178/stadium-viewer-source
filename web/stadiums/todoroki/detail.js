import * as THREE from '../../vendor/three.used.min.js'
import { crowns, leaf } from './around-fine.js'
import { boards } from './boards.js'
import { build, screens as lit } from './build.js'
import { supporterFlags } from './cloths.js'
import { crowd } from './crowd.js'
import { floors } from './ground.js'
import { floor } from './ground-fine.js'
import { stadium } from './geometry.js'
import { K } from './kinds.js'
import { lampGlow } from './lamps.js'
import { bars as barsPaint, farChair, farChairs, head, printTexture, surface } from './paint.js'
import { buildPieces, fine } from './pieces.js'
import { shade, suns } from './shade.js'
import { assemble, linear } from '../../src/detail/assemble.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { scoreOnly } from '../../src/detail/signs.js'
import { goals } from '../../src/detail/turf.js'
import { PITCH } from '../../src/field.js'

const poles = stadium.shell.ground.net_poles

const toward = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)
const usual = {
  day({ sun = suns.day }) {
    const k = Math.min(1, Math.max(0, (26 - sun[1]) / 18))
    return { expose: 1.1 - 0.04 * k, sky: 1.15, stripe: 0.13, light: { haze: [0.24, 0.4, 0.66, 0.00006], sunCol: toward([3.3, 2.95, 1.95], [3.4, 2.5, 1.2], k), sky: toward([0.3, 0.52, 1.2], [0.62, 0.68, 0.8], k), low: toward([0.62, 0.9, 1], [0.74, 0.92, 0.93], k) } }
  },
  cloudy: () => ({ expose: 1.4, sky: 0.235, stripe: 0.15, light: { haze: [0.4, 0.46, 0.55, 0.00003], cloud: [0.57, 0.67, 0.83, 3.4] } }),
  evening: () => ({ expose: 1.6, sky: 1.9, light: { haze: [0.12, 0.14, 0.17, 0.00005] } }),
  dusk: () => ({ expose: 1.25, sky: 2.2, light: { haze: [0.045, 0.06, 0.085, 0.00008] } }),
  night: () => ({ expose: 1.9, sky: 0.13, stands: 0.32, stripe: 0.085, light: { flood: 1, haze: [0.06, 0.07, 0.065, 0.0001], top: [0.0008, 0.001, 0.002], low: [0.0016, 0.0021, 0.0036] } })
}, always = { sides: ['home', 0.4] }

function solids() {
  const mesh = new Mesher(), screens = new Mesher(), looks = Object.assign({}, ...fine.map(part => part.looks))
  build((name, corners, uv = [0, 0, 1, 0, 1, 1, 0, 1]) => {
    if (floors.has(name)) return
    const p = corners.map(({ x, y, z }) => [x, y, z])
    if (lit.has(name)) return screens.quad(...p, 0xffffff, 0, scoreOnly)
    mesh.quad(...p, ...looks[name], uv)
  }, true)
  boards(mesh); goals(mesh, { drawn:true, back: poles.x - PITCH.length / 2, y: poles.y, top: poles.top - 0.01, tie: 2.4, colour: 0x1c1c1c })
  return { mesh, screens }
}

export async function createDetail(renderer, { kit }) {
  const { mesh, screens } = solids(), { mesh: small, bars, glass } = buildPieces(), uniforms = { uTeam: { value: new THREE.Vector3() }, uPrint: { value: printTexture() } }
  const detail = await assemble(renderer, {
    kit, shade: shade(), crowd: crowd(), surface: { ...surface, split: [[KIND.step, KIND.concrete], [K.aisle], [KIND.steel]] }, ground: floor, lamps: [], uniforms, head,
    solids: [mesh.geometry(), small.geometry()], floors: [6, 14, 22], glass: glass.geometry(), screens: screens.geometry(), flags: supporterFlags().geometry(),
    layers: [{ geometry: farChairs(), paint: farChair, order: 1, alphaToCoverage: true }, { geometry: bars.geometry(), ...barsPaint, order: 1, alphaToCoverage: true }, { geometry: crowns(), paint: leaf, order: 200, alphaToCoverage: true }, lampGlow()],
    look(look) { uniforms.uTeam.value.fromArray(linear(look.home ?? kit.home)) }
  })
  return { ...detail, setLook(look = {}) { const own = usual[look.time ?? 'day']?.(look); detail.setLook({ ...always, ...own, ...look, light: { ...own?.light, ...look.light } }) } }
}
