import { d, decks, lastRow, postDepth, rowLine, stadium } from './geometry.js'
import { mix, p3, pairs } from '../../src/pen.js'
import { onDeck } from './stands.js'

export const roof = stadium.shell.arch
export const sides = [{ id: 'M', sign: -1, deck: decks.main }, { id: 'B', sign: 1, deck: decks.back }]
const center = d.arch_top - d.arch_radius, { facets, tips } = roof
export const end = Math.atan2(tips.seam[0], tips.seam[2] - center) / roof.angle
export const stations = (limit, pitch = 1) => {
  const n = Math.ceil(limit * 2 / pitch)
  return Array.from({ length: n + 1 }, (_, i) => limit * (2 * i / n - 1))
}
export const positions = [-end, ...stations(19.5, 0.5), end].flatMap(n => {
  if (Math.abs(n) < end) return [n]
  const step = (end - 19.5) / 12
  return Array.from({ length: 12 }, (_, i) => n < 0 ? -end + step * i : end - step * (11 - i))
})
const rotate = (n, depth, height) => {
  const a = n * roof.angle, r = height - center
  return [r * Math.sin(a), depth, center + r * Math.cos(a)]
}

// n は照明の区画数。両端では、閉じた外装を支点の継ぎ目まで絞る。
export function arc(side, n, key, lift = 0) {
  const [depth, h] = Array.isArray(key) ? key : facets[key]
  const q = rotate(n, depth, h + lift)
  if (Math.abs(n) > 19.5 && (key === 'crown' || key === 'edge')) {
    const to = key === 'crown' ? tips.seam : tips.toe, from = rotate(end, depth, h)
    const t = ((Math.abs(n) - 19.5) / (end - 19.5)) ** 2
    q[0] += Math.sign(n) * t * (to[0] - from[0])
    q[1] += t * (to[1] - from[1])
    q[2] += t * (to[2] - from[2])
  }
  q[1] *= side.sign
  return q
}
export const along = (a, b, t) => a.map((v, i) => mix(v, b[i], t))
const face = (add, name, a, b, c, e, u = 0, v = 1, low = 0, high = 1) =>
  add(name, [a, b, c, e].map(p => p3(...p)), [u, low, v, low, v, high, u, high])

export const head = (side, x) => {
  const [, z, down] = roof.postFit[side.id]
  return [x, side.sign * postDepth(side.id, x), z - down * x * x]
}
export const roofBack = (side, x) => {
  const [, y, z] = head(side, x)
  return [x, y, z + 1.7]
}
export const eave = (side, x) => [x, side.sign * facets.membrane[0], center + Math.sqrt((facets.membrane[1] - center) ** 2 - x * x)]
export const fabric = (side, x, t) => along(eave(side, x), roofBack(side, x), t)
export const endAt = n => rotate(n, ...facets.membrane)[0]
export const light = {
  archKeel: 0xe8ebeb, archSlot: 0xa8a9ab, archApron: 0xd6d8d9, archReturn: 0xd9dbdc, archFabric: 0xd7d8d6,
  archBand: 0x9a9b9b, archTail: 0xe5e6e4, archSoffit: 0xa9a8a6, archPier: 0xc2c2bd, archCorner: 0xc8c8c7,
  archPost: 0xadadab, archRear: 0xafafaa, archSeat: 0x858582, archBacking: 0x424346
}

function keel(add, side) {
  for (const [a, b] of pairs(positions)) {
    const closed = Math.abs(a + b) > 39
    const at = (n, k) => arc(side, n, k)
    const panel = (name, lo, hi, low, high) => face(add, name, at(a, lo), at(b, lo), at(b, hi), at(a, hi), a, b, low, high)
    panel('archKeel', 'lip', 'crown', 0, 1)
    panel('archApron', 'upper', 'lip', 3, 4)
    panel('archApron', 'fold', 'lower', 2.45, 3)
    panel('archKeel', 'edge', 'fold', 0, 2.45)
    panel('archReturn', 'crown', 'membrane', 0, 1)
    const [dy, z] = facets.edge
    panel('archReturn', [dy + 0.54, z + 0.18], 'edge', 0, 1)
    if (closed) panel('archApron', 'lower', 'upper', 0, 2)
    else {
      for (const key of ['upper', 'lower']) {
        const [y, h] = facets[key]
        panel('archSlot', key, [y + 0.47, h], 0, 1)
      }
      panel('archBacking', [47.34, 25.27], [47.34, 26.93], 0, 1)
    }
  }
  for (const n of [-end, end]) {
    const [a, b, c, e, f, g] = ['crown', 'lip', 'upper', 'lower', 'fold', 'edge'].map(k => arc(side, n, k))
    const u = along(a, g, 0.34), v = along(a, g, 0.66)
    face(add, 'archKeel', a, b, c, u)
    face(add, 'archKeel', u, c, e, v)
    face(add, 'archKeel', v, e, f, g)
  }
  for (let n = -19.5; n < 20; n++) {
    const a = n - 0.017, b = n + 0.017
    face(add, 'archSlot', arc(side, a, 'lower'), arc(side, b, 'lower'), arc(side, b, 'upper'), arc(side, a, 'upper'))
  }
}

function canopy(add, side) {
  const out = endAt(22)
  const cuts = [...new Set([...stations(22, 0.5).map(endAt), ...roof.postIndex.B.map(i => i * d.side_bay)])].sort((a, b) => a - b)
  for (const [x0, x1] of pairs(cuts)) {
    const span = (name, one, two) => face(add, name, one(x0), one(x1), two(x1), two(x0), x0, x1)
    const front = x => eave(side, x), back = x => roofBack(side, x), edge = x => head(side, x)
    const rim = x => {
      const [, y, z] = back(x)
      return [x, y + side.sign * (6 - 2.6 * (x / out) ** 2), z - 0.62]
    }
    span('archFabric', front, back)
    span('archBand', back, rim)
    span('archFabric', back, edge)
    span('archBand', rim, x => { const [u, y, z] = rim(x); return [u, y, z - 0.44] })
  }
  for (const dir of [-1, 1]) {
    const x = dir * out, n = dir * 22, corner = roof.endPosts[side.id][0]
    const c = [dir * corner[0], side.sign * corner[1], corner[3]]
    const up = arc(side, dir * end, 'crown'), low = arc(side, dir * end, 'edge')
    face(add, 'archReturn', eave(side, x), up, low, c)
    face(add, 'archReturn', eave(side, x), c, head(side, x), roofBack(side, x))
    face(add, 'archBand', arc(side, n, 'rail'), arc(side, n, 'membrane'), roofBack(side, x), head(side, x))
  }
}

export function supports(side, box) {
  const pillar = (name, x, s, low, high, width, deep) => {
    const u = -side.sign * x, range = [u - width / 2, u + width / 2]
    box(name, range, [s, s + deep], [low, high], [])
    if (low > 0.1) box('archSeat', range, [s, s + deep], [0, low], ['top', 'bottom'])
  }
  for (const i of roof.postIndex[side.id]) {
    const [x, y, z] = head(side, i * d.side_bay), stand = side.deck.name
    const row = Math.min(lastRow(stand, 16 + i), lastRow(stand, 17 + i))
    const bottom = rowLine(stand, row).floor
    pillar('archPost', x, Math.abs(y), bottom, z, 0.8, 0.86)
    pillar('archRear', x, Math.abs(y) + roof.rearGap, bottom, z, 0.8, 0.86)
    const u = -side.sign * x
    box('archSeat', [u - 0.41, u + 0.41], [Math.abs(y), Math.abs(y) + roof.rearGap + 0.86], [z, z + 0.74], [])
  }
  for (const dir of [-1, 1]) {
    const posts = side.id === 'B' && dir > 0 ? roof.northCorner : roof.endPosts[side.id]
    posts.forEach(([x, s, low, high], i) => {
      const foot = side.id === 'M' && dir < 0 && i === 2 ? roof.southFoot : low
      pillar('archCorner', dir * x, s, foot, high, i ? 0.65 : 1.5, i ? 0.8 : 2.6)
    })
  }
}

function tails(add, side) {
  const [x0, s, z0] = tips.seam, [x1, py, z1] = roof.support.outside
  const [a, b, offset] = roof.tailFit, run = (side.id === 'M' ? d.arch_length / 2 : 104) - x0
  const h = t => z0 - a * t - b * Math.max(t - offset, 0) ** 2
  for (const dir of [-1, 1]) {
    const xyz = (x, depth, z) => [x * dir, depth * side.sign, z]
    const leg = (depth, delta = 0) => [xyz(d.arch_span / 2, depth, delta), xyz(x1, depth, delta), xyz(x1, depth, z1), xyz(d.arch_span / 2, depth, roof.pierInside)]
    const front = leg(py), back = leg(py + 5.1)
    face(add, 'archPier', ...front)
    face(add, 'archSoffit', ...back)
    for (const i of [1, 2, 3]) face(add, 'archSoffit', front[i], front[(i + 1) % 4], back[(i + 1) % 4], back[i])
    const profile = t => {
      const x = x0 + t, z = h(t), low = Math.max(0, z - 5.98)
      return [xyz(x, s, z), xyz(x, py, z - 1.12), xyz(x, py, Math.max(low, z - 3.66)), xyz(x, s, low), xyz(x, s + 2, low), xyz(x, s + 2, z - 0.22)]
    }
    let prev = profile(0)
    for (let k = 1; k <= 28; k++) {
      const next = profile(k / 28 * run)
      for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6
        face(add, i === 5 ? 'archTail' : 'archSoffit', prev[i], next[i], next[j], prev[j], (k - 1) / 4, k / 4)
      }
      prev = next
    }
  }
}

export const lamps = sides.flatMap(side => {
  const items = []
  for (let n = -19; n <= 19; n++) {
    const offsets = roof.lamps[Math.abs(n)]
    for (const t of n < 0 ? offsets.map(v => -v).reverse() : offsets) {
      const station = n + t, at = arc(side, station, 'lights')
      const aim = [at[0] * 0.63, (items.length % 3 - 1) * 11, 0]
      items.push({ at, aim, station, row: side.id })
    }
  }
  return items
})

export function build(add) {
  for (const side of sides) {
    keel(add, side)
    canopy(add, side)
    supports(side, onDeck(add, side.deck).box)
    tails(add, side)
  }
}
