import { stadium } from './geometry.js'
import { skins } from './skin.js'
import { BLACK, chairSet, COLOUR, noChair, PALE, SECOND } from '../../src/detail/chair-maker.js'
import { albedo } from '../../src/detail/shade.js'

const { kinds, reach } = stadium.shell.chairs, both = [-1, 1], WIDE = 0.227
export const FOOT_AT = -0.15
const rows = list => list.map(([s, ...more]) => [FOOT_AT - s, ...more]), y = s => FOOT_AT - s

const { top } = kinds.seat_chair, HOLLOW = 0.03, LIP = 0.028, SAG = 0.025, high = reach - HOLLOW - LIP
const back = rows([[high - 0.08, 0.38, 0.196, 0.55], [high - 0.07, 0.48, 0.205, 0.7], [high - 0.045, 0.62, 0.21, 0.85], [high - 0.018, 0.75, 0.21, 0.95], [high, top, 0.208, 1.1]])
const folded = rows([[0.02, 0.37, 0.17, 0.5], [0.006, 0.45, 0.188, 0.7], [0.012, 0.62, 0.192, 0.9], [0.034, 0.76, 0.19, 1], [0.054, 0.855, 0.186, 1.1]])
const open = rows([[0.09, 0.4, 0.18, 0.4], [0.04, 0.395, 0.19, 0.6], [-0.08, 0.405, 0.194, 0.9], [-0.2, 0.41, 0.192, 1], [-0.25, 0.385, 0.185, 0.95]])
const flip = body => (skin, down) => {
  const { fine } = skin, turns = fine ? 5 : 1, mid = fine ? 3 : 1
  skin.sheet(back, { thick: 0.014, round: 0.06, sag: SAG, hollow: HOLLOW, band: fine && [0.035, LIP, 0.72], tag: [-0.065, 0.005], cols: fine ? 14 : 2, mid, turns, shade: 0.8, lip: 1.9 })
  if (down) skin.sheet(open, { thick: 0.035, round: 0.06, hollow: 0.012, flip: -1, cols: fine ? 6 : 2, mid, turns, lip: 1.4 })
  else skin.sheet(folded, { thick: 0.035, round: 0.12, cols: fine ? 8 : 2, mid, turns, shade: 1, lip: 1.9 })
  if (fine) {
    skin.cup([0.207, y(0.15), 0.46], 0.045, 0.09, body, 0.75)
    for (const s of both) for (const z of [0.33, 0.5]) skin.bolt([s * 0.2, y(0.114), z], 0.007)
  }
}
const brackets = (make, body) => {
  if (make.fine) {
    make.box([.207, y(.114), .456], [.019, .023, .006], body, .68)
    make.box([.207, y(.116), .478], [.017, .006, .02], body, .72)
  }
  for (const s of both) { make.box([s * 0.2, y(0.1), 0.41], [0.022, 0.014, 0.125], body, 0.8); make.box([s * 0.2, y(0.03), 0.37], [0.012, 0.07, 0.05], body, 0.7) }
}
const beams = (body, legged) => make => {
  brackets(make, body)
  for (const [s, z] of [[0.09, 0.3], [-0.11, 0.33]]) make.box([0, y(s), z], [WIDE, 0.028, 0.03], SECOND, 0.41)
  if (legged) { make.box([WIDE, y(0.09), 0.15], [0.03, 0.02, 0.15], SECOND, 0.54); make.box([WIDE, y(-0.01), 0.275], [0.02, 0.1, 0.02], SECOND, 0.48) }
}
const arm = legged => make => { brackets(make, COLOUR); if (legged) { make.leg([WIDE, y(-0.09), 0.33], [WIDE, y(0.19), 0.26], 0.022, SECOND, 0.9); make.box([WIDE, y(0.19), 0.2], [0.03, 0.01, 0.09], SECOND, 0.8) } }

const tall = kinds.seat_corner_chair.top, shell = rows([[reach - 0.1, 0.36, 0.17, 0.6], [reach - 0.085, 0.48, 0.186, 0.8], [reach - 0.05, 0.64, 0.196, 0.95], [reach - 0.02, tall - 0.06, 0.196, 1], [reach, tall, 0.186, 1.05]])
function box(make, down) {
  for (const s of both) { make.leg([s * WIDE, y(0.12), 0.58], [s * WIDE, y(-0.12), 0.55], 0.014, COLOUR, 0.95); make.leg([s * WIDE, y(-0.02), 0.55], [s * WIDE, y(0.05), 0.33], 0.014, COLOUR, 0.7) }
  if (down) make.shell(rows([[-0.25, 0.33, 0.18, 0.9], [-0.24, 0.4, 0.19, 1], [-0.05, 0.4, 0.19, 0.85], [0.12, 0.4, 0.18, 0.5]]), { thick: 0.06, hollow: 0.008, rear: SECOND })
  else { make.box([0, y(0), 0.55], [0.186, 0.045, 0.185], SECOND, 1); make.box([0, y(-0.046), 0.56], [0.15, 0.004, 0.14], SECOND, 0.8) }
}
function corner(skin) {
  const { fine } = skin
  skin.sheet(shell, { thick: 0.02, round: 0.13, hollow: 0.018, cols: fine ? 8 : 2, mid: fine ? 3 : 1, turns: fine ? 5 : 1, shade: 0.85, lip: 1.1 })
  skin.label([0, y(reach - 0.035), tall - 0.055], [0.028, 0, 0], [0, -0.004, 0.02], PALE, 1.4)
}

const forms = {
  flip_beam: [beams(COLOUR, false), flip(COLOUR)], flip_beam_leg: [beams(COLOUR, true), flip(COLOUR)], flip_arm: [arm(false), flip(COLOUR)], flip_arm_leg: [arm(true), flip(COLOUR)],
  dyed_beam: [beams(BLACK, false), flip(BLACK)], dyed_beam_leg: [beams(BLACK, true), flip(BLACK)], box_arm: [box, corner]
}, order = Object.keys(forms)
const tag = { from: [reach + 0.002, top - 0.056], to: [reach + 0.004, top - 0.03], half: [0.035, 0.035], colour: 0xb9bcbd }
const flipSheets = (second, beam) => [
  { from: [reach - 0.08, 0.38], to: [reach, top], half: [0.196, 0.21], round: 0.12, rim: [0.06, 0x54575e] },
  { from: [0.02, 0.37], to: [0.054, 0.855], half: [0.175, 0.19], round: 0.22, tone: 1.15 }, tag,
  ...beam ? [{ from: [0.11, 0.27], to: [0.11, 0.33], half: [0.3, 0.3], colour: second }] : []
]
const boxSheets = second => [{ from: [reach - 0.1, 0.36], to: [reach, tall], half: [0.18, 0.196], round: 0.25 }, { from: [-0.045, 0.36], to: [-0.045, 0.735], half: [0.186, 0.186], round: 0.05, colour: second }]

const paint = (hex, light) => albedo(parseInt(hex.slice(1), 16), light)
export const CHAIRS = {
  standing: { base: 0, cloth: 0 },
  ...Object.fromEntries(Object.entries(kinds).map(([kind, { form, feet, colour, second, light }]) => {
    const [base, cloth] = [colour, second].map(hex => paint(hex, light))
    return [kind, { form: `${form}_${feet}`, base, cloth, far: { colour: paint(colour, light * 0.7), sheets: form === 'box' ? boxSheets(cloth) : flipSheets(cloth, feet === 'beam') } }]
  }))
}
// crowd.js の chair は、chairSets の何番目か。i は、通路で切れる所の右の端から何番目か。
export function setOf(kind, i) {
  const { form } = CHAIRS[kind]
  return form ? 1 + order.indexOf(i % 2 && forms[`${form}_leg`] ? `${form}_leg` : form) : 0
}
export const chairSets = () => [noChair, ...order.map(name => {
  const [draw, dress] = forms[name]
  return Object.fromEntries(Object.entries(chairSet(draw)).map(([pose, list]) => [pose, list.map((g, far) => { const skin = skins(!far); dress(skin, pose === 'open'); return skin.onto(g) })]))
})]
