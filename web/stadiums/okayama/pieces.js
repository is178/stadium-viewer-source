import { benches as seats } from './rows.js'
import { section, d } from './geometry.js'
import { along, grille } from '../../src/detail/rails.js'
import { collect } from '../../src/detail/pieces.js'
import { KIND } from '../../src/detail/mesh.js'
import { hash } from '../../src/detail/random.js'
import { shapes } from './build.js'
import { chord, height, lamps, leading, lip, poles, pressY, rear, roofPoint, towers, towerPoint, towerRim } from './roof.js'
import { backEdge, portals, ring } from './stands.js'

const steel = 0xb9bcb8, pale = 0xdedfd9, dark = 0x484d4e
const looks = Object.fromEntries(Object.entries(shapes.light).map(([name, colour]) => [
  name, [colour, name === 'terrace' ? KIND.step : ['riser', 'wall', 'press'].includes(name) ? KIND.concrete : name === 'bank' ? KIND.plain : KIND.steel]
]))
const box = (mesh, x, y, z, w, h, l, colour, kind = KIND.plain) => mesh.box([x, y, z], [w / 2, 0, 0], [0, h / 2, 0], [0, 0, l / 2], colour, kind)
function fence({ mesh, bars }) {
  for (const { stand, centre, width, front, rear, low, z } of portals) {
    const high = side => ring(stand, centre + side * width, rear - .12, z)
    const mid = side => ring(stand, centre + side * width, rear - .12, z - .64)
    const lowEnd = side => ring(stand, centre + side * width, front, low + 1.06)
    for (const side of [-1, 1]) {
      mesh.pipes.add(high(side), mid(side), .025, dark)
      mesh.pipes.add(lowEnd(side), high(side), .025, dark)
    }
    mesh.pipes.add(high(-1), high(1), .023, dark)
    grille(bars, [mid(-1), mid(1)], [0, .63], { gap: .125, bar: .012 }, steel)
  }
  for (const [stand, end, r, z] of [['main', 93.3, 62.04, 3.04], ['back', 91.2, 61, 1.85], ['back', 91.2, backEdge - .15, section('back', 23).floor]]) {
    const path = Array.from({ length: 85 }, (_, i) => ring(stand, (i - 42) * end / 42, r, z))
    const up = ([x, y, z], h) => [x, y, z + h]
    for (const p of along(path, 1.8)) mesh.pipes.add(p, up(p, 1), .0235, steel)
    for (const h of [.18, .62, 1]) for (let i = 1; i < path.length; i++) mesh.pipes.add(up(path[i - 1], h), up(path[i], h), .0195, steel)
    grille(bars, path, [.18, .62], { gap: .14, bar: .014 }, steel)
  }
}
function seatRails({ mesh }) {
  for (const { stand, at, count } of seats) {
    if (stand === 'pitch') continue
    mesh.beam(at(-.32, .13, .34), at(count - .68, .13, .34), .067, 0x3c4443, KIND.steel)
  }
}
function stairs({ mesh }) {
  for (const stand of ['main', 'back']) {
    const main = stand === 'main', [turn, n, , step] = d[stand + '_wings']
    const centre = d[stand + '_straight'][2]
    const axes = Array.from({ length: Math.round(2 * turn / centre) + 1 }, (_, i) => i * centre - turn)
    for (let i = 1; i < n; i++) for (const sign of [-1, 1]) axes.push(sign * (turn + i * step * 75))
    for (const u of axes) for (let i = 2; i <= (main ? 24 : 23); i++) {
      const { distance, floor } = section(stand, i)
      if (portals.some(g => g.stand === stand && Math.abs(g.centre - u) < 1.8 && distance > g.front && distance < g.rear)) continue
      const prev = section(stand, i - 1), half = main ? .41 : .4
      const mid = ring(stand, u, distance - half, (prev.floor + floor) / 2)
      const left = ring(stand, u - .39, distance - half, mid[2])
      const right = ring(stand, u + .39, distance - half, mid[2])
      const at = (dx, r, z) => ring(stand, u + dx, distance - half + r, z)
      mesh.quad(left, right, at(.39, -.32, mid[2]), at(-.39, -.32, mid[2]), 0xbfbdb7, KIND.step)
      mesh.quad(at(-.39, -.32, prev.floor), at(.39, -.32, prev.floor), at(.39, -.32, mid[2]), at(-.39, -.32, mid[2]), 0x92908b, KIND.concrete)
      if (!main || i % 2 || i === 10) continue
      const a = at(0, -.3, mid[2] + .87), b = at(0, .45, floor + .87)
      mesh.pipes.add(a, b, .024, 0x858887)
      mesh.pipes.add(a, at(0, -.3, mid[2]), .024, 0x858887)
      mesh.pipes.add(b, at(0, .45, floor), .024, 0x858887)
    }
  }
}
function truss({ mesh }) {
  const iron = 0x64615a
  for (let i = -15; i < 15; i++) {
    const x = i * 5.7 + .4
    const at = (t, side, drop) => roofPoint(x + side * 5.7, t, drop)
    for (let j = 0; j < 6; j++) {
      mesh.tube(at(j / 6, 0, .58), at((j + 1) / 6, 1, .58), .04, iron, KIND.steel, 5)
      mesh.tube(at(j / 6, 1, .58), at((j + 1) / 6, 0, .58), .04, iron, KIND.steel, 5)
      const bottom = t => at(t, 0, (lip(x) - chord(x) - .23) * (1 - t) + 1.1 * t)
      mesh.tube(bottom(j / 6), at((j + 1) / 6, .5, .57), .077, iron, KIND.steel, 6)
      mesh.tube(bottom((j + 1) / 6), at(j / 6, .5, .57), .077, iron, KIND.steel, 6)
    }
  }
  for (const [x, y] of poles) {
    const end = Math.max(y, rear(x) + .42)
    mesh.tube([x, y, height(x, y) - 1.8], [x, end, height(x, end) - .34], .16, pale, KIND.steel)
  }
  for (let i = -15; i <= 15; i++) {
    const x = i * 5.7 + .4
    const drop = lip(x) - chord(x) - .2
    const p = (j, h) => roofPoint(x, j / 10, h)
    mesh.tube(p(0, drop), p(10, 1.1), .18, iron, KIND.steel)
    for (let j = 0; j < 10; j++) {
      const at = k => p(k, k % 2 ? .45 : drop + (1.1 - drop) * k / 10)
      mesh.tube(at(j), at(j + 1), .081, iron, KIND.steel, 6)
    }
  }
}
function purlins({ mesh }) {
  for (let j = 0; j <= 15; j++) for (let x = -90; x < 90; x += 3) {
    const p = (dx, depth) => roofPoint(x + dx, j / 15, depth)
    mesh.beam(p(0, .42), p(3, .42), .18, 0x77756d, KIND.steel)
    if (!j) for (const drop of [1.83, 2.46]) mesh.beam(p(0, drop), p(3, drop), .18, steel, KIND.steel)
  }
}
function windows({ mesh }) {
  for (let i = 0; i < 37; i++) {
    const p = (j, z) => {
      const x = -42.6 + (i + j) * 2.01
      return [x, pressY + .05, z]
    }
    mesh.quad(p(.04, 18.6), p(.95, 18.6), p(.95, 20.65), p(.04, 20.65), i % 4 ? 0x445563 : 0x576779, KIND.glass)
    mesh.beam(p(0, 20.7), p(1, 20.7), .24, steel)
  }
}
function lowerBeam({ mesh }) {
  const p = x => [x, -68.2, chord(x) + .16]
  for (let i = -30; i < 30; i++) {
    const a = i * 3, b = a + 3
    mesh.tube(p(a), p(b), .16, steel, KIND.steel)
    mesh.tube(leading(a), leading(b), .16, steel, KIND.steel)
    mesh.tube(p(a), leading(a), .14, steel, KIND.steel)
    for (const k of [0, 1]) {
      const x = a + 1.5 * k
      const toe = [x, -68.2, chord(x) + .20]
      mesh.tube(toe, roofPoint(x, .87, 1.24), .15, 0x696762, KIND.steel)
      mesh.tube(toe, roofPoint(x, .05, .4), .096, steel, KIND.steel)
      mesh.tube(toe, roofPoint(x + .75, .22, .4), .065, steel, KIND.steel)
      mesh.tube(roofPoint(x, .08, 1.6), roofPoint(x + 1.5, .08, .5), .062, steel, KIND.steel)
    }
    const ledge = (x, off) => [x, -68.2 - off, chord(x) + 1.22]
    mesh.quad(ledge(a, 0), ledge(b, 0), ledge(b, 1.25), ledge(a, 1.25), dark, KIND.steel)
    for (const off of [.55, 1.1, 1.6, 2.1]) {
      const rail = x => [x, -68.4, chord(x) + off]
      mesh.beam(rail(a), rail(b), .135, dark, KIND.steel)
    }
    for (const drop of [.61, 1.07]) mesh.tube(roofPoint(a, .045, drop), roofPoint(b, .045, drop), .087, steel, KIND.steel)
    mesh.tube(p(a), roofPoint(b, 0, 1.85), .075, steel, KIND.steel)
    mesh.tube(p(b), roofPoint(a, 0, 1.85), .075, steel, KIND.steel)
    mesh.tube(p(a), roofPoint(a, .14, .45), .084, steel, KIND.steel)
  }
}
function frame({ mesh }) {
  for (const t of towers) {
    const p = (s, h) => towerPoint(t, s, h)
    for (let i = 1; i < towerRim.length; i++) mesh.beam(p(...towerRim[i - 1]), p(...towerRim[i]), .19, dark)
    for (let j = 0; j < 8; j++) {
      const w = Math.min(8.45, 4 + j)
      mesh.beam(p(-w, 38 + j), p(w, 38 + j), .13, dark)
    }
    for (let i = -8; i <= 8; i++) mesh.beam(p(i, 37.9 + Math.max(0, Math.abs(i) - 4)), p(i, 46.1 - i * i * .011), .13, dark)
  }
}
function lights(mesh, back) {
  for (const { at: [x, y, z] } of lamps) if (back === (y > 0)) {
    box(mesh, x, y, z, .56, .45, .52, dark, KIND.steel)
    mesh.tube([x, y, z], [x, y + (back ? -.31 : .31), z - .14], .24, pale, KIND.steel)
  }
}
function boards({ mesh }) {
  for (let i = -14; i <= 14; i++) {
    const p = (k, z) => ring('back', 5.9 * i + k, 60.93, z)
    const tint = [0x9c3044, 0x427599, 0xe0dcd2, 0x48755d, 0x334672][Math.abs(i) % 5]
    mesh.quad(p(-2.83, .15), p(2.83, .15), p(2.83, 1.74), p(-2.83, 1.74), i % 3 ? pale : tint)
    for (let j = -4; j <= 4; j++) {
      const x = .52 * j
      mesh.quad(p(x, .8), p(x + .39, .8), p(x + .39, 1.22), p(x, 1.22), i % 3 ? tint : pale)
    }
  }
}
function advertising({ mesh }) {
  const tones = [0x8d2638, 0x345c8b, 0xb73c44, 0x447c69, 0x343f59, 0xb98739]
  function panel(x, y, dx, dy, j) {
    const front = (u, v, offset) => [x + dx * u - dy * offset, y + dy * u + dx * offset, v]
    const label = tones[Math.abs(j) % tones.length]
    const p = (u, v) => front(u, v, 0)
    mesh.quad(p(-2.32, .02), p(2.32, .02), p(2.32, .91), p(-2.32, .91), j % 3 ? 0xecebe1 : label)
    for (const sign of [-1, 1]) for (let k = -4; k <= 4; k++) {
      const at = (u, v) => front(k * .43 + u, v, sign * .018)
      mesh.quad(at(-.16, .31), at(.16, .31), at(.16, .63), at(-.16, .63), j % 3 ? label : pale)
    }
  }
  for (let i = -10; i <= 10; i++) panel(4.7 * i, 37.1, 1, 0, i)
  for (const sign of [-1, 1]) for (let i = -6; i <= 6; i++) {
    panel(sign * 58.7, i * 4.7, 0, 1, i + 4)
    panel(sign * 63, i * 4.7, 0, 1, i + 1)
  }
}
function benches({ mesh }) {
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const at = (side, k) => [sign * 15 + side * 5.5, -43.5 - 1.8 * Math.sin(k * .21), .4 + 1.8 * Math.cos(k * .21)]
      mesh.quad(at(-1, i), at(1, i), at(1, i + 1), at(-1, i + 1), 0xc7caca)
      for (const side of [-1, 0, 1]) mesh.beam(at(side, i), at(side, i + 1), .05, steel)
    }
    box(mesh, sign * 15, -45.2, .26, 11, .16, .52, 0x324448)
    for (let i = 0; i < 17; i++) box(mesh, sign * (10.1 + .61 * i), -44.3, .55, .5, .46, .64, 0x962443)
  }
}
function flags({ mesh }) {
  for (let i = -3; i <= 3; i++) {
    const x = i * 4, y = backEdge - .04
    mesh.tube([x, y, section('back', 23).floor], [x, y, 16], .044, steel, KIND.steel)
    mesh.quad([x, y, 15.95], [x + 1.9, y + .5, 15.6], [x + 1.9, y + .5, 14.4], [x, y, 14.75], [pale, 0xa32a40, 0x2e405a][Math.abs(i) % 3])
  }
}

export const pieces = collect({ building: { looks, pieces: { fence, stairs, seatRails, truss, purlins, windows, boards, advertising, benches, flags,
  chord: lowerBeam, frame, lighting: ({ mesh }) => lights(mesh, false), array: ({ mesh }) => lights(mesh, true)
} }, park: { pieces: { trees, town, hills } } })

function trees({ mesh }) {
  for (let i = 0; i < 220; i++) {
    const a = i * 2.4, h = k => hash(i, k, 42)
    const x = Math.cos(a) * (125 + h(0) * 18), y = Math.sin(a) * (103 + h(1) * 15)
    const z = 5 + h(2) * 9
    mesh.tube([x, y, 0], [x, y, z], .25, 0x514940, 0, 5)
    for (let j = 0; j < 6; j++) {
      const l = x + Math.sin(j * 3.8) * 2, r = y + Math.cos(j * 3.8) * 2
      const radius = 1.45 + h(j + 6), top = z + 3 * h(9 + j)
      const colour = [0x405337, 0x556643, 0x596b46, 0x3c5038][(j + i) % 4]
      const at = (k, size, height) => {
        const a = 2 * Math.PI * k / 7
        const d = radius * size * (.85 + .3 * h(k % 7 + j))
        return [l + d * Math.cos(a), r + d * Math.sin(a), height]
      }
      for (let k = 0; k < 7; k++) {
        const waist = t => at(t, 1, z - 1)
        mesh.quad(at(k, .23, z - 3.5), at(k + 1, .23, z - 3.5), waist(k + 1), waist(k), colour)
        mesh.quad(waist(k), waist(k + 1), at(k + 1, .04, top), at(k, .04, top), colour)
      }
    }
  }
}
function town({ mesh }) {
  box(mesh, -175, 153, 20, 43, 22, 40, 0xcecec9)
  box(mesh, -174, 153, 42, 20, 14, 4, 0xe4dfce)
  box(mesh, -175, 141, 30, 32, 2.2, 20, 0x674747)
  for (let i = -4; i <= 4; i++) for (let j = 0; j < 6; j++) {
    box(mesh, -175 + 3.55 * i, 139.8, 21.7 + j * 3.2, 1.24, .25, 1.65, 0xa6a5a3)
  }
  for (const [x, y, n] of [[97, 214, 9], [144, 248, 9], [-95, 185, 7], [-42, 180, 6]]) {
    box(mesh, x, y, n * 1.6, 19, 14, n * 3.2, 0x746963)
    for (let j = 1; j <= n; j++) {
      box(mesh, x, y - 7.1, j * 3.2 - 1.35, 18, 1, 2, 0x484947)
      box(mesh, x, y - 7.7, j * 3.2 - 2.6, 19, 2, 1, 0xb9b5a5)
    }
  }
  for (let i = 0; i < 130; i++) {
    const a = i * 2.4, r = 178 + 98 * hash(i, 19, 3)
    const x = r * Math.cos(a), y = r * Math.sin(a)
    const levels = 2 + Math.floor(hash(i, 2, 6) * 4), w = 7 + hash(i, 7, 3) * 13
    box(mesh, x, y, levels * 1.55, w, 10, levels * 3.1, [0xa79987, 0xd8d4c9, 0x91928b, 0x95918d][i % 4])
    box(mesh, x, y, levels * 3.1 + .55, w * .38, 4, 1.1, 0x737675)
    for (let j = 0; j < levels; j++) box(mesh, x, y, 1.7 + j * 3.1, w + .1, 10.1, 1.12, 0x545862)
  }
  for (let i = 0; i < 46; i++) {
    const x = Math.cos(i * 2.4) * 185, y = Math.sin(i * 2.4) * 166
    const n = 2 + Math.floor(hash(i, 8, 3) * (y > 0 ? 3 : 5))
    box(mesh, x, y, n * 1.6, 17, 14, n * 3.2, [0xb9b6ab, 0xc0b3a1, 0x9c9c97][i % 3])
    for (let j = 1; j <= n; j++) {
      box(mesh, x, y, j * 3.2 - 1.8, 17.05, 14.05, 1.25, 0x68727c)
      box(mesh, x, y, j * 3.2 - 1.1, 17.6, 14.6, .28, pale)
    }
  }
}
function hills({ mesh }) {
  const heights = [23, 27, 31, 35, 31, 29, 35, 43, 40, 41, 43, 45, 46, 52, 49, 46, 43, 36, 35, 33, 30, 26, 25, 28, 30, 33, 27, 23, 20, 23, 20]
  const p = (i, top) => {
    const a = (i - 60) * Math.PI / 180, j = Math.floor(i / 5)
    const h = heights[j] + ((heights[j + 1] ?? heights[j]) - heights[j]) * (i % 5) / 5
    return [355 * Math.cos(a), 355 * Math.sin(a), top ? h + hash(i, 2, 6) * 1.6 - .8 : -1]
  }
  for (let i = 0; i < 150; i++) mesh.quad(p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1), 0x748884)
}
