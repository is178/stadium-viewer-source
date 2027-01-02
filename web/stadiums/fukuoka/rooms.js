import { d, decks, edge, rowLine, stadium } from './geometry.js'
import { onDeck } from './stands.js'
import { block, mix, p3, pairs } from '../../src/pen.js'

export const rooms = stadium.shell.rooms
export const screens = ['northFace', 'southFace']
export const light = {
  cornerWall: 0xaeada9, cornerStair: 0xbdbbb6, apronWall: 0x878786,
  mainSuite: 0xd0cfca, mainWindows: 0x3a4650, mainVents: 0x485158, mainBoxes: 0xe3e3dc, mainDais: 0x243150,
  mainPortals: 0xdfdfda, backPortals: 0xdbdad5, mouthSide: 0xbcbcb7, entrance: 0x29282a, mainLower: 0x2a2b2a,
  mainTerraces: 0xd4d2c9, vault: 0x6e6e6e, mainTunnel: 0x232526, mainGlazing: 0x456063, mainFieldDoors: 0x343432,
  mainUtility: 0xb7b6b0, mainFlank: 0xaaa9a2, backParapet: 0xb6b5af, backWings: 0xa8a79f, backCorner: 0x3c3c3b,
  northBoard: 0xbdbfbe, northFace: 0x182441, northBase: 0xe7e6dc, southBoard: 0xbcbdbc, southFace: 0x162442,
  screenBody: 0x858887, lintel: 0xe0dfda, southLegs: 0xe3e1d9, southPlant: 0xbabcb9, access: 0xaca9a0
}

function suite(add) {
  const { wall: [lo, hi, low, high], front, windows, vents, boxes, dais } = rooms.suite
  const p = onDeck(add, decks.main)
  p.band('mainSuite', [front, low], [front, high], lo, hi)
  p.box('vault', [lo, hi], [front, 81.9], [low, high], ['front'])
  p.box('vault', [lo, hi], [front + 0.3, 81.9], [0, low], ['top', 'bottom'])
  const window = (name, [a, b, z, h]) => p.band(name, [front - 0.038, z], [front - 0.038, h], a, b)
  for (const rect of windows) window('mainWindows', rect)
  window('mainVents', vents)
  for (const [s, z, count] of boxes) {
    for (let i = 0; i < count; i++) {
      const x = 13.08 + i * d.side_bay
      p.box('mainBoxes', [x, x + 3.35], [s, s + 0.13], [z - 0.81, z], [])
      p.box('access', [x, x + 3.35], [s + 0.12, s + 1.58], [z - 1, z - 0.77])
    }
  }
  for (const [a, b] of [[-5.848, -0.45], [0.45, 5.953]]) {
    for (const t of [0, 0.5, 1]) {
      const [s, z] = dais[1].map((v, i) => mix(v, dais[0][i], t))
      p.box('mainDais', [a, b], [s, s + 1.1], [z - 0.87, z])
    }
  }
}

function openings(add, name) {
  const main = name === 'main', p = onDeck(add, decks[name])
  const { gates, cross } = stadium.plan[name], [s, w, low, high] = rooms[name].gate
  const floor = rowLine(name, cross).floor, [start, h0, end, h1, half] = stadium.shell.rails[name].gate
  for (const i of gates) {
    const mid = edge(name, i) + d.side_bay / 2, a = mid - w / 2, b = mid + w / 2
    p.band(name + 'Portals', [s, low], [s, high], a, b)
    p.box('mouthSide', [a, b], [s, end], [low, high], ['front'])
    p.band('entrance', [s + 0.04, floor], [s + 0.04, low], a, b)
    for (const sign of [-1, 1]) {
      const u = mid + sign * half
      for (const side of [-0.105, 0.105]) p.fin('mouthSide', u + side, [[start, floor], [end, floor], [end, h1 - 0.91], [start, h0 - 0.91]])
      p.band('mouthSide', [start, h0 - 0.91], [end, h1 - 0.91], u - 0.105, u + 0.105)
      p.band('mouthSide', [start, floor], [start, h0 - 0.91], u - 0.105, u + 0.105)
    }
  }
}

function apron(add) {
  const { front, exit, panes, doors, utility } = rooms.under, p = onDeck(add, decks.main)
  const start = stadium.shell.rails.main.fence[0]
  p.box('vault', [-71.4, 71.4], [front + 0.085, front + 0.5], [0, 2.57])
  p.strip('vault', [[start, 2.7], [start, 2.33], [front, 1.78], [front + 0.12, 1.78]], -71.4, 71.4)
  const flat = (name, [a, b, z, h]) => p.band(name, [front, z], [front, h], a, b)
  flat('mainTunnel', exit)
  for (const rect of panes) flat('mainGlazing', rect)
  for (const rect of doors) flat('mainFieldDoors', rect)
  for (const rect of utility) flat('mainUtility', rect)
  for (const [a, b, z, h] of rooms.main.lower) {
    const s = 55.962
    p.band('mainLower', [s, z], [s, h], a, b)
    p.box('mouthSide', [a - 0.28, b + 0.28], [s, s + 1.1], [h, h + 0.39], [])
    for (const u of [a - 0.16, b + 0.16]) p.box('mouthSide', [u - 0.16, u + 0.16], [s - 2.8, s + 0.2], [z, h])
  }
  for (const [[a, y, za], [b, , zb]] of rooms.main.deck) {
    add('mainTerraces', [p3(a, y, za - 0.91), p3(b, y, zb - 0.91), p3(b, y, zb), p3(a, y, za)])
  }
}

function rear(add) {
  const edge = (name, path, depth) => {
    for (const [[a, b, z], [x, y, h]] of pairs(path)) {
      add(name, [p3(a, b, z - depth), p3(x, y, h - depth), p3(x, y, h), p3(a, b, z)])
      add('vault', [p3(a, b, 0), p3(x, y, 0), p3(x, y, h - depth), p3(a, b, z - depth)])
    }
  }
  const both = (key, points) => {
    edge(key, points, 0.92)
    edge(key, points.map(([x, y, z]) => [-x, y, z]), 0.92)
  }
  both('mainFlank', rooms.main.rear)
  both('backWings', rooms.back.wing)
  both('backParapet', [[0, ...rooms.back.rear[0].slice(1)], ...rooms.back.rear])
  const [a, b, c] = rooms.back.corner
  add('backCorner', [a, b, c, a.map((x, i) => (x + c[i]) / 2)].map(x => p3(...x)))
}

function corners(add, dir) {
  const { endPosts, northCorner } = stadium.shell.arch
  const at = (x, s, h) => p3(dir * x, -s, h)
  for (const [a, b] of pairs(endPosts.M)) {
    const point = (c, h) => at(c[0], c[1] + 0.77, h)
    const height = c => c[3] - 2.6
    add('cornerWall', [point(a, 0), point(b, 0), point(b, height(b)), point(a, height(a))])
    add('cornerWall', [point(a, height(a)), point(b, height(b)), point(b, height(b) + 0.81), point(a, height(a) + 0.81)])
  }
  const cut = (a, b) => dir > 0 ? [a, b] : [-b, -a]
  const z = rowLine('main', stadium.plan.main.cross).floor, steps = 38
  block(add, 'access', cut(71.39, 73.87), [-57, -47.4], [z - 0.43, z], [])
  block(add, 'apronWall', cut(71.4, 73.95), [-49.12, -47.65], [0, z - 0.43])
  for (let i = 0; i < steps; i++) {
    const a = 73.87 + 0.304 * i, b = a + 0.304, h = z * (1 - i / steps)
    block(add, 'cornerStair', cut(a, b), [-51.4, -48.3], [h - 0.61, h], [dir > 0 ? 'low_x' : 'high_x'])
  }
  const start = dir > 0 ? northCorner : endPosts.B
  const top = ([x, y, z]) => p3(x * dir, y + 0.12, z)
  for (const [a, b] of pairs(start)) {
    const left = top(a), right = top(b)
    add('cornerWall', [{ ...left, z: 0 }, { ...right, z: 0 }, right, left])
  }
}

function screen(add, name, sign) {
  const { board, screen } = rooms[name], [s, a, b, z, h] = board, [depth, left, right, base, top] = screen
  const at = (d, y, up) => p3(sign * d, y, up)
  const rectangle = (key, d, lo, hi, low, high) => {
    const x0 = sign > 0 ? lo : hi, x1 = sign > 0 ? hi : lo
    add(key, [at(d, x0, low), at(d, x1, low), at(d, x1, high), at(d, x0, high)], [0, 0, 1, 0, 1, 1, 0, 1])
  }
  rectangle(name + 'Board', s, a, b, z, h)
  rectangle(name + 'Face', Math.min(s - 0.045, depth), left, right, base, top)
  const back = s + (sign > 0 ? 2.42 : 3.52)
  block(add, 'screenBody', sign > 0 ? [s, back] : [-back, -s], [a, b], [z, h], [sign > 0 ? 'low_x' : 'high_x'])
  if (sign > 0) {
    const north = rooms.north
    rectangle('northBoard', s - 0.025, a, b, z, north.beam)
    rectangle('lintel', s - 0.028, left, right, top + 0.34, h - 0.36)
    const outline = north.base.map(([y, h]) => at(97.339, y, h))
    const centre = at(97.339, -0.189, 5.06)
    add('northBase', [outline[0], outline[1], outline[2], outline[3]])
    add('northBase', [outline[3], outline[4], outline[5], outline[6]])
    add('northBase', [outline[0], outline[3], outline[6], centre])
    block(add, 'access', [97.34, 99.59], [-3.47, 3.51], [3.22, 5.86])
  } else {
    rectangle('southBoard', s - 0.204, ...rooms.south.plate)
    for (const y of rooms.south.legs) {
      const width = Math.abs(y) < 1 ? 0.89 : 0.28
      block(add, 'southLegs', [-98.69, -98.08], [y - width, y + width], [rooms.south.floor, z])
    }
    const [rear, , front] = rooms.south.plant
    block(add, 'southPlant', [rear[0], front[0]], [front[1], rear[1]], [rooms.south.floor, (rooms.south.plant[1][2] + front[2]) / 2])
    block(add, 'access', [-103.65, -96.4], [-8.46, 8.46], [0, rooms.south.floor])
  }
}

export function build(add) {
  suite(add)
  for (const name of ['main', 'back']) openings(add, name)
  apron(add)
  rear(add)
  for (const dir of [-1, 1]) corners(add, dir)
  screen(add, 'north', 1)
  screen(add, 'south', -1)
}
