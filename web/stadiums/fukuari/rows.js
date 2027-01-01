import { blocks, stadium } from './geometry.js'
import { facets, pairs, point, spot } from './pen.js'
import { hash } from '../../src/detail/random.js'

const { kinds, paint, corner } = stadium.shell.chairs
const sideOf = (b, y) => (b.stand === 'north' || b.stand === 'south') && Math.abs(y) > corner ? y < 0 ? 'main' : 'back' : null
const ruleOf = (b, y) => { const side = sideOf(b, y); return paint.find(r => (!r.blocks || r.blocks.includes(b.code)) && (!r.stand || r.stand === b.stand) && (!r.corner || r.corner === side)) }
// 写真では同じ色が2〜3脚続く所と1脚ずつ散る所があり、区画の模様は無いので、席ごとに別の乱数で選ぶ。
function pick(b, [, y], line, i) {
  const list = Object.entries(ruleOf(b, y).mix), total = list.reduce((sum, [, w]) => sum + w, 0)
  let r = hash(line + 1, i + 1, 4242) * total
  for (const [kind, w] of list) if ((r -= w) < 0) return kind
  return list.at(-1)[0]
}

// 板の上の、u の所で座って前になる向き（[x, y]、長さ 1）。u が増える向きが座って左。
export function ahead(deck, u, s) {
  const a = spot(deck, u - 0.25, s, 0), b = spot(deck, u + 0.25, s, 0), l = Math.hypot(b.x - a.x, b.y - a.y)
  return [-(b.y - a.y) / l, (b.x - a.x) / l]
}

// 椅子の並び。1つは、通路で切れる所までで、多くても 32 席（観客が座っている席の表が、1つに 32 席ぶん）。席は、座って右から数える。
//   edge(i) と middle(i) は、椅子の右の端と真ん中の u。at(u, s, z) は、席の印からの場所（[x, y, z]）。way は、並びの真ん中で座って前になる向き。
const SIZE = 32
export const benches = blocks.flatMap(b => b.rows.flatMap(row => {
  const { at: s, floor, runs } = b.lines.get(row)
  return runs.flatMap(({ count, right, pitch }) => Array.from({ length: Math.ceil(count / SIZE) }, (_, k) => {
    const from = right + k * SIZE * pitch, n = Math.min(SIZE, count - k * SIZE), middle = i => from + i * pitch
    return { block: b, row, count: n, pitch, s, floor, middle, edge: i => middle(i - 0.5), at: (u, off, up) => point(b.deck, u, s + off, floor + up), way: ahead(b.deck, middle((n - 1) / 2), s) }
  }))
})).map((bench, line) => ({ ...bench, line, kinds: Array.from({ length: bench.count }, (_, i) => pick(bench.block, bench.at(bench.middle(i), 0, 0), line, i)) }))

// 軽い3Dと光線の検査の椅子。同じ種類が続く所を1枚の帯にし、曲がった所は折る。
export function chairs(add) {
  for (const { block: { deck }, s, floor, count, kinds: list, edge } of benches) for (let i = 0, j; i < count; i = j) {
    for (j = i + 1; j < count && list[j] === list[i]; j++);
    if (!kinds[list[i]]) continue
    const [low, top] = kinds[list[i]].high, at = (u, back, up) => spot(deck, u, s + back, floor + up)
    for (const [a, c] of pairs(facets(deck, edge(i), edge(j), s))) add(list[i], [at(a, -0.12, low), at(c, -0.12, low), at(c, 0.14, top), at(a, 0.14, top)])
  }
}
