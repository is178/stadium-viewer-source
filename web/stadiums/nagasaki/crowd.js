import { benches, colours } from './rows.js'
import { chairSet, COLOUR, BLACK, PALE } from '../../src/detail/chair-maker.js'
import { farChairs } from '../../src/detail/far-chairs.js'
import { flag } from '../../src/detail/flags.js'
import { KIND } from '../../src/detail/mesh.js'
import { person } from '../../src/detail/people.js'
import { hash } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'

const eye = -0.28
const paint = Object.fromEntries(Object.entries(colours).map(([k, v]) => [k, albedo(v, 0.82)]))

function shell(make, open) {
  make.shell([[-0.39, 0.36, 0.187, 0.53], [-0.42, 0.49, 0.206, 0.7], [-0.47, 0.68, 0.215, 0.86], [-0.49, 0.76, 0.207, 1], [-0.5, 0.79, 0.174, 1.2]], { thick: 0.02, hollow: 0.024, shade: 0.94 })
  const pad = open
    ? [[-0.017, 0.38, 0.192, 1], [-0.06, 0.415, 0.205, 1], [-0.34, 0.405, 0.204, 0.68], [-0.398, 0.42, 0.19, 0.58]]
    : [[-0.31, 0.33, 0.182, 0.52], [-0.292, 0.48, 0.201, 0.65], [-0.307, 0.65, 0.2, 0.84], [-0.33, 0.69, 0.18, 1]]
  make.shell(pad, { thick: 0.038, hollow: 0.012 })
  make.box([0, -0.335, 0.29], [0.25, 0.033, 0.034], BLACK, 0.63)
  make.box([0, -0.335, 0.145], [0.024, 0.032, 0.145], BLACK, 0.62)
  if (!make.fine) return
  for (const s of [-1, 1]) make.leg([s * 0.21, -0.32, 0.28], [s * 0.21, -0.42, 0.48], 0.025, BLACK, 0.82)
  make.box([0, -0.501, 0.75], [0.035, 0.005, 0.014], PALE, 0.9)
  make.box([0, -0.49, 0.67], [0.07, 0.018, 0.027], BLACK, 0.75)
  make.box([-0.217, -0.42, 0.49], [0.019, 0.054, 0.018], COLOUR, 0.74)
}

const sheets = [
  { from: [0.11, 0.36], to: [0.22, 0.79], half: [0.19, 0.21], round: 0.16 },
  { from: [0.03, 0.33], to: [0.05, 0.68], half: [0.19, 0.2], round: 0.18, tone: 0.8 }
]
export const chairs = () => farChairs(benches, Object.fromEntries(Object.entries(paint).map(([k, colour]) => [k, { colour, sheets }])), { gap: 0.81 })

function pitchside(home, away) {
  const people = [], dark = 0x202a3b
  for (const s of [-1, 1]) {
    const shirt = s > 0 ? home : away
    people.push(person('stand', s * 9, -36.6, [0, 1], dark, dark, dark))
    for (let i = 0; i < 18; i++) if (hash(s, i, 8) < 0.8) people.push(person(i % 2 ? 'jersey-lean' : 'down-pocket', s * (4.72 + i * 0.63), -39.02, [0, 1], i < 4 ? dark : shirt, dark, dark))
    for (let i = 0; i < 4; i++) people.push(person(i % 2 ? 'run-left' : 'run-right', s * (31 + i * 4), -36.7, [s, 0], shirt, dark, dark))
  }
  return people
}

export function crowd(flags) {
  const seats = []
  let id = 0
  for (const { block, row, at, middle, line, count, way, kinds } of benches) {
    const home = block.stand === 'north', away = block.stand === 'south' && (+block.code <= 120 || +block.code >= 317 && +block.code <= 320)
    const cheer = (home || away) && block.tier === 1
    for (let i = 0; i < count; i++) {
      const h = k => hash(line + 1, i + 1, k)
      const want = (cheer ? 0.19 : home ? 0.11 : 0) + 0.44 * h(1) + 0.53 * hash(line, i >> 2, 7) - row * 0.006
      seats.push({ p: at(middle(i), eye, 0), f: way, line, place: i, row, tone: kinds[i], parts: [block.stand], want, team: away ? 'away' : 'home', fans: cheer ? 0.95 : home ? 0.85 : 0.53, cheer })
      if (flags && cheer && row > 3 && row < 16 && h(12) < 0.013) {
        const colour = away ? 0xff0000 : albedo([0x007bc8, 0x1253a1, 0xf68527, 0xfaf9f3][h(6) * 4 | 0])
        flag(flags, { from: at(middle(i), 0, 1.6), front: way, along: [-way[1], way[0]], colour, id: ++id * 10, h }, KIND.flag)
      }
    }
  }
  const chair = { eye, shine: 0.47, models: chairSet(shell), colour: ({ tone }) => paint[tone] }
  return { seats: seats.sort((a, b) => b.want - a.want), chair, pitchside, dyed: 460 }
}
