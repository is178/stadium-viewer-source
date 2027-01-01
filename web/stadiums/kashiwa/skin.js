import * as THREE from '../../vendor/three.used.min.js'
import { COLOUR, PALE } from '../../src/detail/chair-maker.js'

const range = (n, make = i => i) => Array.from({ length: n }, (_, i) => make(i)), minus = (a, b) => a.map((v, k) => v - b[k]), unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const soft = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
function curve(points) {
  const n = points.length - 1, at = (i, t) => { const [a, b, c, e] = [-1, 0, 1, 2].map(k => points[Math.max(0, Math.min(n, i + k))]); return b.map((v, j) => 0.5 * (2 * v + (c[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * c[j] - e[j]) * t * t + (3 * v - a[j] - 3 * c[j] + e[j]) * t ** 3)) }
  const list = [...range(n * 8, i => at(i >> 3, i % 8 / 8)), points[n]], far = [0]; for (let i = 1; i < list.length; i++) far.push(far[i - 1] + Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]))
  return { long: far.at(-1), at(s) { let i = 1; while (i < far.length - 1 && far[i] < s) i++; const t = Math.max(0, Math.min(1, (s - far[i - 1]) / (far[i] - far[i - 1] || 1))); return list[i - 1].map((v, j) => v + (list[i][j] - v) * t) } }
}

// 部品を足していく入れ物。点は [x, y, z]（x は右、y はピッチの方）、info は部品と明るさ（chair-maker.js と同じ）。
export function skins(fine) {
  const pos = [], nor = [], info = [], idx = [], labels = new Map()
  const push = (p, n, part, bright) => { pos.push(...p); nor.push(...n); info.push(part, bright); return info.length / 2 - 1 }, tile = (a, b, c, e) => idx.push(a, b, c, a, c, e)
  return {
    fine,
    // 板。rows は断面に沿う [y, z, 半分の幅, 明るさ] で、進む向きの右が表。round は終わりの角の丸み（m）、sag は終わりの縁の真ん中が下がる長さ（負なら山なり）、hollow は面の真ん中のくぼみ。
    // band は、縁の裏の一段厚い帯の [高さ, 厚さ, 帯より下の裏の明るさ]。cols と mid は、横と縦の分け方。flip が -1 なら、進む向きの左が表。sides は、描く面（1 が表、-1 が裏）。lip は縁の明るさ。
    sheet(rows, { thick, round, sag = 0, hollow = 0, band, tag, cols, mid, turns, sides = [1, -1], flip = 1, rear = COLOUR, shade = 0.6, lip = 1 }) {
      const { long, at } = curve(rows), top = [...range(turns + 1, i => i / turns * Math.PI / 2)].reverse()
      const stops = [...range(mid + 1, i => (long - round) * i / (mid + 1)), ...band ? [long - band[0] - 0.008, long - band[0]] : [], ...top.map(a => long - round * (1 - Math.cos(a)))].sort((a, b) => a - b).filter((s, i, all) => !i || s - all[i - 1] > 1e-4), n = stops.length - 1
      const place = (s, j) => {
        const t = j / cols * 2 - 1, inward = Math.max(0, s - (long - round)), less = round - Math.sqrt(Math.max(0, round ** 2 - inward ** 2)), [, , wide] = at(s), x = t * (wide - less), k = 1 - (x / wide) ** 2, v = s - sag * k * soft(long * 0.55, long, s), [y, z] = at(v), [a, b] = [at(Math.max(0, v - 0.01)), at(Math.min(long, v + 0.01))], [, ny, nz] = unit([0, b[1] - a[1], a[0] - b[0]])
        const dip = hollow * flip * k; return [x, y - ny * dip, z - nz * dip]
      }
      const front = stops.map(s => range(cols + 1, j => place(s, j)))
      const normals = (points, sign) => {
        const near = (i, j) => points[Math.max(0, Math.min(n, i))][Math.max(0, Math.min(cols, j))]
        return points.map((row, i) => row.map((_, j) => unit(cross(minus(near(i + 1, j), near(i - 1, j)), minus(near(i, j + 1), near(i, j - 1)))).map(v => v * sign)))
      }
      const normal = normals(front, flip), bright = stops.map(s => at(s)[3])
      const inset = i => band && stops[i] < long - band[0] - .001
      const fold = j => {
        const edge = Math.abs(2 * j / cols - 1)
        return soft(.57, .72, edge) * (1 - .68 * soft(.72, .84, edge))
      }
      const depth = (i, j) => inset(i) ? thick + .009 * fold(j) : band ? band[1] : thick
      const move = (p, v, k) => p.map((x, i) => x + v[i] * k)
      for (const side of sides) {
        const points = side > 0 ? front : front.map((row, i) => row.map((p, j) => move(p, normal[i][j], -depth(i, j))))
        const directions = side > 0 ? normal : normals(points, -flip)
        const grid = points.map((row, i) => row.map((p, j) => {
          const tone = side > 0 ? 1 : shade * (inset(i) ? band[2] + .22 * fold(j) : 1)
          return push(p, directions[i][j], side > 0 ? COLOUR : rear, bright[i] * tone)
        }))
        for (let i = 0; i < n; i++) for (let j = 0; j < cols; j++) tile(grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j])
      }
      const loop = [...range(n + 1, i => [i, cols]), ...range(cols - 1, j => [n, cols - 1 - j]), ...range(n + 1, i => [n - i, 0])], steps = fine ? 4 : 2
      const rim = loop.map(([i, j], k) => { const [p, q] = [loop[Math.max(0, k - 1)], loop[Math.min(loop.length - 1, k + 1)]].map(([a, b]) => front[a][b]), m = normal[i][j], out = unit(cross(m, minus(q, p))).map(v => v * flip), r = depth(i, j) / 2, core = move(front[i][j], m, -r); return range(steps + 1, e => { const a = e / steps * Math.PI, v = m.map((x, f) => x * Math.cos(a) + out[f] * Math.sin(a)); return push(move(core, v, r), v, a > 2 ? rear : COLOUR, bright[i] * lip * (1 + (shade - 1) * soft(1.8, Math.PI, a))) }) })
      for (let k = 0; k + 1 < rim.length; k++) for (let e = 0; e < steps; e++) {
        const a = rim[k][e], b = rim[k + 1][e], c = rim[k + 1][e + 1], d = rim[k][e + 1]
        const start = pos[3 * rim[k][steps / 2]], end = pos[3 * rim[k + 1][steps / 2]]
        if (!tag || e < steps / 2 || k < n || k >= n + cols || start <= tag[0] || end >= tag[1]) {
          tile(a, b, c, d)
          continue
        }
        const edge = (i, j, x, level) => {
          const cut = Math.min(start, Math.max(end, x)), t = (cut - start) / (end - start)
          const lerp = data => [0, 1, 2].map(k => data[i * 3 + k] * (1 - t) + data[j * 3 + k] * t)
          const point = lerp(pos), direction = unit(lerp(nor))
          if (level === undefined) return push(point, direction, info[i * 2], info[i * 2 + 1])
          const vertex = push(point, direction, PALE, .83)
          labels.set(vertex, [(cut - left) / (right - left), 2 - 2 * level / steps])
          return vertex
        }
        const [left, right] = tag
        if (start > right) tile(a, edge(a, b, right), edge(d, c, right), d)
        tile(edge(a, b, right, e), edge(a, b, left, e), edge(d, c, left, e + 1), edge(d, c, right, e + 1))
        if (end < left) tile(edge(a, b, left), b, c, edge(d, c, left))
      }
    },
    bolt([x, y, z], r) {
      const core = push([x, y - r * .38, z], [0, -1, 0], PALE, 1.05)
      const rim = range(8, i => {
        const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a)
        return push([x + c * r, y, z + s * r], [c * .8, -.6, s * .8], PALE, .78)
      })
      for (let i = 0; i < rim.length; i++) idx.push(core, rim[i], rim[(i + 1) % rim.length])
    },
    cup([x, y, z], radius, high, part, bright) {
      const n = fine ? 16 : 6, ring = (r, h, normal, b) => range(n + 1, i => { const a = i / n * 2 * Math.PI, [c, s] = [Math.cos(a), Math.sin(a)]; return push([x + c * r, y + s * r, z + h], normal(c, s), part, b) }), wall = (p, q) => { for (let i = 0; i < n; i++) tile(p[i], p[i + 1], q[i + 1], q[i]) }, out = (c, s) => [c, s, 0], up = () => [0, 0, 1], into = (c, s) => [-c, -s, 0], thin = radius - 0.005
      wall(ring(radius * 0.86, 0, out, bright * 0.6), ring(radius, high, out, bright))
      if (fine) { wall(ring(radius, high, up, bright * 1.2), ring(thin, high, up, bright * 1.2)); wall(ring(thin, high, into, bright), ring(thin * 0.9, high * 0.25, into, -0.3)) }
      const [middle, edge] = [push([x, y, z + high * (fine ? 0.25 : 0.9)], [0, 0, 1], part, -0.35), ring(thin, high * (fine ? 0.25 : 0.9), up, -0.35)]; for (let i = 0; i < n; i++) idx.push(middle, edge[i], edge[i + 1])
    },
    label(origin, right, up, part, bright) {
      const n = unit(cross(right, up))
      tile(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
        const vertex = push(origin.map((v, k) => v + right[k] * i + up[k] * j), n, part, bright)
        labels.set(vertex, [(i + 1) / 2, (j + 1) / 2])
        return vertex
      }))
    },
    onto(g) {
      const out = new THREE.BufferGeometry(), base = g.attributes.info.count
      for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['info', info, 2]]) out.setAttribute(name, new THREE.BufferAttribute(new Float32Array([...g.attributes[name].array, ...list]), size))
      const sticker = new Float32Array(out.attributes.info.count * 2).fill(-1)
      for (const [i, uv] of labels) sticker.set(uv, (i + base) * 2)
      out.setAttribute('sticker', new THREE.BufferAttribute(sticker, 2))
      out.setIndex(new THREE.BufferAttribute(new Uint16Array([...g.index.array, ...idx.map(i => i + base)]), 1)); return out
    }
  }
}
