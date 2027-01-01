// 国立の椅子。上が丸い貝がら形の背もたれと、はね上がる丸い座面。座面の裏の上の方に、白い番号札が付く。原点は人の足もとで、x は右、y はピッチの方、z は上。
import * as THREE from '../../vendor/three.used.min.js'

// 背もたれは [高さ, 幅の半分, 前後]、たたんだ座面も同じ。開いた座面は [前後, 幅の半分, 高さ]。
const back = [[0.35, 0.13, -0.385], [0.42, 0.185, -0.395], [0.53, 0.207, -0.412], [0.64, 0.214, -0.438], [0.73, 0.211, -0.465], [0.785, 0.19, -0.483], [0.822, 0.15, -0.495], [0.846, 0.08, -0.503]]
const folded = [[0.32, 0.12, -0.335], [0.37, 0.172, -0.33], [0.48, 0.2, -0.33], [0.6, 0.203, -0.342], [0.68, 0.18, -0.355], [0.725, 0.125, -0.366], [0.742, 0.06, -0.37]]
const open = [[-0.4, 0.13, 0.43], [-0.35, 0.185, 0.425], [-0.23, 0.21, 0.418], [-0.1, 0.212, 0.42], [-0.01, 0.19, 0.427], [0.03, 0.13, 0.425], [0.045, 0.06, 0.42]]
const upright = ([z, half, y], x, off) => [x * half, y + off, z], lying = ([y, half, z], x, off) => [x * half, y, z + off]

export function chairModel(isOpen, fine) {
  const pos = [], nor = [], info = [], idx = []
  const push = (p, n, part, bright) => { pos.push(...p); const l = Math.hypot(...n) || 1; nor.push(...n.map(v => v / l)); info.push(part, bright) }
  // 縁で閉じる薄い板。表と裏の間は、真ん中がいちばん厚い。hollow は、表の真ん中がへこむ深さ。
  function shell(rows, place, hollow, thick, bright) {
    const across = fine ? 6 : 2, list = fine ? rows : rows.filter((_, i) => i === 0 || i === rows.length - 1 || i % 2 === 0)
    for (const side of [1, -1]) {
      const first = pos.length / 3, spot = (i, j) => { const row = list[Math.min(list.length - 1, Math.max(0, i))], x = Math.min(1, Math.max(-1, j / across * 2 - 1)), edge = 1 - x * x; return place(row, x, -hollow * edge + side * thick * edge ** 0.5) }
      for (let i = 0; i < list.length; i++) for (let j = 0; j <= across; j++) {
        const u = spot(i, j + 1).map((v, k) => v - spot(i, j - 1)[k]), w = spot(i + 1, j).map((v, k) => v - spot(i - 1, j)[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], out = place(list[i], 0, 1).map((v, k) => v - place(list[i], 0, 0)[k]), sign = Math.sign(n[0] * out[0] + n[1] * out[1] + n[2] * out[2]) * side
        push(spot(i, j), n.map(v => v * sign), 0, bright(i / (list.length - 1), side))
      }
      for (let i = 0; i + 1 < list.length; i++) for (let j = 0; j < across; j++) { const a = first + i * (across + 1) + j, b = a + across + 1; idx.push(a, a + 1, b + 1, a, b + 1, b) }
    }
  }
  function box(o, h, part, bright) {
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
      const [i, j] = [(k + 1) % 3, (k + 2) % 3], first = pos.length / 3
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [...o]; p[k] += s * h[k]; p[i] += a * h[i]; p[j] += b * h[j]; push(p, [0, 1, 2].map(v => v === k ? s : 0), part, bright) }
      idx.push(first, first + 1, first + 2, first, first + 2, first + 3)
    }
  }
  shell(back, upright, 0.026, 0.014, (t, side) => (isOpen ? 0.55 : 0.3) + (isOpen ? 0.45 : 0.7) * t ** 0.7 * (side > 0 || !isOpen ? 1 : 0.9))
  if (isOpen) shell(open, lying, 0.012, 0.022, (t, side) => side > 0 ? 0.6 + 0.4 * t : 0.25)
  else shell(folded, upright, -0.012, 0.018, t => 0.4 + 0.6 * t)
  if (!isOpen) box([0, -0.312, 0.655], [0.032, 0.005, 0.014], 2, 1)
  box([0, -0.41, 0.17], [0.03, 0.03, 0.17], 2, 0.06)
  if (fine) { box([0, -0.4, 0.33], [0.25, 0.02, 0.022], 2, 0.12); for (const s of [-1, 1]) box([s * 0.236, -0.34, 0.585], [0.016, 0.1, 0.018], 0, 0.75) }
  const g = new THREE.BufferGeometry()
  for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['info', info, 2]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), size))
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1))
  return g
}
