import { readFileSync } from 'node:fs'
import { shapes } from '../../web/stadiums/machida/build.js'
import { pieces } from '../../web/stadiums/machida/pieces.js'
import { chairs } from '../../web/stadiums/machida/rows.js'

export const { parts } = JSON.parse(readFileSync(new URL('../../data/machida.json', import.meta.url)))
export default add => { shapes.build((name, points) => add(name, points, shapes.clear.has(name))); chairs((name, points) => add(name, points)) }
export const fittings = pieces.buildPieces().made
export const known = []
export const openCorners = true
export const gap = 4, step = 6

export function outline(add) {
  let end = 0
  pieces.buildPieces((name, { mesh }) => {
    const { pos, idx } = mesh
    if (name === 'woodland' || name.includes('truss') || name.startsWith('lamp_') || name === 'tower_brace' || name === 'edgeRail') {
      const point = i => {
        const offset = idx[i] * 3
        return { x: pos[offset], y: pos[offset + 1], z: pos[offset + 2] }
      }
      for (let i = end; i < idx.length; i += 3) add(name, [point(i), point(i + 1), point(i + 2)])
    }
    end = idx.length
  })
}
