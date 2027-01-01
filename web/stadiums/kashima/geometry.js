import stadium from '../../../data/kashima.json' with { type: 'json' }

export { stadium }
export const d = Object.fromEntries(Object.entries(stadium.dims).map(([key, dim]) => [key, dim.value]))
const { lower, upper } = stadium, mix = (a, b, k) => a + (b - a) * k, range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i), radians = Math.PI / 180

// スタンドの向き。u は座って左へ、v はピッチの中央から外へ測った長さ（m）。
const sides = ['main', 'north', 'back', 'south']
function turned(turn, u, v) {
  if (turn === 0) return { x: u, y: -v }
  if (turn === 1) return { x: v, y: u }
  if (turn === 2) return { x: -u, y: v }
  if (turn === 3) return { x: -v, y: -u }
}
export const standPoint = (stand, u, v) => turned(sides.indexOf(stand), u, v)

// 上の層の輪。s は、前の壁の上を、メインの中央から北へ測った長さ。d は、その壁から外への長さ。
const [X, Y] = upper.ring.straight, { radius } = upper.ring, quarter = Math.PI / 2 * radius
export const lap = 4 * (X + Y + quarter)
const legs = [X, Y, X, Y].flatMap((half, i) => [{ turn: i, half, straight: true }, { turn: i }]), starts = legs.reduce((list, leg) => [...list, list.at(-1) + (leg.straight ? 2 * leg.half : quarter)], [-X])
function legAt(s) {
  const along = ((s + X) % lap + lap) % lap - X
  let i = legs.length - 1
  while (i && starts[i] > along) i--
  const { turn, half, straight } = legs[i]
  return { turn, half, straight, off: along - starts[i] }
}
// 輪に直角な、外の向き（メインの外 −y を 0 として、北の外 +x へ増える角度、ラジアン）。
export const facing = s => { const { turn, straight, off } = legAt(s); return (turn + (straight ? 0 : off / quarter)) * Math.PI / 2 }
// 上の層のいちばん後ろの低い壁の上の縁が、列の床の線より何 m 上か。スタンドごとに違い、隅の弧でなめらかにつなぐ。
export const parapetAbove = u => { const at = facing(u) / (Math.PI / 2), i = Math.floor(at), k = at - i, { main, north, back, south } = stadium.shell.stands.parapet.above, list = [main, north, back, south]; return list[i % 4] + (list[(i + 1) % 4] - list[i % 4]) * k * k * (3 - 2 * k) }
export function ring(s, far) {
  const { turn, half, straight, off } = legAt(s)
  if (straight) { const outside = turn % 2 ? X : Y; return turned(turn, off - half, outside + radius + far) }
  const a = off / radius, [u, v] = turn % 2 ? [Y, X] : [X, Y], r = radius + far
  return turned(turn, u + r * Math.sin(a), v + r * Math.cos(a))
}
export function unring({ x, y }) {
  const over = Math.abs(x) - X, across = Math.abs(y) - Y
  if (over <= 0 || across <= 0) {
    const turn = over <= 0 && (across > 0 || Math.abs(y) / Y > Math.abs(x) / X) ? (y < 0 ? 0 : 2) : x > 0 ? 1 : 3, u = [x, y, -x, -y][turn]
    return { s: starts[turn * 2] + legs[turn * 2].half + u, d: (turn % 2 ? over : across) - radius }
  }
  const turn = x > 0 ? (y < 0 ? 0 : 1) : y > 0 ? 2 : 3, a = turn % 2 ? Math.atan2(across, over) : Math.atan2(over, across)
  return { s: starts[turn * 2 + 1] + a * radius, d: Math.hypot(over, across) - radius }
}
const shrink = (s, far) => legAt(s).straight ? 1 : radius / (radius + far)

export const upperFront = row => row === 1 ? d.upper_edge : d.upper_edge + d.upper_first_depth + (row - 2) * d.row_depth + (row > upper.front_rows ? d.upper_walk : 0)
export const upperFloor = row => row <= upper.front_rows ? d.upper_floor + (row - 1) * d.upper_rise : d.upper_back_floor + (row - upper.front_rows - 1) * d.upper_rise
export const lowerFront = (stand, row) => { const { front, back_front } = lower.stands[stand], first = lower.walk_after + 1; return row < first ? front + (row - 1) * d.row_depth : back_front + (row - first) * d.row_depth }
export const lowerFloor = row => row <= lower.walk_after ? d.lower_floor + (row - 1) * d.lower_front_rise : d.lower_back_floor + (row - lower.walk_after - 1) * d.lower_back_rise
const { corners } = lower
export const cornerFront = row => row === 1 ? corners.front : row <= corners.walk_after ? corners.front + corners.first_depth + (row - 2) * d.row_depth : corners.back_front + (row - corners.walk_after - 1) * d.row_depth
export const cornerFloor = row => row <= corners.walk_after ? d.corner_floor + (row - 1) * d.corner_front_rise : d.corner_back_floor + (row - corners.walk_after - 1) * d.corner_back_rise

// ブロックは、{ code, letter, tier, stand, rows, lines, front, floor, spot, width } で表す。lines は列ごとの椅子 { number, t } の並び。
// spot(row, t, off) は、列 row の、段の前の縁から off だけ後ろの点。t は、座って右の端が 0、左の端が 1。
const half = d.aisle / 2, floors = { 1: '下層', 2: '上層' }
const block = ({ letter, tier, lines, ...rest }) => { const kept = new Map([...lines].filter(([, chairs]) => chairs.length > 1)); return { code: floors[tier] + letter, letter, tier, ...rest, lines: kept, rows: [...kept.keys()].sort((a, b) => a - b) } }
const add = (lines, row, chairs) => { if (chairs.length) lines.set(row, [...lines.get(row) ?? [], ...chairs]) }

export const bayEdges = (stand, i) => { const { middle, gates } = lower.stands[stand], count = gates.reduce((sum, [, n]) => sum + n, 0), high = middle + (count / 2 - i) * lower.bay; return [high - lower.bay, high] }
function lowerStand(stand) {
  const { gates, first, rows: [front, back], mouths, short, cut = [], gone = [], executive } = lower.stands[stand], total = gates.reduce((sum, [, n]) => sum + n, 0)
  let bay = 0, number = first
  return gates.map(([letter, count]) => {
    const bays = range(bay, bay + count - 1), low = bayEdges(stand, bays.at(-1))[0], high = bayEdges(stand, bay)[1], tOf = u => (u - low) / (high - low), lines = new Map(), from = number
    for (const i of bays) {
      const [right, left] = bayEdges(stand, i), end = i === 0 || i === total - 1, seats = end ? lower.end_chairs : lower.chairs, last = Math.min(back, ...short.filter(({ bays: [a, z] }) => i >= a && i <= z).map(s => s.last))
      const uOf = k => i === total - 1 ? left - half - (k + 0.5) * d.chair_width : i === 0 ? right + half + (seats - k - 0.5) * d.chair_width : (right + left) / 2 + ((seats - 1) / 2 - k) * d.chair_width
      const chairs = range(0, seats - 1).map(k => ({ number: number + k, t: tOf(uOf(k)) }))
      for (const row of range(front, last)) {
        const mouth = mouths.includes(i) && row >= lower.mouth.rows[0] && row <= lower.mouth.rows[1]
        add(lines, row, chairs.filter((_, k) => !(mouth && k >= lower.mouth.keep && k < seats - lower.mouth.keep) && !(cut.includes(row) && (i === 0 && k === 0 || i === total - 1 && k === seats - 1)) && !gone.some(([b, n, a, z]) => b === i && n === k && row >= a && row <= z)))
      }
      if (executive?.bays.includes(i)) {
        const slots = executive.single.includes(i) ? range(0, 5).map(k => (k + 0.5) / 6) : [0.4, 2.1, 3.1, 4.9, 5.9, 7.7, 8.7, 10.4].map(k => k / 10.8)
        for (const row of range(...executive.rows)) add(lines, row, slots.map((k, n) => ({ number: number + n, t: tOf(mix(left - half, right + half, k)) })))
      }
      number += seats
    }
    bay += count
    return block({ letter, tier: 1, stand, lines, numbers: [from, number - 1], bays, span: [low, high], front: row => lowerFront(stand, row), width: () => high - low,
      floor: row => lowerFloor(row) + (executive && bays.some(i => executive.bays.includes(i)) && row >= executive.rows[0] ? d.executive_raise : 0),
      spot: (row, t, off) => standPoint(stand, mix(low, high, t), lowerFront(stand, row) + off) })
  })
}

const fold = 22.5 * radians, slope = Math.tan(fold)
export function cornerPoint({ centre: [cx, cy], turn }, angle, far) {
  const middle = Math.round(angle / (2 * fold)) * 2 * fold, r = far / Math.cos(angle - middle), p = turned(turn, r * Math.sin(angle), r * Math.cos(angle))
  return { x: cx + p.x, y: cy + p.y }
}
function lowerCorner(letter, place) {
  const { wide, stand } = place, { chairs } = corners, lines = new Map(), wideFirst = wide === 'right'
  const parts = [wideFirst ? 'narrow' : 'wide', 'middle', 'middle', wideFirst ? 'wide' : 'narrow'], most = parts.map(p => Math.max(...chairs[p])), gap = half / Math.cos(fold)
  for (const row of range(1, corners.rows)) {
    const far = cornerFront(row) + d.chair_from_edge, long = far * slope
    let number = 1
    parts.forEach((part, i) => {
      const count = chairs[part][row - 1] ?? 0, first = number; number += most[i]
      if (!count) return
      const [low, high, plane] = [[-long, long, 2], [half, long, 1], [-long, -half, 1], [-long, long, 0]][i]
      const edge = long - gap - corners.steps, wide = count * d.corner_chair, [from, to] = [[wide - edge, -edge], [high - gap, low], [high, low + gap], [edge, edge - wide]][i]
      add(lines, row, range(0, count - 1).map(k => ({ number: first + k, t: (plane * 2 * fold + Math.atan(mix(from, to, (k + 0.5) / count) / far)) / (Math.PI / 2) })))
    })
  }
  return block({ letter, tier: 1, stand, lines, numbers: [1, most.reduce((a, b) => a + b)], corner: place, front: cornerFront, floor: cornerFloor, width: row => (cornerFront(row) + d.chair_from_edge) * slope * 4,
    spot: (row, t, off) => cornerPoint(place, t * Math.PI / 2, cornerFront(row) + off) })
}

export const aisleAt = ([front, back = front, end = 14], far) => front + (back - front) * (far - d.upper_edge) / (end - d.upper_edge)
const inside = (s, far, line) => line.reduce((odd, [as, ad], i) => { const [bs, bd] = line.at(i - 1); return (ad > far) !== (bd > far) && s < (bs - as) * (far - ad) / (bd - ad) + as ? !odd : odd }, false)
const within = ({ rows: [front, back], spans }, row, s) => row >= front && row <= back && spans.some(([from, to]) => [s, s + lap].some(v => v > from - 0.2 && v < to + 0.2))
const { middles } = upper.halves, round = s => (s % lap + lap) % lap
const middleOf = s => { const near = Object.values(middles).map((m, i) => ({ i, off: Math.abs((s - m + 1.5 * lap) % lap - lap / 2) })), i = near.reduce((a, b) => b.off < a.off ? b : a).i; return { off: near[i].off, depths: upper.halves[['main', 'end', 'back', 'end'][i]] } }
export const seated = (row, s) => { if (row <= upper.full_rows) return true; const { off, depths } = middleOf(s); return off <= (depths[row] ?? 0) }
export function upperBay(sideName, i) {
  const aisles = upper.aisles[sideName], wall = ([s]) => upper.dividers.some(at => Math.abs(at - s) < 0.02), [left, right] = [aisles[i], aisles[i + 1]]
  return { left, right, leftGap: wall(left) ? upper.divider_gap : half, rightGap: wall(right) ? upper.divider_gap : half }
}
function upperSide(sideName) {
  let bay = 0, number = 1
  return upper.sides[sideName].gates.flatMap(([letter, stand, count]) => {
    const bays = range(bay, bay + count - 1), lines = new Map(), from = number, high = far => aisleAt(upper.aisles[sideName][bays[0]], far), low = far => aisleAt(upper.aisles[sideName][bays.at(-1) + 1], far)
    for (const i of bays) {
      const seats = upper.chairs[i], first = number, { left, right, leftGap, rightGap } = upperBay(sideName, i), limit = sideName === 'W' && upper.press.limits[i] || [1, 99]
      number += seats
      if (!letter) continue
      const rows = range(...limit.map((v, k) => k ? Math.min(v, Math.max(...Object.keys(upper.halves.back))) : v))
      const kept = rows.map(row => {
        const far = upperFront(row) + d.chair_from_edge, middle = (aisleAt(left, far) + aisleAt(right, far)) / 2, k = shrink(middle, far), a = aisleAt(left, far) - leftGap * k, z = aisleAt(right, far) + rightGap * k
        const most = Math.min(seats, Math.round((a - z) / k / d.chair_width)), t = s => (s - low(far)) / (high(far) - low(far))
        const free = s => seated(row, s) && !within(upper.mouths, row, s) && !within(upper.stairs, row, s) && !upper.screens.shapes.some(line => inside(round(s), far, line)) && !(limit[0] > 1 && row <= upper.front_rows && Math.abs(s) - d.chair_width / 2 < wallAt(upperFront(row)))
        return { row, most, middle, chairs: range(0, most - 1).map(n => ({ n, number: first + n, s: mix(a, z, (n + 0.5) / most) })).filter(({ s }) => free(s)).map(({ n, number, s }) => ({ n, number, t: t(s) })) }
      }).filter(line => line.chairs.length)
      const stops = [[left, 1.5], [right, -1.5]].map(([aisle, n]) => {
        if (upper.dividers.includes(aisle[0])) return 99
        const beside = row => { const far = upperFront(row) + d.chair_from_edge, at = aisleAt(aisle, far); return at + Math.sign(aisleAt(n > 0 ? right : left, far) - at) * (half + Math.abs(n) * d.chair_width) * shrink(at, far) }
        return Math.max(...range(1, 30).filter(row => seated(row, beside(row)))) - upper.pillars.rows
      })
      for (const { row, most, chairs } of kept) add(lines, row, chairs.filter(({ n }) => !(n === 0 && row > stops[0]) && !(n === most - 1 && row > stops[1])).map(({ number, t }) => ({ number, t })))
    }
    bay += count
    if (!letter) return []
    const at = (row, off) => upperFront(row) + off
    return [block({ letter, tier: 2, stand, lines, numbers: [from, number - 1], side: sideName, bays, front: upperFront, floor: upperFloor,
      width: row => { const far = at(row, d.chair_from_edge), [l, h] = [low(far), high(far)]; return h - l + far * turnBetween(l, h) },
      spot: (row, t, off) => { const far = at(row, off); return ring(mix(low(far), high(far), t), far) } })]
  })
}
const wallAt = far => { const [[s0, d0], [s1, d1]] = upper.press.wall; return s0 + (s1 - s0) * (far - d0) / (d1 - d0) }
const turnBetween = (from, to) => { const all = facing(to) - facing(from); return all < -1e-9 ? all + 2 * Math.PI : all }

const places = Object.entries(corners.places).map(([letter, place]) => lowerCorner(letter, place)), stands = Object.fromEntries(sides.map(stand => [stand, lowerStand(stand)]))
const upperBlocks = [...upperSide('W'), ...upperSide('E')]
export const blocks = [...sides.flatMap((stand, i) => [...stands[stand], places.find(b => b.corner.turn === i)]), ...upperBlocks]
// 右から左（s の増える方）へ並べた、階ごとの一周。
export const rings = { 1: sides.flatMap((stand, i) => [...stands[stand].toReversed(), places.find(b => b.corner.turn === i)]), 2: [...upperBlocks.filter(b => b.side === 'W').toReversed(), ...upperBlocks.filter(b => b.side === 'E').toReversed()] }

const byCode = new Map(blocks.map(b => [b.code, b]))
export const blockOf = code => byCode.get(code)
// 列 row の、t にいちばん近い椅子。off は、そこまでの横の距離（m）。
export function nearestChair(b, row, t) {
  const list = b.lines.get(row); let best = list[0]
  for (const chair of list) if (Math.abs(chair.t - t) < Math.abs(best.t - t)) best = chair
  return { ...best, off: Math.abs(best.t - t) * b.width(row) }
}
export const chairSpot = (b, row, chair) => b.spot(row, chair.t, d.chair_from_edge)
