import { blockOf, blocks, decks, stadium } from './geometry.js'
import { mix, onDeck, pairs, tread } from './pen.js'

export const { rails: R, stands: S, rooms: { club: C, bench: W, players: G }, roof: { screen: V } } = stadium.shell
const { main: M, main_gates: L, main_upper: U, back: B, north: N } = S

export const middle = ([a, b]) => (a + b) / 2
const ends = run => [run.right - run.pitch / 2, run.left + run.pitch / 2]
// 列に椅子がある所。座った向きの右の端から順に [右の端, 左の端]。
export const seated = (deck, row) => blocks.filter(b => b.deck === deck && b.lines.has(row)).flatMap(b => b.lines.get(row).runs.map(ends)).sort((a, b) => a[0] - b[0])
  .reduce((out, [a, b]) => { const last = out.at(-1); if (last && a - last[1] < 0.3) last[1] = Math.max(last[1], b); else out.push([a, b]); return out }, [])
export const gaps = (deck, row, to = 1.45) => pairs(seated(deck, row)).map(([[, a], [b]]) => [a, b]).filter(([a, b]) => b - a > 0.7 && b - a < to)
export const lanes = { main: gaps(decks.main, 7), club: gaps(decks.main_club, 1, 1.7), upperFront: gaps(decks.main_upper, 21), upper: gaps(decks.main_upper, 28), back: gaps(decks.back, 1), north: gaps(decks.north, 1), south: gaps(decks.south, 1) }
export const cut = (spans, [a, b]) => spans.flatMap(([p, q]) => b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([v, w]) => w - v > 0.05))
// 折れ線 [[s, z], …] の、s の所の z。
export const height = (line, s) => { const [[s0, z0], [s1, z1]] = pairs(line).find(([, [end]]) => s <= end) ?? pairs(line).at(-1); return mix(z0, z1, (s - s0) / (s1 - s0)) }

const walls = [[-M.end[0] + R.main_front.gate.end, M.holes[0].u[0]], [M.holes[0].u[1], M.holes[2].u[0]]]
export const doors = lanes.main.filter(([a, b]) => walls.some(([p, q]) => a > p - 0.01 && b < q + 0.01)).map(middle).map(m => [m - R.main_front.gate.half, m + R.main_front.gate.half])
export const fronts = walls.flatMap(wall => doors.reduce(cut, [wall]))

// 上層の口。at は真ん中、u は両わきの壁の外の面。halves は、21・22列目の通路の左右の台で、way は通路から見た向き、near は通路の縁、far は23列目の椅子の端、next は、その先の、前の列に椅子が無い所の終わり。
export const mouths = U.mouths.at.flatMap(x => [x, -x]).map(x => x + U.mouths.shift).sort((a, b) => a - b).map(at => {
  const deck = decks.main_upper, reach = U.mouths.half + U.mouths.wall, u = [at - reach, at + reach], behind = seated(deck, U.mouths.rows[0] + 1), before = seated(deck, 22), edges = [...behind, [-U.press, U.press]].flat()
  const gap = [Math.max(...edges.filter(v => v < at)), Math.min(...edges.filter(v => v > at))], lane = [at - U.mouths.lane / 2, at + U.mouths.lane / 2]
  const halves = [-1, 1].map((way, i) => {
    const near = lane[i], far = gap[i], row = seated(deck, 23).find(run => Math.abs(run[1 - i] - far) < 0.1), front = before.flat().filter(v => way * (v - far) > 0).sort((a, b) => way * (a - b))[0]
    return { way, near, far, next: row && way * Math.min(way * row[i], way * (front ?? row[i])) }
  }).filter(h => h.way * (h.far - h.near) > 0.1)
  return { at, u, gap, lane, halves, beside: [[gap[0], u[0]], [u[1], gap[1]]].filter(([a, b]) => b - a > 0.4) }
})
// 21列目の通路。口のある所は、左右の台の間。
export const ways = lanes.upperFront.map(lane => mouths.find(({ at }) => at > lane[0] && at < lane[1])?.lane ?? lane)
// 口の前の台の、前の縁の s と床。
export const porch = { front: U.mouths.stage_front ?? tread(decks.main_upper, 23).front, floor: U.mouths.stage }
export const backMouths = (() => {
  const { rows, outer } = B.mouths, open = seated(decks.back_upper, rows[0]).reduce(cut, seated(decks.back_upper, rows[1] + 1)).filter(([a, b]) => b - a > 1.5 && Math.abs(a + b) < 130)
  return [outer[0], ...open, outer[1]]
})()

const lip = tread(decks.main, 19).back + 0.02
export const club = { deck: decks.main_club, floor: tread(decks.main_club, 1).floor, front: lip, edge: (lip + tread(decks.main_club, 1).front) / 2, top: tread(decks.main_club, 1).floor + C.edge_top }

export const light = { rail_platinum_glass: 0xb9dcda, panel_main_front: 0xc9d0dc, wall_main_upper_board: 0xe6e9ec, cover_back_north: 0x6e2f28 }
export function build(add, fine) {
  { const { glass, before, low } = R.platinum, s = club.front - before; for (const u of glass) onDeck(add, club.deck).band('rail_platinum_glass', [s, club.floor + low], [s, club.top], ...u) }
  { const { s, post, panel } = R.main_front, at = s - post[0] / 2 - panel.before, foot = height(M.front.slice(1), at); for (const [a, b] of fronts) if (b - a > 0.5) onDeck(add, decks.main).band('panel_main_front', [at, foot], [at, panel.top], a + 0.03, b - 0.03) }
  {
    const { x, from, to, out, slit } = R.main_upper.board, [, low, high] = U.front, [p, q] = [from, to].map(t => [mix(low[0], high[0], t) - out, mix(low[1], high[1], t)])
    for (const [a, b] of x) onDeck(add, decks.main_upper).band('wall_main_upper_board', p, q, a + slit / 2, b - slit / 2)
  }
  {
    const { blocks: list, steps, deep, gap, first, top } = R.back_cover, { back } = tread(decks.back_upper, 43), low = B.rear.floor, at = k => back + gap + deep * k / steps, up = k => mix(low + first, top, k / (steps - 1))
    const profile = [[at(0), low], ...Array.from({ length: steps }, (_, k) => [[at(k), up(k)], [at(k + 1), up(k)]]).flat()]
    for (const { deck, right, left } of list.map(blockOf)) {
      const pen = onDeck(add, deck); pen.strip('cover_back_north', profile, right, left)
      for (const u of [right, left]) for (let k = 0; k < steps; k++) pen.fin('cover_back_north', u, [[at(k), low], [at(k + 1), low], [at(k + 1), up(k)], [at(k), up(k)]])
    }
  }
}
