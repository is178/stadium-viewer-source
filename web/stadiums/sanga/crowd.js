import { CHAIRS, chairSets, setOf } from './chair.js'
import { stadium } from './geometry.js'
import { benches } from './rows.js'
import { flag } from '../../src/detail/flags.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { pressLine } from '../../src/detail/press.js'
import { person } from '../../src/detail/people.js'
import { hash, random } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'

const EYE = -0.28, both = [-1, 1]
const base = { north: 0.66, south: 0.5, back: 0.62, main: 0.56, balcony: 0.4, corner: 0.36 }, upper = 0.24
const cheering = {
  ホーム指定席: { team: 'home', fans: 0.7, cheer: true }, ホーム上層指定席: { team: 'home', fans: 0.45 },
  ビジター指定席: { team: 'away', fans: 0.7, cheer: true }, 南サイドホーム上層自由席: { team: 'home', fans: 0.4 }
}
const sides = new Map(stadium.ticket_areas.items.flatMap(({ name, blocks }) => cheering[name] ? blocks.map(code => [code, cheering[name]]) : []))

function seats() {
  const list = []
  for (const bench of benches) {
    const { block, seatless, row = 0, line, count, kinds, middle, at, way } = bench
    const area = seatless ? 'empty' : block.stand, long = area === 'main' || area === 'back', side = sides.get(block?.code)
    const near = seatless ? -9 : base[area] - (block.tier === 2 ? upper : 0) - (block.tier === 1 && !side ? 0.012 : 0.006) * row + (side?.cheer ? 0.05 : 0)
    for (let i = 0; i < count; i++) {
      const u = middle(i), rnd = random(list.length * 7 + 1), seat = Math.round(u * 2), group = hash(row >> 1, seat >> 1, line >> 7), party = hash(row / 5 | 0, seat >> 2, line >> 8)
      const want = near - (kinds[i] === 'seat_yellow' ? 0.12 : 0) - (long ? 0.005 * Math.max(0, Math.abs(u) - 12) : 0) + 0.42 * group + 0.24 * party + 0.44 * rnd()
      list.push({ p: at(u, EYE, 0), f: way, line, place: i, number: bench.seatNo(i), row, tone: kinds[i], want, parts: [area], chair: setOf(bench, i), ...side })
    }
  }
  return list.sort((a, b) => b.want - a.want)
}

const { bench: dugout, ground: { turf }, boards: { ends } } = stadium.shell.rooms
const photographers = both.flatMap(k => Array.from({ length: 14 }, (_, i) => {
  const [low, high] = ends.y, x = k * (ends.x + 1 + 0.5 * hash(i, k, 4)), y = i < 9 ? 9 + (high - 10) * (i + .2 + .6 * hash(i, k, 5)) / 9 * 0.9 : low + 1 + (i - 9 + .32 + .36 * hash(i, k, 6)) * 1.2, a = -0.6 * y / 30 + (hash(i, k, 8) - 0.5) * 0.4
  return { x, y, f: [-k * Math.cos(a), Math.sin(a)] }
}))

function pitchside(home, away) {
  const list = [], put = (...a) => list.push(person(...a)), white = 0xd9dbda, black = 0x15161a, dark = i => [0x1b1d22, 0x23262d, 0x15161a, 0x2a2f3d][i % 4]
  for (const k of both) {
    const team = k > 0 ? home : away, touch = turf[0][1]
    for (const [j, { y, from, count }] of dugout.rows.entries()) for (let i = 0; i < count; i++) if (hash(i, j, k + 5) > 0.3) put(i % 2 ? 'jersey-lean' : 'down-pocket', k * (from - i * dugout.step), 0.1 - y, [0, 1], hash(i, j, k + 9) < 0.45 ? dark(i) : team, black, black, 0.02)
    put(k > 0 ? 'stand' : 'stand-hoodie-down', k * 8.6, touch - 1.3, [0, 1], black, black, black)
    for (let i = 0; i < 5; i++) put(i % 2 ? 'run-left' : 'run-right', k * (27 + i * 3 + 1.4 * hash(i, k, 16)), touch - 1.2 - hash(i, k, 17), [i % 2 ? k : -k, 0.2], i % 2 ? (k > 0 ? home : 0xbdcf45) : dark(i), k > 0 ? white : black, black)
  }
  for (const x of [0.9, 1.45].map(v => dugout.hut.x[0] + v)) put('jersey-lean', x, 0.5 - dugout.hut.y[1], [0, 1], black, black, black, 0.04)
  return list
}

const AWAY = 0xff0000, [purple, deep, magenta, white] = [0x5a2482, 0x2b1a4a, 0x9c2a78, 0xe4e4e0].map(hex => albedo(hex))
export function supporterFlags() {
  const mesh = new Mesher(), rows = Map.groupBy(benches.filter(({ block, row }) => sides.get(block?.code)?.cheer && row > 1 && row < 11), ({ block }) => sides.get(block.code).team)
  let id = 0
  for (const [team, count] of [['home', 20], ['away', 6]]) for (let i = 0; i < count; i++) {
    const h = k => hash(i, k, team.length), list = rows.get(team), { count: chairs, middle, at, way } = list[(i + h(1)) / count * list.length | 0]
    flag(mesh, { from: at(middle(h(2) * chairs | 0), 0, 1.7), along: [-way[1], way[0]], front: way, colour: team === 'away' ? h(6) > 0.6 ? white : AWAY : [purple, purple, deep, magenta, white][h(6) * 5 | 0], id: 10 * ++id, h }, KIND.flag)
  }
  return mesh
}

export const crowd = () => ({ seats: seats(), pitchside, press: pressLine(photographers, i => i % 5 === 2 ? 0xc9b51e : 0x23262d, .004), dyed: 34, chair: { numbered: true, eye: EYE, shine: 1, colour: ({ tone }, rear, { time = 'day' }) => CHAIRS[tone][rear && time === 'day' ? 'shaded' : 'base'], second: ({ tone }) => CHAIRS[tone].cloth, sets: chairSets() } })
