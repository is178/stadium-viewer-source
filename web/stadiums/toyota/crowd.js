import { CHAIRS, chairSets } from './chair.js'
import { stadium } from './geometry.js'
import { benches } from './rows.js'
import { person } from '../../src/detail/people.js'
import { hash, random } from '../../src/detail/random.js'

const EYE = -stadium.shell.chairs.eye_forward, base = { north: 0.62, back: 0.5, south: 0.5, main: 0.45 }
const sides = { 北サイド1F: { team: 'home', fans: 0.95, cheer: true }, 北サイド2F: { team: 'home', fans: 0.75 }, 南サイド1F: { team: 'away', fans: 0.95, cheer: true } }
const sideOf = new Map(stadium.ticket_areas.items.flatMap(({ name, blocks }) => blocks.map(code => [code, sides[name] ?? {}])))

function seats() {
  const list = []
  for (const { stand, tier, row, code, seatless, line, count, kinds, middle, at } of benches) {
    const side = sideOf.get(code) ?? {}, early = side.cheer ? side.team === 'home' ? 0.9 : 0.4 : 0
    for (let i = 0; i < count; i++) {
      const m = middle(i), p = at(m, EYE, 0), [x, y] = at(m, EYE - 1, 0), rnd = random(list.length * 7 + 1), seat = Math.round((stand === 'main' || stand === 'back' ? p[0] : p[1]) * 2)
      const group = hash(row >> 1, seat >> 1, tier), party = hash(row / 5 | 0, seat >> 2, tier + 9)
      const want = base[stand] + early - 0.05 * (tier - 1) - (seatless ? 0.25 : 0) + 0.42 * group + 0.24 * party + 0.44 * rnd()
      list.push({ p, f: [x - p[0], y - p[1]], line, place: i, row, tone: kinds[i], want, parts: [stand], chair: CHAIRS[kinds[i]].set, ...side })
    }
  }
  return list.sort((a, b) => b.want - a.want)
}

const SEAT = 0.91, { bench } = stadium.shell.rooms, goal = stadium.shell.match.boards.runs[1][0][0] + 1.1
function pitchside(home, away) {
  const list = [], put = (...a) => list.push(person(...a)), white = 0xd9dbda, black = 0x15161a, dark = i => [0x1b1d22, 0x23262d, 0x15161a, 0x2a2f3d][i % 4], line = bench.back + SEAT
  for (const [k, [from, to]] of bench.x.entries()) for (let i = 0; i < bench.seats; i++) if (hash(i, k, 3) < 0.8) put(i % 2 ? 'jersey-lean' : 'down-pocket', from + (to - from) * (i + 0.5) / bench.seats, line, [0, 1], i % 3 ? dark(i) : k ? home : away, black, black)
  put('stand', 11.5, -36.4, [0, 1], black, black, black); put('stand-hoodie-down', -13.2, -36.4, [0, 1], black, black, black); put('stand', 0.8, -38.6, [0, 1], black, black, black)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 16; i++) { const y = (i < 9 ? 7 : -21) + (i % 9) * 1.5 + (hash(i, s, 11) - 0.5), a = (hash(i, s, 8) - 0.5) * 1.2; put(['hoodie-back', 'jersey-lean', 'down-pocket', 'fur-lean-shoulder'][hash(i, s, 9) * 4 | 0], s * (goal + 0.8 * hash(i, s, 12)), y, [-s * Math.cos(a), Math.sin(a)], hash(i, s, 5) < 0.3 ? 0xc9b51e : dark(i), black, black, -0.1) }
    for (let i = 0; i < 5; i++) put(i % 2 ? 'run-left' : 'run-right', s * (34 + i * 3 + 1.4 * hash(i, s, 16)), -36.2 - hash(i, s, 17), [i % 2 ? s : -s, 0.2], i % 2 ? (s > 0 ? home : away) : dark(i), s > 0 ? white : away, black)
  }
  return list
}

export const crowd = () => ({ seats: seats(), pitchside, dyed: 100, chair: { eye: EYE, shine: 0.5, colour: ({ tone }) => CHAIRS[tone].base, second: ({ tone }) => CHAIRS[tone].second, sets: chairSets() } })
