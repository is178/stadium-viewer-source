import { blocks, decks, toDeck, toPitch } from './geometry.js'
import { flat, mix, pen } from '../../src/pen.js'

export { block, flat, mix, p3, pairs } from '../../src/pen.js'
export const locate = toDeck

// 隅まで、ひと続きに書くための板。名前はブロックの番号の頭（W1・W2・W3・E1・E2・E3・N1・N2・S1・S2・S3）。となりの板との間は、同じ段の端の席どうしを、まっすぐ結ぶ（隅の通路）。
//   u   まっすぐな所では、板 main・back・north・south の u と同じ。隅では、その先へ続けて数える
//   s   まっすぐな所の板の s。隅の板でも、同じ段は同じ s になる
//   rows         段 → { at, floor }。手前の段から順。番号の無い列（−7〜−1、38、80、81）は、となりの段とほとんど同じ奥行きにある
//   right・left  いちばん端の席の、外側の端の u
//   corners      隅の通路の [右の端, 左の端] の u。どの s でも、同じ u が、端の席の線に乗る
//   of(板, u)    隅の板（b.deck）の u を、この板の u にする。席の場所は、この式でぴったり合う
const straightOf = { W: 'main', E: 'back', N: 'north', S: 'south' }, NEAR = 1e-6, AHEAD = 6, BEHIND = 20, SAME = 0.2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y)
const along = (points, slope) => s => {
  const i = points.findIndex(([at]) => at > s), [[s0, a], [s1, b]] = [points.at(i - 1), points.at(i)]
  return i > 0 ? mix(a, b, (s - s0) / (s1 - s0)) : i < 0 ? points.at(-1)[1] + slope * (s - points.at(-1)[0]) : b + slope * (s - s1)
}
function belt(key) {
  const own = blocks.filter(b => b.code.startsWith(`${key}-`)), straight = decks[straightOf[key[0]]], turn = ({ c, s }) => Math.atan2(straight.c * s - straight.s * c, straight.c * c + straight.s * s)
  const depths = own.filter(b => b.deck === straight).flatMap(b => [...b.lines.values()].map(({ at }) => at)), reach = [Math.min(...depths) - AHEAD, Math.max(...depths) + BEHIND]
  const list = [...new Set(own.map(b => b.deck))].sort((a, b) => turn(a) - turn(b)).map((deck, i, all) => {
    const lean = other => other ? Math.tan((turn(other) - turn(deck)) / 2) : 0
    const gaps = [...deck.rows].filter(([row]) => straight.rows.has(row)).map(([row, { at }]) => at - straight.rows.get(row).at), deeper = gaps.reduce((sum, v) => sum + v, 0) / gaps.length, ends = []
    const lines = own.filter(b => b.deck === deck).flatMap(b => [...b.lines.values()].map(({ at, runs }) => [at - deeper, Math.min(...runs.map(r => r.right - r.pitch / 2)), Math.max(...runs.map(r => r.left + r.pitch / 2))])).sort((p, q) => p[0] - q[0])
    for (const [s, right, left] of lines) { const last = ends.at(-1); if (last && s - last[0] < SAME) { last[1] = Math.min(last[1], right); last[2] = Math.max(last[2], left) } else ends.push([s, right, left]) }
    const [low, high] = [along(ends.map(([s, right]) => [s, right]), lean(all[i - 1])), along(ends.map(([s, , left]) => [s, left]), lean(all[i + 1]))]
    const right = s => Math.min(low(s), (low(s) + high(s)) / 2), left = s => Math.max(high(s), (low(s) + high(s)) / 2)
    return { deck, deeper, right, left, most: [Math.min(...reach.map(right), ...ends.map(e => e[1])), Math.max(...reach.map(left), ...ends.map(e => e[2]))] }
  })
  const middle = list.findIndex(({ deck }) => deck === straight), on = ({ deck, deeper }, u, s) => toPitch(deck, u, s + deeper), ways = list.slice(1).map((b, i) => s => far(on(list[i], list[i].left(s), s), on(b, b.right(s), s)))
  const rows = new Map([...new Set(own.flatMap(b => b.rows))].map(row => {
    const { deck, deeper } = [list[middle], ...list].find(({ deck }) => deck.rows.has(row)), { at, floor } = deck.rows.get(row); return [row, { at: at - deeper, floor }]
  }).sort(([, p], [, q]) => p.at - q.at))
  const shifts = (right, left, way) => {
    const out = []; out[middle] = 0
    for (let i = middle; i < list.length - 1; i++) out[i + 1] = out[i] + left(i) + way(i) - right(i + 1)
    for (let i = middle - 1; i >= 0; i--) out[i] = out[i + 1] + right(i + 1) - way(i) - left(i)
    return out
  }
  const half = [...rows.values()].reduce((sum, { at }) => sum + at, 0) / rows.size, fixed = shifts(i => list[i].most[0], i => list[i].most[1], i => ways[i](half))
  const corners = ways.map((_, i) => [fixed[i] + list[i].most[1], fixed[i + 1] + list[i + 1].most[0]]), folds = corners.flat()
  const find = (u, s) => {
    const n = folds.filter(fold => fold < u - NEAR).length, i = n >> 1, part = list[i]
    if (n % 2) return { i, k: (u - folds[n - 1]) / (folds[n] - folds[n - 1]) }
    return { i, own: u > folds[n] - NEAR ? part.left(s) : clamp(u - fixed[i], i ? part.right(s) : -Infinity, i < list.length - 1 ? part.left(s) : Infinity) }
  }
  const of = (deck, u) => u + fixed[list.findIndex(part => part.deck === deck)]
  return {
    name: key, rows, corners, of, right: Math.min(...own.map(b => of(b.deck, b.right))), left: Math.max(...own.map(b => of(b.deck, b.left))),
    at(u, s) {
      const { i, k, own } = find(u, s); if (own !== undefined) return on(list[i], own, s)
      const [p, q] = [on(list[i], list[i].left(s), s), on(list[i + 1], list[i + 1].right(s), s)]; return { x: mix(p.x, q.x, k), y: mix(p.y, q.y, k) }
    },
    run(u, s) { const { i, k = 0, own = list[i].left(s) } = find(u, s); return shifts(i => list[i].right(s), i => list[i].left(s), i => ways[i](s))[i] + own + (k && k * ways[i](s)) },
    facets(from, to) { const inner = folds.filter(fold => (fold - from) * (fold - to) < -NEAR); return [from, ...from < to ? inner : inner.reverse(), to] }
  }
}
export const belts = Object.fromEntries([...new Set(blocks.filter(b => b.code.includes('-')).map(b => b.code.split('-')[0]))].map(key => [key, belt(key)]))

// 板（b.deck）か、ひと続きの板（belts.W1 など）の上の場所。u は座ってピッチの中央から左への長さ、s は後ろへの長さ、z は高さ（m）。
export const spot = (deck, u, s, z) => ({ ...deck.at ? deck.at(u, s) : toPitch(deck, u, s), z })
// 同じ場所を、小物（Mesher、手すり、札）に渡す [x, y, z] で。
export const point = (deck, u, s, z) => flat(spot(deck, u, s, z))
// 手すりや柵（web/src/detail/rails.js）に渡す、折れ目で曲がる線。
export const trace = (deck, from, to, s, z) => (deck.facets?.(from, to) ?? [from, to]).map(u => point(deck, u, s, z))
// 板の上に、帯・断面・横切る面・箱を書く道具（関数は web/src/pen.js の pen）。
export const onDeck = (add, deck) => pen(add, { at: (u, s, z) => spot(deck, u, s, z), run: deck.run, facets: deck.facets })
