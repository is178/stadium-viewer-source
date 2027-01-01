import * as THREE from '../../vendor/three.used.min.js'

export const HALF = 0.2285, PLAIN = 0, PADDED = 1
const shapes = [
  { back: [[0.35, 0.15, -0.335], [0.5, 0.165, -0.365], [0.66, 0.182, -0.412], [0.78, 0.194, -0.455], [0.815, 0.197, -0.468]], thick: 0.026, horn: 0.012,
    folded: [[0.37, 0.165, -0.262], [0.42, 0.186, -0.258], [0.58, 0.191, -0.282], [0.72, 0.19, -0.318], [0.755, 0.18, -0.33]], open: [[-0.34, 0.17, 0.41], [-0.2, 0.188, 0.42], [0, 0.19, 0.44], [0.055, 0.175, 0.435]], pan: 0.045, plate: 0.755 },
  { back: [[0.4, 0.2, -0.33], [0.62, 0.21, -0.375], [0.85, 0.213, -0.44], [0.97, 0.205, -0.48], [1.0, 0.18, -0.49]], thick: 0.05, horn: 0,
    folded: [[0.33, 0.19, -0.235], [0.4, 0.2, -0.225], [0.62, 0.2, -0.26], [0.7, 0.195, -0.285]], open: [[-0.34, 0.19, 0.42], [-0.2, 0.2, 0.44], [0.04, 0.2, 0.46], [0.09, 0.18, 0.45]], pan: 0.08, plate: 0.93, cloth: 0.035 }
]
const upright = ([z, half, y], t, off, lift = 0) => [t * half, y + off, z + lift], lying = ([y, half, z], t, off) => [t * half, y, z + off]

export function chairModel(kind, isOpen, fine) {
  const { back, thick, horn, folded, open, pan, plate, cloth } = shapes[kind], pos = [], nor = [], info = [], idx = []
  function quad(a, b, c, e, part, bright) {
    const u = c.map((v, k) => v - a[k]), w = e.map((v, k) => v - b[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1, at = pos.length / 3
    for (const [i, p] of [a, b, c, e].entries()) { pos.push(...p); nor.push(...n.map(v => v / l)); info.push(part, bright[i] ?? bright) }
    idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
  }
  function slab(rows, place, deep, hollow, part, bright, lift = () => 0) {
    const across = fine ? 4 : 2, list = fine ? rows : [rows[0], rows[rows.length >> 1], rows.at(-1)], last = list.length - 1
    const spot = (i, j, side) => { const t = j / across * 2 - 1; return place(list[i], t, side * deep / 2 - hollow * (1 - t * t), i === last ? lift(Math.abs(t)) : 0) }, tone = i => bright(i / last)
    for (const side of [1, -1]) for (let i = 0; i < last; i++) for (let j = 0; j < across; j++) { const k = side > 0 ? [j, j + 1] : [j + 1, j]; quad(spot(i, k[0], side), spot(i, k[1], side), spot(i + 1, k[1], side), spot(i + 1, k[0], side), part, [tone(i), tone(i), tone(i + 1), tone(i + 1)]) }
    for (let j = 0; j < across; j++) for (const i of [0, last]) quad(spot(i, j, 1), spot(i, j + 1, 1), spot(i, j + 1, -1), spot(i, j, -1), part, i ? 1.15 : 0.2)
    for (let i = 0; i < last; i++) for (const j of [0, across]) quad(spot(i, j, 1), spot(i, j, -1), spot(i + 1, j, -1), spot(i + 1, j, 1), part, [tone(i), tone(i), tone(i + 1), tone(i + 1)])
  }
  function box([x, y, z], [a, b, c], part, bright) {
    const p = (i, j, k) => [x + i * a, y + j * b, z + k * c]
    quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), part, bright); quad(p(-1, 1, -1), p(1, 1, -1), p(1, 1, 1), p(-1, 1, 1), part, bright * 0.8); quad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), part, bright * 0.7)
    for (const i of [-1, 1]) quad(p(i, -1, -1), p(i, 1, -1), p(i, 1, 1), p(i, -1, 1), part, bright * 0.6)
  }
  const rise = isOpen ? t => 0.45 + 0.55 * t : t => 0.12 + 0.88 * t ** 1.3
  slab(back, upright, thick, 0.02, 0, rise, t => t > 0.7 ? horn : 0)
  if (isOpen) slab(open, lying, pan, 0.008, 0, t => 0.5 + 0.4 * t); else slab(folded, upright, pan, -0.012, 0, t => 0.35 + 0.65 * t)
  if (cloth) {
    const inset = rows => rows.map(([a, half, b]) => [a, half - 0.04, b]); slab(inset(back).map(([z, half, y], i, all) => [i === all.length - 1 ? z - 0.045 : z, half, y + 0.03]), upright, cloth, 0.012, 4, rise)
    if (isOpen) slab(inset(open).map(([y, half, z]) => [y, half, z + 0.04]), lying, 0.04, 0.01, 4, t => 0.5 + 0.4 * t)
  }
  const rear = back.findIndex(([z]) => z > plate), [low, high] = [back[rear - 1] ?? back.at(-2), back[rear] ?? back.at(-1)], y = low[2] + (high[2] - low[2]) * (plate - low[0]) / (high[0] - low[0]) - thick / 2 - 0.012 - 0.02
  quad([-0.045, y, plate - 0.016], [0.045, y, plate - 0.016], [0.045, y - 0.005, plate + 0.016], [-0.045, y - 0.005, plate + 0.016], 2, 1)
  if (!isOpen && fine) quad([-0.045, folded[1][2] + pan / 2 + 0.016, 0.45], [0.045, folded[1][2] + pan / 2 + 0.016, 0.45], [0.045, folded[1][2] + pan / 2 + 0.012, 0.49], [-0.045, folded[1][2] + pan / 2 + 0.012, 0.49], 2, 0.9)
  for (const side of fine ? [-1, 1] : [1]) { box([side * HALF, -0.26, 0.595], [0.021, 0.14, 0.016], 0, 1); box([side * HALF, -0.36, 0.53], [0.017, 0.045, 0.075], 0, 0.5); box([side * HALF, -0.33, 0.235], [0.014, 0.05, 0.235], 0, 0.25) }
  if (fine) for (const [x, z, a, c] of [[0.095, 0.5, 0.036, 0.006], [0.095, 0.572, 0.036, 0.006], [0.059, 0.536, 0.006, 0.036], [0.131, 0.536, 0.006, 0.036]]) box([x, -0.425, z], [a, 0.008, c], 0, 0.55)
  const g = new THREE.BufferGeometry()
  for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['info', info, 2]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), size))
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1))
  return g
}
