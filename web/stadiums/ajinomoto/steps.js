import { blocks, d, edgeOf, floorOf, lap, metresAt, stepOf } from './geometry.js'
import { at, clamp, facets, mix, shift } from './pen.js'

export const start = 133.35, turned = s => s < start ? s + lap : s, whole = [start, start + lap]

// 切り欠き。at(far) は、前の壁から far の線の上で切り取る範囲。
export const slot = (low, high, from, to) => ({ from, to, at: () => [turned(low), turned(high)] })
export const strip = (s, half, from, to) => ({ from, to, at: far => [shift(turned(s), -half, far), shift(turned(s), half, far)] })
// 折れ線 [[s, far], …] の内側。grow は、外へ広げる長さ（m）。
export function notch(line, grow = 0) {
  const lapped = line.reduce((sum, [s]) => sum + s, 0) / line.length < start ? lap : 0, points = line.map(([s, far]) => [s + lapped, far]), peak = Math.max(...points.map(p => p[1])), foot = points[0][1]
  return {
    from: foot, to: peak, at(far) {
      const level = clamp(far, foot + 1e-3, peak - 1e-3), hits = points.slice(1).flatMap(([s1, f1], i) => { const [s0, f0] = points[i]; return (f0 - level) * (f1 - level) <= 0 && f0 !== f1 ? [mix(s0, s1, (level - f0) / (f1 - f0))] : [] })
      return [shift(Math.min(...hits), -grow, level), shift(Math.max(...hits), grow, level)]
    }
  }
}

// 前の壁から far0〜far1 の帯を、切り欠きを除いて、縦の通路（lane）とそのほかに分ける。low と high は、手前と奥の線の上の s。
export function split([far0, far1], gaps, lanes = [], [from, to] = whole) {
  const middle = (far0 + far1) / 2, wide = p => p.high[0] - p.low[0] + p.high[1] - p.low[1], on = g => middle > g.from && middle < g.to
  const carve = (list, { at: range }, lane) => {
    const cut = [range(far0), range(far1)], [near, back] = cut
    return list.flatMap(p => {
      if (near[1] <= p.low[0] && back[1] <= p.low[1] || near[0] >= p.high[0] && back[0] >= p.high[1]) return [p]   // 届かない
      const [low, high] = [0, 1].map(side => cut.map((r, i) => clamp(r[side], p.low[i], p.high[i])))
      if (wide({ low, high }) < 1e-3) return [p]
      return [{ ...p, high: low }, ...lane ? [{ low, high, lane }] : [], { ...p, low: high }].filter(q => wide(q) > 1e-3)
    })
  }
  const open = gaps.filter(on).reduce((list, g) => carve(list, g), [{ low: [from, from], high: [to, to] }])
  return lanes.filter(on).reduce((list, lane) => carve(list, lane, lane), open)
}

const beds = [1, 2].map(tier => { const list = new Map(); for (const b of blocks) if (b.tier === tier) for (const [row, runs] of b.lines) { const k = stepOf(tier, b.area, row); list.set(k, [...list.get(k) ?? [], ...runs]) } return list })
export const lowerRuns = k => beds[0].get(k), upperRuns = k => beds[1].get(k)
function bed(quad, name, [far0, far1], z, a, b, runs) {
  const list = facets(Math.min(a[0], b[0]), Math.max(a[1], b[1]))
  for (let i = 1; i < list.length; i++) {
    const [f, g] = [list[i - 1], list[i]], middle = (f + g) / 2, corners = [[f, a, far0, 0], [g, a, far0, 0], [g, b, far1, 1], [f, b, far1, 1]].map(([s, range, far, v]) => [clamp(s, ...range), far, v])
    if (corners[1][0] - corners[0][0] + corners[2][0] - corners[3][0] < 1e-4) continue
    const [run, back] = runs.flatMap(r => [0, lap].filter(turn => middle - turn > r.low && middle - turn < r.high).map(turn => [r, turn]))[0] ?? []
    quad(name, ...corners.map(([s, far, v]) => run ? { ...at(s, far, z), u: (metresAt(s - back, run.far) - run.from) / run.chair + run.count - 0.5, v: run.count * 2 + v } : { ...at(s, far, z), v }))
  }
}

// 客席の段を1つ作る。lane の所には、踏み段を n 個はさむ。lane.first は、手前の段に踏み段が無い、いちばん下の列。z は [手前の床, この段の床, 次の段の床]。
// 縦の通路の u は、列の番号 × 8 ＋ 2 ＋ 横の位置（−0.5〜0.5）。スタンドの境の、壁の両側に階段がある所は、＋ 6 ＋ 横の位置（−1〜1）。v は段の鼻からの長さ（m）で、鼻の線を引かない面は 9。
export function step({ sheet, fin, quad }, [plain, aisle], pieces, [far0, far1], [before, z, after], { n, tread, row, fine, nose = true, runs }) {
  for (const { low, high, lane } of pieces) {
    const [a, b] = [[low[0], high[0]], [low[1], high[1]]]
    if (!lane) { if (z > before) sheet(plain, far0, before, a, far0, z, a); if (fine && runs) bed(quad, plain, [far0, far1], z, a, b, runs); else sheet(plain, far0, z, a, far1, z, b); continue }
    const steps = fine && after > z ? n : 0, cut = far => { const k = (far - far0) / (far1 - far0); return [mix(a[0], b[0], k), mix(a[1], b[1], k)] }, mark = (s, far, high) => { const [l, r] = lane.at(far); return at(s, far, high, row * 8 + (lane.border ? 6 : 2) + (s - (l + r) / 2) / (r - l) * (lane.border ? 2 : 1)) }
    const flat = (from, to, level, nose) => { const [p, q] = [cut(from), cut(to)], v = [nose ? 0 : 9, nose ? to - from : 9]; quad(aisle, { ...mark(p[0], from, level), v: v[0] }, { ...mark(p[1], from, level), v: v[0] }, { ...mark(q[1], to, level), v: v[1] }, { ...mark(q[0], to, level), v: v[1] }) }
    const rise = (far, from, to) => { const [p, q] = cut(far); quad(aisle, { ...at(p, far, from), v: 9 }, { ...at(q, far, from), v: 9 }, { ...at(q, far, to), v: 9 }, { ...at(p, far, to), v: 9 }) }
    if (z > before) rise(far0, fine && lane.first !== row ? mix(before, z, n / (n + 1)) : before, z)
    flat(far0, far1 - steps * tread, z, nose)
    for (let i = 1; i <= steps; i++) {
      const [from, to] = [far1 - (steps - i + 1) * tread, far1 - (steps - i) * tread], level = mix(z, after, i / (n + 1))
      rise(from, mix(z, after, (i - 1) / (n + 1)), level); flat(from, to, level)
      for (const k of [0, 1]) fin(aisle, cut(from)[k], from, [z, level], to, [z, level], cut(to)[k])
    }
  }
}
export const lowerStep = k => [edgeOf(1, k), edgeOf(1, k + 1)], upperStep = k => [edgeOf(2, k), edgeOf(2, k + 1)]
export const lowerFloor = k => k < 1 ? d.lower_front_floor : floorOf(1, Math.min(k, 31)), upperFloor = k => k < 1 ? d.upper_floor : floorOf(2, k)
