import { bands, blocks, chairAt, distance, step } from '../../web/stadiums/machida/geometry.js'
import stadium from '../../web/stadiums/machida/index.js'
import { lintelDepth, entrances } from '../../web/stadiums/machida/stands.js'
import { finish, report, seatsOf } from '../shared/seats.mjs'

const missing = [], overlaps = [], unstable = []
let total = 0
const label = (block, row, number) => [block, row, number].join('-')
const selected = new Set(seatsOf(stadium).map(s => label(s.block, s.row, chairAt(s).number)))
for (const [x, y, code] of [[-10, 66, 'C'], [10, 66, 'E']]) {
  for (const loose of [false, true]) {
    if (stadium.map.at([x, y], loose)?.block !== code) missing.push(code + 'の通路')
  }
}
for (const b of blocks) {
  const gates = entrances.filter(g => g.stand === b.stand && g.tier === b.tier)
  for (const { row, seats } of bands(b)) {
    const { depth } = step(b, row)
    for (const t of [.25, .5, .75]) {
      const pick = delta => chairAt({ block: b.code, row, t: t + delta }).number
      if (pick(-Number.EPSILON) !== pick(Number.EPSILON)) unstable.push(label(b.code, row, t))
    }
    for (const { number, u, t } of seats) {
      total++
      const id = label(b.code, row, number)
      const seat = { block: b.code, row, t }
      const click = stadium.map.at(stadium.map.place(seat))
      if (!selected.has(id) || !click || label(click.block, click.row, chairAt(click).number) !== id) missing.push(id)
      for (const g of gates) {
        if (depth < g.start || depth > g.depth + lintelDepth) continue
        if (distance(b, depth, u, g.u) < g.width / 2 + .11 + .2) overlaps.push(id)
      }
    }
  }
}
report('席を選べ、座席図の位置から同じ席に戻れる', missing, total + '席')
report('横位置の丸め誤差で等距離の席が入れ替わらない', unstable)
report('出入口の袖壁と着席者が重ならない', overlaps, entrances.length + 'か所')
finish()
