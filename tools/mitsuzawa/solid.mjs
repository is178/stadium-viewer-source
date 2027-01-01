import { blocks, letter, seatAt } from '../../web/stadiums/mitsuzawa/geometry.js'
import { buildAround } from '../../web/stadiums/mitsuzawa/around.js'
import { buildShape } from '../../web/stadiums/mitsuzawa/shape.js'

const clear = new Set(['mesh', 'benchGlass', 'benchSide', 'shelter'])
export default add => { for (const { name, p } of [...buildShape(), ...buildAround()]) add(name, p, clear.has(name)) }

export const openCorners = true

// 写真で見ても、壁のすぐ横にある席と、手すりがちょうど目の高さに来る列。番号の無い物は、列の全部。
const beside = (slug, rows, n) => ({ block, row, t }) => { const own = blocks.find(b => b.code === block); return own.slug === slug && rows.includes(letter(row)) && (!n || seatAt({ block: own, row, t }).n === n) }
export const known = [
  { at: beside('back-rear-15', 'GH', 19), why: '出入口の脇の壁' }, { at: beside('back-rear-261', 'GH', 268), why: '出入口の脇の壁' },
  { at: beside('east-rear-97', 'TU', 108), why: '前へ出た看板の壁' }, { at: beside('east-rear-145', 'TU', 145), why: '前へ出た看板の壁' },
  { at: beside('back-front-1', 'E'), why: '1 m 先の手すり' }, { at: beside('back-front-279', 'E'), why: '1 m 先の手すり' }
]
