import { ring } from '../../web/stadiums/kokuritsu/geometry.js'
import { ground } from '../../web/stadiums/kokuritsu/paint.js'
import { build, chairs, rowInnerEdge } from '../../web/stadiums/kokuritsu/shape.js'

const detailFloor = (bearing, out) => ({ ...ring(bearing, rowInnerEdge(1, 1) + out), z: 0 }), pitchSide = -8
export default add => {
  build((name, points) => add(name, points, name === 'glass')); chairs(add)
  for (let b = 0; b < 360; b++) add('ground', [detailFloor(b, pitchSide), detailFloor(b + 1, pitchSide), detailFloor(b + 1, ground.edge), detailFloor(b, ground.edge)])
}
