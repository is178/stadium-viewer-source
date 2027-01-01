import assert from 'node:assert/strict'
import { KIND } from '../web/src/detail/mesh.js'
import { createSurfaces } from '../web/src/detail/surface.js'

// 遠い面では目の直前にある手すりを調べなくてよい。枝のすき間などは遠くても奥が透ける。
const foliage = 71
const kinds = 'if (kind == 71) { if (u.y > .8) discard; }'
const { surface } = createSurfaces({ material: spec => spec.fragmentMain }, { kinds, gaps: ['vec3(.1)', 'vec3(.2)'] })
const rails = surface(new Set([KIND.steel, KIND.loop]))
assert.match(rails.near, /discard;/)
assert.doesNotMatch(rails.far, /discard;/)
for (const set of [[foliage], [KIND.steel, foliage], [KIND.mat], [KIND.stand], [KIND.cloth]]) {
  const { near, far } = surface(new Set(set))
  assert.match(near, /discard;/)
  assert.match(far, /discard;/)
  assert.doesNotMatch(far, /\breturn;/)
}
