// check-view.mjs に渡す、日立台の動かない面。床、壁、屋根、部屋と、背もたれの上まで。人と、細い小物は入れない。
import { shapes } from '../../web/stadiums/kashiwa/build.js'
import { stadium } from '../../web/stadiums/kashiwa/geometry.js'
import { pieces } from '../../web/stadiums/kashiwa/pieces.js'
import { chairs } from '../../web/stadiums/kashiwa/rows.js'

export const { parts } = stadium
// add の3つ目は、向こうが透ける面（shapes.clear）かどうか。
export default add => {
  shapes.build((name, points) => add(name, points, shapes.clear.has(name)))
  chairs((name, points) => add(name, points))
}
// 光線には入れない小物のうち、作った物の名前。
export const fittings = [...pieces.buildPieces().made, 'seat_beam', 'seat_cup', 'seat_number_tag', 'seat_corner_tag']
export const known = []
export const openCorners = true
