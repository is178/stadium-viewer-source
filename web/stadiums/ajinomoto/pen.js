import { alongAt, arcEnds, lap, metresAt, ring } from './geometry.js'

export const mix = (a, b, k) => a + (b - a) * k, clamp = (v, low, high) => Math.max(low, Math.min(high, v))
// 輪の座標の点。u は、模様に使う横の長さ（m）。
export const at = (s, far, z, u = metresAt(s, far)) => ({ ...ring(s, far), z, u })
// 同じ点を、小物（Mesher、手すり、札）に渡す [x, y, z] で。
export const point = (s, far, z) => { const { x, y } = ring(s, far); return [x, y, z] }
export const shift = (s, metres, far) => alongAt(metresAt(s, far) + metres, far)
// 輪の上で、メインかバックの側の、x が分かっている所の s。
export function sAt(x, far, main = true) {
  let [low, high] = [lap / 2, lap]
  for (let i = 0; i < 50; i++) { const s = (low + high) / 2; if (ring(main ? s : lap - s, far).x < x) low = s; else high = s }
  return main ? low : lap - low
}
// 屋根の柱の線。一周で 82 本。
const spans = [30, 11, 30, 11], ends = [...arcEnds, arcEnds[0] + lap]
export const columns = spans.flatMap((n, i) => Array.from({ length: n }, (_, k) => mix(ends[i], ends[i + 1], k / n)))
const middles = columns.map((s, i) => (s + (columns[i + 1] ?? columns[0] + lap)) / 2), bends = columns.flatMap((s, i) => i < 30 || i > 40 && i < 71 ? [s, middles[i]] : [s])
const laps = [-lap, 0, lap].flatMap(turn => bends.map(s => s + turn))
// list は小さい順。
const between = list => (from, to) => {
  let first = 0; while (list[first] <= from + 0.02) first++
  let end = first; while (list[end] < to - 0.02) end++
  return [from, ...list.slice(first, end), to]
}
export const facets = between(laps)
export const straight = between([-lap, 0, lap].flatMap(turn => columns.map(s => s + turn)))
export function wallAt(s, far, z) {
  const from = columns[0], t = (s - from) % lap, on = from + (t < 0 ? t + lap : t), i = columns.findLastIndex(c => c <= on), [a, b] = [columns[i], columns[i + 1] ?? from + lap], [p, q] = [ring(a, far), ring(b, far)], k = (on - a) / (b - a)
  return { x: mix(p.x, q.x, k), y: mix(p.y, q.y, k), z, u: metresAt(s, far) }
}
export const path = (from, to, far, z) => facets(from, to).map(s => point(s, far, z))

const across = (p, q) => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z)
export const pen = add => {
  // 点は { x, y, z, u, v }。u が無ければ辺の長さ、v が無ければ、初めの2点を 0、後の2点を 1 にする。
  function quad(name, ...p) {
    const wide = [0, across(p[0], p[1]), across(p[3], p[2]), 0]
    add(name, p, p.flatMap((q, i) => [q.u ?? wide[i], q.v ?? i >> 1]))
  }
  // 手前の線 [a0, c0] と奥の線 [a1, c1]（どちらも s）の間の面。u は、輪に直角な目地がまっすぐになるように、まん中の線の上で測る。
  function sheet(name, far0, z0, [a0, c0], far1, z1, [a1, c1], cut = facets) {
    const list = cut(Math.min(a0, a1), Math.max(c0, c1)), far = (far0 + far1) / 2
    for (let i = 1; i < list.length; i++) {
      const [f, g] = [list[i - 1], list[i]], [a, b, c, e] = [clamp(f, a0, c0), clamp(g, a0, c0), clamp(g, a1, c1), clamp(f, a1, c1)]
      if (b - a + c - e > 1e-4) quad(name, at(a, far0, z0, metresAt(a, far)), at(b, far0, z0, metresAt(b, far)), at(c, far1, z1, metresAt(c, far)), at(e, far1, z1, metresAt(e, far)))
    }
  }
  const band = (name, far0, z0, far1, z1, from, to, cut) => sheet(name, far0, z0, [from, to], far1, z1, [from, to], cut)
  // 輪に直角に立つ面。
  const fin = (name, s, far0, [low0, high0], far1, [low1, high1], s1 = s) => quad(name, at(s, far0, low0, far0), at(s1, far1, low1, far1), at(s1, far1, high1, far1), at(s, far0, high0, far0))
  return {
    quad, sheet, band, fin,
    // 断面の線 [[far, z, その線から先の名前], …] を、輪に沿って引き伸ばす。
    sweep(name, from, to, line, cut) { for (let i = 1; i < line.length; i++) band(line[i - 1][2] ?? name, line[i - 1][0], line[i - 1][1], line[i][0], line[i][1], from, to, cut) },
    // 輪に沿った箱。
    block(name, [from, to], [far0, far1], [low, high], bottom = true) {
      band(name, far0, low, far0, high, from, to); band(name, far1, low, far1, high, from, to); band(name, far0, high, far1, high, from, to); if (bottom) band(name, far0, low, far1, low, from, to)
      for (const s of [from, to]) fin(name, s, far0, [low, high], far1, [low, high])
    },
    // まっすぐな箱。move で、置く場所へ移す。
    box(name, [x0, x1], [y0, y1], [z0, z1], move = (x, y, z) => ({ x, y, z })) {
      const p = (x, y, z, u) => ({ ...move(x, y, z), u })
      for (const y of [y0, y1]) quad(name, p(x0, y, z0, x0), p(x1, y, z0, x1), p(x1, y, z1, x1), p(x0, y, z1, x0))
      for (const x of [x0, x1]) quad(name, p(x, y0, z0, y0), p(x, y1, z0, y1), p(x, y1, z1, y1), p(x, y0, z1, y0))
      for (const z of [z0, z1]) quad(name, p(x0, y0, z, x0), p(x1, y0, z, x1), p(x1, y1, z, x1), p(x0, y1, z, x0))
    },
    // 折れ線 [{ x, y, low, high }, …] の上に立つ壁。
    fence(name, line) {
      let u = 0
      for (let i = 1; i < line.length; i++) {
        const [p, q] = [line[i - 1], line[i]], next = u + Math.hypot(q.x - p.x, q.y - p.y)
        quad(name, { ...p, z: p.low, u }, { ...q, z: q.low, u: next }, { ...q, z: q.high, u: next }, { ...p, z: p.high, u }); u = next
      }
    }
  }
}
export const coarse = (draw, fine) => fine ? draw : { ...draw, sheet: (...list) => draw.sheet(...list, (from, to) => [from, to]) }
