import { CHAIRS, chairSets, colour, EYE, second } from './chair.js'
import { d, eyeHeight, stadium } from './geometry.js'
import { benches } from './rows.js'
import { kit, sides } from './support.js'
import { flag } from '../../src/detail/flags.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { pressLine } from '../../src/detail/press.js'
import { person } from '../../src/detail/people.js'
import { hash, random } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'

function seats() {
  const list = []
  for (const { block, deck, row, line, count, kinds, seatNo, middle, at, way } of benches) {
    const team = sides.get(block?.code), lift = eyeHeight(block?.code, row) - d.eye_height_seated
    const near = (deck.tier === 3 ? -.15 : deck.tier === 2 && deck.name !== 'north_middle' ? -.3 : .06) - .005 * row
    const support = team === 'home' ? .36 : team === 'away' ? .23 : 0
    for (let i = 0; i < count; i++) {
      const u = middle(i), seat = Math.round(u * 2)
      const group = hash(row >> 1, seat >> 1, line >> 7), party = hash(row / 5 | 0, seat >> 2, line >> 8)
      const want = block ? near + support + .4 * group + .24 * party + .43 * random(list.length * 7 + 1)() : -2
      const tone = kinds[i], model = CHAIRS[tone], chair = model ? (i === count-1 ? model.end : model.set) : 0
      list.push({ p: at(u, EYE, lift), f: way, line, place: i, number: chair ? seatNo(i) : 0, row, tone, want, parts: [block?.stand ?? 'reserved'], chair, team, fans: .96, cheer: !!team && deck.tier !== 3 || team === 'away' })
    }
  }
  return list.sort((a, b) => b.want - a.want)
}

const { bench, ground, led } = stadium.shell.rooms
const photographers = [-1, 1].flatMap(k => [-1, 1].flatMap(side => Array.from({ length: 7 }, (_, i) => {
  const x = k * (ground.apronX + led.leg + 1.2 + hash(i, side, k) * .63), y = side * (8.2 + i * 2.1 + hash(side, k, i))
  const a = -.6 * y / 22 + (hash(k, i, side) - .5) * .28
  return { x, y, f: [-k * Math.cos(a), Math.sin(a)] }
})))

function pitchside(home, away) {
  const list = [], black = kit.shorts
  for (const k of [-1, 1]) {
    const team = k > 0 ? home : away
    for (const [j, [n, s, z]] of bench.rows.entries()) for (let i = 0; i < n; i++) {
      if (hash(i, j, k) < .31) continue
      const x = k * (bench.first + (i + j/2) * bench.seatPitch)
      list.push(person(i%2 ? 'jersey-lean' : 'down-pocket', x, -s+.28, [0,1], i%3 ? team : black, black, black, z))
    }
    list.push(person('stand-hoodie-down', k * 9, -38.9, [0,1], black, black, black))
    for (let i = 0; i < 5; i++) list.push(person(i%2 ? 'run-left' : 'run-right', k*(20+i*3.1), -37.8-hash(i,k,3), [i%2 ? k : -k,0], i%2 ? team : 0xbdcf45, black, team))
  }
  return list
}

const AWAY = 0xff0000, [blue, black, white] = [kit.home, kit.shorts, 0xe4e4e0].map(hex => albedo(hex))
export function supporterFlags() {
  const mesh = new Mesher()
  let id = 0
  for (const [team, count] of [['home', 18], ['away', 6]]) {
    const list = benches.filter(({ block, row }) => sides.get(block?.code) === team && row > 6 && row < 23 && (team === 'away' || block.tier === 1))
    for (let i = 0; i < count; i++) {
      const h = k => hash(i, k, team.length), { count: chairs, middle, at, way } = list[(i + h(1)) / count * list.length | 0]
      flag(mesh, { from: at(middle(h(2) * chairs | 0), 0, 1.7), along: [-way[1], way[0]], front: way, colour: team === 'away' ? AWAY : [blue, blue, black, white][h(6) * 4 | 0], id: 10 * ++id, h }, KIND.flag)
    }
  }
  return mesh
}

export const crowd = () => ({ seats: seats(), pitchside, press: pressLine(photographers, i => i % 3 ? 0x394150 : 0xb8c25c), dyed: 86, chair: { numbered: true, eye: EYE, shine: 1.1, colour, second, sets: chairSets() } })
