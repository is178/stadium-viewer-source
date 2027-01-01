// 人物と機材を別々に組むので、実際に描くメッシュの距離で確かめる。
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { loadFigures } from '../../web/src/detail/figures.js'
import { Bvh } from './lib/bvh.mjs'
import { fieldShadows } from '../../web/src/detail/field-shadows.js'
import { players } from '../../web/src/detail/people.js'

const fetch = globalThis.fetch
globalThis.fetch = async url => new Response(await readFile(url))
const figures = await loadFigures().finally(() => { globalThis.fetch = fetch })
const shooter = figures.people.find(p => p.name === 'press-lean')
const { position, info } = shooter.lods[0].attributes
const [hx, hy, hz] = shooter.head.at, size = shooter.head.size
const eye = [hx + .0315 * size, hy + .084 * size, hz + .084 * size]
const skin = []
for (let i = 0; i < position.count; i++) {
  const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
  if (info.getX(i) === 0 && z > .98 && y > -.17) skin.push([x, y, z])
}

for (const id of ['sanga', 'suita', 'kobe']) {
  const { crowd } = await import(`../../web/stadiums/${id}/crowd.js`)
  const { press, pitchside } = crowd()
  const { crew, equipment } = press
  // 神戸のように64人を超えても、撮影者と機材を一緒に投影できるか。
  const sun = { x: .6, y: .3, z: .7 }, light = { uniforms: { uSun: { value: sun }, uSunCol: { value: sun } }, material: () => undefined }
  let projected
  const shadows = fieldShadows({
    setClearColor() {}, setRenderTarget() {}, getRenderTarget() {}, getClearColor() {}, getClearAlpha() {},
    render(scene) { projected = scene.children.map(m => m.geometry) }
  }, light, figures, press)
  const names = new Set(figures.players.map(p => p.name))
  const others = pitchside(1, 2).filter(p => names.has(p.kind) && Math.abs(p.p[2]) <= .08)
  const game = players({ home: 1, away: 2, shorts: 3, socks: 4 })
  shadows.setPlayers([...game, ...others, ...crew])
  shadows.setCentre({ kind: 'stand', p: [0, 0, 0], f: [0, 1] })
  const n = game.length + others.length + 1
  assert.equal(shadows.field.geometry.instanceCount, n + crew.length, id + ' 影が途中で切れている')
  const part = m => projected.find(g => g.attributes.position === m.attributes.position)
  const camera = part(press.shadow), body = part(shooter.lods[0])
  for (const g of [camera, body]) {
    assert.equal(g.instanceCount, crew.length)
    for (let i = 0; i < crew.length; i++) {
      const { turn } = g.attributes
      assert.equal(turn.getZ(i), n + i)
      assert(Math.hypot(turn.getX(i) - crew[i].f[0], turn.getY(i) - crew[i].f[1]) < 1e-6)
    }
  }
  shadows.setPlayers([])
  shadows.setCentre(null)
  assert.equal(shadows.field.visible, false, id + ' 無人の床に影が残る')
  const gear = new Bvh(equipment.attributes.position.array, equipment.index.array)
  assert(crew.length > 0)
  let worst = 0
  for (const [i, { p: [x, y, floor], f: [a, b], kind }] of crew.entries()) {
    assert.equal(kind, shooter.name)
    const at = ([u, v, z]) => [x - b * u + a * v, y + a * u + b * v, z + floor]
    const gap = p => Math.sqrt(gear.nearest(...at(p), .1)?.d2 ?? Infinity)
    const label = `${id} 撮影位置${i + 1}`
    const seat = gear.cast(...at([0, -.255, .50]), 0, 0, -1, .5, false)
    assert(Math.abs(seat - .1) < .01, label + ' 腰の下に椅子がない')
    const view = gear.cast(...at(eye), a, b, 0, .25, false)
    assert(view >= 0 && view < .025, label + ' 右目とファインダーが離れている')
    const left = Math.min(...skin.filter(([, v]) => v > .04).map(gap))
    const right = Math.min(...skin.filter(([u, v]) => u > .06 && v < .02).map(gap))
    assert(Math.max(left, right) < .012, label + ' 手がレンズかグリップから離れている')
    for (const { p: [s, t] } of crew.slice(i + 1)) assert(Math.hypot(s - x, t - y) > .8, label + ' となりと重なる')
    worst = Math.max(worst, view, left, right)
  }
  console.log(`${id} の撮影位置 ${crew.length} か所。右目と両手から機材まで最大 ${Math.round(worst * 1000)} mm`)
}
