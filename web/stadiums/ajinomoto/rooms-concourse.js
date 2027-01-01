import { d, floorOf, lap, ring, stadium } from './geometry.js'
import { at, columns, mix, shift, straight } from './pen.js'
import { R } from './rooms-front.js'
import { roomRange, roomSteps } from './rooms-main.js'
import { frontRuns } from './upper.js'

const { concourse: C } = R, { centre: [x0, y0] } = stadium.ring, rad = Math.PI / 180
export const floor = d.concourse_floor - 0.02
// 輪の中心から見た角度（北が 0、バックが 90）の先にある、線 far の上の s。
export function sToward(angle, far) {
  const turns = Math.floor(angle / 360), want = angle - turns * 360; let [low, high] = [0, lap]
  for (let i = 0; i < 40; i++) { const s = (low + high) / 2, p = ring(s, far); if ((Math.atan2(p.y - y0, p.x - x0) / rad + 360) % 360 < want) low = s; else high = s }
  return low + turns * lap
}
const open = [roomRange[1], roomRange[0] + lap]

const [blind0, blind1] = C.main_blind, onMain = ([a, b, kind]) => kind === 'small' || b < C.main_limit && (b < blind0 || a > blind1), onBack = ([, , kind]) => kind !== 'small', turned = s => s < open[0] ? s + lap : s
export const openings = [...C.openings, ...C.vents.map(v => [...v, 'vent']), ...C.doors.map(v => [...v, 'door']), [...C.main_small, 'small']].flatMap(spot => {
  const [a, b, kind] = spot, [p, q] = [sToward(a, C.back), sToward(b, C.back)], half = lap / 2, back = onBack(spot) ? [[p, q, 1], [half - q, half - p, -1]] : [], main = onMain(spot) ? [[half + p, half + q, 1], [lap - q, lap - p, -1]] : []
  return [...back, ...main].map(([from, to, way]) => ({ from, to, way, kind }))
}).concat([...C.main.map(([a, b, wide, tall]) => [a, b, { kind: 'grid', wide, tall }]), ...C.main_stairs.map(([a, b]) => [a, b, { kind: 'stair' }])].map(([a, b, rest]) => { const far = a < C.main_ends[0] && b > C.main_ends[1] ? C.main_back : C.back; return { from: sToward(a, far), to: sToward(b, far), way: a < 270 ? 1 : -1, ...rest } })).map(o => ({ ...o, from: turned(o.from), to: turned(o.to) })).sort((a, b) => a.from - b.from)

export function buildConcourse(draw, fine) {
  for (const part of [shell, wall, columnRow]) part(draw, fine)
}

function shell({ band, fin }, fine) {
  const { ceiling: z, back } = C, all = [open[0], open[0] + lap], front = 27.42
  band('concourse_floor', front, floor, back, floor, ...open)
  for (const range of roomSteps) band('main_room_wall:floor', front, floorOf(1, 31), front, floor, ...range)
  for (const { from, to, far, low } of frontRuns) for (const [f0, z0, f1, z1] of [[far, low, 22.3, low], [22.3, low, 22.3, z]]) band('concourse_ceiling', f0, z0, f1, z1, from, to, straight)
  band('concourse_ceiling', 22.3, z, back + 0.15, z, ...all, straight)
  if (fine) for (const s of columns) { const [a, b] = [-0.3, 0.3].map(m => shift(s, m, 28)), low = z - 0.32; band('concourse_ceiling:beam', 22.3, low, back, low, a, b); for (const t of [a, b]) fin('concourse_ceiling:beam', t, 22.3, [low, z], back, [low, z]) }
}

const [north, south] = C.main_ends.map(a => turned(sToward(a, C.back)))
const walls = [[open[0], north, C.main_back], [north, south, C.back], [south, open[1], C.main_back]].map(([a, b, far]) => ({
  a, b, far, bays: openings.filter(o => o.from > a && o.to < b)
}))
export const hallWindows = walls.flatMap(w => w.bays.filter(o => C.heights[o.kind]))
export const hallColumns = columns.flatMap(line => [line, line + lap]).filter(s => s > open[0] + .7 && s < open[1] - .7)
  .map(s => [-.5, .5].map(k => shift(s, C.width * k, C.column[0])))

function wall(draw, fine) {
  const { back, main_back: near, ceiling, lamps } = C
  for (const { a, b, far, bays } of walls) wallRun(draw, fine, a, b, far, bays)
  for (const s of [north, south]) draw.fin('concourse_back_wall', s, near, [floor, ceiling], back, [floor, ceiling])
  for (const [a, b] of lamps) draw.band('main_concourse_windows:lamp', near - 0.06, 11.95, near - 0.06, 12.75, sToward(a, near), sToward(b, near))
}
function wallRun({ band, fin, quad }, fine, start, end, back, bays) {
  const { ceiling, heights, slit, side: [near, away, low] } = C, name = 'concourse_back_wall', deep = 0.25, out = back + deep
  let last = start
  const plain = (a, b) => { if (b - a > 0.02) band(name, back, floor, back, ceiling, a, b) }
  for (const o of bays) {
    const { kind, way } = o, stair = kind === 'stair' && o.to > shift(o.from, 3, back)
    const [left, right] = !stair ? [0, 0] : way > 0 ? [near, away] : [away, near], from = shift(o.from, -left, back), to = shift(o.to, right, back)
    if (kind === 'vent' || kind === 'door') { const [z0, z1] = kind === 'vent' ? [12.6, 13.6] : [floor, 13.2]; band(kind === 'vent' ? 'concourse_vents' : 'concourse_doors', back - 0.05, z0, back - 0.05, z1, from, to); continue }
    const [z0, z1] = heights[kind], pane = { bars: 'concourse_windows', big: 'concourse_big_windows', stair: 'concourse_slits', grid: 'main_concourse_windows', small: 'concourse_slits' }[kind]
    plain(last, from); last = to
    band(name, back, floor, back, z0, from, to); band(name, back, z1, back, ceiling, from, to); band(pane, out, z0, out, z1, from, to)
    band(name + ':edge', back, z0, out, z0, from, to); if (fine) band(name + ':edge', back, z1, out, z1, from, to); for (const s of [from, to]) fin(name + ':edge', s, back, [z0, z1], out, [z0, z1])
    const long = to - from, bar = (k, w) => { const s = mix(from, to, k), [a, b] = [-w / 2, w / 2].map(m => shift(s, m, back)); band(pane + ':bar', back + 0.06, z0, back + 0.06, z1, a, b); if (fine) for (const t of [a, b]) fin(pane + ':bar', t, back + 0.06, [z0, z1], out - 0.02, [z0, z1]) }, level = (z, w) => band(pane + ':bar', back + 0.08, z - w / 2, back + 0.08, z + w / 2, from, to)
    if (kind === 'bars') { const n = long > 5.5 ? 6 : 5; for (let i = 1; i < n; i++) bar(i / n, 0.32); level(z0 + 0.05, 0.1) }
    if (kind === 'big') {
      for (const k of [0.25, 0.5, 0.75]) bar(k, 0.09)
      const [edge, step] = way > 0 ? [from, 1] : [to, -1]; quad(name, at(edge, back + 0.05, z0), at(edge + step * long * 0.2, back + 0.05, z0), at(edge, back + 0.05, z1), at(edge, back + 0.05, z1))
    }
    if (kind === 'stair') {
      const { from: a, to: b } = o, f = back - 0.12, inset = stair ? 0.2 : (b - a) * 0.22; quad('concourse_stairs', at(a + inset, f, z0), at(b - inset, f, z0), at(b, f, slit), at(a, f, slit))
      if (stair) for (const [edge, end] of [[a, from], [b, to]]) { const slope = mix(end, edge, 0.35); quad(name, at(end, back + 0.02, low), at(edge, back + 0.02, low), at(edge, back + 0.02, z1), at(end, back + 0.02, z1)); quad(name, at(end, back + 0.02, z0), at(slope, back + 0.02, low), at(end, back + 0.02, low), at(end, back + 0.02, low)) }
    }
    if (kind === 'grid') { for (let i = 1; i < o.wide; i++) bar(i / o.wide, 0.1); for (let i = 1; i < o.tall; i++) level(mix(z0, z1, i / o.tall), 0.09) }
  }
  plain(last, end)
}

function columnRow({ block }) {
  for (const range of hallColumns) block('concourse_columns', range, C.column, [floor, C.ceiling], false)
}
