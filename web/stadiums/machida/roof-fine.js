import { KIND } from '../../src/detail/mesh.js'
import { disc, lampRail, lamps, light, roofs, towers, truss, wings } from './roof.js'

const LENS = 90
export const looks = Object.fromEntries(Object.entries(light).map(([name, color]) =>
  [name, [color, name === 'lamp_face' ? LENS : name.startsWith('roof_') && !name.endsWith('_column') ? 91 : KIND.plain]]))

export const kinds = `if (kind == ${LENS}) {
  add = vec3(1.55, 1.58, 1.48) * smoothstep(.02, .45, uFlood);
} else if (kind == 91) {
  float nearRoof = 1. - smoothstep(24., 72., far);
  c *= vec3(.34,.32,.29) * (1. + .045 * fbm(vP.xy));
  add = vec3(.19,.18,.15) * nearRoof * (1. - smoothstep(.05,.45,uFlood));
}`

function lattice(name) {
  return ({ mesh }) => {
    const color = name === 'main' ? 0x484a49 : 0x737570
    for (const roof of roofs) {
      if (roof.name !== name) continue
      for (const [p, q, r] of truss(roof, true)) mesh.tube(p, q, r, color, KIND.plain, 6)
      if (name === 'main') continue
      for (const rib of roof.ribs) {
        for (let i = 1; i < rib.length; i++) {
          const [a, b] = [rib[i - 1], rib[i]]
          const at = (t, h) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - h]
          mesh.beam(at(0, .48), at(1, .48), .072, color)
          for (let j = 0; j < 6; j++) mesh.beam(at(j / 6, .13), at(j / 6, .48), .054, color)
        }
      }
    }
  }
}

// 中央屋根との段差に沿って、傾斜した庇の上を水平に通る保守通路。
function serviceWalk(mesh, [x, y, z], west) {
  const end = west ? 78.5 : 80, offset = west ? .49 : -.34, height = west ? 1.35 : 1.28
  const bays = 20, length = end - y
  const at = (j, h = 0) => [x + offset, y + length * j / bays, z + h]
  mesh.box(at(bays / 2, -.15), [Math.abs(offset), 0, 0], [0, length / 2, 0], [0, 0, .15], 0x717679)
  for (let j = 0; j <= bays; j++) {
    mesh.tube(at(j), at(j, height), .03, 0x636768, KIND.steel)
    if (j === 0 || j % 5) continue
    const low = at(j, -length * j / bays * .125)
    mesh.tube(at(j), low, .061, 0x636768, KIND.steel)
    mesh.tube(at(j - 5), low, .055, 0x636768, KIND.steel)
  }
  for (const h of [0, .22, height]) mesh.tube(at(0, h), at(bays, h), .035, 0x787e82, KIND.steel)
}

function edgeRail({ mesh }) {
  for (const { name, run, ribs } of roofs) {
    if (name === 'main') continue
    if (name === 'wing') serviceWalk(mesh, ribs[0][0], run === 'west')
    const line = ribs.map(rib => rib[0])
    const at = (i, h) => [line[i][0], line[i][1], line[i][2] + h]
    for (const [i] of line.entries()) {
      mesh.tube(at(i, 0), at(i, 1.15), .032, 0x636768, KIND.steel)
      if (i === 0) continue
      for (const h of [.55, 1.15]) mesh.tube(at(i - 1, h), at(i, h), .034, 0x787e82, KIND.steel)
      const delta = name === 'wing' ? -.48 : -.45
      for (const h of [delta, -.07]) mesh.beam(at(i - 1, h), at(i, h), .115, 0x717679)
      for (let j = 0; j < 4; j++) {
        const along = h => at(i - 1, h).map((v, k) => v + (at(i, h)[k] - v) * j / 4)
        mesh.beam(along(delta), along(-.07), .066, 0x64696d)
      }
    }
  }
}

export const pieces = {
  edgeRail,
  roof_main_truss: lattice('main'),
  roof_back_truss: lattice('back'),
  roof_wing_truss: lattice('wing'),
  roof_wing_foot({ mesh }) {
    for (const { feet } of wings) for (const [a, b] of feet) {
      const center = a.map((v, i) => (v + b[i]) / 2), along = b.map((v, i) => v - center[i])
      const scale = .36 / Math.hypot(...along)
      mesh.box(center, along, [-along[1] * scale, along[0] * scale, 0], [0, 0, .2], light.roof_wing_column)
    }
  },
  tower_brace({ mesh }) {
    for (const { at, low, half } of towers) {
      const outer = half * .26, inner = half * .17, bottom = low - 1.65
      mesh.tube(at(-outer, bottom), at(outer, bottom), .09, light.tower_frame)
      for (const side of [-1, 1]) {
        const top = at(side * inner, low)
        mesh.tube(top, at(side * outer, bottom), .07, light.tower_frame)
        mesh.tube(top, at(side * inner, bottom), .1, light.tower_frame)
      }
    }
  },
  lamp_rail({ mesh }) {
    for (const [i, [at, top]] of lampRail.entries()) {
      if (i > 0) mesh.beam(lampRail[i - 1][0], at, .16, 0x62696e)
      if (i % 2 === 0) mesh.beam(top, at, .11, light.roof_main_column)
    }
  },
  lamp_case({ mesh }) {
    for (const lamp of lamps) {
      const { at, radius, forward, mount } = lamp
      const behind = d => at.map((v, i) => v - forward[i] * d)
      const rim = behind(.025), back = behind(.38), outer = radius + .04
      mesh.tube(back, rim, outer, 0x454c51, KIND.plain, 12)
      for (const end of [rim, back]) disc({ ...lamp, at: end }, outer, 12, points => mesh.quad(...points, 0x2d353a))
      mesh.beam(mount, back, .095, 0x666e73)
    }
  }
}
