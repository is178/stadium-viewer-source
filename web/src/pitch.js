// どのスタジアムでも同じ、軽い3Dのピッチ（芝の縞・白線・ゴール）。
import * as THREE from '../vendor/three.used.min.js'
import { PITCH } from './field.js'

const tau = Math.PI * 2, { line, length, width } = PITCH, x = length / 2, y = width / 2, white = 0xffffff

// 色だけを付けた面を貯めて、1つの Mesh にする。光の計算はしない。点は { x, y, z }（ピッチ座標）。
export function faces() {
  const vertices = [], colors = [], palette = new Map()
  const quad = (a, b, c, e, color) => {
    if (!palette.has(color)) palette.set(color, new THREE.Color(color))
    const { r, g, b: blue } = palette.get(color)
    for (const p of [a, b, c, a, c, e]) { vertices.push(p.x, p.y, p.z); colors.push(r, g, blue) }
  }
  const rect = (x0, y0, x1, y1, z, color) => quad({ x: x0, y: y0, z }, { x: x1, y: y0, z }, { x: x1, y: y1, z }, { x: x0, y: y1, z }, color)
  const mesh = () => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))
  }
  return { quad, rect, mesh }
}

export function createPitch() {
  const { quad, rect, mesh } = faces(), group = new THREE.Group(), lift = line / 24, bands = 18
  group.scale.x = -1
  for (let i = 0; i < bands; i++) rect(-x + i * length / bands, -y, -x + (i + 1) * length / bands, y, 0, i % 2 ? 0x66b04e : 0x59a344)
  const stroke = (x0, y0, x1, y1) => rect(Math.min(x0, x1) - line / 2, Math.min(y0, y1) - line / 2, Math.max(x0, x1) + line / 2, Math.max(y0, y1) + line / 2, lift, white)
  const arc = (cx, cy, radius, start = 0, end = tau) => {
    const n = Math.ceil((end - start) * 24), at = (i, r) => { const a = start + i * (end - start) / n; return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), z: lift } }
    for (let i = 0; i < n; i++) quad(at(i, radius - line / 2), at(i + 1, radius - line / 2), at(i + 1, radius + line / 2), at(i, radius + line / 2), white)
  }
  stroke(0, -y, 0, y)
  arc(0, 0, PITCH.circle)
  arc(0, 0, line / 2)
  for (const s of [-1, 1]) {
    stroke(-x, s * y, x, s * y)
    stroke(s * x, -y, s * x, y)
    for (const box of [PITCH.area, PITCH.small]) {
      const front = s * (x - box.depth), side = box.width / 2
      stroke(front, -side, front, side)
      for (const edge of [-side, side]) stroke(front, edge, s * x, edge)
    }
    const spot = s * (x - PITCH.spot), half = Math.acos((PITCH.area.depth - PITCH.spot) / PITCH.circle), facing = s === 1 ? Math.PI : 0
    arc(spot, 0, line / 2)
    arc(spot, 0, PITCH.circle, facing - half, facing + half)
    for (const side of [-1, 1]) { const mid = Math.atan2(-side, -s); arc(s * x, side * y, PITCH.corner, mid - tau / 8, mid + tau / 8) }
  }
  // ゴール。枠は角材、網は線。
  const net = [], thread = (a, b) => net.push(...a, ...b)
  const bar = (x0, y0, z0, x1, y1, z1) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0) || line, Math.abs(y1 - y0) || line, Math.abs(z1 - z0) || line), new THREE.MeshBasicMaterial({ color: white }))
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    group.add(m)
  }
  for (const s of [-1, 1]) {
    const front = s * x, back = s * (x + PITCH.goal.depth), post = (PITCH.goal.width + line) / 2, top = PITCH.goal.height
    bar(front, -post, top + line / 2, front, post, top + line / 2)
    for (const py of [-post, post]) {
      bar(front, py, 0, front, py, top)
      for (let i = 0; i <= 10; i++) { const px = front + (back - front) * i / 10; thread([px, py, 0], [px, py, top]); thread([px, -post, top], [px, post, top]) }
    }
    for (let i = 0; i <= 32; i++) { const py = post * (2 * i / 32 - 1); thread([back, py, 0], [back, py, top]); thread([front, py, top], [back, py, top]) }
    for (let i = 0; i <= 12; i++) { const z = top * i / 12; thread([back, -post, z], [back, post, z]); for (const py of [-post, post]) thread([front, py, z], [back, py, z]) }
  }
  const threads = new THREE.BufferGeometry()
  threads.setAttribute('position', new THREE.Float32BufferAttribute(net, 3))
  group.add(new THREE.LineSegments(threads, new THREE.LineBasicMaterial({ color: white, transparent: true, opacity: 0.24 })), mesh())
  return group
}
