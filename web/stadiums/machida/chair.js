import { colours, forms } from './rows.js'
import { BLACK, chairSet, SECOND } from '../../src/detail/chair-maker.js'
import { albedo } from '../../src/detail/shade.js'

export const EYE = -.22
const types = Object.entries(forms)

function mould(make, { half, front: [lip, height], rear: [end, top] }) {
  const y = back => EYE - back
  const thickness = .036, base = height - thickness / 2, pan = top > height ? .14 : end
  make.shell([
    [y(lip), base - .041, half - .018, .67],
    [y(lip + .012), base - .012, half - .006, .94],
    [y(lip + .045), base, half, 1],
    [y(-.08), base, half, .88],
    [y(.045), base, half, .74],
    [y(pan - .018), base, half - .008, .65],
    [y(pan), base - .009, half - .02, .55]
  ], { thick: thickness, hollow: .009 })
  if (top > height) {
    const thick = .02, hollow = .014, back = y(end) + hollow + thick / 2
    make.shell([
      [y(.13), height - .025, half - .022, .5],
      [y(.136), height + .04, half - .012, .65],
      [y(.15), height + .13, half, .82],
      [y(.17), top - .12, half, .94],
      [back, top - .05, half, 1],
      [back, top - .016, half - .009, 1],
      [back, top, half - .035, 1.12]
    ], { thick, hollow, shade: .8 })
  }

  const rail = height - .065
  make.box([0, y(-.03), rail], [half - .02, .034, .025], SECOND, .7)
  for (const side of [-1, 1]) {
    const x = side * (half - .065)
    make.box([x, y(-.03), rail / 2], [.019, .027, rail / 2], SECOND, .58)
    make.box([x, y(-.03), rail + .016], [.017, .14, .016], BLACK, .75)
    if (make.fine) make.box([x, y(-.03), .009], [.035, .092, .009], SECOND, .5)
  }
}

export const chairSets = () => types.map(([, form]) => chairSet(make => mould(make, form), false))

export const CHAIRS = Object.fromEntries(types.map(([kind, { face, half, front, rear }], set) => {
  const base = albedo(colours[face]), [lip, height] = front, backed = rear[1] > height
  const sheets = [
    { from: [lip, height - .06], to: front, half: [half - .015, half], tone: .72 },
    { from: front, to: backed ? [.14, height] : rear, half: [half, half - .01], flat: true }
  ]
  if (backed) sheets.push({ from: [.13, height - .025], to: rear, half: [half - .015, half], round: .13 })
  return [kind, { set, base, cloth: 0x59616a, far: { colour: base, sheets } }]
}))
