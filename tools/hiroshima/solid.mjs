import { readFileSync } from 'node:fs'
import { shapes } from '../../web/stadiums/hiroshima/build.js'
import { pieces } from '../../web/stadiums/hiroshima/pieces.js'
import { chairs } from '../../web/stadiums/hiroshima/rows.js'

export const { parts } = JSON.parse(readFileSync(new URL('../../data/hiroshima.json', import.meta.url)))
export default add => { shapes.build((name, points) => add(name, points, shapes.clear.has(name))); chairs((name, points) => add(name, points)) }
export const fittings = pieces.buildPieces().made
export const known = []
export const openCorners = true
export const holes = { most: 23, why: '17 か所は、南の2つの隅の4階の床と、2層の下の縁の間で、写真でも外の空と町が見える（うち2か所は、外の階段の白い屋根の端のすぐ横）。6 か所は、北の2つの隅で、128 m 先の壁（roof_north_wall・roof_corner_wall）が、検査の見る「席の線から 15 m」より遠いだけで、ふさがっている。' }
