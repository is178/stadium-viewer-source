import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import stadium from '../../web/stadiums/sanga/index.js'
import { facing } from '../../web/stadiums/index.js'
import { openTable, sunny } from '../../web/src/sun.js'
import solid, { sunPanel } from './solid.mjs'

const json = readFileSync(new URL('../../web/sky/sanga.json', import.meta.url))
const data = JSON.parse(json)
const { frame, ...base } = data
const { edges, angle } = frame
const panels = edges.map(([x, y, z, ux, uy, uz, vx, vy, vz]) => [x, y, z, x + ux, y + uy, z + uz, x + vx, y + vy, z + vz])
assert.equal(angle, facing.sanga)
let seen = 0
solid((name, points, clear) => {
  if (!sunPanel(name, points)) return
  assert.ok(!clear)
  const [a, b, , d] = points
  assert.deepEqual(panels[seen++], [a, b, d].flatMap(p => [p.x, p.y, p.z].map(v => Math.round(v * 1000))))
})
assert.ok(seen > 0 && panels.length === seen)
const table = openTable(stadium, data)
const seat = { ...stadium.first, t: .5 }, { x, y, z } = stadium.eye(seat)
const test = { angle: 90, panels: [[-50, -100, 1000, 50, -100, 1000, -50, 100, 1000]] }
const open = openTable({ ...stadium, eye: () => ({ x: 0, y: 0, z: 0 }) }, { ...base, steel: test })
assert.equal(open.shaded(seat, 90, 90), true)
assert.equal(open.shaded(seat, 90, 86), false)
assert.equal(open.shaded(seat, 0, 86), true)
assert.equal(open.shaded(seat, 90, -90), false)
assert.equal(open.shaded(seat, 90, 0), false)
// 多数の梁をまとめた箱を、両側から横切る。箱の角まで伸びる平行四辺形と隣のすき間。
const slats = Array.from({ length: 48 }, (_, i) => {
  const x = (i - 24) * 1000
  return [x, -40, 1000, x - 200, -40, 1000, x - 50, 40, 1000]
})
const rows = openTable({ ...stadium, eye: p => p }, { ...base, steel: { angle: 0, panels: slats } })
for (const [mm] of slats) {
  for (const side of [-1, 1]) {
    const azimuth = side > 0 ? 180 : 0
    const crosses = offset => rows.shaded({ x: mm / 1000 + side + offset, y: .039, z: 0 }, azimuth, 45)
    assert.equal(crosses(-.249), true)
    assert.equal(crosses(-.251), false)
    assert.equal(crosses(.1), false)
  }
}
const previous = openTable(stadium, { ...base, steel: { angle, panels } })
for (const p of panels) {
  const dx = (p[3] + p[6]) / 2000 - x, dy = (p[4] + p[7]) / 2000 - y, dz = (p[5] + p[8]) / 2000 - z
  const sun = { azimuth: (angle + Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, altitude: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI }
  assert.ok(table.shaded(seat, sun.azimuth, sun.altitude))
  assert.equal(sunny(table, seat, sun), false)
  for (const offset of [-.5, .5]) {
    const azimuth = sun.azimuth + offset
    assert.equal(table.shaded(seat, azimuth, sun.altitude), previous.shaded(seat, azimuth, sun.altitude))
  }
}
console.log('ガラス屋根の鋼材 ' + seen + '面の位置と、鋼材を横切る影を確認')
