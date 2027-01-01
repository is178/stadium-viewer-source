import { along, columnFrame, columns, frontAt, lamps, latticeNodes, outward, rearAt, roof, walkAt, zig } from './roof.js'
import { ROWS, decks, rowLine, toDeck } from './geometry.js'
import { KIND } from '../../src/detail/mesh.js'
import { grille, rail } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const { size } = roof, TAU = 2 * Math.PI
const plain = (hex, light = 1.3) => [albedo(hex, light), KIND.plain], steel = (hex, light = 1.1) => [albedo(hex, light), KIND.steel]
export const looks = {
  roof_front_beam: [albedo(0xe6e6e2, 1.5), KIND.plain], roof_front_beam_sw: [albedo(0xe6e6e2, 1.5), KIND.plain], roof_front_beam_ne: [albedo(0xe6e6e2, 1.5), KIND.plain], roof_front_beam_under: plain(0x363832, 0.7), roof_front_walk: plain(0xc4c6c2, 1.5), roof_top_plates: plain(0xd6d8d4, 1.7), south_roof_skylight: plain(0xe4e8da, 1.7),
  roof_underside: plain(0x272520, 0.7), roof_underside_rise: plain(0x333128, 0.7), roof_underside_sky: plain(0x3a372e, 0.7), roof_underside_rise_sky: plain(0x474338, 0.7), roof_underside_seam: plain(0x343029, 0.7), 'south_roof_skylight_under': plain(0xc7cbc1, 0.9), roof_rear_zigzag: plain(0x5a5c52, 0.7), roof_rear_zigzag_more: plain(0x5a5c52, 0.7),
  roof_rear_face: plain(0x8a8e89, 0.9), roof_outer_edge: plain(0xe2e3e0, 1.3),
  south_screen: plain(0x15181c), south_screen_frame: steel(0x84878a, 1.2), south_screen_board: plain(0xf0f0ee, 1.6), south_screen_back: plain(0x9a9d9e, 1.1), south_screen_seam: steel(0x6e7172, 1.1),
  rear_column: plain(0xa9aaa5, 1.3), rear_column_more: plain(0xa9aaa5, 1.3), rear_column_lower: plain(0xa0a19c, 1.1)
}
const seam = albedo(0xaeb0ad, 1.1), white = albedo(0xeceeea, 1.2), bone = albedo(0x74756f, 0.75), arm = albedo(0x5e594d, 0.7), grey = albedo(0x9a9c9a, 1), dark = albedo(0x1c1e20, 0.9), lens = albedo(0x8d9396, 1), zinc = albedo(0xaeb3b4, 1.1)
const add = (p, v, k = 1) => p.map((c, i) => c + (v[i] ?? 0) * k), down = (p, h) => [p[0], p[1], p[2] - h], mix3 = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t)
const wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI
// 柱の上から、輪に沿って両どなりの頂点の向きと、ピッチ側。
const neighbours = i => [zig[(2 * i - 1 + zig.length) % zig.length].p, zig[2 * i + 1].p]
const inward = a => outward(a).map(v => -v)

function box(mesh, at, [ax, ay], [w, h, d], colour) {
  const side = [-ay, ax, 0], face = [ax, ay, 0]
  mesh.box(at, side.map(v => v * w / 2), [0, 0, h / 2], face.map(v => v * d / 2), colour, KIND.plain)
}

export const pieces = {
  rear_column_seam({ mesh }) {
    for (const c of columns) { const { out } = columnFrame(c), w = size.column_width / 2 + 0.006; for (const k of [-1, 1]) mesh.beam([c.top[0] + out[0] * w * k, c.top[1] + out[1] * w * k, size.rear_floor], [c.top[0] + out[0] * w * k, c.top[1] + out[1] * w * k, c.top[2] - size.column_neck], 0.025, seam, KIND.plain) }
  },
  roof_column_lamp({ mesh }) {
    for (const c of columns) {
      const { out } = columnFrame(c), n = out.map(v => -v), w = size.column_width / 2, at = [c.top[0] + n[0] * (w + 0.35), c.top[1] + n[1] * (w + 0.35), c.top[2] - 1.3]
      mesh.beam([c.top[0] + n[0] * w, c.top[1] + n[1] * w, at[2]], at, 0.08, white, KIND.plain)
      box(mesh, at, n, [0.45, 0.28, 0.4], white); mesh.quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [at[0] + n[0] * 0.215 - n[1] * i * 0.15, at[1] + n[1] * 0.215 + n[0] * i * 0.15, at[2] + j * 0.1]), dark, KIND.plain)
    }
  },
  column_branches({ mesh }) {
    const r = size.branch_radius, gap = r + 0.12
    columns.forEach((c, i) => { for (const q of neighbours(i)) mesh.pipes.add(down(c.top, gap), down(q, gap), r, arm) })
  },
  roof_underside_lattice({ mesh }) {
    const { thick, ring, thin } = size.lattice, n = columns.length, d = (p, r) => down(p, r + 0.12)
    const pipe = (p, q, r) => mesh.pipes.add(d(p, r), d(q, r), r, bone)
    for (let i = 0; i < n; i++) {
      const N = latticeNodes(i), next = latticeNodes((i + 1) % n), { C0, C1, A, S, T, RL, RR, Fs, Fc1 } = N
      for (const [p, q] of [[C0, RL], [RL, Fs], [C1, RR], [RR, Fs]]) pipe(p, q, thick)
      pipe(RR, next.RL, ring)
      for (const [p, q] of [[A, S], [S, T], [T, Fs], [T, RL], [T, RR], [S, RL], [S, RR], [S, C0], [S, C1], [Fc1, RR], [Fc1, next.RL]]) pipe(p, q, thin)
    }
  },


  rear_tie_rod({ mesh }) {
    const lines = Object.keys(decks).map(k => rowLine(ROWS.at(-1), k)), clear = Math.max(...lines.map(l => l.at)) + 0.1 + 0.5 + size.rod_radius, high = Math.max(...lines.map(l => l.floor)) + 1.2 + 0.1, sOf = p => toDeck(decks.main, { x: p[0], y: p[1] }).s
    const [cx, cy] = roof.centre
    zig.forEach((z, k) => {
      if (!(k % 2)) return
      const [ox, oy] = outward(z.a), tx = -oy, ty = ox, top = z.p, t = (top[2] - high) / (top[2] - 12), sTop = sOf(top)
      for (const way of [-1, 1]) {
        const end = [top[0] + ox * 1.5 + tx * way * 3.2, top[1] + oy * 1.5 + ty * way * 3.2, 12], need = sTop + (clear - sTop) / t
        for (let i = 0; i < 4; i++) { const miss = need - sOf(end); if (miss <= 0) break; const l = Math.hypot(end[0] - cx, end[1] - cy); end[0] += (end[0] - cx) / l * miss; end[1] += (end[1] - cy) / l * miss }
        mesh.pipes.add(top, end, size.rod_radius, grey)
      }
    })
  },
  // 梁の上の通路のピッチ側の手すり：細い縦の格子と上の棒。先の縁から 0.15 m 奥。柱と上の棒は、遠くで 1 画素より細くなって点線に見えないよう 0.12 m（写真では柱が細かく並ぶ帯）。
  roof_front_rail({ mesh, bars }) {
    const foot = roof.front.map((p, i) => { const a = Math.atan2(p[1] - roof.centre[1], p[0] - roof.centre[0]), [nx, ny] = outward(a); return [p[0] + nx * 0.15, p[1] + ny * 0.15, p[2] + size.beam_high] }), line = [...foot, foot[0]]
    grille(bars, line, [0, size.rail_high], { gap: 0.12, bar: 0.03, post: 2.4, width: 0.12 }, zinc)
    rail(mesh, line, size.rail_high, 0.12, zinc)
  },
  // 照明：灯の並ぶ線に沿う台の棒と、灯の箱（ピッチを向く）。台の棒から梁の上の面へ下りる脚。
  roof_lights({ mesh }) {
    for (const { line } of roof.lamps) for (let i = 1; i < line.length; i++) mesh.pipes.add(line[i - 1], line[i], 0.05, grey)
    for (const { at, aim, big } of lamps) {
      const d = aim.map((v, k) => v - at[k]), l = Math.hypot(...d), n = d.map(v => v / l), r = big ? 0.28 : 0.17, front = add(at, n, 0.18), back = add(at, n, -0.12)
      mesh.tube(back, front, r, dark, KIND.plain)
      const flatN = Math.hypot(n[0], n[1]), s1 = [-n[1] / flatN, n[0] / flatN, 0], s2 = [n[1] * s1[2] - n[2] * s1[1], n[2] * s1[0] - n[0] * s1[2], n[0] * s1[1] - n[1] * s1[0]]
      const rim = (c, k) => Array.from({ length: 8 }, (_, j) => { const t = (j + 0.5) / 8 * TAU; return c.map((v, m) => v + (s1[m] * Math.cos(t) + s2[m] * Math.sin(t)) * r * k) })
      for (const [c, colour] of [[add(front, n, 0.005), lens], [back, dark]]) { const p = rim(c, 0.98); for (const [i0, i1, i2, i3] of [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]]) mesh.quad(p[i0], p[i1], p[i2], p[i3], colour, KIND.plain) }
    }
    for (const { line } of roof.lamps) for (const p of along(line, Math.max(2, Math.round(line.length / 4)))) {
      const a = Math.atan2(p[1] - roof.centre[1], p[0] - roof.centre[0]), floor = frontAt(a)[2] + size.beam_high
      if (p[2] - floor > 0.05) mesh.pipes.add([p[0], p[1], floor + 0.02], p, 0.04, grey)
    }
  },
  roof_mast_north({ mesh }) { mast(mesh, roof.masts.roof_mast_north) },
  roof_mast_south({ mesh }) { mast(mesh, roof.masts.roof_mast_south) },
  // メインの梁の上の機械の箱と柱：メインの灯の長い列の両端の切れ目（南の機械の箱、北の白い箱）。位置は灯の線の切れ目から推した。
  roof_pole_main({ mesh }) {
    const main = roof.lamps.filter(l => l.line[0][1] < -40 && Math.abs(l.line[0][0]) < 50).map(l => l.line).sort((p, q) => p[0][0] - q[0][0])
    for (let i = 1; i < main.length; i++) {
      const p = mix3(main[i - 1].at(-1), main[i][0], 0.5), a = Math.atan2(p[1] - roof.centre[1], p[0] - roof.centre[0]), floor = frontAt(a)[2] + size.beam_high, n = outward(a)
      box(mesh, [p[0] + n[0] * 0.6, p[1] + n[1] * 0.6, floor + 0.6], inward(a), [1.2, 1.2, 1.0], white)
      mesh.pipes.add([p[0] + n[0] * 1.6, p[1] + n[1] * 1.6, floor], [p[0] + n[0] * 1.6, p[1] + n[1] * 1.6, floor + 3.2], 0.1, grey)
    }
  },
  roof_speakers({ mesh }) {
    columns.forEach((c, i) => {
      if (i % 2) return
      const { out } = columnFrame(c), n = out.map(v => -v), w = size.column_width / 2, at = [c.top[0] + n[0] * (w + 0.22), c.top[1] + n[1] * (w + 0.22), c.top[2] - 3.2]
      box(mesh, at, n, [0.62, 0.7, 0.4], white)
      for (const [i2, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const o = [at[0] + n[0] * 0.215 - n[1] * i2 * 0.15, at[1] + n[1] * 0.215 + n[0] * i2 * 0.15, at[2] + j * 0.17]; mesh.quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [o[0] - n[1] * u * 0.11, o[1] + n[0] * u * 0.11, o[2] + v * 0.11]), dark, KIND.plain) }
    })
  },
  // 時計の黒い板：光る面と黒い板の境の線から、バック側の外の縁まで。光る面の 3 cm 前。丸い時計の目盛り。
  south_screen_clock({ mesh }) {
    const [face, split] = roof.screen.south_screen?.face ?? []
    if (!split) return
    const [tl, , , bl] = face, [top, bottom] = split, f = p => [p[0] + 0.03, p[1], p[2]]
    mesh.quad(f(bottom), f(bl), f(tl), f(top), dark, KIND.plain)
    const c = mix3(mix3(top, tl, 0.5), mix3(bottom, bl, 0.5), 0.32), r = Math.abs(tl[1] - top[1]) * 0.36
    for (let k = 0; k < 12; k++) { const t = k / 12 * TAU, p = [c[0] + 0.05, c[1] + Math.cos(t) * r, c[2] + Math.sin(t) * r], q = [p[0], c[1] + Math.cos(t) * r * 0.8, c[2] + Math.sin(t) * r * 0.8]; mesh.beam(p, q, 0.06, white, KIND.plain) }
  }
}

// アンテナの柱：線（上の端から根もと）に沿う管と、上に3枚のアンテナの板。
function mast(mesh, runs) {
  const line = Object.values(runs ?? {})[0]?.[0]
  if (!line) return
  const [top, base] = line
  mesh.pipes.add(base, top, size.mast_radius, grey)
  for (let k = 0; k < 3; k++) { const t = k / 3 * TAU, d = [Math.cos(t), Math.sin(t)]; box(mesh, [top[0] + d[0] * 0.28, top[1] + d[1] * 0.28, top[2] - 0.75], d, [0.35, 1.3, 0.12], grey) }
}

export const kinds = ''
export const head = ''
