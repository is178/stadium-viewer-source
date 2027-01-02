import { stadium } from './geometry.js'
import { light, rooms } from './rooms.js'
import { pairs } from '../../src/pen.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const types = {
  mainWindows: 70, mainVents: 71, mainGlazing: 72, mainDais: KIND.plain,
  mainLower: KIND.plain, mainFieldDoors: 71, entrance: 73, mainTunnel: 73, backCorner: KIND.plain,
  northBoard: 74, southBoard: 74, screenBody: 74, southPlant: KIND.steel
}
const exposure = { mainSuite: 3.23, mainWindows: 4.7, vault: 0.66, cornerWall: 1.86 }
export const looks = Object.fromEntries(Object.entries(light).map(([key, hex]) => [key, [albedo(hex, exposure[key] ?? 1.32), types[key] ?? KIND.concrete]]))
export const kinds = `
if (kind == 70 || kind == 72) {
  float bar = band(fract(u.x / (kind == 70 ? 1.78 : 1.02) + .5) - .5, .025);
  float cap = band(u.y - .96, .045) + band(u.y - .06, .052);
  float panel = hash(vec2(floor(u.x / 2.), floor(vP.z / 3.)));
  float crowd = smoothstep(.64, .78, noise(vec2(u.x * 3., 56.))) * step(u.y, .34 + .23 * noise(vec2(u.x * 6., 82.)));
  vec3 sky = mix(vec3(.029, .036, .023), uLow * .093, smoothstep(.13, .96, u.y));
  vec3 indoors = vec3(.46, .39, .25) * (.26 + .7 * panel * panel) * (.88 - .62 * crowd);
  c *= .34;
  add = (sky + indoors * uFlood) * (1. - min(1., cap + bar));
  if (kind == 70) {
    add *= .027 + .33 * smoothstep(.2, 1., uFlood);
    float lit = step(.69, panel) * band(u.y - .78, .035) * (1. - bar);
    add += vec3(.61, .53, .42) * lit * smoothstep(.02, .12, uFlood);
  }
  if (kind == 72 && u.y > .82) c = vec3(.092, .186, .141);
}
else if (kind == 71) {
  c *= .86 - .38 * band(fract(vP.z * 9.) - .5, .14);
}
else if (kind == 73) {
  c *= .6 + .3 * smoothstep(0., .46, u.y);
  add = vec3(.017, .014, .008) * uFlood * smoothstep(.85, 1., u.y);
}
else if (kind == 74) {
  float s = abs(n.x) > .65 ? vP.y : vP.x;
  c *= .97 + .06 * noise(vP.yz * .84) - .22 * band(fract(s * 1.86) - .5, .037);
  add = (.046 * uSky + .019 * uBounce) * max(n.z + .53, 0.);
}`

function mast(mesh, a, b, r) {
  mesh.pipes.add(a, b, r, 0xcacac8)
  mesh.pipes.add(b, [b[0], b[1], b[2] + 0.06], r * 1.73, 0xaaaca9)
}
function strip(mesh, lines, y, width) {
  for (const [a, b, z] of lines) {
    mesh.box([(a + b) / 2, -y + 0.03, z], [(b - a) / 2, 0, 0], [0, 0.084, 0], [0, 0, width], 0xefeddd, KIND.glow)
  }
}
function upperRail({ mesh }) {
  const tail = rooms.back.rear
  for (const path of [rooms.main.rear, [[0, ...tail[0].slice(1)], ...tail]]) {
    for (const sign of [-1, 1]) for (const [a, b] of pairs(path)) {
      const at = (t, dz) => a.map((v, i) => (v + (b[i] - v) * t) * (i ? 1 : sign) + (i === 2 ? dz : 0))
      const count = Math.ceil((b[0] - a[0]) / 1.42)
      mesh.beam(at(0, 0), at(1, 0), 0.29, 0x939087, KIND.concrete, 0.15)
      for (const z of [0.33, 0.65]) mesh.pipes.add(at(0, z), at(1, z), 0.033, 0x777775)
      for (let i = 0; i < count; i++) mesh.pipes.add(at(i / count, 0), at(i / count, 0.65), 0.037, 0x777775)
    }
  }
}
function stairEdge({ mesh }) {
  const { endPosts, northCorner } = stadium.shell.arch
  for (const dir of [-1, 1]) for (const side of [-1, 1]) {
    const posts = side < 0 ? endPosts.M : dir > 0 ? northCorner : endPosts.B
    const points = posts.map(([x, s, z]) => [dir * x, side * (s - 0.44), z])
    const at = ([x, y, z], depth, up) => [x, y + side * depth, z + up]
    for (const [a, b] of pairs(points)) {
      const panel = (lo, hi, shade) => mesh.quad(at(a, 0, lo), at(b, 0, lo), at(b, 0, hi), at(a, 0, hi), shade, KIND.concrete)
      panel(-1.55, -1.16, 0xa7a7a1)
      panel(-1.16, 0, 0xd9dad7)
      mesh.quad(a, b, at(b, 0.21, 0), at(a, 0.21, 0), 0xe0dfd7, KIND.concrete)
      mesh.quad(at(a, 0, -1.55), at(b, 0, -1.55), at(b, 2.6, -1.55), at(a, 2.6, -1.55), 0x878986)
      mesh.beam(at(a, 0.07, -1.12), at(b, 0.07, -1.12), 0.18, 0xbcbbb5, KIND.concrete, 0.073)
      mesh.pipes.add(at(a, 0.1, 0.17), at(b, 0.1, 0.17), 0.036, 0xd8d8d4)
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const p = a.map((v, i) => v + (b[i] - v) * t)
        mesh.pipes.add(at(p, 0.1, 0), at(p, 0.1, 0.17), 0.023, 0xb7b5af)
      }
    }
  }
}

export const pieces = {
  upperRail, stairEdge,
  northMasts({ mesh }) {
    for (const [y, z] of rooms.north.poles) mast(mesh, [99.243, y, rooms.north.board[4]], [99.243, y, z], 0.044)
  },
  northStandards({ mesh }) {
    for (const [x, y, z, top] of rooms.north.ends) for (const sign of [-1, 1]) {
      mast(mesh, [x, y * sign, z], [x, y * sign, top], 0.055)
    }
  },
  southRods({ mesh }) {
    for (const y of rooms.south.legs.filter(y => Math.abs(y) > 1)) mast(mesh, [-99.94, y, rooms.south.board[4]], [-99.94, y, 24.931], 0.041)
  },
  southBraces({ mesh }) {
    for (const y of rooms.south.legs) mesh.beam([-100.893, y, rooms.south.board[3]], [-102.007, y, rooms.south.floor], 0.29, 0xb4b5af, KIND.steel)
  },
  southService({ mesh }) {
    const centre = [-102.064, 1.961], base = rooms.south.floor
    const point = (i, r, h = 0) => [centre[0] + r * Math.sin(i * 0.42), centre[1] + r * Math.cos(i * 0.42), base + 0.178 * i + h]
    mesh.pipes.add([...centre, base], [...centre, rooms.south.board[3]], 0.097, 0x777877)
    for (let i = 0; i < 17; i++) {
      mesh.beam(point(i, 0), point(i, 0.84), 0.27, 0x696968, KIND.steel, 0.048)
      mesh.pipes.add(point(i, 0.82), point(i, 0.82, 0.88), 0.019, 0xa0a199)
      mesh.pipes.add(point(i, 0.82, 0.88), point(i + 1, 0.82, 0.88), 0.028, 0x858681)
    }
  },
  mainWallLights({ mesh }) { strip(mesh, rooms.suite.lights, rooms.suite.front, 0.10) },
  mainStripLights({ mesh }) { strip(mesh, rooms.under.lights, rooms.under.front, 0.058) },
  mainFrames({ mesh }) {
    const y = -rooms.suite.front + 0.061
    for (const [a, b, z, h] of [...rooms.suite.windows, rooms.suite.vents]) {
      for (const t of [z, h]) mesh.beam([a, y, t], [b, y, t], 0.086, 0x44464a, KIND.steel)
      const count = Math.round((b - a) / (h > 20 && a < -14 ? 1 : 1.78))
      for (let i = 0; i <= count; i++) {
        const x = a + (b - a) * i / count
        mesh.beam([x, y, z], [x, y, h], 0.069, 0x323536, KIND.steel)
      }
    }
  }
}
