import { stadium } from './geometry.js'
import { BLACK, chairSet, COLOUR, noChair, PALE, SECOND } from '../../src/detail/chair-maker.js'
import { skins } from './skin.js'
import { albedo } from '../../src/detail/shade.js'

// 原点は座る人の足もとで、席の印（目の真下）は、それより 0.28 m 後ろ。
export const EYE = -0.28
const both = [-1, 1], round = n => Array.from({ length: n }, (_, i) => i / n * 2 * Math.PI)

const rest = [[-0.29, 0.46, 0.186, 0.6], [-0.325, 0.54, 0.194, 0.85], [-0.355, 0.63, 0.196, 0.95], [-0.385, 0.72, 0.196, 1], [-0.408, 0.81, 0.196, 1.05]]
const pan = [[-0.31, 0.465, 0.18, 0.55], [-0.22, 0.43, 0.195, 0.75], [-0.08, 0.428, 0.2, 0.95], [0.05, 0.44, 0.2, 1.05], [0.095, 0.422, 0.194, 0.95]]
const apron = [[-0.328, 0.5, 0.192, 1], [-0.326, 0.46, 0.191, 0.95], [-0.318, 0.4, 0.186, 0.82], [-0.295, 0.355, 0.17, 0.6]]
const pipeHalf = 0.222, rails = [[-0.27, 0.39], [-0.04, 0.385]]
const foot = [
  [-0.284, 0.383, -0.197, 0.331], [-0.264, 0.396, -0.163, 0.346], [-0.057, 0.392, -0.12, 0.345],
  [-0.027, 0.379, -0.092, 0.331], [-0.042, 0.321, -0.087, 0.303], [-0.096, 0.219, -0.146, 0.203],
  [-0.179, 0.117, -0.182, 0.156], [-0.221, 0.01, -0.204, 0.127], [-0.274, 0.01, -0.215, 0.148],
  [-0.226, 0.153, -0.194, 0.213], [-0.218, 0.24, -0.189, 0.271], [-0.226, 0.311, -0.192, 0.305]
]
const plain = (dip, cup, end, legged) => skin => {
  const { fine } = skin, soft = { cols: fine ? 8 : 4, mid: fine ? 3 : 1, turns: fine ? 4 : 1 }
  skin.sheet(rest, { thick: 0.023, round: 0.023, sag: dip, hollow: 0.028, front: SECOND, rear: COLOUR, edge: SECOND, shade: 1, lip: 5.1, ...soft })
  skin.sheet(pan, { thick: 0.024, round: 0.04, hollow: 0.014, flip: -1, front: SECOND, rear: COLOUR, shade: 0.55, lip: 1.48, ...soft })
  skin.sheet(apron, { thick: 0.012, round: 0.07, hollow: -0.026, sides: [1], shade: 0.9, ...soft })
  skin.cup([0.146, -0.402, 0.47], 0.043, 0.088, cup, cup === PALE ? 0.12 : 0.8)
  if (!fine) return
  skin.niche(hull, [-0.004, 0.1], [0.405, 0.715], COLOUR, 0.94)
  skin.niche(hull, [0.146, 0.037], [0.5, 0.715], COLOUR, 0.6)
  skin.sheet([[-0.325, 0.326, 0.093, 0.32], [-0.357, 0.447, 0.094, 0.56], [-0.374, 0.505, 0.094, 0.68]], { thick: 0.004, round: 0.005, hollow: -0.011, flip: -1, front: COLOUR, cols: 4, mid: 1, turns: 1, sides: [1] })
  for (const x of [-0.084, 0.084]) for (const [y, z] of [[-0.365, 0.462], [-0.373, 0.491]]) skin.tube([x, y + 0.008, z], [x, y - 0.003, z], 0.006, PALE, 0.22, 1)
  for (const [y, z] of rails) skin.tube([-pipeHalf, y, z], [pipeHalf, y, z], 0.022, PALE, 0.28, end)
  if (legged) skin.frame(foot, 0.015, PALE)
}
const hull = { sheet: [[-0.296, 0.4, 0.186], [-0.304, 0.46, 0.191], [-0.309, 0.5, 0.192], ...rest.slice(1)], hollow: 0.028, thick: 0.023 }
const arc = 0.009, wave = t => 0.038 * Math.exp(-(((t - 0.45) / 0.28) ** 2)) + 0.012 * Math.exp(-((t / 0.3) ** 2)) + 0.02 * Math.max(0, t - 0.8) * 5
const pipes = (legged, cup) => make => {
  if (make.fine) make.box([0.146, -0.35, 0.502], [0.007, 0.0155, 0.01], cup, 0.19)
  else for (const [y, z] of rails) make.leg([-pipeHalf, y, z], [pipeHalf, y, z], 0.021, PALE, 0.35)
  if (!legged) return
  if (make.fine) return make.box([0, -0.25, 0.009], [0.039, 0.049, 0.009], PALE, 0.08)
  make.leg([0, -0.28, 0.36], [0, -0.02, 0.36], 0.018, PALE, 0.38); make.leg([0, -0.24, 0.36], [0, -0.17, 0.2], 0.022, PALE, 0.4); make.leg([0, -0.17, 0.2], [0, -0.25, 0], 0.022, PALE, 0.34)
}

function club(make) {
  make.shell([[-0.3, 0.44, 0.24, 0.5], [-0.34, 0.6, 0.265, 0.8], [-0.385, 0.84, 0.272, 0.95], [-0.41, 0.965, 0.268, 1.05]], { thick: 0.075, hollow: 0.02, front: COLOUR, rear: BLACK, shade: 0.9 })
  make.shell([[-0.472, 0.95, 0.274, 0.7], [-0.482, 0.972, 0.274, 0.9], [-0.466, 0.992, 0.272, 1.1], [-0.43, 0.999, 0.268, 1.15], [-0.395, 0.98, 0.262, 1]], { thick: 0.02, rear: COLOUR, shade: 1 })
  make.shell([[-0.32, 0.45, 0.235, 0.5], [-0.12, 0.46, 0.25, 0.85], [0.1, 0.47, 0.25, 1], [0.16, 0.42, 0.245, 0.9]].toReversed(), { thick: 0.1, hollow: 0.012 })
  for (const s of both) {
    make.box([s * 0.3, -0.14, 0.63], [0.034, 0.21, 0.018], BLACK, 1.1); make.leg([s * 0.3, 0.07, 0.625], [s * 0.3, 0.12, 0.5], 0.028, BLACK, 0.95); make.box([s * 0.3, -0.14, 0.4], [0.022, 0.2, 0.22], BLACK, 0.7)
  }
  make.box([0, -0.08, 0.2], [0.22, 0.16, 0.2], BLACK, 0.45); if (make.fine) make.box([0, -0.474, 0.885], [0.032, 0.004, 0.012], PALE, 1.1)
}
function swivel(make) {
  make.shell([[-0.27, 0.47, 0.2, 0.7], [-0.32, 0.62, 0.24, 0.9], [-0.37, 0.8, 0.235, 1], [-0.39, 0.9, 0.21, 1.1]], { thick: 0.022, hollow: 0.04, shade: 0.9 })
  make.shell([[0.18, 0.43, 0.23, 1], [0.12, 0.46, 0.245, 1], [-0.1, 0.455, 0.245, 0.9], [-0.27, 0.465, 0.21, 0.6]], { thick: 0.04, hollow: 0.012 })
  for (const s of both) { make.box([s * 0.275, -0.1, 0.66], [0.024, 0.15, 0.014], BLACK, 1.1); make.leg([s * 0.272, 0, 0.65], [s * 0.24, 0.02, 0.45], 0.014, BLACK, 0.8); make.leg([s * 0.272, -0.22, 0.65], [s * 0.23, -0.2, 0.46], 0.014, BLACK, 0.8) }
  make.leg([0, -0.06, 0.43], [0, -0.06, 0.03], 0.03, PALE, 0.55)
  const at = (a, r) => [r * Math.cos(a), -0.06 + r * Math.sin(a), 0.02], ring = round(make.fine ? 10 : 5); for (const a of ring) make.leg(at(a, 0.05), at(a, 0.24), 0.02, BLACK, 0.8)
}
function simple(make) {
  make.shell([[-0.29, 0.46, 0.19, 0.6], [-0.33, 0.62, 0.21, 0.9], [-0.37, 0.8, 0.205, 1.1]], { thick: 0.03, hollow: 0.02, shade: 0.85 }); make.shell([[0.14, 0.42, 0.205, 1], [0.1, 0.45, 0.21, 1], [-0.1, 0.445, 0.21, 0.9], [-0.3, 0.45, 0.19, 0.5]], { thick: 0.035 })
  for (const s of both) { make.leg([s * 0.18, 0.08, 0.43], [s * 0.2, 0.12, 0], 0.012, PALE, 0.6); make.leg([s * 0.18, -0.26, 0.6], [s * 0.2, -0.32, 0], 0.012, PALE, 0.6) }
}

const sheets = (half, seat, top, lean = [0.05, 0.138], round = 0.08) => [{ from: [-0.375, seat], to: [0.03, seat - 0.005], half: [half, half - 0.01], flat: true }, { from: [lean[0], seat - 0.08], to: [lean[1], top - 0.015], half: [half - 0.03, half], round, back: true }]
const ordinary = sheets(0.2, 0.44, 0.8), forms = { club: { draw: club, sheets: sheets(0.27, 0.47, 1, [0.04, 0.16], 0.06) }, swivel: { draw: swivel, sheets: sheets(0.24, 0.46, 0.9, [0.02, 0.11], 0.2) }, simple: { draw: simple, sheets: sheets(0.21, 0.45, 0.8, [0.02, 0.09], 0.1) } }
const supports = [['', false, 0], ['_leg', true, 0], ['_right', false, 1], ['_left', false, -1], ['_left_leg', true, -1], ['_single', true, 2]]
for (const [name, dip, cup] of [['plain', arc, PALE], ['wave', wave, COLOUR]]) for (const [more, legged, end] of supports) forms[name + more] = { draw: pipes(legged, cup), dress: plain(dip, cup, end, legged), sheets: ordinary }
const TIGHT = 0.62; forms.club_slim = { ...forms.club, wide: 0.5 / TIGHT }
const order = Object.keys(forms)

const paint = (hex, light) => albedo(parseInt(hex.slice(1), 16), light)
export const CHAIRS = Object.fromEntries(Object.entries(stadium.shell.chairs.kinds).map(([kind, { colour, second, near = second, light, form }]) => {
  const base = paint(colour, light), pale = paint(second, light), cloth = paint(near, light * 1.4), hull = form === 'club' ? albedo(0x17191c, light) : base
  return [kind, { form, base, cloth, far: { colour: pale, sheets: forms[form].sheets.map(({ back, ...sheet }) => back ? { ...sheet, rear: hull } : sheet) } }]
}))
// crowd.js の chair は、chairSets の何番目か。0 は、椅子の無い席（車いすと、rooms-fine.js が長いすを作った机の席）。i は通路で切れる所の右の端から、n は、そこの椅子の数。
export function setOf(kind, i, n, pitch) {
  const form = CHAIRS[kind]?.form; if (!form) return 0
  if (forms[`${form}_slim`] && pitch < TIGHT) return 1 + order.indexOf(`${form}_slim`)
  if (!forms[`${form}_leg`]) return 1 + order.indexOf(form)
  if (n === 1 || pitch > pipeHalf * 2) return 1 + order.indexOf(`${form}_single`)
  const leg = i % 3 === 1 || (i === n - 1 && n % 3 === 1)
  const end = i === 0 ? '_right' : i === n - 1 ? '_left' : ''
  return 1 + order.indexOf(form + end + (leg ? '_leg' : ''))
}
export const chairSets = () => [noChair, ...order.map(form => {
  const { draw, dress, wide } = forms[form], set = chairSet(draw, false); if (wide) for (const g of set.open) g.scale(wide, 1, 1); if (!dress) return set
  const list = set.open.map((g, far) => { const skin = skins(!far); dress(skin); return skin.onto(g) }); return { open: list, folded: list }
})]
