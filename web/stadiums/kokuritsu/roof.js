import { alongRing, d, degreesFor, metresFor, stadium } from './geometry.js'
import { KINDS } from './kinds.js'
import { at, facets, roofEdgeHeight, roofFrames, roofUndersideHeight, roofWall, tip, tubes } from './shape.js'
import { Mesher } from '../../src/detail/mesh.js'

const { roof } = stadium, mix = (a, b, k) => a + (b - a) * k, flat = p => Array.isArray(p) ? p : [p.x, p.y, p.z]
const wood = 0xc99461, brace = 0x67503c, joint = 0x34383b, steel = 0x98958e, frame = 0x89969a, arm = 0x707d80, plate = 0x343c3f, dark = 0x121517
// 木の梁（下の弦材）が続く範囲と、下と上の節の、輪の半径。
const timbers = [[56.4, 59.3], [61.3, 69], [70.4, 79.7], [81.1, 84.1], [86.1, 92], [93.6, 99.1]], lowNodes = [60.3, 64.6, 69.7, 75, 80.4, 85.1, 92.8, 100.1], highNodes = [57.7, 62.4, 67.1, 72.3, 77.7, 82.8, 89, 96.5]
const beam = { wide: 0.55, high: 0.7 }, deckEnd = 100.6
const nextFrame = i => roofFrames[i + 1] ?? roofFrames[0] + 360, middles = roofFrames.map((b, i) => (b + nextFrame(i)) / 2), around = facets(0, 360)
const low = r => b => roofUndersideHeight(b, r) + beam.high / 2, high = r => b => roofUndersideHeight(b, r) + 3.3 + (r - tip.r) * 0.05, aboveTip = up => b => tip.z(b) + up
const deck = r => r < 54 ? b => roofEdgeHeight(b) - roof.glass[1] : b => high(r)(b) + 0.3

// 角材。上の面は、下から見えないので作らない。
function bar(mesh, from, to, wide, tall, colour, kind) {
  const p = flat(from), q = flat(to), v = q.map((c, i) => c - p[i]), l = Math.hypot(...v), level = Math.hypot(v[0], v[1])
  const s = (level < l * 1e-3 ? [1, 0, 0] : [-v[1] / level, v[0] / level, 0]).map(c => c * wide / 2), t = [v[1] * s[2] - v[2] * s[1], v[2] * s[0] - v[0] * s[2], v[0] * s[1] - v[1] * s[0]].map(c => c / l / wide * 2 * tall / 2), up = t[2] < 0 ? -1 : 1
  const corner = (e, i, j) => e.map((c, k) => c + i * s[k] + j * up * t[k])
  for (const [i, j, i2, j2] of [[-1, -1, 1, -1], [1, -1, 1, 1], [-1, 1, -1, -1]]) mesh.quad(corner(p, i, j), corner(p, i2, j2), corner(q, i2, j2), corner(q, i, j), colour, kind, [0, 0, 0, 1, l, 1, l, 0])
}
const eachFacet = visit => { for (let i = 1; i < around.length; i++) visit(around[i - 1], around[i]) }
const ringBar = (mesh, r, z, wide, tall, colour, kind = KINDS.roofSteel) => eachFacet((a, b) => bar(mesh, at(a, r, z), at(b, r, z), wide, tall, colour, kind))
const ringTube = (mesh, r, z, radius, colour, sides = 8) => eachFacet((a, b) => mesh.tube(flat(at(a, r, z)), flat(at(b, r, z)), radius, colour, KINDS.roofSteel, sides))
const ringBand = (mesh, r0, z0, r1, z1, colour, kind) => eachFacet((a, b) => { const [u, v] = [alongRing(a), alongRing(b)]; mesh.quad(...[at(a, r0, z0), at(b, r0, z0), at(b, r1, z1), at(a, r1, z1)].map(flat), colour, kind, [u, r0, v, r0, v, r1, u, r1]) })

function trusses(mesh) {
  const link = (b, r0, r1) => bar(mesh, at(b, r0, r0 > tip.r ? low(r0) : tip.z), at(b, r1, low(r1)), 0.34, 0.5, joint, KINDS.roofSteel)
  roofFrames.forEach((b, i) => {
    timbers.forEach(([r0, r1], k) => { bar(mesh, at(b, r0, low(r0)), at(b, r1, low(r1)), beam.wide, beam.high, wood, KINDS.timber); link(b, k ? timbers[k - 1][1] : tip.r, r0) })
    const sides = [middles[i], middles[(i + middles.length - 1) % middles.length]]
    lowNodes.forEach((r, k) => { for (const side of sides) for (const top of [highNodes[k], highNodes[k + 1]]) if (top) bar(mesh, at(b, r, low(r)), at(side, top, high(top)), 0.24, 0.24, brace, KINDS.timber) })
    for (const [r0, r1] of [[54.6, 77.7], [77.7, deckEnd]]) bar(mesh, at(middles[i], r0, high(r0)), at(middles[i], r1, high(r1)), 0.3, 0.45, brace, KINDS.timber)
  })
}
function rings(mesh) {
  const [a, b, c] = tubes
  for (const { r, z } of [a, b, c]) ringTube(mesh, r, z, 0.23, steel)
  ringBar(mesh, 83.7, v => b.z(v) - 0.15, 1.1, 0.1, dark); for (const up of [0.45, 0.95]) ringBar(mesh, 83.15, v => b.z(v) + up, 0.05, 0.05, dark)
  for (const r of [62.4, 72.3, 82.8, 89, 96.5]) ringBar(mesh, r, v => high(r)(v) + 0.1, 0.18, 0.3, joint)
}
function deckPanels(mesh) {
  const radii = [roof.glass[0], 56.5, 62.4, 67.1, 72.3, 77.7, 82.8, 89, deckEnd]
  for (let i = 1; i < radii.length; i++) ringBand(mesh, radii[i - 1], deck(radii[i - 1]), radii[i], deck(radii[i]), 0x37342f, KINDS.roofDeck)
  const ceiling = r => b => roofUndersideHeight(b, r) + 0.75
  // 後ろの開口の上は、外の軒が、骨組みの間から格子に見える。横は骨組みの間ごとに 0〜1、縦は下からの高さ（m）。
  middles.forEach((b, i) => { const [p, q] = [b, middles[i + 1] ?? middles[0] + 360], foot = ceiling(deckEnd)(p), tall = deck(deckEnd)(p) - foot; mesh.quad(flat(at(p, deckEnd, foot)), flat(at(q, deckEnd, foot)), flat(at(q, deckEnd, foot + tall)), flat(at(p, deckEnd, foot + tall)), 0x2c2a28, KINDS.louvre, [i, 0, i + 1, 0, i + 1, tall, i, tall])
    const eave = (v, r) => flat(at(v, r, w => ceiling(deckEnd)(w) + (ceiling(roofWall)(w) - ceiling(deckEnd)(w)) * (r - deckEnd) / (d.roof_outer_radius - deckEnd) - 0.04)); mesh.quad(eave(p, 102.2), eave(q, 102.2), eave(q, 106.4), eave(p, 106.4), 0x2c2a28, KINDS.louvre, [i, -1, i + 1, -1, i + 1, -1, i, -1]) })
  ringBar(mesh, deckEnd - 0.1, b => ceiling(deckEnd)(b) + 0.02, 0.14, 0.14, steel)
  ringBand(mesh, deckEnd, ceiling(deckEnd), d.roof_outer_radius, ceiling(roofWall), 0x35322e, KINDS.roofDeck)
}

function tipFrame(mesh) {
  ringTube(mesh, tip.r, tip.z, 0.16, steel, 6); ringTube(mesh, tip.r - 0.55, aboveTip(0.1), 0.1, steel, 6); ringTube(mesh, 54.2, aboveTip(3.3), 0.13, steel, 6)
  const back = 55.4, k = (back - roof.glass[0]) / (56.5 - roof.glass[0])
  ringBand(mesh, back, aboveTip(0.1), back, b => mix(deck(roof.glass[0])(b), deck(56.5)(b), k), plate, KINDS.roofSteel)
  roofFrames.forEach((b, i) => {
    // 照明棚の背面の横桟・方杖。屋根と空の境には触れない。
    const end = nextFrame(i), mid = middles[i]
    const strut=(a,b,h,g,t,metal)=>{
      const p=(a,h)=>flat(at(a, t<.05?55.03:55.12,aboveTip(h)))
      mesh.quad(p(a,h-t),p(b,g-t),p(b,g+t),p(a,h+t),metal,KINDS.roofSteel)
    }
    for(const h of [1.06,2.13])strut(b,end,h,h,.049,0x7e898b)
    for(const foot of [b,end])strut(foot,mid,3.08,.23,.068,0x636e70)
    const middle = middles[i], top = at(middle, 54.2, aboveTip(3.3)), rim = at(middle, d.roof_edge_radius + 0.1, v => roofEdgeHeight(v) - 0.2)
    for (const foot of [b, nextFrame(i)]) bar(mesh, at(foot, tip.r, tip.z), top, 0.15, 0.15, frame, KINDS.roofSteel)
    bar(mesh, top, rim, 0.16, 0.3, arm, KINDS.roofSteel); bar(mesh, at(middle, tip.r, tip.z), at(middle, 52.6, v => mix(tip.z(v) + 3.3, roofEdgeHeight(v) - 0.2, 0.55)), 0.09, 0.09, frame, KINDS.roofSteel)
  })
}
function glassBand(mesh, glass) {
  const [foot, drop] = roof.glass, on = k => [mix(d.roof_edge_radius, foot, k), b => roofEdgeHeight(b) - drop * k], under = ([r, z]) => [r, b => z(b) - 0.06]
  ringBand(glass, ...on(0), ...on(1), 0xcfe0e2, KINDS.roofGlass)
  for (const k of [0.02, 0.5, 1]) ringBar(mesh, ...under(on(k)), 0.08, k ? 0.09 : 0.2, frame)
  eachFacet((a, b) => { for (const k of [0, 1 / 3, 2 / 3]) { const v = mix(a, b, k); bar(mesh, at(v, ...under(on(0))), at(v, ...under(on(1))), 0.05, 0.06, frame, KINDS.roofSteel) } })
}

function lights(mesh) {
  const lamps = [], half = 0.31, tilt = 0.6, wide = 1.35, metres = (middle, r, x) => middle + degreesFor(x, middle, r)
  let group = 0
  const panel = (bearing, r, z, lit, row = 'inner') => {
    const p = flat(at(bearing, r, z)), a = at(bearing, r - 1, 0), b = at(bearing, r, 0), inward = [a.x - b.x, a.y - b.y], side = [-inward[1] * half * wide, inward[0] * half * wide, 0], up = [inward[0] * Math.sin(tilt) * half, inward[1] * Math.sin(tilt) * half, Math.cos(tilt) * half]
    const corner = (i, j, back) => p.map((c, k) => c + i * side[k] + j * up[k] - back * [...inward, 0][k])
    mesh.quad(corner(-1, -1, 0), corner(1, -1, 0), corner(1, 1, 0), corner(-1, 1, 0), lit ? 0xffffff : 0xd3d9da, KINDS.lamp, [0, 0, 1, 0, 1, 1, 0, 1]); mesh.quad(corner(-1, -1, 0.09), corner(1, -1, 0.09), corner(1, 1, 0.09), corner(-1, 1, 0.09), 0x6d7577, KINDS.roofSteel)
    if (lit) lamps.push({ at: p, group, row })
  }
  const all = () => true, row = (from, to, r, ups, z, lit = all, spacing = 0.95) => {
    const n = Math.round(metresFor(to - from, (from + to) / 2, r) / spacing)
    for (let i = 0; i <= n; i++) ups.forEach((up, k) => panel(mix(from, to, i / n), r, v => z(v) + up, lit(i, k), r > 60 ? 'inner' : lit === all ? 'rack' : 'tip'))
    group++
  }
  const never = () => false, level = () => 0
  for (const middle of roof.racks) row(middle - 4.3, middle + 4.3, 54, [0.3, 1.4, 2.5], tip.z, all, 1.01)
  for (const [from, to] of roof.lamps) { const middle = (from + to) / 2; row(middle - 19, from, 54, [0.5, 1.5], tip.z, never, 1.6); row(from, to, 54, [0.5, 1.5], tip.z, (i, k) => !k, 1.6); row(to, middle + 19, 54, [0.5, 1.5], tip.z, never, 1.6) }
  for (const middle of [30, 150, 210, 330]) row(middle - 5, middle + 5, 54, [0.5, 1.5], tip.z, never)
  for (const middle of [0, 180]) row(middle - 23, middle + 23, 54, [0.6], tip.z, never)
  for (const [from, to] of [[44, 65], [115.5, 136], [224, 245], [295.5, 316]]) row(from, to, 80, [40.65, 41.6], level, undefined, 1.25)
  for (const middle of [90, 270]) { for (const x of [-9.1, -7.3, -5.4, -3.4, -2, -0.4, 1.2, 3.1, 4.9, 6.7, 8.4]) panel(metres(middle, 80, middle < 180 ? -x : x), 80, 43.05, true); group++ }
  for (const v of [23, 36, 65.5]) for (const b of [v, 180 - v, 180 + v, 360 - v]) { const p = at(b, 53.9, tip.z), q = at(b, 52.9, 0); mesh.box([p.x, p.y, p.z + 1.7], [(p.y - q.y) * 0.7, (q.x - p.x) * 0.7, 0], [(q.x - p.x) * 0.4, (q.y - p.y) * 0.4, 0], [0, 0, 0.9], 0x596165, KINDS.roofSteel) }
  return lamps
}

// 3層の後ろの開口。骨組みの列の真ん中ごとに、内側へ傾く柱が立ち、1つおきの間に、山形の筋かいが入る。
function rearOpening(mesh) {
  const sill = d.tier3_rear_wall_top, top = d.tier3_opening_top, lean = 2.3
  ringBar(mesh, roofWall - lean, () => top + 0.17, 0.5, 0.34, 0x121415); ringBar(mesh, roofWall + 0.1, () => sill + 0.95, 0.06, 0.06, frame)
  for (const middle of middles) bar(mesh, at(middle, roofWall + 0.2, sill), at(middle, roofWall - lean, top + 0.2), 0.8, 0.45, 0x8f9495, KINDS.roofSteel)
  roofFrames.forEach((apex, i) => { if (i % 2) for (const post of [middles[i - 1], middles[i]]) bar(mesh, at(mix(post, apex, 0.15), roofWall + 0.2, sill), at(apex, roofWall - lean + 0.3, top + 0.1), 0.24, 0.24, 0x565c5e, KINDS.roofSteel) })
}

export function buildRoof() {
  const mesh = new Mesher(), glass = new Mesher()
  trusses(mesh); rings(mesh); deckPanels(mesh); tipFrame(mesh); glassBand(mesh, glass); rearOpening(mesh)
  return { roof: mesh, glass, lamps: lights(mesh) }
}
