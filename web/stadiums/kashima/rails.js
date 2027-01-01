import { aisleAt, bayEdges, d, lap, lowerFloor, lowerFront, stadium, upperBay, upperFloor, upperFront } from './geometry.js'
import { block, blocks, decks, onDeck, pairs, spot } from './pen.js'
import { parapetAt } from './stands.js'

export const { rails: size, stands: built } = stadium.shell
export const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const { upper } = decks, { ends } = built.upper_wall

export const lows = Object.entries(stadium.lower.stands).flatMap(([name, { gates, mouths }]) => range(0, gates.reduce((sum, [, n]) => sum + n, 0) - 1).map(i => { const [right, left] = bayEdges(name, i); return { name, deck: decks[name], i, right, left, middle: (right + left) / 2, mouth: mouths.includes(i) } }))
export const mouths = lows.filter(bay => bay.mouth)
export const walkway = name => ({ s: lowerFront(name, stadium.lower.walk_after) + d.row_depth, z: built.walks.lower.floor })

export const fenceAt = built.walks.front.back.edge

// 上の層の区画。ends(s, 控え) は、s の所の、通路の縁から通路の縁までの u。sold は、席を売る区画のブロック。
export const highs = Object.entries(stadium.upper.aisles).flatMap(([side, ways]) => pairs(ways).map((_, i) => {
  const { left, right, leftGap, rightGap } = upperBay(side, i)
  return { side, i, left, right, sold: blocks.find(b => b.side === side && b.bays.includes(i)), ends: (s, inset = 0) => [upper.aside(aisleAt(right, s), s, rightGap + inset), upper.aside(aisleAt(left, s), s, -leftGap - inset)] }
}))
export const runs = (bay, row) => bay.sold?.lines.get(row)?.runs.filter(run => { const { at } = bay.sold.lines.get(row), u = (run.right + run.left) / 2; return u > aisleAt(bay.right, at) && u < aisleAt(bay.left, at) }) ?? []
export const holes = stadium.upper.mouths.spans
export const rim = [ends + 0.1, lap - ends - 0.1]

export const light = {
  rail_mouth_banner_box: 0xe8e9ea, rail_mouth_banner_rear: 0x15405f, rail_hydrant_box: 0xe4e4e2, rail_executive_front: 0xe8e9ea, rail_executive_side: 0x8d857b, rail_back_green: 0x1f6b52, seat_box_front: 0xa88b6b,
  rail_corner_panel: 0xc2c8cd, rail_upper_mouth_board: 0xe8e9ea, rail_upper_divider: 0xa3a7a9, wall_upper_glass: 0xcfe3df, screen_front_box: 0xe8e9ea, side_board_goal_wall: 0xe8e9ea, side_board_back_plate: 0xe8e9ea, wall_main_sign_board: 0xdfe1df
}
export const clear = ['wall_upper_glass']

const sheet = (add, name, deck, [from, to], s, [low, high]) => onDeck(add, deck).band(name, [s, low], [s, high], from, to)

export function build(add, fine) {
  const { mouth: { board }, box, exec, green, rooms, corner: { panel }, upper: { front, walk, divider }, screen, boards } = size

  for (const { name, deck, middle } of mouths) {
    const { s, z } = walkway(name), at = s + size.walk.front.on, [low, high] = board.z.map(v => z + v), wide = [middle - board.wide / 2, middle + board.wide / 2]
    sheet(add, 'rail_mouth_banner_box', deck, wide, at - 0.05, [low, high]); if (fine) { sheet(add, 'rail_mouth_banner_rear', deck, wide, at + 0.05, [low, high]); onDeck(add, deck).band('rail_mouth_banner_box', [at - 0.05, high], [at + 0.05, high], ...wide) }
  }
  for (const [name, u] of box.at) { const { s, z } = walkway(name), [wide, deep, high] = box.size; onDeck(add, decks[name]).box('rail_hydrant_box', [u - wide / 2, u + wide / 2], [s + box.on, s + box.on + deep], [z, z + high], fine ? ['bottom'] : ['bottom', 'right', 'left']) }

  const { wall } = built.exec, main = decks.main
  for (const { middle } of lows.filter(({ name, i }) => name === 'main' && exec.bays.includes(i))) sheet(add, 'rail_executive_front', main, [middle - exec.board.long / 2, middle + exec.board.long / 2], wall.s + exec.on + 0.03, exec.board.z.map(v => wall.top + v))
  if (fine) for (const u of exec.side.u) {
    const { rows, high, thick } = exec.side, line = rows.map((row, i) => [lowerFront('main', row) + i * d.row_depth, lowerFloor(row) + i * d.lower_back_rise]), side = v => [...line, ...line.toReversed().map(([s, z]) => [s, z + high])].map(([s, z]) => spot(main, v, s, z))
    for (const v of [u - thick / 2, u + thick / 2]) add('rail_executive_side', side(v), [0, 0, 1, 0, 1, 1, 0, 1])
    onDeck(add, main).band('rail_executive_side', [line[0][0], line[0][1] + high], [line[1][0], line[1][1] + high], u - thick / 2, u + thick / 2)
  }

  const rear = (row, more) => lowerFront('back', row) + d.row_depth + more
  for (const span of green.u) sheet(add, 'rail_back_green', decks.back, span, rear(28, -green.back), [lowerFloor(28) + 0.02, lowerFloor(28) + green.high[0]])
  { const s = rear(29, 0) - 0.015, z = lowerFloor(29); onDeck(add, decks.back).box('seat_box_front', [-rooms.u, rooms.u], [s, s + rooms.thick], [z, z + rooms.high], ['bottom', 'right', 'left', ...fine ? [] : ['back']]) }

  if (fine) for (const b of blocks.filter(b => b.corner)) { const { front: at, runs: list } = b.lines.get(stadium.lower.corners.walk_after + 1); for (const { right, left } of list) sheet(add, 'rail_corner_panel', b.deck, [right, left], at + panel.on + 0.03, panel.z.map(v => built.walks.corner.floor + v)) }

  const floor = built.walks.upper.floor, behind = upperFront(3) + d.row_depth
  for (const [from, to] of holes) {
    const middle = (from + to) / 2, { wide, count, z } = walk.board, all = Math.min(wide, to - from - 0.1), one = all / count, s = behind + walk.on - 0.04
    for (const k of fine ? range(0, count - 1) : [0]) { const from = middle - all / 2 + k * one; sheet(add, 'rail_upper_mouth_board', upper, [from + 0.02, from + (fine ? one : all) - 0.02], s, z.map(v => floor + v)) }
  }
  if (fine) sheet(add, 'wall_upper_glass', upper, rim, front.s + 0.03, front.glass.map(v => d.upper_floor + v))
  for (const at of stadium.upper.dividers) {
    const way = Object.values(stadium.upper.aisles).flat().find(([u]) => Math.abs(u - at) < 0.02), back = parapetAt(at), tread = (row, more = 0) => [upperFront(row) + more, upperFloor(row) + more / d.row_depth * d.upper_rise]
    const top = [[built.upper_wall.cap.at(-1)[0], d.upper_floor], tread(1), tread(3), [behind, floor], [upperFront(4) - 0.45, floor], tread(4), tread(4, back - upperFront(4))].map(([s, z]) => [s, z + divider.high])
    for (const [[s0, z0], [s1, z1]] of pairs(top)) {
      const edge = (side, s, z) => spot(upper, upper.aside(aisleAt(way, s), s, side * divider.thick / 2), s, z), low = 1.6, uv = [s0, 0, s1, 0, s1, 1, s0, 1]
      for (const side of [-1, 1]) add('rail_upper_divider', [edge(side, s0, z0 - low), edge(side, s1, z1 - low), edge(side, s1, z1), edge(side, s0, z0)], uv)
      if (fine) add('rail_upper_divider', [edge(-1, s0, z0), edge(1, s0, z0), edge(1, s1, z1), edge(-1, s1, z1)], uv)
    }
  }
  for (const [from, to] of screen.at) onDeck(add, upper).box('screen_front_box', [from - screen.box.more, to + screen.box.more], [screen.s, screen.s + screen.box.deep], [screen.box.foot, screen.z[0]], ['bottom', 'back', 'right', 'left'])

  const { goal, back, post } = boards
  for (const side of [1, -1]) block(add, 'side_board_goal_wall', [goal.x, goal.x + goal.thick].map(v => v * side).sort((a, b) => a - b), goal.y, goal.z, fine ? [] : ['bottom', 'low_y', 'high_y', side > 0 ? 'high_x' : 'low_x'])
  block(add, 'side_board_back_plate', back.x, [back.y, back.y + back.thick], back.z, fine ? [] : ['bottom', 'low_x', 'high_x', 'top', 'high_y'])
  if (fine) for (const x of post.x) block(add, 'wall_main_sign_board', [x - post.wide / 2, x + post.wide / 2], [post.y - 0.03, post.y], post.z, ['bottom', 'low_y'])
}
