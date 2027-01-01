import { shapes } from './build.js'
import { stadium } from './geometry.js'
import { chairs } from './rows.js'
import { plainModel } from '../../src/plain.js'

const seats = Object.fromEntries(Object.entries(stadium.shell.chairs.kinds).map(([kind, { colour }]) => [kind, colour]))

export const createLight = () => plainModel({ ...seats, ...shapes.light }, shapes.build, chairs)
