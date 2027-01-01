import { place, stadium } from './geometry.js'
import { K } from './kinds.js'
import { benches } from './rows.js'
import { albedo } from '../../src/detail/shade.js'

const plank = albedo(0xe4dcc6), pale = albedo(0xe4d2b7), dark = albedo(0xc67f55), leg = 0x4a4a46, LONG = 1.3, GAP = 0.02

export function boards(mesh) {
  for (const { block, row, s, z, count, pitch, edge, kinds: [kind] } of benches) {
    if (kind !== 'bowl1_plank' && kind !== 'main_wood_seat') continue
    const wood = kind === 'main_wood_seat', n = wood ? 1 : Math.max(1, Math.round(count * pitch / LONG)), at = (w, out, high) => { const p = place(block.deck.line, w, s + out, z + high); return [p.x, p.y, p.z] }
    for (let i = 0; i < n; i++) {
      const a = edge(count * i / n) + GAP, b = edge(count * (i + 1) / n) - GAP
      const strip = (colour, ...line) => line.slice(1).forEach(([s1, z1], k) => { const [s0, z0] = line[k]; mesh.quad(at(a, s0, z0), at(b, s0, z0), at(b, s1, z1), at(a, s1, z1), colour, K.board, [a, 0, b, 0, b, 1, a, 1]) })
      if (!wood) { strip(plank, [-0.3, 0.31], [-0.3, 0.4], [0, 0.4], [0, 0.34]); for (const k of [0.2, 0.8]) { const w = a + (b - a) * k; mesh.quad(at(w - 0.02, -0.2, 0.05), at(w + 0.02, -0.2, 0.05), at(w + 0.02, -0.2, 0.36), at(w - 0.02, -0.2, 0.36), leg) } continue }
      const colour = row >= stadium.shell.chairs.wood_dark_from ? dark : pale
      strip(colour, [-1.36, 0], [-1.36, 0.56], [-1, 0.56], [-1, 0.52]); strip(colour, [-0.32, 0.1], [-0.32, 0.42], [0.12, 0.42], [0.2, 0.86], [0.26, 0.86], [0.26, 0.4])
    }
  }
}
