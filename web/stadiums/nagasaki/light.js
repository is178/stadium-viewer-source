import { plainModel } from '../../src/plain.js'
import { shapes } from './build.js'
import { chairs, colours } from './rows.js'

export const createLight = () => plainModel({ ...shapes.light, ...colours }, shapes.build, chairs)
