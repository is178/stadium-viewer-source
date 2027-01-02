import stadium from '../../web/stadiums/shimizu/index.js'
import { blockOf, blocks } from '../../web/stadiums/shimizu/geometry.js'
import { pieces } from '../../web/stadiums/shimizu/pieces.js'
import { next } from '../../web/src/steps.js'
import { groups } from '../../web/src/words.js'
import { solids } from '../shared/rays.mjs'
import { finish, name, report, seatsOf } from '../shared/seats.mjs'

const seats = seatsOf(stadium)
const outside = [], crossed = [], missing = []
for (const seat of seats) {
  const { eye: p, block, row } = seat, back = stadium.map.at(stadium.map.place(seat), true), q = stadium.eye(back)
  if (back.block !== block || back.row !== row || Math.hypot(q.x - p.x, q.y - p.y) > 0.01) outside.push(name(seat))
}
for (const b of blocks) for (const [r, { runs }] of b.lines) {
  const rows = seats.filter(s => s.block === b.code && s.row === r)
  if (rows.length !== runs.reduce((n, run) => n + run.count, 0)) missing.push(b.code + '-' + r)
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1].eye, c = rows[i].eye
    if (Math.hypot(a.x - c.x, a.y - c.y) < 0.39) crossed.push(name(rows[i]))
  }
}
report('座席図から同じ席に戻れる', outside, seats.length + '席')
report('通路の端まで席を選べる', missing)
report('同じ列で隣の人の肩が重ならない', crossed)
report('同じスタンドの同じ段で券種を選び分けられる', groups(stadium).filter(([, list]) => new Set(list.map(b => b.label ?? b.code)).size !== list.length).map(([place]) => place))

const jumped = [], stuck = []
for (const seat of seats) {
  if (seat.stand === 'main' && seat.tier === 1) {
    for (const go of ['left', 'right']) {
      const to = next(stadium, seat, go)
      if (to && to.row > 8) jumped.push(name(seat))
    }
  }
  if (seat.block === 'SSS' && seat.row === 9 && next(stadium, seat, 'front')?.row !== 8) stuck.push(name(seat))
}
report('メイン前段で左右に動いても横通路を越えない', jumped)
report('SSSの最前列から前へ押すと横通路の向こうの8列へ移る', stuck)

const BODY = { half: 0.2, front: 0.3, back: 0.1, low: -0.55, high: 0.1 }   // 座った人の体。目からの長さ（m）
const { cast, hit } = await solids('shimizu'), touched = new Map(), cells = new Map(), cell = (x, y) => Math.floor(x) * 1000 + Math.floor(y), touch = (seat, what) => touched.set(name(seat), what)
const people = seats.map(seat => { const { c: fx, s: fy } = blockOf(seat.block).deck; return { ...seat, fx, fy } })
for (const seat of people) {
  const { eye: { x, y, z }, fx, fy } = seat, c = cell(x, y), side = BODY.half + 0.06; cells.has(c) ? cells.get(c).push(seat) : cells.set(c, [seat])
  for (const down of [0, BODY.low / 2, BODY.low]) for (const [o, dx, dy, near] of [[{ x: x + fy * side, y: y - fx * side }, -fy, fx, side + BODY.half], [{ x, y }, fx, fy, BODY.front]]) if (cast({ ...o, z: z + down }, dx, dy, 0, near, 0) && !hit.name.startsWith('seat_')) touch(seat, hit.name)
}
const { at, axis, info } = pieces.buildPieces().pipes
for (let k = 0; k < info.length; k += 12) {
  const n = Math.ceil(Math.hypot(axis[k], axis[k + 1], axis[k + 2]) / 0.05), round = info[k + 2]
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = [0, 1, 2].map(j => at[k + j] + axis[k + j] * i / n)
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) for (const seat of cells.get(cell(x + dx, y + dy)) ?? []) {
      const { eye, fx, fy } = seat, up = z - eye.z, ahead = (x - eye.x) * fx + (y - eye.y) * fy, aside = Math.abs((y - eye.y) * fx - (x - eye.x) * fy)
      if (up > BODY.low && up < BODY.high && ahead < BODY.front + round && ahead > -BODY.back - round && aside < BODY.half + round) touch(seat, '手すり')
    }
  }
}
report('座った人の体に、壁と手すりが入っていない', [...touched].map(([seat, what]) => `${seat} ${what}`), `${people.length} 席`)
finish()
