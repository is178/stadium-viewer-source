import { chairSets, looks, setOf } from './chair.js'
import { booths, places } from './field.js'
import { person } from '../../src/detail/people.js'
import { stadium } from './geometry.js'
import { benches } from './rows.js'
import { flag } from '../../src/detail/flags.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { hash } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'

const eye = -stadium.shell.chairs.eye_forward
const end = block => block.stand === 'north' ? 'home' : block.code === 'S2' ? 'away' : null

function seats() {
  const list = []
  for (const { block, row, first, count, kinds, middle, at, way, line } of benches) {
    const team = end(block), side = team ? { team, fans: 0.94, cheer: true } : {}
    const goal = block.group === 'end'
    const start = team === 'home' ? 0.568 : team ? 0.367 : goal ? 0.23 : block.group === 'back' ? 0.532 : 0.518
    for (let i = 0; i < count; i++) {
      const u = middle(i), number = first + i, tone = kinds[i]
      const family = hash(row >> 1, number >> 1, block.start), cluster = hash(row >> 2, number >> 2, block.end)
      const centre = goal ? Math.abs(u - (team === 'away' ? 23 : 1)) / 44 : Math.abs(u) / 71
      const want = start - (goal ? 0.42 : 0.61) * centre - 0.0016 * row + 0.37 * family + 0.43 * cluster + 0.31 * hash(i, line, 87)
      list.push({ p: at(u, eye, 0), f: way, line, place: i, number, row, tone, want, parts: [block.stand], chair: setOf(block, tone), ...side })
    }
  }
  return list.sort((a, b) => b.want - a.want)
}

function pitchside(home, away) {
  const people = [], dark = 0x20232c, coat = [0x101518, 0x262d3b, 0x303b4d]
  for (const item of booths) {
    const team = item.left > 0 ? home : away
    places(item).forEach(([x, y], i) => {
      const h = n => hash(i, n, Math.round(item.left))
      if (h(1) < 0.39 || (item.referee && i === 1)) return
      const colour = item.referee || h(2) > 0.52 ? coat[i % coat.length] : team
      people.push(person(i % 2 ? 'down-pocket' : 'jersey-lean', x, y + 0.18, [0, 1], colour, dark, dark, 0.09))
    })
  }
  for (const dir of [-1, 1]) {
    const { x, south } = stadium.shell.field.behind
    const centre = dir === 1 ? x : south
    for (const sign of [-1, 1]) for (let i = 0; i < 5; i++) {
      const y = sign * (6.5 + 2.85 * i + hash(i, dir, sign))
      const colour = hash(i, sign, dir) < 0.32 ? 0xb5a440 : coat[i % coat.length]
      people.push(person(i % 2 ? 'hoodie-back' : 'down-pocket', dir * (centre + 1.4), y, [-dir, -y * 0.06], colour, dark, dark))
    }
    people.push(person('stand', dir * 12.2, -37.16, [0, 1], dark, dark, dark))
    for (let i = 0; i < 4; i++) {
      const way = i % 2 ? 1 : -1
      people.push(person(way > 0 ? 'run-right' : 'run-left', dir * (37 + i * 3.2), -37 + hash(i, dir, 35), [dir * way, 0.11], i === 1 ? dark : dir > 0 ? home : away, dark, dark))
    }
  }
  return people
}

export function supporterFlags() {
  const mesh = new Mesher()
  for (const [team, count, colours] of [['home', 9, [0x122e64, 0x173776, 0x3895da, 0xeeeeef]], ['away', 3, [0xf4f4f4, 0xdb3941]]]) {
    const group = benches.filter(({ block, row }) => end(block) === team && row > 3 && row < 12)
    for (let i = 0; i < count; i++) {
      const h = k => hash(i, k, count), bench = group[Math.floor((i + h(1)) * group.length / count)]
      const { middle, at, way } = bench
      const from = at(middle(Math.floor(h(2) * bench.count)), 0, 1.7)
      flag(mesh, { from, along: [-way[1], way[0]], front: way, colour: albedo(colours[Math.floor(h(4) * colours.length)]), id: count * 100 + 10 * i, h }, KIND.flag)
    }
  }
  return mesh.geometry()
}

export function crowd() {
  return {
    seats: seats(), pitchside, dyed: 84,
    chair: { eye, numbered: true, digitSpan: 4.1, shine: 0.78, dayShine: '.27', colour: ({ tone }) => looks[tone].colour, sets: chairSets() }
  }
}
