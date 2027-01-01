import { stadium } from './geometry.js'
import { labelSeat } from '../../src/detail/seat-label.js'
import { dressed, skin, tube } from './skin.js'
import { BLACK, chairSet, COLOUR, SECOND } from '../../src/detail/chair-maker.js'
import { albedo } from '../../src/detail/shade.js'

const both = [-1, 1]
const TOP = -0.53, corner = (y, top, half, round) => [[y + 0.01, top - round, half, 1], [y + 0.003, top - round * 0.3, half - round * 0.3, 1.05], [y, top, half - round, 1.1]]


function shell(make) {
  if (make.fine) return make.box([0, -0.36, 0.398], [0.008, 0.005, 0.004], BLACK, 0.5)
  make.box([0.215, -0.528, 0.478], [0.042, 0.042, 0.042], BLACK, 0.8)
}
const bucket = [[-0.015, 0.428, 0.205, 1, 0.003, 0], [-0.06, 0.434, 0.213, 1, 0.014, 0.007], [-0.2, 0.432, 0.214, 0.95, 0.024, 0.005], [-0.32, 0.428, 0.213, 0.8, 0.032, 0], [-0.385, 0.45, 0.212, 0.7, 0.05, 0], [-0.42, 0.52, 0.213, 0.8, 0.075, 0], [-0.44, 0.6, 0.214, 0.95, 0.082, 0], [-0.447, 0.665, 0.21, 1.05, 0.08, 0]]
const skirt = [[-0.393, 0.335, 0.2, 0.4, 0.06], [-0.403, 0.4, 0.21, 0.55, 0.07], [-0.418, 0.47, 0.212, 0.65, 0.075], [-0.434, 0.54, 0.212, 0.8, 0.077]], panel = [[-0.439, 0.365, 0.145, 0.5, 0.03], [-0.4495, 0.4, 0.145, 0.58, 0.034], [-0.4665, 0.47, 0.145, 0.68, 0.036], [-0.4765, 0.52, 0.145, 0.78, 0.036], [-0.5, 0.6, 0.145, 0.9, 0.037], [-0.503, 0.63, 0.145, 0.95, 0.037]]
const rear = { rear: SECOND, shade: 0.8 }
const shellSkin = () => [
  skin(bucket, { thick: 0.022, round: [0.1, 0.075], mid: 8, ...rear }), skin(skirt, { thick: 0.012, round: [0.05, 0], mid: 2, cols: 8, turns: 2, sides: [-1], ...rear }), skin(panel.map(([y, ...rest]) => [y - 0.002, ...rest]), { thick: 0.01, round: [0.035, 0.035], mid: 2, cols: 4, sides: [-1], turns: 2, ...rear }),
  tube({ at: [0.215, -0.528, 0.435], high: 0.085, r: [0.038, 0.048], wall: 0.004, part: BLACK, light: [1, 0.3] })
]
const shellFar = () => [skin(bucket, { thick: 0.022, round: [0.09, 0.07], mid: 3, cols: 4, turns: 1, corner: [0, 0.5, 1], seen: 4, ...rear }), skin(skirt, { thick: 0.012, round: [0.05, 0], mid: 1, cols: 4, turns: 0, corner: [0, 1], sides: [-1], ...rear })]
function shellLeg(make) {
  const line = make.fine ? [[-0.3, 0.39], [-0.4, 0.31], [-0.45, 0.16], [-0.44, 0]] : [[-0.36, 0.38], [-0.44, 0]]
  for (const s of both) line.slice(1).forEach((q, i) => make.leg([s * 0.055, ...line[i]], [s * 0.055, ...q], 0.011, BLACK, 1))
}

function tipup(make) {
  for (const s of both) make.box([s * 0.232, -0.38, 0.2], [0.012, 0.06, 0.2], BLACK, 0.7)
}
const tipupSkin = (open, level) => [
  skin([[TOP + 0.12, 0.33, 0.225, 0.45, 0.01], [TOP + 0.075, 0.5, 0.228, 0.8, 0.022], [TOP + 0.045, 0.63, 0.229, 1, 0.022], [TOP + 0.03, 0.72, 0.229, 1.1, 0.016]], { thick: 0.05, round: [0.03, 0.06], mid: 4, shade: 0.7, ...level }),
  open ? skin([[-0.015, 0.425, 0.216, 0.95, 0], [-0.06, 0.437, 0.218, 1, 0.005], [-0.2, 0.43, 0.22, 0.85, 0.016], [-0.4, 0.41, 0.215, 0.45, 0.012]], { thick: 0.045, round: [0.06, 0.03], mid: 4, ...level })
    : skin([[-0.36, 0.25, 0.205, 0.3, 0.004], [-0.335, 0.36, 0.215, 0.45, 0.014], [-0.345, 0.5, 0.215, 0.6, 0.014], [-0.37, 0.61, 0.21, 0.9, 0]], { thick: 0.045, round: [0.03, 0.06], mid: 4, shade: 0.8, ...level })
]
const cups = sides => make => { make.leg([0.247, -0.13, 0], [0.247, -0.13, 0.32], 0.014, SECOND, 0.6); for (const s of sides) { const x = 0.247 + s * 0.055; for (const [a, b] of [[0.045, 0.02], [0.034, 0.034], [0.02, 0.045]]) make.box([x, -0.13, 0.35], [a, b, 0.035], SECOND, 1); make.box([x, -0.13, 0.384], [0.024, 0.024, 0.003], BLACK, 0.5) } }

function upper(make) {
  make.box([0, -0.4, 0.2], [0.05, 0.05, 0.2], BLACK, 0.7)
}
const upperSkin = (open, level = {}) => [
  skin([[TOP + 0.11, 0.36, 0.2, 0.5, 0.01], [TOP + 0.075, 0.5, 0.222, 0.75, 0.022], [TOP + 0.03, 0.68, 0.226, 0.95, 0.026], [TOP, 0.84, 0.22, 1.1, 0.016]], { thick: 0.032, round: [0.05, 0.15], mid: 4, rear: SECOND, shade: 0.8, ...level }),
  skin([[-0.03, 0.42, 0.21, 1, 0.001], [-0.07, 0.428, 0.213, 1, 0.006], [-0.14, 0.428, 0.215, 1, 0.013], [-0.3, 0.41, 0.215, 0.7, 0.016], [-0.44, 0.405, 0.2, 0.5, 0.01]], { thick: 0.035, round: [0.07, 0.04], mid: 5, ...level })
]
function executive(make) {
  make.shell([[TOP + 0.17, 0.42, 0.255, 0.5], [TOP + 0.12, 0.58, 0.27, 0.85], ...corner(TOP + 0.06, 0.86, 0.275, 0.1)], { thick: 0.15, hollow: 0.02, shade: 0.75 })
  make.box([0, -0.18, 0.37], [0.25, 0.24, 0.07], COLOUR, 1); make.box([0, -0.25, 0.15], [0.17, 0.17, 0.15], BLACK, 0.7)
}
function plain(make) {
  make.shell([[-0.44, 0.42, 0.21, 0.5], [-0.47, 0.55, 0.222, 0.85], [-0.52, 0.75, 0.22, 1.1]], { thick: 0.03, hollow: 0.012, shade: 0.75 }); make.shell([[-0.06, 0.42, 0.2, 1], [-0.2, 0.43, 0.22, 0.9], [-0.45, 0.42, 0.21, 0.5]], { thick: 0.03 })
  for (const s of both) for (const y of [-0.1, -0.44]) make.leg([s * 0.18, y, 0.42], [s * 0.2, y, 0], 0.012, BLACK, 0.8)
}

const back = (half, [low, high], round = 0.16, lean = 0.08) => ({ from: [0.25 - lean, low], to: [0.25, high], half: [half, half], round }), seat = (half, z) => ({ from: [-0.23, z], to: [0.17, z - 0.02], half: [half, half], flat: true })
const lip = (half, [low, high]) => ({ from: [-0.22, low], to: [-0.23, high], half: [half, half] })
const shadow = { ...lip(0.23, [0.1, 0.28]), colour: 0x332a2d }
const head = { ...back(0.2, [0.63, 0.84], 0.3), from: [0.2, 0.63], half: [0.222, 0.2] }, shoulders = { from: [0.15, 0.4], to: [0.2, 0.63], half: [0.245, 0.245] }
const forms = {
  shell: { draw: [shell, shellLeg], skins: shellSkin, plain: shellFar, sheets: [back(0.225, [0.4, 0.635], 0.2), seat(0.215, 0.43), { ...lip(0.21, [0.28, 0.43]), tone: 0.85 }, shadow], second: ['seat_shell_leg', 'seat_shell_cup'] },
  tipup: { draw: [tipup], tag: .64, fold: true, skins: tipupSkin, plain: open => tipupSkin(open, { mid: 1, cols: 4, turns: 1, corner: [0, 1] }), sheets: [back(0.23, [0.36, 0.72], 0.14), { from: [0.05, 0.25], to: [0.08, 0.56], half: [0.2, 0.215], round: 0.2, under: true }], second: ['seat_number_plate'] },
  upper: { draw: [upper], skins: upperSkin, plain: open => upperSkin(open, { mid: 1, cols: 4, turns: 1, corner: [0, 1] }), sheets: [head, shoulders, seat(0.22, 0.43), lip(0.23, [0.35, 0.43]), { ...shadow, to: [-0.23, 0.35], half: [0.25, 0.25], colour: 0x3a3c40 }] },
  executive: { draw: [executive], tag: .76, sheets: [back(0.275, [0.4, 0.86], 0.22, 0.12), { from: [-0.3, 0.3], to: [-0.3, 0.44], half: [0.25, 0.25], under: true }, { ...seat(0.25, 0.44), from: [-0.3, 0.44] }], second: ['seat_number_plate'] },
  plain: { draw: [plain], sheets: [back(0.22, [0.42, 0.75], 0.08), seat(0.21, 0.43)] }
}
for (const [name, sides] of [['tipup_cups', both], ['tipup_cup', [-1]]]) forms[name] = { ...forms.tipup, draw: [...forms.tipup.draw, cups(sides)], second: [...forms.tipup.second, 'seat_cup_pair'] }
const order = Object.keys(forms), paint = hex => albedo(parseInt(hex.slice(1), 16), 1.4)

export const CHAIRS = Object.fromEntries(Object.entries(stadium.shell.chairs.kinds).map(([kind, { colour, near = colour, rear, second = rear ?? near, under = colour, form }]) => [kind, { form, base: paint(near), second: paint(second), far: { colour: paint(colour), sheets: forms[form].sheets.map(sheet => ({ ...sheet, rear: sheet.colour ? undefined : paint(sheet.flat ? near : rear ?? near), ...sheet.under ? { colour: paint(under) } : {} })) } }]))
// 椅子の形の番号。place は、並びの右から数えた番号（0 から）。飲み物入れは、椅子の右わきに付く。右から2つずつの組の間に2つ組、1つ余った左の端の椅子の右に1つ。
export const setOf = (kind, place, count) => { const { form } = CHAIRS[kind]; return order.indexOf(form !== 'tipup' ? form : place % 2 ? 'tipup_cups' : place && place + 1 === count ? 'tipup_cup' : form) }
export const chairSets = () => order.map(name => {
  const { draw, fold = false, skins, plain, tag } = forms[name], set = chairSet((make, open) => draw.forEach(part => part(make, open)), fold)
  const near = open => {
    const [first, ...rest] = open ? set.open : set.folded
    const list = [skins ? dressed(first, skins(open)) : first, ...plain ? rest.map(g => dressed(g, plain(open))) : rest]
    return tag ? list.map(g => labelSeat(g, [{ x: -.14, z: tag, width: .07, height: .04, side: 1 }])) : list
  }
  const open = near(true)
  return { open, folded: fold ? near(false) : open }
})
export const fitted = [...new Set(order.flatMap(name => forms[name].second ?? []))]
