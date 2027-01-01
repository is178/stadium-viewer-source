import { buildAround } from './around.js'
import { buildGround } from './ground.js'
import { buildRoof } from './roof.js'
import { buildRooms } from './rooms.js'
import { buildStands, chairs } from './shape.js'

export { chairs }
export function build(add, fine = true) {
  for (const part of [buildAround, buildGround, buildStands, buildRooms, buildRoof]) part(add, fine)
}
