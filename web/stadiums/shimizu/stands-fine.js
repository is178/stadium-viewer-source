import { stadium } from './geometry.js'
import { light } from './stands.js'
import { KIND } from '../../src/detail/mesh.js'
import { EXTRA } from '../../src/detail/extras.js'
import { albedo } from '../../src/detail/shade.js'

const { M, B, W1 } = stadium.shell.stands.decks
const surfaces = {
  stand_gatePane: KIND.plain, stand_terrace: KIND.step, stand_steps: EXTRA.aisle, stand_crossing: EXTRA.aisle, stand_passage: KIND.glow, stand_rear: 50,
  stand_vip: 51, stand_vipSide: 51, stand_office: 51, stand_mullion: KIND.plain,
  stand_vipBand: KIND.plain, stand_rampCover: KIND.plain, stand_box: KIND.plain, stand_pods: KIND.plain
}
const exposure = { stand_passage: .7, stand_soffit: .55, stand_gallery: .65, stand_piers: .85, stand_westPiers: .85, stand_office: 2.1, stand_vip: 2.7 }
export const looks = Object.fromEntries(Object.entries(light).map(([name, colour]) =>
  [name, [albedo(colour, exposure[name] ?? 1.6), surfaces[name] ?? KIND.concrete]]))
export const kinds = `if (kind == 51) {
  float shine = pow(1. - abs(dot(n, normalize(uEye - vP))), 2.);
  c *= vec3(.25, .27, .31) * (.8 + .2 * noise(vec2(floor(u.x), .5)));
  add = (.007 + .023 * shine) * uSky + vec3(.03, .027, .021) * uFlood;
} else if (kind == 50) {
  c *= (.86 + .24 * noise(vec2(u.x * 1.2, vP.z * .6))) * (1. - .32 * band(fract(u.x / 1.1) - .5, .025));
}`

const steel = albedo(0x909699), black = albedo(0x262834, .85)
function box(mesh, at, width, depth, height, colour, kind = KIND.plain) {
  mesh.box(at, [width / 2, 0, 0], [0, depth / 2, 0], [0, 0, height / 2], colour, kind)
}

export const pieces = {
  stand_lamps({ mesh }) {
    const { u, face } = W1.piers, base = stadium.decks.W1.rows.at(-1)[2], { depth, headroom, passage } = stadium.shell.stands.support
    for (const y of [u[4], u[5]]) {
      const z = base + headroom
      box(mesh, [face - .06, y, z + .12], .12, .09, .1, steel)
      mesh.box([face - .2, y, z], [.12, 0, .04], [0, .15, 0], [-.065, 0, .19], black)
    }
    const x = face + depth + passage / 2
    for (let i = 2; i < u.length - 1; i++) {
      const y = (u[i - 1] + u[i]) / 2, z = base + headroom
      box(mesh, [x, y, z - .065], .2, 1.3, .13, steel)
      mesh.quad([x - .08, y - .6, z - .14], [x - .08, y + .6, z - .14], [x + .08, y + .6, z - .14], [x + .08, y - .6, z - .14], 0xfff5dc, EXTRA.lit, [1.5, 0, 1.5, 0, 1.5, 1, 1.5, 1])
    }
  },

  stand_fixtures({ mesh }) {
    for (const [u, s, z] of B.vip.lamps) {
      box(mesh, [-u, (B.vip.at + s) / 2, z + .05], .075, B.vip.at - s, .08, black)
      mesh.box([-u, s, z], [.23, 0, 0], [0, .096, .04], [0, -.04, .1], black)
    }
  },

  stand_clock({ mesh }) {
    const [x, z, radius] = M.office.clock, y = .075 - M.office.at
    const at = (t, r, depth = 0) => [x + r * Math.cos(t), y + depth, z + r * Math.sin(t)]
    const face = albedo(0xf4f2e6, 1), tick = radius - .065
    for (let i = 0; i < 48; i++) {
      const t = i * Math.PI / 24, b = (i + 1) * Math.PI / 24
      mesh.quad(at(t, radius, -.085), at(b, radius, -.085), at(b, radius), at(t, radius), black)
      mesh.quad(at(t, radius), at(b, radius), at(b, radius - .04), at(t, radius - .04), black)
      if (i < 24) mesh.quad(at(t, radius - .04), at(b, radius - .04), at(-b, radius - .04), at(-t, radius - .04), face)
      if (i % 4 === 0) mesh.beam(at(t, tick, .015), at(t, tick - .065, .015), .018, black)
    }
    mesh.beam(at(0, 0, .025), at(2.58, tick * .6, .025), .04, black)
    mesh.beam(at(0, 0, .03), at(.53, tick * .85, .03), .027, black)
  },

  stand_access({ mesh }) {
    const { span: [edge], level, at, places } = M.box
    const z = level + .006, start = at + .65, x = edge - .5, y = -start
    for (let i = 0; i <= places; i++) {
      const u = x - i
      mesh.quad([u, y, z], [u - .05, y, z], [u - .05, y - 1.4, z], [u, y - 1.4, z], 0xeeeeea)
    }
    mesh.quad([x, y, z], [x - places - .05, y, z], [x - places - .05, y + .05, z], [x, y + .05, z], 0xeeeeea)
  },

  stand_table({ mesh, glass }) {
    const { span: [a, b], at, level, width } = M.box, count = Math.floor((b - a) / width), start = at + .45
    const plank = albedo(0x9b603f), orange = albedo(0xea7524)
    for (let i = 0; i <= count; i++) {
      const x = a + i * width
      for (let k = 0; k < 4; k++) {
        const z = level + .1 + k * .2
        box(mesh, [x, -start - .9, z], .05, 1.8, .184, plank, EXTRA.plank)
        if (i < count) box(mesh, [x + width / 2, -start - 1.8, z], width - .05, .05, .184, plank, EXTRA.plank)
      }
      if (i === count) break
      const centre = x + width / 2, y = -start - .25
      box(mesh, [centre, y, level + .75], 1.5, .5, .07, orange)
      for (const sign of [-1, 1]) {
        const u = centre + sign * .75
        for (const side of [-1, 1]) box(mesh, [centre + sign * .68, y + side * .18, level + .36], .045, .045, .72, steel)
        glass.quad([u, y - .25, level + .78], [u, y + .25, level + .78], [u, y + .25, level + 1], [u, y - .25, level + 1], 0x9aaeb4)
      }
      glass.quad([centre - .75, y + .25, level + .78], [centre + .75, y + .25, level + .78], [centre + .75, y + .25, level + 1], [centre - .75, y + .25, level + 1], 0x9aaeb4)
    }
  }
}
