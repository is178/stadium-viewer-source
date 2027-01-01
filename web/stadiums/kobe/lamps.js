import { shapes } from './build.js'

export const lamps = shapes.lamps.map(lamp => ({ ...lamp, power: 1.35 }))
