import { shapes } from '../../web/stadiums/shimizu/build.js'
import { stadium } from '../../web/stadiums/shimizu/geometry.js'
import { pieces } from '../../web/stadiums/shimizu/pieces.js'
import { chairs } from '../../web/stadiums/shimizu/rows.js'

export const { parts } = stadium
// add の3つ目は、向こうが透ける面（shapes.clear）かどうか。
export default add => {
  shapes.build((name, points) => add(name, points, shapes.clear.has(name)))
  chairs((name, points) => add(name, points))
}
// 光線には入れない小物のうち、作った物の名前。
export const fittings = [...pieces.buildPieces().made, 'seat_cup', 'seat_tag']
export const known = []
export const openCorners = true

// バックの屋根は東側の途中で切れ、柱の陰も細い。日ざしを横4 m、方位6度ごとに測る。
export const gap = 4
export const step = 6
export const frame = ['canopyTruss', 'canopyRibs']
