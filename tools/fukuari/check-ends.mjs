// 席と、壁・手すり・柱を突き合わせる。席の表と、壁・手すり・屋根の柱は別々の写真と線から決めた物なので、片方を直すと、席が壁や柱に埋まるか、手すりが体に入る。
//   node tools/fukuari/check-ends.mjs [--list]   --list は当たった席を全部出す
import stadium from '../../web/stadiums/fukuari/index.js'
import { blockOf, stadium as data, toDeck } from '../../web/stadiums/fukuari/geometry.js'
import { pieces } from '../../web/stadiums/fukuari/pieces.js'
import { ahead } from '../../web/stadiums/fukuari/rows.js'
import { solids } from '../shared/rays.mjs'
import { finish, name, report, seatsOf } from '../shared/seats.mjs'

const chairs = data.shell.chairs.kinds
const BODY = { half: 0.2, front: 0.3, back: 0.1, low: -0.55, high: 0.1 }   // 座った人の体。目からの長さ（m）
const { cast, hit } = await solids('fukuari'), touched = new Map(), cells = new Map(), cell = (x, y) => Math.floor(x) * 1000 + Math.floor(y), touch = (seat, what) => touched.set(name(seat), what)
const people = seatsOf(stadium).map(seat => { const { deck } = blockOf(seat.block), { u, s } = toDeck(deck, seat.eye), [fx, fy] = ahead(deck, u, s); return { ...seat, fx, fy } })
for (const seat of people) {
  const { eye: { x, y, z }, fx, fy } = seat, c = cell(x, y), side = BODY.half + 0.06; cells.has(c) ? cells.get(c).push(seat) : cells.set(c, [seat])
  for (const down of [0, BODY.low / 2, BODY.low]) for (const [o, dx, dy, near] of [[{ x: x + fy * side, y: y - fx * side }, -fy, fx, side + BODY.half], [{ x, y }, fx, fy, BODY.front]]) if (cast({ ...o, z: z + down }, dx, dy, 0, near, 0) && !chairs[hit.name]) touch(seat, hit.name)
}
const { at, axis, info } = pieces.buildPieces().pipes
for (let k = 0; k < info.length; k += 12) {
  const n = Math.ceil(Math.hypot(axis[k], axis[k + 1], axis[k + 2]) / 0.05), round = info[k + 2]
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = [0, 1, 2].map(j => at[k + j] + axis[k + j] * i / n)
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) for (const seat of cells.get(cell(x + dx, y + dy)) ?? []) {
      const { eye, fx, fy } = seat, up = z - eye.z, front = (x - eye.x) * fx + (y - eye.y) * fy, aside = Math.abs((y - eye.y) * fx - (x - eye.x) * fy)
      if (up > BODY.low && up < BODY.high && front < BODY.front + round && front > -BODY.back - round && aside < BODY.half + round) touch(seat, '手すり')
    }
  }
}
if (process.argv.includes('--list')) for (const [seat, what] of touched) console.log(`  ${seat} ${what}`)
report('座った人の体に、壁・手すり・柱が入っていない', [...touched].map(([seat, what]) => `${seat} ${what}`), `${people.length} 席`)
finish()
