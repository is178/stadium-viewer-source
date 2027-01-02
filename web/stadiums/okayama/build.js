import { d } from './geometry.js'
import { stands } from './stands.js'
import { roof } from './roof.js'

const light = {
  entry: 0x222931, jamb: 0xbbbcb8, terrace: 0xb1afa9, riser: 0x86847f, wall: 0x505150, platform: 0x84827d,
  canopy: 0xd3d6d6, soffit: 0x555247, posts: 0xd7d7cf, press: 0x787673, tower: 0x343533,
  ground: 0x797e74, lane: 0xb45e52, mark: 0xebe5cf, turf: 0x5d9042, bank: 0x595c3b,
  screen: 0x142331, cabinet: 0x222932, legs: 0x616362
}

function field(face, box) {
  face('ground', [-190, -175, -.04], [190, -175, -.04], [190, 175, -.04], [-190, 175, -.04])
  const oval = (r, z) => {
    const ring = []
    for (const side of [1, -1]) for (let i = 0; i <= 64; i++) {
      const t = Math.PI * (i / 64 - .5)
      ring.push([side * (42.195 + r * Math.cos(t)), side * r * Math.sin(t), z])
    }
    return ring
  }
  const band = (name, a, b) => {
    for (let i = 0; i < a.length; i++) face(name, a.at(i - 1), a[i], b[i], b.at(i - 1))
  }
  const inside = oval(36.5, -.018)
  band('lane', inside, inside.map(([x]) => [Math.sign(x) * 42.195, 0, -.018]))
  face('turf', [-55.7, -36.3, -.012], [55.7, -36.3, -.012], [55.7, 36.3, -.012], [-55.7, 36.3, -.012])
  band('lane', inside, oval(47.48, -.018))
  for (let i = 0; i <= 9; i++) {
    const r = 36.5 + i * 1.22
    band('mark', oval(r, -.01), oval(r + .055, -.01))
  }
  for (const side of [-1, 1]) {
    const curve = (x, z) => Array.from({ length: 45 }, (_, i) => {
      const a = (i - 22) * .04
      return [side * (42.2 + (x - 42.2) * Math.cos(a)), (x - 42.2) * Math.sin(a), z]
    })
    let from = curve(93, 0)
    for (const [x, z] of [...d.north_bank, [116, .05]]) {
      const to = curve(x, z)
      for (let i = 1; i < to.length; i++) face('bank', from[i - 1], from[i], to[i], to[i - 1])
      from = to
    }
  }
  const [x, a, b, l, h] = d.north_screen
  face('screen', [x, b, l], [x, a, l], [x, a, h], [x, b, h])
  box('cabinet', x + .76, (a + b) / 2, l - .24, 1.45, b - a + .48, h + .24)
  for (const y of [-8, -.8, 6.4]) box('legs', x + .8, y, 0, .8, .78, l)
}

function build(add) {
  const face = (name, ...points) => add(name, points.map(([x, y, z]) => ({ x, y, z })))
  function box(name, x, y, low, w, depth, high) {
    const rim = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * w / 2, y + j * depth / 2])
    const at = z => rim.map(p => [...p, z]), a = at(low), b = at(high)
    face(name, ...a)
    face(name, ...b)
    for (let i = 0; i < 4; i++) face(name, a.at(i - 1), a[i], b[i], b.at(i - 1))
  }
  field(face, box)
  stands(face)
  roof(face, box)
}

export const shapes = { build, light, ground: new Set(['ground', 'lane', 'mark', 'turf']), clear: new Set(), screens: new Set(['screen']) }
