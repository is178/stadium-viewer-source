import { stadium } from './geometry.js'
import { BLACK, PALE, chairSet } from '../../src/detail/chair-maker.js'
import { labelSeat } from '../../src/detail/seat-label.js'
import { albedo } from '../../src/detail/shade.js'

const { kinds, eye_forward: forward } = stadium.shell.chairs

function mount(make, stool) {
  for (const side of [-1, 1]) {
    const x = side * (stool ? 0.104 : 0.132)
    make.box([x, -forward, 0.02], [0.031, 0.14, 0.018], PALE, 0.48)
    make.leg([x, -0.29, 0.03], [x, -0.215, 0.37], 0.021, PALE, 0.36)
    make.box([x, -forward, 0.36], [0.022, 0.157, 0.02], BLACK, 0.7)
    if (make.fine) {
      make.leg([x, -0.14, 0.03], [x, -0.23, 0.28], 0.014, PALE, 0.58)
      for (const y of [-0.11, -0.33]) make.box([x, y, 0.044], [0.009, 0.009, 0.006], BLACK, 0.7)
    }
  }
}

function back(make, vip) {
  const top = vip ? kinds.vip.height : kinds.blue.height
  make.shell([
    [0.008, 0.372, 0.175, 0.66], [0, 0.413, 0.201, 0.96], [-0.037, 0.431, 0.21, 1],
    [-0.16, 0.425, 0.215, 0.9], [-0.31, 0.412, 0.21, 0.57],
    [-0.372, 0.439, 0.205, 0.48], [-0.395, 0.55, 0.202, 0.77], [-0.392, 0.61, 0.208, 0.84],
    [-0.416, top - 0.068, 0.207, 0.94], [-0.433, top - 0.021, 0.193, 1], [-0.438, top, 0.15, 1]
  ], { thick: vip ? 0.047 : 0.021, hollow: 0.011, shade: 0.73 })
  mount(make, false)
}

function cup(make, vip) {
  const x = vip ? 0.231 : 0.134, y = vip ? -0.062 : -0.51, z = vip ? 0.622 : 0.48
  if (vip) {
    make.box([x, -0.324, 0.39], [0.021, 0.021, 0.225], BLACK, 0.94)
    make.box([x, -0.227, 0.62], [0.022, 0.17, 0.018], BLACK, 0.84)
  } else make.box([x, -0.45, z - 0.02], [0.024, 0.047, 0.012], BLACK, 1.1)
  const at = (i, dz) => [x + 0.046 * Math.sin(i * Math.PI / 6), y + 0.046 * Math.cos(i * Math.PI / 6), z + dz]
  for (let i = 0; i < 12; i++) {
    make.leg(at(i, 0), at(i + 1, 0), 0.006, BLACK, 0.95)
    if (i % 3 === 0) make.leg(at(i, 0), at(i, -0.084), 0.005, BLACK, 1)
  }
  make.box([x, y, z - 0.083], [0.046, 0.045, 0.005], BLACK, 0.9)
}

function stool(make) {
  const h = kinds.stool.height
  make.shell([[-0.02, h - 0.05, 0.152, 0.8], [-0.03, h - 0.014, 0.174, 1],
    [-0.075, h, 0.19, 1], [-0.24, h - 0.01, 0.194, 0.91], [-0.37, h, 0.184, 1],
    [-0.40, h - 0.012, 0.17, 0.91], [-0.409, h - 0.04, 0.151, 0.81]], { thick: 0.026, hollow: 0.012 })
  mount(make, true)
  make.box([0, -0.348, 0.292], [0.07, 0.012, 0.044], PALE, 0.96)
}

export const setOf = ({ group }, tone) => tone === 'stool' ? 1 : tone === 'vip' ? 3 : group === 'centre' ? 2 : 0

export function chairSets() {
  return [0, 1, 2, 3].map(kind => {
    const vip = kind === 3
    const { open } = chairSet(make => {
      if (kind === 1) return stool(make)
      back(make, vip)
      if (kind >= 2) cup(make, vip)
    }, false)
    const tag = kind === 1 ? { z: 0.292, width: 0.112, height: 0.06 }
      : { z: (vip ? kinds.vip : kinds.blue).height - 0.052, width: 0.084, height: 0.037 }
    const labelled = open.map(g => labelSeat(g, [{ ...tag, side: -1, oval: kind === 1 }]))
    return { open: labelled, folded: labelled }
  })
}

export const looks = Object.fromEntries(Object.entries(kinds).map(([name, { colour, height }]) => {
  const low = name === 'stool'
  const sheets = [{ from: [-0.215, 0.41], to: [0.18, 0.42], half: low ? [0.182, 0.19] : [0.20, 0.21], flat: true, round: 0.12 }]
  if (!low) sheets.push({ from: [0.15, 0.405], to: [0.22, height], half: [0.201, 0.209], round: 0.19 })
  return [name, { colour: albedo(colour, low ? 1.5 : 1.2), sheets }]
}))
