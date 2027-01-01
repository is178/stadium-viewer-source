// 三ツ沢の観客席の並びと、埋まる順番。人を描くのは web/src/detail/crowd.js、椅子は chairs.js。
import * as THREE from '../../vendor/three.used.min.js'
import { place } from './geometry.js'
import { benches } from './rows.js'
import { hash, random } from '../../src/detail/random.js'

// 人の原点は、目の位置（椅子の中心）より 0.28 m ピッチの側。
const EYE = -0.28
function seats() {
  const list = [], want = { main: 0.6, back: 0.55, east: 0.9, west: 0.75 }
  for (const { block, row, f, s, z, line, list: some } of benches) some.forEach(({ u }, i) => {
    const p = place(f, u, s + EYE, z), rnd = random(list.length * 7 + 1), end = block.stand === 'east' || block.stand === 'west'
    const group = hash(row >> 1, Math.round(u * 2) >> 1, line >> 5), party = hash(row / 5 | 0, Math.round(u / 4), block.from)
    list.push({ p: [p.x, p.y, p.z], f: f.out.map(v => -v), line, place: i, row, want: want[block.stand] - 0.02 * row + 0.42 * group + 0.24 * party + 0.44 * rnd(),
      ...end && { team: block.stand === 'west' ? 'away' : 'home', fans: 0.9, cheer: block.tier === 2 && row < 14 } })
  })
  return list.sort((a, b) => b.want - a.want)
}

// 共通の部品は、どの席にも同じ形の椅子を置く。ここには2種類あって chairs.js が置くので、見えない1つの点を渡す。
const none = new THREE.BufferGeometry()
for (const [name, size] of [['position', 3], ['normal', 3], ['info', 2]]) none.setAttribute(name, new THREE.BufferAttribute(new Float32Array(3 * size), size))
none.setIndex([0, 1, 2])

export const crowd = () => ({ seats: seats(), chair: { eye: EYE, colour: () => 0, models: { open: [none], folded: [none] } } })
