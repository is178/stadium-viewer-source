import { benches } from '../../web/stadiums/nagasaki/rows.js'
import { solids } from '../shared/rays.mjs'
import { report, finish } from '../shared/seats.mjs'

const { cast, hit } = await solids('nagasaki')
const blocked = []
let total = 0
for (const { block, row, way: [dx, dy], count, middle, at } of benches) {
  for (let i = 0; i < count; i++) {
    const [x, y, z] = at(middle(i), 0, 1.2)
    total++
    for (const level of [z, z - 0.275, z - 0.55]) {
      const across = { x: x - 0.26 * dy, y: y + 0.26 * dx, z: level }
      const front = { x: x - 0.1 * dx, y: y - 0.1 * dy, z: level }
      if (cast(across, dy, -dx, 0, 0.46, true) || cast(front, dx, dy, 0, 0.4, true)) {
        blocked.push(`${block.code}-${row} 右から${i + 1}席目 ${hit.name}`)
        break
      }
    }
  }
}
if (process.argv.includes('--list')) console.log(blocked.join('\n'))
report('全席の着席時の体に壁や手すりが入らない', blocked, total + '席')
finish()
