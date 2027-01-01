import * as THREE from '../../vendor/three.used.min.js'

const SEAT = 0, BLACK = 1, PLATE = 2, spanOf = (a, b) => b.map((v, k) => v - a[k]), unit = v => { const l = Math.hypot(...v) || 1; return v.map(e => e / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

function maker(fine) {
  const pos = [], nor = [], info = [], idx = [], across = fine ? 6 : 2
  const push = (points, normals, part, bright) => { const k = pos.length / 3; points.forEach((p, i) => { pos.push(...p); nor.push(...normals[i]); info.push(part, bright[i] ?? bright) }); idx.push(k, k + 1, k + 2, k, k + 2, k + 3) }
  const flat = (points, part, bright) => { const n = unit(cross(spanOf(points[0], points[2]), spanOf(points[1], points[3]))); push(points, [n, n, n, n], part, bright) }
  return {
    shell(rows, { thick, hollow = 0, rear = SEAT, shade = 0.6 }) {
      const list = fine || rows.length < 4 ? rows : rows.filter((_, i) => i % 2 === 0 || i === rows.length - 1), n = list.length - 1
      const lean = i => { const [a, b] = [list[Math.max(0, i - 1)], list[Math.min(n, i + 1)]]; return unit([0, b[1] - a[1], a[0] - b[0]]) }
      const spot = (i, j, side) => { const [y, z, half] = list[i], t = j / across * 2 - 1, [, a, b] = lean(i), off = side * thick / 2 - hollow * (1 - t * t); return [t * half, y + off * a, z + off * b] }
      const face = (i, j, side) => { const t = j / across * 2 - 1, [, a, b] = lean(i); return unit([-side * 2 * hollow * t / list[i][2], side * a, side * b]) }
      for (const [side, part, dim] of [[1, SEAT, 1], [-1, rear, shade]]) for (let i = 0; i < n; i++) for (let j = 0; j < across; j++) { const at = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]; push(at.map(p => spot(...p, side)), at.map(p => face(...p, side)), part, at.map(([k]) => list[k][3] * dim)) }
      for (let j = 0; j < across; j++) for (const i of [0, n]) flat([spot(i, j, 1), spot(i, j + 1, 1), spot(i, j + 1, -1), spot(i, j, -1)], SEAT, list[i][3] * (i ? 1.1 : 0.9))
      for (let i = 0; i < n; i++) for (const j of [0, across]) flat([spot(i, j, 1), spot(i, j, -1), spot(i + 1, j, -1), spot(i + 1, j, 1)], SEAT, [i, i, i + 1, i + 1].map(k => list[k][3]))
    },
    box([x, y, z], [a, b, c], part, bright) {
      const p = (i, j, k) => [x + i * a, y + j * b, z + k * c]
      flat([p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)], part, bright)
      for (const s of [-1, 1]) { flat([p(-1, s, -1), p(1, s, -1), p(1, s, 1), p(-1, s, 1)], part, bright * 0.8); flat([p(s, -1, -1), p(s, 1, -1), p(s, 1, 1), p(s, -1, 1)], part, bright * 0.6) }
    },
    done() {
      const g = new THREE.BufferGeometry()
      for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['info', info, 2]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), size))
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1))
      return g
    }
  }
}

function shell(fine) {
  const make = maker(fine)
  make.shell([[0.02, 0.375, 0.195, 0.9], [-0.01, 0.393, 0.21, 0.9], [-0.14, 0.392, 0.215, 0.75], [-0.31, 0.385, 0.212, 0.5], [-0.395, 0.405, 0.205, 0.4], [-0.422, 0.47, 0.205, 0.5], [-0.447, 0.6, 0.212, 0.8], [-0.469, 0.73, 0.208, 1], [-0.477, 0.768, 0.192, 1.05], [-0.48, 0.782, 0.165, 1.1]], { thick: 0.016, hollow: 0.014 })
  make.box([0, -0.24, 0.27], [0.03, 0.1, 0.1], BLACK, 0.5)
  return make.done()
}
function stool(fine) {
  const make = maker(fine)
  make.shell([[0.08, 0.375, 0.2, 0.95], [0.05, 0.396, 0.216, 1], [-0.1, 0.392, 0.22, 0.95], [-0.25, 0.396, 0.22, 1], [-0.305, 0.4, 0.218, 1.05], [-0.322, 0.38, 0.215, 0.7], [-0.326, 0.28, 0.205, 0.5]], { thick: 0.016, hollow: 0.01 })
  for (const x of [-0.13, 0.13]) make.box([x, -0.14, 0.24], [0.015, 0.015, 0.14], BLACK, 0.6)
  return make.done()
}
const flip = open => fine => {
  const make = maker(fine)
  make.shell([[-0.405, 0.42, 0.185, 0.4], [-0.424, 0.52, 0.215, 0.65], [-0.449, 0.65, 0.225, 0.9], [-0.469, 0.755, 0.218, 1], [-0.481, 0.81, 0.185, 1.05], [-0.486, 0.838, 0.14, 1.1], [-0.488, 0.85, 0.08, 1.1]], { thick: 0.03, hollow: 0.022, shade: 0.5 })
  if (open) make.shell([[0.04, 0.39, 0.18, 0.95], [0.01, 0.415, 0.2, 0.95], [-0.13, 0.413, 0.205, 0.8], [-0.31, 0.42, 0.2, 0.5], [-0.38, 0.43, 0.19, 0.4]], { thick: 0.035, hollow: 0.012, rear: BLACK })
  else make.shell([[-0.362, 0.36, 0.175, 0.35], [-0.34, 0.42, 0.195, 0.45], [-0.355, 0.56, 0.2, 0.8], [-0.385, 0.68, 0.19, 0.95], [-0.4, 0.71, 0.17, 1]], { thick: 0.035, hollow: 0.008 })
  for (const x of [-0.235, 0.235]) make.box([x, -0.38, 0.29], [0.014, 0.05, 0.14], BLACK, 0.6)
  if (fine) make.box([0, -0.49, 0.852], [0.045, 0.016, 0.004], PLATE, 1)
  return make.done()
}

const none = new THREE.BufferGeometry()
for (const [name, size] of [['position', 3], ['normal', 3], ['info', 2]]) none.setAttribute(name, new THREE.BufferAttribute(new Float32Array(3 * size), size))
none.setIndex([0, 1, 2])

export const NONE = 0, SHELL = 1, STOOL = 2, FLIP = 3
const both = make => [make(true), make(false)]
export const chairSets = () => { const [one, low, up, down] = [shell, stool, flip(true), flip(false)].map(both); return [{ open: [none], folded: [none] }, { open: one, folded: one }, { open: low, folded: low }, { open: up, folded: down }] }
