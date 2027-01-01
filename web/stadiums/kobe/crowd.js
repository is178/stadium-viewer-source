import { CHAIRS, chairSets, EYE, setOf } from './chair.js'
import { d, eyeHeight, stadium } from './geometry.js'
import { benches } from './rows.js'
import { sideOf, vacant } from './support.js'
import { flag } from '../../src/detail/flags.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { pressLine } from '../../src/detail/press.js'
import { person } from '../../src/detail/people.js'
import { hash, random } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'

const base = { south: 0.8, north: 0.5, back: 0.55, main: 0.5, pitch: 0.6 }, corner = 0.42

function seats() {
  const list = []
  for (const { block, row, line, count, size, order, pitch, kinds, middle, number, at, way } of benches) {
    const { code, stand, tier } = block, side = sideOf(block), empty = vacant.has(code), deep = Math.min(48, Math.max(0, row % 100))
    for (let i = 0; i < count; i++) {
      const rnd = random(list.length * 7 + 1), seat = Math.round(middle(i) * 2), group = hash(row >> 1, seat >> 1, line >> 7), party = hash(row / 5 | 0, seat >> 2, line >> 8)
      const want = (side?.cheer ? 0.8 : base[stand] ?? corner) - (tier === 3 && stand !== 'south' ? 0.12 : 0) - 0.006 * deep + 0.42 * group + 0.24 * party + 0.44 * rnd() - (empty ? 9 : 0)
      list.push({ p: at(middle(i), EYE, eyeHeight(code, row, number(i)) - d.eye_height_seated), f: way, line, place: i, row, tone: kinds[i], want, parts: [empty ? 'empty' : stand], chair: setOf(kinds[i], order(i), size, pitch), ...side })
    }
  }
  return list.sort((a, b) => b.want - a.want)
}

const { bench, boards } = stadium.shell.rooms
const photographers = [boards.south[0], boards.north[0]].flatMap(([line, from, to], k) => Array.from({ length: 24 }, (_, i) => {
  const s = Math.sign(line), y = (i < 14 ? 7.5 : -25) + (i % 14) * 1.3 + .46 * (hash(i, k, 11) - 0.5), turn = -0.5 * y / 24 + (hash(i, k, 8) - 0.5) * 0.5
  return { x: line + s * (0.9 + 0.5 * hash(i, k, 12)), y, f: [-s * Math.cos(turn), Math.sin(turn)], on: y > from + 1 && y < to - 1 }
})).filter(({ on }) => on)

function pitchside(home, away) {
  const list = [], put = (...a) => list.push(person(...a)), white = 0xd9dbda, black = 0x15161a, dark = i => [0x1b1d22, 0x23262d, 0x15161a, 0x2a2f3d][i % 4]
  bench.x.forEach(([from, to], k) => {
    const s = Math.sign(from), team = k ? away : home, step = (to - from) / bench.seat
    for (let i = 0; i < bench.seat; i++) if (hash(i, s + 5) < 0.85) put(i % 2 ? 'jersey-lean' : 'down-pocket', from + step * (i + 0.5), -bench.seat_at - EYE, [0, 1], hash(i, s + 9) < 0.45 ? dark(i) : team, black, black, bench.step)
    put(k ? 'stand-hoodie-down' : 'stand', s * 9.8, -36.4, [0, 1], black, black, black)
    for (let i = 0; i < 5; i++) put(i % 2 ? 'run-left' : 'run-right', s * (34 + i * 3 + 1.4 * hash(i, s, 16)), -36.6 - hash(i, s, 17), [i % 2 ? s : -s, 0.2], i % 2 ? team : dark(i), k ? white : black, black)
  })
  return list
}

const AWAY = 0xff0000
export function supporterFlags(kit) {
  const mesh = new Mesher(), rows = Map.groupBy(benches.filter(({ block, row }) => sideOf(block)?.cheer && row > 2 && row < 20), ({ block }) => sideOf(block).team), [crimson, black, white] = [kit.home, 0x1d1d22, 0xe4e4e0].map(hex => albedo(hex))
  let id = 0
  for (const [team, count] of [['home', 18], ['away', 6]]) for (let i = 0; i < count; i++) {
    const h = k => hash(i, k, team.length), list = rows.get(team), { count: chairs, middle, at, way } = list[(i + h(1)) / count * list.length | 0]
    flag(mesh, { from: at(middle(h(2) * chairs | 0), 0, 1.7), along: [-way[1], way[0]], front: way, colour: team === 'away' ? h(6) > 0.6 ? white : AWAY : [crimson, crimson, black, white][h(6) * 4 | 0], id: 10 * ++id, h }, KIND.flag)
  }
  return mesh
}

export const crowd = () => ({ seats: seats(), pitchside, press: pressLine(photographers, i => hash(i, 3, 5) < .3 ? 0xc9b51e : 0x23262d), dyed: 42, chair: { eye: EYE, shine: 1, colour: ({ tone }) => CHAIRS[tone]?.base ?? 0, second: ({ tone }) => CHAIRS[tone]?.cloth ?? 0, sets: chairSets() } })
