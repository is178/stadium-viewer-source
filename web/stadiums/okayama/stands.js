import { chairs, d, section, toDeck } from './geometry.js'

export function ring(stand, u, r, z) {
  const [turn] = d[stand + '_wings'], a = Math.max(0, Math.abs(u) - turn) / 75
  const x = Math.min(turn, Math.abs(u)) + r * Math.sin(a)
  return [.4 + Math.sign(u) * x, (stand === 'main' ? -r : r) * Math.cos(a), z]
}

const lastEdge = (stand, row) => section(stand, row).distance + .75
export const backEdge = lastEdge('back', 23)

const limits = new Map()
for (const p of chairs) if (p.stand === 'main' && p.row > 24) {
  const u = toDeck(null, p).u, span = limits.get(p.row) ?? [Infinity, -Infinity]
  limits.set(p.row, [Math.min(u - .55, span[0]), Math.max(u + .55, span[1])])
}

export const portals = []
for (const stand of ['main', 'back']) for (const [number, , , z] of d[stand + '_openings']) {
  const main = stand === 'main', row = main ? 10 : 14
  const centre = [70.4, 34.2, 11.4, -11.4, -34.2, -70.4, -60.4, -20, 20, 60.4][number - 1]
  const { distance, floor } = section(stand, row)
  const width = main ? 1.22 : 1.12
  portals.push({ stand, number, centre, width, front: distance - .5, rear: distance + 2.64, low: floor - .38, z })
}

function openings(face) {
  for (const { stand, centre, width: w, front, rear, low, z } of portals) {
    const p = (i, r, h) => ring(stand, centre + i, r, h)
    const lip = z - .64
    const opening = (i, h) => p(i, rear - .24, h)
    face('entry', opening(-w, low), opening(w, low), opening(w, lip - .17), opening(-w, lip - .17))
    face('terrace', p(-w, front, low), p(w, front, low), p(w, rear, low), p(-w, rear, low))
    face('jamb', opening(-w, lip), opening(w, lip), p(w, rear, lip), p(-w, rear, lip))
    face('jamb', opening(-w, lip), opening(w, lip), opening(w, lip - .17), opening(-w, lip - .17))
    for (const side of [-1, 1]) {
      const u = side * w, v = u + side * .11
      face('jamb', p(u, front, low), p(u, rear, low), p(u, rear, lip), p(u, front, low + .77))
      face('jamb', p(v, front, low), p(v, rear, low), p(v, rear, lip), p(v, front, low + .77))
      face('jamb', p(u, front, low + .77), p(v, front, low + .77), p(v, rear, lip), p(u, rear, lip))
    }
  }
}

export function stands(face) {
  openings(face)
  for (const stand of ['main', 'back']) {
    const main = stand === 'main', end = main ? 36 : 23, half = main ? .41 : .4
    const [turn, count, , step] = d[stand + '_wings'], outer = turn + count * step * 75
    const spans = Array.from({ length: end }, (_, i) => limits.get(i + 1) ?? [-outer, outer])
    const gates = portals.filter(p => p.stand === stand)
    const edges = gates.flatMap(p => [p.centre - p.width, p.centre + p.width])
    const grid = [...new Set([...edges, ...spans.flat(), -turn, turn, ...Array.from({ length: 81 }, (_, i) => (i - 40) * 2.25)])].sort((a, b) => a - b)
    for (let i = 0; i < end; i++) {
      const { distance, floor } = section(stand, i + 1)
      const [left, right] = spans[i], prev = i ? section(stand, i).floor : -.1
      const a = distance - half, b = i + 1 === end ? lastEdge(stand, end) : section(stand, i + 2).distance - half
      const strip = grid.filter(u => u >= left && u <= right)
      for (let j = 1; j < strip.length; j++) {
        const p = (r, z) => ring(stand, strip[j - 1], r, z), q = (r, z) => ring(stand, strip[j], r, z)
        const gate = gates.find(g => Math.abs((strip[j - 1] + strip[j]) / 2 - g.centre) < g.width)
        if (gate && distance >= gate.front && distance <= gate.rear) {
          if (b > gate.rear) face('terrace', p(gate.rear, floor), q(gate.rear, floor), q(b, floor), p(b, floor))
          continue
        }
        face('terrace', p(a, floor), q(a, floor), q(b, floor), p(b, floor))
        face(i ? 'riser' : 'wall', p(a, prev), q(a, prev), q(a, floor), p(a, floor))
        if (!spans[i + 1] || strip[j] > spans[i + 1][1] || strip[j - 1] < spans[i + 1][0]) {
          face('wall', p(b, floor), q(b, floor), q(b, -.1), p(b, -.1))
        }
      }
      for (const u of [left, right]) {
        const p = (r, z) => ring(stand, u, r, z)
        face('wall', p(a, -.1), p(b, -.1), p(b, floor), p(a, floor))
      }
    }
  }
  face('platform', [-22, 40.4, .1], [22, 40.4, .1], [22, 41.6, .1], [-22, 41.6, .1])
}
