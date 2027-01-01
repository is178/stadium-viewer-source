import { shapes } from './build.js'
import { farSet } from './chair.js'
import { crowd } from './crowd.js'
import { lamps } from './lamps.js'
import { cloths, pitchBoards, supporterFlags } from './match.js'
import { pieces } from './pieces.js'
import { cut } from './rooms-fine.js'
import { benches } from './rows.js'
import { hidden, shade } from './shade.js'
import { compose } from '../../src/detail/compose.js'
import { farChairs } from '../../src/detail/far-chairs.js'

const times = {
  day: { expose: 1.1, sky: 3.4, stripe: .043, light: { haze: [0.24, 0.4, 0.66, 0.00002], sunCol: [2.2, 2.1, 1.82], sky: [3, 3.05, 3.1], bounce: [0.12, 0.125, 0.115], top: [0.12, 0.22, 0.5], low: [0.32, 0.47, 0.59], fade: [2, 1.6, 1, 0], cloud: [0.3, 0.34, 0.38, 0.3] } },
  cloudy: { expose: 1.4, sky: 0.6, stripe: 0.08, light: { haze: [0.5, 0.54, 0.57, 0.00012] } },
  night: { stands: 0.5, stripe: 0.02, inside: 1 }
}
const tint = `(uSunCol.r > 0. ? vec3(.269,.314,.341) : uFlood > .5 ? vec3(.52, .65, .59) : vec3(.3, .46, .22)) * ${cut}`
const { floor } = pieces

export async function createDetail(renderer, { kit }) {
  return compose(renderer, {
    kit, shapes, pieces: { ...pieces, floor: { ...floor, tint, marks: `${floor.marks} line *= uSunCol.r > 0. ? .28 : .42;` } }, times, lamps, hidden, shade: shade(), crowd: crowd(), flags: supporterFlags().geometry(), extra(mesh) { pitchBoards(mesh); cloths(mesh) }, floors: [12, 25, 33],
    chairs: farChairs(...farSet(benches)),
    surface: { gaps: ['vec3(.26, .25, .245)', 'vec3(.15, .15, .15)'] },
    pipe: { gain: 'mix(1., .2, smoothstep(33., 34.5, vP.z))' },
    poles: { back: 6.4, y: 4.8, top: 2.5, tie: 2.3, colour: 0xe2e5e5 }
  })
}
