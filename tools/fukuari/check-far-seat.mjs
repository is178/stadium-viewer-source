// 遠くの座面（far-chairs の sheets）が、近くの丸い座面と同じくらい見えるかを、8方向×2つの高さから比べる。
// 段の踏み面と上がる面に隠れる分も数える。座面を斜めの板1枚で表すと、後ろの高い席からは段に隠れて見えなくなる。
// 断面（後ろへ y・上へ z）で見る。段は x の向きに一様なので、隠れるかどうかは断面の中で決まる。面積 = 幅 × 断面の長さ × 目へ向く成分。
// 近い形は chair.js の round（座面の上の線と、前の縁の厚さ 0.04 m）と、座面の下の柱（幅 0.06 m）。席の印から後ろの上がる面までは 0.25 m と置いた（推定）。
// node tools/fukuari/check-far-seat.mjs    比が 0.5〜2 を外れる向きがあれば FAIL
import { CHAIRS, round } from '../../web/stadiums/fukuari/chair.js'
import { stadium } from '../../web/stadiums/fukuari/geometry.js'

const D = stadium.dims.row_depth.value, R = stadium.dims.riser.value, GAP = 0.25
const steps = []   // 段の断面の線分 [[y0, z0], [y1, z1]]
for (let k = -4; k <= 4; k++) { const y = GAP + k * D, z = k * R; steps.push([[y - D, z], [y, z]], [[y, z], [y, z + R]]) }
const cross = (a, b) => a[0] * b[1] - a[1] * b[0]
function hidden(p, v) {
  for (const [a, b] of steps) {
    const e = [b[0] - a[0], b[1] - a[1]], den = cross(v, e)
    if (Math.abs(den) < 1e-12) continue
    const w = [a[0] - p[0], a[1] - p[1]], t = cross(w, e) / den, s = cross(w, v) / den
    if (t > 1e-6 && s >= 0 && s <= 1) return true
  }
  return false
}
// 断面の線分を細かく分け、目へ向く成分を足す。parts は [[y0, z0], [y1, z1], 幅]
function seen(parts, ey, ez) {
  const len = Math.hypot(ey, ez), v = [ey / len, ez / len]
  let sum = 0
  for (const [a, b, w] of parts) for (let i = 0; i < 40; i++) {
    const t = (i + 0.5) / 40, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = [(b[0] - a[0]) / 40, (b[1] - a[1]) / 40]
    if (!hidden(p, v)) sum += w * Math.abs(cross(d, [ey, ez]))
  }
  return sum
}
const near = []
for (let i = 1; i < round.length; i++) { const [y0, z0, h0] = round[i - 1], [y1, z1, h1] = round[i]; near.push([[y0, z0], [y1, z1], h0 + h1]) }   // 座面の裏は上の面に隠れるので数えない
near.push([[round[0][0], round[0][1] - 0.04], [round[0][0], round[0][1]], 2 * round[0][2]], [[-0.13, 0.02], [-0.13, 0.39], 0.06])
const far = CHAIRS.seat_south.far.sheets.map(({ from, to, half }) => [from, to, half[0] + half[1]])

let bad = []
const lines = []
for (const lift of [20, 35]) for (let turn = 0; turn < 360; turn += 45) {
  const el = lift * Math.PI / 180, az = turn * Math.PI / 180, ey = -Math.cos(az) * Math.cos(el), ez = Math.sin(el)   // turn 0 は正面（目が前にいる）、180 は後ろ
  const a = seen(near, ey, ez), b = seen(far, ey, ez), ratio = b / Math.max(a, 1e-9)
  lines.push(`  高さ ${lift}° 向き ${String(turn).padStart(3)}°  近い ${a.toFixed(4)}  遠い ${b.toFixed(4)}  比 ${ratio.toFixed(2)}`)
  if (a < 0.005 && b < 0.005) { lines[lines.length - 1] += '（近いのも遠いのも段に隠れる）'; continue }
  if (ratio < 0.5 || ratio > 2) bad.push(`${lift}°・${turn}°（比 ${ratio.toFixed(2)}）`)
}
console.log(lines.join('\n'))
console.log(bad.length ? `FAIL 遠くの座面の見える面積が、近い形の 0.5〜2 倍を外れる向き：${bad.join('、')}` : 'PASS 遠くの座面は、8方向×2つの高さで、近い形の 0.5〜2 倍の面積が見える')
process.exitCode = bad.length ? 1 : 0
