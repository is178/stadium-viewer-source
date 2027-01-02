import { KIND } from '../../src/detail/mesh.js'
import { along } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'
import { decks, stadium, toPitch } from './geometry.js'
import { fences, light, walks } from './rails.js'

const { rails: R, stands: { decks: stands } } = stadium.shell
const silver = albedo(0x92999e, 1.1), steel = albedo(0x737a7f, 1.1), base = albedo(0x747a7c, 1.1)
export const looks = Object.fromEntries(Object.entries(light).map(([name, colour]) => [name, [albedo(colour), KIND.concrete]]))

function position(deck, s) {
  return (u, z) => {
    const { x, y } = toPitch(deck, u, s)
    return [x, y, z]
  }
}

function post(mesh, [x, y, z], top) {
  const h = R.footHeight / 2, w = R.foot / 2
  mesh.box([x, y, z + h], [w, 0, 0], [0, w, 0], [0, 0, h], base, KIND.steel)
  mesh.pipes.add([x, y, z], [x, y, top], R.post / 2, steel, { round: [0, 0] })
}

function straight(mesh, p, a, b, wall, top, gap) {
  mesh.pipes.add(p(a, top), p(b, top), R.tube / 2, silver)
  for (const foot of along([p(a, wall), p(b, wall)], gap, R.foot)) post(mesh, foot, top)
}

function guard(mesh, p, a, b, wall, top) {
  const r = R.bend
  mesh.pipes.add(p(a + r, top), p(b - r, top), R.tube / 2, silver)
  for (const [u, sign] of [[a, 1], [b, -1]]) {
    post(mesh, p(u, wall), top - r)
    const arc = t => p(u + sign * r * (1 - Math.cos(t)), top - r + r * Math.sin(t))
    for (let i = 0; i < 4; i++) mesh.pipes.add(arc(i * Math.PI / 8), arc((i + 1) * Math.PI / 8), R.tube / 2, silver)
  }
}

function railing(mesh, { deck, at, span: [a, b], wall, top, gap, guards = [] }) {
  const p = position(deck, at + R.inset), high = top - R.tube / 2
  for (const k of [1 / 3, 2 / 3]) {
    const z = wall + k * (high - wall)
    mesh.pipes.add(p(a, z), p(b, z), R.bar / 2, steel)
  }
  let start = a
  for (const u of guards) {
    const right = u - R.guard / 2, left = u + R.guard / 2
    straight(mesh, p, start, right - R.seam, wall, high, gap)
    guard(mesh, p, right, left, wall, high)
    start = left + R.seam
  }
  straight(mesh, p, start, b, wall, high, gap)
}

function gate(mesh, { deck, at, span: [a, b], wall, top, door }) {
  const p = position(deck, at + R.inset), high = top - R.tube / 2
  const right = a + R.seam, left = b - R.seam, hinge = door < 0 ? left : right
  for (const u of [right, left]) mesh.pipes.add(p(u, wall + R.seam), p(u, high), R.post / 2, steel)
  mesh.pipes.add(p(right, high), p(left, high), R.tube / 2, silver)
  for (const k of [0.2, 0.6]) {
    const z = wall + k * (high - wall)
    mesh.pipes.add(p(right, z), p(left, z), R.bar / 2, steel)
    mesh.pipes.add(p(hinge, z), p(hinge - door * (R.seam + R.foot), z), R.post / 2, base)
  }
}

export const pieces = {
  stand_gateRail({ mesh }) {
    for (const { span: [a, b], profile } of stands.M.gates) {
      const [s, z] = profile.at(-1), p = position(decks.M, s - .08)
      const start = a + .15, end = b - .15
      mesh.pipes.add(p(start, z + .18), p(end, z + .18), .036, steel)
      for (const foot of along([p(start, z), p(end, z)], 1.25, R.foot)) post(mesh, foot, z + .18)
    }
  },
  stand_walk({ mesh }) {
    for (const { deck, spans, at, wall, top } of walks) {
      const p = position(deck, at + R.inset)
      for (const [a, b] of spans) {
        if (deck === decks.M) {
          const centre = position(deck, at + R.depth / 2)
          mesh.box(centre((a + b) / 2, wall - R.cap / 2), [(b - a) / 2, 0, 0], [0, R.depth / 2, 0], [0, 0, R.cap / 2], albedo(0xe1e0da), KIND.concrete)
        }
        straight(mesh, p, a, b, wall, top - R.tube / 2, R.walkGap)
      }
    }
  },
  stand_rail({ mesh }) {
    for (const [name, spec] of Object.entries(R.front)) {
      const { front: [at, , wall], stairs } = stands[name]
      const guards = name === 'M' ? stairs.filter(([, row]) => row === 1).map(([u]) => u) : []
      railing(mesh, { ...spec, deck: decks[name], at, wall, guards })
    }
  },
  stand_fence({ mesh }) {
    for (const panel of fences) {
      if (panel.door) gate(mesh, panel)
      else railing(mesh, { ...panel, gap: R.fenceGap, guards: panel.deck === decks.B ? R.backGuards : [] })
    }
  }
}
