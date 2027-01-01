import { chairSets, FLIP, NONE, SHELL, STOOL } from './chair.js'
import { lines, place, stadium, visitors } from './geometry.js'
import { guestRows, line as mainLine } from './main.js'
import { benches } from './rows.js'
import { person } from '../../src/detail/people.js'
import { hash, random } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'

// 席の種類ごとの [椅子の立体, 面の色, 夜の面の色（無ければ面の色）]。
export const CHAIRS = {
  standing: [NONE, 0], bowl1_plank: [NONE, 0], main_wood_seat: [NONE, 0], bowl1_chair_red: [SHELL, albedo(0xd94f4a)], bowl1_chair_blue: [STOOL, albedo(0x4db4e4)],
  bowl2_chair_red: [SHELL, albedo(0xd94f4a)], bowl2_chair_blue: [SHELL, albedo(0x4c86bd)], bowl2_chair_yellow: [SHELL, albedo(0xf0d06c)], main_chair: [FLIP, 0x3f8edc, 0x1c73bb], main_chair_deep: [FLIP, 0x1e476e, 0x0c4560], desk_chair: [FLIP, 0x1b1d20]
}

const EYE = -0.28, base = { north: 0.6, south: 0.45, back: 0.5, main: 0.45, low: 0.75 }
function sideOf({ code, stand, deck }, w) {
  if (deck.line === lines.bowl ? w > visitors.bowl : deck.key === 'main1' && w < visitors.main1) return { team: 'away', fans: stand === 'main' ? 0.75 : 0.95 }
  if (stand === 'north' || code === '1階南B' || code === '1階バック北') return { team: 'home', fans: 0.9 }
  return { team: 'home', fans: stand === 'back' ? 0.75 : 0.6 }
}
function seats() {
  const list = []
  for (const { block, row, s, z, line, count, kinds, middle } of benches) {
    const { deck: { line: path, key }, stand } = block, stands = key === 'bowl1s'
    for (let i = 0; i < count; i++) {
      const w = middle(i), p = place(path, w, s + EYE), q = place(path, w, s + EYE - 1), rnd = random(list.length * 7 + 1), seat = Math.round(w * 2.1), side = sideOf(block, w)
      const group = hash(row >> 1, seat >> 1, line >> 9), party = hash(row / 5 | 0, seat >> 2, line >> 10), want = base[stand] + (stands ? stand === 'north' ? 0.6 : 0.3 : side.team === 'away' ? 0.15 : 0) - 0.006 * (row % 100) + 0.42 * group + 0.24 * party + 0.44 * rnd()
      list.push({ p: [p.x, p.y, z], f: [q.x - p.x, q.y - p.y], line, place: i, row, tone: kinds[i], want, parts: [stand], chair: CHAIRS[kinds[i]][0], ...side, ...stands && { cheer: true, upright: true } })
    }
  }
  Object.values(guestRows).flat().forEach((row, k) => row.forEach(({ w, s, z }, i) => {
    const p = place(mainLine, w, s - 0.2), q = place(mainLine, w, s - 1.2)
    list.push({ p: [p.x, p.y, z], f: [q.x - p.x, q.y - p.y], line: benches.length + k, place: i, row: 130 + k, tone: 'standing', want: 0.5 + 0.42 * hash(k, i >> 1, 71) + 0.24 * hash(k, i >> 2, 72) + 0.44 * hash(k, i, 73), parts: ['main'], chair: NONE, team: 'home', fans: 0.2 })
  }))
  return list.sort((a, b) => b.want - a.want)
}

function pitchside(home, away) {
  const list = [], put = (...a) => list.push(person(...a)), black = 0x15161a, dark = i => [0x1b1d22, 0x23262d, 0x15161a, 0x2a2f3d][i % 4], { items, front_y: front, depth, floor } = stadium.shell.ground.benches
  items.forEach(({ x: [a, b], seats: n, team }, k) => { for (let i = 0; i < n; i++) if (hash(i, k, 3) < 0.75) put(i % 2 ? 'jersey-lean' : 'down-pocket', a + (b - a) * (i + 0.5) / n, front - depth * 0.55 + 0.1, [0, 1], team === 'official' || hash(i, k, 4) < 0.4 ? dark(i) : team === 'home' ? home : away, black, black, floor) })
  const chairs = stadium.shell.ground.folding_chairs, [cameraX, cameraY] = chairs.camera
  chairs.x.slice(0, 3).forEach((x, i) => put(i % 2 ? 'jersey-lean' : 'down-pocket', x, chairs.y + 0.2, [0, 1], i < 2 ? dark(i) : 0xd0477e, black, black))
  for (const [x, y] of [[-31.6, -47], [-34.1, -46.6], [-36.9, -47.2], [27.5, -47.1], [30.2, -46.7]]) put('stand-hoodie-down', x, y, [0.2, 1], dark(x * -7 | 0), black, black)
  put('stand', cameraX + 0.75, cameraY - 0.1, [-1, 0.1], black, black, black)
  put('stand', 13, -44.5, [0, 1], black, black, black); put('stand-hoodie-down', -12, -44.5, [0, 1], black, black, black)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 20; i++) { const y = (i < 11 ? 9 : -26) + (i % 11) * 1.5 + (hash(i, s, 11) - 0.5), a = (hash(i, s, 8) - 0.5) * 1.2; put(['hoodie-back', 'jersey-lean', 'down-pocket', 'fur-lean-shoulder'][hash(i, s, 9) * 4 | 0], s * (62.7 + 0.9 * hash(i, s, 12)), y, [-s * Math.cos(a), Math.sin(a)], hash(i, s, 5) < 0.6 ? 0xc2b32c : hash(i, s, 5) < 0.7 ? 0xa3242c : dark(i), black, black, -0.45) }
  }
  return list
}

export const crowd = () => ({ seats: seats(), pitchside, dyed: 100, chair: { eye: EYE, colour: ({ tone }, behind, { time }) => { const [, colour, night = colour] = CHAIRS[tone]; return time === 'night' ? night : colour }, sets: chairSets() } })
