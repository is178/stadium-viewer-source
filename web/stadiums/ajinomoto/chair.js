import * as THREE from '../../vendor/three.used.min.js'
import { chairLift } from './geometry.js'
import { KINDS } from './rows.js'
import { chairSet, COLOUR, SECOND } from '../../src/detail/chair-maker.js'
import { albedo } from '../../src/detail/shade.js'

const DIP = 0.006, THICK = 0.008
// 共通の人の形を置く所。席の印から ahead だけピッチの側で、床から up だけ上。
export const SITTER = { ahead: 0.28, up: 0.05 }
const seat = [[0.024, 0.452, 0.17, 0.9, 0.004], [0.012, 0.478, 0.186, 1, 0.008], [-0.13, 0.476, 0.205, 0.95, 0.012], [-0.24, 0.46, 0.204, 0.62, 0.017], [-0.3, 0.446, 0.2, 0.45, 0.023], [-0.328, 0.476, 0.2, 0.45, 0.026]]
const back = [[-0.336, 0.55, 0.203, 0.65], [-0.352, 0.67, 0.207, 0.92], [-0.37, 0.763, 0.207, 1], [-0.377, 0.79, 0.201, 1.05], [-0.38, 0.807, 0.185, 1.1], [-0.381, 0.813, 0.16, 1.1]].map(row => [...row, 0.028])
const mirror = list => [...list.map(([t, bright]) => [-t, bright]), ...list.slice(0, -1).reverse()]
const across = { fine: mirror([[1, 1.8], [0.9, 1.4], [0.8, 1.3], [0.74, 0.6], [0.55, 0.78], [0, 0.85]]), coarse: mirror([[1, 1.5], [0.6, 0.75], [0, 0.8]]) }
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l) }, minus = (a, b) => a.map((v, k) => v - b[k]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
function spotOf(rows, i, t, way) {
  const [y, z, half, , hollow] = rows[i], [a, b] = [rows[Math.max(0, i - 1)], rows[Math.min(rows.length - 1, i + 1)]], [, ny, nz] = unit([0, b[1] - a[1], a[0] - b[0]]), off = way * THICK - hollow * (1 - t * t)
  return [t * half, y + ny * off, z + nz * off - DIP * (1 - t * t) * Math.max(0, (z - 0.55) / 0.262)]
}
function shell(face, fine) {
  const rows = [...seat, ...back].filter((_, i, { length }) => fine || i % 2 === 0 || i === length - 1), columns = across[fine ? 'fine' : 'coarse'], n = rows.length - 1, m = columns.length - 1
  for (const way of [1, -1]) {
    const grid = rows.map((_, i) => columns.map(([t]) => spotOf(rows, i, t, way))), normal = (i, j) => unit(cross(minus(grid[i][Math.min(m, j + 1)], grid[i][Math.max(0, j - 1)]), minus(grid[Math.min(n, i + 1)][j], grid[Math.max(0, i - 1)][j])).map(v => v * way))
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const at = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]; face(at.map(([a, b]) => grid[a][b]), at.map(([a, b]) => normal(a, b)), way > 0 ? COLOUR : SECOND, at.map(([a, b]) => way > 0 ? rows[a][3] : columns[b][1] * (rows[a][1] > 0.8 ? 1.25 : 0.95))) }
  }
  const edge = rows.map((_, i) => i).filter(i => rows[i][0] > -0.29)
  for (const s of [-1, 1]) for (let k = 1; k < edge.length; k++) { const [p, q] = [edge[k - 1], edge[k]].map(i => spotOf(rows, i, s, 1)), low = ([x, y, z]) => [x - s * 0.004, y, z - 0.032]; face([p, q, low(q), low(p)], Array(4).fill([s, 0, 0.15]), COLOUR, 0.8) }
}
function outline(fine) {
  const list = fine ? back.map((_, i) => i) : [0, 2, 4, 5], last = back.length - 1, top = { front: 0.006, rear: 0.003, drop: 0.003, out: [0, 0, 1] }
  const side = way => list.map(i => { const k = Math.max(0, i - 1) / (last - 1); return { p: spotOf(back, i, way, -1), front: 0.005 + 0.005 * k, rear: 0.002 + 0.003 * k, drop: top.drop * k ** 2, dim: i < 4, out: unit([way, 0.2, [0.4, 0.5, 0.7, 1, 1.6, 3][i]]) } })
  return [...side(-1), ...(fine ? [-0.8, -0.55, -0.28, 0, 0.28, 0.55, 0.8] : [-0.6, 0, 0.6]).map(t => ({ ...top, p: spotOf(back, last, t, -1) })), ...side(1).reverse()]
}
function finish(model, fine) {
  const at = { position: [], normal: [], info: [] }, idx = [...model.index.array], first = model.attributes.position.count, up = [0, 0, 1], round = [0, -0.6, 0.8]
  const face = (points, normals, part, bright) => { const k = first + at.position.length / 3; points.forEach(([x, y, z], i) => { at.position.push(x, y, z); at.normal.push(...normals[i]); at.info.push(part, bright[i] ?? bright) }); idx.push(k, k + 1, k + 2, k, k + 2, k + 3) }
  shell(face, fine)
  const rim = outline(fine), spot = ({ p: [x, y, z], front, rear, drop, out }, k) => [x + out[0] * 0.003, y + [front, -rear, -rear - 0.004][k], z + 0.004 - [0, 0.002, 0.002 + drop][k]]
  for (let i = 1; i < rim.length; i++) {
    const [p, q] = [rim[i - 1], rim[i]], part = p.dim || q.dim ? SECOND : COLOUR
    if (!fine) { const lean = v => unit([v.out[0], v.out[1] - 0.3, v.out[2]]), over = (v, k) => { const [x, y, z] = spot(v, k); return [x, y, z + (k ? 0.003 : 0.005)] }; face([over(p, 0), over(q, 0), over(q, 2), over(p, 2)], [lean(p), lean(q), lean(q), lean(p)], part, 1.65); continue }
    face([spot(p, 0), spot(q, 0), spot(q, 1), spot(p, 1)], [p.out, q.out, q.out, p.out], part, 1.7)
    if (p.drop && q.drop) face([spot(p, 1), spot(q, 1), spot(q, 2), spot(p, 2)], [round, round, round, round], part, 1.6)
  }
  const n = fine ? 12 : 6, [x, y, low, high] = [0.18, -0.425, 0.602, 0.679], ring = (i, r, z) => { const a = i / n * 2 * Math.PI; return [x + r * Math.cos(a), y + r * Math.sin(a), z] }
  for (let i = 0; i < n; i++) {
    const out = [i, i + 1].map(k => { const a = k / n * 2 * Math.PI; return [Math.cos(a), Math.sin(a), 0] })
    face([ring(i, 0.036, low), ring(i + 1, 0.036, low), ring(i + 1, 0.045, high), ring(i, 0.045, high)], [out[0], out[1], out[1], out[0]], COLOUR, -0.2)
    if (fine) face([ring(i, 0.045, high), ring(i + 1, 0.045, high), ring(i + 1, 0.038, high), ring(i, 0.038, high)], [round, round, round, round], COLOUR, 0.1)
    face([[x, y, high - 0.014], ring(i, 0.041, high - 0.003), ring(i + 1, 0.041, high - 0.003), [x, y, high - 0.014]], [up, up, up, up], COLOUR, [-0.38, -0.12, -0.12, -0.38])
  }
  const joined = new THREE.BufferGeometry()
  for (const [name, list] of Object.entries(at)) joined.setAttribute(name, new THREE.BufferAttribute(Float32Array.from([...model.attributes[name].array, ...list]), name === 'info' ? 2 : 3))
  joined.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1)); return joined.translate(0, 0.2 - SITTER.ahead, -SITTER.up)
}
const arms = lift => make => { for (const s of [-0.024, 0.024]) { make.leg([s, -0.31, 0.42], [s, -0.31, 0.25], 0.011, SECOND, 0.1); make.leg([s, -0.31, 0.25], [s, -0.56, 0.22 - lift / 2], 0.006, SECOND, 0) } }
const forms = [1, 2].map(tier => { const { open } = chairSet(arms(chairLift(tier)), false), both = open.map((model, i) => finish(model, !i)); return { open: both, folded: both } })
export const chairSets = () => forms

const BEHIND = 0.15
const warm = hex => Math.min(255, Math.round((hex >> 16) * 1.04)) << 16 | (hex >> 8 & 255) * 0.98 << 8 | (hex & 255) * 0.9
const sheets = (lift, rear, rim) => [{ from: [-0.21, 0.45 + lift], to: [0.1, 0.46 + lift], half: [0.195, 0.205], flat: true }, { from: [0.1, 0.46 + lift], to: [0.18, 0.82 + lift], half: [0.202, 0.208], round: 0.14, rear, rim: [0.03, rim] }]
export const CHAIRS = Object.fromEntries(Object.entries(KINDS).map(([kind, { colour, lit = 1.4 }]) => { const high = kind === 'upper_seats', rear = warm(albedo(colour, lit / BEHIND)); return [kind, { set: +high, base: albedo(colour, lit), second: rear, sheets: sheets(chairLift(high ? 2 : 1), rear, albedo(colour, lit / 1.7)) }] }))
