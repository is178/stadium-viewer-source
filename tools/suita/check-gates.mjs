// 四隅の車両口。側壁を椅子の列で切り、端の椅子が壁の中に入らないか実際の面で調べる。
import { shapes } from '../../web/stadiums/suita/build.js'
import { toDeck } from '../../web/stadiums/suita/geometry.js'
import { benches } from '../../web/stadiums/suita/rows.js'
import { finish, report } from '../shared/seats.mjs'

const walls = []
shapes.build((name, points) => {
  if (name !== 'gate_cuts') return
  const floor = points.filter(p => p.z === 0)
  if (floor.length === 2) walls.push(floor)
})
const wrong = [], sides = new Set()
let gap = Infinity, count = 0
for (const row of benches) {
  const { deck, depth, pitch } = row
  if (!/^(sw|nw|se|ne)_lower$/.test(deck.name) || row.row >= 13) continue
  const edges = []
  for (const wall of walls) {
    const [a,b] = wall.map(p => toDeck(deck,p))
    if (Math.min(a.s,b.s) > depth || Math.max(a.s,b.s) < depth || a.s === b.s) continue
    edges.push(a.u + (b.u - a.u) * (depth - a.s) / (b.s - a.s))
  }
  const label = `${row.block.code}の${row.row}列`
  if (edges.length !== 4) { wrong.push(`${label} 壁の輪郭が${edges.length}本`); continue }
  for (let i = 0; i < row.count; i++) {
    const u = row.middle(i), left = Math.min(...edges) - u, right = u - Math.max(...edges)
    const clearance = Math.max(left,right) - pitch/2
    if (clearance < -1e-5) wrong.push(`${label} ${(-100*clearance).toFixed(1)}cm 重なる`)
    sides.add(`${deck.name}-${left > right}`)
    gap = Math.min(gap,clearance)
    count++
  }
}
if (sides.size !== 8) wrong.push('4か所の両側を確認できなかった')
report('車両口の両脇で椅子の端が壁に当たらない', wrong, `${count}席で最小 ${(gap*100).toFixed(1)}cm`)
finish()
