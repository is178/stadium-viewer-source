import { alongRing, cells, d, degreesFor, ring, rounds, rowFloor, rowRadius, stadium, steps, tiers } from './geometry.js'
import { KINDS } from './kinds.js'
import { alongMoat, at, besideMouths, facets, lastRow, moat, mouths, roofFrames, rowHeight, rowInnerEdge } from './shape.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { goals } from '../../src/detail/turf.js'

const { openings, shell } = stadium, flat = p => [p.x, p.y, p.z], mix = (a, b, k) => a + (b - a) * k
const middles = roofFrames.map((b, i) => (b + (roofFrames[i + 1] ?? roofFrames[0] + 360)) / 2)
const metal = 0xb9bfc1, column = 0xb2aea6

// 縦の通路は、1列に2段。列の床の後ろ半分に、段差の半分の高さの段を足す。
function halfSteps(mesh, colour) {
  for (const n of [1, 2, 3]) for (let row = 1; row < tiers[n].rows; row++) for (const { b, kind, ...cell } of cells(n, row)) {
    if (kind !== 'aisle' || !b.rows.some(([first, last]) => row >= first && row < last)) continue
    const { depth, riser } = steps(b), r = rowRadius(b, row), z = rowFloor(b, row), top = z + riser / 2
    for (const [from, to] of besideMouths(n, row, cell.from, cell.to)) {
      const [u, v] = [alongRing(from), alongRing(to)]
      mesh.quad(flat(at(from, r, z)), flat(at(to, r, z)), flat(at(to, r, top)), flat(at(from, r, top)), colour, KINDS.aisle, [u, 0, v, 0, v, 1, u, 1])
      mesh.quad(flat(at(from, r, top)), flat(at(to, r, top)), flat(at(to, r + depth / 2, top)), flat(at(from, r + depth / 2, top)), colour, KINDS.aisle, [u, 0, v, 0, v, 1, u, 1])
    }
  }
}

function rail(mesh, from, to, r, z, thick = 0.055, colour = 0x74797a) {
  const list = facets(from, to)
  for (let i = 1; i < list.length; i++) mesh.beam(flat(at(list[i - 1], r, z)), flat(at(list[i], r, z)), thick, colour, KIND.steel)
}
function posts(mesh, from, to, r, z0, z1, gap, wide = 0.05) {
  const n = Math.max(1, Math.round((alongRing(to) - alongRing(from)) * r / 80 / gap))
  for (let i = 0; i < n; i++) { const b = mix(from, to, (i + 0.5) / n); mesh.beam(flat(at(b, r, z0)), flat(at(b, r, z1)), wide, 0x70787a, KIND.steel) }
}
function rails(mesh) {
  const front2 = tiers[2].r - d.tier2_front + 0.1, front3 = tiers[3].r - d.tier3_front + 0.1
  rail(mesh, 0, 360, front2, d.tier2_wall_top + 0.2, 0.06,0x44494a); posts(mesh, 0, 360, front2, d.tier2_wall_top, d.tier2_wall_top + 0.2, 2.1)
  rail(mesh, 0, 360, front3, d.tier3_band_top + 0.22, 0.06,0x565b5c); posts(mesh, 0, 360, front3, d.tier3_band_top, d.tier3_band_top + 0.22, 2.1)
  // 1層の前の壁の上
  for (const b of rounds[1]) {
    const first = b.rows[0][0], r = rowRadius(b, first) - tiers[1].depth / 2 - 0.22, top = rowFloor(b, first) + d.tier1_wall_top - d.tier1_floor, own = cells(1, first).filter(c => c.b === b && c.kind !== 'gap'), [from, to] = [own[0].from, own.at(-1).to]
    if (r > rowInnerEdge(1, 1) + 3) continue
    rail(mesh, from, to, r, top + 0.22, 0.05); posts(mesh, from, to, r, top, top + 0.22, 2.4)
  }
  // 1層の後ろの、車いすの席の前の手すり
  const back = rowInnerEdge(1, 25) + 0.12
  for (const { kind, from, to } of cells(1, 24)) if (kind === 'seat') { rail(mesh, from, to, back, shell.wall1 + 0.25, 0.055, 0x9b9a94); for (const up of [0.17, 0.11, 0.03]) rail(mesh, from, to, back, shell.wall1 + up, 0.022, 0x9b9a94); posts(mesh, from, to, back, shell.wall1, shell.wall1 + 0.24, 1.9) }
  // 2層の車いすの席とカメラの台の前
  for (const { tier, at: [from, to], rows: [first], floor } of openings.decks) { const b = rounds[tier].find(o => o.span[0] <= from && o.span[1] >= from), r = rowRadius(b, first) - steps(b).depth / 2 + 0.05; for (const up of [0.5, 0.72, 0.95]) rail(mesh, from, to, r, floor + up, up > 0.9 ? 0.05 : 0.03); posts(mesh, from, to, r, floor + 0.2, floor + 0.95, 1.5) }
}

// 通路の柱は、屋根の骨組みの列の真ん中に立つ。
function columns(mesh) {
  const post = (b, r, half, deep, z0, z1) => {
    const h = degreesFor(half, b, r), corner = (a, r2, z) => flat(at(a, r2, z))
    for (const [a0, r0, a1, r1] of [[b - h, r, b + h, r], [b - h, r + deep, b - h, r], [b + h, r, b + h, r + deep]]) mesh.quad(corner(a0, r0, z0), corner(a1, r1, z0), corner(a1, r1, z1), corner(a0, r0, z1), column, KIND.concrete, [0, 0, half * 2, 0, half * 2, 1, 0, 1])
  }
  for (const b of middles) { post(b, 84.6, 0.62, 0.9, d.tier1_rear_floor, shell.ceiling1); post(b, 95.4, 0.62, 0.9, shell.floor2 - 0.6, shell.ceiling2) }
}

// 光る板。wide と tall は大きさ（m）、z は下の端、power は明るさ。
function glowing(mesh, bearing, r, z, wide, tall, colour, power) {
  const h = degreesFor(wide / 2, bearing, r)
  mesh.quad(flat(at(bearing - h, r, z)), flat(at(bearing + h, r, z)), flat(at(bearing + h, r, z + tall)), flat(at(bearing - h, r, z + tall)), colour, KINDS.glowing, [power, 0, power, 0, power, 1, power, 1])
}
// 2層と3層の出入口の上の、緑の小さな明かり。返すのは、にじみを描く場所。
function exitLights(mesh) {
  return mouths.map(({ middle, back, lintel }) => { glowing(mesh, middle, back - 0.03, lintel + 0.06, 0.4, 0.2, 0x9fe8c0, 1); return flat(at(middle, back - 0.05, lintel + 0.16)) })
}
// 入場口の天井の、細長い明かり。
function gateLights(mesh) {
  for (const { at: [from, to], row, beam, lamps: [depth, places] = [0, []] } of openings.gates) for (const k of places) glowing(mesh, mix(from, to, k), rowInnerEdge(1, row) + depth, rowHeight(1, row) + 0.75 - beam - 0.5, 1.3, 0.16, 0xf4f1e6, 2.5)
}
function gateSigns(mesh, colour) {
  const named = openings.gates.filter(g => g.sign)
  named.forEach(({ at: [from, to], row, beam }, i) => {
    const middle = (from + to) / 2, r = rowInnerEdge(1, row) - 0.08, top = rowHeight(1, row) + 0.75, h = degreesFor(1.55, middle, r), z = top - beam / 2 - 0.05, tall = 0.47
    // 字は、ピッチから見て左から右へ並ぶ。
    mesh.quad(flat(at(middle - h, r, z - tall)), flat(at(middle + h, r, z - tall)), flat(at(middle + h, r, z + tall)), flat(at(middle - h, r, z + tall)), colour, KINDS.gateSign, [i, 0, i + 1, 0, i + 1, 1, i, 1])
  })
}
// 北の大型ビジョンの、メイン側の枠に付く時計。横は2つの文字盤の真ん中から、縦は画面の下の端から（m）。
function clock(mesh) {
  const { x, bottom, north: { y, frame: [wide] } } = stadium.screen, edge = y - d.screen_width / 2, middle = edge - 1.92, [left, right] = [edge - wide, edge]
  mesh.quad([x, left, bottom], [x, right, bottom], [x, right, bottom + d.screen_height], [x, left, bottom + d.screen_height], 0x34373a, KINDS.clock, [left - middle, 0, right - middle, 0, right - middle, d.screen_height, left - middle, d.screen_height])
}

// ピッチのまわりの LED の看板。バック側の直線と、両わきの斜めと、ゴール裏。表はピッチを向く。
function boards(mesh) {
  const path = [[63.8, -20], [63.8, 36], [55, 44.3], [-55, 44.3], [-63.8, 36], [-63.8, -20]], h = 0.95
  let u = 0
  for (let i = 1; i < path.length; i++) {
    const [p, q] = [path[i - 1], path[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), dir = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], out = [dir[1], -dir[0]], n = Math.round(l)
    const on = (t, o, z) => [p[0] + dir[0] * t + out[0] * o, p[1] + dir[1] * t + out[1] * o, z]
    mesh.quad(on(0, 0, 0.05), on(l, 0, 0.05), on(l, 0, h), on(0, 0, h), 0x1a3f9e, KIND.board, [u, 0, u + l, 0, u + l, 1, u, 1])
    mesh.quad(on(0, 0.09, 0.05), on(l, 0.09, 0.05), on(l, 0.09, h), on(0, 0.09, h), 0x85878a, KINDS.boardRear, [0, 0, l, 0, l, 1, 0, 1]); mesh.quad(on(0, 0, h), on(l, 0, h), on(l, 0.09, h), on(0, 0.09, h), 0x9b9e9f)
    for (let k = 0; k <= n; k++) mesh.beam(on(l * k / n, 0.1, h * 0.6), on(l * k / n, 0.55, 0.03), 0.055, 0xd6d8d8)
    u += Math.ceil(l / 5.8) * 5.8
  }
}

// ベンチ。高さ 1.5 m の低い木の枠が約 2 m おきに並び、前へ細い腕を伸ばす。後ろと上に透明の板、中に背のとがった椅子が付く。o はピッチの側への離れ、h は床からの高さ。
const outer = [[0, -0.05], [-0.04, 1.28], [0, 1.46], [1.32, 1.54]], inner = [[0.21, -0.05], [0.19, 1.12], [0.44, 1.35], [1.32, 1.48]]
function bench(mesh, glass, a, b, y, bays) {
  const timber = 0xdcaa82, board = 0xbf8e68, clear = 0xdfe6e6, seat = 0xb8b1b1, on = (x, [o, h]) => [x, y + o, h]
  for (let i = 0; i <= bays; i++) {
    const x = mix(a, b, i / bays), [l, r] = [x - 0.055, x + 0.055]
    for (let k = 0; k < 3; k++) {
      for (const v of [l, r]) mesh.quad(on(v, outer[k]), on(v, inner[k]), on(v, inner[k + 1]), on(v, outer[k + 1]), timber)
      for (const rim of [outer, inner]) mesh.quad(on(l, rim[k]), on(r, rim[k]), on(r, rim[k + 1]), on(l, rim[k + 1]), timber)
    }
  }
  for (const [o, h, w, t] of [[1.28, 1.51, 0.1, 0.07], [0.03, 1.4, 0.05, 0.07], [0.03, 0.29, 0.04, 0.24], [0.06, 0.06, 0.08, 0.1], [0.6, 0.36, 0.06, 0.06]]) mesh.beam(on(a, [o, h]), on(b, [o, h]), w, t > 0.2 ? board : timber, 0, t)
  for (const [p, q] of [[[0.01, 0.44], [-0.02, 1.36]], [[0.03, 1.475], [1.26, 1.545]]]) glass.quad(on(a, p), on(b, p), on(b, q), on(a, q), clear)
  for (let i = 0; i < bays * 3; i++) {
    const x = mix(a, b, (i + 0.5) / bays / 3), row = (half, o, h) => [on(x - half, [o, h]), on(x + half, [o, h])], [pan, foot, back, top] = [row(0.22, 0.74, 0.44), row(0.22, 0.32, 0.4), row(0.23, 0.22, 0.76), row(0.1, 0.16, 0.98)]
    for (const [[p, q], [r, t]] of [[pan, foot], [foot, back], [back, top]]) mesh.quad(p, q, t, r, seat)
  }
}
function benches(mesh, glass) {
  const { benches: { x, y }, small_bench: [a, b, back] } = stadium.ground
  for (const [from, to] of x) bench(mesh, glass, from, to, y, 8)
  bench(mesh, glass, a, b, back, 2)
}

function rearPanels(mesh) {
  const r = tiers[3].r + tiers[3].rows * tiers[3].depth + 0.4, low = d.tier3_rear_wall_top, high = mix(low, d.tier3_opening_top, 0.66), side = degreesFor(0.7, 60, r)
  for (const first of [57, 114, 237, 294]) { const i = middles.findIndex(b => b > first); for (let k = 0; k < 3; k++) { const [a, b] = [middles[i + k - 1] + side, middles[i + k] - side]; mesh.quad(flat(at(a, r, low)), flat(at(b, r, low)), flat(at(b, r, high)), flat(at(a, r, high)), 0xbcb39d, KIND.concrete, [alongRing(a), 0, alongRing(b), 0, alongRing(b), 1, alongRing(a), 1]) } }
}
// トラックの外の柵。堀のふたの、トラック側の縁に立つ。入場口の前とメインの前では途切れ、端はスタンドの壁へ折れる。
function trackFence(mesh) {
  const r = moat.from + 0.05, wall = rowInnerEdge(1, 1) - 0.35, grey = 0x8b8f90
  for (const [from, to] of alongMoat) {
    rail(mesh, from, to, r, 1.08, 0.045, grey); rail(mesh, from, to, r, 0.5, 0.03, grey); posts(mesh, from, to, r, 0, 1.08, 2, 0.04)
    for (const end of [from, to]) for (const [z, thick] of [[1.08, 0.045], [0.5, 0.03]]) mesh.beam(flat(at(end, r, z)), flat(at(end, wall, z)), thick, grey, KIND.steel)
  }
}

export function buildFittings({ step, gate }) {
  const mesh = new Mesher(), glass = new Mesher(), exitLamps = exitLights(mesh)
  halfSteps(mesh, step); rails(mesh); columns(mesh); gateLights(mesh); gateSigns(mesh, gate); clock(mesh); boards(mesh); benches(mesh, glass); rearPanels(mesh); trackFence(mesh); goals(mesh,{back:3.5,y:4.85,top:2.9,tie:2.55,colour:0x3a4458})
  return { fittings: mesh, glass, exitLamps }
}
