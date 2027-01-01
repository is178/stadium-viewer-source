import { buildFurniture, buildRoof, buildStands, KIND } from '../../web/stadiums/nissan/bowl.js'
import { model, stations } from '../../web/stadiums/nissan/geometry.js'
import { ground } from '../../web/stadiums/nissan/paint.js'

// 横断幕は、すぐ近くでは描かないので除く。床は、客席の前の溝までの1枚。
export default add => {
  for (const [name, { attributes: { position: { array: at }, info }, index: { array: corner } }] of Object.entries({ stand: buildStands(model).stand, roof: buildRoof(model).roof, furniture: buildFurniture(model).furniture })) {
    const point = i => ({ x: at[i * 3], y: at[i * 3 + 1], z: at[i * 3 + 2] })
    for (let k = 0; k < corner.length; k += 3) if (info.array[corner[k] * 3] !== KIND.cloth) add(name, [point(corner[k]), point(corner[k + 1]), point(corner[k + 2])])
  }
  const rim = stations(model, 1, 1).map(s => ({ ...s.at(ground.edge), z: 0 }))
  rim.forEach((p, i) => add('ground', [{ x: 0, y: 0, z: 0 }, p, rim[(i + 1) % rim.length]]))
}
