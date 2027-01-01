import * as rails from './rails.js'
import * as roof from './roof.js'
import * as rooms from './rooms.js'
import * as stands from './stands.js'
import * as tables from './tables.js'
import { gather } from '../../src/gather.js'

export const shapes = gather({ stands, rails, rooms, roof, tables })
