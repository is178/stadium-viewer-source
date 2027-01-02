import { gather } from '../../src/gather.js'
import { bowl, bowlColors } from './bowl.js'
import { hotel, hotelColors } from './hotel.js'
import { roof, roofColors } from './roof.js'
import * as field from './field.js'

const screens = ['screenNorth', 'screenSouth']
const metres = new Set(['hotelRibbon', 'ribbon', 'hotelGlass', 'hotelWindow', 'hotelDoor', 'pressWindow', 'bowlTread', 'bowlSteps', 'bowlRiser', 'bowlWall', 'bowlRear', 'terraceBand'])
function measured(build) {
  return (add, detail) => build((name, p) => {
    if (!detail || !metres.has(name)) return add(name, p)
    const [a, b] = p, w = Math.hypot(a.x - b.x, a.y - b.y)
    add(name, p, [0, 0, w, 0, w, 1, 0, 1])
  }, detail)
}
export const shapes = gather({
  field,
  stands: { build: measured(bowl), light: bowlColors },
  rooms: { build: measured(hotel), light: hotelColors, screens },
  lid: { build: roof, light: roofColors, clear: ['canopyTop'] }
})
