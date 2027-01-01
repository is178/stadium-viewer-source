import { cells as cellsOf, metresFor, rowFloor, rowRadius, tiers, unring } from '../../web/stadiums/kokuritsu/geometry.js'
import { besideMouths, buildStands } from '../../web/stadiums/kokuritsu/shape.js'
import { finish, report } from '../shared/seats.mjs'

const floors = [], torn = [], gapAllowed = 0.03
buildStands((what, corners) => {
  if (what !== 'tread' && what !== 'step' || Math.max(...corners.map(p => p.z)) - Math.min(...corners.map(p => p.z)) > 0.01) return
  const on = corners.map(unring), bearings = on.map(p => p.bearing - 360 * Math.round((p.bearing - on[0].bearing) / 360)), radii = on.map(p => p.r)
  floors.push({ z: corners[0].z, from: Math.min(...bearings), to: Math.max(...bearings), r0: Math.min(...radii), r1: Math.max(...radii) })
})
const byHeight = Map.groupBy(floors, f => Math.round(f.z * 100))
for (const n of [1, 2, 3]) for (let row = 1; row <= tiers[n].rows; row++) for (const { b, kind, ...cell } of cellsOf(n, row)) {
  if (kind === 'gap') continue
  const r = rowRadius(b, row), level = Math.round(rowFloor(b, row) * 100), own = [-1, 0, 1].flatMap(k => byHeight.get(level + k) ?? []).filter(f => f.r0 < r && f.r1 > r)
  for (const [from, to] of besideMouths(n, row, cell.from, cell.to)) {
    const near = own.map(f => { const turn = 360 * Math.round((from - f.from) / 360); return [f.from + turn, f.to + turn] }).filter(([a, z]) => z > from && a < to).sort((p, q) => p[0] - q[0]), space = (a, z) => metresFor(z - a, (from + to) / 2, r)
    let done = from
    for (const [a, z] of near) { if (space(done, a) > gapAllowed) break; done = Math.max(done, z) }
    if (space(done, to) > gapAllowed) torn.push(`${b.code}-${row}（向き ${done.toFixed(1)} 度、${kind === 'seat' ? '席' : '通路'}）`)
  }
}
report('席の列と縦の通路の床が、横に途切れない', torn, `${floors.length} 枚の床`)
finish()
