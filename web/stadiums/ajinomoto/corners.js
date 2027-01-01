import { pen } from './pen.js'
import { gates, gateThick, wings } from './wings.js'

export function buildCorners(add) {
  const { quad } = pen(add)
  for (const wing of wings) buildWing(quad, wing)
  for (const gate of gates) buildGate(quad, gate)
}

const lip = 0.2, back = 5
function buildWing(quad, { ends, stops, spot, inner, facing, top, level, under, beam, nook, heel, foot, length, thick, post }) {
  const value = (z, u) => typeof z === 'number' ? z : z(u), p = (u, depth, z) => ({ ...spot(u, depth), z: value(z, u), u })
  const outer = (depth, z) => u => p(u, depth, z), rim = down => u => ({ ...spot(facing(u), thick), z: level(facing(u)) - down, u })
  const strip = (name, [from, to], low, high) => {
    const list = [from, ...stops.filter(u => u > from + 0.02 && u < to - 0.02), to]
    for (let i = 1; i < list.length; i++) { const [a, b] = [list[i - 1], list[i]]; quad(name, low(a), low(b), high(b), high(a)) }
  }
  const side = (name, u, depth0, depth1, z0, z1) => quad(name, { ...p(u, depth0, z0), u: depth0 }, { ...p(u, depth1, z0), u: depth1 }, { ...p(u, depth1, z1), u: depth1 }, { ...p(u, depth0, z1), u: depth0 })
  const wall = 'gate_wings', hollow = 'gate_wing_undersides', deep = hollow + ':deep', all = [0, length], open = [0, heel], past = [heel, length]
  strip(wall, open, outer(0, under), outer(0, top)); strip(wall, past, outer(0, foot), outer(0, top)); side(wall, heel, 0, lip, foot, under)
  strip(wall + ':cap', all, outer(0, top), rim(0)); strip(wall + ':in', all, rim(1.4), rim(0))
  if (!ends) { const [q, r] = [spot(length), spot(inner[1], thick)]; quad(wall, { ...q, z: foot, u: 0 }, { ...r, z: foot, u: thick }, { ...r, z: top(length), u: thick }, { ...q, z: top(length), u: 0 }) }
  strip(hollow, open, outer(0, under), outer(lip, under)); strip(hollow, open, outer(lip, beam), outer(lip, under))
  const low = beam(0), near = p(0, back, 0), end = z => ({ x: nook.x, y: nook.y, z, u: 0 }), far = z => ({ ...near, z, u: Math.hypot(near.x - nook.x, near.y - nook.y) })
  strip(deep, open, outer(lip, beam), outer(back, beam)); strip(deep, open, outer(back, 0), outer(back, beam)); side(deep, heel, 0, back, 0, u => Math.max(foot, beam(u)))
  quad(deep, p(0, lip + 0.1, low), far(low), end(low), end(low)); quad(ends ? 'corner_pillars:side' : deep, end(0), far(0), far(low), end(low))
  strip(deep, past, outer(0, foot), outer(lip, foot)); strip(deep, past, outer(lip, 0), outer(lip, foot))
  if (post) { strip('corner_pillars', post, outer(lip, 0), outer(lip, beam)); for (const u of post) side('corner_pillars', u, lip, 0.8, 0, beam) }
}

function buildGate(quad, { top: open, wall: high, sign: [low, lid], exit: [far, end, bar, over], wide, spot, inner, sides }) {
  const p = (k, depth, z) => ({ ...spot(k, depth), z, u: k * wide }), face = (name, [k0, k1], [depth0, z0], [depth1, z1], [k2, k3] = [k0, k1]) => quad(name, p(k0, depth0, z0), p(k1, depth0, z0), p(k3, depth1, z1), p(k2, depth1, z1)), all = [0, 1]
  const side = (name, k, depth0, depth1, z0, z1) => quad(name, { ...p(k, depth0, z0), u: depth0 }, { ...p(k, depth1, z0), u: depth1 }, { ...p(k, depth1, z1), u: depth1 }, { ...p(k, depth0, z1), u: depth0 })
  const name = 'corner_gates', hall = 'gate_interiors', beam = 'corner_gate_beam', half = 2.2 / wide, plate = [0.5 - half, 0.5 + half], rim = high + 0.03
  face(name, all, [0, open], [0, high]); face(name + ':cap', all, [0, high], [gateThick, rim], inner); face(name + ':in', inner, [gateThick, high - 1.4], [gateThick, rim]); face(name + ':under', all, [0, open], [0.5, open])
  sides.forEach((wing, k) => quad(name, p(k, 0, wing.top(0)), p(inner[k], gateThick, wing.level(wing.inner[0])), p(inner[k], gateThick, rim), p(k, 0, high)))
  for (const [depth0, depth1, z0, z1] of [[-0.06, 0, low, low], [-0.06, 0, lid, lid], [-0.06, -0.06, low, lid]]) face('gate_signs', plate, [depth0, z0], [depth1, z1])
  for (const k of plate) side('gate_signs', k, -0.06, 0, low, lid)
  const rear = [end / wide, 1]
  face(hall, all, [0.5, open], [far, open], rear); face(hall + ':deep', rear, [far, 0], [far, bar]); face(beam, rear, [far, bar], [far, over]); face(hall + ':light', rear, [far, over], [far, open])
  for (const k of all) {
    const { jamb, nook, under } = sides[k], past = k + (k ? jamb : -jamb) / wide, lid = under(0), q = (at, u, z) => ({ ...spot(at, lip), z, u })
    quad('corner_pillars:jamb', q(k, 0, 0), q(past, jamb, 0), q(past, jamb, lid), q(k, 0, lid)); side(k ? 'corner_pillars:side' : 'corner_pillars', past, lip, nook.deep, 0, lid)
    side('corner_pillars', k, lip, 0.8, 0, open); if (lid < open) side('corner_pillars', k, 0, lip, lid, open)
    quad(hall, { ...p(k, 0.8, 0), u: 0 }, { ...p(rear[k], far, 0), u: far }, { ...p(rear[k], far, open), u: far }, { ...p(k, 0.8, open), u: 0 })
  }
}
