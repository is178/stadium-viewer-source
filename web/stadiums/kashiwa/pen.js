import { stadium, toDeck, toPitch } from './geometry.js'
import { flat, pen } from '../../src/pen.js'

export { block, flat, mix, p3, pairs } from '../../src/pen.js'

// 板（geometry.js の decks。ブロックなら b.deck）の上の場所。u は座ってピッチの中央から左への長さ、s は後ろへの長さ、z は高さ（m）。
export const spot = (deck, u, s, z) => ({ ...toPitch(deck, u, s), z })
// 同じ場所を、小物（Mesher、手すり、札）に渡す [x, y, z] で。
export const point = (deck, u, s, z) => flat(spot(deck, u, s, z))
export const locate = toDeck
export const onDeck = (add, deck) => pen(add, { at: (u, s, z) => spot(deck, u, s, z) })
// 横の通路。z は床の高さで、[前の縁, 後ろの縁]。
export function walksOf(deck) {
  const own = w => w.deck === deck.name, floors = stadium.shell.stands.walks.items.filter(own)
  return stadium.walks.items.filter(own).map(({ after, at: [front, back], floor }) => ({ after, front, back, z: floors.find(w => w.at[0] === front)?.z ?? [floor, floor] }))
}
export const frontOf = name => { const { at, foot, top, right, left } = stadium.fronts.items[name]; return { s: at, foot, top, right, left } }
export function tread(deck, row) {
  const { at, floor } = deck.rows.get(row), before = deck.rows.get(row - 1), after = deck.rows.get(row + 1), { riser_behind, riser_standing } = stadium.shell.chairs, behind = riser_standing[deck.name] ?? riser_behind
  const walks = walksOf(deck), way = walks.find(w => w.after === row - 1), back = walks.find(w => w.after === row)?.front ?? at + behind
  return { at, floor, front: way ? way.back : before ? before.at + behind : back - (after.at - at), back, below: way ? way.z[1] : before?.floor }
}
