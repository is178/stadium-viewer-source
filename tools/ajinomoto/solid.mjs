import { readFileSync } from 'node:fs'
import { shapes } from '../../web/stadiums/ajinomoto/build.js'
import { pieces } from '../../web/stadiums/ajinomoto/pieces.js'
import { chairs } from '../../web/stadiums/ajinomoto/rows.js'

export { outline } from '../../web/stadiums/ajinomoto/roof-fine.js'
export const { parts } = JSON.parse(readFileSync(new URL('../../data/ajinomoto.json', import.meta.url)))
const own = name => name.split(':')[0]
export default add => { shapes.build((name, points) => add(own(name), points, shapes.clear.has(name))); chairs(add) }
export const fittings = [...pieces.buildPieces().made, 'seat_cup', 'corner_flags', 'goal_frames', 'outside_sky']
const beside = (block, rows, side, why) => ({ at: s => s.block === block && s.row >= rows[0] && s.row <= rows[1] && side(s.t), why })
export const known = [
  beside('上層M101', [13, 19], t => t < 0.75, 'メインの上層の、張り出した部屋の端の壁のすぐ横。壁の位置は写真から決めた物で、座席図にも番号がある。'),
  beside('上層M361', [12, 19], t => t > 0.2, 'メインの上層の、張り出した部屋の端の壁のすぐ横。壁の位置は写真から決めた物で、座席図にも番号がある。')
]
export const holes = { most: 2, why: '上層B461 の前の列から、北のスタンドの下層の後ろの通路を、ななめに見る向き。通路の奥の壁が、検査の見る「席の線から 15 m」より遠いだけで、ふさがっている。' }
