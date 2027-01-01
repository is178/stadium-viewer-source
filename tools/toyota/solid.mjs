import { readFileSync } from 'node:fs'
import { shapes } from '../../web/stadiums/toyota/build.js'
import { pieces } from '../../web/stadiums/toyota/pieces.js'
import { chairs } from '../../web/stadiums/toyota/rows.js'

export const { parts } = JSON.parse(readFileSync(new URL('../../data/toyota.json', import.meta.url)))
export default add => { shapes.build((name, points) => add(name, points, shapes.clear.has(name))); chairs((name, points) => add(name, points)) }
export const fittings = [...pieces.buildPieces().made, 'seat_number', 'pitch_boards', 'match_cloths', 'supporter_flags']
export const known = []
export const openCorners = true
export const holes = { most: 75, why: '四隅で外へ開いた所。1階後方の柱の間、段に沿って上がる上層の下、両サイド上層の端の壁とメイン・バックの端との間から外が見える。写真でも、同じ所に空か町が見える。' }
