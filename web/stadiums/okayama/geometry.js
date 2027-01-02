import data from '../../../data/okayama.json' with { type: 'json' }
export { data }

export const d = Object.fromEntries(Object.entries(data.dims).map(([k, v]) => [k, v.value]))
export const name = data.names.shown
export function section(stand, row) {
  const band = d[stand + '_rows'].find(([first, last]) => first <= row && row <= last)
  if (!band) throw new RangeError(`${stand} ${row}列`)
  const [first, , start, depth, floor, rise] = band
  return { distance: start + depth * (row - first), floor: floor + rise * (row - first) }
}

function wingSlots(stand, row, bay, last, number) {
  if (stand === 'back' && last) return row <= 8 ? 9 : 10
  if (stand === 'main') {
    if (last && row <= 9) return 15
    if (last && row === 10 && number >= 331) return 17
    if (row === 9 && number >= 81 && number <= 100) return 20
    if (bay === 2 && row >= 10 && row <= 13) return row === 10 ? 17 : 18
  }
  return d[stand + '_wingSlots'].find(([first, end]) => row >= first && row <= end)[2]
}

function location(stand, row, number) {
  const { distance, floor } = section(stand, row)
  const [offset, centre, width, size, pitch] = d[stand + '_straight']
  const [turn, bays, capacity, step] = d[stand + '_wings']
  const side = stand === 'main' ? -1 : 1
  const index = (number - centre) * side
  const outside = Math.abs(index) - turn * size / width
  if (outside < 0) {
    const mid = (Math.floor((index + turn * size / width) / size) + 0.5) * width - turn
    const x = offset + mid + (index - mid * size / width) * pitch
    return { x, y: side * distance, floor }
  }

  const bay = Math.floor(outside / capacity)
  if (outside >= bays * capacity) throw new RangeError(`${stand} ${number}番`)
  const last = bay === Math.ceil(bays) - 1
  const fraction = Math.min(1, bays - bay)
  const count = wingSlots(stand, row, bay, last, number)
  const slot = outside - bay * capacity
  const fromOuter = stand === 'back' || index > 0
  const position = fromOuter ? count - (fraction * capacity - slot) : slot
  if (position < 0 || position > count) throw new RangeError(`${stand} ${row}列${number}番`)
  const spacing = Math.min(pitch, (step * distance - 0.9) * fraction / count)
  const angle = (bay + fraction / 2) * step + (position - count / 2) * spacing / distance
  const x = offset + Math.sign(index) * (turn + distance * Math.sin(angle))
  return { x, y: side * distance * Math.cos(angle), floor }
}

export function* cells(bands) {
  for (const [first, last, spans] of bands) {
    for (let row = first; row <= last; row++) {
      for (const [a, b] of spans) for (let n = a; n <= b; n++) yield [row, n]
    }
  }
}

const divisions = {
  main: [1, 21, 41, 61, 81, 101, 121, 141, 161, 191, 211, 231, 251, 271, 291, 311, 331, 351],
  back: [1, 31, 51, 71, 91, 111, 131, 151, 171, 191, 211, 231, 251, 271, 291, 311, 331, 361],
  pitch: [1, 81]
}
export const blocks = [], chairs = []
for (const [stand, edges] of Object.entries(divisions)) {
  const prefix = { main: 'M', back: 'B', pitch: 'F' }[stand]
  for (const [i, first] of edges.slice(0, -1).entries()) {
    const last = edges[i + 1] - 1, code = prefix + (i + 1)
    const label = stand === 'pitch' ? 'ピッチサイド' : first + '〜' + last + '番'
    blocks.push({ code, stand, first, last, label, lines: new Map() })
  }
}
function insert(stand, row, number, pos) {
  const b = blocks.find(o => o.stand === stand && number >= o.first && number <= o.last)
  const seat = { ...pos, stand, block: b.code, number, row, z: pos.floor + d.eye_height_seated }
  if (!b.lines.has(row)) b.lines.set(row, [])
  b.lines.get(row).push(seat)
  chairs.push(seat)
}
for (const [id, bands] of Object.entries(data.rows)) {
  const stand = id.startsWith('B-') ? 'back' : 'main'
  for (const [row, number] of cells(bands)) insert(stand, row, number, location(stand, row, number))
}
for (let n = 1; n <= 80; n++) insert('pitch', 1, n, { x: (n - 40.5) * .54, y: d.pitchside_rows[0][2], floor: d.pitchside_rows[0][4] })
for (const b of blocks) {
  b.rows = [...b.lines.keys()].sort((a, b) => a - b)
  for (const line of b.lines.values()) line.sort((a, b) => b.number - a.number)
}
const byCode = new Map(blocks.map(b => [b.code, b]))
export const blockOf = code => byCode.get(code)
export const lineOf = (block, row) => blockOf(block).lines.get(row)
export const chair = ({ block, row, t = .5 }) => {
  const line = lineOf(block, row)
  return line[Math.round(t * (line.length - 1))]
}

export const decks = { main: { stand: 'main' }, back: { stand: 'back' } }
export function toDeck(_, { x, y }) {
  const stand = y < 0 ? 'main' : 'back'
  const [turn] = d[stand + '_wings'], [offset] = d[stand + '_straight']
  const dx = x - offset, wing = Math.max(0, Math.abs(dx) - turn)
  const u = wing ? Math.sign(dx) * (turn + 75 * Math.atan2(wing, Math.abs(y))) : dx
  return { u, s: Math.hypot(wing, y) - section(stand, 1).distance }
}
