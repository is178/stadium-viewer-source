// 入場前、試合中、退場後を同じ席から見て、開閉で椅子の取り付け位置が動かないことを調べる。
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { stadiums } from '../../web/stadiums/index.js'
import { loadFigures } from '../../web/src/detail/figures.js'
import { createCrowd } from '../../web/src/detail/crowd.js'
import { views } from '../../scripts/detail-views.mjs'

// 描画直前の立体で調べる。画像の読み込みと描画だけ省く。
const skip = () => {}
const renderer = { getClearColor: skip, getClearAlpha: skip, setRenderTarget: skip, setClearColor: skip, clear: skip, render: skip }
const shading = { uniforms: { uNear: {} }, material: m => m }
globalThis.fetch = async url => new Response(await readFile(url))
const figures = await loadFigures()
globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect: skip, fillText: skip }) }) }

let total = 0
for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(stadiums)) {
  const { default: stadium } = await import(`../../web/stadiums/${id}/index.js`)
  const { crowd } = await import(`../../web/stadiums/${id}/crowd.js`)
  const { seats, chair } = crowd()
  const scene = createCrowd({ seats, chair, kit: stadium.kit }, shading, figures, renderer)
  const models = chair.sets ?? [chair.models ?? figures.seats]
  const chairs = new Set(models.flatMap(m => [...m.open, ...m.folded].map(g => g.attributes.position)))
  const origins = (eye, crowd) => {
    scene.setLook({ crowd, play: [] })
    scene.setEye(eye)
    const result = []
    let sitting = 0
    for (const { geometry: g } of scene.group.children) {
      if (g?.attributes.feet) sitting += g.instanceCount
      if (!g || !chairs.has(g.attributes.position)) continue
      const a = g.attributes.at
      for (let i = 0; i < g.instanceCount; ++i) result.push([a.getX(i), a.getY(i), a.getZ(i)].join(','))
    }
    assert.equal(sitting > 0, crowd > 0, id + ' 観客の切り替え')
    return result.sort()
  }
  for (const { key, eye: [x, y, z] } of views(stadium, ['near', 'goal'])) {
    const eye = { x, y, z }, empty = origins(eye, 0)
    assert.ok(empty.length > 0, id + ' ' + key)
    for (const fraction of [.6, 1, 0]) {
      const points = origins(eye, fraction)
      assert.equal(points.length, empty.length)
      const i = points.findIndex((p, i) => p !== empty[i])
      assert.equal(i, -1, `${id} ${key} 観客${fraction * 100}%で取り付け位置が変わる ${empty[i]} → ${points[i]}`)
      total += points.length
    }
  }
}
console.log(`近くの椅子を延べ ${total} 席比較。観客を入れてから空席に戻しても位置は同じ`)
