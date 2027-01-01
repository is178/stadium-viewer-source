// 選べる席のすべてで前がふさがっていないかと、客席や床に、向こうが見える穴が無いかを確かめる。動かない面は tools/<id>/solid.mjs が出す。
//   node scripts/check-view.mjs id [--list]（--list は、2割以上隠れる席を列ごとに、穴を全部並べる）
//   --from=変更前のプロジェクトの場所 を付けると、全席の目の位置と、15本のどの線が隠れるかを1本ずつ比較する。
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { globSync, readFileSync } from 'node:fs'
import { PITCH } from '../web/src/field.js'
import { solids } from '../tools/shared/rays.mjs'
import { finish, flatDistance, name, report, seatsOf } from '../tools/shared/seats.mjs'

const [id] = process.argv.slice(2), { default: stadium } = await import(`../web/stadiums/${id}/index.js`), { cast, hit, broken, known, holes: left, openCorners, names, parts, count } = await solids(id), seats = seatsOf(stadium), rad = Math.PI / 180
report('面の点が、全部数字', broken, `${count} 枚の三角形`)

// 1. ピッチの上の15か所へ線を引き、14 m 以内の動かない物に当たる割合を数える。
const targets = [-48, -24, 0, 24, 48].flatMap(x => [-30, 0, 30].map(y => ({ x: x + 0.01, y: y + 0.01, z: 0.3 }))), nearby = 14, most = 0.6
function trace(s, cast, hit) {
  let shut = 0, mask = 0
  for (const p of targets) {
    mask <<= 1
    const [x, y, z] = [p.x - s.eye.x, p.y - s.eye.y, p.z - s.eye.z], l = Math.hypot(x, y, z)
    if (cast(s.eye, x / l, y / l, z / l, nearby, true)) { shut++; mask |= 1; s.by = `${hit.far.toFixed(1)} m 先の ${hit.name}` }
  }
  s.hidden = shut / targets.length
  s.mask = mask
}
for (const s of seats) {
  trace(s, cast, hit)
  s.why = s.hidden > most ? known.find(k => k.at(s))?.why : ''
}
const from = process.argv.find(a => a.startsWith('--from='))
if (from) {
  const dir = from.slice('--from='.length)
  if (!dir) throw new Error('変更前のプロジェクトの場所を指定してください')
  const load = file => import(pathToFileURL(resolve(dir,file)))
  const { default: base } = await load(`web/stadiums/${id}/index.js`)
  const old = await (await load('tools/shared/rays.mjs')).solids(id)
  const key = s => JSON.stringify([s.block, s.row, s.t])
  const prior = new Map(seatsOf(base).map(s => [key(s),s]))
  const missing = [], moved = [], changed = []
  let lost = 0, gained = 0, compared = 0
  for (const seat of seats) {
    const before = prior.get(key(seat))
    if (!before) { missing.push('追加 ' + name(seat)); continue }
    prior.delete(key(seat))
    if (['x','y','z'].some(k => before.eye[k] !== seat.eye[k])) { moved.push(name(seat)); continue }
    trace(before, old.cast, old.hit)
    compared++
    if (before.mask === seat.mask) continue
    changed.push(name(seat))
    for (let i = 0; i < targets.length; i++) {
      const bit = 1 << (targets.length - i - 1)
      if (!((before.mask ^ seat.mask) & bit)) continue
      const down = seat.mask & bit
      if (down) lost++
      else gained++
      if (process.argv.includes('--list')) console.log(`  ${name(seat)} → ${targets[i].x},${targets[i].y} ${down ? '隠れた' : '見えるようになった'}`)
    }
  }
  for (const s of prior.values()) missing.push('削除 ' + name(s))
  report('変更前と同じ席を選べる', missing)
  report('変更前と目の位置が同じ', moved, `${compared}席で一致`)
  report('変更前と見切れる方向が同じ', changed, `${compared * targets.length}本のうち、隠れた ${lost}本、見えるようになった ${gained}本`)
}
const worst = seats.toSorted((a, b) => b.hidden - a.hidden), share = s => `${name(s)} ${Math.round(s.hidden * 100)}%（${s.by}）`, open = worst.filter(s => !s.why)
if (process.argv.includes('--list')) for (const [row, some] of Map.groupBy(worst.filter(s => s.hidden >= 0.2), s => `${stadium.stands[s.stand]} ${s.tier}階 ${s.row}列`)) console.log(`  ${row} ${some.length} 席、最大 ${share(some[0])}`)
report('前がほとんど見えない席が無い', open.filter(s => s.hidden > most).map(share), `${seats.length} 席。いちばん隠れる席は ${share(open[0])}${worst.length > open.length ? `。理由を書いて通した ${worst.length - open.length} 席は除く` : ''}`)

// 2. となり合う席の間で、足もとの床と、前の列の床から上がる段の面があるかを見る。通路は間に入り、出入口の幅（3 m より広い）は除く。面の継ぎ目に当たらないよう、横へ 2 cm ずつずらした3本で見る。
const rows = Map.groupBy(seats, s => `${s.block}/${s.row}`), torn = [], slide = [0, 0.02, -0.02], eyeAboveFloor = 1.2
for (const row of rows.values()) for (let i = 1; i < row.length; i++) {
  const [a, b] = [row[i - 1].eye, row[i].eye], wide = flatDistance(a, b), [sx, sy] = [(b.x - a.x) / wide, (b.y - a.y) / wide], middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  if (wide > 3 || known.some(k => k.at(row[i]) || k.at(row[i - 1]))) continue
  // 上から順に当たった面のうち、床の高さにいちばん近い物。椅子や、床の下の面を選ばない。
  const floorAt = (p, z) => {
    const want = z - eyeAboveFloor; let best = null
    for (const s of slide) for (let top = z; cast({ x: p.x + sx * s, y: p.y + sy * s, z: top }, 0, 0, -1, top - z + 2.4, false);) { top -= hit.far; if (best === null || Math.abs(top - want) < Math.abs(best - want)) best = top }
    return best
  }
  const floor = floorAt(middle, a.z), all = stadium.rows(row[i].block, row[i].t), before = rows.get(`${row[i].block}/${all[all.indexOf(row[i].row) - 1]}`)
  if (floor === null) { torn.push(`${name(row[i])} の横に床が無い`); continue }
  if (!before || wide > 1) continue
  const p = before.reduce((best, s) => flatDistance(s.eye, row[i].eye) < flatDistance(best.eye, row[i].eye) ? s : best).eye, side = Math.sign(sy * (middle.x - p.x) - sx * (middle.y - p.y)), [nx, ny] = [sy * side, -sx * side], deep = nx * (middle.x - p.x) + ny * (middle.y - p.y)
  if (deep > 1.6 || flatDistance(p, middle) > deep + 1) continue
  const from = { x: middle.x - nx * deep, y: middle.y - ny * deep }, low = floorAt(from, p.z)
  if (low !== null && floor - low > 0.1 && !slide.some(s => cast({ x: from.x + sx * s, y: from.y + sy * s, z: (low + floor) / 2 }, nx, ny, 0, deep + 0.6, false))) torn.push(`${name(row[i])} の前に段の面が無い`)
}

// 3. いちばん外の席をつないだ線より外へ、最後の列の床より低い所で抜ける光線と、何にも当たらずに地面の下へ行く光線を探す。
const rim = Array(360).fill(null)
for (const s of seats) { const i = Math.floor((Math.atan2(s.eye.y, s.eye.x) / rad + 360) % 360), r = Math.hypot(s.eye.x, s.eye.y); if (!rim[i] || r > rim[i].r) rim[i] = { r, ...s.eye } }
const walls = rim.map((a, i) => [a, rim[(i + 1) % 360]]).filter(([a, b]) => a && b && Math.hypot(a.x - b.x, a.y - b.y) < 8), inside = (x, y) => Math.abs(x) <= PITCH.length / 2 && Math.abs(y) <= PITCH.width / 2
function wayOut({ x, y }, dx, dy) {
  let best = null
  for (const [a, b] of walls) {
    const ex = b.x - a.x, ey = b.y - a.y, det = dx * ey - dy * ex, t = ((a.x - x) * ey - (a.y - y) * ex) / det, u = ((a.x - x) * dy - (a.y - y) * dx) / det
    if (t > 3 && u >= 0 && u <= 1 && (!best || t > best.t)) best = { t, floor: Math.min(a.z, b.z) - eyeAboveFloor - 0.15 }
  }
  return best
}
// 穴は、幅が 0.3 度（初めの画角で 6 画素）より広い物だけを数える。
const holes = new Map(), around = [[0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]]
function look(s, bearings, heights, beyond) {
  for (const bearing of bearings) {
    const dx = Math.cos(bearing * rad), dy = Math.sin(bearing * rad), out = wayOut(s.eye, dx, dy)
    if (!out) continue
    let last = 0
    for (const height of heights) {
      const slope = Math.tan(height * rad)
      if (s.eye.z + slope * out.t > out.floor) break
      const c = Math.cos(height * rad), down = slope < 0 ? (s.eye.z + 3) / -slope : Infinity, flat = Math.min(out.t + beyond, down), g = slope < 0 ? s.eye.z / -slope : Infinity
      if (g < flat && inside(s.eye.x + dx * g, s.eye.y + dy * g)) continue
      if (cast(s.eye, dx * c, dy * c, slope * c, flat / c, false)) { last = hit.far * c; continue }
      if (around.some(([turn, tilt]) => { const a = (bearing + turn) * rad, h = (height + tilt) * rad; return cast(s.eye, Math.cos(a) * Math.cos(h), Math.sin(a) * Math.cos(h), Math.sin(h), flat / c, false) })) continue
      const at = Math.min(last || out.t, out.t + 10, flat), p = [s.eye.x + dx * at, s.eye.y + dy * at, s.eye.z + slope * at], key = p.map(v => Math.round(v / 3)).join()
      if (!holes.has(key)) holes.set(key, { n: 0, text: `(${p.map(v => v.toFixed(1)).join(', ')}) のあたり。${s.air ?? name(s)} から 向き ${bearing}度 仰角 ${height}度` })
      holes.get(key).n++
    }
  }
}
const every = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step), spread = n => Array.from({ length: n }, (_, i) => seats[Math.floor((i + 0.5) * seats.length / n)]).filter(s => !known.some(k => k.at(s)))
const justOutside = 15, fromSeats = openCorners ? 1e4 : justOutside
for (const s of spread(16)) look(s, every(0, 359, 1), every(-24, 15, 0.75), fromSeats)
for (const s of spread(500)) look(s, every(7, 359, 24), [-75, -60, -48, -38, -30], fromSeats)
for (const x of [-30, 30]) for (const z of [6, 28]) look({ eye: { x, y: 0, z }, air: `ピッチの上 (${x}, 0, ${z})` }, every(0, 359.75, 0.25), every(-42, 32, 0.25), justOutside)
torn.push(...[...holes.values()].sort((a, b) => b.n - a.n).map(h => `${h.text}（${h.n} 本）`))
if (process.argv.includes('--list')) torn.forEach(text => console.log('  ' + text))
const limit = left?.most ?? 0
report('客席と床から向こうが見える穴の数', torn.length > limit ? torn : [], `${torn.length} か所（上限 ${limit}）${left ? '。' + left.why : ''}`)

finish()
