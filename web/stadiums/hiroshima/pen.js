import { toPitch } from './geometry.js'
import { flat, pen } from '../../src/pen.js'

export { block, flat, mix, p3, pairs } from '../../src/pen.js'

// 板（geometry.js の decks。ブロックなら b.deck）の上の場所。u は座ってピッチの中央から左への長さ、s は後ろへの長さ、z は高さ（m）。
export const spot = (deck, u, s, z) => ({ ...toPitch(deck, u, s), z })
// 同じ場所を、小物（Mesher、手すり、札）に渡す [x, y, z] で。
export const point = (deck, u, s, z) => flat(spot(deck, u, s, z))
// 板の上に、帯・断面・横切る面・箱を書く道具（関数は web/src/pen.js の pen）。
export const onDeck = (add, deck) => pen(add, { at: (u, s, z) => spot(deck, u, s, z) })
