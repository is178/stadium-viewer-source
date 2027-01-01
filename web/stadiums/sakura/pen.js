import { stadium, toDeck, toPitch } from './geometry.js'
import { flat, pen } from '../../src/pen.js'

export { block, flat, mix, p3, pairs } from '../../src/pen.js'

// 板（geometry.js の decks。ブロックなら b.deck）の上の場所。u は座ってピッチの中央から左への長さ、s は後ろへの長さ、z は高さ（m）。
export const spot = (deck, u, s, z) => ({ ...toPitch(deck, u, s), z })
// 同じ場所を、小物（Mesher、手すり、札）に渡す [x, y, z] で。
export const point = (deck, u, s, z) => flat(spot(deck, u, s, z))
// ピッチの座標 { x, y } が、その板の上のどこか。
export const locate = toDeck
// 板の上に、帯・断面・横切る面・箱を書く道具（関数は web/src/pen.js の pen）。
export const onDeck = (add, deck) => pen(add, { at: (u, s, z) => spot(deck, u, s, z) })
// 列の段。踏み面は front から back まで（s）、高さは floor。below は1つ前の列の床（板の最初の列には無い）。横の通路のすぐ後ろの列は、1列ぶんだけ手前から始まる。
export function tread(deck, row) {
  const { at, floor } = deck.rows.get(row), before = deck.rows.get(row - 1), after = deck.rows.get(row + 1), back = at + stadium.shell.chairs.riser_behind
  return { at, floor, front: back - Math.min(before ? at - before.at : Infinity, after ? after.at - at : Infinity), back, below: before?.floor }
}
