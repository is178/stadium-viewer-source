import * as THREE from '../../vendor/three.used.min.js'
import { stadium } from './geometry.js'
import { chairSet, COLOUR, SECOND } from '../../src/detail/chair-maker.js'
import { albedo } from '../../src/detail/shade.js'

const both = [-1, 1], border = 0.2375, unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

const across = [[-1, -0.95, -0.76, -0.3, 0.3, 0.76, 0.95, 1], [-1, -0.6, 0.6, 1]]
function plate(rows, { thick, shade }, rough) {
  const cols = across[rough ? 1 : 0], n = rows.length - 1, m = cols.length - 1, out = { position: [], normal: [], info: [], index: [] }
  const middle = (i, j) => { const [y, z, half, , back = 0, dip = 0] = rows[i], t = cols[j], k = 1 - t * t; return [t * half, y - back * k, z - dip * k] }
  const step = (i0, j0, i1, j1) => { const [a, b] = [middle(i0, j0), middle(i1, j1)]; return unit(b.map((v, k) => v - a[k])) }
  for (const side of [1, -1]) {
    const from = out.position.length / 3
    rows.forEach(([, , , bright], i) => cols.forEach((t, j) => {
      const up = step(Math.max(0, i - 1), j, Math.min(n, i + 1), j), wide = step(i, Math.max(0, j - 1), i, Math.min(m, j + 1)), face = unit(cross(up, wide)).map(v => v * side)
      const rim = [0, 1, 2].map(k => ((j === m) - (j === 0) + 0.6 * ((j === m - 1) - (j === 1)) * !rough) * wide[k] + ((i === n) - (i === 0) + 0.6 * ((i === n - 1) - (i === 1)) * !rough) * up[k]), edge = i === 0 || i === n || j === 0 || j === m
      out.position.push(...middle(i, j).map((v, k) => v + (edge ? 0 : face[k] * thick / 2))); out.normal.push(...unit(face.map((v, k) => v * (edge ? 0.25 : 1) + rim[k]))); out.info.push(COLOUR, bright * (side > 0 ? 1 : edge ? (1 + shade) / 2 : shade))
    }))
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = from + i * (m + 1) + j; out.index.push(k, k + 1, k + m + 2, k, k + m + 2, k + m + 1) }
  }
  return out
}
function cup([x, y, low, high], outer, inner, count = 12) {
  const out = { position: [], normal: [], info: [], index: [] }
  for (const [r0, z0, r1, z1, way, up, bright] of [[outer, low, outer, high, 1, 0, -0.12], [outer, high, inner, high, 0, 1, 0.15], [inner, high, inner, low, -1, 0, -0.25], [0, low, outer, low, 0, 1, -0.3]]) for (let i = 0; i < count; i++) {
    const k = out.position.length / 3; for (const [turn, r, z] of [[i, r0, z0], [i + 1, r0, z0], [i + 1, r1, z1], [i, r1, z1]]) { const a = turn / count * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); out.position.push(x + r * c, y + r * s, z); out.normal.push(way * c, way * s, up); out.info.push(COLOUR, bright) }
    out.index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  return out
}
function strut(p, q, wide, thin, bright) {
  const out = { position: [], normal: [], info: [], index: [] }, way = unit(q.map((v, i) => v - p[i])), over = [0, -way[2], way[1]], at = (e, i, j) => e.map((v, k) => v + (k ? 0 : i * wide / 2) + j * over[k] * thin / 2)
  for (const [i0, j0, i1, j1, n, tone] of [[-1, 1, 1, 1, over, bright], [1, -1, -1, -1, over.map(v => -v), bright], [1, 1, 1, -1, [1, 0, 0], -0.3], [-1, -1, -1, 1, [-1, 0, 0], -0.3]]) { const k = out.position.length / 3; for (const v of [at(p, i0, j0), at(p, i1, j1), at(q, i1, j1), at(q, i0, j0)]) { out.position.push(...v); out.normal.push(...n); out.info.push(SECOND, tone) } out.index.push(k, k + 1, k + 2, k, k + 2, k + 3) }
  return out
}
function join(shape, parts) {
  const all = { index: [...shape.index.array] }; for (const name of ['position', 'normal', 'info']) all[name] = [...shape.attributes[name].array]
  for (const part of parts) { const k = all.position.length / 3; all.index.push(...part.index.map(i => i + k)); for (const name of ['position', 'normal', 'info']) all[name].push(...part[name]) }
  for (const name of ['position', 'normal', 'info']) shape.setAttribute(name, new THREE.BufferAttribute(new Float32Array(all[name]), shape.attributes[name].itemSize))
  shape.setIndex(new THREE.BufferAttribute(new Uint16Array(all.index), 1))
}

const back = [
  [[-0.07, 0.3, 0.1, -0.2, 0.02], [-0.13, 0.272, 0.16, -0.2, 0.03], [-0.27, 0.262, 0.19, 0, 0.035], [-0.335, 0.3, 0.205, 0, 0.04], [-0.355, 0.4, 0.222, 0.3, 0.045], [-0.374, 0.56, 0.23, 0.85, 0.045], [-0.396, 0.685, 0.23, 1, 0.045, 0.01], [-0.411, 0.735, 0.222, 1.05, 0.045, 0.015], [-0.418, 0.752, 0.206, 1.1, 0.045, 0.017]],
  [[-0.2, 0.265, 0.15, 0, 0.035], [-0.34, 0.32, 0.206, 0.1, 0.045], [-0.38, 0.6, 0.23, 0.95, 0.045], [-0.415, 0.75, 0.212, 1.1, 0.045, 0.017]]
], pad = [
  [[-0.14, 0.275, 0.165, 0.4], [-0.145, 0.295, 0.188, 0.5], [-0.175, 0.45, 0.212, 0.9, -0.012], [-0.2, 0.57, 0.212, 1, -0.014], [-0.212, 0.625, 0.202, 1, -0.012], [-0.219, 0.652, 0.182, 1.05, -0.008, -0.004], [-0.222, 0.664, 0.15, 1.1, 0, -0.006]],
  [[-0.142, 0.28, 0.18, 0.5], [-0.175, 0.45, 0.212, 0.9], [-0.21, 0.615, 0.205, 1, -0.012], [-0.222, 0.664, 0.155, 1.1]]
], seat = [[0.1, 0.36, 0.17, 0.95], [0.08, 0.395, 0.2, 1], [-0.08, 0.4, 0.21, 0.85], [-0.24, 0.39, 0.205, 0.5], [-0.3, 0.4, 0.195, 0.35]], scoop = [
  [[0.082, 0.33, 0.12, 0.6], [0.088, 0.348, 0.14, 0.85], [0.066, 0.38, 0.172, 1], [0.01, 0.395, 0.202, 1, 0, 0.012], [-0.13, 0.395, 0.214, 0.95, 0, 0.024], [-0.24, 0.38, 0.216, 0.8, 0.008, 0.02], [-0.3, 0.39, 0.218, 0.65, 0.025, 0.012], [-0.334, 0.44, 0.217, 0.7, 0.036], [-0.36, 0.56, 0.217, 0.9, 0.043, 0.004], [-0.384, 0.68, 0.214, 1, 0.045, 0.012], [-0.396, 0.725, 0.204, 1.05, 0.046, 0.018], [-0.401, 0.743, 0.186, 1.1, 0.046, 0.02], [-0.403, 0.75, 0.165, 1.1, 0.046, 0.021]],
  [[0.086, 0.34, 0.135, 0.8], [0.04, 0.392, 0.19, 1], [-0.24, 0.38, 0.219, 0.8, 0.008, 0.02], [-0.334, 0.44, 0.217, 0.7, 0.036], [-0.38, 0.665, 0.215, 1, 0.045, 0.012], [-0.402, 0.746, 0.178, 1.1, 0.046, 0.02]]
]
const label = (make, [y, z], lean, [half, high], tones) => tones.forEach((bright, i) => { const k = i ? 0.55 : 1; make.shell([[y - 0.003 * i + lean * high * k, z - high * k, half * k, bright], [y - 0.003 * i - lean * high * k, z + high * k, half * k, bright]], { thick: 0.004, front: SECOND, shade: 1 }) })
const folding = arms => (make, open) => {
  if (open) make.shell(seat, { thick: 0.035, hollow: 0.015 })
  label(make, [-0.449, 0.675], 0.32, [0.042, 0.017], make.fine ? [0.12, 0.03] : [0.12])
  for (const s of both) { if (arms) { make.box([s * border, -0.26, 0.6], [0.017, 0.105, 0.01], SECOND, 0.9); make.leg([s * border, -0.32, 0.38], [s * border, -0.345, 0.59], 0.01, SECOND, 0.3) } }
  if (!make.fine) make.leg([0.12, -0.43, 0.39], [0.12, -0.435, 0.47], 0.031, COLOUR, -0.1)
}
function shell(make) {
  label(make, [-0.449, 0.705], 0.3, [0.03, 0.007], [0.1])
  make.box([0, -0.16, 0.328], [border, 0.022, 0.022], SECOND, -0.35)
  for (const s of both) make.leg([s * 0.05, -0.16, 0.32], [s * 0.13, -0.16, 0], 0.016, SECOND, -0.35)
}
const legs = both.map(s => strut([s * border, -0.26, 0.33], [s * border, -0.52, 0], 0.05, 0.02, 0.05))
const shapeOf = form => {
  const { draw, still } = forms[form], set = chairSet(draw, !still), sides = still ? [set.open] : [set.open, set.folded]
  sides.forEach((lods, folded) => lods.forEach((shape, rough) => join(shape, still ? [plate(scoop[rough], { thick: 0.016, shade: 0.2 }, rough)] : [plate(back[rough], { thick: 0.018, shade: 0.45 }, rough), ...folded ? [plate(pad[rough], { thick: 0.036, shade: 1 }, rough)] : [], ...legs, ...rough ? [] : [cup([0.12, -0.432, 0.385, 0.48], 0.047, 0.039)]])))
  return set
}

const upright = [{ from: [0.12, 0.36], to: [0.25, 0.75], half: [0.222, 0.222], round: 0.16, tone: 1.2 }, { from: [0.02, 0.15], to: [-0.02, 0.42], half: [0.25, 0.24], tone: 0.22, rear: 0x8f8a84 }, { from: [-0.02, 0.42], to: [0.045, 0.655], half: [0.21, 0.2], round: 0.4, tone: 1.45 }, { from: [0.045, 0.64], to: [0.2, 0.68], half: [0.196, 0.2], flat: true, tone: 1.15 }]
const lit = [{ from: [0.12, 0.36], to: [0.25, 0.75], half: [0.222, 0.227], round: 0.09, tone: 0.95 }, { from: [-0.05, 0.29], to: [0.045, 0.655], half: [0.216, 0.222], round: 0.12 }, { from: [0.045, 0.64], to: [0.2, 0.68], half: [0.23, 0.232], flat: true, tone: 0.9 }]
const forms = {
  armed: { draw: folding(true), sheets: upright, lit },
  plain: { draw: folding(false), sheets: upright, lit },
  shell: { draw: shell, still: true, sheets: [{ from: [-0.23, 0.39], to: [0.14, 0.39], half: [0.2, 0.205], flat: true }, { from: [0.13, 0.38], to: [0.25, 0.75], half: [0.205, 0.185], round: 0.08 }] }
}, order = Object.keys(forms)

const paint = (hex, light) => albedo(parseInt(hex.slice(1), 16), light)
export const CHAIRS = Object.fromEntries(Object.entries(stadium.shell.chairs.kinds).map(([kind, { colour, far = colour, second = colour, light, form }]) => [kind, { set: order.indexOf(form), base: paint(colour, light), far: paint(far, light), second: paint(second, light), sheets: forms[form].sheets, lit: forms[form].lit ?? forms[form].sheets }]))
export const farSet = benches => [benches.map(bench => bench.stand === 'back' && bench.tier > 1 ? { ...bench, kinds: bench.kinds.map(kind => `${kind} lit`) } : bench), Object.fromEntries(Object.entries(CHAIRS).flatMap(([kind, { far, sheets, lit }]) => [[kind, { colour: far, sheets }], [`${kind} lit`, { colour: far, sheets: lit }]]))]
export const chairSets = () => order.map(shapeOf)
