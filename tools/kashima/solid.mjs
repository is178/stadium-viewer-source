import { readFileSync } from 'node:fs'
import { shapes } from '../../web/stadiums/kashima/build.js'
import { fitted } from '../../web/stadiums/kashima/chair.js'
import { pieces } from '../../web/stadiums/kashima/pieces.js'
import * as roof from '../../web/stadiums/kashima/roof-fine.js'
import { chairs, kinds } from '../../web/stadiums/kashima/rows.js'
import { Mesher } from '../../web/src/detail/mesh.js'

export const { parts } = JSON.parse(readFileSync(new URL('../../data/kashima.json', import.meta.url)))
export default add => { shapes.build((name, points) => add(name, points, shapes.clear.has(name))); chairs((kind, points) => add(kinds[kind].part, points)) }
export const fittings = [...pieces.buildPieces().made, ...fitted]
export function outline(add) {
  for (const name of ['mast_antennas', 'mast_equipment_racks', 'mast_side_huts', 'mast_horn_poles', 'speaker_corner']) {
    const mesh = new Mesher(Float64Array)
    roof.pieces[name]({ mesh })
    const { pos, idx } = mesh, at = i => ({ x: pos[i * 3], y: pos[i * 3 + 1], z: pos[i * 3 + 2] })
    for (let i = 0; i < idx.length; i += 3) add(name, [at(idx[i]), at(idx[i + 1]), at(idx[i + 2])])
  }
}
export const known = []
export const openCorners = true
export const holes = { most: 396, why: 'どれも四隅で外へ開いた所。5本の柱の間、柱とスタンドの切れ目、上の層の下の通路の端。写真で、四隅の壁の上の縁から上と、柱の間が、外へ開いていることを確かめた。' }
