import { baseAt, boards, booths, light, places, profile } from './field.js'
import { mix, pairs } from '../../src/pen.js'
import { EXTRA } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

export const kinds = `
if (kind == 77) {
  bool side = vP.y > 34.;
  float rib = side ? fract(vP.x / 1.57) : fract(vP.y / 1.92);
  float edge = band(rib - .5, .018) + band(vP.z - .95, .03);
  c = side ? vec3(.275, .248, .203) * (1. - .35 * edge) : vec3(.021, .026, .037) + .085 * edge;
}`

const types = { canopy: EXTRA.pane, benchCap: KIND.steel, endLed: KIND.board, sideBoards: KIND.board, boardCase: 77 }
export const looks = Object.fromEntries(Object.entries(light).map(([name, hex]) => [name, [albedo(hex, 1.42), types[name] ?? KIND.plain]]))

function frames({ mesh }) {
  for (const item of booths) {
    const { left, right, bays, y, h } = item, outline = profile(item)
    for (let i = 0; i <= bays; i++) {
      const x = mix(left, right, i / bays), silver = i % 2 ? 0x9da09f : 0xd5d9d9
      for (const [a, b] of pairs(outline)) mesh.pipes.add([x, ...a], [x, ...b], 0.034, silver)
      if (i === 0 || i === bays) mesh.pipes.add([x, y, 0.085], [x, y, h], 0.047, 0xdad9d6)
    }
    for (const at of [1, 5, 8, 9]) mesh.pipes.add([left, ...outline[at]], [right, ...outline[at]], 0.032, 0x999d9e)
  }
}
function seating({ mesh }) {
  for (const item of booths) {
    for (const [x, y] of places(item)) {
      mesh.box([x, y, 0.48], [0.235, 0, 0], [0, 0.206, 0], [0, 0, 0.06], 0x172539)
      mesh.box([x, y - 0.23, 0.75], [0.226, 0, 0], [0, 0.054, 0], [0, -0.045, 0.29], 0x172539)
      mesh.box([x, y - 0.29, 1.1], [0.17, 0, 0], [0, 0.062, 0], [0, -0.025, 0.104], 0x31466a)
      mesh.beam([x, y - 0.02, 0.08], [x, y, 0.46], 0.114, 0x313338, KIND.steel)
    }
    if (item.referee) mesh.box([0, item.y - 0.14, 0.82], [1.43, 0, 0], [0, 0.245, 0], [0, 0, 0.025], 0x5b606a, KIND.steel)
  }
}
function feet({ mesh }) {
  for (const board of boards) {
    const { from, to, top, deck } = board, side = deck.name === 'back'
    const count = Math.round((to - from) / (side ? 1.57 : 1.92))
    for (let i = 0; i <= count; i++) {
      const u = mix(from + 0.06, to - 0.06, i / count)
      const at = (s, z) => baseAt(board, u, s, z)
      const colour = side ? 0xadaeaa : 0x384046
      mesh.beam(at(-0.14, 0.036), at(0.64, 0.036), 0.063, colour, KIND.steel)
      mesh.beam(at(0.05, top - 0.13), at(0.55, 0.06), 0.045, colour, KIND.steel)
      mesh.beam(at(0.06, top - 0.025), at(side ? -0.12 : 0.09, 0.035), 0.044, colour, KIND.steel)
    }
  }
}
export const pieces = { benchFrame: frames, teamSeats: seating, boardStand: feet }
