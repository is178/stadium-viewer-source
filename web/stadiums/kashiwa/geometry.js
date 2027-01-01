import stadium from '../../../data/kashiwa.json' with { type: 'json' }

export { stadium }
export const d = Object.fromEntries(Object.entries(stadium.dims).map(([key, dim]) => [key, dim.value]))
const rad = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// 板（まっすぐな列が並ぶ、客席の1つの面）。u は、座ってピッチの中央から左への長さ、s は後ろへの長さ。
export const decks = Object.fromEntries(Object.entries(stadium.decks).map(([name, { facing, rows }]) => {
  const c = Math.cos(facing * rad), s = Math.sin(facing * rad)
  return [name, { name, c, s, rows: new Map(rows.map(([row, at, floor]) => [row, { at, floor }])) }]
}))
export const toPitch = (deck, u, s) => ({ x: u * deck.s - s * deck.c, y: -u * deck.c - s * deck.s })
export const toDeck = (deck, { x, y }) => ({ u: x * deck.s - y * deck.c, s: -x * deck.c - y * deck.s })

export const standing = b => b.deck.name === 'terrace' || b.deck.name === 'away'
export const eyeHeight = b => standing(b) ? d.eye_height_standing : d.eye_height_seated

export const blocks = stadium.blocks.items.map(item => {
  const deck = decks[item.deck], lines = new Map()
  for (const [row0, row1, runs] of stadium.seats[item.code]) for (let row = row0; row <= row1; row++) {
    lines.set(row, { ...deck.rows.get(row), runs: runs.map(([first, count, left, right, step = 1]) => ({ first, count, left, right, step, pitch: count > 1 ? (left - right) / (count - 1) : d.stand_place })) })
  }
  const rows = [...lines.keys()].sort((a, b) => a - b), all = [...lines.values()].flatMap(l => l.runs)
  return { ...item, deck, lines, rows, right: Math.min(...all.map(r => r.right - r.pitch / 2)), left: Math.max(...all.map(r => r.left + r.pitch / 2)) }
})
const byCode = new Map(blocks.map(b => [b.code, b]))
export const blockOf = code => byCode.get(code)

export const across = (b, t) => mix(b.right, b.left, t)
export const placeOf = (b, u) => (u - b.right) / (b.left - b.right)
export const widthOf = b => b.left - b.right
// 列 row の、横の位置 u にいちばん近い椅子（立見は、1人分の場所）。off は、そこまでの横の長さ（m）。
export function nearestChair(b, row, u) {
  let best
  for (const run of b.lines.get(row).runs) {
    const i = clamp(Math.round((run.left - u) / run.pitch), 0, run.count - 1), at = run.left - i * run.pitch, off = Math.abs(at - u)
    if (!best || off < best.off) best = { number: run.first + i * run.step, u: at, off, run }
  }
  return best
}
