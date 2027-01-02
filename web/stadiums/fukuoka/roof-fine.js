import { along, arc, endAt, fabric, head, lamps, light, roof, sides, stations } from './roof.js'
import { d } from './geometry.js'
import { pairs } from '../../src/pen.js'
import { letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const types = { archKeel: 90, archApron: 90, archSoffit: 90, archTail: 90, archReturn: 90, archFabric: 91, archBand: 91, archSlot: KIND.steel, archBacking: KIND.plain }
const exposure = { archReturn: 5.85, archSoffit: 4.25, archKeel: 2.38, archApron: 1.2, archFabric: 2.45, archBacking: 0.61 }
export const looks = Object.fromEntries(Object.entries(light).map(([name, hex]) =>
  [name, [albedo(hex, exposure[name] ?? 1.55), types[name] ?? KIND.concrete]]))
export const kinds = `
if (kind == 90) {
  float panel = abs(fract(u.x + .5) - .5);
  float joint = 1. - smoothstep(.002, .005 + fwidth(u.x), panel);
  c *= .98 - joint * .24 / (1. + 110. * fwidth(u.x)) + .07 * (noise(vP.xz * .73) - .5);
  under *= 1. - .58 * smoothstep(.18, 1., uFlood) * max(.0, -n.z);
}
else if (kind == 91) {
  float x = vP.x / 3.44, seam = abs(fract(x + .5) - .5);
  float gap = 1. - smoothstep(.003, .01 + fwidth(x), seam);
  c *= .91 + .08 * noise(vP.xy * .23) - .2 * gap / (1. + 83. * fwidth(x));
  c *= mix(1., .25, max(0., -n.z));
  float overhead = smoothstep(21., 34., vP.y * sign(uEye.y));
  float day = 1. - smoothstep(.1, .56, uFlood);
  add = vec3(.161, .147, .113) * day * overhead * smoothstep(.65, 1., -n.z) * (1. - .36 * gap);
  add += vec3(.012, .013, .009) * (1. - day);
} else if (kind == 92) {
  float cell = step(.09, fract(u.x * 5.)) * step(.09, fract(u.y * 3.));
  add = vec3(.99, .972, .90) * (.06 + 29. * uFlood) * (.78 + .22 * cell);
}`

const steel = 0xc5c6c4, bright = 0xe0dfdd, dull = 0x989995
const shifted = (p, dir, distance) => p.map((v, i) => v + distance * dir[i])
const scaled = (p, k) => p.map(v => v * k)
const up = (p, dz) => [p[0], p[1], p[2] + dz]
const both = make => ({ mesh }) => { for (const side of sides) make(mesh, side) }
function pipe(mesh, curve, limit, radius, tint = steel) {
  for (const [a, b] of pairs(stations(limit))) mesh.pipes.add(curve(a), curve(b), radius, tint)
}

function chord(mesh, side) {
  const lower = n => arc(side, n, 'chord'), upper = n => arc(side, n, 'rail')
  pipe(mesh, lower, 24, 0.286, dull)
  pipe(mesh, upper, 23.5, 0.232, dull)
  for (let i = -23; i <= 23; i++) {
    for (const k of [-0.5, 0.5]) mesh.pipes.add(lower(i), upper(i + k), 0.105, dull)
  }
}

function rail(mesh, side) {
  const at = (n, h) => arc(side, n, 'rail', h)
  for (const h of [0.25, 0.72, 1.2]) pipe(mesh, n => at(n, h), 19.5, h < 0.3 ? 0.067 : 0.023)
  for (const n of stations(19.5, 0.5)) mesh.pipes.add(at(n, 0.25), at(n, 1.2), 0.024, steel)
}

// 下弦材は半区画ずつずれる。前の2列は個別に測った円弧、奥は膜の勾配に沿う。
function truss(mesh, top, bottom, count, previous) {
  pipe(mesh, top, count, 0.077)
  pipe(mesh, bottom, count, 0.069, bright)
  for (let n = 0.5 - count; n < count; n++) {
    for (const k of [-0.5, 0.5]) {
      mesh.pipes.add(top(n), bottom(n + k), 0.047, bright)
      if (previous) mesh.pipes.add(top(n), previous.lower(n + k), 0.047, steel)
    }
    if (previous) {
      mesh.pipes.add(top(n), previous.upper(n), 0.074, dull)
      mesh.pipes.add(bottom(n + 0.5), previous.lower(n + 0.5), 0.053, steel)
    }
  }
}
function grid(mesh, side) {
  let previous
  for (const i of [1, 2]) {
    const upper = n => arc(side, n, 'top' + i), lower = n => arc(side, n, 'bottom' + i)
    truss(mesh, upper, lower, 21.5, previous)
    previous = { upper, lower }
  }
}
function lattice(mesh, side) {
  let previous = { lower: n => arc(side, n, 'bottom2'), upper: n => arc(side, n, 'top2') }
  for (let i = 0; i < 6; i++) {
    const upper = n => up(fabric(side, endAt(n), (3.1 + i) / 8.28), -0.17)
    const lower = n => up(fabric(side, endAt(n), (3.48 + i) / 8.55), -1.77)
    truss(mesh, upper, lower, 21.5 - i, previous)
    previous = { upper, lower }
  }
}

function walks(mesh, side) {
  for (const [key, count] of [['nearWalk', 19.5], ['farWalk', 15.5]]) {
    const foot = n => arc(side, n, key, 0.30)
    for (const [a, b] of pairs(stations(count))) {
      mesh.beam(foot(a), foot(b), 0.85, 0x797a78, KIND.steel, 0.10)
      for (const sign of [-1, 1]) {
        const at = (n, h) => shifted(up(foot(n), h), [0, 1, 0], sign * 0.41)
        for (const h of [0.10, 0.59, 1.07]) mesh.pipes.add(at(a, h), at(b, h), h < 0.2 ? 0.055 : 0.023, dull)
        for (const n of [a, a + 0.5]) mesh.pipes.add(at(n, 0), at(n, 1.07), 0.024, steel)
      }
      mesh.pipes.add(foot(a), arc(side, a, key, 2.04), 0.041, dull)
    }
  }
  for (const n of [-8, 8]) {
    const a = arc(side, n, 'rail'), b = arc(side, n, 'nearWalk', 0.30)
    mesh.beam(a, b, 0.96, dull, KIND.steel, 0.11)
    for (const s of [-1, 1]) {
      const at = (t, h) => shifted(up(along(a, b, t), h), [1, 0, 0], s * 0.44)
      mesh.pipes.add(at(0, 1), at(1, 1), 0.03, steel)
      for (let i = 0; i <= 6; i++) mesh.pipes.add(at(i / 6, 0), at(i / 6, 1), 0.022, steel)
    }
  }
}

function fixtures({ mesh }) {
  for (const { at: mount, station, row } of lamps) {
    const sign = row === 'M' ? 1 : -1, a = station * roof.angle
    const right = [Math.cos(a), 0, -Math.sin(a)]
    const sky = [0.83 * Math.sin(a), 0.56 * sign, 0.83 * Math.cos(a)]
    const front = [-0.56 * Math.sin(a), 0.83 * sign, -0.56 * Math.cos(a)]
    const at = shifted(mount, sky, -0.21)
    mesh.box(shifted(at, front, -0.12), scaled(right, 0.30), scaled(front, 0.11), scaled(sky, 0.40), 0x494b4c, KIND.steel)
    for (const i of [-1, 1]) {
      const centre = shifted(at, sky, 0.185 * i)
      const point = (x, z) => shifted(shifted(centre, right, x * 0.246), sky, z * 0.172)
      mesh.quad(point(-1, -1), point(1, -1), point(1, 1), point(-1, 1), 0xd8dadd, 92)
    }
  }
}
function down({ mesh }) {
  for (const [key, indices] of Object.entries(roof.walkLights)) for (const n of indices) {
    const at = arc(sides[0], n, key)
    mesh.box(up(at, 0.16), [0.23, 0, 0], [0, 0.17, 0], [0, 0, 0.11], 0x575553, KIND.steel)
    mesh.box(at, [0.19, 0, 0], [0, 0.14, 0], [0, 0, 0.048], 0xe0dcd0, 92)
  }
}
function fitting(mesh, i, w, h) {
  const [u, y, z] = roof.boxes[Math.abs(i)], x = i < 0 ? -u : u
  const a = Math.atan2(x, z - d.arch_top + d.arch_radius)
  const horizontal = [Math.cos(a), 0, -Math.sin(a)], vertical = [Math.sin(a), 0, Math.cos(a)]
  mesh.box([x, -y - 0.17, z], scaled(horizontal, w / 2), [0, 0.175, 0], scaled(vertical, h / 2), 0x27282a, KIND.steel)
  for (let j = 1; j < 8; j++) {
    const mid = shifted([x, -y + 0.015, z], vertical, h * (j / 8 - 0.5))
    mesh.beam(shifted(mid, horizontal, -0.46 * w), shifted(mid, horizontal, 0.46 * w), 0.026, 0x12161a)
  }
}

function braces(mesh, side) {
  const beam = n => arc(side, n, 'rail')
  const top = n => arc(side, n, 'membrane', -0.19)
  const front = n => arc(side, n, 'chord')
  const inner = n => arc(side, n, 'bottom1')
  for (const [a, b] of pairs(stations(21.5))) {
    const mid = (a + b) / 2
    mesh.pipes.add(beam(a), top(a), 0.086, dull)
    mesh.pipes.add(beam(a), top(b), 0.066, dull)
    mesh.pipes.add(top(a), top(b), 0.092, steel)
    mesh.pipes.add(beam(a), inner(a), 0.069, steel)
    mesh.pipes.add(beam(a), arc(side, mid, 'top1'), 0.074, steel)
    mesh.pipes.add(front(mid), inner(a), 0.061, dull)
    mesh.pipes.add(front(mid), inner(b), 0.061, dull)
    mesh.pipes.add(arc(side, mid, 'top1'), top(a), 0.073, dull)
    mesh.pipes.add(arc(side, mid, 'top1'), top(b), 0.073, dull)
  }
  for (const [a, b] of pairs(stations(19.5, 0.5))) {
    const apex = arc(side, (a + b) / 2, [47.06, 26.75])
    const lower = n => arc(side, n, [46.95, 25.39])
    mesh.beam(lower(a), apex, 0.065, bright, KIND.steel)
    mesh.beam(lower(b), apex, 0.065, bright, KIND.steel)
    mesh.beam(lower(a), lower(b), 0.076, bright, KIND.steel)
  }
  for (const { at, row, station } of lamps) {
    if (row !== side.id) continue
    const y = side.sign * 47.42, z = at[2] - 0.06
    mesh.box([at[0], y, z], [0.29, 0, 0], [0, 0.097, 0], [0, 0, 0.33], 0x454544, KIND.steel)
    mesh.box([at[0], y + side.sign * 0.1, z - 0.2], [0.19, 0, 0], [0, 0.03, 0], [0, 0, 0.075], 0x797a76, 92)
    if (Math.abs(station % 1) < 0.18) {
      const light = arc(side, station, [49.82, 24.89])
      mesh.box(light, [0.23, 0, 0], [0, 0.17, 0], [0, 0, 0.14], 0xdbdece, 92)
    }
  }
}
function eaveFrame(mesh, side) {
  for (const [i, j] of pairs(roof.postIndex[side.id])) {
    if (j - i > 2) continue
    const front = n => head(side, n * d.side_bay)
    const back = n => shifted(front(n), [0, side.sign, 0], roof.rearGap)
    for (const at of [front, back]) {
      const a = at(i), b = at(j)
      mesh.beam(a, b, 0.53, 0x787976, KIND.steel, 0.49)
      if (at === back) mesh.quad(up(a, -1.54), up(b, -1.54), b, a, 0x424345, KIND.plain)
      mesh.beam(up(a, -0.85), up(b, -0.85), 0.12, 0x8c8b86, KIND.steel, 0.16)
      for (let n = 0; n < 6; n++) {
        const s = along(a, b, n / 6), t = along(a, b, (n + 1) / 6)
        mesh.pipes.add(up(s, n % 2 ? -0.85 : 0), up(t, n % 2 ? 0 : -0.85), 0.063, 0x817f7a)
      }
    }
  }
}

function nameplate({ mesh }) {
  const side = sides[1]
  const point = (x, t) => {
    const n = Math.asin(x / (d.arch_radius - 5)) / roof.angle
    return shifted(along(arc(side, n, 'edge'), arc(side, n, 'fold'), t), [0, -1, 0], 0.065)
  }
  for (const [word, l, r] of [['BEST', 11.38, 5.18], ['DENKI', 4.74, -1.88], ['STADIUM', -2.37, -12.34]]) {
    letters(mesh, word, [point(l, 0.1), point(r, 0.1), point(r, 0.91), point(l, 0.91)], looks.archKeel[0], { dark: true })
  }
}

export const pieces = {
  archName: nameplate, archBracing: both(braces), archHeader: both(eaveFrame),
  archChord: both(chord), archRail: both(rail), archGrid: both(grid), archLattice: both(lattice),
  archWalk: both(walks), archLights: fixtures, archDown: down,
  archSpeaker({ mesh }) { for (const i of [-18, -8, 8, 18]) fitting(mesh, i, 1.82, 1.22) },
  archDevice({ mesh }) { fitting(mesh, 0, 1.28, 1); fitting(mesh, 1, 0.51, 0.44) }
}
