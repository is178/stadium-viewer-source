import { chairSet, PALE, BLACK } from '../../src/detail/chair-maker.js'
import { hash } from '../../src/detail/random.js'
import { benches, looks } from './rows.js'

function chair(back) {
  return chairSet(make => {
    make.shell([[.065, .41, .17, .86], [.04, .45, .20, 1], [-.13, .44, .2, .91], [-.29, .45, .2, .82], [-.335, .45, .185, .93]], { thick: .025, hollow: .008 })
    if (back) make.shell([[-.315, .46, .184, .7], [-.33, .56, .2, .82], [-.362, .755, .2, 1], [-.37, .79, .17, 1]], { thick: .027, hollow: .026 })
    make.box([0, -.13, .22], [.042, .06, .21], BLACK, .72)
    make.box([0, -.13, .022], [.14, .085, .022], BLACK, .84)
    if (make.fine) make.box([0, back ? -.384 : .022, back ? .732 : .454], [.034, .004, .014], PALE, .88)
  }, false)
}

export function crowd() {
  const seats = []
  for (const { group, row, stand, angle, line } of benches) group.forEach((s, place) => {
    const a = angle(s), cheer = stand === 'back' && s.number > 210
    const team = stand === 'main' && s.number > 310 ? 'away' : 'home'
    const middle = stand === 'main' && Math.abs(s.x) < 35
    const demand = cheer ? .48 : middle ? .21 : stand === 'back' ? .13 : -.08
    const want = .6 * hash(line, place, 7) + .4 * hash(row >> 1, s.number >> 2, 9) + demand
    seats.push({ p: [s.x, s.y, s.floor], f: [-Math.sin(a), Math.cos(a)], line, place, row, tone: stand, want, parts: [stand], team, fans: cheer ? .95 : .55, cheer, chair: +(stand === 'back') })
  })
  return { seats: seats.sort((a, b) => b.want - a.want), dyed: 100,
    chair: { eye: 0, colour: ({ tone }) => looks[tone].colour, sets: [chair(true), chair(false)] } }
}
