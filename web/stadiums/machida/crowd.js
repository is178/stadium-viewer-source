import { CHAIRS, chairSets, EYE } from './chair.js'
import { stadium } from './geometry.js'
import { benches } from './rows.js'
import { flag } from '../../src/detail/flags.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { hash } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'

const teams = { south: 'home', north: 'away' }
const supporters = new Set(stadium.ticket_areas.items.filter(area => area.name.endsWith('サポーターズシート')).flatMap(area => area.blocks))
const base = { south: .72, north: .47, back: .5, main: .45 }

function seats() {
  const list = []
  for (const { block, row, line, kinds, middle, at, ahead } of benches) {
    const { stand, tier, code } = block, team = teams[stand], cheer = supporters.has(code)
    const priority = base[stand] + (cheer ? .24 : 0) - .04 * (tier - 1) - .006 * row
    for (const [place, tone] of kinds.entries()) {
      const u = middle(place), p = at(u, EYE, 0), f = ahead(u)
      const group = hash(Math.floor(p[0]), Math.floor(p[1]), tier)
      const party = hash(Math.floor(p[0] / 3), Math.floor(p[1] / 3), tier)
      const want = priority + .42 * group + .24 * party + .44 * hash(line, place, 1)
      list.push({ p, f, line, place, row, tone, chair: CHAIRS[tone].set, want, parts: [stand], team, cheer, fans: cheer ? .95 : .5 })
    }
  }
  return list.sort((a, b) => b.want - a.want)
}

const blue = albedo(0x164db1), navy = albedo(0x12285c), away = 0xff0000
export function supporterFlags() {
  const mesh = new Mesher()
  let id = 0
  for (const [stand, team] of Object.entries(teams)) {
    const rows = benches.filter(({ block, row, count }) => block.stand === stand && supporters.has(block.code) && row >= 3 && row <= 10 && count >= 14)
    const sections = {}
    for (const row of rows) (sections[row.block.code] ??= []).push(row)
    for (const [i, section] of Object.values(sections).entries()) {
      if (team === 'away' && i % 2 === 0) continue
      const h = k => hash(id, k, 17)
      const { middle, count, at, ahead } = section[Math.floor(h(1) * section.length)]
      const inset = Math.floor((.26 + .06 * h(2)) * count)
      const u = middle(h(5) < .5 ? inset : count - 1 - inset), front = ahead(u)
      const colour = team === 'away' ? away : h(6) < .75 ? blue : navy
      flag(mesh, { from: at(u, 0, 1.7), along: [-front[1], front[0]], front, colour, id: 10 * (id + 1), h }, KIND.flag)
      id++
    }
  }
  return mesh
}

export const crowd = () => ({
  seats: seats(), dyed: 100,
  chair: { eye: EYE, shine: 1, colour: ({ tone }) => CHAIRS[tone].base, second: ({ tone }) => CHAIRS[tone].cloth, sets: chairSets() }
})
