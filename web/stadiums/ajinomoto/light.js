import { shapes } from './build.js'
import { chairs, KINDS } from './rows.js'
import { plainModel } from '../../src/plain.js'

const seats = Object.fromEntries(Object.entries(KINDS).map(([kind, { colour }]) => [kind, colour]))

export const createLight = () => plainModel({ ...seats, ...shapes.light }, shapes.build, add => chairs(add, 8))
