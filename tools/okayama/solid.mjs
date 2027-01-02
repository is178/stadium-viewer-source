import data from '../../data/okayama.json' with { type: 'json' }
import { shapes } from '../../web/stadiums/okayama/build.js'
import { pieces } from '../../web/stadiums/okayama/pieces.js'
import { buildChairs } from '../../web/stadiums/okayama/rows.js'

export const parts = data.parts
export const openCorners = true
export const slim = ['posts', 'tower', 'legs']
export const fittings = pieces.buildPieces().made
export default add => {
  shapes.build((name, points) => add(name, points, shapes.clear.has(name)))
  buildChairs(add)
}

export function outline(add) {
  let start = 0
  pieces.buildPieces((name, { mesh }) => {
    const keep = ['frame', 'chord', 'truss', 'purlins', 'array', 'hills', 'town', 'trees'].includes(name)
    for (let i = start; keep && i < mesh.idx.length; i += 3) {
      const points = Array.from(mesh.idx.subarray(i, i + 3), k => ({ x: mesh.pos[k * 3], y: mesh.pos[k * 3 + 1], z: mesh.pos[k * 3 + 2] }))
      add(name, points)
    }
    start = mesh.idx.length
  })
}
