import { CHAIRS, chairSets } from './chair.js'
import { d, eyeHeight, stadium } from './geometry.js'
import { benches } from './rows.js'
import { flag } from '../../src/detail/flags.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { person } from '../../src/detail/people.js'
import { hash, random } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'

const EYE = -0.28, base = { south: 0.75, north: 0.5, back: 0.5, main: 0.45, corner: 0.4 }, buffer = '152'
const cheering = { 'サポーターシート（指定席）': 'home', 'サポーターシート（自由席）': 'home', ビジターシート: 'away' }
const sides = new Map(stadium.ticket_areas.items.flatMap(({ name, blocks }) => cheering[name] ? blocks.map(code => [code, { team: cheering[name], fans: 0.95, cheer: true }]) : []))

function seats() {
  const list = []
  for (const { block, row, line, count, kinds, middle, at, way } of benches) {
    const { code, stand, tier } = block, side = sides.get(code), empty = code === buffer, lift = eyeHeight(code, row) - d.eye_height_seated
    for (let i = 0; i < count; i++) {
      const u = middle(i), rnd = random(list.length * 7 + 1), seat = Math.round(u * 2), group = hash(row >> 1, seat >> 1, line >> 7), party = hash(row / 5 | 0, seat >> 2, line >> 8)
      const want = base[stand] + (tier === 3 ? -0.12 : 0) - 0.006 * Math.min(row, 48) + 0.42 * group + 0.24 * party + 0.44 * rnd() - (empty ? 9 : 0)
      list.push({ p: at(u, EYE, lift), f: way, line, place: i, row, tone: kinds[i], want, parts: [empty ? 'empty' : stand], chair: CHAIRS[kinds[i]]?.set ?? 0, ...side })
    }
  }
  return list.sort((a, b) => b.want - a.want)
}

const { bench, boards } = stadium.shell.rooms
function pitchside(home, away) {
  const list = [], put = (...a) => list.push(person(...a)), white = 0xd9dbda, black = 0x15161a, dark = i => [0x1b1d22, 0x23262d, 0x15161a, 0x2a2f3d][i % 4]
  for (const s of [-1, 1]) for (const [k, [y, floor]] of bench.rows.entries()) {
    const [from, to] = bench.x.map(x => s * x).sort((a, b) => a - b), count = Math.round((to - from - 1.2) / bench.seat_step)
    for (let i = 0; i <= count; i++) if (hash(i, k, s + 5) < 0.42) put(i % 2 ? 'jersey-lean' : 'down-pocket', from + 0.6 + (to - from - 1.2) * i / count, y - EYE, [0, 1], hash(i, k, s + 9) < 0.45 ? dark(i) : s < 0 ? home : away, black, black, floor + 0.04)
  }
  for (const x of [6, 7.1]) put('jersey-lean', x, 0.45 - bench.hut.y[1] - EYE, [0, 1], black, black, black, 0.04)
  put('stand', 9.5, -36.4, [0, 1], black, black, black); put('stand-hoodie-down', -10.6, -36.4, [0, 1], black, black, black)
  for (const s of [-1, 1]) {
    const [x, ...ends] = s < 0 ? boards.south : boards.north
    for (let i = 0; i < 22; i++) { const y = (i < 13 ? 8 : -25) + (i % 13) * 1.35 + (hash(i, s, 11) - 0.5), a = (hash(i, s, 8) - 0.5) * 1.2; if (y > ends[0] + 1 && y < ends[1] - 1) put(['hoodie-back', 'jersey-lean', 'down-pocket', 'fur-lean-shoulder'][hash(i, s, 9) * 4 | 0], x + s * (1 + 0.5 * hash(i, s, 12)), y, [-s * Math.cos(a), Math.sin(a)], hash(i, s, 5) < 0.3 ? 0xc9b51e : dark(i), black, black, -0.25) }
    for (let i = 0; i < 5; i++) put(i % 2 ? 'run-left' : 'run-right', s * (34 + i * 3 + 1.4 * hash(i, s, 16)), -36.2 - hash(i, s, 17), [i % 2 ? s : -s, 0.2], i % 2 ? (s > 0 ? away : home) : dark(i), s > 0 ? white : black, black)
  }
  return list
}

const AWAY = 0xff0000, [purple, navy, white] = [0x5b2f91, 0x1d2140, 0xe4e4e0].map(hex => albedo(hex))
export function supporterFlags() {
  const mesh = new Mesher(), rows = Map.groupBy(benches.filter(({ block, row }) => sides.get(block.code)?.cheer && row > 8 && row < 24), ({ block }) => sides.get(block.code).team)
  let id = 0
  for (const [team, count] of [['home', 18], ['away', 6]]) for (let i = 0; i < count; i++) {
    const h = k => hash(i, k, team.length), list = rows.get(team), { count: chairs, middle, at, way } = list[(i + h(1)) / count * list.length | 0]
    flag(mesh, { from: at(middle(h(2) * chairs | 0), 0, 1.7), along: [-way[1], way[0]], front: way, colour: team === 'away' ? h(6) > 0.6 ? white : AWAY : [purple, purple, navy, white][h(6) * 4 | 0], id: 10 * ++id, h }, KIND.flag)
  }
  return mesh
}

export const crowd = () => ({ seats: seats(), pitchside, dyed: 100, chair: { eye: EYE, shine: 1, colour: ({ tone }) => CHAIRS[tone]?.base ?? 0, second: ({ tone }) => CHAIRS[tone]?.cloth ?? 0, sets: chairSets() } })
