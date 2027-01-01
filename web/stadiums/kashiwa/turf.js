import { stadium } from './geometry.js'

const { surround, zones } = stadium.shell.turf, hex = text => parseInt(text.slice(1), 16)
export const edges = { side_lawn: 0x599748, side_floor: hex(surround), ...Object.fromEntries(zones.map(({ name, colour }) => [name, hex(colour)])) }
