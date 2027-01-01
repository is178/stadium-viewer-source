import stadium from '../../../data/suita.json' with { type: 'json' }

export { stadium }
export const d = Object.fromEntries(Object.entries(stadium.dims).map(([key, dim]) => [key, dim.value]))
export const WHEEL = 51, UNIVERSAL = 52
export const cornerWall = tier => tier === 1 ? d.front_wall_corner : d.upper_wall_corner
const between = (v, [lo, hi]) => v >= lo && v <= hi
export const specialChair = (code, row) => stadium.shell.chairs.special.find(rule => rule.blocks.includes(code) && between(row, rule.rows))?.kind
export const eyeHeight = (code, row) => row === WHEEL ? d.eye_height_wheelchair : d.eye_height_seated

function makeDeck(name, { facing, tier, wall, home, last }) {
  const a = facing * Math.PI / 180, edge = d[wall], rows = new Map()
  function step(number, start, end, height, behind = d.riser_behind) {
    rows.set(number, { front: edge + start, back: edge + end, at: edge + end - behind, floor: d.pitch_offset + height })
  }
  function bank(floors, first, start) {
    floors.forEach((z, i) => step(first + i, start + i * d.row_depth, start + (i + 1) * d.row_depth, z))
  }
  if (tier === 1) {
    step(1, 0, d.first_depth, d.lower_floors[0])
    bank(d.lower_floors.slice(1), 2, d.first_depth)
    const end = rows.get(d.lower_floors.length).back - edge
    if (name === 'main_lower' || name === 'back_lower') step(name === 'main_lower' ? WHEEL : UNIVERSAL, end, end + d.accessible_depth, d.accessible_floor, d.accessible_depth / 2)
  } else if (home) {
    if (tier === 2) bank(d.north_middle_floors, 25, d.north_middle_start)
    else {
      const floors = d.north_upper_floors
      floors.slice(0, 3).forEach((z, i) => {
        const front = d.north_upper_start + i * d.north_upper_first_depth
        step(i + 1, front, front + d.north_upper_first_depth, z)
      })
      bank(floors.slice(3), 4, d.north_upper_back_start)
    }
  } else {
    const floors = tier === 2 ? d.vip_floors : d.upper_floors
    floors.slice(0, 3).forEach((z, i) => step(i + 1, d.balcony_edges[i], d.balcony_edges[i + 1], z))
    if (tier === 3) bank(floors.slice(3, last), 4, d.upper_back_start)
  }
  return { name, c: Math.cos(a), s: Math.sin(a), rows, tier, edge }
}

export const decks = Object.fromEntries(Object.entries(stadium.decks).map(([key, spec]) => [key, makeDeck(key, spec)]))
// 四隅の車両口。入口では直線の前壁どうしをつなぎ、1列目の奥で階段の軸に揃える。
export const cornerAxis = mid => mid - Math.sign(mid) * stadium.shell.stands.steps.cornerShift
export function cornerGate(deck, mid) {
  const { gate, front } = stadium.shell.stands
  const start = gate.sum / Math.SQRT2, end = gate.endSum / Math.SQRT2
  const turn = deck.rows.get(1).back, axis = cornerAxis(mid)
  const lip = front.top + (gate.top - front.top) * (turn - start) / (end - start)
  return [[mid, start, front.top], [axis, turn, lip], [axis, end, gate.top]]
}

export const toPitch = (deck, u, s) => ({ x: u * deck.s - s * deck.c, y: -u * deck.c - s * deck.s })
export const toDeck = (deck, { x, y }) => ({ u: x * deck.s - y * deck.c, s: -x * deck.c - y * deck.s })

export const blocks = stadium.blocks.items.map(item => {
  const deck = decks[item.deck], lines = new Map()
  for (const [firstRow, lastRow, spans] of stadium.seats[item.code]) {
    const runs = spans.map(([first, count, left, right]) => ({ first, count, left, right, pitch: count > 1 ? (left - right) / (count - 1) : d.chair_width }))
    for (let row = firstRow; row <= lastRow; row++) lines.set(row, { ...deck.rows.get(row), runs })
  }
  const rows = [...lines.keys()], all = [...lines.values()].flatMap(line => line.runs)
  const [right, left] = item.span ?? [Math.min(...all.map(r => r.right - r.pitch / 2)), Math.max(...all.map(r => r.left + r.pitch / 2))]
  return { ...item, deck, lines, rows, right, left }
})
const byCode = new Map(blocks.map(b => [b.code, b]))
export const blockOf = code => byCode.get(code)
export const widthOf = b => b.left - b.right
export const across = (b, t) => b.right + widthOf(b) * t
export const placeOf = (b, u) => (u - b.right) / widthOf(b)
export function nearestChair(b, row, u) {
  let best
  for (const run of b.lines.get(row).runs) {
    const i = Math.max(0, Math.min(run.count - 1, Math.round((run.left - u) / run.pitch)))
    const at = run.left - run.pitch * i, off = Math.abs(u - at)
    if (!best || off < best.off) best = { number: run.first + i, u: at, off, run }
  }
  return best
}
