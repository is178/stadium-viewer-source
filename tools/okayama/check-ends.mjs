import assert from 'node:assert/strict'
import { next } from '../../web/src/steps.js'
import sections from './sections.json' with { type: 'json' }
import { seats } from './seats.mjs'
import stadium from '../../web/stadiums/okayama/index.js'
import { blocks, chairs, section, toDeck, d } from '../../web/stadiums/okayama/geometry.js'
import { portals } from '../../web/stadiums/okayama/stands.js'
import { pieces } from '../../web/stadiums/okayama/pieces.js'
import { poles, pressY } from '../../web/stadiums/okayama/roof.js'

const regular = chairs.filter(p => p.stand !== 'pitch')
const key = p => [p.stand, p.row, p.number].join('/')
const slots = [...seats()].map(key)
assert.equal(regular.length, new Set(slots).size)
assert.deepEqual(regular.map(key).sort(), slots.sort())
for (const [group, values] of Object.entries(sections)) {
  if (group === 'origin' || group === 'eye') {
    assert.deepEqual(d[group === 'eye' ? 'eye_height_seated' : group], values.value)
    continue
  }
  for (const [name, { value }] of Object.entries(values)) assert.deepEqual(d[group + '_' + name], value)
}
const overlaps = []
for (const seat of chairs) {
  const { stand, block, row, number, x, y, floor } = seat
  if (stand === 'pitch') continue
  const on = label => overlaps.push([block, row, number, label])
  const { distance } = section(stand, row), { u } = toDeck(null, seat)
  for (const p of portals) {
    if (p.stand !== stand || distance < p.front - .3 || distance > p.rear + .3) continue
    const scale = Math.min(1, distance / 75)
    if ((Math.abs(u - p.centre) - p.width - .11) * scale < .24) on('通路' + p.number)
  }
  if (stand !== 'main') continue
  if (floor + 1.4 > 16.7 && x >= -42.64 && x <= 31.54 && y < pressY + .28) on('上部諸室')
  for (const [a, b] of poles) if (Math.hypot(x - a, y - b) < .46) on('支柱')
}
assert.equal(overlaps.length, 0, JSON.stringify(overlaps.slice(0, 8)))
console.log('通路、上部諸室、支柱が一般席に重ならない', regular.length)

for (const { code, lines } of blocks) for (const [row, line] of lines) {
  for (let i = 0; i < line.length; i++) {
    const seat = { block: code, row, t: i / (line.length - 1) }
    const found = stadium.map.at(stadium.map.place(seat), false)
    assert.deepEqual(found, seat)
  }
}
console.log('座席図の位置から元の席を選べる', chairs.length)

const pitch = { block: 'F1', row: 1, t: .5 }
for (const way of ['front', 'back']) assert.equal(next(stadium, pitch, way), null)
for (const way of ['left', 'right']) {
  const towards = next(stadium, pitch, way)
  assert.equal(towards.block, pitch.block)
  assert.equal(Math.sign(stadium.eye(towards).x - stadium.eye(pitch).x), way === 'left' ? -1 : 1)
  assert.equal(next(stadium, { ...pitch, t: way === 'left' ? 1 : 0 }, way), null)
}
console.log('ピッチサイドは1列の中だけを左右に動く')

const last = Math.max(...chairs.filter(s => s.stand === 'back').map(s => s.row))
const rear = chairs.filter(s => s.stand === 'back' && s.row === last)
const checkBehind = (x, y, part) => {
  const seat = rear.find(s => Math.hypot(s.x - x, s.y - y) < .44)
  assert.ok(!seat, part + 'がバック最終列' + seat?.number + '番と重なる')
}
let start = 0
const { pipes } = pieces.buildPieces((name, { mesh }) => {
  if (name === 'flags') for (let i = start; i < mesh.pos.length; i += 3) checkBehind(mesh.pos[i], mesh.pos[i + 1], '旗竿')
  start = mesh.pos.length
})
for (let i = 0; i < pipes.at.length; i += 12) {
  const [x, y, z] = pipes.at.slice(i, i + 3)
  if (y > 60 && z > rear[0].floor - .1) checkBehind(x, y, '手すり')
}
console.log('バック最終列の旗竿と手すりが座面に重ならない')
