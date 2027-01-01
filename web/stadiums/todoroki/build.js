import * as annex from './annex.js'
import * as around from './around.js'
import * as bowl from './bowl.js'
import * as ground from './ground.js'
import * as main from './main.js'
import { pen } from './pen.js'
import * as roof from './roof.js'
import { benches } from './rows.js'

export const parts = [around, ground, bowl, main, annex, roof]
export const screens = new Set(parts.flatMap(part => [...part.screens ?? []]))

export function build(add, fine = true) {
  for (const part of parts) part.build(add, fine)
}

const tall = { bowl1_plank: [0.36, 0.4], bowl1_chair_blue: [0.28, 0.4], main_wood_seat: [0.4, 0.8] }, usual = [0.4, 0.8]
export function chairs(add) {
  for (const { block, s, z, count, edge, kinds } of benches) {
    const draw = pen(add, block.deck.key.startsWith('bowl') ? 'bowl' : 'main')
    for (let i = 0, j; i < count; i = j) {
      for (j = i + 1; j < count && kinds[j] === kinds[i]; j++);
      if (kinds[i] === 'standing') continue
      const [low, high] = tall[kinds[i]] ?? usual; draw.band(kinds[i] === 'desk_chair' ? 'main_chair' : kinds[i], [s, z + low], [s + 0.2, z + high], edge(i), edge(j))
    }
  }
}
