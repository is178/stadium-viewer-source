import { d, stadium } from './geometry.js'
import { topOf } from './rows.js'
import { BLACK, chairSet, COLOUR, noChair, PALE, SECOND } from '../../src/detail/chair-maker.js'
import { skins } from './skin.js'
import { albedo } from '../../src/detail/shade.js'

// 原点は座る人の足もとで、席の印（目の真下）は、それより 0.28 m 後ろ。
export const EYE = -0.28
const REAR = EYE - d.eye_from_back, both = [-1, 1], { kinds } = stadium.shell.chairs
const plain = d.chair_back_top, low = d.chair_back_top_south, SEAT = 0.4

const up = z => z < SEAT ? z : SEAT + (z - SEAT) * (plain - SEAT) / 0.396, half = 0.206, back = REAR + 0.418
const rows = list => list.map(([y, z, wide, bright]) => [y + back, z, wide * half / 0.22, bright])
const rest = rows([[-0.318, up(0.36), 0.19, 0.5], [-0.336, up(0.48), 0.202, 0.75], [-0.36, up(0.6), 0.212, 0.95], [-0.39, up(0.71), 0.219, 1], [-0.418, up(0.796), 0.22, 1]])
const under = rows([[-0.262, 0.25, 0.165, 0.45], [-0.248, 0.32, 0.2, 0.62], [-0.248, 0.45, 0.208, 0.85], [-0.26, 0.54, 0.206, 0.95], [-0.284, 0.61, 0.2, 1]])
const pan = rows([[-0.3, 0.41, 0.195, 0.35], [-0.22, 0.4, 0.205, 0.5], [-0.06, 0.402, 0.208, 0.85], [0.06, 0.4, 0.206, 1], [0.1, 0.375, 0.2, 0.95]])
function resin(skin, open, armed) {
  const { fine } = skin
  skin.sheet(rest, { thick: 0.02, round: 0.05, sag: 0.02, hollow: 0.014, band: fine && [0.045, 0.034, 0.7], cols: fine ? 8 : 2, mid: fine ? 3 : 1, turns: fine ? 4 : 1, shade: 1, lip: 1.3 })
  if (open) skin.sheet(pan, { thick: 0.028, round: 0.05, hollow: 0.012, flip: -1, cols: fine ? 6 : 2, mid: fine ? 3 : 1, turns: fine ? 3 : 1 })
  else skin.sheet(under, { thick: 0.028, round: 0.052, sag: -0.012, hollow: -0.01, sides: [1], cols: fine ? 6 : 2, mid: fine ? 3 : 1, turns: fine ? 4 : 1 })
  if (!open) skin.label([0, back - 0.2345, armed ? 0.46 : 0.572], [armed ? -0.026 : -0.03, 0, 0], [0, 0, armed ? 0.02 : 0.012], PALE, 1.25)
  if (armed) skin.cup([cupX, back - 0.462, 0.5], 0.042, 0.08, BLACK, 0.8)
}
const cupX = 0.14
const arms = (sides, ends = []) => (make, open) => {
  // カップの手前の縁と、傾いた背板の裏をつなぐ。
  make.box([cupX, back - 0.398, 0.54], [0.028, 0.035, 0.023], BLACK, 0.76)
  if (make.fine) {
    make.leg([cupX, back - 0.365, 0.48], [cupX, back - 0.394, 0.58], 0.018, BLACK, 0.8)
    for (const s of both) {
      const x = s * 0.194
      make.leg([x, back - 0.325, 0.365], [x, back - 0.383, 0.594], 0.017, BLACK, 0.83)
      make.box([x, back - 0.296, 0.407], [0.025, 0.05, 0.029], BLACK, 0.64)
      if (!open) make.box([x, back - 0.256, 0.436], [0.012, 0.02, 0.103], BLACK, 0.83)
    }
  }
  for (const s of sides) {
    const x = s * (sides.length > 1 && !ends.length ? 0.235 : 0.226)
    make.box([x, back - 0.21, 0.605], [0.021, 0.16, 0.016], BLACK, 1); make.box([x, back - 0.26, 0.5], [0.012, 0.07, 0.1], BLACK, 0.7); make.leg([x, back - 0.27, 0.42], [x, back - 0.22, 0], 0.02, BLACK, 0.6)
    if (make.fine) {
      make.box([x, back - 0.22, 0.006], [0.034, 0.069, 0.006], BLACK, 0.8)
      for (const y of [-0.271, -0.169]) make.box([x, back + y, 0.017], [0.009, 0.009, 0.005], PALE, 0.5)
      make.box([x - s * 0.016, back - 0.258, 0.408], [0.027, 0.035, 0.024], BLACK, 0.8)
    }
    if (ends.includes(s)) { make.box([x + s * 0.016, back - 0.2, 0.505], [0.008, 0.165, 0.1], BLACK, 1.15); make.box([x + s * 0.016, back - 0.235, 0.345], [0.008, 0.1, 0.06], BLACK, 1.05) }
  }
}
const rail = (posted = false) => make => {
  make.box([0, back - 0.3, 0.25], [0.226, 0.028, 0.028], SECOND, 0.9)
  for (const s of both) make.box([s * 0.19, back - 0.3, 0.33], [0.012, 0.05, 0.07], BLACK, 0.75)
  if (posted) make.box([0.226, back - 0.3, 0.11], [0.03, 0.026, 0.11], SECOND, 0.75)
}
const leather = ({ half, top, reach, square }) => (make, open) => {
  const at = y => y + REAR + 0.413
  make.shell([[-0.3, 0.42, half - 0.02, 0.45], [-0.33, 0.55, half, 0.65], [-0.37, top - 0.16, half, 0.8], [-0.4, top - 0.04, half, 0.9], [-0.413, top, half - 0.02, 1]].map(([y, ...more]) => [at(y), ...more]), { thick: 0.05, hollow: 0.014, front: COLOUR, rear: COLOUR })
  if (open) make.shell([[0.1, 0.38, half - 0.03, 0.95], [0.07, 0.43, half - 0.01, 1], [-0.1, 0.44, half - 0.01, 0.85], [-0.28, 0.43, half - 0.02, 0.4]].map(([y, ...more]) => [at(y), ...more]), { thick: 0.07, hollow: 0.01 })
  else make.shell([[-0.265, 0.23, half - 0.06, 0.4], [-0.235, 0.3, half - 0.012, 0.6], [-0.23, 0.48, half - 0.005, 0.9], [-0.26, 0.61, half + 0.005, 1]].map(([y, ...more]) => [at(y), ...more]), { thick: 0.05, shade: 1 })
  for (const s of both) {
    const x = s * reach
    make.box([x, at(-0.17), 0.62], [0.028, 0.16, 0.024], BLACK, 1); make.box([x, at(-0.22), 0.46], [0.014, 0.06, 0.14], BLACK, 0.7); make.leg([x, at(-0.26), 0.36], [x, at(-0.16), 0], 0.022, BLACK, 0.65)
    if (square) make.box([x, at(0.02), 0.6], [0.034, 0.045, 0.04], BLACK, 0.85); else make.leg([x, at(0.02), 0.56], [x, at(0.02), 0.65], 0.04, BLACK, 0.9)
    if (square) make.leg([s * half, at(-0.335), 0.5], [s * (half - 0.004), at(-0.412), top - 0.01], 0.008, SECOND, 1)
  }
  if (square) { make.box([0, at(-0.412), top + 0.002], [half - 0.01, 0.012, 0.006], SECOND, 1); if (make.fine) make.box([0, at(-0.352), top - 0.2], [half * 0.86, 0.01, 0.004], BLACK, 0.5) }
  if (!open) make.box([0, at(square ? -0.232 : -0.205), square ? 0.6 : 0.37], [0.035, 0.004, 0.014], PALE, square ? 1.1 : 0.6)
  if (!square) make.box([0, at(-0.432), top - 0.06], [0.035, 0.005, 0.014], PALE, 1)
}
const shellSeat = plain - 0.33
function shell(skin) {
  const { fine } = skin, soft = { cols: fine ? 8 : 2, mid: fine ? 3 : 1, turns: fine ? 4 : 1 }, y = REAR
  skin.sheet([[y + 0.075, shellSeat + 0.01, 0.17, 0.55], [y + 0.055, shellSeat + 0.09, 0.187, 0.75], [y + 0.028, shellSeat + 0.2, 0.196, 0.95], [y + 0.008, shellSeat + 0.29, 0.198, 1.05], [y, plain, 0.196, 1.1]], { thick: 0.012, round: 0.07, hollow: 0.022, shade: 0.72, lip: 1.15, ...soft })
  skin.sheet([[y + 0.07, shellSeat - 0.002, 0.17, 0.5], [y + 0.16, shellSeat - 0.012, 0.194, 0.75], [y + 0.32, shellSeat - 0.004, 0.2, 0.95], [y + 0.43, shellSeat + 0.002, 0.2, 1.05], [y + 0.455, shellSeat - 0.03, 0.195, 0.85]], { thick: 0.012, round: 0.05, hollow: 0.014, flip: -1, shade: 0.6, ...soft })
  if (fine) { for (const [s, out] of [[1, -0.001], [-1, -0.0245]]) skin.label([0, y + out, shellSeat + 0.255], [s * -0.035, 0, 0], [0, -0.0033, 0.0145], BLACK, 0.35); skin.label([0, y + 0.27, shellSeat - 0.018], [0.012, 0, 0], [0, 0.012, 0], BLACK, 0.3) }
}
const pipes = (make, seat, y, legged, foot) => {
  for (const back of y) make.box([0, REAR + back, seat - 0.057], [0.22, 0.016, 0.016], SECOND, 0.8)
  if (legged) { make.leg([0, REAR + y[0], seat - 0.075], [0, REAR + y[1] - 0.02, seat - 0.075], 0.018, foot, 0.85); make.leg([0, REAR + (y[0] + y[1]) / 2, seat - 0.075], [0, REAR + y[0] + 0.03, 0], 0.024, foot, 0.8) }
}
const lowSeat = low - 0.12
function flat(skin) {
  const { fine } = skin, soft = { cols: fine ? 8 : 2, mid: fine ? 3 : 1, turns: fine ? 4 : 1 }, y = REAR
  skin.sheet([[y + 0.05, lowSeat - 0.02, 0.18, 0.6], [y + 0.025, lowSeat + 0.05, 0.193, 0.85], [y, low, 0.19, 1.1]], { thick: 0.02, round: 0.045, hollow: 0.012, shade: 0.55, ...soft })
  skin.sheet([[y + 0.045, lowSeat, 0.185, 0.6], [y + 0.16, lowSeat - 0.014, 0.195, 0.85], [y + 0.3, lowSeat - 0.006, 0.197, 1], [y + 0.4, lowSeat, 0.195, 1.05], [y + 0.425, lowSeat - 0.03, 0.19, 0.85]], { thick: 0.016, round: 0.05, hollow: 0.012, flip: -1, shade: 0.55, ...soft })
  if (fine) skin.label([0, y - 0.004, lowSeat + 0.05], [-0.09, 0, 0], [0, -0.0105, 0.034], BLACK, 0.5)
}
const BOARD = 0.7, WIDE = 0.33
function group(make) {
  leather({ half: 0.21, top: topOf('seat_group'), reach: 0.245 })(make, true)
  make.box([0, BOARD, 0.325], [WIDE, 0.02, 0.325], SECOND, 1); make.box([0, BOARD - 0.27, 0.71], [WIDE, 0.22, 0.02], PALE, 0.9)
}

const deep = y => EYE - y, folded = (half, top, seat = SEAT) => [{ from: [d.eye_from_back - 0.1, seat - 0.04], to: [d.eye_from_back, top], half: [half - 0.01, half], round: 0.14 }, { from: [deep(back - 0.24), 0.25], to: [deep(back - 0.27), 0.61], half: [half - 0.015, half - 0.005], round: 0.3, tone: 0.9 }]
const fixed = (half, seat, top) => [{ from: [d.eye_from_back - 0.45, seat], to: [d.eye_from_back - 0.06, seat], half: [half, half], flat: true }, { from: [d.eye_from_back - 0.07, seat], to: [d.eye_from_back, top], half: [half - 0.01, half], round: 0.2 }]
const club = { half: 0.235, top: kinds.seat_platinum.top, reach: 0.262 }, centre = { half: 0.222, top: kinds.seat_back_center.top, reach: 0.252, square: true }
const seated = (draw, armed) => ({ draw, dress: (skin, open) => resin(skin, open, armed), sheets: folded(half, plain) })
const forms = {
  arms: seated(arms([-1]), true), arms_right: seated(arms([-1, 1], [1]), true), arms_left: seated(arms([-1], [-1]), true), arms_wide: seated(arms(both), true),
  rail: seated(rail(), false), rail_post: seated(rail(true), false),
  club: { draw: leather(club), sheets: folded(club.half, club.top) }, centre: { draw: leather(centre), sheets: folded(centre.half, centre.top) },
  shell: { draw: make => pipes(make, shellSeat, [0.36, 0.14], false, PALE), dress: shell, still: true, sheets: fixed(0.198, shellSeat, plain) }, shell_leg: { draw: make => pipes(make, shellSeat, [0.36, 0.14], true, PALE), dress: shell, still: true },
  low: { draw: make => pipes(make, lowSeat, [0.34, 0.13], false, SECOND), dress: flat, still: true, sheets: fixed(0.195, lowSeat, low) }, low_leg: { draw: make => pipes(make, lowSeat, [0.34, 0.13], true, SECOND), dress: flat, still: true },
  group: { draw: group, still: true, sheets: [...folded(0.21, topOf('seat_group')).slice(0, 1), { from: [deep(BOARD), 0], to: [deep(BOARD), 0.65], half: [WIDE, WIDE], own: true }, { from: [deep(BOARD - 0.05), 0.73], to: [deep(BOARD - 0.49), 0.73], half: [WIDE, WIDE], flat: true, colour: albedo(0xd8d2c6, 0.9) }] }
}, order = Object.keys(forms)

const paint = (hex, light) => albedo(parseInt(hex.slice(1), 16), light)
export const CHAIRS = Object.fromEntries(Object.entries(kinds).map(([kind, { colour, second, light, form }]) => {
  const [base, cloth] = [colour, second].map(hex => paint(hex, light))
  return [kind, { form, base, cloth, far: { colour: base, sheets: forms[form].sheets.map(({ own, ...sheet }) => own ? { ...sheet, colour: cloth } : sheet) } }]
}))
// crowd.js の chair は、chairSets の何番目か。i は通路で切れる所の右の端から、n は、そこの椅子の数。
export function setOf(kind, i, n) {
  const { form } = CHAIRS[kind], name = form === 'arms' ? i === 0 ? 'arms_right' : i === n - 1 ? 'arms_left' : form : form === 'rail' ? i % 4 === 1 ? 'rail_post' : form : (form === 'shell' || form === 'low') && i % 3 === 1 ? `${form}_leg` : form
  return 1 + order.indexOf(name)
}
export const chairSets = () => [noChair, ...order.map(form => {
  const { draw, dress, still } = forms[form], set = chairSet(draw, !still); if (!dress) return set
  return Object.fromEntries(Object.entries(set).map(([pose, list]) => [pose, list.map((g, far) => { const skin = skins(!far); dress(skin, still || pose === 'open'); return skin.onto(g) })]))
})]
