import stadium from '../../../data/ajinomoto.json' with { type: 'json' }

export { stadium }
export const d = Object.fromEntries(Object.entries(stadium.dims).map(([key, dim]) => [key, dim.value]))

// 一周の輪。s は、前の壁の上を、北の中央からバックの側へ測った長さ。far は、前の壁から外への距離（m）。
const { centre: [x0, y0], end, side } = stadium.ring, half = side.half_angle * Math.PI / 180, endArc = end.radius * (Math.PI / 2 - half), quarter = endArc + side.radius * half
export const lap = 4 * quarter
const arcs = [[end.offset, 0, end.radius], [0, -side.offset, side.radius], [-end.offset, 0, end.radius], [0, side.offset, side.radius]].map(([x, y, radius], i) => ({ x: x0 + x, y: y0 + y, radius, middle: i * quarter, turn: i * Math.PI / 2 }))
export const arcEnds = [-endArc, endArc, 2 * quarter - endArc, 2 * quarter + endArc]
export const wrap = s => ((s + endArc) % lap + lap) % lap - endArc
const arcOf = along => {
  for (let i = arcEnds.length - 1; i >= 0; i--) if (arcEnds[i] <= along) return arcs[i]
}
// 輪に直角な、外の向き（+x から +y への角度、ラジアン）。一周して戻っても、続いた数になる。
const turnAt = (s, along, arc) => arc.turn + (along - arc.middle) / arc.radius + Math.round((s - along) / lap) * 2 * Math.PI
export const facing = s => { const along = wrap(s); return turnAt(s, along, arcOf(along)) }
export function ring(s, far) {
  const along = wrap(s), arc = arcOf(along), turn = turnAt(s, along, arc), r = arc.radius + far
  return { x: arc.x + r * Math.cos(turn), y: arc.y + r * Math.sin(turn) }
}
export function unring({ x, y }) {
  const over = Math.abs(x - x0) - end.offset, across = Math.abs(y - y0), onEnd = Math.atan2(Math.abs(x - x0), across + side.offset) > half
  const arc = onEnd ? arcs[x > x0 ? 0 : 2] : arcs[y > y0 ? 1 : 3], turn = Math.atan2(y - arc.y, x - arc.x), off = (turn - arc.turn + 5 * Math.PI) % (2 * Math.PI) - Math.PI
  return { s: wrap(arc.middle + off * arc.radius), far: (onEnd ? Math.hypot(over, across) : Math.hypot(x - arc.x, y - arc.y)) - arc.radius }
}
// 前の壁から far 後ろの線に沿って測った長さ（m）と、その逆。
export const metresAt = (s, far) => s + far * facing(s)
const endTurns = arcEnds.map(facing)
const endMetres = (i, far) => arcEnds[i] + far * endTurns[i]
export function alongAt(metres, far) {
  const whole = lap + 2 * Math.PI * far, laps = Math.floor((metres - endMetres(0, far)) / whole), left = metres - laps * whole
  let i = arcEnds.length - 1
  while (i > 0 && endMetres(i, far) > left + 1e-9) i--
  return laps * lap + arcEnds[i] + (left - endMetres(i, far)) / (1 + far / arcs[i].radius)
}

export const stepOf = (tier, area, row) => row + (tier === 1 ? +(area === 'M' && row > 10) : +(row > 4))
export const edgeOf = (tier, step) => (tier === 1 ? d.lower_edge : d.upper_edge) + (step - 1) * d.row_depth
export const floorOf = (tier, step) => tier === 1 ? stadium.rows.lower[step - 1] : d.upper_floor + (step - 1) * d.upper_rise
export const chairFar = (tier, step) => edgeOf(tier, step) + d.chair_from_edge
export const chairLift = tier => tier === 2 ? d.upper_chair_lift : 0

const bent = new Map(stadium.upper.bent)
export const behind = s => bent.get(s) ?? s
// 番号の区切り（20番ごと）。番号は s が減る方へ増える。high は番号の小さい側の通路の芯、low は大きい側の通路の芯。
const tierNames = { 1: 'lower', 2: 'upper' }, floors = { 1: '下層', 2: '上層' }, stands = { M: 'main', S: 'south', B: 'back', N: 'north' }
export const aisleHalf = tier => (tier === 1 ? d.lower_aisle : d.upper_aisle) / 2
export const blocks = [1, 2].flatMap(tier => Object.entries(stadium.seats[tierNames[tier]]).flatMap(([area, groups]) => Object.entries(groups).map(([number, list]) => {
  const first = +number, edges = stadium.aisles[area], i = (first - 1) / 20, high = edges[i], low = edges[i + 1], lines = new Map()
  const b = { code: floors[tier] + area + first, area, first, tier, stand: stands[area], high, low, highGap: i ? aisleHalf(tier) : d.border_stairs, lowGap: i + 2 < edges.length ? aisleHalf(tier) : d.border_stairs }
  for (const [row0, row1, from, to, side] of list) for (let row = row0; row <= row1; row++) lines.set(row, [...lines.get(row) ?? [], seatRun(b, row, from, to, side)])
  const runs = [...lines.values()].flat()
  return { ...b, lines, rows: [...lines.keys()], span: [Math.min(...runs.map(r => r.low)), Math.max(...runs.map(r => r.high))] }
})))
// 通路で切れない席の並び。from は番号の小さい端の席の真ん中、chair は1席の幅（どちらも、その列に沿った m）。high と low は、両端の席の外側の端の s。
function seatRun(b, row, first, last, side) {
  const far = chairFar(b.tier, stepOf(b.tier, b.area, row)), usual = stadium.seats.width[tierNames[b.tier]][b.area], count = last - first + 1, [low, high] = [b.low, b.high].map(s => b.tier === 2 && row > 4 ? behind(s) : s), [right, left] = [metresAt(low, far) + b.lowGap, metresAt(high, far) - b.highGap]
  const whole = (left - right) / usual, full = last - b.first + 1, chair = side > 0 ? side : side ? usual : (left - right) / (whole - full < (b.tier === 1 ? 1.1 : 1.6) ? full : Math.round(whole))
  const from = side === 'large' || side > 0 && first > b.first ? right + (count - 0.5) * chair : side === 'middle' ? metresAt(low, far) + (count - 1) / 2 * chair : left - (first - b.first + 0.5) * chair
  return { first, count, from, chair, far, high: alongAt(from + chair / 2, far), low: alongAt(from - (count - 0.5) * chair, far) }
}
const byCode = new Map(blocks.map(b => [b.code, b]))
export const blockOf = code => byCode.get(code)
export const rings = { 1: blocks.filter(b => b.tier === 1).sort((a, b) => a.low - b.low), 2: blocks.filter(b => b.tier === 2).sort((a, b) => a.low - b.low) }

export const farOf = (b, row) => chairFar(b.tier, stepOf(b.tier, b.area, row)), rowFloor = (b, row) => floorOf(b.tier, stepOf(b.tier, b.area, row))
export const sOf = (b, t) => b.span[0] + t * (b.span[1] - b.span[0]), placeOf = (b, s) => (s - b.span[0]) / (b.span[1] - b.span[0])
export const widthOf = (b, row) => metresAt(b.span[1], farOf(b, row)) - metresAt(b.span[0], farOf(b, row))
// 列 row の、s にいちばん近い席。off は、そこまでの横の距離（m）。
export function nearestChair(b, row, s) {
  let best
  for (const run of b.lines.get(row)) {
    const at = metresAt(s, run.far), i = Math.min(run.count - 1, Math.max(0, Math.round((run.from - at) / run.chair))), off = Math.abs(run.from - i * run.chair - at)
    if (!best || off < best.off) best = { number: run.first + i, s: alongAt(run.from - i * run.chair, run.far), off }
  }
  return best
}
