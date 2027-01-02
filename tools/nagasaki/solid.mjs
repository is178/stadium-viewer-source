import data from '../../data/nagasaki.json' with { type: 'json' }
import { shapes } from '../../web/stadiums/nagasaki/build.js'
import { pieces } from '../../web/stadiums/nagasaki/pieces.js'
import { chairs } from '../../web/stadiums/nagasaki/rows.js'

export const { parts } = data
export const fittings = pieces.buildPieces().made
export default add => {
  shapes.build((name, points) => add(name, points, shapes.clear.has(name)))
  chairs((name, points) => add(name, points))
}

export const frame = [
  'rail', 'roofChord', 'roofV', 'roofPost', 'roofUpper', 'roofWeb', 'roofPurlin', 'roofCross', 'roofTie',
  'roofWalk', 'roofLampCase', 'roofLamp', 'roofSpeaker', 'roofGusset', 'canopyRafter', 'canopyGrid',
  'canopyGirder', 'canopyTie', 'canopySpeaker', 'screenGuard', 'screenFrame', 'screenBrace', 'screenWire'
]

export const holes = {
  most: 415,
  why: '下段後方は外気に開いた通路。写真で柱間の開口を確認。全14,919方向が外周腰壁の上を通る'
}

export const gap = 7, step = 6
