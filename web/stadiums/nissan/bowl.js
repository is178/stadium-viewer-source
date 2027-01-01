// 作り込み版の動かない形。客席の段と椅子の列、出入口、手すり、壁、柱、屋根の骨組み、照明、看板、ベンチ。
// 座標はピッチ座標（x 北、y バック、z 上。m）。位置は data/stadium.json の寸法と layout から出す。
import { bays, bench, beyond, BOX_ROWS, boxed, CORNER, crossAisle, deckBottom, fences, fits, gates, holes, lampGroups, loft, lowShell, metres, paired, pairs, PARTITION, PILLAR, pillars, pillarTone, place, reach, roofEdgeZ, roofFrameZ, roofStation, rowOffset, rowZ, screenCorners, SEAT, shell, stairs, station } from './geometry.js'
import { KIND as SHARED, Mesher } from '../../src/detail/mesh.js'
import { flag } from '../../src/detail/flags.js'
import { WORDS } from '../../src/detail/signs.js'
import { goals } from '../../src/detail/turf.js'

export const STAND_COLOR = { main: 0xc07f4b, back: 0x1d5344, north: 0x35639f, south: 0x972530 }
const sides = ['north', 'back', 'south', 'main']

// 面の種類。共通の物（mesh.js）に、日産だけの物を足す。描き方は paint.js の kinds（24〜30・38・39・42 は lattice）。
export const KIND = { ...SHARED, window: 3, lamp: 4, formwork: 6, slats: 15, rear: 18, frame: 19, monitor: 20, tread: 21, fence: 32, number: 33, lattice: 24, trellis: 25, grating: 26, pipe: 27, rack: 28, speaker: 29, tower: 30, under: 31, mesh: 36, web: 38, screen: 39, loft: 45, pillar: 46 }

// 2階の階段の両脇に、1列ごとに立つ青い手すり（輪の付いた棒）の位置と、ピッチへの向き。各列の段の前の端に立つ。
export function posts(model) {
  const t = model.tiers[2], out = [], cut = Object.fromEntries(sides.map(side => [side, holes(model, 2, side)]))
  for (const side of sides) for (const v of stairs(model, 2, side)) for (let row = 0; row < t.rows; row++) {
    if (row === t.changeRow) continue   // 14列目の高さは、階段ではなく踊り場
    const o = rowOffset(t, row) - 0.4, m = metres(model, side, o)
    for (const s of [-1, 1]) {
      const w = v + s * 0.57 / m
      if (beyond(model, side, w, o, 0.4) || cut[side].some(c => w > c.v0 && w < c.v1 && row >= c.r0 && row <= c.r1)) continue
      const a = place(model, side, w, o), b = place(model, side, w, o + 1)
      out.push({ p: [a.x, a.y, rowZ(t, row)], f: [a.x - b.x, a.y - b.y] })
    }
  }
  return out
}

// 席のかたまり（通路と通路の間の1列）を1つずつ渡す。
export function eachRow(model, visit) {
  for (const tier of [1, 2]) for (const side of sides) {
    const t = model.tiers[tier], cut = holes(model, tier, side)
    for (let row = 0; row < t.rows; row++) for (const b of bench(model, tier, side, row, cut)) visit({ tier, side, row, offset: rowOffset(t, row), z: rowZ(t, row), ...b })
  }
}

// 席の色。メインの中央は白と濃い紺、1階の後ろの一部は明るい青、バックは中央に赤が混じる。
export const seatTone = (tier, side, row, x) => {
  if (side === 'main') {
    const c = Math.abs(x - 1.3)
    if (tier === 2 && row > 8 && row < 13) return c < 6.5 ? 4 : c < 14 ? 2 : c < 30.5 ? 1 : 0
    if (tier === 1 && row > 17) return x > -46.6 && x < -19 ? row === 19 ? 3 : 1 : x > -16.2 && x < 19.8 ? 2 : x > 23 && x < 47 ? 3 : 0
  }
  return side === 'back' && redSeat(tier, row, x) ? 5 : 0
}
const LETTERS = [
  [46.8, 35.9, (s, t) => t > 0.76 && s > 0.1 || t < 0.24 && s < 0.9 || Math.abs(t - 0.5) < 0.13 && s > 0.08 && s < 0.92 || s < 0.3 && t > 0.5 && t < 0.92 || s > 0.7 && t < 0.5 && t > 0.08],
  [32.9, 23.6, (s, t) => t > 0.74 || Math.abs(s - 0.5) < 0.19],
  [23.3, 8.9, (s, t) => { const u = Math.min(s, 1 - s) - 0.36 * t; return u > 0 && (u < 0.25 || t > 0.2 && t < 0.42) }],
  [8.7, -3, (s, t) => s < 0.3 || s < 0.82 && Math.abs(t - 0.5) > 0.26 || s > 0.68 && Math.abs(t - 0.5) < 0.36],
  [-7.3, -10.7, () => true],
  [-13, -26.7, (s, t) => Math.abs(s - 0.5) > 0.25 && t > 0.08 || t < 0.25 && Math.abs(s - 0.5) < 0.42],
  [-29.2, -43.9, (s, t) => { const u = Math.min(s, 1 - s); return u < 0.22 || Math.abs(u - 0.24 - (1 - t) * 0.26) < 0.1 }]]
export function redSeat(tier, row, x) {
  if (tier === 2) { const u = ((x + 90) % 11.4) / 11.4; return row > 0 && row < 12 && Math.abs(x - 1.5) < 37 && u < 0.62 && (row < 4 || row > 8 || u < 0.17 || u > 0.45) }
  return row > 0 && row < 13 && LETTERS.some(([a, b, on]) => x <= a && x >= b && on((a - x) / (a - b), (row - 0.5) / 12))
}
// 遠くの椅子を塗るための、上の模様の地図。横は x が 64 から -64 まで 0.5 m ごと、縦は列（17段目からが2階）。
export const redMap = () => { const out = new Uint8Array(256 * 32 * 4); for (let i = 0; i < 256 * 32; i++) out[i * 4] = redSeat(i < 4096 ? 1 : 2, (i >> 8) % 16, 64 - (i % 256 + 0.5) / 2) ? 255 : 0; return out }
export const SEAT_TONES = [0x2e4889, 0xd9dcda, 0x323c4d, 0x356bc2, 0x9aa0a0, 0xb8202a]

export function doorSigns(model) {
  const out = []
  for (const tier of [1, 2]) for (const side of sides) model.layout.entrances['tier' + tier][side].forEach((v, i) => {
    out.push({ tier, side, v, text: { main: 'W', back: 'E', north: 'N', south: 'S' }[side] + tier + (side === 'back' || side === 'south' ? i + 1 : 6 - i) })
  })
  return out
}

export function buildStands(model) {
  const { d, tiers, layout } = model, mesh = new Mesher(), seats = new Mesher(), net = new Mesher()
  const p3 = (p, z) => [p.x, p.y, z]
  // 横の切れ目。通路、出入口、門、ビジョンの台で切り、その間は 5 m 以下に分ける。
  const cuts = (tier, side) => {
    const t = tiers[tier], m = metres(model, side, t.setback + 13), h = layout.aisle_width / 2 / m, end = side in model.ends
    const list = [end ? -60 : -120, end ? 60 : 120]
    for (const row of [0, 99]) for (const v of stairs(model, tier, side, row)) list.push(v - h, v + h)
    for (const c of holes(model, tier, side)) if (c.kind !== 'pillar') list.push(c.v0, c.v1)
    if (side === 'main') { list.push(...layout.main_rear.range); if (tier === 1) for (const p of pairs(model)) list.push(p.v0, p.v1) }
    if (tier === 2) for (const v of stairs(model, 2, side)) list.push(v - 1.4 / m, v + 1.4 / m)
    list.sort((a, b) => a - b)
    const out = []
    list.forEach((v, i) => { const next = list[i + 1]; if (next === undefined) return out.push(v)
      const n = Math.max(1, Math.ceil((next - v) * m / 5)); for (let k = 0; k < n; k++) out.push(v + (next - v) * k / n) })
    return out.filter((v, i) => !i || v - out[i - 1] > 1e-6).map(v => station(model, side, v))
  }
  // drawn は、その列に階段を描くか。1階の四隅の近くで、階段の所まで席が続く列には描かない。
  const aisleAt = (tier, side, v, row, drawn) => { const h = layout.aisle_width / 2 / metres(model, side, tiers[tier].setback + 13)
    return stairs(model, tier, side, row).some(a => Math.abs(a - v) < h && (!drawn || tier === 2 || fits(model, tier, side, row, a))) || paired(model, tier, side, row) && v > layout.main_rear.range[0] && v < pairs(model).at(-1).v1 && !pairs(model).some(p => v > p.v0 && v < p.v1) }

  for (const tier of [1, 2]) for (const side of sides) {
    const t = tiers[tier], list = cuts(tier, side), hole = holes(model, tier, side).filter(c => !['pillar', 'short', 'screen'].includes(c.kind)), aisle = crossAisle(t), fence2 = tier === 2 ? fences(model, side) : [], face = rowOffset(t, t.changeRow) - 0.6
    const below = row => row === t.changeRow ? aisle.z : row ? rowZ(t, row - 1) : rowZ(t, 0), above = row => row + 1 === t.changeRow ? aisle.z : row + 1 < t.rows ? rowZ(t, row + 1) : rowZ(t, row)
    for (let i = 0; i + 1 < list.length; i++) {
      const a = list[i], b = list[i + 1], mid = (a.value + b.value) / 2, way = [0, 99].map(row => aisleAt(tier, side, mid, row))   // 横通路の前と後ろで、階段かどうか
      const inHole = hole.filter(c => mid > c.v0 && mid < c.v1), landing = inHole.some(c => c.kind === 'landing'), walled = inHole.some(c => c.kind === 'desk' && c.r0 === t.changeRow)
      const fence = tier === 2 ? fence2.find(c => mid > c.v0 && mid < c.v1) ?? { kind: 'L', first: t.changeRow, offset: face, z: rowZ(t, t.changeRow) } : null
      const wide = metres(model, side, t.setback + 13)
      const uv = [a.value * wide, 0, b.value * wide, 0, b.value * wide, 1, a.value * wide, 1]
      const strip = (o0, z0, o1, z1, color, kind) => { const p = a.at(o0), q = b.at(o0), r = b.at(o1), s = a.at(o1)
        if (Math.hypot(p.x - q.x, p.y - q.y) + Math.hypot(r.x - s.x, r.y - s.y) > 1e-4) mesh.quad(p3(p, z0), p3(q, z0), p3(r, z1), p3(s, z1), color, kind, uv) }
      for (let row = 0; row < t.rows; row++) {
        const stair = aisleAt(tier, side, mid, row, true), tone = stair ? walled && row >= t.changeRow ? 0xa19f93 : tier === 1 ? 0x6b6a66 : 0x7b7d79 : 0x85888a
        const foot = stair && tier === 2 && row === t.changeRow
        if (!foot && inHole.some(c => row >= c.r0 && row <= (c.kind === 'stage' ? 17 : c.r1) && c.kind !== 'desk' && !(c.kind === 'steps' && !stair && fence.kind === 'L'))) continue
        const front = rowOffset(t, row) - t.depth / 2, z = rowZ(t, row), before = below(row)
        if (foot) {
          // 階段の足もとの踊り場。15列目の高さで、前の端は低い柵と同じ面。
          const flat = rowZ(t, row + 1)
          strip(face, aisle.z, face, flat, 0xa9aba5, 1); strip(face, flat, front + t.depth, flat, 0xa3a59f, 1)
        } else if (stair) {
          // 階段は1列を2段で上がる。すぐ後ろが平らな床なら、上がらない。
          const half = front + t.depth / 2, step = inHole.some(c => c.kind === 'walk' && c.r0 === row + 1) ? 0 : (above(row) - z) / 2, rise = !row || aisleAt(tier, side, mid, row - 1, true) ? before + (z - before) / 2 : before
          if (row && !(tier === 2 && row === t.changeRow + 1)) strip(front, rise, front, z, tone, 1)
          if (row === t.changeRow && !walled) {
            // 1階の横通路から後ろの列へは、通路に張り出した1段を踏んで上がる。
            const o = front - 0.32; strip(o, before, o, rise, tone, 1); strip(o, rise, front, rise, tone, 21)
            for (const e of [a, b]) mesh.quad(p3(e.at(o), before), p3(e.at(front), before), p3(e.at(front), rise), p3(e.at(o), rise), tone, 1)
          }
          strip(front, z, half, z, tone, 21); strip(half, z, half, z + step, tone, 1); strip(half, z + step, front + t.depth, z + step, tone, 21)
          // 後ろの半分は、隣の席の床より高い。その横の面。
          for (const [e, other] of [[a, list[i - 1]], [b, list[i + 2]]]) if (!other || !aisleAt(tier, side, (e.value + other.value) / 2, row, true)) mesh.quad(p3(e.at(half), z), p3(e.at(front + t.depth), z), p3(e.at(front + t.depth), z + step), p3(e.at(half), z + step), tone, 1)
        } else {
          strip(front, z, front + t.depth, z, tone, 14)
          if (row && row !== t.changeRow) strip(front, before, front, z, tone, 14)
        }
      }
      if (inHole.some(c => c.kind === 'gate' && c.r1 >= t.changeRow)) continue
      // 横通路。1階の出入口の前は、2列ぶん前まで床が広がる。
      const front = landing ? rowOffset(t, 16) - t.depth / 2 : aisle.front, foot = rowZ(t, landing ? 15 : t.changeRow - 1)
      strip(front, foot, front, aisle.z, 0x9a9b95, 1); strip(front, aisle.z, fence ? way[0] ? face : fence.offset : aisle.back, aisle.z, tier === 1 ? 0x7d7a71 : 0xa5a7a1, 1)
      if (tier === 2 && way[0]) continue
      const p = a.at(front + 0.06), q = b.at(front + 0.06), door = inHole.some(c => c.kind === 'door')
      if (tier === 1) {
        const curb = landing ? 0.11 : 0
        if (landing) { strip(front, aisle.z, front, aisle.z + curb, 0xa9aaa4, 1); strip(front, aisle.z + curb, front + 0.16, aisle.z + curb, 0xb4b5af, 1); strip(front + 0.16, aisle.z + curb, front + 0.16, aisle.z, 0x9a9b95, 1) }
        if (!way[0]) rail(p3(p, aisle.z + curb), p3(q, aisle.z + curb), landing ? 0.8 : 1.1, 2)
        if (walled) { const o = aisle.back, top = layout.main_rear.wall_top; strip(o, aisle.z, o, top, 0xb7b6ac, 1); strip(o, top, o + 0.2, top, 0xc3c2b8, 1); strip(o + 0.2, top, o + 0.2, aisle.z, 0xa3a29a, 1) }
        else if (!door && !aisleAt(tier, side, mid, t.changeRow, true)) { const z = rowZ(t, t.changeRow), o = aisle.back
          strip(o, aisle.z, o, z + 0.16, 0xb0afa7, 1); strip(o, z + 0.16, o + 0.14, z + 0.16, 0xbdbcb4, 1); rail(p3(a.at(o + 0.07), z + 0.16), p3(b.at(o + 0.07), z + 0.16), 0.63, 1) }
      } else {
        // 2階は、前に白い手すり、後ろにコンクリートの壁。壁の上に、白い縁の板の柵が立つ。
        // 手すりは横棒3本。いちばん上とその下が近い。
        const e = a.at(front + 0.04), g = b.at(front + 0.04), long = Math.hypot(e.x - g.x, e.y - g.y), n = Math.max(1, Math.round(long / 0.85)), h = d.tier2_aisle_rail_height
        for (const [k, w] of [[h, 0.05], [h - 0.25, 0.036], [0.5, 0.036]]) mesh.beam(p3(e, aisle.z + k), p3(g, aisle.z + k), w, 0xc9cac6, 5)
        for (let k = 0; k <= n; k++) mesh.beam([e.x + (g.x - e.x) * k / n, e.y + (g.y - e.y) * k / n, aisle.z], [e.x + (g.x - e.x) * k / n, e.y + (g.y - e.y) * k / n, aisle.z + h], 0.042, 0xc9cac6, 5)
        // 出入口の正面だけ、手すりの下に淡い板が付く。
        if (inHole.some(c => c.kind === 'apron')) strip(front + 0.1, aisle.z + 0.1, front + 0.1, aisle.z + 0.9, 0xc9ccc9, 0)
        if (door) continue
        const { offset: o, z } = fence, high = z + d.tier2_fence_top, low = high - d.tier2_fence_height, back = rowOffset(t, fence.first) - t.depth / 2
        if (fence.kind === 'P') {
          // 両ゴール裏の中央の台。前は、コンクリートの上に白い板3枚。床の前に細い手すり。
          const deck = rowZ(t, 17), end = rowOffset(t, 17) + t.depth / 2
          strip(o, aisle.z, o, deck - 1.21, 0xb5b7b1, 6)
          for (let k = 0; k < 3; k++) { const h = deck - 1.21 + 0.41 * k; strip(o, h, o, h + 0.03, 0x55595c, 0); strip(o, h + 0.03, o, h + 0.41, 0xd4d6d4, 0) }
          strip(o, deck + 0.02, o + 0.12, deck + 0.02, 0xc4c6c2, 0); strip(o + 0.12, deck, end, deck, 0x9a9b95, 1); rail(p3(a.at(o + 0.06), deck), p3(b.at(o + 0.06), deck), 0.75, 1, 0xb4b8ba)
          continue
        }
        // 低い柵の壁は、階段の足もとの段の所で、14列目の床まで下がる。板もそこには無い。
        const steps = fence.kind === 'L' && Math.min(...stairs(model, 2, side).map(v => Math.abs(v - mid))) * metres(model, side, o) < 1.4, wall = steps ? z : low
        strip(o, aisle.z, o, wall, 0xb5b7b1, 6); strip(o, wall, o + 0.14, wall, 0xb9bbb5, 1); if (!steps) strip(o + 0.14, low, o + 0.14, z, 0xb5b7b1, 6)
        strip(o + 0.14, z, back, z, 0x85888a, 14)
        if (!steps) strip(o + 0.07, low, o + 0.07, high, 0xabafb3, 32)
      }
    }
    for (const c of hole) if (c.kind === 'landing') for (const v of [c.v0, c.v1]) {
      // 踊り場の両脇。階段に沿った側面と手すり。
      const q = (o, z) => p3(place(model, side, v, o), z), f = rowOffset(t, 16) - t.depth / 2
      for (const r of [16, 17]) { const o = rowOffset(t, r) - t.depth / 2; mesh.quad(q(o, rowZ(t, r) - 0.2), q(o + t.depth, rowZ(t, r) - 0.2), q(o + t.depth, aisle.z), q(o, aisle.z), 0x9a9b95, 1) }
      rail(q(f + 0.06, aisle.z + 0.11), q(aisle.front, aisle.z + 0.11), 0.89, 2)
    }
    if (tier === 1) for (const s of [-1, 1]) {
      // 四隅の、隣の面とぶつかる線に沿った階段。席の段の上に重ねて描く。
      const at = (x, o) => place(model, side, reach(model, side, s, o) - s * x / metres(model, side, o), o), c = 0x7d7c77
      const strip = (o0, z0, o1, z1, kind) => mesh.quad(p3(at(CORNER, o0), z0), p3(at(0, o0), z0), p3(at(0, o1), z1), p3(at(CORNER, o1), z1), c, kind, [0, 0, CORNER, 0, CORNER, 1, 0, 1])
      for (let row = 1; row < t.rows; row++) { const front = rowOffset(t, row) - t.depth / 2, half = front + t.depth / 2, z = rowZ(t, row) + 0.03, step = (above(row) - rowZ(t, row)) / 2
        strip(front, below(row), front, z, 1); strip(front, z, half, z, 21); strip(half, z, half, z + step, 1); strip(half, z + step, front + t.depth, z + step, 21) }
    }
    if (tier === 1 && side in model.ends) {
      const near = layout.entrances.tier1[side], list = stairs(model, 1, side, 99), m = metres(model, side, aisle.back), z = rowZ(t, t.changeRow) + 0.35
      list.forEach((v, i) => { const [before, after] = [list[i - 1], list[i + 1]], door = (a, b) => near.some(e => e > a && e < b)
        for (const s of Math.abs(v) < 2 ? [-1, 1] : door(v, after) ? [-1] : door(before, v) ? [1] : []) { const q = (x, o, h) => p3(place(model, side, v + s * x / m, aisle.back + o), h)
          for (const [o, color] of [[0.02, 0xdcdedb], [0.045, 0x8f9293]]) mesh.quad(q(0.8, o, z), q(1.52, o, z), q(1.52, o, z + 0.36), q(0.8, o, z + 0.36), color) } })
    }
    // 両ゴール裏の中央の台の、両脇の面。
    for (const c of hole) if (c.kind === 'stage') for (const v of [c.v0, c.v1]) { const q = (o, z) => p3(place(model, side, v, o), z), o = rowOffset(t, 14) - 0.6, end = rowOffset(t, 17) + t.depth / 2, deck = rowZ(t, 17)
      mesh.quad(q(o, aisle.z), q(end, aisle.z), q(end, deck), q(o, deck), 0x9a9b95, 1) }
    if (tier === 2) for (const v of stairs(model, 2, side)) foot(t, side, v, face, aisle, fence2)
    // 低い柵が高い柵に替わる所の、横を向いた壁と板。
    for (const c of fence2) if (c.kind === 'L') for (const v of [c.v0, c.v1]) if (!stairs(model, 2, side).includes(v)) {
      const q = (o, z) => p3(place(model, side, v, o), z), high = c.z + d.tier2_fence_top, low = high - d.tier2_fence_height
      mesh.quad(q(face, aisle.z), q(face + t.depth, aisle.z), q(face + t.depth, low), q(face, low), 0xb5b7b1, 6, [0, 0, 0.9, 0, 0.9, 1, 0, 1]); mesh.quad(q(face, low), q(face + t.depth, low), q(face + t.depth, high), q(face, high), 0xabafb3, 32, [0, 0, 0.9, 0, 0.9, 1, 0, 1])
    }
  }
  function black(p) { const a = (Math.atan2(p.y, p.x) * 180 / Math.PI + 360) % 360; return a > 216.3 && a < 323.8 }
  function foot(t, side, v, face, aisle, list) {
    const m = metres(model, side, face), q = (x, o, z) => p3(station(model, side, v + x / m).at(o), z), white = black(place(model, side, v, face)) ? 0x2a2c2e : 0xc9cac6, o = face + 0.07, back = face + 1.05
    const flat = rowZ(t, t.changeRow + 1), bar = (a, b, w = 0.044) => mesh.beam(a, b, w, white, 5)
    const kinds = [list.find(c => c.v1 === v)?.kind, list.find(c => c.v0 === v)?.kind], [l, r] = kinds.map(k => k ? 0.35 : 1.04), [a, b] = kinds.map(k => k ? 0.475 : 1.04), tall = flat + 1.115, bend = 0.09
    // 逆U字の角は丸い。
    const arch = [[-l, flat], [-l, tall - bend], [-l + bend * 0.3, tall - bend * 0.3], [-l + bend, tall], [r - bend, tall], [r - bend * 0.3, tall - bend * 0.3], [r, tall - bend], [r, flat]]
    for (let k = 0; k < 7; k++) bar(q(arch[k][0], o, arch[k][1]), q(arch[k + 1][0], o, arch[k + 1][1]))
    for (const h of [0.88, 0.48, 0.15]) bar(q(-a, o, flat + h), q(b, o, flat + h), h > 0.8 ? 0.044 : 0.034)
    kinds.forEach((kind, i) => {
      const s = i ? 1 : -1, edge = i ? b : a, n = kind === 'L' ? 2 : 5, floor = kind === 'L' ? rowZ(t, t.changeRow) : aisle.z, at = k => flat - (flat - floor) * k / n
      if (!kind) {
        bar(q(s * edge, o, flat), q(s * edge, o, flat + 0.88))
        // 四隅。段は無く、踊り場が外へ広い。
        mesh.quad(q(s * 0.6, face, aisle.z), q(s * 1.1, face, aisle.z), q(s * 1.1, face, flat), q(s * 0.6, face, flat), 0xa9aba5, 1); mesh.quad(q(s * 0.6, face, flat), q(s * 1.1, face, flat), q(s * 1.1, back, flat), q(s * 0.6, back, flat), 0xa3a59f, 1)
        return mesh.quad(q(s * 1.1, face, aisle.z), q(s * 1.1, back, aisle.z), q(s * 1.1, back, flat), q(s * 1.1, face, flat), 0xa9aba5, 1)
      }
      for (let k = 0; k < n; k++) {
        const x0 = s * (0.6 + 0.34 * k), x1 = s * (0.94 + 0.34 * k), z = at(k + 1)
        mesh.quad(q(x0, face, z), q(x0, back, z), q(x0, back, at(k)), q(x0, face, at(k)), 0xa9aba5, 1)
        if (k + 1 < n) mesh.quad(q(x0, face, z), q(x1, face, z), q(x1, back, z), q(x0, back, z), 0xa3a59f, 1), mesh.quad(q(x0, face, aisle.z), q(x1, face, aisle.z), q(x1, face, z), q(x0, face, z), 0xa9aba5, 1)
      }
      const end = kind === 'L' ? 1.22 : 2.29
      for (const h of [0.88, 0.48, 0.15]) { const w = h > 0.8 ? 0.044 : 0.034; bar(q(s * edge, o, flat + h), q(s * end, o, floor + h), w); if (kind === 'L') bar(q(s * end, o, floor + h), q(s * 1.5, o, floor + h), w) }
      for (const x of kind === 'L' ? [1.5] : [1.09, 2.29]) { const z = kind === 'L' ? floor : flat - (flat - floor) * (x - edge) / (end - edge); bar(q(s * x, o, kind === 'L' ? floor : at(Math.min(n, Math.floor((x - 0.6) / 0.34 + 1e-6) + 1))), q(s * x, o, z + 0.88)) }
    })
  }
  function rail(p, q, height, bars, color = 0xaeb2b4) {
    const up = (v, h) => [v[0], v[1], v[2] + h], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.8)), mix = k => p.map((v, i) => v + (q[i] - v) * k)
    for (let k = 1; k <= bars + 1; k++) mesh.beam(up(p, height * k / (bars + 1)), up(q, height * k / (bars + 1)), k > bars ? 0.055 : 0.034, color, 5)
    for (let k = 0; k <= n; k++) mesh.beam(mix(k / n), up(mix(k / n), height), 0.042, color, 5)
  }

  // 椅子の列。近くの席は別の立体で描くので、ここは遠くから見える面だけ。lineNow は列の通し番号で、crowd.js が人の座っている椅子を書く表と同じ順。
  seats.line = []; seats.lineNow = -1
  eachRow(model, r => {
    seats.lineNow++
    const m = metres(model, r.side, r.offset), pieces = [r.v0, r.v1]
    for (const g of r.gaps) pieces.push(Math.max(g.v0, r.v0), Math.min(g.v1, r.v1))
    pieces.push((r.v0 + r.v1) / 2); pieces.sort((a, b) => a - b)
    const b = r.offset + SEAT.back, lo = r.z + 0.4, hi = r.z + 0.8, tilt = 0.07
    for (let i = 0; i + 1 < pieces.length; i++) {
      const v0 = pieces[i], v1 = pieces[i + 1], mid = (v0 + v1) / 2
      if ((v1 - v0) * m < 0.3 || r.gaps.some(g => mid > g.v0 && mid < g.v1)) continue
      const u0 = (v0 - r.v0) / (r.v1 - r.v0) * r.count, u1 = (v1 - r.v0) / (r.v1 - r.v0) * r.count
      const seat = seatTone(r.tier, r.side, r.row, place(model, r.side, mid, b).x), tone = SEAT_TONES[seat === 5 ? 0 : seat], map = r.side === 'back' && r.row < 15 ? 10 * (r.row + 1 + (r.tier - 1) * 16) : 0, q = (v, o, z) => p3(place(model, r.side, v, o), z)
      seats.quad(q(v0, b, lo), q(v1, b, lo), q(v1, b + tilt, hi), q(v0, b + tilt, hi), tone, 2, [u0, map, u1, map, u1, map + 1, u0, map + 1])
      seats.quad(q(v0, b - 0.24, lo + 0.21), q(v1, b - 0.24, lo + 0.21), q(v1, b - 0.04, lo), q(v0, b - 0.04, lo), tone, 2, [u0, map + 2, u1, map + 2, u1, map + 2.5, u0, map + 2.5])
    }
  })

  // 客席の外側の面。
  const tone = { moat: [0x626a66, 1], wall: [0x86847e, 35], floor: [0x7d7f80, 1], rear: [0x8b8c88, 18], ceiling: [0x5a5d5e, 9], band: [0xb7b6ad, 6], ledge: [0xa9aaa2, 1], deck: [0x85888a, 1],
    window: [0xffffff, 3], loft: [0x33342f, KIND.loft], fascia: [0xd0d2ce, 0], soffit: [0xc9c8c2, 0], awning: [0x757670, 10], lounge: [0x39403f, 8], eave: [0x4c5051, 0], hood: [0x757878, 1], front: [0x96958c, 1] }
  const [ring1, ring2] = [1, 2].map(tier => sides.flatMap(side => { const l = cuts(tier, side); return side === 'north' || side === 'main' ? l : l.reverse() }))
  const z = (h, p) => typeof h === 'function' ? h(Math.atan2(p.y, p.x)) : h
  const gate = (side, v) => gates(model, side).some(g => Math.abs(g.v - v) < g.wide / 2 / metres(model, side, 0))
  const inBox = (s, n) => s.side === n.side && boxed(model, s.side, (s.value + n.value) / 2)
  const faces = (list, ring, skip) => { for (const [name, r0, z0, r1, z1] of list) if (tone[name]) ring.forEach((s, i) => {
    const n = ring[(i + 1) % ring.length], a = s.at(r0), b = n.at(r0), c = n.at(r1), e = s.at(r1)
    if (skip(s, n, name)) return
    const m = metres(model, s.side, r0), [color, kind] = tone[name], bay = v => s.side in model.ends ? v * metres(model, s.side, 43) / 10.4 : (v - 1.35) / 10.4, [u0, u1] = [s.value, n.value].map(v => name === 'window' ? bay(v) : v * m)
    mesh.quad(p3(a, z(z0, a)), p3(b, z(z0, b)), p3(c, z(z1, c)), p3(e, z(z1, e)), color, kind, [u0, 0, u1, 0, u1, 1, u0, 1])
  }) }
  const { range: [w0, w1], wall: [w2], last_row: lastRow } = layout.main_rear
  faces(lowShell(model), ring1, (s, n, name) => { const mid = (s.value + n.value) / 2; return name === 'floor' ? s.side === 'main' && mid > w0 && mid < w1 : gate(s.side, mid) || name === 'wall' && s.side === 'main' && mid > -6.5 && mid < 10.5 })
  for (const box of [false, true]) faces(shell(model, box), ring2, (s, n) => inBox(s, n) !== box)
  {
    const low = tiers[1], q = (v, o, z) => p3(place(model, 'main', v, o), z), z0 = rowZ(low, lastRow - 1), o0 = rowOffset(low, lastRow - 1) + low.depth / 2, high = d.tier2_box_bottom_height + 0.9, open = PARTITION, back = 28.2, pale = 0xb9b7ac
    const list = cuts(1, 'main').map(s => s.value).filter(v => v >= w0 - 1e-6 && v <= w1 + 1e-6)
    const face = (a, b, r0, h0, r1, h1, color, kind = 40) => mesh.quad(q(a, r0, h0), q(b, r0, h0), q(b, r1, h1), q(a, r1, h1), color, kind, [a, 0, b, 0, b, 1, a, 1])
    const span = (a, b, fn) => list.forEach((v, i) => { const n = list[i + 1], x0 = Math.max(a, v), x1 = Math.min(b, n ?? v); if (x1 - x0 > 1e-3) fn(x0, x1) })
    span(w0, w1, (a, b) => face(a, b, o0, z0, 31.8, z0, 0x8d8b82, 1))
    span(w0, open, (a, b) => { face(a, b, 25.6, z0, 25.6, 9.6, pale); face(a, b, 25.6, 9.6, 25.75, 9.6, pale); face(a, b, 31.75, z0, 31.75, 9.7, 0x3a3b39, 0); rail(q(a, 25.68, 9.6), q(b, 25.68, 9.6), 0.6, 1) })
    // 両端は、隣の席の段のほうが高い。
    for (const v of [w0, w1]) for (let r = lastRow; r < low.rows; r++) { const near = rowOffset(low, r) - low.depth / 2, far = r + 1 < low.rows ? near + low.depth : back, z = rowZ(low, r); mesh.quad(q(v, near, z0), q(v, far, z0), q(v, far, z), q(v, near, z), 0x85888a, 1) }
    mesh.quad(q(w1, back, z0), q(w1, 31.8, z0), q(w1, 31.8, high), q(w1, back, high), pale, 40, [0, 0, 4, 0, 4, 1, 0, 1])
    // 左の端の壁は、隣に席のある列の間だけ低い。
    for (const [near, far, top] of [[25.6, 27.3, 9.7], [27.3, 31.8, high]]) mesh.quad(q(w0, near, z0), q(w0, far, z0), q(w0, far, top), q(w0, near, top), 0x5a5a55, 1)
    mesh.quad(q(open, 25.6, z0), q(open, 31.8, z0), q(open, 31.8, high), q(open, 25.6, high), pale, 40, [0, 0, 6, 0, 6, 1, 0, 1])
    for (const v of [-39.55, -38.85, -36.8, -35.77, -34.92, -32.87]) mesh.quad(...[[-0.24, -0.24], [0.24, -0.24], [0.24, 0.24], [-0.24, 0.24]].map(([x, h]) => q(v + x, 31.6, 10.85 + h)), 0xb8b2a0, KIND.glow)
    // 壁の中ほどに、部屋へ開いた暗い口。前に机が3列。
    const [m0, m1] = [-2.9, 10.1]
    span(open, m0, (a, b) => face(a, b, back, z0, back, high, pale)); span(m1, w1, (a, b) => face(a, b, back, z0, back, high, pale))
    face(m0, m1, 31.7, z0, 31.7, high, 0x4a4943); for (const v of [m0, m1]) mesh.quad(q(v, back, z0), q(v, 31.7, z0), q(v, 31.7, high), q(v, back, high), 0x8a887e, 40, [0, 0, 3, 0, 3, 1, 0, 1])
    for (let k = 0; k < 4; k++) face(-13.1 + k * 1.55, -12.2 + k * 1.55, back - 0.02, 11.05, back - 0.02, 11.7, 0x2c2d2b, 0)
    face(12.1, 13.1, back - 0.02, z0, back - 0.02, 10.6, 0x2a2624, 0)
    for (const [r, v0, v1] of [[24, -2.6, 10], [26, -2.6, 9], [28, 0.4, 8.7]]) { const o = rowOffset(low, r) - low.depth / 2 + 0.3, z = rowZ(low, r)
      for (let v = v0, n = Math.round((v1 - v0) / 3.1), l = (v1 - v0) / n; v < v1 - 0.1; v += l) { face(v + 0.05, v + l - 0.05, o, z0 - 0.7, o, z + 1.07, 0xc9cec9); face(v + 0.05, v + l - 0.05, o, z + 1.07, o + 0.5, z + 1.07, 0xb4bab6)
        for (let k = 0; k < 5; k++) { const x = v + l * (k + 0.5) / 5; face(x - 0.21, x + 0.21, o + 0.95, z + 0.5, o + 1.03, z + 1.2, 0x2f4470, 0) } } }
    // 席の両脇の、斜めの袖壁。
    for (const v of [-5.95, 10.05]) mesh.quad(q(v, 20.9, 7.6), q(v, back, z0), q(v, back, 10.7), q(v, 20.9, 8.2), 0xa3a197, 40, [0, 0, 7, 0, 7, 1, 0, 1])
  }
  // 1階の前と2階の前の手すり。
  const along = (offset, height, fn, on = ring2) => on.forEach((s, i) => { const n = on[(i + 1) % on.length], a = s.at(offset), b = n.at(offset); if (Math.hypot(a.x - b.x, a.y - b.y) > 0.05) fn(p3(a, height), p3(b, height), s, (s.value + n.value) / 2) })
  const wall = tiers[1].setback - tiers[1].depth / 2
  along(wall + 0.06, d.tier1_wall_top_height, (p, q, s, v) => { if (!gate(s.side, v)) rail(p, q, 0.42, 1, 0xd8dbdb) }, ring1)
  along(wall - d.tier1_moat_width, 0, (p, q, s, v) => { if (!gate(s.side, v)) { rail(p, q, 1.05, 0, 0x8c9691); const l = Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.12, up = (e, z) => [e[0], e[1], z]; net.quad(up(p, 0.1), up(q, 0.1), up(q, 1.03), up(p, 1.03), 0x6f7d77, 26, [0, 0, l, 0, l, 0, 0, 0]) } }, ring1)
  {
    const lip = d.tier2_front_edge_setback, top = d.tier2_band_top_height, o = lip + 0.8, high = top + 0.82, floor = tiers[2].height, up = (e, z) => [e[0], e[1], z]
    along(o, high - 0.03, (p, q, s, v) => { if (boxed(model, s.side, v)) return; mesh.beam(p, q, 0.055, 0xb9bdc0, 5); mesh.beam(up(p, high - 0.18), up(q, high - 0.18), 0.036, 0xc9cccd, 5) })
    for (const side of sides) for (let k = -80; k <= 80; k++) { const m = metres(model, side, o), v = k * 1.67 / m + 0.13; if (beyond(model, side, v, o, 0.3) || boxed(model, side, v)) continue
      for (const x of [-0.024, 0.024]) { const p = place(model, side, v + x / m, o); mesh.beam([p.x, p.y, floor], [p.x, p.y, high - 0.03], 0.034, 0x8f9091, 5) } }
    along(lip - 0.17, 0, (p, q, s, v) => { if (boxed(model, s.side, v)) return
      const n = [p[1] - q[1], q[0] - p[0]], l = Math.hypot(...n), out = Math.sign(n[0] * p[0] + n[1] * p[1]) * 0.17 / l, back = e => [e[0] + n[0] * out, e[1] + n[1] * out]
      mesh.quad(up(p, 12.72), up(q, 12.72), up(q, 13.1), up(p, 13.1), 0xd9d9d2); mesh.quad(up(p, 13.1), up(q, 13.1), up(back(q), 13.1), up(back(p), 13.1), 0xdfe0db); mesh.quad(up(p, 12.72), up(q, 12.72), up(back(q), 12.72), up(back(p), 12.72), 0x4a4a48) })
  }

  const hang = [[16.7, 11.67], [19.9, 11.69], [20.85, 12.3], [31, 12.3]], under = o => deckBottom(model, o).z
  const plain = side => side === 'south' || side === 'main'
  for (const side of sides) {
    const o = 20, m = metres(model, side, o), n = 120, q = (x, r, h) => p3(place(model, side, x, r), h), out = (v, r = 20, gap = 0.3) => beyond(model, side, v, r, gap) || boxed(model, side, v)
    if (plain(side)) for (let k = -90; k <= 90; k++) {
      const v = (k * 2.85 - 0.44) / m, c = (k * 4.68 + 2.02) / m, w = 0.018 / m, next = v + 2.85 / m, h = 11.7, bright = 0xf0f2f4
      const face = (x0, x1, r0, r1, z, color, kind = 31) => mesh.quad(q(x0, r0, z), q(x1, r0, z), q(x1, r1, z), q(x0, r1, z), color, kind, [x0 * m, r0, x1 * m, r0, x1 * m, r1, x0 * m, r1])
      if (!out(v, 17, 0) || !out(next, 17, 0)) { const [e, g] = [v, next].map(x => { const s = Math.sign(x) || 1; return Math.abs(x) > Math.abs(reach(model, side, s, 17)) ? reach(model, side, s, 17) : x })
        const wide = r => metres(model, side, r) / 0.045; net.quad(q(e, 16.4, h), q(g, 16.4, h), q(g, 20.85, h), q(e, 20.85, h), 0x6f6c66, 26, [e * wide(16.4), 16.4 / 0.045, g * wide(16.4), 16.4 / 0.045, g * wide(20.85), 20.85 / 0.045, e * wide(20.85), 20.85 / 0.045])
        face(e, g, 17.3, 17.8, 11.87, 0x958b78) }
      if (!out(v, 17)) face(v - w, v + w, 16.4, 19.2, h - 0.02, 0x9a9ca2)
      if (!out(c, 17, 0.9)) { const s = 0.58 / m, l = 0.02
        for (const [x0, x1, r0, r1] of [[c - s, c + s, 18.85 - l * 2, 18.85], [c - s, c - s + l * 2 / m, 17.5, 18.85], [c + s - l * 2 / m, c + s, 17.5, 18.85]]) face(x0, x1, r0, r1, h - 0.03, bright, 41)
        face(c - 0.16 / m, c + 0.16 / m, 18, 18.32, h - 0.03, 0x33353a) }
    }
    for (let k = -n; k <= n; k++) {
      const v = (k * 1.4 - 0.73) / m, w = 0.045 / m
      if (!out(v, 17) && !plain(side)) for (let i = 0; i < 3; i++) { const [a, b] = [hang[i], hang[i + 1]]; mesh.quad(q(v - w, ...a), q(v + w, ...a), q(v + w, ...b), q(v - w, ...b), 0xa4a6ac, 19) }
      // 網。手前（25.77 m より後ろ）は目が粗い。
      const x0 = v, x1 = v + 1.4 / m, wide = r => metres(model, side, r)
      if (!out(x0, 26) && !out(x1, 26)) for (const [r0, r1, grid] of [[20.85, 25.77, 0.055], [25.77, 31, 0.1]]) net.quad(q(x0, r0, 12.31), q(x1, r0, 12.31), q(x1, r1, 12.31), q(x0, r1, 12.31), 0x8f8a80, 26, [x0 * wide(r0) / grid, r0 / grid, x1 * wide(r0) / grid, r0 / grid, x1 * wide(r1) / grid, r1 / grid, x0 * wide(r1) / grid, r1 / grid])
    }
    // 枠と配管を吊る細い棒。
    for (let k = -60; k <= 60; k++) { const v = (k * 2.8 - 0.4) / m; if (!out(v, 24, 0.5)) for (const r of [20.85, 25.7, 28.4]) if (!plain(side)) mesh.beam(q(v, r, 12.3), q(v, r, under(r)), 0.022, 0x4c4840, 31) }
    // 蛍光灯。柱の間に3組ずつ、前後に2列。
    const far = metres(model, side, 43)
    for (let k = -40; k <= 40; k++) {
      const v = bays(model, side, (k + (side in model.ends ? 0.05 : 0.65)) / 3)
      if (out(v, 24, 0.9)) continue
      for (const [r0, r1] of [[19.95, 21.1], [23.35, 24.5]]) for (const x of [-0.6, 0.6]) {
        const f = (dx, r, h) => p3(place(model, side, v + (x + dx) / m, r), h)
        mesh.quad(f(-0.1, r0, 12.47), f(0.1, r0, 12.47), f(0.1, r1, 12.47), f(-0.1, r1, 12.47), 0x6a6a62, 19)
        for (const dx of [-0.05, 0.05]) mesh.quad(f(dx - 0.022, r0 + 0.03, 12.44), f(dx + 0.022, r0 + 0.03, 12.44), f(dx + 0.022, r1 - 0.03, 12.44), f(dx - 0.022, r1 - 0.03, 12.44), 0xe8ecf0, 19, [0, 9, 1, 9, 1, 9, 0, 9])
        if (x < 0) for (const r of [r0, r1]) mesh.beam(f(0, r, 12.46), f(1.2, r, 12.46), 0.03, 0x8d8a80, 19)
      }
    }
    // 梁は柱と、その中ほど。間に、暗い箱形の配管。
    for (let k = -26; k <= 26; k++) {
      const v = bays(model, side, k / 2 + 0.5), c = bays(model, side, k / 2 + 0.78), w = 0.42 / m, ends = [17.6, 31.7]
      if (!out(v, 24, 0.6)) { const [a, b] = ends.map(r => [r, under(r) - 0.38]), [e, g] = ends.map(r => [r, under(r)])
        mesh.quad(q(v - w, ...a), q(v + w, ...a), q(v + w, ...b), q(v - w, ...b), plain(side) ? 0x908a7f : 0x746e64, 31, [0, a[0], 1, a[0], 1, b[0], 0, b[0]])
        for (const s of [-w, w]) mesh.quad(q(v + s, ...a), q(v + s, ...b), q(v + s, ...g), q(v + s, ...e), 0x5f594d, 31, [0, a[0], 0, b[0], 1, b[0], 1, a[0]]) }
      if (k % 2 && !plain(side) && !out(c, 24, 1.2)) { const z0 = 13.35, l = 0.45 / m
        mesh.quad(q(c - l, 21.6, z0), q(c + l, 21.6, z0), q(c + l, 31, z0), q(c - l, 31, z0), 0x36373a, 31, [0, 0, 1, 0, 1, 1, 0, 1]); for (const s of [-l, l]) mesh.quad(q(c + s, 21.6, z0), q(c + s, 31, z0), q(c + s, 31, z0 + 0.55), q(c + s, 21.6, z0 + 0.55), 0x2b2a27, 31)
        mesh.quad(q(c - l, 21.6, z0), q(c + l, 21.6, z0), q(c + l, 21.6, z0 + 0.55), q(c - l, 21.6, z0 + 0.55), 0x4a4841, 31) }
    }
    for (let k = -12; k <= 12; k++) {
      const v = bays(model, side, k + 0.5), b = bays(model, side, k + 0.85), at = (x, r, h) => p3(place(model, side, v + x / m, r), h)
      // 後ろの席に向けたモニター。確かめた写真があるのは、バックと南だけ。南の中央には無い。
      if (!out(v, 20, 0.8) && (side === 'back' || side === 'south' && Math.abs(v) > 4)) mesh.quad(at(-0.58, 20.05, 11.48), at(0.58, 20.05, 11.48), at(0.58, 20, 12.13), at(-0.58, 20, 12.13), 0x0b0c0f, 20, [0, 0, 1, 0, 1, 1, 0, 1]), mesh.quad(at(-0.58, 19.9, 11.48), at(0.58, 19.9, 11.48), at(0.58, 19.9, 12.13), at(-0.58, 19.9, 12.13), 0x1a1c20)
      if (!plain(side) && !out(b, 23, 0.8)) { const p = place(model, side, b, 23.1), f = place(model, side, b, 24.1), l = Math.hypot(f.x - p.x, f.y - p.y), a = [(f.x - p.x) / l, (f.y - p.y) / l]
        mesh.box([p.x, p.y, 12.33], [a[1] * 0.27, -a[0] * 0.27, 0], [a[0] * 0.25, a[1] * 0.25, 0], [0, 0, 0.27], 0xaaa596, 31); for (const s of [-0.2, 0.2]) mesh.beam([p.x + a[1] * s, p.y - a[0] * s, 12.6], [p.x + a[1] * s, p.y - a[0] * s, 14.6], 0.03, 0x3a3833, 31) }
    }
  }
  for (const [o, h, w, color] of [[...hang[0], 0.03, 0x9a9ca2], [...hang[1], 0.03, 0x55575c], [...hang[2], 0.03, 0x55575c], [22.1, 12.3, 0.02, 0x55575c], [25.77, 12.3, 0.04, 0xbdbdb8], [28.4, 12.3, 0.03, 0x55575c], [24.9, 12.72, 0.12, 0x35332e], [18.6, 12.55, 0.09, 0x35332e], [22.3, 13, 0.1, 0x4c4840], [22.3, 13.75, 0.1, 0x4c4840], [27.2, 13.9, 0.14, 0x4c4840]]) along(o, h, (p, q, s, v) => { if (!boxed(model, s.side, v) && !(plain(s.side) && (h > 12.4 || h < 12))) mesh.beam(p, q, w, color, h > 12.4 ? 31 : 19) })
  // 鉄骨の斜めの材。
  along(19.8, 11.62, (p, q, s, v) => { if (plain(s.side) && !boxed(model, s.side, v)) mesh.beam(p, q, 0.1, 0x35332e, 31) })
  along(22.3, 13, (p, q, s, v) => { if (boxed(model, s.side, v) || plain(s.side)) return; const n = Math.max(1, Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]) / 1.5)), at = (k, z) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n, z]; for (let k = 0; k < n; k++) mesh.beam(at(k, 13), at(k + 0.5, 13.75), 0.06, 0x4c4840, 31), mesh.beam(at(k + 0.5, 13.75), at(k + 1, 13), 0.06, 0x4c4840, 31) })

  // 両ゴール裏の横断幕。2階の前の帯と、1階の前の壁に掛かる。客がいるときだけ描く。長さは、書いてある言葉に合わせる。
  let id = 0
  for (const side of ['north', 'south', 'back']) {
    const team = side !== 'south' ? [0x1c3f9c, 0xdfe1df, 0x1c3f9c, 0xa3222c, 0x10204e, 0x5d9cc8] : [0xff00ff, 0xdfe1df, 0xff00ff, 0x17181b, 0xff00ff, 0xdfe1df]
    const rows = side === 'back' ? [[d.tier2_front_edge_setback - 0.24, 13.58, 1.86, 66]] : [[d.tier2_front_edge_setback - 0.24, 13.58, 1.86, 40], [wall - 0.06, d.tier1_wall_top_height + 0.3, 1.25, 24]]
    for (const [o, top, high, far] of rows) {
      const m = metres(model, side, o)
      for (let v = -far * m; v < far * m;) {
        id++
        const r = k => { const x = Math.sin(id * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x) }
        const h = high * (0.92 + 0.1 * r(3)), text = Math.floor(r(1) * 8), long = WORDS[text][1] * h * 0.58 / 0.86, parts = Math.ceil(long / 2), color = team[Math.floor(r(2) * team.length)]
        if (!(rows[1]?.[0] === o && gate(side, v / m)) && r(4) < 0.95) for (let k = 0; k < parts; k++) {
          const a = v + long * k / parts, b = v + long * (k + 1) / parts, q = (x, [r, z]) => p3(place(model, side, x / m, r), z), ua = text * 2 + k / parts, ub = text * 2 + (k + 1) / parts
          const hang = o === rows[0][0] ? [[o, top - h], [o, 13.12], [o + 1.02, 13.14], [o + 1.02, top]] : [[o, top - h], [o, top]]
          for (let j = 0; j + 1 < hang.length; j++) { const [y0, y1] = [hang[j], hang[j + 1]].map(p => (p[1] - top) / h + 1); mesh.quad(q(a, hang[j]), q(b, hang[j]), q(b, hang[j + 1]), q(a, hang[j + 1]), color, 16, [ua, y0, ub, y0, ub, y1, ua, y1]) }
        }
        v += long + 0.04 + 0.25 * r(5) ** 3
      }
    }
  }

  // 出入口。1階は後ろの段を切り込んだ通路、2階は横通路に開いた箱。
  const signs = doorSigns(model)
  for (const side of sides) {
    const color = STAND_COLOR[side], low = tiers[1], up = tiers[2]
    // 番号の板の、画像の中の升。a b c d は、板の左下・右下・右上・左上（ピッチから見て）。
    const sign = (tier, h, a, b, c, d) => {
      const k = signs.findIndex(e => e.tier === tier && e.side === side && e.v > h.v0 && e.v < h.v1), x = k % 8 / 8, y = 1 - (Math.floor(k / 8) + 1) / 6
      mesh.quad(a, b, c, d, tier === 1 ? color : { main: 0xb58a68, back: 0x47655c, north: 0x5c7ba6, south: 0x9a4a58 }[side], KIND.number, [x, y, x + 1 / 8, y, x + 1 / 8, y + 1 / 6, x, y + 1 / 6])
    }
    const lampAt = (v, o, z) => { const p = place(model, side, v, o); mesh.box([p.x, p.y, z], [0.13, 0, 0], [0, 0.13, 0], [0, 0, 0.13], 0xffffff, KIND.glow) }
    // ピッチから見た左右。横の位置が増える向きは、南とバックで左になる。
    const flip = side === 'south' || side === 'back'
    for (const h of holes(model, 1, side)) {
      const m = metres(model, side, 10), q = (v, o, height) => p3(place(model, side, v, o), height), off = r => rowOffset(low, r) - low.depth / 2
      // 客席の前の溝は、グラウンドへの出入口の所で途切れる。その端の壁。
      if (h.kind === 'gate' || h.kind === 'passage') for (const v of [h.v0, h.v1]) { const [near, far] = [off(0) - d.tier1_moat_width, off(0)]; mesh.quad(q(v, near, -2), q(v, far, -2), q(v, far, 0.01), q(v, near, 0.01), 0x626a66, 1) }
      if (h.kind === 'door') {
        const floor = crossAisle(low).z, end = off(26) + 0.35, lip = floor + 2.3, top = 9.33, [l, r] = flip ? [h.v1, h.v0] : [h.v0, h.v1]
        mesh.quad(q(h.v0, off(18), floor), q(h.v1, off(18), floor), q(h.v1, end, floor), q(h.v0, end, floor), 0x8c8e8c, 1)
        for (const [v, s] of [[h.v0, 1], [h.v1, -1]]) {
          const wide = 0.2 / m * s, up = 0.62
          for (let r = 18; r <= 26; r++) {
            const top = rowZ(low, r) + up, next = rowZ(low, Math.min(r + 1, 26)) + up, near = off(r), far = Math.min(off(r + 1), end)
            mesh.quad(q(v + wide, near, floor), q(v + wide, far, floor), q(v + wide, far, next), q(v + wide, near, top), r < 22 ? color : 0xa3a19a, r < 22 ? 0 : 6, [near, 0, far, 0, far, 1, near, 1])
            mesh.quad(q(v, near, top), q(v + wide, near, top), q(v + wide, far, next), q(v, far, next), 0xc3bbb0, 0)
            mesh.quad(q(v, near, rowZ(low, r)), q(v, far, rowZ(low, r)), q(v, far, next), q(v, near, top), 0xb9b6aa, 6, [near, 0, far, 0, far, 1, near, 1])
          }
          mesh.quad(q(v, off(18), floor), q(v + wide, off(18), floor), q(v + wide, off(18), rowZ(low, 18) + up), q(v, off(18), rowZ(low, 18) + up), color)
          rail(q(v + wide / 2, off(18) + 0.12, rowZ(low, 18) + up), q(v + wide / 2, end, rowZ(low, 26) + up), 0.27, 0)
          mesh.beam(q(v + wide * 1.4, off(18) - 0.1, floor + 0.85), q(v + wide * 1.4, end, floor + 0.85), 0.05, 0xb9bdbf, 5)
        }
        mesh.quad(q(h.v0, end, floor), q(h.v1, end, floor), q(h.v1, end, lip), q(h.v0, end, lip), 0x5d5552, KIND.glow)
        sign(1, h, q(l, end - 0.02, lip), q(r, end - 0.02, lip), q(r, end - 0.02, top), q(l, end - 0.02, top)); lampAt((h.v0 + h.v1) / 2, end - 0.15, lip + 0.02)
        mesh.quad(q(h.v0, end - 0.02, top), q(h.v1, end - 0.02, top), q(h.v1, off(27), top), q(h.v0, off(27), top), color)
        mesh.quad(q(h.v0, off(27), top), q(h.v1, off(27), top), q(h.v1, off(27), rowZ(low, 27)), q(h.v0, off(27), rowZ(low, 27)), 0xb9b6aa, 1)
        for (const [v, s] of [[h.v0, 1], [h.v1, -1]]) mesh.quad(q(v, end, floor), q(v, off(27), floor), q(v, off(27), top), q(v, end, top), color)
      } else if (h.kind === 'gate') {
        // 四隅の、グラウンドへの出入口。コンクリートの枠と、斜めの袖壁。
        const end = off(14), top = rowZ(low, 14) + 0.3, front = off(0), w = 0.5 / m, c = 0xaaa79b, beam = off(10), high = rowZ(low, 10) + 1.2, moat = d.tier1_moat_width
        mesh.quad(q(h.v0, front - moat, 0.01), q(h.v1, front - moat, 0.01), q(h.v1, end, 0.01), q(h.v0, end, 0.01), 0x6f7674, 1)
        for (const [v, s] of [[h.v0, 1], [h.v1, -1]]) {
          mesh.quad(q(v, front - moat, 0), q(v, end, 0), q(v, end, top), q(v, front - moat, 1), c, 6)
          mesh.quad(q(v - w * s, front - moat, 0), q(v - w * s, end, 0), q(v - w * s, end, top), q(v - w * s, front - moat, 1), c, 6)
          mesh.quad(q(v - w * s, front - moat, 1), q(v, front - moat, 1), q(v, end, top), q(v - w * s, end, top), c, 1)
          mesh.quad(q(v, front - moat, 0), q(v - w * s, front - moat, 0), q(v - w * s, front - moat, 1), q(v, front - moat, 1), c, 1)
        }
        mesh.quad(q(h.v0, beam, 3), q(h.v1, beam, 3), q(h.v1, beam, high), q(h.v0, beam, high), c, 6)
        mesh.quad(q(h.v0, beam, high), q(h.v1, beam, high), q(h.v1, end, top), q(h.v0, end, top), c, 1)
        mesh.quad(q(h.v0, end, 0), q(h.v1, end, 0), q(h.v1, end, top), q(h.v0, end, top), 0x17191a)
        const centre = (h.v0 + h.v1) / 2, pillar = 0.35 / m
        mesh.quad(q(centre - pillar, beam, 0), q(centre + pillar, beam, 0), q(centre + pillar, beam, 3), q(centre - pillar, beam, 3), c, 1)
        rail(q(h.v0, beam, high), q(h.v1, beam, high), 0.9, 1)
      } else if (h.kind === 'passage') {
        const end = off(h.r1 + 1), front = off(0) - 1.3, c = 0xaaa79b, top = r => rowZ(low, r) + 0.4, w = 0.22 / m, mid = (h.v0 + h.v1) / 2, open = 1.3 / m
        const edge = off(0) - d.tier1_moat_width; mesh.quad(q(h.v0, edge, 0.01), q(h.v1, edge, 0.01), q(h.v1, end, 0.01), q(h.v0, end, 0.01), 0x6f7674, 1)
        for (const [v, s] of [[h.v0, 1], [h.v1, -1]]) {
          for (let r = 0; r <= h.r1; r++) {
            const near = r ? off(r) : front, far = off(r + 1), a = top(r), b = top(r + 1), uv = [near, 0, far, 0, far, 1, near, 1]
            mesh.quad(q(v, near, 0), q(v, far, 0), q(v, far, b), q(v, near, a), c, 6, uv); mesh.quad(q(v - w * s, near, 0), q(v - w * s, far, 0), q(v - w * s, far, b), q(v - w * s, near, a), c, 6, uv)
            mesh.quad(q(v, near, a), q(v, far, b), q(v - w * s, far, b), q(v - w * s, near, a), c, 1)
          }
          mesh.quad(q(v, front, 0), q(v - w * s, front, 0), q(v - w * s, front, top(0)), q(v, front, top(0)), c, 1)
        }
        mesh.quad(q(h.v0, end, 0), q(h.v1, end, 0), q(h.v1, end, top(h.r1 + 1)), q(h.v0, end, top(h.r1 + 1)), 0xc4c2b8, 6)
        mesh.quad(q(mid - open, end - 0.03, 0), q(mid + open, end - 0.03, 0), q(mid + open, end - 0.03, 2.1), q(mid - open, end - 0.03, 2.1), 0x17191a)
      } else if (h.kind === 'tunnel') {
        // メインの中央の、選手の入場口のまわり。白い壁と青い扉。
        const y = -model.main + 1.75, white = 0xc9cac4
        mesh.box([(h.v0 + h.v1) / 2, y - 0.2, 0.05], [(h.v1 - h.v0) / 2, 0, 0], [0, 0.2, 0], [0, 0, 2.05], white, 1)
        mesh.box([1.6, y + 0.6, 1.15], [1.9, 0, 0], [0, 0.8, 0], [0, 0, 1.15], 0x1c3f9c); mesh.box([1.6, y + 1.43, 0.95], [1.5, 0, 0], [0, 0.02, 0], [0, 0, 0.95], 0x0a1024)
        mesh.quad([h.v0, y - 0.4, 2.1], [h.v1, y - 0.4, 2.1], [h.v1, y - 2.9, rowZ(low, 3)], [h.v0, y - 2.9, rowZ(low, 3)], white, 1)
        for (const x of [h.v0, h.v1]) for (const [near, far, z0, z1] of [[y + 0.18, y - 0.4, d.tier1_wall_top_height, d.tier1_wall_top_height], [y - 0.4, y - 2.9, 2.1, rowZ(low, 3)]]) mesh.quad([x, near, -2], [x, far, -2], [x, far, z1], [x, near, z0], white, 1)
      }
    }
    const aisle2 = crossAisle(up)
    for (const h of holes(model, 2, side)) if (h.kind === 'door') {
      const q = (v, o, height) => p3(place(model, side, v, o), height), floor = crossAisle(up).z, m = metres(model, side, 31), w = 0.2 / m, [l, r] = flip ? [h.v1, h.v0] : [h.v0, h.v1]
      const lip = [30.2, 20.75], brow = [32.35, 22.3], back = rowOffset(up, 17) - up.depth / 2, deck = rowZ(up, 17), near = 30, open = brow[1]
      mesh.quad(q(h.v0, aisle2.back, floor), q(h.v1, aisle2.back, floor), q(h.v1, back, floor), q(h.v0, back, floor), 0x8c8e8c, 1)
      sign(2, h, q(l, ...lip), q(r, ...lip), q(r, ...brow), q(l, ...brow)); lampAt((h.v0 + h.v1) / 2, lip[0] + 0.25, lip[1] + 0.35)
      const beam = brow[0] + 0.2; mesh.quad(q(h.v0, ...brow), q(h.v1, ...brow), q(h.v1, beam, open), q(h.v0, beam, open), color); mesh.quad(q(h.v0, beam, deck), q(h.v1, beam, deck), q(h.v1, beam, open), q(h.v0, beam, open), color)
      mesh.quad(q(h.v0, beam, deck), q(h.v1, beam, deck), q(h.v1, back, deck), q(h.v0, back, deck), 0x85888a, 1)
      mesh.quad(q(h.v0, ...lip), q(h.v1, ...lip), q(h.v1, back, lip[1]), q(h.v0, back, lip[1]), 0x5d5650, KIND.glow); mesh.quad(q(h.v0, back, floor), q(h.v1, back, floor), q(h.v1, back, lip[1]), q(h.v0, back, lip[1]), 0x55483f, KIND.glow)
      for (const [v, s] of [[h.v0, 1], [h.v1, -1]]) {
        const e = v + w * s, slope = [near, lip[1] + 0.05], crown = [brow[0] - 0.15, open]
        for (const x of [v, e]) {
          const inner = x === e ? 0x74695e : color, kind = x === e ? KIND.glow : 0
          mesh.quad(q(x, near, floor), q(x, back, floor), q(x, back, lip[1]), q(x, near, lip[1]), inner, kind); mesh.quad(q(x, near, lip[1]), q(x, beam, lip[1]), q(x, beam, open), q(x, crown[0], open), color)
          mesh.quad(q(x, near, lip[1]), q(x, crown[0], open), q(x, ...slope), q(x, near, lip[1]), color)
        }
        mesh.quad(q(v, beam, lip[1]), q(v, back, lip[1]), q(v, back, deck), q(v, beam, deck), color)
        mesh.quad(q(v, near, floor), q(e, near, floor), q(e, near, slope[1]), q(v, near, slope[1]), color); mesh.quad(q(v, ...slope), q(e, ...slope), q(e, ...crown), q(v, ...crown), color); mesh.quad(q(v, ...crown), q(e, ...crown), q(e, beam, open), q(v, beam, open), color)
      }
      // 上の縁の手すり。
      mesh.beam(q(h.v0, brow[0] + 0.13, open + 0.31), q(h.v1, brow[0] + 0.13, open + 0.31), 0.05, 0xc9cac6, 5); for (let k = 0; k < 4; k++) { const v = h.v0 + w / 2 + (h.v1 - h.v0 - w) * k / 3; mesh.beam(q(v, brow[0] + 0.13, open), q(v, brow[0] + 0.13, open + 0.31), 0.04, 0xc9cac6, 5) }
    }
  }

  // メイン2階の中央の、ガラス張りの部屋の階。面は shell にあるので、ここは両脇の壁、柱、天井の明かりと梁。
  {
    const at = (x, r, z) => p3(place(model, 'main', x, r), z), [x0, x1] = layout.boxes, o = d.tier2_box_edge_setback, h = d.tier2_box_bottom_height, rear = rowOffset(tiers[2], BOX_ROWS) - tiers[2].depth / 2, sill = rowZ(tiers[2], BOX_ROWS) + 0.1
    const lip = d.tier2_front_edge_setback, base = d.tier2_band_bottom_height, top = d.tier2_band_top_height, bay = 3.35, deep = 32, high = rowZ(tiers[2], 14)
    const span = (from, step, fn) => { for (let x = x0 + from; x < x1; x += step) fn(x) }
    // 弧に沿って端から端まで続く物は、柱の間ごとに分けて置く。
    const long = (r, z, fn) => span(0, bay, x => fn(at(x, r, z), at(Math.min(x + bay, x1), r, z)))
    for (const x of [x0, x1]) { const s = Math.sign(x), q = (dx, r, z) => at(x + s * dx, r, z)
      // 外へ広がる斜めの壁と、天井の段差をふさぐ面。
      mesh.quad(q(4.6, lip + 0.3, top), q(0, o + 1.5, top), q(0, o + 2.8, h + 3.95), q(4.4, lip + 0.9, top + 0.55), 0x9b9b95, 1)
      mesh.quad(q(4.4, lip + 0.9, top + 0.55), q(0, o + 2.8, h + 3.95), q(0, rear, sill), q(0.5, rear, sill), 0xa2a39d, 1)
      mesh.quad(q(0, lip, base), q(0, o, h), q(0, o, h + 0.4), q(0, lip, top), 0x9b9b95, 1); mesh.quad(q(0, lip, top), q(0, o, h + 0.4), q(0, o + 1.5, top), q(4.6, lip + 0.3, top), 0xa2a39d, 1)
      mesh.quad(q(0, o + 2.6, h + 2.1), q(0, rear, h + 2.1), q(0, rear, sill), q(0, o + 2.8, h + 3.95), 0x5a5b57, 1)
      mesh.quad(q(0, lip, base), q(0, o + 2.2, h), q(0, o + 2.2, h + 0.9), q(0, lip + 2, base + 0.6), 0x6d6e6a, 1); mesh.quad(q(0, o + 2.2, h + 0.9), q(0, deep, h + 0.9), q(0, deep, high), q(0, o + 2.2, 13.8), 0x5a5b57, 1) }
    span(0, bay, x => mesh.beam(at(x, o + 2.5, h + 2.1), at(x, o + 2.5, h + 3.5), 0.09, 0xbfc3c2, 5))
    span(0, 2 * bay, x => mesh.beam(at(x, o + 1.45, h + 0.6), at(x, o + 2.35, h + 1.85), 0.12, 0xa8acab, 5))
    // 前の縁に沿った板の、明かりと四角い格子。後ろの天井の梁。明かりの間隔は、窓の柱と同じとみなした。
    const flat = (x, r, w, l, color, kind, uv) => mesh.quad(at(x - w, r, h - 0.01), at(x + w, r, h - 0.01), at(x + w, r + l, h - 0.01), at(x - w, r + l, h - 0.01), color, kind, uv)
    span(bay / 2, bay, x => flat(x, o + 1.3, 0.09, 0.18, 0xffe2b4, 19, [0, 9, 1, 9, 1, 9, 0, 9])); span(bay, 2 * bay, x => { flat(x - 0.05, o + 0.75, 0.8, 0.42, 0x4a473f, 15); flat(x - 0.05, o + 1.25, 0.8, 0.42, 0x4a473f, 15) })
    span(0, bay, x => mesh.beam(at(x, o + 2.2, h + 0.72), at(x, deep, h + 0.72), 0.16, 0x7b6f5e, 5, 0.34)); for (const r of [3.6, 6, 8.6]) long(o + r, h + 0.6, (p, q) => mesh.beam(p, q, 0.3, 0x8a7d69, 5, 0.42))
    long(rear, sill, (p, q) => rail(p, q, 0.95, 2))
  }

  // 2階の後ろの柱（赤・白・紺のくり返し）と、その台。柱は台の上から、低い天井の裏まで、ピッチの側へ傾いて上がる。
  {
    const up = tiers[2], { edge, low: brim, bend, top } = loft(model), foot = rowOffset(up, PILLAR.row), floor2 = rowZ(up, PILLAR.row + 1), slope = (top - brim) / (bend - edge)
    const high = (brim + slope * (foot + PILLAR.lean * floor2 - edge)) / (1 + slope * PILLAR.lean) + 0.1   // 傾いた柱が、斜めの天井に届く高さ
    for (const side of sides) for (const { k, v } of pillars(model, side)) {
      const q = (x, o, z) => p3(place(model, side, x, o), z), m = metres(model, side, foot), wide = PILLAR.clear / 2 / m, way = layout.aisle_width / 2 / m, list = stairs(model, 2, side)
      // 台は、階段にはかからない。
      const v0 = Math.max(v - wide, ...list.filter(a => a < v).map(a => a + way)), v1 = Math.min(v + wide, ...list.filter(a => a > v).map(a => a - way)), near = foot - up.depth / 2, far = foot + up.depth / 2, low = rowZ(up, PILLAR.row)
      mesh.quad(q(v0, near, low), q(v1, near, low), q(v1, near, floor2), q(v0, near, floor2), 0x9a9b95, 1); mesh.quad(q(v0, near, floor2), q(v1, near, floor2), q(v1, far, floor2), q(v0, far, floor2), 0x8d8f8a, 1)
      for (const x of [v0, v1]) mesh.quad(q(x, near, low), q(x, far, low), q(x, far, floor2), q(x, near, floor2), 0x9a9b95, 1)
      mesh.tube(q(v, foot, floor2), q(v, foot - PILLAR.lean * (high - floor2), high), PILLAR.radius, [0x9d3038, 0xc9cdcd, 0x26375f][pillarTone(side, k)], KIND.pillar, 14)
    }
    for (const side of sides) for (let k = 0; k < 21; k++) {
      const n = k - 10, end = side in model.ends, m = metres(model, side, edge), panel = bays(model, side, n)
      if (end ? Math.abs(n) < 2 || Math.abs(n) > 4 : side === 'back' ? n > 5 || n < -3 : Math.abs(n) > 6) continue
      const color = end ? (n < 0 ? [0x3f4247, 0x2f7fc4, 0x2f7fc4] : [0x3f4247, 0xdfe2e4, 0xe4e6e2])[Math.abs(n) - 2] : side === 'back' ? { 0: 0x25272b, 1: 0x9c2436, '-1': 0x9c2436, '-2': 0x1d1e21 }[n] ?? 0xd9dbd8 : 0xdcdedb
      const sign = end || side === 'back' && n < 2, w = (side === 'back' && !n ? 4.6 : end ? 4.1 : 4.35) / m, [z0, z1] = side === 'main' ? [brim + 1.25, brim + 2.2] : [brim + 0.08, brim + (side === 'back' && !n ? 3.6 : 2.1)], deep = side === 'main' ? 0.5 : 0.8
      const q = (x, h, out) => p3(place(model, side, x, edge - out), h), x0 = panel - w, x1 = panel + w
      mesh.quad(q(x0, z0, deep), q(x1, z0, deep), q(x1, z1, deep), q(x0, z1, deep), color, sign ? KIND.sign : 0, [k * 16, 0, k * 16 + 8.2, 0, k * 16 + 8.2, 1, k * 16, 1])
      mesh.quad(q(x0, z1, deep), q(x1, z1, deep), q(x1, z1, 0), q(x0, z1, 0), 0xb0b2ae); mesh.quad(q(x0, z0, deep), q(x1, z0, deep), q(x1, z0, 0), q(x0, z0, 0), 0x8b8d89)
      for (const x of [x0, x1]) mesh.quad(q(x, z0, deep), q(x, z0, 0), q(x, z1, 0), q(x, z1, deep), 0x6f7272)
    }
    // メインの後ろの白い壁に沿う、赤い太い管。
    for (let k = -6; k < 6; k++) { const q = (n, z) => p3(place(model, 'main', bays(model, 'main', n), edge - 0.6), z); mesh.beam(q(k, brim + 0.65), q(k + 1, brim + 0.65), 0.35, 0x8e2f33); mesh.beam(q(k, brim + 0.35), q(k + 1, brim + 0.35), 0.12, 0xdadcd8) }
  }
  return { stand: mesh.geometry(), seats: seats.geometry(), net: net.geometry(), cuts }
}

export function buildRoof(model) {
  const { d, layout: { lamps: { setback, spacing, centre, pitch, speaker: [deep, high, low] } } } = model, mesh = new Mesher(), fine = new Mesher(), lamps = [], steel = 0x6e6862
  const inner = d.roof_inner_edge_setback, front = d.roof_frame_setback, upEnd = roofStation(model, 'back', 0).end, back = upEnd + 0.3, knee = front + 4
  const grid = []   // 放射方向の線。柱の間隔の半分（約 5.2 m）おきで、main は柱の線。
  for (const side of sides) {
    const list = []
    // 四隅では、前が折れ目の1点に集まり、後ろだけが扇のように開く。太い管は、前にも幅がある所だけに通す。
    for (let k = -30; k <= 30; k++) { const v = bays(model, side, k / 2); if (!beyond(model, side, v, upEnd, 3)) list.push([v, k % 2 !== 0 && !beyond(model.roof, side, v, front, 2.5)]) }
    if (side === 'back' || side === 'south') list.reverse()
    for (const [v, main] of list) grid.push({ ...roofStation(model, side, v), main })
    // 四隅の折れ目
    grid.push(roofStation(model, side, side === 'north' || side === 'main' ? 999 : -999))
  }
  const angle = p => Math.atan2(p.y, p.x), p3 = (p, z) => [p.x, p.y, z], mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)
  const frame = p => roofFrameZ(model, angle(p)), top = p => roofEdgeZ(model, angle(p))
  // 下の骨組みは、照明の所がいちばん低く、4 m 奥で 1.9 m 上がり、そこから後ろの壁へ下がる。板は縁から後ろへ下がり、骨組みの約 2 m 上を通る。
  const rise = o => o < knee ? 1.9 * (o - front) / 4 : 1.9 - 0.125 * (o - knee), under = (s, o) => { const p = s.at(o); return p3(p, frame(p) + rise(o)) }
  const over = (s, o, drop = 0) => { const p = s.at(o), z = top(p) - drop; return p3(p, o < knee ? z + (1.9 + 2.1 - d.roof_frame_drop) * (o - inner) / (knee - inner) : z - d.roof_frame_drop + rise(o) + 2.1) }
  grid.forEach((s, i) => {
    const n = grid[(i + 1) % grid.length], e0 = s.at(inner), e1 = n.at(inner), { main } = s
    const apart = o => { const a = s.at(o), b = n.at(o); return Math.hypot(a.x - b.x, a.y - b.y) }, open = apart(inner) > 0.3
    if (!open && apart(back) < 0.3) return
    // 空を切る縁（日を受けて白く光る薄い板）と、その下の骨組みの帯。
    const rim = 0.32, low = d.roof_front_truss_height, out0 = s.at(inner + 0.6), out1 = n.at(inner + 0.6), t0 = p3(e0, top(e0) - rim), t1 = p3(e1, top(e1) - rim), b0 = p3(e0, top(e0) - low), b1 = p3(e1, top(e1) - low)
    if (open) {
      mesh.quad(t0, t1, p3(e1, top(e1)), p3(e0, top(e0)), 0xa3a19e)
      mesh.quad(t0, t1, p3(out1, top(e1) - rim), p3(out0, top(e0) - rim), 0x9a9a98)
      mesh.beam(b0, b1, 0.16, 0x8f8f8d, 5)
      for (let j = 0; j < 4; j++) {
        const m = mix(t0, t1, (j + 0.5) / 4)
        mesh.beam(mix(b0, b1, j / 4), m, 0.055, 0x4d4d4a, 5); mesh.beam(m, mix(b0, b1, (j + 1) / 4), 0.055, 0x4d4d4a, 5)
      }
    }
    if (open) for (const w of [0.07, 0.29]) main ? mesh.beam(mix(b0, b1, 0.18), mix(t0, t1, w), 0.08, 0xa3a3a0, 5) : mesh.beam(mix(b0, b1, 0.82), mix(t0, t1, 1 - w), 0.08, 0xa3a3a0, 5)
    // 帯の後ろから、照明の所までをふさぐ、横縞の暗い面。下から見上げても空は透けない。その奥で上がる所は、茶色い網のような面。
    const lift = p => [p[0], p[1], p[2] + 0.35], f0 = under(s, front), f1 = under(n, front), long = Math.hypot(f0[0] - f1[0], f0[1] - f1[1])
    mesh.quad(p3(out0, top(e0) - rim), p3(out1, top(e1) - rim), lift(f1), lift(f0), 0x6a665f, 15, [i, 0, i + 1, 0, i + 1, 1, i, 1])
    mesh.quad(f0, f1, under(n, knee), under(s, knee), 0x62564b, 36, [i * 5.2, 0, i * 5.2 + long, 0, i * 5.2 + long, 4.4, i * 5.2, 4.4])
    // 屋根の板（下から見える裏の面）。u は柱の線で 0、その中ほどで 1。v は離れ。
    const cut = [inner, front, knee, 31, back], [us, un] = [s, n].map(e => e.main ? 0 : 1)
    for (let k = 0; k < 4; k++) mesh.quad(over(s, cut[k]), over(n, cut[k]), over(n, cut[k + 1]), over(s, cut[k + 1]), 0x9b9088, 11, [us, cut[k], un, cut[k], un, cut[k + 1], us, cut[k + 1]])
    // 白い壁の上から屋根の板までをふさぐ、暗い面。
    { const a = s.at(upEnd), b = n.at(upEnd); mesh.quad(p3(a, frame(a) - 1.2), p3(b, frame(b) - 1.2), over(n, back), over(s, back), 0x3a3734) }
    // 縁に沿う桁。下の段と、半分ずれた板のすぐ下の段。
    for (let o = knee; o < back; o += 3) { mesh.beam(under(s, o), under(n, o), 0.13, 0x7a736b, 5); fine.quad(under(s, o), under(n, o), over(n, o), over(s, o), steel, 38, [i * 3.5, 0, i * 3.5 + long / 1.5, 0, i * 3.5 + long / 1.5, 1, i * 3.5, 1]); if (o + 1.5 < back) mesh.beam(over(s, o + 1.5, 0.1), over(n, o + 1.5, 0.1), 0.13, 0x5a534d, 5) }
    // 放射方向の梁。上の棒は板のすぐ下、斜めの細い材が桁へ下りる。
    for (const k of us === un ? [0.5] : [0.6, 1]) { const e = us ? 1 - k : k, at = (f, o, drop) => mix(f(s, o, drop), f(n, o, drop), e)
      if (e < 1) mesh.beam(at(over, front, 0.12), at(over, back, 0.12), 0.14, 0x4a443f, 5)
      if (e < 1) for (const [o0, o1] of [[knee, 31], [31, back]]) fine.quad(at(under, o0), at(under, o1), at(over, o1), at(over, o0), steel, 38, [o0 / 1.5, 0, o1 / 1.5, 0, o1 / 1.5, 1, o0 / 1.5, 1]) }
    if (open) { mesh.beam(f0, f1, 0.2, steel, 5); mesh.beam(b0, f0, 0.14, steel, 5); mesh.beam(b0, f1, 0.08, steel, 5); mesh.beam(f0, over(s, front), 0.1, steel, 5) }
    fine.quad(f0, under(s, knee), over(s, knee), over(s, front), steel, 25, [front, 0, knee, 0, knee, 2.1, front, 5])
    // 柱の線の太い管と、その間の斜めの材。上の箱へ、細い材が上がる。
    if (main) {
      const m = metres(model.roof, s.side, 30), pair = [-1.05, 1.05].map(x => roofStation(model, s.side, s.value + x / m))
      for (const e of pair) {
        for (const [o0, o1] of [[knee - 0.3, 31], [31, back]]) { mesh.tube(under(e, o0), under(e, o1), 0.21, 0x8b867c, 27); fine.quad(under(e, o0), under(e, o1), over(e, o1), over(e, o0), steel, 38, [o0 / 1.5, 0, o1 / 1.5, 0, o1 / 1.5, 1, o0 / 1.5, 1]) }
        mesh.beam(under(e, knee - 0.3), over(e, front + 0.6), 0.12, steel, 5)
      }
      for (let k = 0, o = knee; o + 3 < back; k++, o += 3) mesh.beam(under(pair[k % 2], o), under(pair[1 - k % 2], o + 3), 0.09, 0x857d73, 5)
    }
    // 照明の後ろの、点検用の通路。床は格子で、細い手すりと、白い吊り棒が付く。
    { const q = (o, drop, w) => { const p = w.at(o); return p3(p, top(p) - drop) }, u = i * 5.2
      fine.quad(q(setback + 0.5, 6.05, s), q(setback + 0.5, 6.05, n), q(setback + 1.7, 6.05, n), q(setback + 1.7, 6.05, s), 0x6f6a63, 26, [u, 0, u + long, 0, u + long, 1.2, u, 1.2])
      fine.quad(q(setback + 0.5, 6.05, s), q(setback + 0.5, 6.05, n), q(setback + 0.5, 4.2, n), q(setback + 0.5, 4.2, s), 0x6f6a63, 24, [u + 0.4, 0, u + 0.4 + long, 0, u + 0.4 + long, 1.85, u + 0.4, 1.85]) }
    const g0 = s.at(front + 1.6), g1 = n.at(front + 1.6)
    if (open) for (const h of [0.15, 1.05]) mesh.beam(p3(g0, frame(g0) + h), p3(g1, frame(g1) + h), 0.036, 0x6e6862, 5)
    mesh.beam(p3(g0, frame(g0) - 0.1), p3(g0, frame(g0) + 1.1), 0.05, 0xd8d6d0, 5)
  })
  // 照明。骨組みの前の縁に、直径 0.8 m の丸い灯具が6個ずつ2段（四隅の近くは3段）で1群。後ろに横の管が4本通る。lamps の形は web/src/detail/lamps.js。
  const at = (side, v, offset, drop) => { const p = place(model.roof, side, v, offset); return p3(p, top(p) - drop) }
  const between = []
  for (const [id, [side, v, rows]] of lampGroups(model).entries()) {
    const m = metres(model.roof, side, setback)
    for (const drop of rows) for (let k = 0; k < 6; k++) lamps.push({ at: at(side, v + (k - 2.5) * spacing / m, setback, drop), turn: k - 2.5, group: id, steady: rows.length === 3, upper: drop !== rows.at(-1) })
    { const q = (x, drop) => at(side, v + x / m, setback + 0.35, drop), low = rows.at(-1) - 0.3; fine.quad(q(-3.6, low), q(3.6, low), q(3.6, 3.6), q(-3.6, 3.6), 0x4a423a, 39, [0, 0, 7.2, 0, 7.2, low - 3.6, 0, low - 3.6]) }
    for (const drop of [3.7, 4.4, 5.2, 6]) mesh.beam(at(side, v - 3.8 / m, setback + 0.5, drop), at(side, v + 3.8 / m, setback + 0.5, drop), 0.08, 0x9d9890, 5)
    {
      const low=rows.at(-1)
      const q=(x,d,z)=>at(side,v+x/m,setback+d,low-z)
      const strap=(a,b,c,d)=>fine.quad(a,b,c,d,0x656667,39,[0,0,1,0,1,1,0,1])
      strap(q(-3.41,.12,.286),q(3.41,.12,.286),q(3.41,.12,.384),q(-3.41,.12,.384))
      for(const f of [-1,1]){
        const h=f*2.28
        strap(q(h-.049,.12,.29),q(h+.049,.12,.29),q(h+.049,.48,1.22),q(h-.049,.48,1.22))
        strap(q(h,.12,.29),q(h,.47,.29),q(h,.47,1.22),q(h,.41,1.22))
      }
      for(let j=0;j<6;j++){
        const x=(j-2.5)*spacing
        strap(q(x-.057,0,.07),q(x+.057,0,.07),q(x+.057,.13,.354),q(x-.057,.13,.354))
      }
    }
    const next = Math.round((v - centre) / pitch) + 0.5
    if (!(side in model.ends)) { if (next < 8) between.push([side, centre + pitch * next, (Math.abs(next) - 0.5) % 2 === 1]) }
  }
  for (const side of ['north', 'south']) for (let k = -7; k < 7; k++) between.push([side, bays(model, side, (k + 0.5) * 0.955), Math.abs(k + 0.5) % 2 === 1.5])
  // 向かい側から見たときの、照明の後ろの管、箱、組み柱。骨組みをふさぐ面の手前に描き、近くでは描かない。
  const slope = (drop, lift = 0.12) => front - 2.2 * (d.roof_frame_drop - 0.35 - drop) / (d.roof_frame_drop - 0.67) - lift
  const far = (side, v, half, h0, h1, kind) => { const m = metres(model.roof, side, setback), q = (x, h) => at(side, v + x / m, slope(h0), h); fine.quad(q(-half, h1), q(half, h1), q(half, h0), q(-half, h0), 0x9d9890, kind, [-half, h1, half, h1, half, h0, -half, h0]) }
  for (const [side, v] of lampGroups(model)) far(side, v, 3.9, 3, 5.25, 28)
  for (const side of ['north', 'south']) for (let k = -6; k <= 6; k++) far(side, bays(model, side, k * 0.955), 3.9, 3, 5.25, 28)
  for (const [side, v, speaker] of between) far(side, v, speaker ? 0.75 : 0.95, speaker ? 2.9 : 1.4, 5.25, speaker ? 29 : 30)
  // 群れの間に、スピーカーの箱と、斜めの組み柱が、1つおきに下がる。
  for (const [side, v, speaker] of between) {
    const m = metres(model.roof, side, setback), q = (x, o, drop) => at(side, v + x / m, setback + o, drop)
    if (speaker) {
      // 上は平らな板、下は底の明るい箱。1つの枠に縦に並ぶ。
      const o = deep - setback, mid = (high + low) / 2, c = q(0, o, 0), e = q(1, o, 0), g = q(0, o + 1, 0), f = [e[0] - c[0], e[1] - c[1]], r = [g[0] - c[0], g[1] - c[1]], half = (low - high) / 4
      mesh.box([c[0], c[1], c[2] - high - half], [f[0] * 0.55, f[1] * 0.55, 0], [r[0] * 0.1, r[1] * 0.1, -0.04], [r[0] * 0.25, r[1] * 0.25, half * 0.75], 0x9d9689, 27)
      mesh.box([c[0], c[1], c[2] - mid - half], [f[0] * 0.55, f[1] * 0.55, 0], [r[0] * 0.5, r[1] * 0.5, -0.2], [r[0] * 0.2, r[1] * 0.2, half * 0.55], 0xc4baa6, 27)
      for (const x of [-0.85, 0.85]) mesh.beam(q(x, o - 0.2, high - 0.4), q(x, o + 0.4, low), 0.1, 0x7b766f, 5)
    } else {
      for (const x of [-0.9, 0.9]) mesh.beam(q(x, 0.6, 2), q(x, 0.6, 6), 0.1, 0x7b766f, 5)
      for (const [h0, h1] of [[2, 4], [4, 6]]) mesh.beam(q(-0.9, 0.6, h0), q(0.9, 0.6, h1), 0.07, 0x7b766f, 5), mesh.beam(q(0.9, 0.6, h0), q(-0.9, 0.6, h1), 0.07, 0x7b766f, 5)
    }
  }
  return { roof: mesh.geometry(), fine: fine.geometry(), lamps }
}

// グラウンドの上の物。看板、ベンチ、ゴール、大型ビジョンの台。glass は、ベンチの透ける覆い。
export function buildFurniture(model) {
  const mesh = new Mesher(), glass = new Mesher(), fences = new Mesher()
  // LED の看板。表（ピッチ側）は光る面、裏は支えの付いた枠。
  const board = (p, q, color, u0) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dir = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], out = [dir[1], -dir[0]], n = Math.round(l / 1.6), h = 0.95
    const at = (t, o, z) => [p[0] + dir[0] * t + out[0] * o, p[1] + dir[1] * t + out[1] * o, z]
    mesh.quad(at(0, 0, 0.05), at(l, 0, 0.05), at(l, 0, h), at(0, 0, h), color, 7, [u0, 0, u0 + l, 0, u0 + l, 1, u0, 1])
    mesh.quad(at(0, 0.09, 0.05), at(l, 0.09, 0.05), at(l, 0.09, h), at(0, 0.09, h), 0x8f9294, 12, [0, 0, l, 0, l, 1, 0, 1])
    mesh.quad(at(0, 0, h), at(l, 0, h), at(l, 0.09, h), at(0, 0.09, h), 0x9b9e9f)
    for (let i = 0; i <= n; i++) mesh.beam(at(l * i / n, 0.1, h * 0.92), at(l * i / n, 0.62, 0.03), 0.06, 0xc9cccc, 37)
  }
  // ふだんのリーグ戦の並び。バック側はトラックの外の縁、ゴール裏はカーブの内側で、メイン側の端は撮影の人のために空いている。
  board([54, 48.5], [-51, 48.5], 0x1a3f9e, 0); board([-64.7, 43], [-64.7, -16], 0x1a3f9e, 116); board([64.7, -18], [64.7, 43], 0x1a3f9e, 191.4)
  // メイン側のベンチ（透明な覆いの下に青い椅子）と、低い看板。
  for (const [a, b] of [[9.5, 25.3], [-25.8, -10.3], [-6.4, -3]]) {
    const y = -46.8, n = Math.round((b - a) / 0.62)
    // 後ろから頭の上へ丸くかぶさる、透明な覆い。白い枠は 1.1 m おき、3.4 m ごとに太い。
    const arch = [[-0.95, 0.12], [-1, 0.95], [-0.88, 1.5], [-0.55, 1.88], [-0.05, 2.04], [0.5, 2]], ribs = Math.round((b - a) / 1.13)
    for (let k = 0; k + 1 < arch.length; k++) { const [o, h] = arch[k], [O, H] = arch[k + 1]; glass.quad([a, y + o, h], [b, y + o, h], [b, y + O, H], [a, y + O, H], 0xc9d6d2)
      for (let i = 0; i <= ribs; i++) { const v = a + (b - a) * i / ribs; mesh.beam([v, y + o, h], [v, y + O, H], i % 3 ? 0.035 : 0.075, 0xdfe2e2, 5) }
      if (k !== 1) mesh.beam([a, y + O, H], [b, y + O, H], 0.05, 0xdfe2e2, 5) }
    for (const v of [a, b]) for (let k = 0; k + 1 < arch.length; k++) glass.quad([v, y - 0.4, 0.3], [v, y + arch[k][0], arch[k][1]], [v, y + arch[k + 1][0], arch[k + 1][1]], [v, y - 0.4, 0.31], 0xc9d6d2)
    mesh.box([(a + b) / 2, y - 0.96, 0.2], [(b - a) / 2, 0, 0], [0, 0.03, 0], [0, 0, 0.1], 0xdfe2e2)
    mesh.box([(a + b) / 2, y - 0.2, 0.08], [(b - a) / 2, 0, 0], [0, 0.55, 0], [0, 0, 0.08], 0xd3d6d6)
    for (let i = 0; i < n; i++) { const v = a + (b - a) * (i + 0.5) / n; mesh.box([v, y - 0.5, 0.85], [0.21, 0, 0], [0, 0.05, 0], [0, 0.04, 0.4], 0x293a66); mesh.box([v, y - 0.25, 0.5], [0.21, 0, 0], [0, 0.22, 0], [0, 0, 0.05], 0x293a66) }
  }
  // 低い看板。両面に印刷した三角の柱で、メイン側のトラックの外と、北のカーブの上に置く（南のカーブには、2022年より後の写真では無い）。k は模様をずらす番号。
  const sign = ([x0, y0], [x1, y1], color, k) => {
    const l = Math.hypot(x1 - x0, y1 - y0), n = [(y1 - y0) / l * 0.25, (x0 - x1) / l * 0.25]
    for (const [s, p, q] of [[1, [x0, y0], [x1, y1]], [-1, [x1, y1], [x0, y0]]]) mesh.quad([p[0] + n[0] * s, p[1] + n[1] * s, 0.04], [q[0] + n[0] * s, q[1] + n[1] * s, 0.04], [q[0], q[1], 0.95], [p[0], p[1], 0.95], color, 22, [k * 10, 0, k * 10 + 9, 0, k * 10 + 9, 1, k * 10, 1])
  }
  const pale = 0xe6e7e4, navy = 0x23418f, yellow = 0xd8b93c
  sign([40.6, -49.6], [54.7, -49.6], pale, 0); sign([-55, -49.6], [-41, -49.6], pale, 1); sign([30.2, -49.4], [34.8, -49.4], 0x3f83c4, 2); sign([-37.4, -49.4], [-32.4, -49.4], 0xd9dbd8, 3)
  ;[[75.9, -13, 72.5, -9.7, pale], [76.6, -4, 72.6, -1.4, navy], [76.9, 5.1, 72, 4.7, yellow], [76.8, 13, 72.3, 13.7, pale], [77.2, 21.9, 72.5, 22.8, pale], [76.6, 31, 72.5, 32.2, pale], [82.4, -6.3, 81, -3.2, pale], [82.6, 2.5, 81.5, 5.8, pale], [82.6, 11.4, 81.9, 15.5, 0x9db7da], [82.5, 19.9, 81.9, 23.5, pale], [82.8, 29.5, 81.3, 32.5, pale]]
    .forEach(([a, b, c, e, color], k) => sign([a, b], [c, e], color, k + 4))
  for (const s of [-1, 1]) {
    mesh.quad([s * 53.8, 11.4, 0.03], [s * 53.5, 17.1, 0.03], [s * 56.6, 23.6, 0.03], [s * 56.9, 17.1, 0.03], 0x2b8f86, 43, [0, 0, 1, 0, 1, 1, 0, 1])
    mesh.quad([s * 53.6, -15, 0.03], [s * 53.5, -10.6, 0.03], [s * 55.6, -7.6, 0.03], [s * 55.9, -11.6, 0.03], 0xe3e3e0, 43, [0, 0, 1, 0, 1, 1, 0, 1])
    for (const [p, q] of [[[77.8, -30], [77.8, 31]], [[77.8, 31], [79.6, 38]]]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); fences.quad([s * p[0], p[1], 0], [s * q[0], q[1], 0], [s * q[0], q[1], 1.1], [s * p[0], p[1], 1.1], 0x5f7391, 42, [0, 0, l, 0, l, 1.1, 0, 1.1]) }
    // 撮影の人の荷物と三脚、テレビのカメラ
    for (let i = 0; i < 12; i++) { const h = k => { const v = Math.sin(i * 91.7 + k * 47.3 + s * 13.1) * 4375.5; return v - Math.floor(v) }, t = h(1), a = s * (65.6 - t * 8.4 + h(2) * 1.6), b = -15.5 - t * 24 - h(3) * 1.4, r = 0.13 + 0.14 * h(4)
      mesh.box([a, b, r * 0.8], [r * 1.4, 0, 0], [0, r, 0], [0, 0, r * 0.8], h(5) < 0.75 ? 0x1b1d21 : 0xb9bcbd) }
    for (const [a, b, h] of [[67.2, -17, 1.6], [58, -40.5, 1.5]]) { mesh.box([s * a, b, h], [0.32, 0, 0], [0, 0.16, 0], [0, 0, 0.17], 0x17181b); for (const [i, j] of [[-0.45, -0.3], [0.45, -0.3], [0, 0.5]]) mesh.beam([s * a + i, b + j, 0], [s * a, b, h - 0.15], 0.05, 0x25272b) }
  }
  mesh.box([67.8, -3.5, 0.5], [0.7, 0, 0], [0, 0.5, 0], [0, 0, 0.5], 0x25272b); mesh.beam([67.8, -3.5, 0.9], [67.8, -3.5, 1.9], 0.16, 0x25272b); mesh.beam([68.1, -1.6, 1.3], [67.3, -7.6, 3.8], 0.14, 0x33363a); mesh.box([67.3, -7.7, 3.6], [0.2, 0, 0], [0, 0.32, 0], [0, 0, 0.2], 0x17181b)
  goals(mesh)
  const flags = new Mesher(), low = model.tiers[1]
  for (const end of ['north', 'south']) for (let i = 0; i < 18; i++) {
    const h = k => { const t = Math.sin(i * 37.1 + k * 71.7 + (end === 'north' ? 3.3 : 0)) * 4375.5; return t - Math.floor(t) }, v = (h(1) + h(7) - 1) * 27, r = 1 + Math.floor(h(2) ** 1.7 * 14), p = place(model, end, v, rowOffset(low, r)), z = rowZ(low, r) + 1.7
    const q = place(model, end, v + 1, rowOffset(low, r)), l = Math.hypot(q.x - p.x, q.y - p.y), along = [(q.x - p.x) / l, (q.y - p.y) / l], front = [-along[1], along[0]].map(e => e * Math.sign(-along[1] * -p.x + along[0] * -p.y))
    const tone = h(6), colour = tone > 0.62 ? 0xdfe1df : end === 'south' ? 0xff0000 : tone > 0.5 ? 0xa3222c : 0x1b3f9e
    flag(flags, { from: [p.x, p.y, z], along, front, colour, id: 10 * (1 + i), h }, KIND.flag)
  }
  // 大型ビジョンの箱と、下のコンクリートの台。
  const screens = new Mesher()
  for (const end of ['north', 'south']) {
    const [a, b, c] = screenCorners(model, end), s = end === 'north' ? 1 : -1, X = a[0], deep = 1.6, frame = 0.45
    mesh.box([X + s * (deep / 2 + 0.12), 0, (a[2] + c[2]) / 2], [deep / 2, 0, 0], [0, b[1] + frame, 0], [0, 0, (a[2] - c[2]) / 2 + frame], 0x14171c)
    const up = model.tiers[2], row = rowOffset(up, 17) + up.depth / 2, base = model.ends[end].a + row, zb = rowZ(model.tiers[2], 17), high = c[2] - frame
    mesh.box([s * (base + 3), 0, (zb + high) / 2], [3, 0, 0], [0, 11.8, 0], [0, 0, (high - zb) / 2], 0xb9bab5, 1)
    const left = end === 'north' ? 1 : -1, y = v => left * (a[1] + (b[1] - a[1]) * v)
    screens.quad([X, y(0), c[2]], [X, y(1), c[2]], [X, y(1), a[2]], [X, y(0), a[2]], 0xffffff, 0, [0, 0, 1, 0, 1, 1, 0, 1])
  }
  return { furniture: mesh.geometry(), screens: screens.geometry(), glass: glass.geometry(), fences: fences.geometry(), flags: flags.geometry() }
}
