// 日産スタジアムの、最初に出す軽い3D。トラック、客席の段、屋根、大型ビジョン。ピッチと選手は、共通の側（web/src/scene.js）が描く。
import * as THREE from '../../vendor/three.used.min.js'
import { faces } from '../../src/pitch.js'
import { BOX_ROWS, boxed, crossAisle, lowShell, model, roofShell, roofStation, rowOffset, rowZ, screenCorners, shell, stations } from './geometry.js'

const point = (x, y, z = 0) => ({ x, y, z })

export function createLight() {
  const { d, tiers, halfWidth: y } = model, group = new THREE.Group(), { quad, rect, mesh } = faces()
  group.scale.x = -1
  const stripe = d.line_width, lift = stripe / 24
  // トラックは、直線と半円をつないだ輪。直線の延長、北のカーブの外の張り出し、助走路も赤い。芝との間は灰色、メイン側のベンチの前とゴール裏の縁は人工芝。
  const tr = d.track_inner_radius, out = tr + d.track_lanes * d.lane_width, half = d.track_straight / 2, red = 0xc2675a, green = 0x4fa357
  const strip = (r0, r1, z, color) => {
    // 半円の両端は、直線をはさんで点を2つ置く。
    const ring = r => { const list = Array.from({ length: 193 }, (_, i) => { const a = (i / 192 - 0.25) * Math.PI * 2; return point((i <= 96 ? 1 : -1) * half + r * Math.cos(a), r * Math.sin(a), z) }); list.splice(97, 0, { ...list[96], x: -half }); return list }
    const a = ring(r0), b = ring(r1)
    a.forEach((p, i) => { const j = (i + 1) % a.length; quad(p, b[i], b[j], a[j], color) })
  }
  const { main_turf: bench, ground } = model.layout, [bx, by, br] = ground.bulge, [tx, ty] = ground.turf
  for (const s of [-1, 1]) rect(s * half, -s * out, s * ground.extension, -s * tr, -lift * 3, red)
  for (let i = -16; i < 16; i++) quad(...[[0, 0], [br, i], [br, i + 1], [0, 0]].map(([r, k]) => point(bx + r * Math.cos(k / 15), by + r * Math.sin(k / 15), -lift * 3)), red)
  rect(-ground.runway[0], ground.back_runway[1] - ground.runway[1], ground.runway[0], ground.back_runway[1] + ground.runway[1], -lift, red)
  strip(0, tr, -lift * 2, red)
  for (let lane = 0; lane <= d.track_lanes; lane++) {
    const radius = tr + lane * d.lane_width
    if (lane < d.track_lanes) strip(radius, radius + d.lane_width, -lift, lane % 2 ? 0xbe6559 : 0xc76959)
    strip(radius - stripe / 4, radius + stripe / 4, 0, 0xffede4)
  }
  rect(-tx, -tr, tx, tr, -lift, 0xa6b3a5)
  rect(-ground.margin, -ty, ground.margin, ty, -lift / 2, green)
  rect(bench.x[0], bench.y, bench.x[1], -y, lift * 2, green)
  rect(-tx, -ty, tx, ty, -lift / 4, 0x5dab49)

  // 客席は、通路で切った線の並び（stations）を、列ごとの段につなぐ。
  const low = stations(model, 1, 1), up = stations(model, 2, 1), roof = stations(model, 2, 1, roofStation)
  // メイン2階の中央は、前の9列の代わりに、部屋の階の断面で描く。
  const inBox = up.map((s, i) => { const n = up[(i + 1) % up.length]; return s.side === n.side && boxed(model, s.side, (s.value + n.value) / 2) })
  function band(list, r0, z0, r1, z1, color) {
    const at = (s, r, z) => { const p = s.at(r); return point(p.x, p.y, typeof z === 'function' ? z(Math.atan2(p.y, p.x)) : z) }
    list.forEach((s, i) => {
      const next = list[(i + 1) % list.length], c = typeof color === 'function' ? color(s, i) : color
      if (c !== null) quad(at(s, r0, z0), at(next, r0, z0), at(next, r1, z1), at(s, r1, z1), c)
    })
  }
  band(low, -model.main, -stripe, tiers[1].setback - tiers[1].depth / 2 - d.tier1_moat_width, -stripe, 0x5d7f74)
  for (const [tier, list] of [[1, low], [2, up]]) {
    const t = tiers[tier], aisle = crossAisle(t)
    let below = 0
    for (let row = 0; row < t.rows; row++) {
      if (row === t.changeRow) {
        band(list, aisle.front, below, aisle.front, aisle.z, 0x7f888c)
        band(list, aisle.front, aisle.z, aisle.back, aisle.z, 0x9aa3a6)
        below = aisle.z
      }
      const front = rowOffset(t, row) - t.depth / 2, z = rowZ(t, row), gone = i => tier === 2 && row < BOX_ROWS && inBox[i]
      band(list, front, z, front + t.depth, z, (s, i) => gone(i) ? null : s.aisle ? 0x9aa3a6 : 0x4a72bd)
      if (row > 0) band(list, front, below, front, z, (s, i) => gone(i) ? null : s.aisle ? 0x7f888c : row === t.changeRow ? 0xc9cdcb : 0x2f56a4)
      // 2階の横通路の後ろの柵
      if (tier === 2 && row === t.changeRow + 1) band(list, front + 0.07, z + d.tier2_fence_top - d.tier2_fence_height, front + 0.07, z + d.tier2_fence_top, s => s.aisle ? null : 0xabafb3)
      below = z
    }
  }
  const tone = { moat: 0x5b625f, wall: 0xaaa79c, floor: 0x6c7072, rear: 0x4a5054, ceiling: 0x34393c, band: 0xb7b6ad, front: 0x7d7b74, ledge: 0x9aa09e, deck: 0x7d8386,
    window: 0xeaf3f6, loft: 0x2f3331, fascia: 0xbfc3c1, under: 0x3d4447, open: 0x2f3538, truss: 0x59626a, soffit: 0xb9b8b2, awning: 0x74766f, lounge: 0x4c5654, eave: 0x4a4e4e, hood: 0x44494a }
  for (const [name, r0, z0, r1, z1] of lowShell(model)) band(low, r0, z0, r1, z1, tone[name])
  for (const [name, r0, z0, r1, z1] of roofShell(model)) band(roof, r0, z0, r1, z1, tone[name])
  for (const box of [false, true]) for (const [name, r0, z0, r1, z1] of shell(model, box)) band(up, r0, z0, r1, z1, (s, i) => inBox[i] === box ? tone[name] : null)

  for (const end of ['north', 'south']) {
    const [a, b, c] = screenCorners(model, end), toPitch = end === 'north' ? -1 : 1, thick = tiers[2].depth, frame = thick / 2
    const box = (y0, y1, z0, z1, x, color) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(thick, y1 - y0, z1 - z0), new THREE.MeshBasicMaterial({ color }))
      m.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2)
      group.add(m)
    }
    box(a[1] - frame, b[1] + frame, c[2] - frame, a[2] + frame, a[0], 0x10161f)
    // 時計の欄は幅の 2 割で、ピッチから見て左。残りが映像。
    const clock = (b[1] - a[1]) * 0.2
    box(a[1] + (toPitch < 0 ? clock : 0), b[1] - (toPitch < 0 ? 0 : clock), c[2], a[2], a[0] + toPitch * stripe, 0x2f66c9)
  }
  group.add(mesh())
  return group
}
