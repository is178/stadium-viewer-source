import { CHAIRS, chairSets, EYE, setOf } from './chair.js'
import { benches } from './rows.js'
import { stadium } from './geometry.js'
import { face, screen } from './roof.js'
import { kit, sideOf } from './support.js'
import { flag } from '../../src/detail/flags.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { person } from '../../src/detail/people.js'
import { hash, random } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'

const base = { north: 0.7, south: 0.55, back: 0.5, main: 0.45 }
function seats() {
  const list = []
  for (const { block, seatless, row = 0, line, count, size, order, kinds, middle, at, way } of benches) {
    const area = seatless ? 'empty' : block.stand
    for (let i = 0; i < count; i++) {
      const u = middle(i), rnd = random(list.length * 7 + 1), seat = Math.round(u * 2), group = hash(row >> 1, seat >> 1, line >> 7), party = hash(row / 5 | 0, seat >> 2, line >> 8)
      const want = seatless ? -9 : base[area] - (block.tier === 3 ? 0.1 : 0) - 0.006 * row + 0.42 * group + 0.24 * party + 0.44 * rnd()
      list.push({ p: at(u, EYE, 0), f: way, line, place: i, row, tone: kinds[i], want, parts: [area], chair: setOf(kinds[i], order(i), size), ...sideOf(block) })
    }
  }
  return list.sort((a, b) => b.want - a.want)
}

const { bench, boards } = stadium.shell.rooms
function pitchside(home, away) {
  const list = [], put = (...a) => list.push(person(...a)), white = 0xd9dbda, black = 0x15161a, dark = i => [0x1b1d22, 0x23262d, 0x15161a, 0x2a2f3d][i % 4]
  put('stand', 9.5, -36.4, [0, 1], black, black, black); put('stand-hoodie-down', -10.6, -36.4, [0, 1], black, black, black)
  for (const s of [-1, 1]) {
    const [from, to] = bench.x.find(([x]) => x * s > 0), step = (to - from) / bench.seats
    for (let i = 0; i < bench.seats; i++) if (hash(i, s + 5) < 0.8) put(i % 2 ? 'jersey-lean' : 'down-pocket', from + step * (i + 0.5), -bench.seat_y - EYE, [0, 1], hash(i, s + 9) < 0.45 ? dark(i) : s > 0 ? home : away, black, black, 0.04)
    const [x, ...ends] = s < 0 ? boards.south : boards.north
    for (let i = 0; i < 22; i++) {
      const y = (i < 13 ? 8 : -25) + (i % 13) * 1.35 + (hash(i, s, 11) - 0.5), a = (hash(i, s, 8) - 0.5) * 1.2
      if (y > ends[0] + 1 && y < ends[1] - 1) put(['hoodie-back', 'jersey-lean', 'down-pocket', 'fur-lean-shoulder'][hash(i, s, 9) * 4 | 0], x + s * (1 + 0.5 * hash(i, s, 12)), y, [-s * Math.cos(a), Math.sin(a)], hash(i, s, 5) < 0.3 ? 0xc9b51e : dark(i), black, black, -0.25)
    }
    for (let i = 0; i < 5; i++) put(i % 2 ? 'run-left' : 'run-right', s * (34 + i * 3 + 1.4 * hash(i, s, 16)), -36.2 - hash(i, s, 17), [i % 2 ? s : -s, 0.2], i % 2 ? (s > 0 ? home : away) : dark(i), s > 0 ? black : white, black)
  }
  return list
}

const AWAY = 0xff0000, [pink, navy, white] = [kit.home, kit.shorts, 0xe4e4e0].map(hex => albedo(hex))
export function supporterFlags() {
  const mesh = new Mesher(), rows = Map.groupBy(benches.filter(({ block, row }) => sideOf(block)?.cheer && row > 4 && row < 20), ({ block }) => sideOf(block).team)
  let id = 0
  for (const [team, count] of [['home', 18], ['away', 6]]) for (let i = 0; i < count; i++) {
    const h = k => hash(i, k, team.length), list = rows.get(team), { count: chairs, middle, at, way } = list[(i + h(1)) / count * list.length | 0]
    flag(mesh, { from: at(middle(h(2) * chairs | 0), 0, 1.7), along: [-way[1], way[0]], front: way, colour: team === 'away' ? h(6) > 0.6 ? white : AWAY : [pink, pink, navy, white][h(6) * 4 | 0], id: 10 * ++id, h }, KIND.flag)
  }
  const { behind, y, top } = screen.flagpoles
  for (const [i, colour] of [pink, white, 0xd7a335].entries()) {
    const cloth = (u, v) => {
      const wave = Math.sin(i * 1.7 + 8.3 * u + 1.6 * v)
      return [face - behind - u * (.81 + .21 * wave), y[i] - u * (.37 + .16 * wave),
        top[i] - .09 - 1.16 * v - u * (.38 + .98 * u + .08 * wave)]
    }
    for (let k = 0; k < 7; k++) for (let j = 0; j < 3; j++) {
      const a = k / 7, b = (k + 1) / 7, low = (j + 1) / 3, high = j / 3
      mesh.quad(cloth(a, low), cloth(b, low), cloth(b, high), cloth(a, high), colour)
    }
  }
  return mesh
}

export const crowd = () => ({ seats: seats(), pitchside, dyed: 480, chair: { eye: EYE, shine: 0.3, colour: ({ tone }) => CHAIRS[tone].base, second: ({ tone }) => CHAIRS[tone].cloth, sets: chairSets() } })
