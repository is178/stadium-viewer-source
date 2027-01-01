import { readFileSync } from 'node:fs'
import { buildModel, addressFor, seatEye, distance, visualAngleDeg, targetsFor } from '../../web/stadiums/nissan/geometry.js'
import { PITCH } from '../../web/src/field.js'

const data = JSON.parse(readFileSync(new URL('../../data/stadium.json', import.meta.url)))
const model = buildModel(data)
const value = name => data.dims[name].value
const length = value('pitch_length') / 2, width = value('pitch_width') / 2
const rows = []
let maxError = 0

// The front row is four circular arcs. Write every formula here from the original dimensions,
// without the helpers in geometry.js. An end arc is centred on the x axis. A side arc is centred
// on x = middle, the midpoint between the two ends, far beyond the opposite side.
const end = name => {
  const a = length + value('goal_line_to_front_row_' + name), R = value('bowl_end_arc_radius_' + name), sign = name === 'north' ? 1 : -1
  return { tip: sign * a, x: sign * (a - R), R }
}
const side = name => {
  const b = width + value('touchline_to_front_row_' + name), R = value('bowl_side_arc_radius'), sign = name === 'back' ? 1 : -1
  return { x: (end('north').tip + end('south').tip) / 2, y: sign * (b - R), R, sign }
}
// Where an arc that is `offset` metres behind the front row crosses the axis through the pitch centre.
const onSide = (name, offset) => { const { x, y, R, sign } = side(name); return y + sign * Math.sqrt((R + offset) ** 2 - x * x) }
const onEnd = (name, offset) => end(name).tip + (name === 'north' ? offset : -offset)

const eye = value('eye_height_seated')
const row1 = n => ({ offset: value('tier1_front_row_setback') + n * value('tier1_row_depth') + (n >= value('tier1_slope_change_row') ? value('tier1_cross_aisle_width') : 0),
  z: value('tier1_front_row_height') + Math.min(n, value('tier1_slope_change_row') - 1) * value('tier1_riser') +
    Math.max(0, n - value('tier1_slope_change_row')) * value('tier1_riser_rear') + (n >= value('tier1_slope_change_row') ? value('tier1_cross_aisle_rise') + value('tier1_cross_aisle_step') : 0) + eye })
// The cross aisle of the upper tier sits one step above the row in front of it.
const row2 = n => { const behind = n >= value('tier2_slope_change_row')
  return { offset: value('tier2_front_row_setback') + n * value('tier2_row_depth') + (behind ? value('tier2_cross_aisle_width') : 0),
    z: value('tier2_front_row_height') + n * value('tier2_riser') + (behind ? value('tier2_cross_aisle_step') : 0) + eye } }

const middle = Math.floor(value('tier1_rows') / 2), last1 = value('tier1_rows') - 1, last2 = value('tier2_rows') - 1
const eyes = {
  'main-1f-front': [0, onSide('main', row1(0).offset), row1(0).z],
  'main-1f-back': [0, onSide('main', row1(last1).offset), row1(last1).z],
  'back-2f-back': [0, onSide('back', row2(last2).offset), row2(last2).z],
  'north-1f-mid': [onEnd('north', row1(middle).offset), 0, row1(middle).z],
  'south-1f-back': [onEnd('south', row1(last1).offset), 0, row1(last1).z]
}
// `along` runs over a stand by the angle seen from the pitch centre, between the two corners of the
// front row. Find each corner by bisection: walk along the end arc until it meets the side arc.
const corner = (endName, sideName) => {
  const e = end(endName), s = side(sideName), at = t => [e.x + Math.sign(e.tip) * e.R * Math.cos(t), s.sign * e.R * Math.sin(t)]
  let low = 0, high = Math.PI / 2
  for (let i = 0; i < 80; i++) {
    const t = (low + high) / 2, [x, y] = at(t)
    if (Math.hypot(x - s.x, y - s.y) < s.R) low = t; else high = t
  }
  const [x, y] = at(low)
  return Math.atan2(Math.abs(y), Math.abs(x))
}
const sideShare = (first, second, name) => (Math.PI / 2 - corner(first, name)) / (Math.PI - corner(first, name) - corner(second, name))
const endShare = (name, first, second) => corner(name, first) / (corner(name, first) + corner(name, second))
const alongOnAxis = {
  'main-1f-front': sideShare('south', 'north', 'main'),
  'main-1f-back': sideShare('south', 'north', 'main'),
  'back-2f-back': sideShare('north', 'south', 'back'),
  'north-1f-mid': endShare('north', 'main', 'back'),
  'south-1f-back': endShare('south', 'back', 'main')
}
for (const [id, [x, y, z]] of Object.entries(eyes)) {
  const [stand, floor, row] = id.split('-')
  const seat = { stand, tier: Number(floor[0]), row }
  const eye = seatEye(model, addressFor(model, seat, alongOnAxis[id]))
  const targets = targetsFor(model, eye)
  const expected = {
    near: [Math.max(-length, Math.min(length, x)), y < 0 ? -width : width],
    centre: [0, 0],
    far: [x > 0 ? -length : length, 0]
  }
  for (const [point, [px, py]] of Object.entries(expected)) {
    const metres = Math.sqrt((x - px) ** 2 + (y - py) ** 2 + z ** 2)
    const degrees = Math.atan2(value('player_height') / 2, metres) * 360 / Math.PI
    const actual = distance(eye, targets[point])
    const angle = visualAngleDeg(value('player_height'), actual)
    const error = Math.max(Math.abs(eye.x-x), Math.abs(eye.y-y), Math.abs(eye.z-z),
      Math.abs(actual-metres), Math.abs(angle-degrees))
    maxError = Math.max(error, maxError)
    rows.push({seat:id, eye:[x,y,z].map(v=>v.toFixed(2)).join(', '), point,
      metres:actual.toFixed(6), degrees:angle.toFixed(6), maxError:error.toExponential(2)})
  }
}
console.table(rows)
const ok = maxError <= 1e-6
console.log(ok ? 'PASS' : 'FAIL', 'max error =', maxError, 'tolerance = 1e-6')
if (!ok) process.exitCode = 1

// ピッチの寸法は、どのスタジアムでも使う web/src/field.js にもある。このデータと食い違わない。
const { length: long, width: wide, line, circle, spot, corner: arc, area, small, goal, player } = PITCH
const shared = { pitch_length: long, pitch_width: wide, line_width: line, centre_circle_radius: circle, penalty_spot: spot, corner_radius: arc, penalty_area_depth: area.depth, penalty_area_width: area.width,
  goal_area_depth: small.depth, goal_area_width: small.width, goal_width: goal.width, goal_height: goal.height, goal_net_depth: goal.depth, player_height: player }
for (const [name, own] of Object.entries(shared)) if (value(name) !== own) { console.error(`FAIL ${name} が ${value(name)} なのに、web/src/field.js では ${own}`); process.exitCode = 1 }
