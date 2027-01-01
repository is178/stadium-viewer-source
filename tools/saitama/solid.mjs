import { readFileSync } from 'node:fs'
import { build, chairs } from '../../web/stadiums/saitama/build.js'
import { buildFittings, draw, supporterFlags } from '../../web/stadiums/saitama/fittings.js'
import { netSteel } from '../../web/stadiums/saitama/roof.js'
import { Mesher } from '../../web/src/detail/mesh.js'

export const { parts } = JSON.parse(readFileSync(new URL('../../data/saitama.json', import.meta.url)))
export default add => { build(add); chairs((name, points) => add(name, points)) }
// 作り込んだ3Dだけにあって、光線には入れない物のうち、実際に形を足した物の名前。
export const fittings = [...buildFittings(new Mesher()).made, ...draw({ roofBar: mesh => netSteel(mesh, 0, 0, 0) }, new Mesher()), ...supporterFlags().idx.length ? ['supporterFlag'] : []]
