// check-view.mjs に渡す、サンガの動かない面。床、壁、屋根、部屋と、背もたれの上まで。人と、細い小物は入れない。
import { shapes } from '../../web/stadiums/sanga/build.js'
import { chairSets } from '../../web/stadiums/sanga/chair.js'
import { stadium } from '../../web/stadiums/sanga/geometry.js'
import { pieces } from '../../web/stadiums/sanga/pieces.js'
import { chairs } from '../../web/stadiums/sanga/rows.js'

export const { parts } = stadium
// add の3つ目は、向こうが透ける面（shapes.clear）かどうか。
export default add => {
  shapes.build((name, points) => add(name, points, shapes.clear.has(name)))
  chairs((name, points) => add(name, points))
}
// 光線には入れない小物のうち、作った物の名前。
const made = new Set(pieces.buildPieces().made)
chairSets(made)
export const fittings = [...made]
export { glassFrame as sunPanel } from '../../web/stadiums/sanga/roof.js'
