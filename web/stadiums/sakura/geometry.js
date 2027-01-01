import stadium from '../../../data/sakura.json' with { type: 'json' }

export { stadium }
export const d = Object.fromEntries(Object.entries(stadium.dims).map(([key, dim]) => [key, dim.value]))
const rad = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// 板（まっすぐな列が並ぶ、客席の1つの面）。u は、座ってピッチの中央から左への長さ、s は後ろへの長さ。
export const decks = Object.fromEntries(Object.entries(stadium.decks).map(([name, { facing, way, steps }]) => {
  const c = Math.round(Math.cos(facing * rad)), s = Math.round(Math.sin(facing * rad)), rows = new Map()
  for (const [from, to, at, floor, depth, rise] of steps) for (let row = from; row <= to; row++) rows.set(row, { at: at + (row - from) * depth, floor: floor + (row - from) * rise })
  return [name, { name, c, s, way, rows }]
}))
export const toPitch = (deck, u, s) => ({ x: u * deck.s - s * deck.c, y: -u * deck.c - s * deck.s })
export const toDeck = (deck, { x, y }) => ({ u: x * deck.s - y * deck.c, s: -x * deck.c - y * deck.s })

const within = (v, [from, to]) => v >= from && v <= to
// 椅子の種類（data の shell.chairs.special）。決まりの無い、普通の椅子の席は undefined。
export const specialChair = (code, row, seat) => stadium.shell.chairs.special.find(({ blocks, rows, seats }) => (!blocks || blocks.includes(code)) && (!rows || within(row, rows)) && (!seats || seat === undefined || within(seat, seats)))?.kind
export const eyeHeight = () => d.eye_height_seated

const loneSeat = 0.45
// lines は、列ごとの { at, floor, runs }。run の first は左の端の席の番号、left と right は端の椅子の真ん中。
export const blocks = stadium.blocks.items.map(item => {
  const deck = decks[item.deck], lines = new Map()
  for (const [row0, row1, runs] of stadium.seats[item.code]) for (let row = row0; row <= row1; row++) {
    lines.set(row, { ...deck.rows.get(row), runs: runs.map(([first, count, left, right]) => ({ first, count, left, right, pitch: count > 1 ? (left - right) / (count - 1) : loneSeat })) })
  }
  const rows = [...lines.keys()].sort((a, b) => a - b), all = [...lines.values()].flatMap(l => l.runs)
  return { ...item, deck, lines, rows, right: Math.min(...all.map(r => r.right - r.pitch / 2)), left: Math.max(...all.map(r => r.left + r.pitch / 2)) }
})
const byCode = new Map(blocks.map(b => [b.code, b]))
export const blockOf = code => byCode.get(code)

export const across = (b, t) => mix(b.right, b.left, t)
export const placeOf = (b, u) => (u - b.right) / (b.left - b.right)
export const widthOf = b => b.left - b.right
// 列 row の、横の位置 u にいちばん近い椅子。off は、そこまでの横の長さ（m）。
export function nearestChair(b, row, u) {
  let best
  for (const run of b.lines.get(row).runs) {
    const i = clamp(Math.round((run.left - u) / run.pitch), 0, run.count - 1), at = run.left - i * run.pitch, off = Math.abs(at - u)
    if (!best || off < best.off) best = { number: run.first + i * b.deck.way, u: at, off, run }
  }
  return best
}
