// 配布する立体を読み、地面の影を靴の位置に置けるか確かめる。
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { loadFigures } from '../web/src/detail/figures.js'
import { footprint } from '../web/src/detail/field-shadows.js'
import { players } from '../web/src/detail/people.js'

const fetch = globalThis.fetch
globalThis.fetch = async url => new Response(await readFile(url))
const figures = await loadFigures().finally(() => { globalThis.fetch = fetch })
const boots = new Map()
for (const { name, lods } of figures.players) {
  const feet = [-1, 1].map(side => footprint(lods[0], side))
  const heights = feet.map(p => p[2])
  assert.ok(feet.flat().every(Number.isFinite), name + 'の両足の靴が必要')
  assert.ok(Math.min(...heights) < .012, name + 'の靴が両方とも芝から離れている')
  if (name.startsWith('run-')) assert.ok(Math.max(...heights) > .1, name + 'の振り上げる足を確認')
  boots.set(name, feet)
}
const game = players({ home: 1, away: 2, shorts: 3, socks: 4 })
assert.ok(game.every(p => boots.has(p.kind) && Math.abs(Math.hypot(...p.f) - 1) < 1e-6))
assert.equal(game.length, 21 + 3) // もう1人は、見る人の方向を向く中央の選手
console.log(`選手${boots.size}種類の着地、両足の影の位置、試合中の人数と向きを確認`)
