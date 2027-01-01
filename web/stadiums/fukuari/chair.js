import { stadium } from './geometry.js'
import { BLACK, chairSet, noChair, PALE } from '../../src/detail/chair-maker.js'
import { skins } from './skin.js'
import { albedo } from '../../src/detail/shade.js'

const marks = [[-0.97, 0.82, 0.97, 0.92], [-0.97, -0.92, 0.97, -0.82], ...[-0.8, -0.62, -0.44, -0.18, 0, 0.3, 0.48, 0.66].flatMap((x, i) => [[x, -0.5, x + 0.05, 0.5], [x + 0.08, i % 2 ? -0.5 : 0, x + 0.13, i % 3 ? 0.5 : 0.1]])]
const plate = (skin, at, up, side) => { const right = [side * 0.047, 0, 0]; skin.label(at, right, up, PALE, 0.95); if (skin.fine) skin.label(at, right, up, BLACK, 0.5, marks, 0.0008) }

function hinge(make) {
  for (const s of [-1, 1]) make.box([s * 0.205, -0.3, 0.33], [0.012, 0.055, 0.12], PALE, 0.55)
  if (make.fine) make.box([0, -0.36, 0.2], [0.25, 0.02, 0.025], PALE, 0.5)
}
const back = [[-0.318, 0.37, 0.18, 0.5], [-0.33, 0.48, 0.193, 0.75], [-0.35, 0.6, 0.2, 0.95], [-0.375, 0.7, 0.203, 1], [-0.4, 0.775, 0.2, 1.05]], under = [[-0.262, 0.25, 0.16, 0.45], [-0.25, 0.32, 0.19, 0.62], [-0.25, 0.45, 0.196, 0.85], [-0.262, 0.54, 0.194, 0.95], [-0.284, 0.61, 0.188, 1]]
const pan = [[-0.3, 0.405, 0.18, 0.35], [-0.22, 0.4, 0.193, 0.5], [-0.06, 0.402, 0.197, 0.85], [0.06, 0.4, 0.195, 1], [0.1, 0.375, 0.188, 0.95]]
function shell(skin, open) {
  const { fine } = skin
  skin.sheet(back, { thick: 0.022, round: 0.06, sag: 0.02, hollow: 0.03, band: fine && [0.05, 0.04, 0.7], cols: fine ? 8 : 2, mid: fine ? 3 : 1, turns: fine ? 4 : 1, shade: 0.9, lip: 1.25 })
  if (open) skin.sheet(pan, { thick: 0.03, round: 0.06, hollow: 0.02, flip: -1, cols: fine ? 6 : 2, mid: fine ? 3 : 1, turns: fine ? 3 : 1 })
  else skin.sheet(under, { thick: 0.03, round: 0.09, sag: -0.012, hollow: -0.012, sides: [1], cols: fine ? 6 : 2, mid: fine ? 3 : 1, turns: fine ? 4 : 1 })
  plate(skin, [0, -0.432, 0.748], [0, 0.0066, 0.0081], 1)
  skin.cup([0.2, -0.39, 0.45], 0.04, 0.09, BLACK, 0.55)
}

function pole(make) {
  make.box([0, -0.16, 0.19], [0.035, 0.035, 0.19], PALE, 0.45)
  if (make.fine) make.box([0, -0.16, 0.36], [0.13, 0.12, 0.012], PALE, 0.4)
}
export const round = [[-0.345, 0.426, 0.175, 0.85], [-0.31, 0.419, 0.182, 0.9], [-0.18, 0.416, 0.186, 0.95], [-0.02, 0.418, 0.186, 1], [0.05, 0.41, 0.182, 1], [0.078, 0.385, 0.176, 0.9]]
function single(skin) {
  skin.sheet(round, { thick: 0.028, round: 0.06, hollow: 0.012, flip: -1, cols: skin.fine ? 6 : 2, mid: skin.fine ? 3 : 1, turns: skin.fine ? 3 : 1 })
  plate(skin, [0, 0.093, 0.392], [0, 0, 0.0105], -1)
}

const WIDE = 1.6, wide = rows => rows.map(([y, z, half, b], i) => [y - 0.03 * i, z + 0.15 * i / (rows.length - 1), half * WIDE, b])
function boxSeat(skin, open) {
  const { fine } = skin
  skin.sheet(wide(back), { thick: 0.03, round: 0.08, sag: 0.02, hollow: 0.04, cols: fine ? 8 : 2, mid: fine ? 3 : 1, turns: fine ? 4 : 1, shade: 0.9, lip: 1.1 })
  skin.sheet(open ? pan.map(([y, z, half, b]) => [y, z, half * WIDE, b]) : under.map(([y, z, half, b]) => [y, z, half * WIDE, b]), { thick: 0.035, round: 0.08, hollow: 0.02, ...open ? { flip: -1 } : { sag: -0.012, sides: [1] }, cols: fine ? 6 : 2, mid: fine ? 3 : 1, turns: fine ? 3 : 1 })
}
function wideHinge(make) {
  for (const s of [-1, 1]) make.box([s * 0.205 * WIDE, -0.3, 0.33], [0.014, 0.06, 0.13], PALE, 0.55)
}

function wheelchair(make) {
  make.box([0, -0.1, 0.44], [0.2, 0.2, 0.02], BLACK, 1); make.shell([[-0.31, 0.46, 0.19, 0.6], [-0.36, 0.9, 0.19, 1]], { thick: 0.02, front: BLACK })
  const rim = k => { const a = k * Math.PI / 6; return [-0.2 + 0.29 * Math.cos(a), 0.3 + 0.29 * Math.sin(a)] }
  for (const s of [-1, 1]) { for (let k = 0; k < 12; k++) make.leg([s * 0.26, ...rim(k)], [s * 0.26, ...rim(k + 1)], 0.012, BLACK, 0.9); make.leg([s * 0.2, 0.1, 0.44], [s * 0.2, 0.3, 0.1], 0.012, BLACK, 0.9) }
}

const forms = {
  shell: { draw: hinge, dress: shell, folds: true, sheets: [{ from: [0.05, 0.37], to: [0.13, 0.775], half: [0.19, 0.2], round: 0.1 }, { from: [-0.03, 0.25], to: [0, 0.61], half: [0.188, 0.195], round: 0.3, tone: 0.9 }] },
  single: { draw: pole, dress: single, folds: false, sheets: [{ from: [-0.358, 0.4], to: [0.065, 0.44], half: [0.176, 0.175], round: 0.12, flat: true }, { from: [-0.36, 0.2], to: [-0.358, 0.405], half: [0.176, 0.176], tone: 0.5 }] },
  box: { draw: wideHinge, dress: boxSeat, folds: true, sheets: [{ from: [0.05, 0.37], to: [0.2, 0.925], half: [0.19 * WIDE, 0.2 * WIDE], round: 0.1 }, { from: [-0.03, 0.25], to: [0, 0.61], half: [0.188 * WIDE, 0.195 * WIDE], round: 0.3, tone: 0.9 }] }
}, order = Object.keys(forms)

const paint = (hex, light) => albedo(parseInt(hex.slice(1), 16), light)
// 色を線形の R・G・B ごとに掛ける
export const scale = (hex, k) => [16, 8, 0].reduce((out, b, i) => out << 8 | Math.round(255 * Math.min(1, ((hex >> b & 255) / 255) ** 2.2 * k[i]) ** (1 / 2.2)), 0)
const FAR = { single: [0.29, 0.67, 1.3] }
export const CHAIRS = Object.fromEntries(Object.entries(stadium.shell.chairs.kinds).map(([kind, { colour, light, form }]) => {
  const base = paint(colour, light)
  return [kind, { set: 1 + order.indexOf(form), base, cloth: base, far: { colour: FAR[form] ? scale(base, FAR[form]) : base, sheets: forms[form].sheets } }]
}))
export const chairSets = () => [{ open: chairSet(wheelchair).open, folded: noChair.folded }, ...order.map(form => {
  const { draw, dress, folds } = forms[form], set = chairSet(draw, folds)
  return Object.fromEntries(Object.entries(set).map(([pose, list]) => [pose, list.map((g, far) => { const skin = skins(!far); dress(skin, pose === 'open'); return skin.onto(g) })]))
})]
