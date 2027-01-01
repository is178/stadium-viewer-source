import { stadium } from './geometry.js'
import { labelSeat } from '../../src/detail/seat-label.js'
import { BLACK, chairSet, COLOUR, noChair, PALE, SECOND } from '../../src/detail/chair-maker.js'
import { skins } from './skin.js'
import { albedo } from '../../src/detail/shade.js'

const both = [-1, 1]

const folding = leg => (make, open, made) => {
  for (const name of ['seat_bracket', leg ? 'seat_leg' : 'seat_beam']) made.add(name)
  for (const s of both) make.box([s * 0.212, -0.3, 0.33], [0.012, 0.055, 0.13], BLACK, 0.7)
  if (!make.fine) return
  for (const s of both) make.box([s * 0.186, -0.352, 0.47], [0.02, 0.012, 0.085], BLACK, 0.6)
  make.box([0, -0.275, 0.2], [0.235, 0.03, 0.0375], SECOND, 1)
  if (leg) make.box([0.235, -0.33, 0.1], [0.03, 0.025, 0.1], SECOND, 0.75); else make.leg([0.235, -0.29, 0.19], [0.235, -0.47, 0.06], 0.026, SECOND, 0.8)
}
const ended = side => (make, open, made) => {
  folding(false)(make, open, made); made.add('seat_end'); const x = side * 0.25
  make.leg([x, -0.345, 0.5], [x, -0.19, 0.38], 0.026, BLACK, 0.75); make.box([x, -0.16, 0.285], [0.02, 0.052, 0.115], BLACK, 0.85)
  if (make.fine) { make.box([x, -0.16, 0.405], [0.02, 0.036, 0.012], BLACK, 0.9); make.box([x + side * 0.0205, -0.158, 0.25], [0.0012, 0.034, 0.05], PALE, 1) }
}
const back = [[-0.318, 0.36, 0.15, 0.5], [-0.336, 0.48, 0.182, 0.75], [-0.36, 0.6, 0.203, 0.95], [-0.39, 0.71, 0.212, 1], [-0.418, 0.796, 0.213, 1]], under = [[-0.262, 0.25, 0.16, 0.45], [-0.248, 0.32, 0.193, 0.62], [-0.248, 0.45, 0.201, 0.85], [-0.26, 0.54, 0.199, 0.95], [-0.284, 0.61, 0.193, 1]]
const seat = [[-0.3, 0.41, 0.189, 0.35], [-0.22, 0.4, 0.198, 0.5], [-0.06, 0.402, 0.201, 0.85], [0.06, 0.4, 0.199, 1], [0.1, 0.375, 0.193, 0.95]]
function resin(skin, open, made) {
  for (const name of ['seat_plate', 'seat_knob', 'seat_cup']) made.add(name)
  const { fine } = skin
  skin.sheet(back, { thick: 0.02, round: 0.045, sag: 0.031, hollow: 0.014, band: fine && [0.045, 0.034, 0.7], cols: fine ? 8 : 2, mid: fine ? 3 : 1, turns: fine ? 4 : 1, shade: 1, lip: 1.3 })
  if (open) skin.sheet(seat, { thick: 0.028, round: 0.05, hollow: 0.012, flip: -1, cols: fine ? 6 : 2, mid: fine ? 3 : 1, turns: fine ? 3 : 1 })
  else skin.sheet(under, { thick: 0.028, round: 0.09, hollow: -0.01, sides: [1], cols: fine ? 6 : 2, mid: fine ? 3 : 1, turns: fine ? 4 : 1 })
  if (!fine) skin.label([0, -0.245, 0.2], [-0.235, 0, 0], [0, 0, 0.0375], SECOND, 1)
  if (fine) skin.label([0, -0.448, 0.725], [0.016, 0, 0], [0, 0.004, 0.0155], BLACK, 0.8)
  skin.cup([0.19, -0.462, 0.572], 0.045, 0.085, BLACK, 0.9)
}
const wide = { half: 0.235, top: 0.91, reach: 0.275 }
function theatre(make, open) {
  const { half, top, reach } = wide
  make.shell([[-0.3, 0.42, half - 0.02, 0.45], [-0.33, 0.55, half, 0.65], [-0.37, top - 0.16, half, 0.75], [-0.4, top - 0.04, half, 0.8], [-0.413, top, half - 0.02, 0.9]], { thick: 0.05, hollow: 0.014, front: SECOND, rear: COLOUR })
  if (open) make.shell([[0.1, 0.38, half - 0.03, 0.95], [0.07, 0.43, half - 0.01, 1], [-0.1, 0.44, half - 0.01, 0.85], [-0.28, 0.43, half - 0.02, 0.4]], { thick: 0.07, hollow: 0.01, front: SECOND, rear: COLOUR })
  else make.shell([[-0.265, 0.23, half - 0.06, 0.4], [-0.235, 0.3, half - 0.012, 0.6], [-0.23, 0.48, half - 0.005, 0.9], [-0.26, 0.61, half + 0.005, 1]], { thick: 0.05, shade: 1 })
  for (const s of both) {
    const x = s * reach
    make.box([x, -0.17, 0.62], [0.024, 0.15, 0.022], BLACK, 0.95); make.leg([x, 0.015, 0.55], [x, 0.015, 0.64], 0.042, BLACK, 0.9)
    make.box([x, -0.22, 0.46], [0.014, 0.06, 0.14], BLACK, 0.7); make.leg([x, -0.26, 0.36], [x, -0.14, 0], 0.022, BLACK, 0.65)
  }
  if (make.fine) { make.box([0, -0.355, 0.75], [half * 0.7, 0.004, 0.004], BLACK, 0.5); make.box([0, -0.437, top - 0.05], [0.04, 0.006, 0.011], PALE, 0.8) }
}

const plates = (half, [low, high], { round = 0.16 } = {}) => [{ from: [0.05, low], to: [0.15, high], half: [half, half], round }, { from: [-0.03, 0.25], to: [0, 0.61], half: [half - 0.01, half], round: 0.3, tone: 0.9 }]
const forms = {
  folding: { draw: folding(false), dress: resin, sheets: plates(0.201, [0.36, 0.793], { round: 0.07 }), beam: { from: [-0.033, 0.1625], to: [-0.033, 0.2375], half: [0.24, 0.24] } },
  theatre: { draw: theatre, sheets: plates(wide.half, [0.42, wide.top]) },
  right: { draw: ended(1), dress: resin }, left: { draw: ended(-1), dress: resin }, legs: { draw: folding(true), dress: resin }
}, order = Object.keys(forms)

const LIFT = [1.3, 1.36, 1.08], scale = (colour, by) => [16, 8, 0].reduce((out, k, i) => out << 8 | Math.min(255, Math.round((colour >> k & 255) * by[i] ** (1 / 2.2))), 0), lift = colour => scale(colour, LIFT)
const paint = (hex, light) => albedo(parseInt(hex.slice(1), 16), light)
export const CHAIRS = Object.fromEntries(Object.entries(stadium.shell.chairs.kinds).map(([kind, { colour, second, light, form }]) => {
  const base = kind === 'seat_purple' ? lift(paint(colour, light)) : paint(colour, light), cloth = paint(second, light)
  const { sheets, beam } = forms[form]
  return [kind, { set: 1 + order.indexOf(form), base, shaded: kind === 'seat_purple' ? scale(base, [0.85, 0.72, 1.06]) : base, cloth, far: { colour: base, sheets: beam ? [...sheets, { ...beam, colour: cloth }] : sheets } }]
}))
// crowd.js の chair は、chairSets の何番目か。0 は、椅子の無い席。
export function setOf({ block, row, kinds, count, ends }, i) {
  if (CHAIRS[kinds[i]].set !== 1) return CHAIRS[kinds[i]].set
  const form = !i && ends[0] ? 'right' : i === count - 1 && ends[1] ? 'left' : block && (block.tier === 2 ? row === 4 : row === block.rows.at(-1)) ? 'legs' : 'folding'
  return 1 + order.indexOf(form)
}
// made には、作った物の名前を足す。
export const chairSets = (made = new Set()) => [noChair, ...order.map(form => {
  const { draw, dress } = forms[form], set = chairSet((make, open) => draw(make, open, made)); if (!dress) return set
  return Object.fromEntries(Object.entries(set).map(([pose, list]) => [pose, list.map((g, far) => {
    const skin = skins(!far), open = pose === 'open'
    dress(skin, open, made)
    const plates = [{ z: .749, width: .084, height: .0162, side: -1 }]
    if (!open) plates.push({ z: .588, width: .076, height: .019, side: 1 })
    return labelSeat(skin.onto(g), plates)
  })]))
})]
