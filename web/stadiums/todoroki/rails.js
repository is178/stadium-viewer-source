import { K } from './kinds.js'
import { pairs } from './pen.js'
import { KIND } from '../../src/detail/mesh.js'

const up = ([x, y, z], h) => [x, y, z + h], long = ([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
// points は足もとの折れ線 [[x, y, z], …]。高さは足もとから測る（m）。
export const rail = (mesh, points, high, thick, colour) => { for (const [p, q] of pairs(points)) mesh.beam(up(p, high), up(q, high), thick, colour, KIND.steel) }

// 折れ線の上に、両端を含めて等しい間隔で並ぶ点。gap は目安の間隔、edge は両端を内へ寄せる長さ（m）。
export function along(points, gap, edge = 0) {
  const legs = pairs(points), total = legs.reduce((sum, leg) => sum + long(leg), 0) - 2 * edge, n = Math.max(1, Math.round(total / gap))
  return Array.from({ length: n + 1 }, (_, i) => { let left = edge + total * i / n; const [p, q] = legs.find(leg => long(leg) >= left - 1e-6 || (left -= long(leg), false)) ?? legs.at(-1), k = left / long([p, q]); return p.map((v, j) => v + (q[j] - v) * k) })
}
export const posts = (mesh, points, gap, [low, high], thick, colour, edge = 0) => { for (const p of along(points, gap, edge)) mesh.beam(up(p, low), up(p, high), thick, colour, KIND.steel) }

// gap と bar は棒の間隔と太さ、post と width は太い柱の間隔と太さ（m。0 なら柱は無し）。
export const grille = (bars, points, high, { gap, bar, post = 0, width = 0 }, colour) => sheet(bars, points, high, Math.round(gap * 100) + 100 * Math.round(bar * 1000) + 1e4 * Math.round(post * 10) + 1e6 * Math.round(width * 100), colour)
export const net = (bars, points, high, { gap, bar }, colour) => sheet(bars, points, high, -(Math.round(gap * 1000) + 1000 * Math.round(bar * 1000)), colour)
function sheet(bars, points, [low, high], code, colour) {
  let u = 0
  for (const [p, q] of pairs(points)) { const v = u + long([p, q]); bars.quad(up(p, low), up(q, low), up(q, high), up(p, high), colour, code, [u, low, v, low, v, high, u, high]); u = v }
}

export const GLYPHS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ>'
// [a, b, c, e] は、字の並び全体の四隅（見る人から見て、左下、右下、右上、左上）。colour は地の色で、字は白。
export function letters(mesh, text, [a, b, c, e], colour) {
  const at = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k)
  for (const [i, glyph] of [...text].entries()) { const [k0, k1] = [i, i + 1].map(v => v / text.length), cell = GLYPHS.indexOf(glyph) + 0.002; mesh.quad(at(a, b, k0), at(a, b, k1), at(e, c, k1), at(e, c, k0), colour, K.print, [cell, 0, cell + 0.996, 0, cell + 0.996, 1, cell, 1]) }
}

// at(左右, 奥行き, 高さ) は、椅子の背の足もとから測った場所（m）。奥行きは、背の方が正。
export function foldingChair(mesh, at, colour, frame) {
  mesh.quad(at(-0.2, -0.35, 0.43), at(0.2, -0.35, 0.43), at(0.2, 0, 0.41), at(-0.2, 0, 0.41), colour); mesh.quad(at(-0.2, 0.02, 0.55), at(0.2, 0.02, 0.55), at(0.2, 0.08, 0.82), at(-0.2, 0.08, 0.82), colour)
  for (const x of [-0.2, 0.2]) { mesh.beam(at(x, -0.38, 0), at(x, 0.08, 0.82), 0.025, frame, KIND.steel); mesh.beam(at(x, 0.05, 0), at(x, -0.33, 0.43), 0.025, frame, KIND.steel) }
}
