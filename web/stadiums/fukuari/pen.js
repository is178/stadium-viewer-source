import { toDeck, toPitch } from './geometry.js'
import { flat, pairs } from '../../src/pen.js'

export { block, flat, mix, p3, pairs } from '../../src/pen.js'

// 板（geometry.js の decks。ブロックなら b.deck）の上の場所。u は座ってピッチの中央から左への長さで、その s の線に沿って測る。s は前の縁から後ろへの長さ、z は高さ（m）。
// 同じ u でも、s が変わると、曲がった所では向きが変わる（後ろの線ほど長いので）。椅子の u も同じ測り方なので、b.right や b.lines の u はそのまま使える。
export const spot = (deck, u, s, z) => ({ ...toPitch(deck, u, s), z })
export const point = (deck, u, s, z) => flat(spot(deck, u, s, z))
export const locate = (deck, place) => toDeck(deck, place)
export const lengthTo = (deck, u) => u

const STEP = 0.5, BEND = 1.5 * Math.PI / 180, LONGEST = 8
const heading = (deck, u, s) => { const a = toPitch(deck, u - 0.05, s), b = toPitch(deck, u + 0.05, s); return Math.atan2(b.y - a.y, b.x - a.x) }
// from から to までを、平らな面に分ける所の u。向きが 1.5 度変わるか、8 m 進むごとに折る。両端も入る。
export function facets(deck, from, to, s) {
  const way = Math.sign(to - from) || 1, list = [from]
  let last = from, before = heading(deck, from, s)
  for (let u = from + way * STEP; way * (to - u) > STEP / 2; u += way * STEP) {
    const now = heading(deck, u, s), turn = Math.abs(Math.atan2(Math.sin(now - before), Math.cos(now - before)))
    if (turn > BEND || Math.abs(u - last) > LONGEST) { list.push(u); last = u; before = now }
  }
  list.push(to)
  return list
}
export const path = (deck, from, to, s, z) => facets(deck, from, to, s).map(u => point(deck, u, s, z))

// web/src/pen.js の pen と同じ道具。折れ目は s ごとに変わるので、facets に s も渡す。
export function onDeck(add, deck) {
  const at = (u, s, z) => spot(deck, u, s, z)
  const band = (name, [s0, z0], [s1, z1], from, to) => {
    for (const [a, b] of pairs(facets(deck, from, to, Math.min(s0, s1)))) add(name, [at(a, s0, z0), at(b, s0, z0), at(b, s1, z1), at(a, s1, z1)], [a, 0, b, 0, b, 1, a, 1])
  }
  return {
    at, run: u => u, band,
    strip(name, profile, from, to) { for (const [p, q] of pairs(profile)) band(name, p, q, from, to) },
    fin(name, u, corners) { add(name, corners.map(([s, z]) => at(u, s, z)), corners.flatMap(([s], i) => [s, i >> 1])) },
    box(name, [u0, u1], [s0, s1], [z0, z1], skip = ['bottom']) {
      const face = (key, draw) => skip.includes(key) || draw()
      face('front', () => band(name, [s0, z0], [s0, z1], u0, u1)); face('back', () => band(name, [s1, z0], [s1, z1], u0, u1)); face('top', () => band(name, [s0, z1], [s1, z1], u0, u1)); face('bottom', () => band(name, [s0, z0], [s1, z0], u0, u1))
      for (const [key, u] of [['right', u0], ['left', u1]]) face(key, () => add(name, [at(u, s0, z0), at(u, s1, z0), at(u, s1, z1), at(u, s0, z1)], [s0, 0, s1, 0, s1, 1, s0, 1]))
    }
  }
}
