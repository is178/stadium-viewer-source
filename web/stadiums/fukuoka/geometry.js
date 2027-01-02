import stadium from '../../../data/fukuoka.json' with { type: 'json' }

export { stadium }
export const d = Object.fromEntries(Object.entries(stadium.dims).map(([key, dim]) => [key, dim.value]))
const deck = (name, x, y) => ({ name, x, y })
export const decks = {
  main: deck('main', 1, 0), back: deck('back', -1, 0),
  north: deck('north', 0, 1), south: deck('south', 0, -1)
}

// u は座って左、s はピッチ中心から後ろへの距離。
export const toPitch = ({ x, y }, u, s) => ({ x: x * u + y * s, y: y * u - x * s })
export const toDeck = (deck, { x, y }) => ({ u: deck.x * x + deck.y * y, s: deck.y * x - deck.x * y })
export const spot = (deck, u, s, z) => ({ ...toPitch(deck, u, s), z })
export const rowLine = (group, row) => {
  const k = row - 1, { cross, upper } = stadium.plan[group]
  if (group === 'end') return { at: d.end_first + k * d.end_step, floor: d.end_floor + k * d.end_rise }
  if (group === 'centre') return row <= cross
    ? { at: d.centre_first + k * d.centre_step, floor: d.centre_floor + k * d.main_rise }
    : { at: d.premium_first + (row - cross - 1) * d.premium_step, floor: d.premium_floor + (row - cross - 1) * d.main_upper_rise }
  const over = Math.max(0, row - cross)
  if (group === 'main') return {
    at: d.main_first + k * d.row_step + (over ? d.main_walk : 0),
    floor: d.main_floor + (k - over) * d.main_rise + over * d.main_upper_rise
  }
  const top = Math.max(0, row - upper)
  return {
    at: d.back_first + (k - over) * d.back_step + over * d.row_step + (over ? d.back_walk - (d.row_step - d.back_step) / 2 : 0) + (top ? d.upper_walk : 0),
    floor: d.back_floor + (k - over) * d.back_rise + (over - top) * d.back_middle_rise + top * d.back_upper_rise
  }
}

export function step(group, row) {
  if (group === 'centre') return row <= stadium.plan.centre.cross ? d.centre_step : d.premium_step
  if (group === 'back' && row <= stadium.plan.back.cross) return d.back_step
  return group === 'end' ? d.end_step : d.row_step
}
export const bay = group => group === 'end' ? d.end_bay : d.side_bay
export const edge = (group, index) => (index - (group === 'end' ? 5 : 17)) * bay(group)
export const lastRow = (group, index) => stadium.plan[group].highest[group === 'centre' ? index - 13 : index]
export const mouth = (group, index, row) => {
  const p = stadium.plan[group]
  return p.gates.includes(index) && row > p.cross && row <= p.cross + p.portal
}
export const landing = (index, row) => {
  const i = Math.min(index, 33 - index)
  return i >= 9 && i <= 12 && row >= 7 && row <= 10
}

export function postDepth(side, x) {
  const { rear: [a, b, c], postFit } = stadium.shell.arch
  return a + postFit[side][0] - b * x ** 2 - c * x ** 4
}
function postSpace(index, row) {
  const i = 17 - index
  if (!stadium.shell.arch.postIndex.B.includes(i)) return 0
  const s = postDepth('B', i * d.side_bay), at = rowLine('back', row).at
  return at + 0.27 > s && at - 0.27 < s + 0.86 ? 0.19 : 0
}

// 車いす席の手前や最上列では、階段の所まで椅子がひと続きになる。
function joined(group, index, row, first, limit) {
  const range = stadium.plan[group].continuous?.find(([r, a, b]) => r === row && index >= a && index <= b)
  if (!range) return null
  const [, a, b, lo, hi] = range, n = hi - lo + 1
  const centre = (edge(group, a) + edge(group, b + 1)) / 2
  const pitch = (bay(group) * (b - a + 1) - 0.84) / n
  const right = centre + (first - (lo + hi) / 2) * pitch
  const count = Math.min(limit, hi + 1) - first
  return { index, first, count, pitch, right, left: right + (count - 1) * pitch }
}

function runOf(group, index, row) {
  const plan = stadium.plan[group], i = group === 'centre' ? index - 13 : index
  if (row > lastRow(group, index) || mouth(group, index, row)) return null
  if (plan.gates.includes(index) && (row === plan.cross || group === 'back' && row === plan.cross + plan.portal + 1)) return null
  if (group === 'main') {
    if ((index === 13 || index === 20) && row <= plan.cross) return null
    if (landing(index, row) || (index === 12 || index === 21) && row >= 11 && row <= plan.cross) return null
  }
  const first = plan.first[i], limit = plan.first.slice(i + 1).find(Boolean)
  const whole = joined(group, index, row, first, limit)
  if (whole) return whole
  const premium = group === 'centre' && row > plan.cross
  const perBay = group === 'end' ? 20 : premium ? 6
    : group === 'back' && row > plan.cross + 1 && row !== plan.upper + 1 ? 8 : 7
  const slots = Math.min(perBay, limit - first)
  const start = group === 'back' ? postSpace(index, row) : 0, end = group === 'back' ? postSpace(index + 1, row) : 0
  const span = bay(group), pitch = group === 'end' ? 0.4 : Math.min(premium ? 0.55 : 0.48, (span - 0.46 - start - end) / slots)
  const centre = edge(group, index) + (span + start - end) / 2
  const origin = group === 'end' && index === 0 ? edge(group, 1) - 0.58 - (slots - 0.5) * pitch
    : group === 'end' && index === 9 ? edge(group, 9) + 0.58 + pitch / 2 : centre - (slots - 1) * pitch / 2

  // 通路と外周の欠けは、番号と椅子を一緒に除く。残す椅子の位置をずらさない。
  let lo = first, hi = first + slots - 1
  for (const [r, from] of plan.trim ?? []) if (row >= r) {
    lo = Math.max(lo, from)
    hi = Math.min(hi, plan.first.at(-1) - from)
  }
  for (const [a, b, from, to] of plan.gaps ?? []) {
    if (row < a || row > b || hi < from || lo > to) continue
    if (from <= lo) lo = to + 1
    else hi = from - 1
  }
  if (lo > hi) return null
  return { index, first: lo, count: hi - lo + 1, pitch, right: origin + (lo - first) * pitch, left: origin + (hi - first) * pitch }
}

export const blocks = stadium.blocks.items.map(item => {
  const { group, start, end } = item, lines = new Map()
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
  const panels = range(start, end), front = item.front ? range(...item.front) : panels
  const last = Math.max(...panels.map(i => lastRow(group, i)))
  for (let row = 1; row <= last; row++) {
    const inRow = row <= stadium.plan[group].cross ? front : panels
    const runs = inRow.map(i => runOf(group, i, row)).filter(Boolean)
    if (runs.length) lines.set(row, { ...rowLine(group, row), runs })
  }
  const all = [...lines.values()].flatMap(line => line.runs)
  const right = Math.min(...all.map(r => r.right - r.pitch / 2)), left = Math.max(...all.map(r => r.left + r.pitch / 2))
  return { ...item, tier: 1, deck: decks[item.stand], lines, rows: [...lines.keys()], right, left }
})
const byCode = new Map(blocks.map(b => [b.code, b]))
export const blockOf = code => byCode.get(code)
export const widthOf = b => b.left - b.right
export const across = (b, t) => b.right + widthOf(b) * t
export const placeOf = (b, u) => (u - b.right) / widthOf(b)
export const offsetIn = (run, u) => Math.max(0, Math.min(run.count - 1, Math.round((u - run.right) / run.pitch)))
export function nearestChair(b, row, u) {
  let best
  for (const run of b.lines.get(row).runs) {
    const i = offsetIn(run, u)
    const at = run.right + i * run.pitch, off = Math.abs(u - at)
    if (!best || off < best.off) best = { number: run.first + i, u: at, off }
  }
  return best
}
