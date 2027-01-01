import { readFileSync } from 'node:fs'
import { crowns } from '../../web/stadiums/todoroki/around-fine.js'
import { build, chairs } from '../../web/stadiums/todoroki/build.js'
import { facets, pairs } from '../../web/stadiums/todoroki/pen.js'
import { buildPieces } from '../../web/stadiums/todoroki/pieces.js'
import { edge, lampBands, main, main3, reach } from '../../web/stadiums/todoroki/roof.js'

export const { parts } = JSON.parse(readFileSync(new URL('../../data/todoroki.json', import.meta.url)))
export default add => { for (const draw of [build, chairs]) draw((name, points) => add(name, points)) }
export const fittings = [...(await buildPieces()).made, ...crowns().index.count ? ['trees'] : []]
export function outline(add) {
  lampBands(add)
  const { rail, frames, s } = main.lamps, point = (key, w, up) => { const [x, y, z] = main3(key, w, s, edge(key, w) + up); return { x, y, z } }
  for (const [key, from, to, top] of [['high', ...reach.high, rail.high[2]], ['south', frames.south[0][1], reach.south[1], rail.wing[2]], ['north', reach.north[0], frames.north[0][0], rail.wing[2]]]) {
    for (const [a, b] of pairs(facets('main', from, to))) add('roofrail', [point(key, a, 0), point(key, b, 0), point(key, b, top), point(key, a, top)])
  }
}
export const known = [
  { at: s => s.stand !== 'main' && s.tier === 2 && s.row === 29, why: '2階の29列は、屋根の前の柱（9.69 m おき）が 0.7 m 先に立つ' },
  { at: s => s.stand === 'main' && s.tier === 2 && s.row >= 215, why: 'メイン2階の後ろの2列は、斜めの柱が席の間を通る' }
]
export const openCorners = true
export const slim = ['bowlpostfront', 'bowlpostrear', 'maincolumn', 'main_column']
export const every = 1
export const holes = { most: 116, why: 'どれも外へ開いた所で、2階の床の下から外が見える。北東・南東の切れ目、北と南の端、メイン1階の後ろの開口。8つの向きを描いて確かめた。' }
