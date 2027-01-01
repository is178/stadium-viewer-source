import { blocks, decks, specialChair, stadium } from './geometry.js'
import { belts, block as solid, onDeck, pairs } from './pen.js'
import { crosswalks, mouths, tiers } from './stands.js'

const { rails: R, stands: W } = stadium.shell
export const runEdges = ({ left, right, pitch }) => [right - pitch / 2, left + pitch / 2]

const ranges = { E1: ['E1', 1, 13, 'E2'], E2: ['E2', 21, 36, 'E3a'], E3a: ['E3', 41, 55, 'E3b'], E3b: ['E3', 61, 74], W1: ['W1', 1, 17, 'W2'], W2: ['W2', 21, 37], W3a: ['W3', 41, 44, 'W3b'], W3b: ['W3', 51, 62, 'W3c'], W3c: ['W3', 71, 79], N1: ['N1', 1, 8, 'N2'], N2: ['N2', 11, 23], S2: ['S2', 1, 8, 'S3'], S3: ['S3', 11, 23] }
const without = (list, holes) => holes.reduce((rest, [a, b]) => rest.flatMap(([p, q]) => b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([x, y]) => y - x > 0.05)), list)

// 段ごとの、椅子の続く範囲 u。wheel は車いすの席。front と rear は、同じまとまりの椅子が、その前（後ろ）に無い所。floor は、うしろの横の通路の床。
export const parts = Object.fromEntries(Object.entries(ranges).map(([name, [key, low, high, behind]]) => {
  const belt = belts[key], lines = new Map()
  for (const b of blocks) if (b.code.startsWith(`${key}-`)) for (const [row, { runs }] of b.lines) if (row >= low && row <= high) for (const run of runs) {
    if (!lines.has(row)) lines.set(row, { row, ...belt.rows.get(row), spans: [], wheel: [] })
    lines.get(row)[specialChair(b.code, row, run.first) === 'no_chair' ? 'wheel' : 'spans'].push(runEdges(run).map(u => belt.of(b.deck, u)))
  }
  const list = [...lines.values()].sort((p, q) => p.row - q.row); for (const line of list) line.spans.sort((p, q) => p[0] - q[0])
  const open = side => list.flatMap((line, i) => without(line.spans, (side < 0 ? list.slice(0, i) : list.slice(i + 1)).flatMap(l => [...l.spans, ...l.wheel])).filter(([a, b]) => b - a > 0.75).map(u => ({ u, line })))
  return [name, { name, belt, list, behind, front: open(-1), rear: open(1), floor: crosswalks.find(c => c.front === name)?.z }]
}))
const gapsOf = ({ spans, wheel }) => pairs([...spans, ...wheel].sort((p, q) => p[0] - q[0])).map(([p, q]) => [p[1], q[0]])
export const aislesOf = ({ belt, list }) => {
  const out = []
  for (const line of list) for (const [a, b] of gapsOf(line)) {
    if (b - a < 0.9 || b - a > 1.95 || belt.corners.some(([p, q]) => b > p - 0.5 && a < q + 0.5)) continue
    const same = out.find(o => Math.abs(o.u[0] + o.u[1] - a - b) < 1); if (!same) out.push({ u: [a, b], lines: [line] }); else { same.lines.push(line); if (b - a < same.u[1] - same.u[0]) same.u = [a, b] }
  }
  return out.filter(({ lines }) => lines.length > 3)
}
export const vipRows = blocks.filter(b => b.deck.name === 'vip').map(b => { const line = b.lines.get(1), all = line.runs.map(runEdges); return { deck: b.deck, u: [Math.min(...all.map(e => e[0])) - 0.3, Math.max(...all.map(e => e[1])) + 0.3], line } })

const { VD } = tiers, { front: F } = W
export const vipSide = { belt: VD.belt, u: [-R.vip.side.x, R.vip.side.x], s: [F.mid_at + F.thick / 2, R.vip.side.end], z: [F.mid_top + R.front.over.main, R.vip.side.top] }

export const light = { rail_vip_cloth: 0x9a4a62, gate_board: 0xb03a4a, wall_main_mid_board: 0xd9dadb, wall_upper_wing_board: 0xe9eaec }
export const clear = []
export function build(add) {
  const { before, rise, cloth } = R.vip
  for (const { deck, u, line } of vipRows) { const s = line.at - before - 0.03, top = parts.W1.floor + rise - 0.03; onDeck(add, deck).band('rail_vip_cloth', [s, top - cloth], [s, top], ...u) }
  const { s: ends, z: tops } = vipSide, side = [[0, cloth], [1, cloth], [1, 0.02], [0, 0.02]].map(([i, h]) => [ends[i], tops[i] - h]), [p, q, r, s] = side
  for (const u of vipSide.u) for (const face of [side, [q, p, s, r]]) onDeck(add, vipSide.belt).fin('rail_vip_cloth', u, face)
  const { thick, off } = R.boards
  for (const [i, { tier, u0, u1, board, name }] of mouths.entries()) if (board) {
    const trim = (u1 - u0 - R.boards.wide[name]) / 2, s = board.s - off, a = u0 + trim, b = u1 - trim
    const start = tier.belt.run(a, s - thick), wide = tier.belt.run(b, s - thick) - start
    const mark = (part, corners, uv) => add(part, corners, uv.map((v, j) => j % 2 ? 2 + v : 2 * i + (v - start) / wide))
    onDeck(mark, tier.belt).band('gate_board', [s - thick, board.low], [s - thick, board.top], a, b)
    onDeck(add, tier.belt).box('gate_board', [a, b], [s - thick, s], [board.low, board.top], ['front', 'back'])
  }
  const { mid_at: wall, mid_top: top } = W.front, [near, far] = R.mid_board.x
  for (const side of [-1, 1]) solid(add, 'wall_main_mid_board', side < 0 ? [-far, -near] : [near, far], [-wall, -wall + 0.05], [top - R.mid_board.high, top], ['bottom', 'low_y'])
  const { wing_south: wing, center, thick: deep } = W.upper, { x, high, middle, thick: board } = R.wing_boards, face = Math.min(wing.at, decks.main.rows.get(41).at - W.step.reach - deep)
  for (const [span, s, edge, tall] of [...x.map(span => [span, face, wing.top, high]), [middle.x, center.at, center.top, middle.high]]) solid(add, 'wall_upper_wing_board', span, [-s, -s + board], [edge - tall, edge], ['bottom', 'low_y'])
}
