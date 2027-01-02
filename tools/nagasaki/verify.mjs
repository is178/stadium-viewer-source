import assert from 'node:assert/strict'
import stadium from '../../web/stadiums/nagasaki/index.js'
import { line, section } from '../../web/stadiums/nagasaki/geometry.js'
import { seatsOf } from '../shared/seats.mjs'

const { blocks, rows, eye, width, beside } = stadium
const count = (block, row) => line(String(block), row)?.count ?? 0
const seen = new Map(), tight = [], totals = {}, table = []
const key = (x, y, z) => [x, y, z].join(',')
let total = 0
for (const { code, stand, tier } of blocks) {
  for (const way of [-1, 1]) {
    const other = beside(code, way)
    if (other) assert.equal(beside(other, -way), code)
  }
  for (const row of rows(code)) {
    const n = count(code, row)
    const seat = t => eye({ block: code, row, t })
    const { floor, depth } = section(stand, tier, row)
    const left = seat(1), right = seat(0)
    assert(left.x * right.y - left.y * right.x < 0, code + '-' + row)
    table.push([code, stand, tier, row, n, depth, floor, left.x, left.y, right.x, right.y])
    const step = width(code, row) / n
    assert(step > 0.4 && step < 0.65, [code, row, step].join(' '))
    for (let i = 0; i < n; i++) {
      const p = seat((i + 0.5) / n), tag = code + '-' + row + '/' + i
      assert(Object.values(p).every(Number.isFinite))
      const [a, b, c] = [p.x, p.y, p.z].map(Math.floor)
      for (let x = a - 1; x <= a + 1; x++) for (let y = b - 1; y <= b + 1; y++) for (let z = c - 2; z <= c + 2; z++) {
        for (const q of seen.get(key(x, y, z)) ?? []) {
          if (Math.hypot(p.x - q.x, p.y - q.y) < 0.4 && Math.abs(p.z - q.z) < 1.5) tight.push([tag, q.tag])
        }
      }
      const cell = key(a, b, c)
      if (!seen.has(cell)) seen.set(cell, [])
      seen.get(cell).push({ ...p, tag })
    }
    total += n
    totals[stand + tier] = (totals[stand + tier] ?? 0) + n
  }
}
if (process.argv.includes('--tsv')) {
  console.log('block\tstand\ttier\trow\tcount\tdepth\tfloor\tleftX\tleftY\trightX\trightY')
  for (const row of table) console.log(row.map(v => Number.isInteger(v) || typeof v === 'string' ? v : v.toFixed(3)).join('\t'))
} else {
  console.log(blocks.length, '区画', table.length, '区画・列', total, '席', totals)
  console.log('中心間40cm未満', tight.length, tight.slice(0, 5))
}
assert.equal(tight.length, 0)
assert.equal(seatsOf(stadium).length, total)
assert.equal(rows('109')[0], 10)
assert.equal(rows('120')[0], 4)
assert.equal(rows('138').at(-1), 18)
assert.equal(count(135, 12), 0)
for (const [a, b, n, last] of [[118, 152, 10, 22], [317, 338, 11, 13]]) {
  for (let i = 0; i < n; i++) for (let r = 1; r <= last; r++) assert.equal(count(a + i, r), count(b - i, r))
}
for (const [block, row, minimum] of [[111, 20, 14], [112, 20, 14], [138, 18, 8], [137, 8, 15], [109, 19, 9], [120, 19, 1], [301, 14, 1], [327, 13, 10], [338, 13, 12]]) {
  assert(count(block, row) >= minimum, [block, row].join('-'))
}
