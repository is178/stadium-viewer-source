import * as rails from './rails-fine.js'
import * as roof from './roof-fine.js'
import * as rooms from './rooms-fine.js'
import * as stands from './stands-fine.js'
import { Mesher } from '../../src/detail/mesh.js'
import { collect } from '../../src/detail/pieces.js'
import { Pipes } from '../../src/detail/pipes.js'

const parts = { stands, rails, rooms, roof }
function buildPieces() {
  const pipes = new Pipes(), mesh = Object.assign(new Mesher(), { pipes }), bars = new Mesher(), fences = new Mesher(), glass = new Mesher(), made = [], size = () => [mesh, pipes, bars, fences, glass].reduce((sum, { idx }) => sum + idx.length, 0)
  for (const part of Object.values(parts)) for (const [name, draw] of Object.entries(part.pieces ?? {})) { const before = size(); draw({ mesh, bars: part === rails ? fences : bars, glass }); if (size() > before) made.push(name) }
  return { mesh, bars, fences, glass, pipes, made }
}
export const pieces = { ...collect(parts), buildPieces }
