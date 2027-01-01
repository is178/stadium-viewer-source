// 手すりと、置くだけの物を作る道具。点は [x, y, z]（ピッチの座標、m）。
import { facing, lap, stadium } from './geometry.js'
import { columns, mix, point } from './pen.js'
import { KIND } from '../../src/detail/mesh.js'
import { pairs } from '../../src/pen.js'
import { albedo } from '../../src/detail/shade.js'

export const S = stadium.shell.rails
export const ink = Object.fromEntries(Object.entries(S.colours).map(([name, hex]) => [name, albedo(parseInt(hex.slice(1), 16), { seat: 0.34, back: 0.13 }[name] ?? 1.9)]))

export const lift = ([x, y, z], up) => [x, y, z + up], between = (p, q, k) => p.map((v, i) => mix(v, q[i], k)), reach = (p, q) => Math.hypot(...q.map((v, i) => v - p[i]))
export const unit = v => { const long = Math.hypot(...v); return v.map(x => x / long) }, aim = (p, q) => unit(q.map((v, i) => v - p[i]))
export const heading = (p, q) => { const long = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / long, (q[1] - p[1]) / long] }
// 輪に沿って、s の増える方への向き。ピッチを向いて座る人の、左手の方。
export const wayAt = s => { const turn = facing(s); return [-Math.sin(turn), Math.cos(turn)] }
export const step = ([x, y, z], [a, b], along, inward = 0, up = 0) => [x + a * along - b * inward, y + b * along + a * inward, z + up]

export const stick = (mesh, p, q, wide, colour, look) => mesh.pipes.add(p, q, wide / 2, colour, look)
// 折れ線に沿う1本の棒。bend があれば、その長さだけ、角を丸く曲げる。count が 0 なら、斜めに切って突き合わせた、とがった角。
export function pipe(mesh, line, wide, colour, bend = 0, count = 4) {
  if (!bend) { for (const [p, q] of pairs(line)) stick(mesh, p, q, wide, colour); return }
  let last = line[0]
  for (let i = 1; i < line.length - 1; i++) {
    const [p, c, q] = line.slice(i - 1, i + 2), [a, b] = [p, q].map(end => between(c, end, Math.min(0.5, bend / reach(c, end))))
    const at = t => a.map((v, k) => (1 - t) ** 2 * v + 2 * t * (1 - t) * c[k] + t * t * b[k]), way = t => { const v = a.map((v, k) => (1 - t) * (c[k] - v) + t * (b[k] - c[k])), long = Math.hypot(...v); return v.map(x => x / long) }
    stick(mesh, last, a, wide, colour, { round: [i > 1 ? 0 : 1, 0] })
    if (!count) { const sum = way(0).map((v, k) => v + way(1)[k]), long = Math.hypot(...sum), slant = sum.map(v => v / long); stick(mesh, a, c, wide, colour, { ways: [way(0), slant], round: [0, 0] }); stick(mesh, c, b, wide, colour, { ways: [slant, way(1)], round: [0, 0] }) }
    for (let k = 0; k < count; k++) { const [s, t] = [k / count, (k + 1) / count]; stick(mesh, at(s), at(t), wide, colour, { ways: [way(s), way(t)], round: [0, 0] }) }
    last = b
  }
  stick(mesh, last, line.at(-1), wide, colour, { round: [line.length > 2 ? 0 : 1, 1] })
}

// 向き way に長い、まっすぐな箱。size は [向きに沿って, 直角に, 高さ]。
export const box = (mesh, p, way, size, colour, kind = KIND.plain) => { const [a, b, c] = size.map(v => v / 2); mesh.box(p, [way[0] * a, way[1] * a, 0], [-way[1] * b, way[0] * b, 0], [0, 0, c], colour, kind) }
const { plate: [thin, slit, deep], pair, cut, gap: usual } = S.post, corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
export function post(mesh, p, way, [low, high], colour, neck) {
  const end = high - (neck?.[0] ?? 0)
  for (const side of [-1, 1]) corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4], facesSlit = a[0] === -side && b[0] === -side, at = ([i, j], z) => step(p, way, side * (slit + thin) / 2 + i * thin / 2, j * deep / 2, z)
    if (!facesSlit) mesh.quad(at(a, low), at(b, low), at(b, end), at(a, end), colour, KIND.steel)
    if (neck && !i) mesh.quad(...corners.map(c => at(c, end)), colour, KIND.steel)
  })
  if (neck) { const long = neck[0] - neck[1] + neck[2]; box(mesh, lift(p, high - neck[1] - long / 2), way, [slit, slit, long], colour, KIND.steel) }
}
// 支柱の頭から席の側へ出て、上の棒を受ける2本の腕。low は付け根の高さ、[back, high] は先の、支柱の芯からの奥行きと高さ、tall は腕の太さ。
export function arms(mesh, p, way, low, [back, high], tall, colour) {
  const at = (m, [out, up]) => step(p, way, m, -out, up), long = Math.hypot(back, high - low), [a, b] = [back / long * tall / 2, (high - low) / long * tall / 2], [over, under] = [1, -1].map(k => [[-b * k, low + a * k], [back - b * k, high + a * k]])
  for (const side of [-1, 1]) {
    for (const m of [slit / 2, slit / 2 + thin]) mesh.quad(at(side * m, over[0]), at(side * m, over[1]), at(side * m, under[1]), at(side * m, under[0]), colour, KIND.steel)
    mesh.quad(at(side * slit / 2, over[0]), at(side * (slit / 2 + thin), over[0]), at(side * (slit / 2 + thin), over[1]), at(side * slit / 2, over[1]), colour, KIND.steel)
  }
  box(mesh, step(p, way, 0, -back, high), way, [slit + 2 * thin, tall * 1.1, tall * 0.7], ink.clamp)
}
const mouth = (mesh, p, way, wide, colour) => { const rim = Array.from({ length: 8 }, (_, k) => { const turn = (k + 0.5) * Math.PI / 4; return step(p, way, 0, Math.cos(turn) * wide / 2, Math.sin(turn) * wide / 2) }); for (const k of [0, 2, 4]) mesh.quad(rim[0], rim[k + 1], rim[k + 2], rim[(k + 3) % 8], colour, KIND.steel) }
function path(line) {
  const legs = pairs(line), stops = legs.reduce((sums, leg) => [...sums, sums.at(-1) + reach(...leg)], [0])
  const at = far => { let k = 0; while (k < legs.length - 1 && far > stops[k + 1]) k++; return { p: between(...legs[k], (far - stops[k]) / reach(...legs[k])), way: heading(...legs[k]), far } }
  return { total: stops.at(-1), at, part: (from, to) => [at(from).p, ...line.filter((_, i) => stops[i] > from + 1e-3 && stops[i] < to - 1e-3), at(to).p] }
}
// 折れ線の上に gap ごとに並ぶ点と、その所の向き。inset は、両端からの控え。
export function spots(line, gap, [from, to] = [0, 0]) {
  const { total, at } = path(line), n = Math.max(1, Math.round((total - from - to) / gap))
  return Array.from({ length: n + 1 }, (_, i) => at(mix(from, total - to, i / n)))
}
// 手すり1続き。bars は [足もとの線からの高さ, 径] で、上から順。leg は、支柱が丸棒のときの径。inset は、両端から最初の支柱まで（null なら、その端に支柱を立てない）。
// 板の支柱では、2本目からの棒は、板の外の面で止まり、板のすき間には無い。split なら、1本目もそうなる。
// open の端は、伸縮の切れ目で、管の平らな口が見える。turn は、角で次の手すりとつながる端の、棒を斜めに切る向き。seam なら、いちばん上の棒を、まん中の支柱の上で突き合わせた細い線を入れる。
export function fence(mesh, line, { bars, foot = 0, gap = usual, leg, inset = [0, 0], cuts = [0, 0], open = [], turn = [], split, seam, neck, legs = true, extra }, colour) {
  const { total, part, at } = path(line), feet = spots(line, gap, inset.map(v => v ?? 0)).slice(inset[0] === null ? 1 : 0, inset[1] === null ? -1 : undefined), half = slit / 2 + thin
  const whole = [cuts[0], total - cuts[1]], cut = [whole[0], ...feet.flatMap(({ far }) => [far - half, far + half]), whole[1]]
  const butt = seam ? feet[feet.length >> 1].far : null, joined = butt === null ? whole : [whole[0], butt - 0.0007, butt + 0.0007, whole[1]]
  bars.forEach(([up, wide], i) => {
    const flat = (i || split) && !leg, stops = flat ? cut : joined
    for (let k = 0; k < stops.length; k += 2) if (stops[k + 1] > stops[k]) {
      const run = pairs(part(stops[k], stops[k + 1])), shut = [flat || k > 0 || open[0], flat || k + 2 < stops.length || open[1]]
      run.forEach(([p, q], j) => {
        const slant = [!k && !j && turn[0], k + 2 === stops.length && j === run.length - 1 && turn[1]], round = [j > 0 || !shut[0], j < run.length - 1 || !shut[1]]
        stick(mesh, lift(p, up), lift(q, up), wide, colour, { ways: slant.map(way => way || aim(p, q)), round: round.map((on, end) => on && !slant[end] ? 1 : 0) })
      })
    }
    whole.forEach((far, end) => { if (open[end]) { const { p, way } = at(far); mouth(mesh, lift(p, up), end ? way : way.map(v => -v), wide, colour) } })
    if (!i && seam) stick(mesh, lift(at(butt - 0.0007).p, up), lift(at(butt + 0.0007).p, up), wide, ink.dark, { round: [0, 0] })
  })
  const [top, wide] = bars[0]
  if (legs) for (const { p, way } of feet) {
    if (leg) stick(mesh, lift(p, foot), lift(p, top - wide * 0.3), leg, colour, { round: [0, 0] }); else post(mesh, p, way, [foot, top - (neck ? 0 : wide * 0.3)], colour, neck)
    extra?.(p, way)
  }
}

export const joints = [-lap, 0, lap].flatMap(turn => columns.map(s => s + turn))
// from から to までを、伸縮の切れ目（屋根の柱の線）で分ける。切れ目から切れ目までは、輪に沿わずまっすぐ。
export function straights(from, to, far, z, { closed = false, more = [] } = {}) {
  const stops = [from, ...[...joints, ...more].filter(s => s > from + 0.4 && s < to - 0.4).sort((a, b) => a - b), to]
  return pairs(stops).map(([a, b], i) => ({ line: [point(a, far, z), point(b, far, z)], joint: [closed || i > 0, closed || i < stops.length - 2] }))
}
export const jointed = (joint, end) => ({ inset: joint.map(on => on ? pair / 2 : end), cuts: joint.map(on => on ? cut / 2 : 0) })

// 置くだけの椅子。p は座の真ん中の床の点、way は座る人の右手から左手への向き。
export function chair(mesh, p, way, { seat, back: [foot, back], wide, deep, leg, curve }, colours, rails = true) {
  const at = (x, y, z) => step(p, way, x * wide / 2, y * deep / 2, z), thick = 0.018, bow = x => 2 * curve / deep * (1 - x * x), strips = pairs([-1, -0.5, 0, 0.5, 1])
  const pan = (x, y, low = 0) => at(x * (y < -0.9 ? 0.96 : 1), y < -0.9 ? y - bow(x) : y, seat - low - 0.012 * (1 - x * x) * (1 - y * y) - (y > 0.9 ? 0.02 : 0))
  for (const [a, b] of strips) {
    for (const [y0, y1] of pairs([-1, 0, 0.6, 1])) mesh.quad(pan(a, y1), pan(b, y1), pan(b, y0), pan(a, y0), colours.seat, KIND.plain)
    mesh.quad(pan(a, 1, thick), pan(b, 1, thick), pan(b, -1, thick), pan(a, -1, thick), colours.back, KIND.plain); mesh.quad(pan(a, 1, thick), pan(b, 1, thick), pan(b, 1), pan(a, 1), colours.seat, KIND.plain); mesh.quad(pan(a, -1, thick), pan(b, -1, thick), pan(b, -1), pan(a, -1), colours.back, KIND.plain)
    const rest = (x, up, out) => at(x * 1.05, -0.98 - 0.2 * up - out - bow(x), foot + (back - foot - (Math.abs(x) > 0.9 ? 0.012 : 0)) * up)
    for (const out of [0, 0.05]) mesh.quad(rest(a, 0, out), rest(b, 0, out), rest(b, 1, out), rest(a, 1, out), colours.back, KIND.plain)
    mesh.quad(rest(a, 1, 0.05), rest(b, 1, 0.05), rest(b, 1, 0), rest(a, 1, 0), colours.back, KIND.plain)
  }
  for (const side of [-1, 1]) {
    for (const [top, foot] of [[0.8, 1], [-0.8, -1.02]]) stick(mesh, at(side * 0.96, top, seat - thick), at(side, foot, 0.02), leg * 0.7, colours.frame)
    if (rails) stick(mesh, at(side, 1.04, 0.02), at(side, -1.06, 0.02), leg * 1.8, colours.leg)
  }
}
