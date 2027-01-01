import assert from 'node:assert/strict'
import { occlusion } from '../web/src/detail/occlusion.js'
import { PerspectiveCamera } from '../web/vendor/three.used.min.js'

const scene = {}, camera = new PerspectiveCamera()
assert.equal(occlusion({ capabilities: { maxSamples: 2 } }), undefined)

function trial(incomplete, fail) {
  const frames = [], domElement = { width: 1200, height: 800 }
  let bound, checked = 0
  const gl = { FRAMEBUFFER_COMPLETE: 1, flush() {}, checkFramebufferStatus: () => ++checked === incomplete ? 0 : 1 }
  const render = occlusion({
    capabilities: { maxSamples: 4 }, domElement, getContext: () => gl,
    setRenderTarget: target => { bound = target },
    render(object) {
      frames.push([object === scene ? '3D' : '陰', bound?.width ?? '画面'])
      if (frames.length === fail) throw Error('描画中断')
    }
  })
  return {
    warm() {
      for (const mesh of [...render.passes, { frustumCulled: true }]) { const culled = mesh.frustumCulled; render.warm(mesh, camera); assert.equal(bound, null); assert.equal(mesh.frustumCulled, culled) }
      return frames.splice(0)
    },
    show(width, still) {
      domElement.width = width
      frames.length = 0
      try { render(scene, camera, still) } finally { assert.equal(bound, null) }
      return frames
    }
  }
}

const normal = trial()
assert.deepEqual(normal.warm(), [['陰', 1], ['陰', '画面'], ['陰', 1]])   // 先に小さく描いても、このあとの本番の描き方は変わらない
for (const w of [780, 1200, 2400, 1200]) assert.deepEqual(normal.show(w), [['3D', w], ['陰', w], ['陰', '画面']])
assert.deepEqual(normal.show(8192), [['3D', '画面']])
// 動いている間の小さい絵も、止まったときに陰を付けられる大きさなら陰を付け、付けられない大きさなら付けない。
assert.deepEqual(normal.show(1200, 2400 * 800), [['3D', 1200], ['陰', 1200], ['陰', '画面']])
assert.deepEqual(normal.show(1200, 8192 * 800), [['3D', '画面']])
for (const fail of [1, 2]) {
  const missing = trial(fail)
  assert.deepEqual(missing.show(780).at(-1), ['3D', '画面'])
  assert.deepEqual(missing.show(780), [['3D', '画面']])
  assert.throws(() => trial(0, fail).show(1200), /描画中断/)
}
console.log('すき間の陰はサイズの変更に追従し、描けない端末では元の3Dが残る')
