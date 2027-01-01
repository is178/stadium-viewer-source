// 椅子だけ、人物だけの検査では分からない、座ったときの隙間とめり込みを測る。
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { loadFigures } from '../../web/src/detail/figures.js'
import { leanForCoat, seatFit, sit } from '../../web/src/detail/seat-fit.js'
import { stadiums } from '../../web/stadiums/index.js'
import { Bvh } from './lib/bvh.mjs'

const fetchFile = globalThis.fetch
let figures
try {
  globalThis.fetch = async url => new Response(await readFile(url))
  figures = await loadFigures()
} finally {
  globalThis.fetch = fetchFile
}
// 遠くの人は大きな三角形だけで腰を作るので、その辺の途中も調べる。
function samples(g, coarse) {
  const points = [], v = g.attributes.position.array
  const add = (x, y, z) => {
    if (Math.abs(x) < .19 && y < -.13 && z > .35 && z < .89) points.push([x, y, z])
  }
  for (let i = 0; i < v.length; i += 3) add(v[i], v[i + 1], v[i + 2])
  if (coarse) {
    const ix = g.index.array
    for (let k = 0; k < ix.length; k += 3) for (let j = 0; j < 3; j++) {
      const a = ix[k + j] * 3, b = ix[k + (j + 1) % 3] * 3
      for (const w of [.25, .5, .75]) add(...[0, 1, 2].map(u => v[a + u] * (1 - w) + v[b + u] * w))
    }
  }
  return points
}
const seated = figures.people.filter(p => p.pose === 'sit').map(p => ({
  name: p.name, lean: leanForCoat(p), levels: [samples(p.lods[0], false), samples(p.lods.at(-1), true)]
}))
const angles = [[0, 0], [-.18, -.10], [-.18, .10], [.18, -.10], [.18, .10]]
let models = 0, pairs = 0, backWorst = 0, seatWorst = 0
const mm = x => Math.round(1000 * x)
// 描画側とは別に、人物の頂点の位置で光線を飛ばし、実際の三角形との距離を調べる。
function checkModel(label, g, level, fit) {
  const mesh = new Bvh(g.attributes.position.array, g.index.array)
  for (const { name, levels, lean } of seated) for (const scale of [.93, 1, 1.04]) for (const [yaw, sway] of angles) {
    const c = Math.cos(yaw), s = Math.sin(yaw), place = { at: [0, 0, 0], turn: [s, c, scale], feet: [0, 0] }
    sit(place, fit, [0, 1])
    const [side, forward, lift] = place.at
    assert.equal(place.feet[1], lift)
    let back = 0, seat = -Infinity
    for (const [px0, py, pz] of levels[level]) {
      const px = px0 + sway * Math.max(0, pz - .45)
      const depth = py + (fit.back === null ? 0 : lean * Math.max(0, pz - .45))
      const t = Math.min(1, (pz - .09) / .31), foot = 1 - t * t * (3 - 2 * t)
      const front = depth * scale - place.feet[0] * foot
      const x = px * c * scale + front * s + side, y = front * c - px * s * scale + forward, z = pz * scale + lift - place.feet[1] * foot
      if (Math.abs(x) > .159) continue
      if (z > fit.seat + .065 && z < .828 && y < -.12) {
        const surface = .05 - mesh.cast(x, .05, z, 0, -1, 0, 1, false)
        if (surface < -.14 && surface > -.59) back = Math.max(back, surface - y)
      }
      if (Math.abs(px) < .14 && pz < .45 && py < -.145 && py > -.342 && y < .09) {
        const pan = .63 - mesh.cast(x, y, .63, 0, 0, -1, 1, false)
        if (Math.abs(pan - fit.seat) < .056) seat = Math.max(seat, pan - z)
      }
    }
    // 背板の多くは厚さ20 mm。服が板を抜けないよう15 mmで止める。座面は布のたわみを25 mmまで許す。
    const id = `${label} ${name} 身長比${scale} 方向${yaw} 傾き${sway}`
    assert(back <= .015, `${id} 背板に ${mm(back)} mm めり込む`)
    assert(Math.abs(seat) <= .025, `${id} 座面と腰が ${mm(seat)} mm ずれる`)
    pairs++; backWorst = Math.max(backWorst, back); seatWorst = Math.max(seatWorst, Math.abs(seat))
  }
}

for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(stadiums)) {
  assert(Object.hasOwn(stadiums, id), id)
  const { crowd } = await import(`../../web/stadiums/${id}/crowd.js`)
  const { chair, seats } = crowd(), sets = chair.sets ?? [chair.models ?? figures.seats]
  const used = new Set(seats.map(s => s.chair ?? 0))
  for (const i of used) {
    const { open } = sets[i], label = id + ' 椅子' + i
    if (open[0].attributes.position.count <= 3) continue  // 車いすや立見など、椅子を置かない席
    const fit = seatFit(open[0])
    assert(fit, label + ' の座面が見つからない')
    checkModel(label + ' 近景', open[0], 0, fit)
    checkModel(label + ' 中景', open.at(-1), 1, fit)
    models++
  }
}
assert(seated.length > 0 && (process.argv.length > 2 || models > 0))
console.log(`椅子 ${models} 種、着座 ${pairs} 通り。背板へのめり込みは最大 ${mm(backWorst)} mm、座面とのずれは最大 ${mm(seatWorst)} mm`)
