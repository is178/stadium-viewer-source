import { CHAIRS, chairSets, FOOT_AT, setOf } from './chair.js'
import { stadium } from './geometry.js'
import { mr } from './roof.js'
import { benches } from './rows.js'
import { kit, sideOf } from './support.js'
import { flag } from '../../src/detail/flags.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { person } from '../../src/detail/people.js'
import { hash, random } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'

const covered = ([x, y]) => x > mr.scaffold.x[0] - 0.3 && x < mr.scaffold.x[1] + 0.3 && y > mr.scaffold.y[0] - 0.3 && y < mr.scaffold.y[1] + 0.3
const base = { ss: 0.45, mr: 0.45, visitor: 0.4, back: 0.6, sunrise: 0.55, corner: 0.6, terrace: 1.3, away: 1 }
function seats() {
  const list = []
  for (const { block, row, line, count, order, number, kinds, middle, at, way, upright } of benches) for (let i = 0; i < count; i++) {
    const u = middle(i), rnd = random(list.length * 7 + 1), seat = Math.round(u * 2), group = hash(row >> 1, seat >> 1, line >> 7), party = hash(row / 5 | 0, seat >> 2, line >> 8), { name } = block.deck
    const p = at(u, FOOT_AT, 0)
    list.push({ p, f: way, line, place: i, row, number: upright ? 0 : number(i), tone: kinds[i], want: base[name] - 0.006 * row + 0.42 * group + 0.24 * party + 0.44 * rnd() - 9 * covered(p), parts: [name], chair: setOf(kinds[i], order(i)), ...sideOf(block), ...upright && { upright } })
  }
  return list.sort((a, b) => b.want - a.want)
}

const { bench, boards } = stadium.shell.rooms, { flags: poles } = stadium.shell.roof.home
function pitchside(home, away) {
  const list = [], put = (...a) => list.push(person(...a)), white = 0xd9dbda, black = 0x15161a, dark = i => [0x1b1d22, 0x23262d, 0x15161a, 0x2a2f3d][i % 4]
  for (const [side, colour] of [['home', home], ['away', away]]) {
    const [from, to] = bench[side], n = side === 'home' ? 5 : 9
    for (let i = 0; i < bench.seats; i++) if (hash(i, n, 3) < 0.85) put(i % 2 ? 'jersey-lean' : 'down-pocket', from + (to - from) * (i + 0.5) / bench.seats, bench.seat_y - FOOT_AT, [0, 1], hash(i, n, 9) < 0.55 ? dark(i) : colour, black, black)
  }
  for (const t of [0.3, 0.7]) put('jersey-lean', bench.fourth.x[0] + (bench.fourth.x[1] - bench.fourth.x[0]) * t, bench.fourth.y[0] + 0.3, [0, 1], black, black, black)
  put('stand', 9.5, -36.4, [0, 1], black, black, black); put('stand-hoodie-down', -10.6, -36.4, [0, 1], black, black, black)
  for (const s of [-1, 1]) {
    const { x, y: ends } = s < 0 ? boards.home : boards.away
    for (let i = 0; i < 16; i++) { const y = (i < 9 ? 7 : -19) + (i < 9 ? i : i - 9) * 1.5 + (hash(i, s, 11) - 0.5), a = (hash(i, s, 8) - 0.5) * 1.2; if (y < ends[0] && y > ends[1]) put(['hoodie-back', 'jersey-lean', 'down-pocket', 'fur-lean-shoulder'][hash(i, s, 9) * 4 | 0], x + s * (0.75 + 0.3 * hash(i, s, 12)), y, [-s * Math.cos(a), Math.sin(a)], hash(i, s, 5) < 0.35 ? 0x2f77b5 : dark(i), black, black) }
    for (let i = 0; i < 5; i++) put(i % 2 ? 'run-left' : 'run-right', s * (34 + i * 3 + 1.4 * hash(i, s, 16)), -36.2 - hash(i, s, 17), [i % 2 ? s : -s, 0.2], i % 2 ? (s > 0 ? away : home) : dark(i), s > 0 ? white : black, black)
  }
  return list
}

const AWAY = 0xff0000, [yellow, black, white] = [0xe6d024, 0x17181a, 0xe4e4e0].map(hex => albedo(hex, 1.3))
const patterns = {
  home: [() => yellow, () => yellow, (j, k) => k ? yellow : black, (j, k) => (j >> 1) + k & 1 ? black : yellow, (j, k) => j > 1 && j < 5 && k === 1 ? yellow : black, j => j > 1 && j < 5 ? black : yellow],
  away: [() => AWAY, (j, k) => k === 1 ? white : AWAY, (j, k) => j > 1 && j < 5 && k === 1 ? AWAY : white]
}
export function supporterFlags() {
  const mesh = new Mesher(), dye = pick => ({ beam: (...a) => mesh.beam(...a), quad: (a, b, c, e, id, kind, [u, v]) => mesh.quad(a, b, c, e, pick(Math.round((u - id) * 7), Math.round(v * 3)), kind, Array(4).fill([id + 0.5, 0.5]).flat()) })
  let id = 0
  for (const [team, count, wanted] of [['home', 7, ({ block, row }) => block.deck.name === 'terrace' && row > 2 && row < 8], ['home', 9, ({ block, row }) => block.deck.name === 'sunrise' && row < 6], ['away', 7, ({ block, row }) => block.deck.name === 'away' && row > 2]]) {
    const list = benches.filter(wanted).sort((a, b) => a.at(a.middle(0), 0, 0)[1] - b.at(b.middle(0), 0, 0)[1])
    for (let i = 0; i < count; i++) {
      const own = 10 * ++id, h = k => hash(i + 40 * count, k, team.length), { count: places, middle, at, way } = list[(i + h(1)) / count * list.length | 0]
      flag(dye(patterns[team][h(6) * patterns[team].length | 0]), { from: at(middle(h(2) * places | 0), 0, 1.7), along: [-way[1], way[0]], front: way, colour: own, id: own, h }, KIND.flag)
    }
  }
  for (const [i, y] of poles.y.slice(0, 4).entries()) {
    const own = 10 * ++id, at = (t, v) => [poles.x + 0.22 * t * Math.sin(t * 6 + i * 2), y + 0.05 + 1.8 * t, poles.top - 1.45 + 1.3 * v - (0.25 + 0.1 * i) * t * t - 0.08 * Math.sin(t * 5 + i)]
    for (let j = 0; j < 6; j++) mesh.quad(at(j / 6, 0), at((j + 1) / 6, 0), at((j + 1) / 6, 1), at(j / 6, 1), i === 2 ? white : yellow, KIND.flag, Array(4).fill([own + 0.5, 0.5]).flat())
  }
  return mesh
}

export const crowd = () => ({ seats: seats(), pitchside, dyed: 80, chair: { numbered: true, eye: FOOT_AT, shine: 0.6, colour: ({ tone }) => CHAIRS[tone].base, second: ({ tone }) => CHAIRS[tone].cloth, sets: chairSets() } })
