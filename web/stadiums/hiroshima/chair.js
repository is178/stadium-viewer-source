import { d, stadium } from './geometry.js'
import { BLACK, chairSet, COLOUR, noChair, PALE, SECOND } from '../../src/detail/chair-maker.js'
import { skins } from './skin.js'
import { albedo } from '../../src/detail/shade.js'

const both = [-1, 1], legs = (make, [x, front, back], top, out = 0.02, foot = 0) => { for (const s of both) { make.leg([s * x, front, top], [s * (x + out), front + out, foot], 0.017, BLACK, 0.8); make.leg([s * x, back, top], [s * (x + out), back - out * 2, foot], 0.017, BLACK, 0.7) } }

function folding(make) {
  for (const s of both) make.box([s * 0.219, -0.3, 0.33], [0.012, 0.055, 0.13], BLACK, 0.7)
  if (make.fine) { make.box([0, -0.33, 0.23], [0.25, 0.025, 0.025], SECOND, 0.9); make.box([0.25, -0.33, 0.1], [0.03, 0.025, 0.1], SECOND, 0.75) }
}
const marks = [[-0.97, 0.82, 0.97, 0.92], [-0.97, -0.92, 0.97, -0.82], ...[-0.8, -0.62, -0.44, -0.18, 0, 0.3, 0.48, 0.66].flatMap((x, i) => [[x, -0.5, x + 0.05, 0.5], [x + 0.08, i % 2 ? -0.5 : 0, x + 0.13, i % 3 ? 0.5 : 0.1]])]
const back = [[-0.318, 0.36, 0.19, 0.5], [-0.336, 0.48, 0.202, 0.75], [-0.36, 0.6, 0.212, 0.95], [-0.39, 0.71, 0.219, 1], [-0.418, 0.796, 0.22, 1]], under = [[-0.262, 0.25, 0.165, 0.45], [-0.248, 0.32, 0.2, 0.62], [-0.248, 0.45, 0.208, 0.85], [-0.26, 0.54, 0.206, 0.95], [-0.284, 0.61, 0.2, 1]]
const seat = [[-0.3, 0.41, 0.195, 0.35], [-0.22, 0.4, 0.205, 0.5], [-0.06, 0.402, 0.208, 0.85], [0.06, 0.4, 0.206, 1], [0.1, 0.375, 0.2, 0.95]]
function resin(skin, open) {
  const { fine } = skin
  skin.sheet(back, { thick: 0.02, round: 0.045, sag: 0.031, hollow: 0.014, band: fine && [0.045, 0.034, 0.7], cols: fine ? 8 : 2, mid: fine ? 3 : 1, turns: fine ? 4 : 1, shade: 1, lip: 1.3 })
  if (open) skin.sheet(seat, { thick: 0.028, round: 0.05, hollow: 0.012, flip: -1, cols: fine ? 6 : 2, mid: fine ? 3 : 1, turns: fine ? 3 : 1 })
  else skin.sheet(under, { thick: 0.028, round: 0.09, sag: -0.012, hollow: -0.01, sides: [1], cols: fine ? 6 : 2, mid: fine ? 3 : 1, turns: fine ? 4 : 1 })
  const plate = (at, up, side) => { const right = [side * 0.047, 0, 0]; skin.label(at, right, up, BLACK, 0.8); if (fine) skin.label(at, right, up, PALE, 1, marks, 0.0008) }
  plate([0, -0.4515, 0.7785], [0, 0.0066, 0.0081], 1); if (!open) plate([0, -0.2345, 0.5], [0, 0, 0.0103], -1)
  skin.cup([0.196, -0.462, 0.572], 0.045, 0.085, BLACK, 0.9)
}
const theatre = ({ half, top, reach, arm = 0.024, cup, seam, plate = 0.37, silver, tag, pan = 0, thick = 0.05, lean = 0, hollow = 0.014, front = SECOND }) => (make, open) => {
  const lie = (y, z) => y - lean * (z - 0.42) / (top - 0.42)
  make.shell([[-0.3, 0.42, half - 0.02, 0.45], [-0.33, 0.55, half, 0.65], [-0.37, top - 0.16, half, 0.75], [-0.4, top - 0.04, half, 0.8], [-0.413, top, half - 0.02, 0.9]].map(([y, z, ...rest]) => [lie(y, z), z, ...rest]), { thick, hollow, front, rear: COLOUR })
  if (open) make.shell([[0.1, 0.38, half - 0.03, 0.95], [0.07, 0.43, half - 0.01, 1], [-0.1, 0.44, half - 0.01, 0.85], [-0.28, 0.43, half - 0.02, 0.4]], { thick: 0.07, hollow: 0.01, front, rear: COLOUR })
  else { make.shell([[-0.265, 0.23, half - 0.06, 0.4], [-0.235, 0.3, half - 0.012, 0.6], [-0.23, 0.48, half - 0.005, 0.9], [-0.26, 0.61, half + 0.005, 1]].map(([y, ...rest]) => [y + pan, ...rest]), { thick: 0.05, shade: 1 }); make.box([0, (plate > 0.5 ? -0.214 : -0.203) + pan, plate], [0.05, 0.004, silver ? 0.026 : 0.014], silver ? PALE : BLACK, silver ? 0.2 : 0.8) }
  for (const s of both) {
    const x = s * reach
    if (cup === 'rear') make.leg([x, -0.36, 0.655], [x, -0.065, 0.565], 0.013, BLACK, 0.95)
    else if (cup === 'square') make.box([x, -0.2, 0.59], [arm, 0.17, 0.018], BLACK, 0.95)
    else make.box([x, -0.17, 0.62], [arm, 0.15, 0.022], BLACK, 0.95)
    make.box([x, -0.22, 0.46], [0.014, 0.06, 0.14], BLACK, 0.7); make.leg([x, -0.26, 0.36], [x, -0.14, 0], 0.022, BLACK, 0.65)
    if (cup === 'front') make.leg([x, 0.015, 0.55], [x, 0.015, 0.64], 0.042, BLACK, 0.9)
    if (cup === 'square' && !make.fine) make.box([x, -0.01, 0.572], [arm, 0.047, 0.036], BLACK, 0.85)
    if (cup === 'square' && make.fine) { for (const e of both) { make.box([x + e * (arm - 0.003), -0.01, 0.572], [0.003, 0.047, 0.036], BLACK, 0.85); make.box([x, -0.01 + e * 0.044, 0.572], [arm - 0.006, 0.003, 0.036], BLACK, 0.85) } make.box([x, -0.01, 0.54], [arm - 0.006, 0.041, 0.004], BLACK, 0.1) }
    if (cup === 'rear') make.leg([x, -0.47, 0.505], [x, -0.47, 0.605], 0.036, BLACK, 0.85)
  }
  if (seam && make.fine) make.box([0, lie(-0.355 + (top - 0.16 - seam) * 0.25, seam), seam], [half * 0.7, 0.004, 0.004], BLACK, 0.5)
  if (tag) { const [wide, high, below] = tag, at = z => [lie(-0.402 - hollow - thick / 2 + (below - 0.04 - z) * 0.25, top - below), top - below + z, wide, 0.8]; make.shell([at(-high / 2), at(high / 2)], { thick: 0.002, front: BLACK, shade: 1 }) }
}
function long(make) {
  make.shell([[0.225, 0.33, 0.288, 0.7], [0.215, 0.42, 0.292, 0.6], [0.1, 0.45, 0.292, 0.6], [-0.36, 0.44, 0.292, 0.4]], { thick: 0.12 }); make.shell([[-0.34, 0.42, 0.292, 0.5], [-0.38, 0.75, 0.292, 0.9], [-0.42, 1.2, 0.292, 1.05], [-0.43, 1.245, 0.286, 1.15]], { thick: 0.1, shade: 0.8 })
}
function cushion(make, top) {
  make.shell([[0.16, 0.33, 0.31, 0.75], [0.14, 0.41, 0.318, 1], [-0.32, 0.41, 0.318, 0.75]], { thick: 0.1, rear: COLOUR, shade: 0.7 }); make.shell([[-0.34, 0.42, 0.3, 0.7], [-0.36, 0.55, 0.31, 0.95], [-0.42, top, 0.295, 1.1]], { thick: 0.12, hollow: -0.02, shade: 0.85 })
}
function lounge(make) { make.shell([[0.17, 0.29, 0.316, 0.7], [0.165, 0.385, 0.32, 1], [0.13, 0.4, 0.32, 1], [-0.44, 0.4, 0.32, 0.7]], { thick: 0.11, rear: COLOUR, shade: 0.6 }) }
function pillow(skin) {
  const { fine } = skin
  skin.sheet([[-0.2, 0.4, 0.27, 0.75], [-0.225, 0.5, 0.285, 0.95], [-0.265, 0.62, 0.29, 1.05], [-0.33, 0.755, 0.28, 1.15]], { thick: 0.13, round: 0.05, sag: 0.018, hollow: -0.035, cols: fine ? 6 : 2, mid: fine ? 3 : 1, turns: fine ? 3 : 1, shade: 0.8 })
}
function wicker(make) { for (const s of both) { make.leg([s * 0.19, 0.1, 0.42], [s * 0.21, 0.13, 0], 0.016, COLOUR, 0.8); make.leg([s * 0.195, -0.33, 0.46], [s * 0.21, -0.37, 0], 0.016, COLOUR, 0.7) } }
function weave(skin) {
  const { fine } = skin, soft = { cols: fine ? 6 : 2, mid: fine ? 4 : 1, turns: fine ? 3 : 1 }
  skin.sheet([[-0.36, 0.45, 0.205, 0.5], [-0.2, 0.44, 0.215, 0.8], [0, 0.45, 0.218, 0.95], [0.11, 0.445, 0.215, 1], [0.145, 0.405, 0.208, 0.8]], { thick: 0.028, round: 0.03, hollow: 0.014, flip: -1, ...soft })
  skin.sheet([[-0.315, 0.44, 0.195, 0.5], [-0.335, 0.52, 0.205, 0.7], [-0.365, 0.7, 0.222, 0.95], [-0.42, 0.885, 0.232, 1.1]], { thick: 0.022, round: 0.025, sag: 0.02, hollow: 0.035, shade: 0.9, ...soft })
}
const lifted = d.eye_height_stool - d.eye_height_seated
function stool(make) {
  const z = v => v - lifted
  make.shell([[0.08, z(0.735), 0.18, 1], [-0.1, z(0.75), 0.2, 0.9], [-0.29, z(0.745), 0.195, 0.6]], { thick: 0.035 }); make.shell([[-0.3, z(0.72), 0.19, 0.6], [-0.33, z(0.82), 0.2, 0.9], [-0.35, z(0.88), 0.195, 1.05], [-0.355, z(0.905), 0.17, 1.1]], { thick: 0.025, hollow: 0.03, shade: 0.8 })
  legs(make, [0.16, 0.05, -0.27], z(0.73), 0.05, z(0)); make.leg([-0.195, 0.08, z(0.28)], [0.195, 0.08, z(0.28)], 0.014, BLACK, 0.9); if (make.fine) for (const s of both) make.leg([s * 0.19, 0.08, z(0.28)], [s * 0.19, -0.33, z(0.28)], 0.012, BLACK, 0.75)
}
function tall(make) {
  const z = v => v - lifted
  make.shell([[0.1, z(0.69), 0.2, 1], [-0.1, z(0.7), 0.21, 0.85], [-0.31, z(0.69), 0.205, 0.5]], { thick: 0.04 }); make.shell([[-0.31, z(0.67), 0.2, 0.5], [-0.33, z(0.92), 0.212, 0.85], [-0.38, z(1.17), 0.215, 1.1]], { thick: 0.028, hollow: 0.018, shade: 0.85 })
  legs(make, [0.185, 0.07, -0.3], z(0.69), 0.03, z(0)); make.leg([-0.2, 0.09, z(0.28)], [0.2, 0.09, z(0.28)], 0.013, BLACK, 0.9)
}
function rope(make) {
  make.box([0, -0.08, 0.41], [0.24, 0.23, 0.025], COLOUR, 1); make.shell([[-0.28, 0.5, 0.26, 0.6], [-0.33, 0.62, 0.285, 0.9], [-0.36, 0.74, 0.29, 1.1]], { thick: 0.02, hollow: 0.09, shade: 0.85 })
  for (const s of both) make.box([s * 0.285, -0.12, 0.62], [0.014, 0.2, 0.014], BLACK, 0.9)
  legs(make, [0.27, 0.08, -0.3], 0.62)
}

function wheelchair(make) {
  make.box([0, -0.1, 0.44], [0.2, 0.2, 0.02], BLACK, 1); make.shell([[-0.31, 0.46, 0.19, 0.6], [-0.36, 0.9, 0.19, 1]], { thick: 0.02, front: BLACK })
  const rim = k => { const a = k * Math.PI / 6; return [-0.2 + 0.29 * Math.cos(a), 0.3 + 0.29 * Math.sin(a)] }
  for (const s of both) { for (let k = 0; k < 12; k++) make.leg([s * 0.26, ...rim(k)], [s * 0.26, ...rim(k + 1)], 0.012, BLACK, 0.9); make.leg([s * 0.2, 0.1, 0.44], [s * 0.2, 0.3, 0.1], 0.012, BLACK, 0.9) }
}

const plates = (half, [low, high], { front = -0.03, foot = 0.25, seat = 0.61, rear, round = 0.16 } = {}) => [{ from: [0.05, low], to: [0.15, high], half: [half, half], round, rear }, { from: [front, foot], to: [front + 0.03, seat], half: [half - 0.01, half], round: 0.3, tone: 0.9 }]
const bench = (half, seat, top) => [{ from: [-0.36, seat], to: [0.08, seat], half: [half, half], flat: true }, { from: [0.07, seat], to: [0.15, top], half: [half, half] }]
const padded = shape => ({ draw: theatre(shape), sheets: plates(shape.half, [0.42, shape.top], { front: -0.03 - (shape.pan ?? 0), foot: 0.23, seat: 0.61 }), padded: true })
const forms = {
  folding: { draw: folding, dress: resin, sheets: plates(0.208, [0.36, 0.793], { round: 0.07 }) },
  premium: padded({ half: 0.222, top: 0.805, reach: 0.2525, cup: 'rear', silver: true, tag: [0.045, 0.03, 0.045], thick: 0.03, lean: 0.007, hollow: 0.002 }), vip: padded({ half: 0.24, top: 0.868, reach: 0.249, arm: 0.04, cup: 'square', seam: 0.725, plate: 0.557, tag: [0.032, 0.02, 0.065], pan: 0.184, lean: 0.092, hollow: 0.004 }),
  terrace: padded({ half: 0.222, top: 0.91, reach: 0.2527, cup: 'front', seam: 0.75, silver: true, tag: [0.045, 0.03, 0.045] }),
  north: padded({ half: 0.222, top: 0.81, reach: 0.25, cup: 'front', front: COLOUR }), north_pair: padded({ half: 0.222, top: 0.81, reach: 0.25, front: COLOUR }),
  long: { draw: long, still: true, sheets: [{ from: [-0.5, 0.45], to: [0.08, 0.45], half: [0.292, 0.292], flat: true }, { from: [0.07, 0.45], to: [0.15, 1.25], half: [0.292, 0.292] }] },
  cushion: { draw: lounge, dress: pillow, still: true, sheets: bench(0.315, 0.4, 0.77) }, wicker: { draw: wicker, dress: weave, still: true, sheets: bench(0.225, 0.45, 0.88) },
  stool: { draw: stool, still: true, sheets: bench(0.195, 0.75, 0.9) }, tall: { draw: tall, still: true, sheets: bench(0.21, 0.7, 1.17) }, rope: { draw: rope, still: true, sheets: bench(0.27, 0.42, 0.74) },
  living: { draw: make => cushion(make, 0.86), still: true, sheets: bench(0.315, 0.42, 0.86) }
}, order = Object.keys(forms)

const paint = (hex, light) => albedo(parseInt(hex.slice(1), 16), light)
export const CHAIRS = Object.fromEntries(Object.entries(stadium.shell.chairs.kinds).map(([kind, { colour, second = colour, light, form }]) => {
  const [base, cloth] = [colour, second].map(hex => paint(hex, light)), { sheets: [back, pan], padded } = forms[form]
  return [kind, { set: 1 + order.indexOf(form), base, cloth, far: padded ? { colour: base, sheets: [{ ...back, colour: cloth, rear: base }, pan] } : { colour: base, sheets: [back, pan] } }]
}))
export const chairSets = () => [{ open: chairSet(wheelchair).open, folded: noChair.folded }, ...order.map(form => { const { draw, dress, still } = forms[form], set = chairSet(draw, !still); return dress ? Object.fromEntries(Object.entries(set).map(([pose, list]) => [pose, list.map((g, far) => { const skin = skins(!far); dress(skin, pose === 'open'); return skin.onto(g) })])) : set })]
