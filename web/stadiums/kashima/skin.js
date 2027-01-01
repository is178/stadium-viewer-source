import * as THREE from '../../vendor/three.used.min.js'
import { COLOUR } from '../../src/detail/chair-maker.js'

const range = n => Array.from({ length: n }, (_, i) => i), unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }, minus = (a, b) => a.map((v, k) => v - b[k]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
function smooth(points) {
  const n = points.length - 1, at = (i, t) => { const [a, b, c, e] = [-1, 0, 1, 2].map(k => points[Math.max(0, Math.min(n, i + k))]); return b.map((v, j) => 0.5 * (2 * v + (c[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * c[j] - e[j]) * t * t + (3 * v - a[j] - 3 * c[j] + e[j]) * t ** 3)) }
  const list = [...range(n * 8).map(i => at(i >> 3, i % 8 / 8)), points[n]], far = [0]; for (let i = 1; i < list.length; i++) far.push(far[i - 1] + Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]))
  return { long: far.at(-1), at(s) { let i = 1; while (i < far.length - 1 && far[i] < s) i++; const t = Math.max(0, Math.min(1, (s - far[i - 1]) / (far[i] - far[i - 1] || 1))); return list[i - 1].map((v, j) => v + (list[i][j] - v) * t) } }
}
// 1枚の板。line は断面に沿う [y, z, 半分の幅, 明るさ, 真ん中のくぼみ, 真ん中の畝の高さ] で、進む向きの右が座る人の側。round は始まりと終わりの角の丸み（m）、mid は間の分け方、rear は裏の部品、shade は裏の明るさ。round が 0 の端は、角を丸めない。sides は、描く面（1 が表、-1 が裏）。turns は、縁の半円の分け方（0 なら縁を描かない）、corner は角の丸みの分け方。seen は、裏を描き始める行（それより前の裏は、見えないので描かない）。
export function skin(line, { thick, round, mid = 6, cols = 10, rear = COLOUR, shade = 0.6, sides = [1, -1], turns = 4, corner = [0, 0.3, 0.6, 1], seen = 0 }) {
  const { long, at } = smooth(line), turn = corner.map(t => t * Math.PI / 2), rows = [...(round[0] ? turn : [0]).map(a => [round[0] * (1 - Math.cos(a)), round[0] * (1 - Math.sin(a))]), ...range(mid).map(i => [round[0] + (long - round[0] - round[1]) * (i + 1) / (mid + 1), 0]), ...(round[1] ? turn.toReversed() : [0]).map(a => [long - round[1] * (1 - Math.cos(a)), round[1] * (1 - Math.sin(a))])]
  const n = rows.length - 1, front = rows.map(([s, less]) => { const [y, z, half, , hollow, ridge = 0] = at(s), [a, b] = [at(Math.max(0, s - 0.01)), at(Math.min(long, s + 0.01))], [, ny, nz] = unit([0, b[1] - a[1], a[0] - b[0]]); return range(cols + 1).map(j => { const t = j / cols * 2 - 1, x = t * (half - less), dip = hollow * (1 - (x / half) ** 2) - ridge * Math.exp(-((x / half / 0.32) ** 2)); return [x, y - ny * dip, z - nz * dip] }) })
  const bright = rows.map(([s]) => at(s)[3]), near = (i, j) => front[Math.max(0, Math.min(n, i))][Math.max(0, Math.min(cols, j))], normal = front.map((row, i) => row.map((_, j) => unit(cross(minus(near(i + 1, j), near(i - 1, j)), minus(near(i, j + 1), near(i, j - 1))))))
  const pos = [], nor = [], info = [], idx = [], push = (p, m, part, light) => { pos.push(...p); nor.push(...m); info.push(part, light); return pos.length / 3 - 1 }, tile = (a, b, c, e) => idx.push(a, b, c, a, c, e), move = (p, v, k) => p.map((x, i) => x + v[i] * k)
  for (const [side, part, dim] of [[1, COLOUR, 1], [-1, rear, shade]].filter(([side]) => sides.includes(side))) { const grid = front.map((row, i) => row.map((p, j) => push(side > 0 ? p : move(p, normal[i][j], -thick), normal[i][j].map(v => v * side), part, bright[i] * dim))); for (const i of range(n)) if (side > 0 || i >= seen) for (const j of range(cols)) tile(grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]) }
  if (!turns) return { pos, nor, info, idx }
  const loop = [...range(cols).map(j => [0, j]), ...range(n).map(i => [i, cols]), ...range(cols).map(j => [n, cols - j]), ...range(n).map(i => [n - i, 0])], steps = range(turns + 1).map(k => k / (turns || 1) * Math.PI)
  const rim = loop.map(([i, j], k) => { const [p, q] = [loop.at(k - 1), loop[(k + 1) % loop.length]].map(([a, b]) => front[a][b]), m = normal[i][j], out = unit(cross(m, minus(q, p))), core = move(front[i][j], m, -thick / 2); return steps.map(a => { const v = m.map((x, e) => x * Math.cos(a) + out[e] * Math.sin(a)); return push(move(core, v, thick / 2), turns > 1 ? v : unit(m.map((x, e) => x * Math.cos(a) * 0.5 + out[e])), a > 3 || sides.length < 2 ? rear : COLOUR, bright[i] * (1 + (shade - 1) * a / Math.PI)) }) })
  rim.forEach((a, k) => { const b = rim[(k + 1) % rim.length]; for (const s of range(turns)) tile(a[s], b[s], b[s + 1], a[s + 1]) })
  return { pos, nor, info, idx }
}
// 口の開いた筒（飲み物入れ）。at は底の中心、r は底と口の半径、wall は壁の厚さ、light は外と中の明るさ。
export function tube({ at: [x, y, z], high, r: [low, top], wall, part, light: [out, inside], count = 10 }) {
  const pos = [], nor = [], info = [], idx = [], way = range(count + 1).map(i => [Math.cos(i / count * 2 * Math.PI), Math.sin(i / count * 2 * Math.PI)])
  const ring = (r, h, normal, light) => way.map(([c, s]) => { pos.push(x + c * r, y + s * r, z + h); nor.push(...normal(c, s)); info.push(part, light); return pos.length / 3 - 1 }), wrap = (a, b) => { for (const i of range(count)) idx.push(a[i], a[i + 1], b[i + 1], a[i], b[i + 1], b[i]) }
  const side = k => (c, s) => [c * k, s * k, 0], up = () => [0, 0, 1], floor = 0.012
  wrap(ring(low, 0, side(1), out * 0.7), ring(top, high, side(1), out)); wrap(ring(top, high, up, out * 2.2), ring(top - wall, high, up, out * 2.2)); wrap(ring(top - wall, high, side(-1), inside), ring(low - wall, floor, side(-1), inside * 0.4)); wrap(ring(low - wall, floor, up, inside * 0.5), ring(0.001, floor, up, inside * 0.5))
  return { pos, nor, info, idx }
}
export function dressed(g, skins) {
  const lists = { position: [[...g.attributes.position.array], 'pos', 3], normal: [[...g.attributes.normal.array], 'nor', 3], info: [[...g.attributes.info.array], 'info', 2] }, index = [...g.index.array], out = new THREE.BufferGeometry()
  for (const one of skins) { const base = lists.position[0].length / 3; for (const [list, key] of Object.values(lists)) list.push(...one[key]); index.push(...one.idx.map(i => i + base)) }
  for (const [name, [list, , size]] of Object.entries(lists)) out.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), size))
  out.setIndex(new THREE.BufferAttribute(new Uint16Array(index), 1)); return out
}
