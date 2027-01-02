import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { places } from '../../web/stadiums/index.js'
import { blockView } from '../../web/src/share.js'
import { openTable, shelter, sunAt, sunny } from '../../web/src/sun.js'
import stadium from '../../web/stadiums/fukuoka/index.js'
import { blocks, d, toDeck } from '../../web/stadiums/fukuoka/geometry.js'
import { benches } from '../../web/stadiums/fukuoka/rows.js'
import { chooseRow, inArea, next, rowInArea, seatIn } from '../../web/src/steps.js'
import { description } from '../../web/src/words.js'
import { seatsOf } from '../shared/seats.mjs'

const seats = seatsOf(stadium), byTicket = new Map()
const sky = openTable(stadium, JSON.parse(readFileSync(new URL('../../web/sky/fukuoka.json', import.meta.url))))
const sun = sunAt('2027-03-06', 17 * 60, places.fukuoka)
for (const s of seats) {
  const number = stadium.seatNumber(s), key = [s.block, s.row, number].join('/')
  assert.ok(!byTicket.has(key), '番号の重複 ' + key)
  byTicket.set(key, s)
  const at = stadium.map.at(stadium.map.place(s))
  assert.deepEqual([at.block, at.row, stadium.seatNumber(at)], [s.block, s.row, number], key)
  // 同じ椅子を図の端と中央で選んでも、移動先と日照は変わらない。
  for (const go of ['front', 'back']) assert.deepEqual(next(stadium, s, go), next(stadium, at, go), key)
  assert.equal(sunny(sky, s, sun), sunny(sky, at, sun), key)
  assert.equal(shelter(sky, s), shelter(sky, at), key)
}
for (const { block, row, count, first, middle, floor, s } of benches) {
  assert.ok(count > 0 && count <= 32)
  for (let i = 0; i < count; i++) {
    const key = [block.code, row, first + i].join('/'), seat = byTicket.get(key)
    assert.ok(seat, '選べない椅子 ' + key)
    const { u, s: at } = toDeck(block.deck, seat.eye)
    assert.ok(Math.abs(u - middle(i)) < 1e-6 && at === s && seat.eye.z === floor + d.eye_height_seated, key)
  }
}
assert.equal(byTicket.size, benches.reduce((n, b) => n + b.count, 0))
for (const [ticket, x, y, z] of [
  ['M2/14/63', -34.1, -56.3, 8.1], ['M2/29/84', -22.96, -69.84, 14.58],
  ['V/5/46', 8.95, -51.03, 5.38], ['V/15/16', -6.94, -63.89, 10.93]
]) {
  const eye = byTicket.get(ticket)?.eye
  assert.ok(eye && Math.abs(eye.x - x) < 1.5 && Math.hypot(eye.y - y, eye.z - z) < 1, ticket)
}
for (const ticket of ['M5/1/137', 'M5/3/138', 'M6/2/210', 'M2/4/91', 'B6/1/213', 'B7/17/246', 'B5/41/167', 'B4/32/119',
  'B3/39/95', 'B6/33/208', 'M2/34/60', 'M2/6/72', 'V/16/30', 'B2/18/63', 'B1/15/38']) assert.ok(byTicket.has(ticket), ticket)
for (const ticket of ['M2/8/80', 'M2/15/50', 'B4/17/128', 'V/11/1', 'N2/19/186',
  'M2/14/50', 'M1/14/15', 'V/10/1', 'V/9/30', 'V/11/14', 'B1/16/32', 'B2/23/72',
  'B2/1/63', 'B2/1/71', 'B2/1/79', 'B2/1/87', 'B3/40/95', 'B6/33/215', 'S1/19/40']) assert.ok(!byTicket.has(ticket), ticket)
for (const [block, row, sign] of [['M1', 1, 1], ['B1', 1, -1], ['N1', 10, 1], ['S1', 10, -1]]) {
  const pick = t => ({ block, row, t }), axis = block[0] === 'M' || block[0] === 'B' ? 'x' : 'y'
  assert.ok(stadium.seatNumber(pick(0)) < stadium.seatNumber(pick(1)))
  assert.ok((stadium.eye(pick(1))[axis] - stadium.eye(pick(0))[axis]) * sign > 0)
}
for (const [from, way, adjacent] of [
  ['B5/41/152', 'right', 'B4'], ['B3/40/111', 'left', 'B4'],
  ['B2/39/87', 'left', 'B3'], ['B6/39/176', 'right', 'B5']
]) {
  const seat = byTicket.get(from)
  const to = next(stadium, seat, way)
  assert.equal(to?.block, adjacent)
  assert.equal(to.row, seat.row)
  const back = next(stadium, to, way === 'left' ? 'right' : 'left')
  assert.equal(stadium.seatNumber(back), stadium.seatNumber(seat))
}
// まっすぐ隣へ進むと、メイン中央の広い通路を渡れる。段の違う両側でも、前後の位置はそろう。
for (const [side, path] of [['right', ['V', 'M2', 'M1']], ['left', ['V', 'M5', 'M6']]]) {
  let seat = { ...stadium.first, t: 0.5 }
  const seen = [seat.block]
  for (let i = 0; i < 100; i++) {
    const to = next(stadium, seat, side)
    if (!to) break
    const a = stadium.eye(seat), b = stadium.eye(to)
    assert.ok(Math.abs(a.y - b.y) < 1 && (b.x - a.x) * (side === 'right' ? -1 : 1) > 0)
    if (seat.block !== to.block) seen.push(to.block)
    seat = to
  }
  assert.deepEqual(seen, path)
  assert.equal(next(stadium, seat, side), null)
}
// 同じ番号の正面が別ブロックでも横通路をまたいで往復し、出入口に座らない。
for (const [from, to] of [
  ['B2/16/88', 'B3/17/88'], ['B3/16/112', 'B4/17/112'],
  ['B5/16/144', 'B4/17/144'], ['B6/16/168', 'B5/17/168']
]) {
  for (const [a, way, b] of [[from, 'back', to], [to, 'front', from]]) {
    const moved = next(stadium, byTicket.get(a), way)
    assert.ok(moved && [moved.block, moved.row, stadium.seatNumber(moved)].join('/') === b, a)
  }
}
for (const seat of seats) if (seat.block.startsWith('B') && seat.row === 17) {
  const front = next(stadium, seat, 'front')
  assert.ok(front && [15, 16].includes(front.row))
}
const lastMain = seatIn(stadium, { block: 'M2', row: 33, t: 0.5 })
const returned = next(stadium, next(stadium, lastMain, 'right'), 'left')
assert.equal(stadium.seatNumber(returned), 63)
assert.equal(next(stadium, lastMain, 'back')?.row, 34)
assert.equal(sunny(sky, lastMain, sun), sunny(sky, returned, sun))
// B6の16列は出入口で191〜199番が抜ける。24列196番からは、どこを押して座っても200番側が近い。
const atGate = { block: 'B6', row: 24, t: 0.5 }, side = stadium.areas.find(a => a.name === 'ピッチサイドシート指定')
for (const seat of [atGate, next(stadium, next(stadium, atGate, 'right'), 'left')]) {
  assert.equal(stadium.seatNumber(seat), 196)
  const row = chooseRow(stadium, seat, 16)
  assert.deepEqual(row, chooseRow(stadium, seat, rowInArea(side, seat.row, seat.block)))
  assert.equal(stadium.seatNumber(row), 200)
}
// 10列と11列は幅が違う。2席の真ん中に進んだときもURLを丸める前後で番号が変わらない。
const edge = byTicket.get('V/10/11')
for (const seat of [chooseRow(stadium, edge, 11), next(stadium, edge, 'back')]) {
  assert.equal(seat.row, 11)
  assert.equal(stadium.seatNumber({ ...seat, t: +seat.t.toFixed(6) }), stadium.seatNumber(seat))
}
const opening = { ...stadium.first, t: 0.5 }
assert.ok(next(stadium, opening, 'back') && next(stadium, opening, 'front'))
// 番号入りの席割図。バックはゲートの左右で、前方と後方の区切りがずれる。
const categories = {
  reserved: 'メインスタンド指定', free: 'メインスタンド自由', excite: 'エキサイティングシート指定',
  side: 'ピッチサイドシート指定', back: '柴田産業Axionシート（バックスタンド指定）', wing: 'バックスタンド自由'
}
for (const s of seats) {
  const { block, row } = s, n = stadium.seatNumber(s)
  const areas = stadium.areas.filter(a => inArea(a, s))
  assert.equal(areas.length, 1, [block, row, n].join('/'))
  if (block.startsWith('M')) {
    const free = row > 14 && (n < 50 || n > 161)
    assert.equal(areas[0].name, free ? categories.free : categories.reserved)
  }
  if (block.startsWith('B')) {
    const expected = n < 40 || n >= 232 ? categories.wing : row > 16 ? categories.back
      : n >= 104 && n < 160 ? categories.excite : categories.side
    assert.equal(areas[0].name, expected)
  }
}
for (const area of stadium.areas) for (const block of area.blocks) {
  const row = block === stadium.first.block ? stadium.first.row : stadium.openRow(block)
  const preview = blockView(stadium, block, area.name)
  assert.deepEqual(preview.eye, stadium.eye({ block, row, t: 0.5 }))
  assert.equal(preview.text === area.name, inArea(area, { block, row }))
  for (const r of [1, 10, 11, 14, 15, 16, 17, 42]) for (const t of [0, 0.5, 1]) {
    const row = rowInArea(area, r, block)
    const seat = seatIn(stadium, { block, row, t })
    assert.ok(inArea(area, seat), [area.name, block, r, t].join('/'))
  }
}
const centre = stadium.areas.filter(area => area.blocks.includes('V'))
assert.equal(centre.length, 2)
for (const area of centre) {
  for (const row of [1, 10, 11, 16]) for (const t of [0, 0.5, 1]) {
    const seat = { block: 'V', row, t }
    assert.equal(inArea(area, seat), area.name.startsWith('アビスパ') ? row <= 10 : row >= 11)
    const picked = chooseRow(stadium, seat, rowInArea(area, row, seat.block))
    assert.ok(inArea(area, picked) && stadium.rows('V', picked.t).includes(picked.row))
  }
}
assert.equal(blocks.length, 16)
assert.match(description(stadium), /。全16ブロック/)
console.log('福岡の各席の番号・座席図・立体の対応、通路と左右の向き', seats.length, '席')
