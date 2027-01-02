import { pieces } from '../../web/stadiums/fukuoka/pieces.js'
import { readFileSync } from 'node:fs'
import { shapes } from '../../web/stadiums/fukuoka/build.js'
import { chairs } from '../../web/stadiums/fukuoka/rows.js'

export const { parts } = JSON.parse(readFileSync(new URL('../../data/fukuoka.json', import.meta.url)))
export default add => {
  shapes.build((name, points) => add(name, points, shapes.clear.has(name)))
  chairs((name, points) => add(name, points))
}
export const openCorners = true
export const fittings = pieces.buildPieces().made
export const step = 5, gap = 3, every = 2
