import { blocks, rowAt, rowsOf, runs, stadium, stretch } from './geometry.js'

const { bowl1, bowl2_red_to: redTo, letters, wood_from: woodFrom, main_deep_w: [deepFrom, deepTo] } = stadium.shell.chairs, [top] = letters.rows
const yellow = (row, w, i, n) => { const at = letters.at.find(([, from]) => Math.abs(from + 2.5 - w) < 2.5); return at && letters.glyphs[at[0]][top - row]?.[Math.floor((i + 0.5) / n * letters.cells)] === '#' }
function kindOf(b, row, w, i, n) {
  const { key } = b.deck
  if (key === 'bowl1s') return 'standing'
  if (key === 'bowl1') return bowl1.find(part => w >= part.w[0] && w <= part.w[1] && row >= part.rows[0] && row <= part.rows[1]).kind
  if (key === 'bowl2') return row <= redTo ? 'bowl2_chair_red' : yellow(row, w, i, n) ? 'bowl2_chair_yellow' : 'bowl2_chair_blue'
  return key === 'main1' && w > woodFrom ? 'main_wood_seat' : b.deck.desks.some(v => row >= v.rows[0] && row <= v.rows[1] && w > v.w[0][0] && w < v.w.at(-1)[1]) ? 'desk_chair' : key === 'main1' && w > deepFrom && w < deepTo ? 'main_chair_deep' : 'main_chair'
}

const SIZE = 32
// 椅子の並び。1つは、椅子が途切れる所までで、多くても 32 席。edge(k) と middle(k) は、k 番目の椅子の、右の端と真ん中の w。
export const benches = []
for (const b of blocks) for (const row of rowsOf(b)) {
  const { s, floor: z } = rowAt(b, row)
  for (const [from, to] of runs(b, row)) {
    const scale = stretch(b.deck.line, (from + to) / 2, s), n = Math.max(1, Math.round((to - from) * scale / b.deck.chair)), size = (to - from) / n
    for (let i = 0; i < n; i += SIZE) {
      const count = Math.min(SIZE, n - i), edge = k => from + (i + k) * size
      benches.push({ block: b, row, s, z, line: benches.length, count, pitch: size * scale, edge, middle: k => edge(k + 0.5), kinds: Array.from({ length: count }, (_, k) => kindOf(b, row, edge(k + 0.5), i + k, n)) })
    }
  }
}
