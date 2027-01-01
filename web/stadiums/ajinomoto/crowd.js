import { CHAIRS, chairSets, SITTER } from './chair.js'
import { chairLift } from './geometry.js'
import { benchSeats, R } from './rooms-front.js'
import { benches } from './rows.js'
import { person } from '../../src/detail/people.js'
import { hash, random } from '../../src/detail/random.js'

const base = { north: 0.62, back: 0.5, south: 0.5, main: 0.45 }
const away = new Set(['下層', '上層'].flatMap(tier => [1, 21, 41, 61, 81, 101, 121].map(n => `${tier}S${n}`)))
const sideOf = (stand, tier, code) => stand === 'north' ? { team: 'home', fans: tier === 1 ? 0.95 : 0.8, cheer: tier === 1 } : away.has(code) ? { team: 'away', fans: 0.9, cheer: tier === 1 } : {}

function seats() {
  const list = []
  for (const { stand, tier, row, code, line, count, kinds, middle, at } of benches) {
    const side = sideOf(stand, tier, code)
    for (let i = 0; i < count; i++) {
      const m = middle(i), p = at(m, -SITTER.ahead, chairLift(tier) + SITTER.up), [x, y] = at(m, -SITTER.ahead - 1, 0), rnd = random(list.length * 7 + 1), seat = Math.round((stand === 'main' || stand === 'back' ? p[0] : p[1]) * 2)
      const group = hash(row >> 1, seat >> 1, tier), party = hash(row / 5 | 0, seat >> 2, tier + 9)
      const want = base[stand] + (side.cheer ? 0.25 : 0) - 0.05 * (tier - 1) - (code ? 0 : 0.2) + 0.42 * group + 0.24 * party + 0.44 * rnd()
      list.push({ p, f: [x - p[0], y - p[1]], line, place: i, row, tone: kinds[i], want, parts: [stand], chair: CHAIRS[kinds[i]].set, ...side })
    }
  }
  return list.sort((a, b) => b.want - a.want)
}

const { south, fourth, north, seat_y: seatBack } = R.benches, SEAT = 0.36, LIFT = 0.09, { y: tech } = R.pitch_side.tech
function pitchside(home, visitors) {
  const list = [], put = (...a) => list.push(person(...a)), white = 0xd9dbda, black = 0x15161a, dark = i => [0x1b1d22, 0x23262d, 0x15161a, 0x2a2f3d][i % 4]
  for (const [k, bench] of [south, north].entries()) benchSeats(bench).flatMap(half => half.seats).forEach((x, i) => { if (hash(i, k, 3) < 0.7) put(i % 2 ? 'jersey-lean' : 'down-pocket', x, seatBack + SEAT, [0, 1], i % 3 ? dark(i) : k ? home : visitors, black, black, LIFT) })
  for (const x of benchSeats(fourth)[0].seats.slice(1, 3)) put('jersey-lean', x, seatBack + SEAT, [0, 1], black, black, black, LIFT)
  put('stand', 11.6, tech - 1.4, [0, 1], black, black, black); put('stand-hoodie-down', -12.4, tech - 1.6, [0, 1], black, black, black)
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) put(i % 2 ? 'run-left' : 'run-right', s * (34 + i * 3 + 1.4 * hash(i, s, 16)), -37.4 - hash(i, s, 17), [i % 2 ? s : -s, 0.2], i % 2 ? (s > 0 ? home : visitors) : dark(i), s > 0 ? white : visitors, black)
  return list
}

export const crowd = () => ({ seats: seats(), pitchside, dyed: 60, chair: { eye: -SITTER.ahead, shine: 0.8, colour: ({ tone }) => CHAIRS[tone].base, second: ({ tone }) => CHAIRS[tone].second, sets: chairSets() } })
