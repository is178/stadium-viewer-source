// 席と、壁や手すりを突き合わせる。席の数と壁の線は、別々の写真と図から決めた物なので、片方を直すと、席が壁に埋まるか、手すりが目の前に来る。
import stadium from '../../web/stadiums/ajinomoto/index.js'
import { alongAt, blocks, blockOf, ring, unring } from '../../web/stadiums/ajinomoto/geometry.js'
import { pieces } from '../../web/stadiums/ajinomoto/pieces.js'
import { KINDS } from '../../web/stadiums/ajinomoto/rows.js'
import { wings } from '../../web/stadiums/ajinomoto/wings.js'
import { pairs } from '../../web/src/pen.js'
import { solids } from '../shared/rays.mjs'
import { finish, name, report, seatsOf } from '../shared/seats.mjs'

// 会場は南北で同じ形なので、向かい合う区切りの、同じ列の席の数もそろう。座席図では、番号や印の字が輪郭に重なり、席が欠けて見える所がある。
const PAIR = { M: 'M', B: 'B', S: 'N' }, uneven = []
const APART = ['上層M181', '上層M201', '上層M261', '上層M281', '上層S121', '上層S141', '上層S181', '上層S201']   // 出入口の後ろの離れた2列（番号は片側にだけ続く）と、大きさの違う大型画面のわき
for (const b of blocks) {
  const other = blockOf(b.code.slice(0, 2) + PAIR[b.area] + ((PAIR[b.area] === 'N' ? 322 : 462) - b.first)); if (!other || APART.includes(b.code)) continue
  for (const row of new Set([...b.lines.keys(), ...other.lines.keys()])) { const [n, m] = [b, other].map(({ lines }) => (lines.get(row) ?? []).reduce((sum, run) => sum + run.count, 0)); if (Math.abs(n - m) > 1) uneven.push(`${b.code} の ${row}列 ${n} 席（${other.code} は ${m} 席）`) }
}
report('南北で向かい合う区切りの席の数が、列ごとに1席までしか違わない', uneven, `${blocks.length} の区切り。${APART.length} か所は除く`)

const least = 0.8, wrong = [], tight = []   // 席の真ん中から、壁の席の側の面まで（m）
const ends = blocks.filter(b => b.tier === 1).flatMap(b => [...b.lines].flatMap(([row, runs]) => runs.flatMap(run => [0, run.count - 1].map(i => ({ name: `${b.area}${run.first + i} の ${row}列`, ...ring(alongAt(run.from - i * run.chair, run.far), run.far) })))))
for (const { code, spot, inner: [from, to], bends, thick } of wings) {
  const faces = pairs([from, ...bends, to]).map(([u0, u1]) => {
    const [p, q, near] = [spot(u0, thick), spot(u1, thick), spot(u0, thick + 1)], long = Math.hypot(q.x - p.x, q.y - p.y), wide = Math.hypot(near.x - p.x, near.y - p.y)
    return ({ x, y }) => { const along = ((x - p.x) * (q.x - p.x) + (y - p.y) * (q.y - p.y)) / long; return along < -0.3 || along > long + 0.3 ? 9 : ((x - p.x) * (near.x - p.x) + (y - p.y) * (near.y - p.y)) / wide }
  })
  const beside = ends.map(seat => ({ ...seat, gap: Math.min(...faces.map(gap => gap(seat)).filter(gap => gap > -1.5)) })).filter(seat => seat.gap < 1.5)
  if (beside.length < 5) wrong.push(`${code} の壁に、となりの席が ${beside.length} つしか無い`)
  tight.push(`${code} ${Math.min(...beside.map(seat => seat.gap)).toFixed(2)}`); for (const seat of beside) if (seat.gap < least) wrong.push(`${seat.name}（${code} の壁まで ${seat.gap.toFixed(2)} m）`)
}
report(`門のわきの壁と、列の端の席の間が ${least} m より広い`, wrong, `いちばん狭い所は、${tight.join('、')} m`)

const BODY = { half: 0.2, front: 0.3, back: 0.1, low: -0.55, high: 0.1 }   // 座った人の体。目からの長さ（m）
const { cast, hit } = await solids('ajinomoto'), touched = new Map(), cells = new Map(), cell = (x, y) => Math.floor(x) * 1000 + Math.floor(y), touch = (seat, what) => touched.set(name(seat), what)
const people = seatsOf(stadium).map(seat => { const { s, far } = unring(seat.eye), ahead = ring(s, far - 1); return { ...seat, fx: ahead.x - seat.eye.x, fy: ahead.y - seat.eye.y } })
for (const seat of people) {
  const { eye: { x, y, z }, fx, fy } = seat, c = cell(x, y), side = BODY.half + 0.06; cells.has(c) ? cells.get(c).push(seat) : cells.set(c, [seat])
  for (const down of [0, BODY.low / 2, BODY.low]) for (const [o, dx, dy, near] of [[{ x: x + fy * side, y: y - fx * side }, -fy, fx, side + BODY.half], [{ x, y }, fx, fy, BODY.front]]) if (cast({ ...o, z: z + down }, dx, dy, 0, near, 0) && !KINDS[hit.name]) touch(seat, hit.name)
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
