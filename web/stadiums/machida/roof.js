import { mix, point } from './geometry.js'
import { block, p3, pairs, pen } from '../../src/pen.js'

const range = (length, make) => Array.from({ length }, (_, i) => make(i))
const sides = [-1, 1]
const column = ([x, y, z], bottom, top = z) => [[x, y, bottom], [x, y, top]]
const mainX = t => mix(-47.5, 59.6, t)
const mainFront = t => -65 + 3 * (2 * t - 1) ** 2
const rail = t => [mainX(t), mainFront(t) - .1, 31.35]
const spans = 18
const mainRibs = range(2 * spans + 1, i => {
  const t = i / (2 * spans), x = mainX(t), front = mainFront(t)
  const support = -88 + 2.5 * (2 * t - 1) ** 2
  const depths = [...range(5, j => mix(front, support, j / 4)), -92, -96]
  return depths.map(y => [x, y, mix(31.2, 26, (y - front) / (-96 - front)) - (i % 2) * .75])
})
const main = {
  name: 'main', run: 'main', ribs: mainRibs, radius: .32,
  drop: range(7, j => 2.1 * (.82 + .18 * Math.sin(Math.PI * j / 6))),
  columns: mainRibs.filter((_, i) => i % 4 === 2).map(rib => column(rib[4], 16, rib[4][2] - .12))
}
export const lampRail = mainRibs.map((rib, i) => [rail(i / (2 * spans)), rib[0]])

const positive = [2.9, 10.1, 17.3, 24.5, 31.7, 38.9]
const axes = [...positive.map(x => -x).reverse(), ...positive]
const profile = [[60.9, 28.53], [65.5, 27.25], [71.5, 26.15], [77.5, 25.1], [83.6, 24.35], [86.5, 24.5], [89, 25.1]]
const edges = [-41.5, ...axes, 41.5]
const back = {
  name: 'back', run: 'back', radius: .36,
  drop: [.4, .43, 1, 1.65, 1.49, 1.05, .45],
  ribs: [...pairs(edges).flatMap(([a, b]) => [a, mix(a, b, .5)]), edges.at(-1)].map(x => profile.map(([y, z]) => [x, y, z])),
  columns: axes.map(x => column([x, ...profile[4]], 20.8))
}

function wing(side) {
  const west = side < 0
  const front = west ? 58.15 : 58.7, top = west ? 22.90 : 22.7
  const supports = [39.4, 46.6, 53.45, 60.2].map(u => side * u)
  const stations = [side * 38.9, ...pairs(supports).flatMap(([a, b]) => [a, (a + b) / 2]),
    supports.at(-1), west ? -63 : 63.4]
  return {
    name: 'wing', run: west ? 'west' : 'east', radius: .44,
    drop: [.4, .52, 1.25, 1.35, .94, .4],
    ribs: stations.map((u, i) => {
      const tip = west && i === 0 ? top + .11 : top
      const tail = west && i <= 1 ? tip - (80 - front) * .125 : 19.8
      return [front, 64, 68.5, 73, 78, 80].map(depth =>
        point('back', u, depth, mix(tip, tail, (depth - front) / (80 - front))))
    }),
    columns: supports.map(u => column(point('back', u, 78, 20), 15.5)),
    feet: supports.map(u => [74.7, 78.35].map(depth => point('back', u, depth, 15.3)))
  }
}
export const wings = sides.map(wing)
export const roofs = [main, back, ...wings]

function tower(run, x, y, center, half, turn = 0) {
  const angle = Math.atan2(-y, -x) + turn, dx = Math.cos(angle), dy = Math.sin(angle)
  const at = (u, z, forward = 0) => [x - u * dy + forward * dx, y + u * dx + forward * dy, z]
  const low = center - 2.2, high = center + 2.2
  return {
    run, at, half, low, high, center, base: [x, y, 0], top: [x, y, low], footRadius: .82, headRadius: .42,
    frame: [at(-half, low), at(half, low), at(half, high), at(-half, high)]
  }
}
export const towers = [
  tower('main_east', -84.8, -58.1, 39.4, 8.1), tower('main_west', 84.1, -68.45, 39.08, 8.27, -.074),
  tower('back_west', 86, 51.7, 39.8, 8.2), tower('back_east', -96, 59.3, 40.01, 8.25, -.233)
]

function lamp(run, row, at, aim, radius, mount) {
  const delta = aim.map((v, i) => v - at[i]), length = Math.hypot(...delta)
  const forward = delta.map(v => v / length), [x, y, z] = forward, flat = Math.hypot(x, y)
  const right = [-y / flat, x / flat, 0], up = [-z * x / flat, -z * y / flat, flat]
  return { run, row, at, aim, radius, forward, right, up, mount }
}
const frontLamps = range(4 * spans, i => {
  const t = (i + .5) / (4 * spans), [x, y, z] = rail(t)
  return lamp('main', 'main', [x, y + .45, z + .17], [x * .8, i % 2 ? 12 : -15, 0], .3, [x, y, z])
})
const towerLamps = towers.flatMap(({ run, at, half, low, base: [x, y] }) => range(4, j => range(15, i => {
  const u = (i - 7) * half / 7.5, z = low + (j + .5) * 1.1
  return lamp(run, `${run}_${j}`, at(u, z, .64), [x * .32 + Math.sign(y) * u * 3, Math.sign(y) * (18 - j * 12), 0], .35, at(u, z, .16))
})).flat())
export const lamps = [...frontLamps, ...towerLamps]

function panel(rim) {
  const x = 105, half = 9 + rim, low = 9 - rim, high = 19 + rim
  return [[x, half, low], [x, -half, low], [x, -half, high], [x, half, high]]
}
const frame = panel(.35)
export const screen = {
  face: panel(0), frame, depth: .85, radius: .37,
  legs: sides.map(s => column([frame[0][0] + .45, s * 5.2, frame[0][2]], 0))
}
export const screens = ['screen_west']

export const light = {
  roof_main: 0xe4e6e4, roof_back: 0xcdd3d6, roof_wing: 0xc5cdd1,
  roof_main_column: 0xc3c8ca, roof_back_column: 0xb7bec2, roof_wing_column: 0xb7bec2,
  tower_mast: 0xa9b0b4, tower_frame: 0x596168, lamp_face: 0xf2f1dd,
  screen_west: 0x121822, screen_frame: 0x424950, screen_legs: 0x90989c
}

const down = ([x, y, z], h) => [x, y, z - h]
const skin = .14
// バック西の内端だけは、前端から柱頭まで下弦が直線。写真で読んだ梁の下面に管の半径を足す。
function westEdge(ribs, radius) {
  const [x, y] = ribs[0][0], [postX, postY] = ribs[1][4]
  return ribs[1].map(([, depth]) => {
    const t = (depth - y) / (postY - y)
    return [mix(x, postX, t), depth, mix(22.47, 19.98, t) + radius]
  })
}

export function* truss({ ribs, drop, name, run }, fine) {
  const upper = ribs.map(rib => rib.map(p => down(p, skin + .08)))
  if (fine) {
    for (let i = 0; i < upper.length; i += 2) for (const [a, b] of pairs(upper[i])) yield [a, b, .105]
    for (const [a, b] of pairs(upper)) for (let j = 0; j < a.length; j++) yield [a[j], b[j], .085]
  }
  for (let i = 1; i < upper.length; i += 2) {
    const radius = .105
    const lower = name === 'wing' && run === 'west' && i === 1
      ? westEdge(ribs, radius)
      : ribs[i].map((p, j) => down(p, drop[j]))
    for (const [a, b] of pairs(lower)) yield [a, b, radius]
    for (const flank of [upper[i - 1], upper[i + 1]]) {
      for (let j = 0; j < lower.length; j++) {
        if (j === 0 || j === lower.length - 1) yield [flank[j], lower[j], .09]
        if (fine && j > 0) yield j % 2 ? [lower[j - 1], flank[j], .06] : [flank[j - 1], lower[j], .06]
      }
    }
  }
}

function deck(face, roof, fine) {
  const { name, ribs } = roof, key = 'roof_' + name
  const edge = (a, b) => face(key, [a, b, down(b, skin), down(a, skin)])
  for (const [left, right] of pairs(ribs)) {
    for (let j = 1; j < left.length; j++) {
      const points = [left[j - 1], right[j - 1], right[j], left[j]]
      face(key, points)
      if (fine) face(key, points.map(p => down(p, skin)).reverse())
    }
    edge(left[0], right[0])
    edge(left.at(-1), right.at(-1))
  }
  for (const rib of [ribs[0], ribs.at(-1)]) for (const [a, b] of pairs(rib)) edge(a, b)
  if (fine) return
  const strip = (name, a, b, r) => face(name, [down(a, -r), down(b, -r), down(b, r), down(a, r)])
  for (const [a, b, r] of truss(roof, false)) strip(key, a, b, r)
  if (roof === main) for (const [[a], [b]] of pairs(lampRail)) strip(key, a, b, .08)
  for (const [a, b] of roof.feet ?? []) strip('roof_wing_column', a, b, .2)
}

function shaft(face, name, a, b, bottom, top, count) {
  const ring = ([x, y, z], r) => range(count, i => {
    const theta = i * 2 * Math.PI / count
    return [x + r * Math.cos(theta), y + r * Math.sin(theta), z]
  })
  const low = ring(a, bottom), high = ring(b, top)
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count
    face(name, [low[i], low[next], high[next], high[i]])
  }
}

function rack(add, { at, half, low, high }) {
  const { box } = pen(add, { at: (u, d, z) => p3(...at(u, z, d)) })
  for (const z of [low, high - .16]) box('tower_frame', [-half, half], [-.18, .18], [z, z + .16], [])
  for (const u of [.08 - half, 0, half - .08]) box('tower_frame', [u - .08, u + .08], [-.17, .17], [low + .16, high - .16], ['top', 'bottom'])
  for (let z = low + .55; z < high; z += 1.1) box('tower_frame', [-half, half], [.09, .2], [z - .06, z + .06], [])
}

export function disc({ at, right, up }, radius, count, draw) {
  const ring = range(count, i => {
    const angle = i * 2 * Math.PI / count, x = radius * Math.cos(angle), y = radius * Math.sin(angle)
    return at.map((v, j) => v + x * right[j] + y * up[j])
  })
  for (let i = 0; i < count; i += 2) draw([at, ring[i], ring[i + 1], ring[(i + 2) % count]])
}

export function build(add, fine = true) {
  const face = (name, points, uv) => add(name, points.map(p => p3(...p)), uv)
  const count = fine ? 12 : 6
  for (const roof of roofs) {
    deck(face, roof, fine)
    for (const [a, b] of roof.columns) shaft(face, `roof_${roof.name}_column`, a, b, roof.radius, roof.radius, count)
  }
  for (const tower of towers) {
    shaft(face, 'tower_mast', tower.base, tower.top, tower.footRadius, tower.headRadius, count)
    rack(add, tower)
  }
  for (const lamp of lamps) disc(lamp, lamp.radius, count, points => face('lamp_face', points))

  const { face: video, frame, depth, legs, radius } = screen
  face('screen_west', video, [0, 0, 1, 0, 1, 1, 0, 1])
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4
    face('screen_frame', [frame[i], frame[next], video[next], video[i]])
  }
  const [x, y, z] = frame[0]
  block(add, 'screen_frame', [x, x + depth], [-y, y], [z, frame[2][2]], ['low_x'])
  for (const [a, b] of legs) shaft(face, 'screen_legs', a, b, radius, radius, count)
}
