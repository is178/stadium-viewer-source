import { albedo } from '../../src/detail/shade.js'
import { flag } from '../../src/detail/flags.js'
import { hash } from '../../src/detail/random.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { person } from '../../src/detail/people.js'
import { chairs, chairSets, foot } from './chair.js'
import { benches, sideOf } from './rows.js'

function seats() {
  const list = []
  for (const { block, row, line, kinds, way, at, middle } of benches) {
    const side = sideOf(block), early = side.cheer ? side.team === 'home' ? 0.88 : 0.42 : 0
    kinds.forEach((tone, place) => {
      const u = middle(place), group = hash(row >> 1, Math.floor(u), line >> 7)
      const want = early + 0.44 * group + 0.34 * hash(row >> 2, Math.floor(u / 3), line >> 8) + 0.5 * hash(row, place, line)
      list.push({ p: at(u, -foot, 0), f: way, line, place, row, want, tone, chair: chairs[tone].set, parts: [block.stand], ...side })
    })
  }
  return list.sort((a, b) => b.want - a.want)
}

function pitchside(home, away) {
  const people = [], black = 0x181a21
  for (const [left, right, shirt] of [[-18.74, -10.4, away], [9.77, 18.23, home]]) {
    for (let i = 0; i < 14; i++) if (hash(i, left, 6) < 0.68) {
      const x = left + (right - left) * (i + 0.5) / 14
      people.push(person('jersey-lean', x, -38.41, [0, 1], i % 3 ? shirt : black, black, black, 0.3))
    }
    for (let i = 0; i < 4; i++) people.push(person(i % 2 ? 'run-left' : 'run-right', Math.sign(left) * (32 + 3 * i), -36.2, [i % 2 ? 1 : -1, 0.2], shirt, black, black))
  }
  return people
}

export function flags() {
  const mesh = new Mesher()
  for (const team of ['home', 'away']) {
    const rows = benches.filter(({ block, row }) => sideOf(block).cheer && sideOf(block).team === team && row > 3 && row < 18)
    const number = team === 'home' ? 17 : 5
    for (let i = 0; i < number; i++) {
      const h = k => hash(i, number, k), { way, at, middle, count } = rows[Math.floor((i + h(1)) / number * rows.length)]
      const colour = albedo(h(4) < 0.16 ? 0xf8f5eb : team === 'home' ? 0xf57816 : 0x14509e)
      flag(mesh, { from: at(middle(Math.floor(h(2) * count)), 0, 1.65), along: [-way[1], way[0]], front: way, colour, id: 10 * i + number, h }, KIND.flag)
    }
  }
  return mesh.geometry()
}

export const crowd = () => ({
  seats: seats(), pitchside, dyed: 100,
  chair: { eye: -foot, shine: 1, colour: ({ tone }) => chairs[tone].base, second: () => albedo(0xfa7617), sets: chairSets() }
})
