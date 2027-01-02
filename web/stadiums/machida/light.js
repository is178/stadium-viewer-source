import { shapes } from './build.js'
import { chairs, colours } from './rows.js'
import { plainModel } from '../../src/plain.js'

export const createLight = () => plainModel({ ...colours, ...shapes.light }, shapes.build, chairs)
