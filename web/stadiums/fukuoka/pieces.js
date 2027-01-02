import * as rails from './rails-fine.js'
import * as field from './field-fine.js'
import * as park from './park-fine.js'
import * as rooms from './rooms-fine.js'
import { light } from './stands.js'
import * as arch from './roof-fine.js'
import { EXTRA } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { collect } from '../../src/detail/pieces.js'
import { albedo } from '../../src/detail/shade.js'

const looks = Object.fromEntries(Object.entries(light).map(([name, colour]) => [name, [albedo(colour, name === 'concourse' ? 2.21 : 1.35), name.startsWith('railStep') || name === 'side_steps' ? EXTRA.aisle : name === 'terrace' ? KIND.step : name === 'tunnel' ? KIND.plain : KIND.concrete]]))
export const pieces = collect({ stands: { looks }, arch, rooms, park, field, rails })
