// メインの前の、ピッチの脇にある物。屋根付きのベンチ、白い枠の半透明の屋根、スタンドから降りる階段、青い帯の下のくぼみと、コンクリートの通路。寸法は data/mitsuzawa.json の layout.pitchside。
import { d, data, faces, front } from './geometry.js'

const { pitchside } = data.layout, f = faces.main, s = y => front.main - y, PITCH_GAP = 0.02
// ベンチを、椅子の続きごとに分ける。1つは { a, b, near, n }。a と b は左右の端、near は前の柱の、いちばん前の壁の面からの距離、n は椅子の数。
const units = pitchside.bench.flatMap(({ x: [a, b], y, seats }) => { const w = (b - a - PITCH_GAP * (seats.length - 1)) / seats.reduce((n, v) => n + v, 0); let u = a; return seats.map(n => { const one = { a: u, b: u + n * w, near: s(y), n }; u = one.b + PITCH_GAP; return one }) })
const SEAT = { from: 0.72, to: 1.12, back: 1.22, z: 0.45, top: 0.75, half: 0.21, gap: 0.49 }, chairs = ({ a, b, n }) => Array.from({ length: n }, (_, i) => (a + b) / 2 + (i - (n - 1) / 2) * SEAT.gap)
// ベンチの椅子の、座面の中央（crowd.js が、控えの選手を座らせる）。
export const benchSeats = units.map(unit => chairs(unit).map(x => ({ x, y: front.main - unit.near - (SEAT.from + SEAT.to) / 2 })))

export function buildPitchside({ quad, wall, floor, side, block }) {
  const { bench_curve, shelter, shelter_curve, stairs, path, path_half, recess, openings, openings_bottom, doors, papers, bars, rails, pipes } = pitchside, under = d.main1_wall_bottom, half = d.main_end_wall_from
  // 前の端から後ろへ、丸く下がる屋根。round は断面を滑らかに分け、sheet は a から b までの面、rib は u の所の細い骨。
  const round = points => points.slice(1).flatMap((q, i) => { const [o, p, r] = [points[i - 1] ?? points[i], points[i], points[i + 2] ?? q]; return [0, 1, 2].map(k => { const t = k / 3; return [0, 1].map(n => 0.5 * (2 * p[n] + (q[n] - o[n]) * t + (2 * o[n] - 5 * p[n] + 4 * q[n] - r[n]) * t * t + (3 * p[n] - o[n] - 3 * q[n] + r[n]) * t ** 3)) }) }).concat([points.at(-1)])
  const at = ([o, z], near) => [near + o, z], along = (curve, near, visit) => { for (let k = 1; k < curve.length; k++) visit(...at(curve[k - 1], near), ...at(curve[k], near)) }
  const sheet = (name, a, b, curve, near) => along(curve, near, (s0, z0, s1, z1) => floor(name, f, a, b, s0, s1, z0, z1))
  const rib = (name, u, curve, near, w) => along(curve, near, (s0, z0, s1, z1) => { const l = Math.hypot(s1 - s0, z1 - z0), [i, j] = [(z1 - z0) / l * w / 2, (s0 - s1) / l * w / 2]; quad(name, ...[[s0 - i, z0 - j], [s1 - i, z1 - j], [s1 + i, z1 + j], [s0 + i, z0 + j]].map(([o, z]) => ({ x: u, y: front.main - o, z }))) })

  for (const unit of units) {
    const { a, b, near, n } = unit, deep = near + bench_curve.at(-1)[0], ribs = Math.ceil(n / 2)
    sheet('benchGlass', a, b, round(bench_curve), near); for (const u of [a, b]) if (!units.some(o => o !== unit && Math.min(Math.abs(o.a - u), Math.abs(o.b - u)) < 0.1)) along(round(bench_curve), near, (s0, z0, s1, z1) => side('benchSide', f, u, s0, s1, 0.1, 0.1, z0, z1))
    for (let i = 0; i <= ribs; i++) rib('steel', a + (b - a) * i / ribs, bench_curve, near, 0.045)
    for (const u of [a, b - 0.06]) wall('benchPost', f, u, u + 0.06, near, 0, bench_curve[0][1])
    wall('benchBeam', f, a, b, near - 0.02, bench_curve[0][1] - 0.05, bench_curve[0][1] + 0.03); floor('benchBeam', f, a, b, near - 0.02, near + 0.09, bench_curve[0][1] + 0.03)
    wall('steel', f, a, b, deep - 0.05, 1.03, 1.08); wall('steel', f, a, b, near + SEAT.from, 0.3, 0.35); wall('rail', f, a, b, near, 0.02, 0.09)
    for (const u of chairs(unit)) { const l = u - SEAT.half, r = u + SEAT.half, { from, to, back, z, top } = SEAT; floor('benchSeat', f, l, r, near + from, near + to, z + 0.02, z); wall('benchSeat', f, l, r, near + from, z - 0.08, z + 0.02); floor('benchSeat', f, l, r, near + to, near + back, z, top) }
  }
  for (const { x: [a, b], y: [y0, y1], bays } of shelter) {
    const near = s(y0), deep = s(y1); sheet('shelter', a, b, round(shelter_curve), near)
    for (let i = 0; i <= bays; i++) { const u = a + (b - a) * i / bays; rib('rail', u, shelter_curve, near, 0.07); wall('rail', f, u - 0.035, u + 0.035, deep, 0, shelter_curve.at(-1)[1]) }
    for (const u of [a, (a + b) / 2, b]) wall('rail', f, u - 0.05, u + 0.05, near, 0, shelter_curve[0][1])
    wall('rail', f, a, b, near, shelter_curve[0][1] - 0.04, shelter_curve[0][1] + 0.04)
  }

  // スタンドから降りる階段。青い帯の上を白い板でまたぎ、両側に手すりが付く。
  const steps = 9, run = 2.02, high = d.main1_wall_top; wall('mainTread', f, ...stairs, -0.06, high - 0.72, high + 0.02)
  for (let i = 0; i < steps; i++) { const z = high * (1 - (i + 0.5) / steps), o = -0.1 - run * (i + 0.5) / steps; floor('steel', f, ...stairs, o - 0.13, o + 0.13, z, z) }
  for (const u of stairs) {
    side('steel', f, u, -0.08, -run - 0.1, high - 0.17, 0, high, 0.17)
    for (const h of [0.5, 0.95]) side('rail', f, u, 0.1, -run - 0.1, high + h - 0.045, h - 0.045, high + h, h)
    for (const [o, z] of [[-run - 0.1, 0], [0.1, high]]) wall('rail', f, u - 0.022, u + 0.022, o, z, z + 0.95)
  }

  // 青い帯の下のくぼみ。奥のコンクリートの壁に、暗い開口と扉が並ぶ。両端の青い壁では、帯との間に細いすきまの影が見える。
  floor('path', f, -path_half, path_half, s(path), 0, -0.02); floor('pathInner', f, -half, half, 0, recess, 0); floor('under', f, -half, half, 0, recess, under); wall('pier', f, -half, half, recess, 0, under)
  for (const u of [-half, half]) side('pier', f, u, 0, recess, 0, 0, under, under)
  for (const [a, b] of openings) wall('underRear', f, a, b, recess - 0.02, openings_bottom, under)
  for (const [a, b, z0, z1] of doors) wall('underDoor', f, a, b, recess - 0.03, z0, z1)
  for (const [x, z] of papers) wall('boardWhite', f, x - 0.13, x + 0.13, recess - 0.05, z - 0.1, z + 0.1)
  for (const x of bars) wall('underBar', f, x - 0.03, x + 0.03, recess - 0.05, 0.1, under)
  for (const [a, b] of [[-path_half + 1, -half], [half, path_half - 1]]) wall('under', f, a, b, -0.01, under - 0.02, under + 0.02)
  for (const [x, y] of pipes) wall('rail', f, x - 0.055, x + 0.055, s(y), 0, under)
  for (const [a, b, y] of rails) { for (const z of [0.12, 0.42, 0.7, 0.98]) wall('steel', f, a, b, s(y), z - 0.045, z); for (const u of [a, b]) wall('steel', f, u - 0.025, u + 0.025, s(y), 0, 0.98) }
}
