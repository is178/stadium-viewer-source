import { chairModel, PADDED, PLAIN } from './chair.js'
import { ring, stadium, visitors } from './geometry.js'
import { benches } from './rows.js'
import { albedo } from '../../src/detail/shade.js'
import { person } from '../../src/detail/people.js'
import { hash, random } from '../../src/detail/random.js'

const seen = { deep: 0x5273b8, blue: 0x7b9fc1, green: 0x6fb496, pale: 0xabc5cd, padded: 0x8f88c4, upper: 0xbcc4ab, letter: 0x4b8264, table: 0xbcc4ab }, frame = albedo(0xa5b9b9)
export const TONES = Object.fromEntries(Object.entries(seen).map(([kind, hex]) => [kind, albedo(hex)]))
export const CLOTHS = { frame: [16, 8, 0].map(k => (((frame >> k & 255) / 255) ** 2.2).toFixed(4)).join(', ') }

const EYE = -0.28
function seats() {
  const list = [], base = { lower: 0.55, upper: 0.3 }
  for (const { deck, row, s, z, line, count, kinds, middle } of benches) {
    const [stand, level] = deck.split('_'), end = stand === 'north' || stand === 'south'
    for (let i = 0; i < count; i++) {
      const b = middle(i), p = ring(b, s + EYE), q = ring(b, s + EYE - 1), rnd = random(list.length * 7 + 1), seat = Math.round(b * 2.4), away = stand === 'south' && b > visitors[0], aside = end ? Math.min(1, Math.abs(p.y) / 60) : Math.min(1, Math.abs(p.x) / 80)
      const group = hash(row >> 1, seat >> 1, line >> 9), party = hash(row / 5 | 0, seat >> 2, line >> 10), want = base[level] + (end ? 0.35 : 0) - 0.006 * row - 0.22 * aside * aside + 0.42 * group + 0.24 * party + 0.44 * rnd()
      const padded = kinds[i] === 'padded'
      list.push({ p: [p.x, p.y, z], f: [q.x - p.x, q.y - p.y], line, place: i, row, tone: kinds[i], want, parts: [level], ...padded && { chair: PADDED }, ...end && { team: away ? 'away' : 'home', fans: 0.95, cheer: row < 33 } })
    }
  }
  return list.sort((a, b) => b.want - a.want)
}

function pitchside(home, away) {
  const list = [], put = (...a) => list.push(person(...a)), white = 0xd9dbda, black = 0x15161a, dark = i => [0x1b1d22, 0x23262d, 0x15161a, 0x2a2f3d][i % 4], { bench, boards } = stadium.ground
  for (const [k, { pit: [a, b], seats }] of bench.items.entries()) for (let i = 0; i < seats; i++) if (hash(i, k, 3) < 0.62) put(i % 2 ? 'jersey-lean' : 'down-pocket', a + 0.35 + (b - a - 0.7) * (i + 0.5) / seats, bench.seat_y + 0.28, [0, 1], k === 1 ? dark(i) : i % 3 ? (k ? away : home) : black, black, black, bench.floor)
  put('stand', 9.5, -39.4, [0, 1], black, black, black); put('stand-hoodie-down', -10.6, -39.4, [0, 1], black, black, black)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 22; i++) { const y = (i < 13 ? 10 : -28) + (i % 13) * 1.35 + (hash(i, s, 11) - 0.5), a = (hash(i, s, 8) - 0.5) * 1.2; put(['hoodie-back', 'jersey-lean', 'down-pocket', 'fur-lean-shoulder'][hash(i, s, 9) * 4 | 0], s * (boards.goal.x + 1.3 + 0.9 * hash(i, s, 12)), y, [-s * Math.cos(a), Math.sin(a)], hash(i, s, 5) < 0.3 ? 0x8f9a2c : dark(i), black, black, -0.45) }
    for (let i = 0; i < 5; i++) put(i % 2 ? 'run-left' : 'run-right', s * (38 + i * 3 + 1.4 * hash(i, s, 16)), -37.6 - 1 * hash(i, s, 17), [i % 2 ? s : -s, 0.2], i % 2 ? (s > 0 ? home : away) : 0xb9c43a, s > 0 ? white : away, black)
  }
  return list
}

export const crowd = () => ({
  seats: seats(), pitchside, dyed: 110,
  chair: { eye: EYE, colour: ({ tone }) => tone === 'padded' ? frame : TONES[tone], second: ({ tone }) => TONES[tone], sets: [PLAIN, PADDED].map(kind => Object.fromEntries([['open', true], ['folded', false]].map(([name, isOpen]) => [name, [chairModel(kind, isOpen, true), chairModel(kind, isOpen, false)]]))) }
})
