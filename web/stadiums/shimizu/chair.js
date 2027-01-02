import { BLACK, chairSet, COLOUR, PALE, SECOND } from '../../src/detail/chair-maker.js'
import { albedo } from '../../src/detail/shade.js'
import { stadium } from './geometry.js'
import { height } from './rows.js'

const forms = Object.keys(height), hinge = form => form === 'fold' || form === 'pad'
function draw(make, form, open) {
  const top = height[form], pad = form === 'pad', half = pad ? 0.24 : 0.191
  make.box([0, 0, 0.17], [0.035, 0.05, 0.17], PALE, 0.48)
  make.box([0, 0, 0.33], [half, 0.03, 0.025], BLACK, 0.82)
  if (form === 'bench') {
    for (const offset of [-0.12, 0, 0.12]) make.box([0, offset, top - 0.025], [0.221, 0.058, 0.025], COLOUR, 0.91)
    return
  }
  const width = half - 0.012
  const pan = [[0.26, 0.36, width - 0.02, 0.7], [0.23, 0.42, width, 1], [0.12, 0.435, width, 1], [-0.09, 0.42, width, 0.78], [-0.14, 0.44, width - 0.01, 0.67]]
  const folded = [[0.06, 0.36, width, 0.6], [0.05, 0.49, width, 0.78], [0.01, 0.64, width, 1], [-0.014, 0.68, width - 0.04, 0.92]]
  make.shell(open ? pan : folded, { thick: pad ? 0.065 : 0.028, hollow: 0.016 })
  if (form === 'pan') return
  make.shell([[-0.095, 0.35, width, 0.42], [-0.117, 0.49, half, 0.75], [-0.149, top - 0.07, half, 0.94],
    [-0.156, top - 0.029, half - 0.008, 1], [-0.16, top - 0.009, half - 0.025, 1.03], [-0.16, top, half - 0.064, 1.04]], { thick: pad ? 0.062 : 0.018, hollow: 0.027, rear: pad ? SECOND : COLOUR })
  for (const side of [-1, 1]) {
    make.leg([side * width, 0, 0.32], [side * width, -0.115, 0.48], 0.014, BLACK, 1)
    if (pad) make.box([side * half, 0, 0.63], [0.027, 0.175, 0.022], SECOND, 0.88)
  }
  if (!make.fine || !hinge(form)) return
  make.box([0, -0.158, top - 0.052], [0.031, 0.005, 0.017], BLACK, 1)
  const rim = i => [0.154 + 0.041 * Math.cos(i * Math.PI / 5), -0.209 + 0.041 * Math.sin(i * Math.PI / 5), 0.48]
  for (let i = 0; i < 10; i++) make.leg(rim(i), rim(i + 1), 0.005, BLACK, 1)
  make.box([0.154, -0.19, 0.408], [0.038, 0.052, 0.006], BLACK, 1)
  make.box([0.154, -0.155, 0.44], [0.014, 0.012, 0.043], BLACK, 1)
}

// 観客の原点は足もと。座席表の印からピッチ側へずらした分だけ、椅子を足の後ろに置く。
export const foot = 0.25
export const chairSets = () => forms.map(form => {
  const set = chairSet((make, open) => draw(make, form, open), hinge(form))
  for (const mesh of new Set([...set.open, ...set.folded])) mesh.translate(0, -foot, 0)
  return set
})
export const chairs = Object.fromEntries(Object.entries(stadium.shell.chairs.kinds).map(([name, { colour, form }]) => {
  const base = albedo(parseInt(colour.slice(1), 16)), w = form === 'bench' ? 0.22 : 0.19
  const sheets = [{ from: [-0.24, 0.41], to: [0.14, 0.44], half: [w, w], flat: true }]
  if (height[form] > 0.45) sheets.push({ from: [0.09, 0.35], to: [0.16, height[form]], half: [w, w], round: 0.29 })
  return [name, { set: forms.indexOf(form), base, far: { colour: base, sheets } }]
}))
