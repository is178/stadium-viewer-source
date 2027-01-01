import { aisleHalf, behind, blocks, d, edgeOf, lap, stadium } from './geometry.js'
import { at, coarse, mix, pen, shift, straight, wallAt } from './pen.js'
import { slot, split, start, step, strip, turned, upperFloor, upperRuns, upperStep } from './steps.js'
import { pairs } from '../../src/pen.js'

const { aisles: lines, gates, upper: { rooms, screens, mouth, led, rear } } = stadium, half = aisleHalf(2)
const CROSS = 5, BEHIND = 7, LAST = 20
export const crossFloor = upperFloor(CROSS), crossFront = edgeOf(2, CROSS), crossBack = edgeOf(2, BEHIND)
export const mouths = Object.entries(gates.upper).map(([code, s]) => ({ code, s: turned(s), stand: code[0], centre: s > lines.M[17] && s < lines.M[7] }))
const mouthBeside = mouth.inner / 2 + mouth.wall, mouthOuter = mouthBeside + mouth.stair
export const upperLanes = ['M', 'S', 'B', 'N'].flatMap(area => lines[area].slice(0, -1).map((s, k) => { const wide = k ? half : d.border_stairs, [fore, aft] = [s, behind(s)].map(s => strip(s, wide, 0, 99)); return { s: turned(s), rear: turned(behind(s)), ...fore, at: far => (far > crossFront + 0.01 ? aft : fore).at(far), border: !k, mouth: mouths.find(m => Math.abs(m.s - turned(s)) < 0.02) } }))
const besideSeats = upperLanes.filter(l => l.mouth?.centre).flatMap(({ s }) => [-1, 1].map(way => { const middle = shift(s, way * 2.15, 32); return { s: middle, first: 10, ...strip(middle, 0.45, 0, 99) } })), rearLanes = [...upperLanes.filter(l => !l.mouth?.centre), ...besideSeats]

export const roomGaps = rooms.map(([low, high, k]) => slot(low, high, edgeOf(2, k), 99)), screenGaps = screens.map(([low, high]) => slot(low, high, crossBack, 99))
const mouthGaps = mouths.map(m => strip(m.s, mouthOuter, crossBack, mouth.back))
const fifthRows = blocks.filter(b => b.tier === 2 && b.lines.has(5)).map(b => { const runs = b.lines.get(5), low = Math.min(...runs.map(r => r.low)), high = Math.max(...runs.map(r => r.high)); return { low: turned(low), high: turned(low) + high - low } })

export function buildUpper(add, fine = true) {
  const draw = pen(add)
  for (const part of [treads, crossAisle, exits, frontWall, rearWalk]) part(draw, fine)
}

const seated = (runs, { low, high }) => { const s = (low[0] + high[0]) / 2; return runs.some(r => [0, lap].some(turn => s - turn > r.low && s - turn < r.high)) }
function treads(full, fine) {
  const draw = coarse(full, fine), gaps = [...roomGaps, ...screenGaps, ...mouthGaps]
  for (let k = 1; k <= LAST; k++) {
    if (k === CROSS || k === CROSS + 1) continue
    const far = upperStep(k), row = k > CROSS ? k - 1 : k, runs = upperRuns(k)
    for (const piece of split(far, gaps, k > 10 ? rearLanes : upperLanes)) {
      const bare = !seated(runs ?? [], piece)
      step(draw, [!bare ? 'upper_steps' : k < 11 ? 'upper_steps:dim' : 'upper_steps:bare', 'upper_aisles'], [piece], far, [k === 1 || k === BEHIND ? upperFloor(k) : upperFloor(k - 1), upperFloor(k), k === LAST ? rear : upperFloor(k + 1)], { n: 2, tread: 0.245, fine, row, runs: bare ? undefined : runs })
    }
  }
}

function crossAisle({ band, fin, sheet }, fine) {
  const middle = edgeOf(2, CROSS + 1), low5 = upperFloor(CROSS + 1), high = upperFloor(BEHIND), floor = 'upper_cross_aisle', wall = 'upper_cross_wall', all = [start, start + lap]
  const rises = fifthRows.map(r => slot(r.low, r.high, middle, crossBack + 1))
  band(floor, crossFront, upperFloor(CROSS - 1), crossFront, crossFloor, ...all); band(floor, crossFront, crossFloor, middle, crossFloor, ...all)
  for (const { low, high } of split([middle, crossBack], rises)) sheet(floor, middle, crossFloor, [low[0], high[0]], crossBack, crossFloor, [low[1], high[1]])
  for (const { low, high } of fifthRows) {
    band('upper_steps', middle, low5, crossBack, low5, low, high); band(wall, middle, crossFloor, middle, low5, low, high); band('upper_steps', crossBack, low5, crossBack, upperFloor(BEHIND), low, high)
    for (const s of [low, high]) fin(wall, s, middle, [crossFloor, low5], crossBack, [crossFloor, low5])
  }
  for (const p of split([crossBack, crossBack + 0.01], [...rises, ...mouthGaps, ...screenGaps])) band(wall, crossBack, crossFloor, crossBack, high, p.low[0], p.high[0])
  for (const [low, high2] of screens) { band(floor, crossBack, crossFloor, 30, crossFloor, low, high2); for (const s of [low, high2]) for (let k = BEHIND; edgeOf(2, k) < 30; k++) fin(wall, s, edgeOf(2, k), [crossFloor, upperFloor(k)], edgeOf(2, k + 1), [crossFloor, upperFloor(k)]) }
  if (fine) for (const { rear: s, mouth: open } of upperLanes) if (!open) for (let i = 1; i < 4; i++) {
    const level = mix(crossFloor, high, i / 4), front = crossBack - (4 - i) * 0.28, [a, b] = [-1, 1].map(way => shift(s, way * half, front))
    band('upper_aisles', front, crossFloor, front, level, a, b); band('upper_aisles', front, level, front + 0.28, level, a, b); for (const t of [a, b]) fin('upper_aisles', t, front, [crossFloor, level], crossBack, [crossFloor, level])
  }
}

function exits({ band, fin, quad }) {
  const { inner, wall, back, lid, top } = mouth, name = 'upper_mouths', dark = name + ':deep', landing = upperFloor(11), lip = upperFloor(BEHIND) + 0.75, steps = 10, deep = (back - crossBack) / steps
  for (const { s } of mouths) {
    const spot = (w, far, z) => at(shift(s, w, far), far, z), side = (name, w, from, to) => quad(name, { ...spot(w, from[0], from[1]), u: from[0] }, { ...spot(w, to[0], to[1]), u: to[0] }, { ...spot(w, to[0], to[2]), u: to[0] }, { ...spot(w, from[0], from[2]), u: from[0] })
    const flat = (name, w0, w1, [f0, z0], [f1, z1]) => quad(name, spot(w0, f0, z0), spot(w1, f0, z0), spot(w1, f1, z1), spot(w0, f1, z1)), edge = inner / 2
    flat(name, -edge, edge, [crossBack, crossFloor], [back, crossFloor]); flat(name + ':plate', -edge, edge, [back, lid], [back, top])
    quad(dark, ...[[-edge, crossFloor, 0], [edge, crossFloor, 0], [edge, lid, 1], [-edge, lid, 1]].map(([w, z, v]) => ({ ...spot(w, back, z), u: w, v })))
    flat(name + ':cap', -mouthBeside, mouthBeside, [back, top], [back + wall, top]); flat(name, -mouthBeside, mouthBeside, [back + wall, landing], [back + wall, top])
    for (const way of [-1, 1]) {
      const [near, far] = [way * edge, way * mouthBeside], outer = way * mouthOuter
      for (const w of [near, far]) side(name, w, [crossBack, crossFloor, lip], [back, crossFloor, top])
      flat(name + ':cap', near, far, [crossBack, lip], [back, top]); flat(name, near, far, [crossBack, crossFloor], [crossBack, lip]); side(name, far, [back, landing, top], [back + wall, landing, top])
      for (let k = BEHIND; edgeOf(2, k) < back - 0.1; k++) side('upper_cross_wall', outer, [edgeOf(2, k), crossFloor, upperFloor(k)], [Math.min(back, edgeOf(2, k + 1)), crossFloor, upperFloor(k)])
      for (let i = 0; i < steps; i++) {
        const [z0, z1] = [i, i + 1].map(k => mix(crossFloor, landing, k / steps)), from = crossBack + deep * i
        flat('upper_mouth_stairs', far, outer, [from, z0], [from, z1]); flat('upper_mouth_stairs', far, outer, [from, z1], [from + deep, z1])
        for (let k = BEHIND; edgeOf(2, k) < back; k++) { const [a, b, floor] = [Math.max(from, edgeOf(2, k)), Math.min(from + deep, edgeOf(2, k + 1)), upperFloor(k)]; if (b > a && z1 > floor) side('upper_mouth_stairs', outer, [a, floor, z1], [b, floor, z1]) }
      }
    }
  }
}

export const bandFar = 22, wallFar = 22.16
const cuts = led.spans.flat().map(turned).sort((a, b) => a - b), [ledLow, ledTop] = led.z
export const frontRuns = pairs([start, ...cuts, start + lap]).map(([from, to], i) => i % 2 ? { from, to, far: wallFar, low: 13.55 } : { from, to, far: bandFar, low: d.band_bottom })
const face = 'upper_front_wall', top = d.upper_wall_top, { inner, fold, line } = stadium.upper.front, rim = [[wallFar, top, face], [inner, fold, face], [inner, line, face + ':in'], [inner, d.upper_floor]]
const sections = { [bandFar]: [[bandFar, d.band_bottom, 'upper_band_lip'], [bandFar, ledLow, 'upper_band_wall'], [bandFar, ledTop, face], [bandFar, top, face + ':cap'], ...rim], [wallFar]: [[wallFar, 13.55, 'upper_band_wall'], ...rim] }
function frontWall({ band, quad, sweep }) {
  for (const { from, to, far } of frontRuns) sweep(face, from, to, sections[far], straight)
  for (const s of cuts) quad(face, { ...wallAt(s, bandFar, d.band_bottom), u: 0 }, { ...wallAt(s, wallFar, d.band_bottom), u: 0.16 }, { ...wallAt(s, wallFar, top), u: 0.16 }, { ...wallAt(s, bandFar, top), u: 0 })
  band('upper_front_walk', 22.34, d.upper_floor, d.upper_edge, d.upper_floor, start, start + lap)
  for (const span of led.spans) for (const [a, b] of pairs(straight(...span))) for (const [f0, z0, f1, z1] of [[-0.03, ledLow, -0.03, ledTop], [-0.03, ledTop, 0, ledTop], [-0.03, ledLow, 0, ledLow]]) quad('ribbon_led', wallAt(a, bandFar + f0, z0), wallAt(b, bandFar + f0, z0), wallAt(b, bandFar + f1, z1), wallAt(a, bandFar + f1, z1))
}

export const rearFront = edgeOf(2, LAST + 1), rearBack = 42.3, sill = 43.27, rearFloor = rear
function rearWalk({ sheet }) {
  const name = 'upper_back_walk', gaps = [...roomGaps, ...screenGaps], curb = rear + 0.24, run = (f0, z0, f1, z1, lanes = []) => { for (const { low, high, lane } of split([f0, f1 + 0.01], gaps, lanes)) sheet(name, f0, lane ? mix(z0, z1, 2 / 3) : z0, [low[0], high[0]], f1, z1, [low[1], high[1]]) }
  run(rearFront, upperFloor(LAST), rearFront, rear, upperLanes); run(rearFront, rear, rearBack, rear); run(rearBack, rear, rearBack, curb); run(rearBack, curb, sill, curb)
}
