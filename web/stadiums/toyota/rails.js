import { d, stadium } from './geometry.js'
import { deckOf, onDeck } from './pen.js'

const { rails: { boards }, stands: { walls, front, rear_side: rear } } = stadium.shell
const long = stand => stand === 'main' || stand === 'back', hex = text => parseInt(text.slice(1), 16)

export const deckFor = name => name === 'main 2F前' ? { ...deckOf('back', '2F前'), name, stand: 'main' } : deckOf(...name.split(' '))
export const first = deck => deck.line(deck.rows[0]).at
// 壁の面の s。
export function lipOf(deck) {
  if (deck.name === 'main 2F前') return walls.main_band
  if (deck.name === 'main 2F後') return walls.main_glass[0]
  return first(deck) - (walls.off[deck.name] ?? walls.off[deck.part] ?? walls.off[`${deck.part} ${long(deck.stand) ? 'long' : 'short'}`])
}
const tops = { '1F前': 'front_wall_top', '1F後': 'front_wall_top_sides', '2F前': 'upper_front_top', '2F後': 'wall_34_top', '3F': 'wall_44_top', '4F': 'wall_53_top' }
// 壁の上の縁の z。
export const topOf = deck => deck.name === 'main 1F前' ? front.main_top : d[{ 'main 2F前': 'upper_front_top_main', 'main 2F後': 'wall_36_top_main' }[deck.name] ?? tops[deck.part]]

const named = (group, colour) => colour === 'white' ? group : `${group}_${colour}`
const panel = (pen, name, [u0, u1], s, [z0, z1]) => { if (u1 - u0 > 0.05) pen.band(name, [s, z0], [s, z1], u0, u1) }
const onWalls = group => Object.entries(boards[group]).filter(([, list]) => Array.isArray(list?.[0]))

function wallBoards(add, group) {
  const { out, z } = boards[group]
  for (const [name, list] of onWalls(group)) { const deck = deckFor(name), pen = onDeck(add, deck), s = lipOf(deck) - out; for (const [colour, u0, u1] of list) panel(pen, named(group, colour), [u0, u1], s, Array.isArray(z) ? z : z[deck.part]) }
}
function greenBoard(add) {
  const { out, z, at: [name, u0, u1], deep } = boards.wall_north_green_board, deck = deckFor(name), s = lipOf(deck) - out
  onDeck(add, deck).box('wall_north_green_board', [u0, u1], [s, s + deep], z, [])
}
const rearAt = u => { const v = Math.abs(u), i = Math.max(1, rear.line.findIndex(([at]) => at >= v)), [a, b] = [rear.line[i - 1], rear.line[i]], k = (v - a[0]) / (b[0] - a[0]); return [1, 2].map(j => a[j] + (b[j] - a[j]) * k) }
function rearBoards(add) {
  const { out, z } = boards.wall_side_rear_boards
  for (const [name, list] of onWalls('wall_side_rear_boards')) {
    const deck = deckFor(name), pen = onDeck(add, deck), at = first(deck) - out
    for (const [colour, a, b] of list) { const [[s0, top0], [s1, top1]] = [a, b].map(rearAt), on = (u, s, top, j) => pen.at(u, at + s, top + z[j]); add(named('wall_side_rear_boards', colour), [on(a, s0, top0, 0), on(b, s1, top1, 0), on(b, s1, top1, 1), on(a, s0, top0, 1)], [0, 0, b - a, 0, b - a, 1, 0, 1]) }
  }
}

export const light = Object.fromEntries([
  ...['wall_tier_boards', 'wall_mid_boards', 'wall_side_rear_boards'].flatMap(group => onWalls(group).flatMap(([, list]) => list.map(([colour]) => [named(group, colour), hex(boards.colours[colour])]))),
  ['wall_north_green_board', hex(boards.colours[boards.wall_north_green_board.colour])]
])
export const clear = []
export function build(add) { wallBoards(add, 'wall_tier_boards'); wallBoards(add, 'wall_mid_boards'); greenBoard(add); rearBoards(add) }
