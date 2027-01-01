import { shapes } from '../../web/stadiums/suita/build.js'
import { chairSets } from '../../web/stadiums/suita/chair.js'
import { stadium } from '../../web/stadiums/suita/geometry.js'
import { pieces } from '../../web/stadiums/suita/pieces.js'
import { chairs } from '../../web/stadiums/suita/rows.js'

export const { parts } = stadium
export default add => { shapes.build((name, points) => add(name, points, shapes.clear.has(name) && name !== 'roof_corner_gap')); chairs((name, points) => add(name, points)) }
const made = new Set(pieces.buildPieces().made)
chairSets(made)
export const fittings = [...made]
export const holes = { most: 15, why: '上層の出入口の両わきの4列の間。梁が 0.6 m 奥にあるので、真下に見えるのは 2.9 m 下の通路の床で、検査が見る深さより低いだけ。写真でも、梁の手前は上が開いている。' }
