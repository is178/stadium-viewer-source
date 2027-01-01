import { stadium } from './geometry.js'
import { block, p3 } from './pen.js'

const { track, lawn, mats, pits, sector, boards } = stadium.shell.ground
export const light = { apron: 0x60bbdb, grass: 0x57a043, track: 0x5791b3, cornermat: 0x3d8852, sandpit: 0x74a6eb, sector: 0xc3ccd6, boardback: 0x3a6f8f, boardmain: 0x10151c, boardgoal: 0x9a4f5a, boardgoal2: 0xa9b3bd, boardled: 0x15181d }

export const floors = new Set(['apron', 'grass', 'track', 'cornermat', 'sandpit', 'sector'])
function floor(add) {
  const far = 96, sheet = (name, [x0, x1], [y0, y1], z) => add(name, [p3(x0, y0, z), p3(x1, y0, z), p3(x1, y1, z), p3(x0, y1, z)], [0, 0, 1, 0, 1, 1, 0, 1])
  sheet('apron', [-far, far], [-62.5, 60], -0.05); sheet('grass', [-lawn.x, lawn.x], [-lawn.y, lawn.y], -0.012)
  const inner = track.inner, outer = inner + track.lane * track.lanes, long = track.half_straight, far2 = track.chute.to, n = 24, turns = (steps, from, to, near, wide, put) => { for (let i = 0; i < steps; i++) { const [a, b] = [i, i + 1].map(k => from + (to - from) * k / steps); put([[near(a), a], [wide(a), a], [wide(b), b], [near(b), b]]) } }
  sheet('track', [-far2, long], [inner, outer], -0.035); sheet('track', [-long, far2], [-outer, -inner], -0.035)
  const ring = (name, x, s, z) => list => add(name, list.map(([r, t]) => p3(s * (x + r * Math.cos(t)), r * Math.sin(t), z)), [0, 0, 1, 0, 1, 1, 0, 1])
  for (const s of [-1, 1]) turns(n, -Math.PI / 2, Math.PI / 2, () => inner, () => outer, ring('track', long, s, -0.035))
  const { x: centre, r: big } = track.crescent, dx = centre - long, reach = t => Math.max(outer, dx * Math.cos(t) + Math.sqrt(big ** 2 - (dx * Math.sin(t)) ** 2)); turns(16, -0.8, 0.8, () => outer - 0.5, reach, ring('track', long, 1, -0.035))
  const [ax, ay] = sector.apex, rad = Math.PI / 180; turns(4, sector.from_deg * rad, sector.to_deg * rad, () => sector.r[0], () => sector.r[1], list => add('sector', list.map(([r, t]) => p3(Math.max(lawn.x, ax - r * Math.cos(t)), ay - r * Math.sin(t), -0.028)), [0, 0, 1, 0, 1, 1, 0, 1]))
  for (const s of [-1, 1]) for (const e of [-1, 1]) for (const { x, y } of [mats.side, mats.goal]) sheet('cornermat', x.map(v => s * v), y.map(v => e * v), -0.02)
  sheet('cornermat', mats.camera.x, mats.camera.y, -0.02); for (const s of [-1, 1]) sheet('cornermat', mats.net.x.map(v => s * v), [-mats.net.y, mats.net.y], -0.02)
  for (const { x, y } of pits) sheet('sandpit', x, y, -0.03)
}

const thick = 0.12
export function build(add) {
  floor(add)
  const row = (name, x, y, top) => block(add, name, x, [y - thick, y + thick], [0.05, top])
  const { back, main, goal, led } = boards, [left, right] = back.gap
  for (const x of [[back.x[0], left], [right, back.x[1]]]) row('boardback', x, back.y, back.top)
  for (const { x, y } of main) row('boardmain', x, y, back.top)
  block(add, 'boardled', [led.x - thick, led.x + thick], led.y, [0.05, led.top])
  for (const s of [-1, 1]) goalBoards((name, id, y, foot, head) => { const [a, b] = [y, y + goal.wide]; add(name, [p3(s * foot, a, 0.03), p3(s * foot, b, 0.03), p3(s * head, b, goal.top), p3(s * head, a, goal.top)], [id, 0, id + 1, 0, id + 1, 1, id, 1]) })
}

// 看板の面ごとに put(名前, 列の番号 × 20 ＋ 何枚目か, y の始まり, 下の端の x, 上の端の x) を呼ぶ。x は正で、どちらのゴールの側かは put が決める。
export function goalBoards(put) {
  const { goal: { rows, pitch, half, lean } } = boards
  rows.forEach(({ x, y: [y0, y1], tent }, k) => { for (let i = 0; i < Math.round((y1 - y0) / pitch); i++) { const y = y0 + i * pitch, id = k * 20 + i; if (tent) for (const side of [-half, half]) put('boardgoal', id, y, x + side, x); else put('boardgoal2', id, y, x, x + lean) } })
}
