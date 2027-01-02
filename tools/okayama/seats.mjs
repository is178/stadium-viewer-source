import groups from './rows.json' with { type: 'json' }
import { cells, chairs } from '../../web/stadiums/okayama/geometry.js'

export { section } from '../../web/stadiums/okayama/geometry.js'

export function* seats() {
  const key = (s, r, n) => s + '/' + r + '/' + n
  const index = new Map(chairs.map(p => [key(p.stand, p.row, p.number), p]))
  for (const { id, stand, rows, restricted } of groups) {
    const limited = new Set(Array.from(cells(restricted), ([r, n]) => key(stand, r, n)))
    for (const [row, n] of cells(rows)) {
      const k = key(stand, row, n)
      if (!index.has(k)) throw new Error('席が無い ' + k)
      yield { ...index.get(k), id, restricted: limited.has(k) }
    }
  }
}
