import { stadium } from './geometry.js'
import { p3 } from './pen.js'

const { trees, towers, ground, town } = stadium.shell.around, turn = 2 * Math.PI
const leaves = ['trees', 'treebright', 'treecone'], skins = { brown: 'towerbrown', navy: 'towernavy', beige: 'towerbeige', gray: 'towergray', white: 'towerwhite', black: 'towerblack', glass: 'towerglass', brick: 'lowbuildings', cream: 'lowcream' }
export const light = { trees: 0x46542b, treebright: 0x6b7f38, treecone: 0x3d5730, towerbrown: 0x8d7b7c, towernavy: 0x6d7692, towerbeige: 0xb0b7ab, towergray: 0x8c93a0, towerwhite: 0xcdd3d6, towerblack: 0x4a5164, towerglass: 0x86aed4, lowbuildings: 0xa0776a, lowcream: 0xcfc8b4, land: 0x8a8d84, town: 0xa9b3b8 }

export const wide = ([, , r, top, kind], z, low) => {
  if (kind === 2) { const h = (top - z) / 3.2; return r * (h < 1 ? h ** 0.6 : 1 + 0.4 * Math.min(1, (h - 1) / 3)) }
  const h = (top - z) / (1.15 * r); return r * (h < 1 ? Math.sqrt(1 - (1 - h) ** 2) : 1 - 0.28 * (top - 1.15 * r - z) / Math.max(1, top - 1.15 * r - low))
}

export function build(add, fine) {
  const { z, inner, middle, far } = ground, ring = (r, a) => p3(Math.sign(Math.cos(a)) * middle * (Math.abs(Math.cos(a)) > 1e-6 ? 1 : 0) + r * Math.cos(a), r * Math.sin(a), z), n = 40
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i + 0.5) / n * turn, (i + 1.5) / n * turn]
    for (const [r0, r1] of [[inner, 180], [180, far]]) add('land', [ring(r0, a), ring(r1, a), ring(r1, b), ring(r0, b)], [r0 * a, r0, r0 * a, r1, r0 * b, r1, r0 * b, r0])
    const rise = k => { const u = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1; return town.top[0] + (town.top[1] - town.top[0]) * u }, at = (t, h) => p3(town.far * Math.cos(t), town.far * Math.sin(t), h)
    for (let k = 0; k < 4; k++) { const [t0, t1] = [k, k + 1].map(v => a + (b - a) * v / 4), h = rise(i * 4 + k); add('town', [at(t0, 0), at(t1, 0), at(t1, h), at(t0, h)], [t0 * town.far, 0, t1 * town.far, 0, t1 * town.far, h, t0 * town.far, h]) }
  }
  for (const { from: [x0, y0], to: [x1, y1], top, tone, depth = 30 } of towers) {
    const long = Math.hypot(x1 - x0, y1 - y0), [ux, uy] = [(x1 - x0) / long, (y1 - y0) / long], away = Math.sign(x0 * uy - y0 * ux) || 1, at = (a, b, h) => p3(x0 + ux * a + away * uy * b, y0 + uy * a - away * ux * b, h)
    const [t0, t1] = Array.isArray(top) ? top : [top, top], roof = a => a ? t1 : t0
    for (const [[a, b], [c, e]] of [[[0, 0], [long, 0]], [[0, 0], [0, depth]], [[long, 0], [long, depth]]]) { const w = Math.hypot(c - a, e - b); add(skins[tone], [at(a, b, 0), at(c, e, 0), at(c, e, roof(c)), at(a, b, roof(a))], [0, 0, w, 0, w, roof(c), 0, roof(a)]) }
    add(skins[tone], [at(0, 0, t0), at(long, 0, t1), at(long, depth, t1), at(0, depth, t0)], [0, -1, long, -1, long, -1, 0, -1])
  }
  if (fine) return
  const sides = 6
  for (const tree of trees) {
    const [x, y, , top, kind] = tree, level = [1.2, 1.2 + (top - 1.2) * 0.45, 1.2 + (top - 1.2) * 0.8, top - 0.05 * top, top], at = (i, k) => { const r = k === 4 ? 0.01 : wide(tree, level[k], 1.2); return p3(x + r * Math.cos(i / sides * turn), y + r * Math.sin(i / sides * turn), level[k]) }
    for (let k = 0; k < 4; k++) for (let i = 0; i < sides; i++) add(leaves[kind], [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)], [0, 0, 1, 0, 1, 1, 0, 1])
  }
}
