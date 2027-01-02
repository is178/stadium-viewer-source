import { blocks, chair } from './geometry.js'

const size = [112, 99], cells = new Map()
const key = (x, y) => Math.floor(x / 5) * 100 + Math.floor(y / 5)
const shapes = blocks.map(({ code, rows, lines }) => {
  const left = [], right = []
  for (const row of rows) {
    const seats = lines.get(row)
    seats.forEach(({ x, y }, i) => {
      const id = key(-x, -y)
      if (!cells.has(id)) cells.set(id, [])
      cells.get(id).push({ x: -x, y: -y, seat: { block: code, row, t: i / (seats.length - 1) } })
    })
    const a = seats[0], b = seats.at(-1), w = Math.hypot(b.x - a.x, b.y - a.y)
    const dx = (a.x - b.x) / w, dy = (a.y - b.y) / w
    const end = (p, k) => [-p.x + dx * k, -p.y + dy * k]
    const edge = code === 'F1' ? 2.7 : .4
    for (const offset of [-edge, edge]) {
      const corner = ([x, y]) => [x + dy * offset, y - dx * offset]
      right.push(corner(end(a, -.19)))
      left.push(corner(end(b, .19)))
    }
  }
  const p = chair({ block: code, row: rows[Math.floor(rows.length / 2)] })
  return { code, tier: 1, line: [...right, ...left.reverse()], middle: [-p.x, -p.y] }
})
function at([x, y], loose) {
  let best, least = loose ? Infinity : 9
  function search(items) {
    for (const p of items) {
      const dist = (p.x - x) ** 2 + (p.y - y) ** 2
      if (dist < least) { least = dist; best = p.seat }
    }
  }
  const id = key(x, y)
  for (const a of [-100, 0, 100]) for (const b of [-1, 0, 1]) search(cells.get(id + a + b) ?? [])
  if (!best && loose) for (const list of cells.values()) search(list)
  return best ?? null
}
export const map = {
  size, shapes, at, text: 5,
  labels: [{ text: 'メイン', at: [0, 49] }, { text: 'バック', at: [0, -52] }, { text: '北', at: [-78, 0] }, { text: '南', at: [78, 0] }],
  place(seat) { const { x, y } = chair(seat); return [-x, -y] }
}
