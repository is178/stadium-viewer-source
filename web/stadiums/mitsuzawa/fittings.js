// 作り込んだ3Dだけで足す、細い物と字。いちばん後ろの壁の柱と針金、メインの後ろの手すりの縦の桟、出入口の番号と列の字、試合の日だけの広告板と旗。
import * as THREE from '../../vendor/three.used.min.js'
import { d, data, faces, front, letter, mainEnd, place, POST, rearPosts, tiers } from './geometry.js'
import { benches, flat, OWN } from './rows.js'
import { KIND } from '../../src/detail/mesh.js'

const JOINT = 2.05

export function wires(mesh, [, , c, e], colour) {
  const l = Math.hypot(c.x - e.x, c.y - e.y), [ux, uy] = [(c.x - e.x) / l, (c.y - e.y) / l], side = Math.sign(uy * e.x - ux * e.y) || 1, at = (k, z) => [e.x + ux * k - uy * side * 0.03, e.y + uy * k + ux * side * 0.03, z]
  if (l < 2 || e.z < 9) return
  const tall = (n, x) => l > 100 && x < 0 ? n % 2 === 0 : n % 2 === 1   // 長いバックでは、看板の所で1本ずれる
  for (let n = 1; n * JOINT < l; n++) mesh.tube(at(n * JOINT, e.z - 0.98), at(n * JOINT, e.z + (tall(n, at(n * JOINT, 0)[0]) ? 0.275 : 0)), 0.013, colour, OWN.tube, 4)
  mesh.beam(at(0, e.z + 0.27), at(l, e.z + 0.27), 0.006, colour)
}
export function ladder(mesh, colour) {
  const f = faces.main, s = d.main_rear_setback - 0.03, [low, high] = [d.main_rear_top + 0.07, d.main_rail_top - 0.05], q = (u, h) => flat(place(f, u, s, h))
  for (const way of [-1, 1]) for (const x of [Math.abs(rearPosts(way)[0]) - POST, ...rearPosts(way).map(Math.abs)]) for (let i = 1; i < 5; i++) {
    const u = way * (x + POST * i / 5); if (Math.abs(u) < d.booth_half_width || Math.abs(u) > Math.abs(mainEnd(way, s))) continue
    mesh.quad(q(u - 0.025, low), q(u + 0.025, low), q(u + 0.025, high), q(u - 0.025, high), colour, OWN.tube)
  }
}

export function guides(mesh, colour) {
  const f = faces.main, first = benches.filter(b => b.t === tiers.main1 && b.row === 1).sort((a, b) => a.right - b.right), z = d.main1_wall_top - 0.14, [l, r] = data.layout.pitchside.stairs
  first.slice(1).forEach((next, i) => {
    const run = first[i], gap = next.right - run.left, mid = (next.right + run.left) / 2; if (gap < 0.5 || gap > 1.5) return
    const board = (u, half, text) => { const q = (k, h) => flat(place(f, u + k * half, 0.206, h)); mesh.quad(q(1, z - 0.115), q(-1, z - 0.115), q(-1, z), q(1, z), colour, OWN.sign, wideCell(text)) }
    const [left, right] = [next.list.at(-1).n, run.list[0].n]
    if (mid > l && mid < r) { board(r + 0.2, 0.16, `←${left}`); board(l - 0.2, 0.16, `${right}→`) } else board(mid, 0.4, `←${left}　　${right}→`)
  })
}

// 字の絵。上の2段は出入口の番号の札（1〜16）、次の2段は列の字、その下は、席の番号も入る幅の広い札。白が字、黒が地、緑が札の縁で、色は paint.js が付ける。
const [WIDE, TALL, GATE, ROW] = [1024, 1024, 128, 64], wide = []
export function signTexture() {
  const canvas = Object.assign(document.createElement('canvas'), { width: WIDE, height: TALL }), pen = canvas.getContext('2d', { willReadFrequently: true })
  pen.fillStyle = '#000'; pen.fillRect(0, 0, WIDE, TALL); pen.fillStyle = '#fff'; pen.textAlign = 'center'; pen.textBaseline = 'middle'
  for (let n = 1; n <= 16; n++) {
    const [x, y] = [((n - 1) % 8 + 0.5) * GATE, Math.floor((n - 1) / 8) * GATE], where = n < 5 ? 'メイン' : n < 8 ? '西サイド' : n < 14 ? 'バック' : '東サイド'
    pen.font = '700 27px "Hiragino Sans", "Noto Sans JP", sans-serif'; pen.fillText(where, x, y + 24, 112)
    pen.font = '700 88px Arial, Helvetica, sans-serif'; pen.fillText(n, x, y + 81, 100)
  }
  pen.font = '700 54px Arial, Helvetica, sans-serif'; pen.strokeStyle = '#0f0'; pen.lineWidth = 4
  for (let row = 1; row <= 19; row++) pen.strokeRect((row - 1) % 16 * ROW + 2, 2 * GATE + Math.floor((row - 1) / 16) * ROW + 2, ROW - 4, ROW - 4)
  for (let row = 1; row <= 19; row++) pen.fillText(letter(row), ((row - 1) % 16 + 0.5) * ROW, 2 * GATE + (Math.floor((row - 1) / 16) + 0.54) * ROW)
  pen.font = '700 25px Arial, Helvetica, sans-serif'
  // 案内板（間を空けて番号を2つ書く物）は、札より横に長いので、字の幅をつめて描いておく。
  wide.forEach((text, i) => { const k = text.includes('　') ? 0.55 : 1; pen.setTransform(k, 0, 0, 1, (i % 8 + 0.5) * 2 * ROW, 2 * GATE + 2 * ROW + (Math.floor(i / 8) + 0.53) * ROW / 2); pen.fillText(text, 0, 0, 124 / k) })
  const texture = new THREE.CanvasTexture(canvas); texture.anisotropy = 4
  return texture
}
// 札の四角が絵の中で使う所。左下から時計と逆回り。
const cell = (x, y, size, tall = size) => { const [a, b, c, e] = [x / WIDE, (x + size) / WIDE, 1 - (y + tall) / TALL, 1 - y / TALL]; return [a, c, b, c, b, e, a, e] }
export const gateCell = n => cell((n - 1) % 8 * GATE, Math.floor((n - 1) / 8) * GATE, GATE)
export const rowCell = row => cell((row - 1) % 16 * ROW, 2 * GATE + Math.floor((row - 1) / 16) * ROW, ROW)
export function wideCell(text) { if (!wide.includes(text)) wide.push(text); const i = wide.indexOf(text); return cell(i % 8 * 2 * ROW, 2 * GATE + 2 * ROW + Math.floor(i / 8) * ROW / 2, 2 * ROW, ROW / 2) }

// 試合の日だけある物を、作り込んだ3Dの Mesher に足す。バック側の続いた光る板、ゴール裏に1枚ずつ立つ板、バックの上の旗。字は、どこでも使う言葉だけ（共通の部品の signs.js）。
export function buildBoards(mesh) {
  const { back, goal, height: h } = data.layout.boards, frame = 0x9b9ea6, brace = 0xb4b6be, tones = [0xe6e7e4, 0x23418f, 0xe6e7e4, 0xe6e7e4, 0xb2342f, 0xe6e7e4, 0x23418f, 0xe6e7e4, 0xd8dbe0, 0xe6e7e4]
  // p から q への板。out は裏の側の向き。
  const board = (p, q, out, front, behind) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 1.1), at = (t, o, z) => [p[0] + (q[0] - p[0]) * t + out[0] * o, p[1] + (q[1] - p[1]) * t + out[1] * o, z]
    front(at(0, 0, 0.05), at(1, 0, 0.05), at(1, 0, h), at(0, 0, h), l); mesh.quad(at(0, 0, h), at(1, 0, h), at(1, 0.06, h), at(0, 0.06, h), frame)
    mesh.quad(at(0, 0.06, 0.05), at(1, 0.06, 0.05), at(1, 0.06, h), at(0, 0.06, h), frame)
    for (let i = 0; i < n; i++) { mesh.quad(at((i + 0.05) / n, 0.07, 0.1), at((i + 0.95) / n, 0.07, 0.1), at((i + 0.95) / n, 0.07, h - 0.05), at((i + 0.05) / n, 0.07, h - 0.05), behind); if (i % 2) mesh.beam(at(i / n, 0.08, h * 0.85), at(i / n, 0.6, 0.03), 0.05, brace) }
  }
  board([back.x[0], back.y], [back.x[1], back.y], [0, 1], (a, b, c, e, l) => mesh.quad(a, b, c, e, 0x1a3f9e, KIND.board, [0, 0, l, 0, l, 1, 0, 1]), 0x3a3d43)
  for (const s of [-1, 1]) goal.at.forEach((y, i) => { const w = goal.width / 2, k = (i + (s > 0 ? 5 : 0)) % 10 + 2; board([s * goal.x, y - w], [s * goal.x, y + w], [s, 0], (a, b, c, e) => mesh.quad(a, b, c, e, tones[k - 2], KIND.stand, [k * 10, 0, k * 10 + 9, 0, k * 10 + 9, 1, k * 10, 1]), 0xc3c5ce) })
  const { flags } = data.layout.poles, y = front.back + d.bowl_rear_setback - 0.2
  ;[0x2458a8, 0xd8bb2c, 0xdfe2e4, 0x2458a8].forEach((colour, i) => { const x = flags.x[i], top = flags.top - 0.1, g = i * 10 + 10; mesh.quad([x, y, top - 1.35], [x - 1.15, y - 0.15, top - 1.95], [x - 1.45, y - 0.15, top - 0.75], [x, y, top], colour, KIND.flag, [g, 0, g + 1, 0, g + 1, 1, g, 1]) })
}
