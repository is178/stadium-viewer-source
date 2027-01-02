import * as rails from './rails.js'
import * as field from './field.js'
import * as park from './park.js'
import * as rooms from './rooms.js'
import * as roof from './roof.js'
import * as stands from './stands.js'
import { gather } from '../../src/gather.js'

export const shapes = gather({ stands, roof, rooms, park, field, rails })
