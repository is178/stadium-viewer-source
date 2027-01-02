import * as roof from './roof.js'
import * as rooms from './rooms.js'
import * as stands from './stands.js'
import { gather } from '../../src/gather.js'

export const shapes = gather({ stands, rooms, roof })
