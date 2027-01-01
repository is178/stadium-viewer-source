import * as rails from './rails.js'
import * as roof from './roof.js'
import * as rooms from './rooms.js'
import * as stands from './stands.js'
import { gather } from '../../src/gather.js'

export const architecture = gather({ stands, rails, rooms, roof })
export const shapes = gather({ stands, rails, rooms, trees: { build: rooms.groves }, roof })
