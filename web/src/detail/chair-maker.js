// 椅子の立体を作る道具（crowd.js の chair.sets に渡す）。原点は座る人の足もとで、x は右、y はピッチの方、z は上（m）。
// 部品 part は、0 椅子の色、1 黒い樹脂、2 番号札やめっきの明るい灰、4 椅子の2つ目の色（crowd.js の second）。bright は明るさ（1 が明るい）。
import * as THREE from '../../vendor/three.used.min.js'

export const COLOUR = 0, BLACK = 1, PALE = 2, SECOND = 4
const minus = (a, b) => a.map((v, k) => v - b[k]), unit = v => { const l = Math.hypot(...v) || 1; return v.map(e => e / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

function maker(fine) {
  const pos = [], nor = [], info = [], idx = []
  const push = (points, normals, part, bright) => { const k = pos.length / 3; points.forEach((p, i) => { pos.push(...p); nor.push(...normals[i]); info.push(part, bright[i] ?? bright) }); idx.push(k, k + 1, k + 2, k, k + 2, k + 3) }
  const flat = (points, part, bright) => { const n = unit(cross(minus(points[2], points[0]), minus(points[3], points[1]))); push(points, [n, n, n, n], part, bright) }
  return {
    fine,
    // 曲がった板。rows は断面に沿う [y, z, 半分の幅, 明るさ] で、進む向きの右が座る人の側。hollow は真ん中のくぼみ、front と rear は表と裏の part、shade は裏の明るさ。
    shell(rows, { thick, hollow = 0, front = COLOUR, rear = front, shade = 0.6 }) {
      const across = fine || Math.abs(hollow) >= .03 ? 6 : 2
      const list = fine || rows.length < 4 ? rows : rows.filter((_, i) => i % 2 === 0 || i === rows.length - 1), n = list.length - 1
      const lean = i => { const [a, b] = [list[Math.max(0, i - 1)], list[Math.min(n, i + 1)]]; return unit([0, b[1] - a[1], a[0] - b[0]]) }
      const spot = (i, j, side) => { const [y, z, half] = list[i], t = j / across * 2 - 1, [, a, b] = lean(i), off = side * thick / 2 - hollow * (1 - t * t); return [t * half, y + off * a, z + off * b] }
      const face = (i, j, side) => { const t = j / across * 2 - 1, [, a, b] = lean(i); return unit([-side * 2 * hollow * t / list[i][2], side * a, side * b]) }
      for (const [side, part, dim] of [[1, front, 1], [-1, rear, shade]]) for (let i = 0; i < n; i++) for (let j = 0; j < across; j++) { const at = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]; push(at.map(p => spot(...p, side)), at.map(p => face(...p, side)), part, at.map(([k]) => list[k][3] * dim)) }
      for (let j = 0; j < across; j++) for (const i of [0, n]) flat([spot(i, j, 1), spot(i, j + 1, 1), spot(i, j + 1, -1), spot(i, j, -1)], rear, list[i][3] * (i ? 1.1 : 0.9))
      for (let i = 0; i < n; i++) for (const j of [0, across]) flat([spot(i, j, 1), spot(i, j, -1), spot(i + 1, j, -1), spot(i + 1, j, 1)], rear, [i, i, i + 1, i + 1].map(k => list[k][3]))
    },
    // 箱。中心と、半分の大きさ。
    box([x, y, z], [a, b, c], part, bright) {
      // 近くの肘掛けと金具は、角を数mm落とす。8隅で3面に分けた24点を縁と側面で共有する。
      if (fine && Math.min(a, b, c) >= .007) {
        const start = pos.length / 3, radius = Math.min(.005, Math.min(a, b, c) * .28)
        const centre = [x, y, z], half = [a, b, c]
        const sign = (i, axis) => i & (1 << axis) ? 1 : -1
        const vertex = (i, axis) => start + 3 * i + axis
        const quad = (i, j, k, l) => idx.push(i, j, k, i, k, l)
        for (let i = 0; i < 8; i++) {
          for (let axis = 0; axis < 3; axis++) {
            for (let j = 0; j < 3; j++) {
              pos.push(centre[j] + sign(i, j) * (half[j] - (j === axis ? 0 : radius)))
              nor.push(j === axis ? sign(i, j) : 0)
            }
            info.push(part, bright * (axis === 0 ? .6 : axis === 1 ? .8 : sign(i, 2) > 0 ? 1 : .5))
          }
          const k = vertex(i, 0)
          if (sign(i, 0) * sign(i, 1) * sign(i, 2) > 0) idx.push(k, k + 1, k + 2)
          else idx.push(k, k + 2, k + 1)
        }
        for (let axis = 0; axis < 3; axis++) {
          const j = (axis + 1) % 3, k = (axis + 2) % 3, step = 1 << axis
          for (const i of [0, step]) {
            const at = bits => vertex(i | bits, axis)
            const [u, v] = i ? [1 << j, 1 << k] : [1 << k, 1 << j]
            quad(at(0), at(u), at(u | v), at(v))
          }
          for (let i = 0; i < 8; i++) if (!(i & step)) {
            const [u, v] = sign(i, j) === sign(i, k) ? [j, k] : [k, j]
            quad(vertex(i, u), vertex(i, v), vertex(i | step, v), vertex(i | step, u))
          }
        }
        return
      }
      const p = (i, j, k) => [x + i * a, y + j * b, z + k * c]
      flat([p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)], part, bright)
      for (const s of [-1, 1]) { flat([p(-1, s, -1), p(1, s, -1), p(1, s, 1), p(-1, s, 1)], part, bright * 0.8); flat([p(s, -1, -1), p(s, 1, -1), p(s, 1, 1), p(s, -1, 1)], part, bright * 0.6) }
    },
    // p から q への角棒（脚など）。half は太さの半分。
    leg(p, q, half, part, bright) {
      const way = unit(minus(q, p)), s = unit(cross(way, Math.abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), t = cross(way, s), at = (e, i, j) => e.map((v, k) => v + half * (i * s[k] + j * t[k]))
      for (const [i, j, i2, j2] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) flat([at(p, i, j), at(p, i2, j2), at(q, i2, j2), at(q, i, j)], part, bright)
    },
    done() {
      const g = new THREE.BufferGeometry()
      for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['info', info, 2]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), size))
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1))
      return g
    }
  }
}

// draw(make, open) が、椅子1脚の形を足す。open が真なら座面を下ろした形。座面が動かない椅子は、folds を偽にする。返す物は、chair.sets の1つ分。
export function chairSet(draw, folds = true) {
  const both = open => [true, false].map(fine => { const make = maker(fine); draw(make, open); return make.done() }), open = both(true)
  return { open, folded: folds ? both(false) : open }
}
// 椅子の無い席（車いす、立ち見）に渡す、見えない1つの点。
const nothing = new THREE.BufferGeometry()
for (const [name, size] of [['position', 3], ['normal', 3], ['info', 2]]) nothing.setAttribute(name, new THREE.BufferAttribute(new Float32Array(3 * size), size))
nothing.setIndex([0, 1, 2])
export const noChair = { open: [nothing], folded: [nothing] }
