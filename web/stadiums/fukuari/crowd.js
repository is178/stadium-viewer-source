import { CHAIRS, chairSets, scale } from './chair.js'
import { stadium } from './geometry.js'
import { ahead, benches } from './rows.js'
import { benches as dugouts } from './rooms.js'
import { flag } from '../../src/detail/flags.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { person } from '../../src/detail/people.js'
import { hash, random } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'

const EYE = -stadium.shell.chairs.eye_forward, base = { north: 0.62, south: 0.5, back: 0.5, main: 0.45 }
// 応援席は北ゴール裏の全ブロックとホーム指定席南側がホーム。ビジター指定席は南ゴール裏の SL82-157 と SU82-157。南の1〜81番はメイン南コーナー指定席。立ち見の券は無い。
const cheering = { ホーム指定席南側: 'home', ビジター指定席: 'away' }
const sides = new Map([
  ...stadium.blocks.items.filter(b => b.stand === 'north').map(b => [b.code, 'home']),
  ...stadium.ticket_areas.items.flatMap(({ name, blocks }) => cheering[name] ? blocks.map(code => [code, cheering[name]]) : [])
].map(([code, team]) => [code, { team, fans: 0.95, cheer: true }]))

function seats() {
  const list = []
  for (const { block, row, line, count, kinds, middle, at, s } of benches) {
    const { code, stand, tier } = block, side = sides.get(code) ?? {}, early = side.cheer ? side.team === 'home' ? 0.9 : 0.4 : 0
    for (let i = 0; i < count; i++) {
      const u = middle(i), rnd = random(list.length * 7 + 1), seat = Math.round(u * 2), group = hash(row >> 1, seat >> 1, line >> 7), party = hash(row / 5 | 0, seat >> 2, line >> 8)
      const want = base[stand] + early - 0.05 * (tier - 1) + 0.42 * group + 0.24 * party + 0.44 * rnd()
      list.push({ p: at(u, EYE, 0), f: ahead(block.deck, u, s), line, place: i, row, tone: kinds[i], want, parts: [stand], chair: CHAIRS[kinds[i]].set, ...side })
    }
  }
  return list.sort((a, b) => b.want - a.want)
}

// ベンチは rooms の屋根付きの台（北寄りをホーム、南寄りをビジターと推定）。カメラマンは、ゴール裏の看板の外に並べる（広島と同じ並べ方。写真では見えない）。
function pitchside(home, away) {
  const list = [], put = (...a) => list.push(person(...a)), white = 0xd9dbda, black = 0x15161a, dark = i => [0x1b1d22, 0x23262d, 0x15161a, 0x2a2f3d][i % 4]
  for (const { x0, x1, rear } of dugouts) {
    const s = Math.sign(x0 + x1), count = Math.round((x1 - x0 - 1.2) / 0.6)
    for (let i = 0; i <= count; i++) if (hash(i, s, 3) < 0.45) put(i % 2 ? 'jersey-lean' : 'down-pocket', x0 + 0.6 + (x1 - x0 - 1.2) * i / count, rear + 1, [0, 1], hash(i, s, 9) < 0.45 ? dark(i) : s > 0 ? home : away, black, black, 0.3)
  }
  const [x0, x1, , y1] = stadium.shell.rooms.mats[0]; put('stand', (x0 + x1) / 2, y1 - 0.4, [0, 1], black, black, black)
  const goal = stadium.shell.rooms.boards.goal
  for (const s of [-1, 1]) for (const [y0, y1] of goal.y) for (let i = 0; i < 6; i++) { const y = y0 + (y1 - y0) * (i + 0.5) / 6 + 0.6 * (hash(i, s, y0) - 0.5); put(hash(i, s, 9) < 0.5 ? 'hoodie-back' : 'down-pocket', s * (goal.x + 1 + 0.5 * hash(i, s, 12)), y, [-s, 0], hash(i, s, 5) < 0.3 ? 0xc9b51e : dark(i), black, black) }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) put(i % 2 ? 'run-left' : 'run-right', s * (34 + i * 3 + 1.4 * hash(i, s, 16)), -36.2 - hash(i, s, 17), [i % 2 ? s : -s, 0.2], i % 2 ? (s > 0 ? home : away) : dark(i), s > 0 ? white : black, black)
  return list
}

const [yellow, green, red, white] = [0xf5d312, 0x0f6b3b, 0xd2232a, 0xe4e4e0].map(hex => albedo(hex))
export function supporterFlags() {
  const mesh = new Mesher(), rows = Map.groupBy(benches.filter(({ block, row }) => sides.get(block.code)?.cheer && row > 3 && row < 22), ({ block }) => sides.get(block.code).team)
  let id = 0
  for (const [team, count] of [['home', 18], ['away', 6]]) for (let i = 0; i < count; i++) {
    const h = k => hash(i, k, team.length), list = rows.get(team), { count: chairs, middle, at, way } = list[(i + h(1)) / count * list.length | 0]
    flag(mesh, { from: at(middle(h(2) * chairs | 0), 0, 1.7), along: [-way[1], way[0]], front: way, colour: team === 'away' ? h(6) > 0.6 ? white : red : [yellow, yellow, green, white][h(6) * 4 | 0], id: 10 * ++id, h }, KIND.flag)
  }
  return mesh
}

const NEAR = [1.8, 3.4, 2.0], WARM = ['seat_south'], near = (tone, hex) => !WARM.includes(tone) ? hex : scale(hex, NEAR)
export const crowd = () => ({ seats: seats(), pitchside, dyed: 100, chair: { eye: EYE, shine: 1, dayShine: '0.', colour: ({ tone }) => near(tone, CHAIRS[tone]?.base ?? 0), second: ({ tone }) => near(tone, CHAIRS[tone]?.cloth ?? 0), sets: chairSets() } })
