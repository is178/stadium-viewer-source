import { CHAIRS, chairSets, setOf } from './chair.js'
import { stadium } from './geometry.js'
import { benches } from './rows.js'
import { flag } from '../../src/detail/flags.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { person } from '../../src/detail/people.js'
import { hash, random } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'

const EYE = -0.28, base = { main: 0.5, back: 0.55, north: 0.55, south: 0.75, corner: 0.35 }
const sides = { ホームサポーターズシート: { team: 'home', fans: 0.95, cheer: true }, ホームサポーターズシートコーナー: { team: 'home', fans: 0.9 }, ホームゴール裏北: { team: 'home', fans: 0.85 }, ビジター専用シート: { team: 'away', fans: 0.95, cheer: true } }
const sideOf = new Map(stadium.ticket_areas.items.flatMap(({ name, blocks }) => blocks.map(code => [code, sides[name] ?? {}])))

function seats() {
  const list = []
  for (const { block, row, line, count, kinds, seatNo, middle, at } of benches) {
    const guest = kinds[0] === 'executive', side = block ? sideOf.get(block.code) ?? { late: true } : guest ? {} : { parts: ['empty'] }, stand = guest ? 'main' : block?.corner ? 'corner' : block?.stand
    for (let i = 0; i < count; i++) {
      const u = middle(i), p = at(u, EYE, 0), q = at(u, EYE - 1, 0), rnd = random(list.length * 7 + 1), group = hash(row >> 1, i >> 1, line >> 1), party = hash(row / 5 | 0, i >> 2, line >> 5)
      const { late, ...rest } = side, want = (base[stand] ?? 0) + (block?.tier === 2 ? -0.15 : 0) - 0.006 * row + 0.42 * group + 0.24 * party + 0.44 * rnd() - (late ? 2 : 0)
      list.push({ p, f: [q[0] - p[0], q[1] - p[1]], line, place: i, number: seatNo(i), row, tone: kinds[i], want, parts: [stand], chair: setOf(kinds[i], i, count), ...rest })
    }
  }
  return list.sort((a, b) => b.want - a.want)
}

const SEAT = 0.91
const { bench, boards } = stadium.shell.rooms
function pitchside(home, away) {
  const list = [], put = (...a) => list.push(person(...a)), white = 0xd9dbda, black = 0x15161a, dark = i => [0x1b1d22, 0x23262d, 0x15161a, 0x2a2f3d][i % 4], [back] = bench.y
  for (const [k, [from, to, bays]] of bench.long.entries()) for (let i = 0; i < bays * 2; i++) if (hash(i, k, 3) < 0.66) put(i % 2 ? 'jersey-lean' : 'down-pocket', from + (to - from) * (i + 0.5) / (bays * 2), back + SEAT, [0, 1], i % 3 ? dark(i) : k ? away : home, black, black)
  for (const x of [-2.4, -3.1]) put('jersey-lean', x, back + SEAT, [0, 1], black, black, black)
  put('stand', 8.4, -40.6, [0, 1], black, black, black); put('stand-hoodie-down', -9.4, -40.6, [0, 1], black, black, black)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 22; i++) { const y = (i < 13 ? 8 : -25) + (i % 13) * 1.35 + (hash(i, s, 11) - 0.5), a = (hash(i, s, 8) - 0.5) * 1.2; put(['hoodie-back', 'jersey-lean', 'down-pocket', 'fur-lean-shoulder'][hash(i, s, 9) * 4 | 0], s * (boards.goal.x + 1.1 + 0.9 * hash(i, s, 12)), y, [-s * Math.cos(a), Math.sin(a)], hash(i, s, 5) < 0.3 ? 0xc9b51e : dark(i), black, black, -0.1) }
    for (let i = 0; i < 5; i++) put(i % 2 ? 'run-left' : 'run-right', s * (34 + i * 3 + 1.4 * hash(i, s, 16)), -36.2 - hash(i, s, 17), [i % 2 ? s : -s, 0.2], i % 2 ? (s > 0 ? away : home) : dark(i), s > 0 ? white : 0x1d2140, black)
  }
  return list
}

const AWAY = 0xff0000, [red, navy, white] = [0xa3182f, 0x1d2140, 0xe4e4e0].map(hex => albedo(hex))
export function supporterFlags() {
  const mesh = new Mesher(), rows = Map.groupBy(benches.filter(({ block, row }) => block?.tier === 1 && row > 2 && row < 16 && sideOf.get(block.code)?.cheer), ({ block }) => sideOf.get(block.code).team)
  let id = 0
  for (const [team, count] of [['home', 18], ['away', 6]]) for (let i = 0; i < count; i++) {
    const h = k => hash(i, k, team.length), list = rows.get(team), { count: chairs, middle, at } = list[(i + h(1)) / count * list.length | 0], u = middle(h(2) * chairs | 0), [x, y, z] = at(u, 0, 1.7), [x1, y1] = at(u, -1, 0), front = [x1 - x, y1 - y]
    flag(mesh, { from: [x, y, z], along: [-front[1], front[0]], front, colour: team === 'away' ? h(6) > 0.6 ? white : AWAY : [red, red, navy, white][h(6) * 4 | 0], id: 10 * ++id, h }, KIND.flag)
  }
  return mesh
}

export const crowd = () => ({ seats: seats(), pitchside, dyed: 100, chair: { numbered: true, digitSpan: 4.1, eye: EYE, shine: 0.3, colour: ({ tone }) => CHAIRS[tone].base, second: ({ tone }) => CHAIRS[tone].second, sets: chairSets() } })
