import { readFileSync } from 'node:fs'
import { shapes } from '../../web/stadiums/fukuari/build.js'
import { ROWS } from '../../web/stadiums/fukuari/geometry.js'
import { pieces } from '../../web/stadiums/fukuari/pieces.js'
import { chairs } from '../../web/stadiums/fukuari/rows.js'
import { columns } from '../../web/stadiums/fukuari/roof.js'

export const { parts } = JSON.parse(readFileSync(new URL('../../data/fukuari.json', import.meta.url)))
export default add => { shapes.build((name, points) => add(name, points, shapes.clear.has(name))); chairs((name, points) => add(name, points)) }
export const fittings = pieces.buildPieces().made
export const known = [
  { at: s => s.row === ROWS.at(-1) && columns.some(c => Math.hypot(c.top[0] - s.eye.x, c.top[1] - s.eye.y) < 1.5), why: '24列目の椅子のすぐ前（23列目との間）に、幅 1 m の屋根の柱が立つ（写真）。柱は2階の縦の通路の真下にあり、通路の両わきの24列目の椅子の正面にかかる。柱に入る23列目の椅子は geometry.js で置いていない。' },
  { at: s => s.block === 'MU161-208' && s.row >= 21 && s.eye.x > -54.5, why: 'メインの2階の記者席の箱（南の端 x −50.2、壁の線）のすぐ南の4 m。箱の横の面が、座って左の前を隠す。南西の隅の最後列から撮った写真でも、箱が左をふさいで写る。' }
]
export const openCorners = true
// 23列目と24列目の間に約9 m おきに立つ屋根の柱。影は柱のわきの数席だけに落ちるので、等々力の柱と同じく、日ざしの表では数えない。
export const slim = ['rear_column', 'rear_column_more', 'rear_column_lower']

// 空との境目を測る時に、梁の上の手すりと照明の輪郭も数える。
export { skyline as outline } from '../../web/stadiums/fukuari/roof.js'
