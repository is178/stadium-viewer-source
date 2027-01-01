// check-view.mjs に渡す、神戸の動かない面。床、壁、屋根、部屋と、背もたれの上まで。人と、細い小物は入れない。
import { readFileSync } from 'node:fs'
import { shapes } from '../../web/stadiums/kobe/build.js'
import { pieces } from '../../web/stadiums/kobe/pieces.js'
import { behind, cover, roof } from '../../web/stadiums/kobe/roof.js'
import { chairs } from '../../web/stadiums/kobe/rows.js'

export const { parts } = JSON.parse(readFileSync(new URL('../../data/kobe.json', import.meta.url)))
// add の3つ目は、向こうが透ける面（shapes.clear）かどうか。
export default add => {
  shapes.build((name, points) => add(name, points, shapes.clear.has(name)))
  chairs((name, points) => add(name, points))
  skylights((name, points) => add(name, points, true))
  seam(add)
}
const { axis, ribs } = roof
// 前後の骨組みの上の明るい帯は、3Dでは梁だけを描き、空がそのまま見える。閉めると全天候で使える屋根なので、実物には雨の入らない透ける板があるとみて、線の計算にだけ足す（屋根の高さと、日を通すことは roof.js の cover と同じ）。
function skylights(add) {
  const lit = (X, Y) => cover(X, axis + Y)?.through > 0, edge = (X, inn, out) => { for (let i = 0; i < 20; i++) { const m = (inn + out) / 2; if (lit(X, m)) inn = m; else out = m } return inn }
  // 帯の両わきごとに、板の始まりと終わりを探し、その間を分けて張る。升で区切ると、屋根の後ろの端に最大 0.5 m のすき間ができる。
  const line = X => { const ys = Array.from({ length: 1000 }, (_, i) => 20 + i / 10).filter(Y => lit(X, Y)), from = edge(X, ys[0], ys[0] - 0.1), to = edge(X, ys.at(-1), ys.at(-1) + 0.1), n = 24; return Array.from({ length: n + 1 }, (_, i) => { const Y = from + (to - from) * i / n; return [X, Y, cover(X, axis + Y).z] }) }
  for (const [a, b] of ribs.faces) { const [p, q] = [line(a + 0.01), line(b - 0.01)]; for (let i = 1; i < p.length; i++) for (const sx of [-1, 1]) for (const sy of [-1, 1]) add('roof_skylight', [p[i - 1], q[i - 1], q[i], p[i]].map(([X, Y, z]) => ({ x: sx * X, y: axis + sy * Y, z }))) }
}
// 天井の後ろの端と外の壁の間は、3Dでは 0.3 m あいている（席からは後ろのトラスに隠れて見えない）。雨が入るすき間ではないので、線の計算でだけふさぐ。
function seam(add) {
  const { line, deep, tall } = roof.rear, ends = line.map(([x]) => [behind(x, tall), behind(x, tall + 0.1, deep + 0.3)])
  for (let i = 1; i < ends.length; i++) for (const sx of [-1, 1]) for (const sy of [-1, 1]) add('roof_rear_cladding', [ends[i - 1][0], ends[i][0], ends[i][1], ends[i - 1][1]].map(([X, Y, z]) => ({ x: sx * X, y: axis + sy * Y, z })))
}
// 光線には入れない小物のうち、作った物の名前。parts との突き合わせに使う。
export const fittings = pieces.buildPieces().made
// 前がふさがって見えても、そのままにする席。
export const known = [
  { at: s => s.block === 'W2-55' && s.row >= 35, why: 'メイン2階の北の端の後ろの3段は、北の部屋と、上の階を支える壁のすぐ横（写真。向かいの隅から撮ったこの写真では、35段の半分と36・37段が、手すりと壁のかげで見えない）。座席図に番号がある' }
]
// 雨を止めない、屋根の骨組みと通路。
export const frame = ['roof_front_truss', 'roof_front_walk', 'roof_front_rail', 'roof_panel_brace', 'roof_panel_post', 'roof_rear_truss', 'mast_arm', 'roof_corner_brace', 'roof_ns_rear_truss']
// 骨組みの影と屋根の端が細かいので、横に 4 m おきで測る（9 m では日なたが 97.7%、5 m では屋根の札が 98% に届かない）。
export const gap = 4
