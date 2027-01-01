// check-view.mjs に渡す、長居球技場の動かない面。床、壁、屋根、部屋と、背もたれの上まで。人と、細い小物は入れない。
import { readFileSync } from 'node:fs'
import { shapes } from '../../web/stadiums/sakura/build.js'
import { pieces } from '../../web/stadiums/sakura/pieces.js'
import { chairs } from '../../web/stadiums/sakura/rows.js'

export const { parts } = JSON.parse(readFileSync(new URL('../../data/sakura.json', import.meta.url)))
export default add => {
  shapes.build((name, points) => add(name, points, shapes.clear.has(name)))
  chairs((name, points) => add(name, points))
}
export const fittings = pieces.buildPieces().made
export const known = [
  { at: s => s.block === 'A上段' && s.row === 43 && s.t < 0.3, why: 'バック上段の43列は、屋根の前の柱（幅 0.65 m）と同じ段。柱と重なる席は席の表から外し、柱の中心から 0.7 m のこの席だけは、ピッチの真ん中が柱の向こうになる。43列の椅子が写る写真は無く、列は座席図から（推定）' }
]
export const openCorners = true
