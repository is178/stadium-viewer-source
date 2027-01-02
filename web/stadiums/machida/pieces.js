import * as roof from './roof-fine.js'
import * as rooms from './rooms-fine.js'
import * as stands from './stands-fine.js'
import { collect } from '../../src/detail/pieces.js'

export const pieces = collect({ stands, rooms, roof })
