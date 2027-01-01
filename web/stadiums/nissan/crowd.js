// 日産スタジアムの観客席の並びと、埋まる順番、ピッチのまわりの人。人と椅子を描くのは web/src/detail/crowd.js。
import { eachRow, posts, SEAT_TONES, seatTone } from './bowl.js'
import { model, place, SEAT } from './geometry.js'
import { person } from '../../src/detail/people.js'
import { hash, random } from '../../src/detail/random.js'

function seats() {
  const list = [], areas = { north: 0.95, south: 0.85, main: 0.62, back: 0.6 }
  let line = -1
  eachRow(model, r => {
    line++
    const t = model.tiers[r.tier], rows = t.rows, o = r.offset + SEAT.origin
    for (let i = 0; i < r.count; i++) {
      const v = r.v0 + (i + 0.5) / r.count * (r.v1 - r.v0)
      if (r.gaps.some(g => v > g.v0 && v < g.v1)) continue
      const p = place(model, r.side, v, o), q = place(model, r.side, v, o + 1), k = list.length, end = r.side in model.ends, rnd = random(k * 7 + 1)
      const middle = end ? Math.abs(v) / 40 : Math.abs(v) / 80, group = hash(r.row >> 1, i + r.bay * 40 >> 2, r.tier * 9 + r.side.charCodeAt(0))
      const low = r.tier === 1 && r.row < 3 && !(end && middle < 0.5) ? 0.9 : 0, tone = seatTone(r.tier, r.side, r.row, p.x), guest = r.side === 'main' && r.tier === 1 && (tone === 1 || tone === 2) ? 0.5 : 0, high = r.tier === 2 && r.row > 13 ? 0.16 : 0
      const party = hash(r.row / 5 | 0, i + r.bay * 40 >> 3, r.tier * 7 + r.side.charCodeAt(1))
      const want = (r.tier === 1 ? areas[r.side] : end ? 0.12 : 0.42) - (r.tier === 1 ? 0.42 : 0.3) * r.row / rows - (end ? 0.35 : 0.22) * middle * middle + 0.42 * group + 0.24 * party + 0.44 * rnd() - low - guest - high
      list.push({ p: [p.x, p.y, r.z], f: [p.x - q.x, p.y - q.y], line, place: i, row: r.row, tone, want, plate: r.tier === 1 ? 1 : 0, parts: r.tier === 2 ? ['upper'] : r.row > 17 ? ['lower', 'rear'] : ['lower'],
        ...end && { team: r.side === 'south' ? 'away' : 'home', fans: r.tier === 1 && middle < 0.8 ? 1 : 0.4, cheer: r.tier === 1 && middle < 0.62 && r.row < 26 } })
    }
  })
  return list.sort((a, b) => b.want - a.want)
}

// ベンチと控えの選手、カメラマン、係の人、警備の人。
function pitchside(home, away) {
  const list = [], put = (...a) => list.push(person(...a)), white = 0xd9dbda, black = 0x15161a
  // ベンチの前と、ベンチの控え
  put('stand-hoodie-down', -13, -43.6, [0, 1], 0x1a2440, black, black); put('stand-hoodie-down', 12, -43.6, [0, 1], black, black, black); put('stand', 1, -44.2, [0, 1], 0x1c1d20, black, black)
  for (let i = 0; i < 10; i++) { put('jersey-lean', -25 + i * 1.5, -47.05, [0, 1], home, black, black, 0.08); put('down-pocket', 10.4 + i * 1.5, -47.05, [0, 1], i % 3 ? away : black, black, black, 0.08) }
  const dark = i => [0x1b1d22, 0x23262d, 0x15161a, 0x2a2f3d][i % 4]
  const seated = (x, y, i, s) => { const r = hash(i, s, 5), l = Math.hypot(x, y), a = (hash(i, s, 8) - 0.5) * 1.4, [c, d] = [-x / l, -y / l]; put(['hoodie-back', 'jersey-lean', 'down-pocket', 'fur-lean-shoulder'][hash(i, s, 9) * 4 | 0], x, y, [c * Math.cos(a) - d * Math.sin(a), c * Math.sin(a) + d * Math.cos(a)], r < 0.24 ? 0x8f9a2c : r < 0.32 ? 0x8b8d8f : dark(i), black, black, -0.36) }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 24; i++) { const t = [0.05, 0.3, 0.42, 0.68, 0.9][i % 5] + (hash(i, s, 11) - 0.5) * 0.15, off = (hash(i, s, 12) - 0.5) * 2.2; seated(s * (65.8 - t * 9.4 + off), -15.2 - t * 23.5 + off * 0.4, i, s) }
    for (let i = 0; i < (s < 0 ? 7 : 4); i++) seated(s * (54 + i * 1.5 + hash(i, s, 13)), 47.4 - i * 0.6, i, s + 3)
    put('stand', s * 62.8, 12.4, [-s, 0], 0xc04a86, black, white); put('stand', s * 62.8, 33, [-s, 0], 0xc04a86, black, white)
    // 係の人。からし色のベストか、黒い上着で、カーブの中に散らばって立つ。
    ;[[68.6, 21, 1], [70.1, 15.6, 1], [72.1, -4.6, 0], [70.9, -10.7, 1], [67, 27.2, 0], [76.4, -19.9, 0], [59, -44.5, 0], [61.5, -42.6, 0]].forEach(([x, y, vest], i) => { const a = hash(i, s, 14) * 6.28; put(i % 3 ? 'stand' : 'stand-hoodie-down', s * (x + hash(i, s, 15)), y, [Math.cos(a), Math.sin(a)], vest ? 0x77652a : dark(i), black, black) })
    // 体を動かす控えの選手
    for (let i = 0; i < 5; i++) put(i % 2 ? 'run-left' : 'run-right', s * (40 + i * 3.1 + 1.4 * hash(i, s, 16)), -40.6 - 1.8 * hash(i, s, 17), [i % 2 ? s : -s, 0.2], i % 2 ? (s < 0 ? home : away) : 0xb9c43a, s < 0 ? white : away, black)
  }
  for (const x of [-26, 2, 31]) put('stand', x, 38.8, [0, -1], 0xc04a86, black, white)
  // 客席を向いて立つ警備の係。橙の上着と黒い上着が混じり、間隔はそろわない。
  for (let i = 0; i < 11; i++) { const a = (i + 0.2 + 0.6 * hash(i, 1, 18)) / 11 * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), x = Math.sign(c) * 42 + 50.5 * c, y = 50.5 * d + (d > 0 ? 5 : 0); if (Math.abs(c) > 0.25 || d > 0) put('stand-hoodie-down', x, y, [c, d], hash(i, 2, 18) < 0.45 ? 0xf0601c : dark(i), black, black) }
  return list
}

export const crowd = () => ({
  seats: seats(), pitchside, posts: { at: posts(model), colour: 0x2a57ab },
  chair: { eye: SEAT.origin, lip: 0.73, colour: ({ tone, row }, behind, look) => look.seats === 'old' && tone < 4 ? 0x4c5880 : tone === 0 || tone === 3 && row !== 19 && behind ? 0x274085 : SEAT_TONES[tone] }
})
