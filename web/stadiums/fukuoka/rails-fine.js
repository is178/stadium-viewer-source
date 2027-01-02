import { bars, cabinets, light } from './rails.js'
import { d, edge, spot, stadium } from './geometry.js'
import { flat } from '../../src/pen.js'
import { letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const tint = 0xdadbd8
export const looks = Object.fromEntries(Object.entries(light).map(([key, hex]) =>
  [key, [albedo(hex, 1.32), key === 'railHose' ? KIND.steel : KIND.concrete]]))

function panels({ mesh }) {
  cabinets((deck, u, s, top, r) => {
    const at = (du, h) => flat(spot(deck, u + du, s + 0.346, top - h))
    for (const z of [0.04, 0.85]) mesh.beam(at(-r + 0.04, z), at(r - 0.04, z), 0.012, 0x52575c, KIND.steel)
    for (const du of [-r + 0.04, 0, r - 0.04]) mesh.beam(at(du, 0.04), at(du, 0.85), 0.012, 0x52575c)
    for (const sign of [-1, 1]) {
      const q = sign * r / 2
      mesh.quad(at(q - 0.17, 0.52), at(q + 0.17, 0.52), at(q + 0.17, 0.45), at(q - 0.17, 0.45), 0xac1418)
      mesh.pipes.add(at(q, 0.18), at(q, 0.19), 0.053, 0xcd2526)
    }
  })
}
function numbers({ mesh }) {
  for (const group of ['main', 'back']) {
    const deck = group === 'main' ? 'M' : 'B', f = group === 'main' ? 1 : -1
    const [front, , low] = stadium.shell.rooms[group].gate
    stadium.plan[group].gates.forEach((index, i) => {
      const x = f * (edge(group, index) + d.side_bay / 2), y = -f * (front - 0.052), h = low + 0.54
      const point = (u, v) => [x + f * u, y, h + v]
      letters(mesh, deck + (i + 1), [point(-0.29, 0), point(0.29, 0), point(0.29, 0.32), point(-0.29, 0.32)], 0x203251)
    })
  }
}
const rails = {}
bars((key, a, b, radius) => { (rails[key] ??= []).push([a, b, radius]) }, true)
export const pieces = {
  ...Object.fromEntries(Object.entries(rails).map(([key, list]) => [key, ({ mesh }) => {
    for (const [a, b, radius] of list) mesh.pipes.add(a, b, radius, tint)
  }])),
  hoseDoor: panels, portalNumber: numbers
}
