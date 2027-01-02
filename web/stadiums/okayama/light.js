import { shapes } from './build.js'
import { buildChairs, palette } from './rows.js'
import { plainModel } from '../../src/plain.js'

export const createLight = () => plainModel({ ...palette, ...shapes.light }, shapes.build, buildChairs)
