import { edgeOf, floorOf, stadium } from './geometry.js'
import { pen, sAt } from './pen.js'

const { shell: { rails: { desk, colours } }, centre: { desks, far: middle } } = stadium
export const light = { press_desks: parseInt(colours.press.slice(1), 16), 'press_desks:front': parseInt(colours.press.slice(1), 16), 'press_desks:end': 0x34353a }
export function build(add, fine = true) {
  const { band, fin } = pen(add), name = 'press_desks'
  for (const [x0, x1, from, to] of desks) for (let k = from; k <= to; k++) {
    const [a, b] = [x0, x1].map(x => sAt(x, middle)), [near, far] = desk.far.map(v => edgeOf(1, k) + v), floor = floorOf(1, k), top = floor + desk.high, under = top - desk.thick
    band(name, near, top, far, top, a, b); band(k === from ? name + ':front' : name, near, floor, near, top, a, b)
    if (!fine) continue
    band(name, near, under, far, under, a, b); band(name, far, under, far, top, a, b)
    for (const s of [a, b]) fin(name + ':end', s, near + 0.02, [floor, under], far, [floor, under])
  }
}
