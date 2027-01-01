// 国立の観客席の並びと、椅子の色、埋まる順番、ピッチのまわりの人。人と椅子を描くのは web/src/detail/crowd.js。
import { chairModel } from './chair.js'
import { cells, ring, rowFloor, rowRadius, stadium, steps, tiers, widthOf } from './geometry.js'
import { person } from '../../src/detail/people.js'
import { hash, random } from '../../src/detail/random.js'

const mix = (a, b, k) => a + (b - a) * k

// 椅子の色。白、黄緑、灰、緑、えび茶。
export const TONES = [0xe6e5df, 0xa4a58a, 0x868079, 0x4d4f46, 0x61413e]
// 層と列ごとの、色の割合（並びは TONES と同じ）。昼の写真の 28,847 席を1席ずつ読んで数えた。間の列は、直線でつなぐ。
const shares = {
  1: [[1, .12, .10, .17, .03, .58], [6, .16, .10, .18, .03, .53], [8, .21, .26, .17, .12, .24], [20, .28, .19, .21, .20, .12], [24, .21, .16, .20, .39, .04]],
  2: [[1, .27, .16, .20, .35, .02], [17, .29, .16, .16, .38, .01]],
  3: [[1, .32, .19, .16, .33, 0], [7, .30, .20, .17, .33, 0], [12, .40, .22, .13, .25, 0], [17, .47, .17, .14, .22, 0], [20, .60, .14, .16, .10, 0], [22, .60, .15, .18, .07, 0]]
}
function shareOf(tier, row) {
  const list = shares[tier], i = Math.max(1, list.findIndex(([at]) => at >= row)), [[a, ...from], [b, ...to]] = [list[i - 1], list[i]]
  return from.map((v, k) => mix(v, to[k], (row - a) / (b - a)))
}

// 椅子のかたまり。1つの列を、縦の通路や出入口の切れ目と、32 席ごとに分ける。line は通し番号、from は座って右の端の角。色は、1割の席だけ右どなりと同じにする。
export const benches = []
for (const tier of [1, 2, 3]) for (let row = 1; row <= tiers[tier].rows; row++) {
  const share = shareOf(tier, row), draw = random(tier * 1000 + row)
  for (const { b, kind, from, to } of cells(tier, row)) {
    if (kind !== 'seat') continue
    const all = Math.max(1, Math.round((to - from) / (b.span[1] - b.span[0]) * widthOf(b, row) / steps(b).chair)); let last = -1
    for (let first = 0; first < all; first += 32) {
      const count = Math.min(32, all - first)
      const tones = Array.from({ length: count }, () => { let left = draw(); return last = last >= 0 && draw() < 0.1 ? last : Math.max(0, share.findIndex(v => (left -= v) <= 0)) })
      benches.push({ tier, b, row, line: benches.length, from: mix(from, to, first / all), to: mix(from, to, (first + count) / all), count, tones })
    }
  }
}

// 人の原点（足もと）は、目の位置より 0.28 m ピッチの側。
const EYE = -0.28
// 応援席は、北がホーム、南がビジター（国立でホームの試合をしたクラブの席割図から）。
function seats() {
  const list = [], base = { 1: 0.62, 2: 0.42, 3: 0.2 }
  for (const { tier, b, row, line, from, to, count, tones } of benches) for (let i = 0; i < count; i++) {
    const bearing = mix(from, to, (i + 0.5) / count), r = rowRadius(b, row) + EYE, p = ring(bearing, r), q = ring(bearing, r - 1), rnd = random(list.length * 7 + 1)
    const end = b.stand === 'north' || b.stand === 'south', middle = end ? Math.min(1, Math.abs((bearing + 90) % 180 - 90) / 45) : Math.min(1, Math.abs(p.x) / 75), seat = Math.round(bearing * 2.4)
    const group = hash(row >> 1, seat >> 1, tier), party = hash(row / 5 | 0, seat >> 2, tier + 7)
    const want = base[tier] + (end ? tier === 3 ? 0.06 : 0.3 : 0) - 0.3 * row / tiers[tier].rows - 0.22 * middle * middle + 0.42 * group + 0.24 * party + 0.44 * rnd() - (tier === 1 && row < 3 && !end ? 0.5 : 0)
    list.push({ p: [p.x, p.y, rowFloor(b, row)], f: [q.x - p.x, q.y - p.y], line, place: i, row, tone: tones[i], want, parts: ['tier' + tier],
      ...end && { team: b.stand === 'north' ? 'home' : 'away', fans: tier === 1 && middle < 0.8 ? 1 : 0.5, cheer: tier === 1 && middle < 0.7 && row < 20 } })
  }
  return list.sort((a, b) => b.want - a.want)
}

// ベンチと控えの選手、カメラマン、係の人、警備の人。
function pitchside(home, away) {
  const list = [], put = (...a) => list.push(person(...a)), white = 0xd9dbda, black = 0x15161a, dark = i => [0x1b1d22, 0x23262d, 0x15161a, 0x2a2f3d][i % 4]
  const { x: [left, right], y } = stadium.ground.benches, chair = (from, to, i) => mix(from, to, (i + 0.5) / 24)
  put('stand-hoodie-down', left[1] - 3, -42.4, [0, 1], 0x1a2440, black, black); put('stand-hoodie-down', right[0] + 3, -42.4, [0, 1], black, black, black); put('stand', 1, -43.4, [0, 1], 0x1c1d20, black, black)
  for (let i = 0; i < 13; i++) { const k = i + (i * 11 >> 4); put('jersey-lean', chair(left[1], left[0], k), y + 1.08, [0, 1], i % 4 ? home : black, black, black, 0.02); put('down-pocket', chair(right[0], right[1], k), y + 1.08, [0, 1], i % 3 ? away : black, black, black, 0.02) }
  for (const s of [-1, 1]) {
    // カメラマンは、ゴール裏の看板の後ろに、いくつかのかたまりで座る。
    for (let i = 0; i < 22; i++) { const y = (i < 13 ? 12 : -30) + (i % 13) * 1.35 + (hash(i, s, 11) - 0.5), a = (hash(i, s, 8) - 0.5) * 1.2; put(['hoodie-back', 'jersey-lean', 'down-pocket', 'fur-lean-shoulder'][hash(i, s, 9) * 4 | 0], s * (66 + 0.9 * hash(i, s, 12)), y, [-s * Math.cos(a), Math.sin(a)], hash(i, s, 5) < 0.3 ? 0x8f9a2c : dark(i), black, black, -0.36) }
    put('stand', s * 60.6, 12.4, [-s, 0], 0xc04a86, black, white); put('stand', s * 60.6, 33, [-s, 0], 0xc04a86, black, white)
    for (let i = 0; i < 5; i++) put(i % 2 ? 'run-left' : 'run-right', s * (38 + i * 3 + 1.4 * hash(i, s, 16)), -38.4 - 1.6 * hash(i, s, 17), [i % 2 ? s : -s, 0.2], i % 2 ? (s < 0 ? home : away) : 0xb9c43a, s < 0 ? white : away, black)
  }
  for (const x of [-26, 2, 31]) put('stand', x, 40.4, [0, -1], 0xc04a86, black, white)
  // 客席を向いて立つ係の人。紺の上着と、黒い上着。
  for (let i = 0; i < 26; i++) { const bearing = (i + 0.2 + 0.6 * hash(i, 1, 18)) / 26 * 360; if (Math.abs(bearing - 270) < 9) continue; const p = ring(bearing, 53.6), q = ring(bearing, 54.6); put(i % 3 ? 'stand' : 'stand-hoodie-down', p.x, p.y, [q.x - p.x, q.y - p.y], hash(i, 2, 18) < 0.6 ? 0x24407e : dark(i), black, black) }
  return list
}

export const crowd = () => ({ seats: seats(), pitchside, chair: { eye: EYE, colour: ({ tone }) => TONES[tone], models: Object.fromEntries([['open', true], ['folded', false]].map(([name, isOpen]) => [name, [chairModel(isOpen, true), chairModel(isOpen, false)]])) } })
