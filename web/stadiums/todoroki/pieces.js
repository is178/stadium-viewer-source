import * as annex from './annex-fine.js'
import * as around from './around-fine.js'
import * as bowl from './bowl-fine.js'
import * as cloths from './cloths.js'
import * as ground from './ground-fine.js'
import * as main from './main-fine.js'
import * as roof from './roof-fine.js'
import { Mesher } from '../../src/detail/mesh.js'

export const fine = [around, ground, bowl, cloths, main, annex, roof]
export function buildPieces() {
  const mesh = new Mesher(), bars = new Mesher(), glass = new Mesher(), made = []
  for (const part of fine) for (const [name, draw] of Object.entries(part.pieces)) {
    const size = () => mesh.idx.length + bars.idx.length + glass.idx.length, before = size()
    draw({ mesh, bars, glass })
    if (size() > before) made.push(name)
  }
  return { mesh, bars, glass, made }
}
