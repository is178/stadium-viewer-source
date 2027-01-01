import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Vector3 } from '../../web/vendor/three.used.min.js'
import { decodeFigures } from '../../web/src/detail/figures.js'
import { DISTANCE_HEIGHT, CHAIR_RADIUS, HEAD_RADIUS, MAX_SEAT_DIRECTION, personRadius, seatedReach } from '../../web/src/detail/crowd.js'
import { leanForCoat, seatFit, sit } from '../../web/src/detail/seat-fit.js'
import { stadiums } from '../../web/stadiums/index.js'

const figures = await decodeFigures(await readFile(new URL('../../web/assets/figures.bin', import.meta.url)))
function furthest(models, distance) {
  let max = 0
  for (const { attributes: { position: p, info } } of models) {
    for (let i = 0; i < p.count; i++) max = Math.max(max, distance(p.getX(i), p.getY(i), p.getZ(i), info.getX(i)))
  }
  return max
}

function maxPosedRadius(neck, x, y, z, radius = 0) {
  const lean = Math.hypot(.17, .1) * Math.max(z + radius - .45, 0)
  const flat = Math.hypot(x, y - neck) + Math.abs(neck) + radius + lean
  const minScale = .93, maxScale = 1.04
  const high = Math.max(Math.abs(minScale * z - DISTANCE_HEIGHT), Math.abs(maxScale * z - DISTANCE_HEIGHT)) + maxScale * radius
  return Math.hypot(maxScale * flat, high)
}
const headRadius = furthest(figures.heads, (x, y, z) => Math.hypot(x * 1.01, Math.abs(y) + .01, Math.abs(z) + .01))
let people = 0, chairs = 0
for (const person of figures.people) {
  const { head, lods, name, pose } = person
  if (name === 'press-lean') continue  // ピッチ脇の撮影席は観客席の視野判定の対象外
  assert(leanForCoat(person) <= .17, `${name} の上体が前傾の想定を超える`)
  const [x, y, z, w] = head.turn
  const neck = head.at[1] + new Vector3(0, -.012, .11 * head.size).applyQuaternion({ x, y, z, w }).y
  const body = furthest(lods, (a, b, c) => maxPosedRadius(neck, a, b, c))
  const scale = 1 + 2 * Math.abs(x * x + y * y + z * z + w * w - 1)
  const extent = headRadius * head.size * scale
  const face = maxPosedRadius(neck, ...head.at, extent)
  const bound = Math.max(body, face) * MAX_SEAT_DIRECTION
  assert(personRadius(pose) >= CHAIR_RADIUS, `${name} の判定範囲に椅子が収まらない`)
  assert(bound < personRadius(pose), `${name} の人物が半径を超える（${bound} m）`)
  const turnRadius = Math.hypot(head.at[0], head.at[1] - neck, .012)
  const lean = Math.hypot(.17, .1) * Math.max(head.at[2] + extent - .45, 0)
  const headExtent = (extent + turnRadius + lean) * 1.04 * MAX_SEAT_DIRECTION
  assert(headExtent < HEAD_RADIUS, `${name} の頭が半径を超える（${headExtent} m）`)
  people = Math.max(people, bound)
}
for (const id of Object.keys(stadiums)) {
  const { crowd } = await import(`../../web/stadiums/${id}/crowd.js`), { chair, seats } = crowd()
  for (const { f } of seats) assert(Math.hypot(...f) < MAX_SEAT_DIRECTION, `${id} の席の向きが長すぎる`)
  for (const set of chair.sets ?? [chair.models ?? figures.seats]) {
    const fit = seatFit(set.open[0])
    if (fit) for (const scale of [.93, 1, 1.04]) for (const angle of [-.25, 0, .25]) {
      const c = Math.cos(angle) * MAX_SEAT_DIRECTION, d = Math.sin(angle) * MAX_SEAT_DIRECTION
      const place = { turn: [c, d, scale], at: [0, 0, 0], feet: [0, 0] }
      sit(place, fit, [MAX_SEAT_DIRECTION, 0])
      const [x, y, z] = place.at, [f, lift] = place.feet
      const reach = Math.max(Math.hypot(x, y, z), Math.hypot(x - c * f, y - d * f, z - lift))
      assert(reach <= seatedReach(fit), `${id} の腰か靴の移動が判定範囲を超える`)
    }
    const bound = furthest([...set.open, ...set.folded], (x, y, z, kind) => {
      const plain = Math.hypot(x, y, z - DISTANCE_HEIGHT)
      if (kind <= 1.5 || kind >= 2.5) return plain
      return Math.max(plain, Math.hypot(x - .049, -.441 - .17 * (z - .72), z - .33 - DISTANCE_HEIGHT))
    }) * MAX_SEAT_DIRECTION
    assert(bound < CHAIR_RADIUS, `${id} の椅子が半径を超える（${bound} m）`)
    chairs = Math.max(chairs, bound)
  }
}
console.log(`${Object.keys(stadiums).length}会場。人は最大 ${people.toFixed(3)} m、椅子は最大 ${chairs.toFixed(3)} m。全て画面外の判定半径に収まる`)
