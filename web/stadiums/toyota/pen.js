import { blocks, EVEN, inStand, onPitch, radiusOf, ringOf, rowFloor, stadium, fromRing } from './geometry.js'
import { flat, pen } from '../../src/pen.js'

export { block, flat, mix, p3, pairs } from '../../src/pen.js'

const rad = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), once = (list, near) => list.sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1] > near)
const arc = 4 * rad, wedge = 4.9 * rad
function bendsOf(ring, runs) {
  if (ring.bend) return Array.from({ length: 24 }, (_, i) => ({ to: arc * (i + 1) }))
  const turned = once(runs.map(run => { const [[a, b], [c, e]] = [run.seat(-0.5), run.seat(run.count - 0.5)]; return Math.abs(Math.atan2(e - b, a - c)) }), 0.3 * rad)
  const turns = turned.flatMap((turn, i) => { const from = i ? turned[i - 1] : -turn, n = Math.max(1, Math.round((turn - from) / wedge)); return Array.from({ length: n }, (_, k) => turn - (turn - from) * (n - 1 - k) / n).filter(v => v > -1e-6) })
  return turns.map((turn, i) => ({ turn, to: i < turns.length - 1 ? (turn + turns[i + 1]) / 2 : Math.PI / 2 }))
}

// 板（スタンドと、組：1F前、1F後、2F前、2F後、3F、4F）。u は、座ってピッチの中央から左への長さで、曲がった所では、どの列でも同じ向きが同じ u になる。s は、スタジアムの中心から外への長さ（曲がった所では、輪の中心からの距離で測る）。
export const decks = Object.entries(stadium.seats).filter(([, parts]) => parts?.constructor === Object).flatMap(([stand, parts]) => Object.keys(parts).map(part => {
  const ring = ringOf(stand, part), own = blocks.filter(b => b.stand === stand).map(b => [b, b.rows.filter(row => b.partOf(row) === part)]).filter(([, rows]) => rows.length)
  const home = new Map(own.flatMap(([b, rows]) => rows.map(row => [row, b]))), rows = once([...home.keys()], 0), runs = own.flatMap(([b, rows]) => rows.flatMap(row => b.lines.get(row)))
  const lineAt = row => {
    const [a, b] = [Math.floor, Math.ceil].map(f => clamp(f(row), rows[0], rows.at(-1))), floor = r => rowFloor(home.get(r) ?? own[0][0], r), k = row - Math.floor(row)
    return { at: ring.centre[1] + radiusOf(stand, part, row), floor: floor(a) + (floor(b) - floor(a)) * k, runs: own.filter(([, rows]) => rows.includes(row)).flatMap(([b]) => b.lines.get(row)).map(run => ({ count: run.count, right: -run.right, left: -run.left })).sort((x, y) => x.right - y.right) }
  }, lines = new Map(), bends = bendsOf(ring, runs), folds = [...ring.bend ? [0] : [], ...bends.map(({ to }) => to * EVEN)].map(past => ring.centre[0] + past)
  const deck = {
    name: `${stand} ${part}`, stand, part, ring, rows, right: -Math.max(...runs.map(r => r.right)), left: -Math.min(...runs.map(r => r.left)), bends,
    // 折れ目の u。小さい順。
    folds: [...folds.flatMap(u => [-u, u]), ...bends[0].turn > 0.01 ? [0] : []].sort((a, b) => a - b),
    // 列 row の、席の印の s（at）、床の高さ（floor）、椅子のまとまり（座って右から。right と left は端の u）。列の番号は、となりの列との間の小数でもよい。同じ列には同じ物を返すので、受け取った側で書き換えない。
    line(row) { if (!lines.has(row)) lines.set(row, lineAt(row)); return lines.get(row) }
  }
  return deck
}))
const byName = new Map(decks.map(deck => [deck.name, deck]))
export const deckOf = (stand, part) => byName.get(`${stand} ${part}`)

// ブロックのうち、1つの板に乗っている分。right と left は、端の u。line は板と同じ。
export const sections = blocks.flatMap(block => decks.filter(deck => deck.stand === block.stand).flatMap(deck => {
  const rows = block.rows.filter(row => block.partOf(row) === deck.part), runs = rows.flatMap(row => block.lines.get(row))
  return rows.length ? [{ block, code: block.code, deck, rows, right: -Math.max(...runs.map(r => r.right)), left: -Math.min(...runs.map(r => r.left)), line: deck.line }] : []
}))
export const sectionsOf = code => sections.filter(section => section.code === code)

const bendAt = (deck, u) => Math.max(0, Math.abs(u) - deck.ring.centre[0]) / EVEN
const turnAt = (deck, bend) => deck.ring.bend ? bend : deck.bends.find(({ to }) => bend <= to).turn
function flatOn(deck, u, s) {
  const [c, v] = deck.ring.centre, bend = bendAt(deck, u), far = (s - v) / Math.cos(bend - turnAt(deck, bend))
  return [-Math.sign(u) * (Math.min(Math.abs(u), c) + far * Math.sin(bend)), v + far * Math.cos(bend)]
}

// 板の上の場所。z は高さ（m）。
export const spot = (deck, u, s, z) => ({ ...onPitch(deck.stand, flatOn(deck, u, s)), z })
// 同じ場所を、小物（Mesher、手すり、札）に渡す [x, y, z] で。
export const point = (deck, u, s, z) => flat(spot(deck, u, s, z))
// ピッチの座標 { x, y } の場所の、u と s。
export function locate(deck, place) {
  const { q, radius } = fromRing(deck.ring, inStand(deck.stand, place)), bend = bendAt(deck, q)
  return { u: -q, s: deck.ring.centre[1] + radius * Math.cos(bend - turnAt(deck, bend)) }
}
// s の所での、中央からの長さ（m）。
export const lengthTo = (deck, u, s) => Math.sign(u) * (Math.min(Math.abs(u), deck.ring.centre[0]) + bendAt(deck, u) * (s - deck.ring.centre[1]))
// from から to までの、折れ目の u。両端も入る。
export function facets(deck, from, to) {
  const [low, high] = from < to ? [from, to] : [to, from], list = [low, ...deck.folds.filter(u => u > low + 0.02 && u < high - 0.02), high]
  return from < to ? list : list.reverse()
}
// 板の上に、帯・断面・横切る面・箱を書く道具（関数は web/src/pen.js の pen）。
export const onDeck = (add, deck) => pen(add, { at: (u, s, z) => spot(deck, u, s, z), run: (u, s) => lengthTo(deck, u, s), facets: (from, to) => facets(deck, from, to) })
// 手すりや柵（web/src/detail/rails.js）に渡す、折れ目で曲がる線。
export const path = (deck, from, to, s, z) => facets(deck, from, to).map(u => point(deck, u, s, z))
