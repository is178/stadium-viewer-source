import { aisleAt, bayEdges, blocks as sold, cornerPoint, d, facing, lap, ring, stadium, standPoint, unring, upperBay } from './geometry.js'
import { flat, mix, pen } from '../../src/pen.js'

export { block, flat, mix, p3, pairs } from '../../src/pen.js'

// 客席の面。u は座って左へ、s は後ろへ（ピッチから遠くへ）の長さ（m）。
//   main・north・back・south  下の層のまっすぐなスタンド。u の 0 はピッチの中央、s はピッチの中央から
//   H・N・U・Z                隅の小さなスタンド。u だけは角度（度）で、右の端が 0、左の端が 90。22.5 と 67.5 で折れる。s は列が広がる中心から
//   upper                     上の層の輪。u は前の壁に沿った長さで、メインの中央が 0。s は前の壁から
// 面が持つ関数：at(u, s) 場所、run(u, s) u = 0 からの長さ（m）、facets(a, b) 平らな面に分ける所、aside(u, s, m) は s の所で u から左へ m（m）動いた u。behind(u, s, m) は、そこから列の線に直角に m（m）後ろの点の u（隅だけ、u が変わる）。
const degree = Math.PI / 180, whole = 2 * Math.PI, folds = [22.5, 67.5], plane = 45, slope = Math.tan(plane / 2 * degree)
const cut = (a, b, list) => { const inner = list.filter(u => (u - a) * (u - b) < -1e-9); return [a, ...a < b ? inner : inner.reverse(), b] }
const stand = name => ({ name, at: (u, s) => standPoint(name, u, s), run: u => u, facets: (a, b) => [a, b], aside: (u, s, m) => u + m, behind: u => u })
const corner = (name, place) => {
  const run = (u, s) => { const k = Math.round(u / plane); return s * (2 * slope * k + Math.tan((u - k * plane) * degree)) }
  return { name, place, at: (u, s) => cornerPoint(place, u * degree, s), run, facets: (a, b) => cut(a, b, folds), aside(u, s, m) { const long = (run(u, s) + m) / s, k = Math.round(long / 2 / slope); return k * plane + Math.atan(long - 2 * slope * k) / degree }, behind(u, s, m) { const middle = Math.round(u / plane) * plane; return middle + Math.atan(Math.tan((u - middle) * degree) * s / (s + m)) / degree } }
}
const { straight: [X, Y], radius } = stadium.upper.ring, quarter = whole / 4 * radius, PARTS = 24
const bends = [X, X + quarter + 2 * Y, 3 * X + 2 * quarter + 2 * Y, 3 * X + 3 * quarter + 4 * Y].flatMap(from => Array.from({ length: PARTS + 1 }, (_, i) => from + quarter * i / PARTS)), around = [-1, 0, 1].flatMap(k => bends.map(u => u + k * lap))
const upper = {
  name: 'upper',
  at(u, s) {
    const w = u - Math.floor((u + X) / lap) * lap
    // 一周の折れ目は昇順。w のすぐ後ろの境目を二分探索する。
    let lo = 0, hi = bends.length
    while (lo < hi) { const mid = (lo + hi) >> 1; if (bends[mid] <= w) lo = mid + 1; else hi = mid }
    if (!lo || lo === bends.length) return ring(w, s)
    const a = bends[lo - 1], b = bends[lo], k = (w - a) / (b - a), p = ring(a, s), q = ring(b, s)
    return { x: mix(p.x, q.x, k), y: mix(p.y, q.y, k) }
  },
  run(u, s) { const laps = Math.floor((u + X) / lap); return u + s * (facing(u) + laps * whole) },
  facets: (a, b) => cut(a, b, around),
  behind: u => u,
  aside(u, s, m) {
    const want = upper.run(u, s) + m
    let to = u + m * radius / (radius + s)
    for (let i = 0; i < 16; i++) {
      const next = to + (want - upper.run(to, s)) * radius / (radius + s)
      if (Object.is(next, to)) break
      to = next
    }
    return to
  }
}
export const decks = { ...Object.fromEntries(['main', 'north', 'back', 'south'].map(name => [name, stand(name)])), ...Object.fromEntries(Object.entries(stadium.lower.corners.places).map(([name, place]) => [name, corner(name, place)])), upper }

// 線 line(s)（後ろへ s の所の u を返す関数。aisles の line など）を u = 0 とした面。u は、その線から左への長さ（m）。通路の踏み段や、通路ぎわの手すりを書くのに使う。
export const beside = (deck, line) => ({ name: deck.name, at: (u, s) => deck.at(deck.aside(line(s), s, u), s), run: u => u, facets: (a, b) => [a, b], aside: (u, s, m) => u + m })
export function onto(deck, { x, y }) {
  if (deck === upper) { const at = unring({ x, y }); return { u: at.s, s: at.d } }
  const o = deck.place ? { x: deck.place.centre[0], y: deck.place.centre[1] } : { x: 0, y: 0 }, [left, out] = [deck.place ? 90 : 1, 0].map((u, i) => { const p = deck.at(u, deck.place ? 1 : i); return (x - o.x) * (p.x - o.x) + (y - o.y) * (p.y - o.y) })
  if (!deck.place) return { u: left, s: out }
  const u = Math.atan2(left, out) / degree, k = Math.round(u / plane); return { u, s: Math.hypot(left, out) * Math.cos((u - k * plane) * degree) }
}

export const spot = (deck, u, s, z) => ({ ...deck.at(u, s), z })
export const point = (deck, u, s, z) => flat(spot(deck, u, s, z))
export const onDeck = (add, deck) => pen(add, { at: (u, s, z) => spot(deck, u, s, z), run: deck.run, facets: deck.facets })
export const trace = (deck, from, to, s, z) => deck.facets(from, to).map(u => point(deck, u, s, z))

// 縦の通路。{ deck, line, bay }。line(s) は、後ろへ s の所の、通路の真ん中の u。通路の無い仕切りと、スタンドの端は入れない。
const { stands } = stadium.lower, { aisles: ways, dividers } = stadium.upper, sameLine = (a, b) => Math.abs(a - b) < 0.02
export const aisles = [
  ...Object.entries(stands).flatMap(([name, { gates }]) => Array.from({ length: gates.reduce((sum, [, n]) => sum + n, 0) - 1 }, (_, bay) => { const [u] = bayEdges(name, bay); return { deck: decks[name], bay, line: () => u } })),
  ...Object.keys(stadium.lower.corners.places).flatMap(name => [67.5, 45, 22.5].map((u, bay) => ({ deck: decks[name], bay, line: () => u }))),
  ...Object.entries(ways).flatMap(([side, list]) => list.map((way, i) => ({ deck: upper, side, bay: i - 1, way, line: s => aisleAt(way, s) })).filter(({ way: [at] }) => !dividers.some(v => sameLine(v, at))))
]

// ブロック。geometry.js の物に、面 deck と、列ごとの寸法 lines を足す。lines.get(列) は、次の形。
//   front・back  段の床の、前の縁と後ろの縁の s。横の通路の前の列でも、back は1段ぶんの所まで
//   at・floor    席の印（目の位置）の s と、床の高さ
//   right・left  ブロックの両端（縦の通路の真ん中、仕切り、スタンドの端）の u
//   runs         椅子が続いている所の並び { right, left, count, chairs: [{ number, u }] }。right と left は、端の椅子の外側。座って右から
const edges = b => b.corner ? () => [0, 90] : b.tier === 1 ? () => b.span : (() => { const [low, high] = [upperBay(b.side, b.bays.at(-1)).right, upperBay(b.side, b.bays[0]).left]; return s => [aisleAt(low, s), aisleAt(high, s)] })()
export const blocks = sold.map(b => {
  const deck = b.corner ? decks[b.letter] : decks[b.tier === 1 ? b.stand : 'upper'], ends = edges(b)
  return { ...b, deck, lines: new Map(b.rows.map(row => {
    const front = b.front(row), next = b.front(row + 1) - front, at = front + d.chair_from_edge, [right, left] = ends(at), long = u => deck.run(u, at)
    const chairs = b.lines.get(row).map(({ number, t }) => ({ number, u: mix(right, left, t) })).sort((p, q) => p.u - q.u), runs = []
    for (const chair of chairs) { const run = runs.at(-1); if (run && long(chair.u) - long(run.at(-1).u) < d.chair_width * 1.5) run.push(chair); else runs.push([chair]) }
    return [row, { front, back: front + (next < d.row_depth * 1.5 ? next : d.row_depth), at, floor: b.floor(row), right, left, runs: runs.map(chairs => {
      const pitch = chairs.length > 1 ? (long(chairs.at(-1).u) - long(chairs[0].u)) / (chairs.length - 1) : d.chair_width
      return { chairs, count: chairs.length, pitch, right: deck.aside(chairs[0].u, at, -pitch / 2), left: deck.aside(chairs.at(-1).u, at, pitch / 2) }
    }) }]
  })) }
})
const byCode = new Map(blocks.map(b => [b.code, b]))
export const blockOf = code => byCode.get(code)
