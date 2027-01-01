import { cells, edgeOf, holes, slopes } from './bowl.js'
import { besideGate, decks, lines, place, stadium } from './geometry.js'
import { K } from './kinds.js'
import { facets, mix, pairs } from './pen.js'
import { along, grille, letters, net, posts, rail } from './rails.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const { bowl: rim } = stadium.shell, { bowl1, bowl2 } = decks, floor = rim.concourse.z
const OWN = { paint: 50, raw: 51, panel: 52, shutter: 53, drape: 54, ribbed: 55, well: 56, floor: 57, beam: 58, sign: 59, hall: 60, ledge: 61, apron: 62, stall: 63 }
const shaded = (hex, light = 0.6) => albedo(hex, light)

export const looks = {
  frontwall: [albedo(0x78bee8), OWN.paint], whitepanel: [albedo(0xe6ecea), OWN.paint], cornerslope: [albedo(0x74b6dd), OWN.paint], cornerslope_bare: [albedo(0xcbcab9), OWN.raw], cornerwall: [albedo(0x78bee8), OWN.paint], cornerbox: [albedo(0x9fd0ea), OWN.paint],
  front_walk: [albedo(0xb9b8aa), OWN.floor], bowl1_tread: [albedo(0xb5ae9e), KIND.step], bowl1_riser: [albedo(0xaaa494), KIND.step], bowl1_terrace: [albedo(0xcac9b7), K.aisle], bowl1_terrace_riser: [albedo(0xa3a294), K.aisle], bowl1_aisle: [albedo(0xbeb7a6), K.aisle],
  gate: [shaded(0x5f9fc6), OWN.paint], gate_door: [shaded(0x4a86b8), OWN.shutter], gate_top: [shaded(0x8b8a80), OWN.floor], cornergap: [albedo(0x5d666b), OWN.floor], gap_apron: [albedo(0x60bbdb), OWN.apron], cornergap_wall: [shaded(0x6c6c64), OWN.hall], concparapet: [shaded(0xa3a296), OWN.raw], cornerbox_dark: [0x1b2024, OWN.well],
  cornerbanner: [albedo(0x4a5fb0), OWN.drape], cornerbanner_low: [albedo(0xf0623c), OWN.drape],
  concourse: [shaded(0x84837c), OWN.hall], conccolumn: [shaded(0x9c9b90), OWN.hall], ceiling: [shaded(0x84837c), OWN.hall], ceiling_rib: [shaded(0x9c998f), OWN.hall], concbox: [shaded(0x323435), OWN.hall], concbox_door: [shaded(0x2f6ea8), KIND.plain], shop: [shaded(0x4a4238), OWN.stall], shoplamp: [0xf6dca8, K.lit], understair: [shaded(0x84837c), OWN.hall], understair_edge: [shaded(0xa8842e), KIND.plain],
  band2: [albedo(0xc9c2b2), OWN.raw], band2_under: [albedo(0xaab2a5), OWN.raw], band2_ledge: [albedo(0xb3b2a4), OWN.ledge], band2_beam: [albedo(0xb6b1a2), OWN.beam],
  bandsign_white: [albedo(0xf0f2f0), OWN.sign], bandsign_sky: [albedo(0x3f9be0), OWN.sign], bandsign_red: [albedo(0xd8342c), OWN.sign], bandsign_teal: [albedo(0x35566b), OWN.sign], bandsign_violet: [albedo(0x4b3fa0), OWN.sign], bandsign_crimson: [albedo(0xc4303a), OWN.sign], bandsign_black: [albedo(0x1c1c1c), OWN.sign],
  bowl2_tread: [albedo(0xa9aba4), KIND.step], bowl2_riser: [albedo(0x90928c), KIND.step], bowl2_walk: [albedo(0xa9aba4), OWN.floor], bowl2_aisle: [albedo(0xa9aeac), K.aisle], bowl2_vom: [shaded(0x86bfe0, 0.9), OWN.paint], bowl2_vom_wall: [albedo(0xa3a498), OWN.raw], bowl2_vom_dark: [0x22272a, OWN.well],
  backwall2: [shaded(0x9a9486, 1.7), OWN.panel], backwall2_out: [albedo(0x9a9a8c), OWN.panel], bowl2_end_wall: [albedo(0x9a9a8c), OWN.ribbed], bowl2_end_cap: [albedo(0xeef0ec), KIND.plain], bowl2_yellow_box: [shaded(0xd5b385, 0.9), KIND.plain]
}

const WHITE = albedo(0xe6e8e4), PALE = albedo(0xdfe6ea), SILVER = albedo(0xb9bdbb), GREY = albedo(0x8b9092), DARK = 0x5a5e60, BLACK = 0x2c2e30, CREAM = albedo(0xe9e2d3), STEEL = albedo(0xc4b8a8)
const at = (w, s, z) => { const p = place(lines.bowl, w, s, z); return [p.x, p.y, p.z] }
const course = (from, to, s, z, every) => facets('bowl', from, to, every).map(w => at(w, s, z))
const between = (from, to, deck, s, gone) => cells(from, to, deck, s, gone).filter(([a, b, aisle]) => !aisle && b - a > 1).map(([a, b]) => [a, b])
const side = w => w < rim.gaps.w[0][0] + 1 || w > rim.gaps.w[1][1] - 1

function bay(mesh, points, high, gap, colour, plate) {
  rail(mesh, points, high, 0.05, colour); posts(mesh, points, gap, [0, high], 0.045, colour, 0.03)
  if (!plate) return
  for (const [p, q] of [[points[0], points[1]], [points.at(-1), points.at(-2)]]) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), [x, y] = [p[0] + (q[0] - p[0]) / l * plate, p[1] + (q[1] - p[1]) / l * plate], z = p[2] + high
    mesh.quad([p[0], p[1], z], [x, y, z], [p[0], p[1], z - plate], [p[0], p[1], z - plate], colour, KIND.steel)
  }
}
function fence({ mesh, bars }, foot, high, colour, { top = 0.06, bottom = 0.1, each = 1.2, post = 0.06, gap = 0.15, bar = 0.018 } = {}) {
  rail(mesh, foot, high, top, colour); rail(mesh, foot, bottom, 0.04, colour); posts(mesh, foot, each, [0, high], post, colour, 0.03); grille(bars, foot, [bottom, high], { gap, bar }, colour)
}
const crest = ({ profile, away }) => { const l = Math.hypot(...away), half = rim.slope.thick / 2; return profile.map(([x, y, z]) => [x + away[0] / l * half, y + away[1] / l * half, z]) }
const gateWalls = slopes.filter(({ w }) => rim.gates.w.flat().includes(w)), gapWalls = slopes.filter(part => !gateWalls.includes(part) && !part.corner), corner = slopes.find(part => part.corner)
const gateColour = w => w > rim.gates.w[3][0] - 1 ? BLACK : side(w) ? DARK : WHITE

export const pieces = {
  bowl1_front_rail({ mesh }) {
    const { s, z, each } = rim.rails.front, [[inA], , , [inD]] = rim.recess.line
    for (const [a, b] of [...rim.stands1, ...rim.gates.straight.map(i => rim.gates.w[i])]) {
      const from = a === rim.gates.w[3][1] ? inD : edgeOf(a)(s), to = b === rim.gates.w[3][0] ? inA : b === rim.box.w[0] ? rim.cut.front_from : edgeOf(b)(s), line = course(from, to, s, 0)
      rail(mesh, line, z, 0.04, WHITE)
      for (const p of along(line, each, 0.3)) { mesh.beam([p[0], p[1], rim.wall.top], [p[0], p[1], z], 0.035, WHITE, KIND.steel); const x = Math.max(lines.bowl[3].cx, Math.min(lines.bowl[1].cx, p[0])), l = Math.hypot(p[0] - x, p[1]), n = [(x - p[0]) / l, -p[1] / l]; mesh.beam([p[0] + n[0] * (s + 0.02), p[1] + n[1] * (s + 0.02), 0.68], [p[0] + n[0] * (s + 0.02), p[1] + n[1] * (s + 0.02), 0.82], 0.08, GREY, KIND.steel, 0.05) }
    }
  },
  bowl1_barrier({ mesh }) {
    const { rows, high, gap } = rim.barriers, bend = 0.12
    for (const [from, to] of rim.stands1) if (side((from + to) / 2)) for (const row of rows) {
      const [s, z] = rim.steps1[row]
      for (const [a, b] of between(from, to, bowl1, 7.3)) {
        const [p, q] = [a + gap * 0.3, b - gap * 0.3], line = [at(p + bend, s + 0.06, z), at(q - bend, s + 0.06, z)], feet = [at(p, s + 0.06, z), at(q, s + 0.06, z)]
        rail(mesh, line, high, 0.05, SILVER); posts(mesh, feet, 1.2, [0, high - bend], 0.05, SILVER)
        feet.forEach((foot, i) => mesh.beam([foot[0], foot[1], z + high - bend], [line[i][0], line[i][1], z + high], 0.05, SILVER, KIND.steel))
        for (const mid of along(feet, 1.2).slice(1, -1)) mesh.beam([mid[0], mid[1], z + high - bend], [mid[0], mid[1], z + high], 0.05, SILVER, KIND.steel)
      }
    }
  },
  bowl1_gate_fence(kit) { for (const part of gateWalls) part.straight ? fence(kit, crest(part), rim.gates.way.fence, WHITE, { top: 0.05, gap: 0.14, bar: 0.027, each: 2.9 }) : fence(kit, crest(part), rim.slope.fence, gateColour(part.w), { top: 0.08 }) },
  bowl1_cut_end_fence(kit) { for (const part of gapWalls) fence(kit, crest(part), rim.slope.fence, DARK) },
  bowl1_corner_fence(kit) {
    const high = rim.slope.fence, line = crest(corner), { w: [w0, w1], s: [s0], fence_top: top, z: [, deck] } = rim.box, look = { top: 0.07, each: 1.05, post: 0.07, gap: 0.21, bar: 0.02 }
    fence(kit, line.slice(0, 2), high, PALE, look); fence(kit, line.slice(1), top - deck, PALE, look); fence(kit, [at(w0 + 0.1, s0 + 0.08, deck), at(w1, s0 + 0.08, deck)], top - deck, PALE, look); fence(kit, [at(w1 - 0.05, s0 + 0.1, deck), at(w1 - 0.05, rim.box.s[1], deck)], top - deck, PALE, look)
  },
  bowl1_corner_gate({ mesh }) {
    const black = (p, q) => { for (const h of [0.08, 0.4, 0.7, 1]) mesh.beam([p[0], p[1], h], [q[0], q[1], h], 0.045, 0x1e2022, KIND.steel); for (const e of [p, q]) mesh.beam([e[0], e[1], 0], [e[0], e[1], 1], 0.05, 0x1e2022, KIND.steel) }
    const low = (p, q) => { const line = [[...p, 0], [...q, 0]]; rail(mesh, line, 0.5, 0.05, WHITE); rail(mesh, line, 0.18, 0.12, WHITE); posts(mesh, line, 1.5, [0, 0.5], 0.05, WHITE) }
    const y = rim.cut.front_y - 0.25, [xa, xb] = rim.cut.gate_x, x1 = rim.cut.front_to_x; black([xa, y], [(xa + xb) / 2 + 0.03, y]); black([(xa + xb) / 2 - 0.03, y], [xb, y]); low([x1 - 0.1, y + 0.25], [x1 - 3.1, y + 0.25])
    const start = at(rim.gaps.w[1][1], 0.1, 0), next = at(rim.gaps.w[1][1] - 1.5, 0.1, 0); black(start, next); mesh.beam([...start.slice(0, 2), 0.08], [...next.slice(0, 2), 1], 0.045, 0x1e2022, KIND.steel)
    for (const w of rim.gaps.w[0]) { const way = w === rim.gaps.w[0][0] ? 1 : -1, from = way > 0 ? rim.low_walls[0][1] : w; black(at(from + way * 0.1, 0.1, 0), at(from + way * 1.6, 0.1, 0)) }
  },
  bowl1_gate_top_rail(kit) {
    const { s, w: list, rail: [low, high] } = rim.gates
    for (const [a, b] of list) { const mid = (a + b) / 2; for (const [p, q] of [[a + 0.08, mid - 0.06], [mid + 0.06, b - 0.08]]) { const foot = [at(p, s + 0.06, low), at(q, s + 0.06, low)]; fence(kit, foot, high - low, WHITE, { top: 0.05, bottom: 0.03, each: 9, post: 0.05, gap: 0.19 }) } }
  },
  gatesign({ mesh }) {
    const { s, w: list, sign: { z: [z0, z1], width } } = rim.gates
    for (const [a, b] of list) { const mid = (a + b) / 2, put = s - 0.06; letters(mesh, '>', [at(mid - width / 2, put, z0), at(mid + width / 2, put, z0), at(mid + width / 2, put, z1), at(mid - width / 2, put, z1)], 0x1f8a4c) }
  },
  bowl1_rear_rail({ mesh }) {
    const { s, each } = rim.rails.rear, high = rim.concourse.rail_top - floor
    for (const i of rim.gates.straight) { const [a, b] = rim.gates.w[i].map(w => edgeOf(w)(s)); bay(mesh, [at(a + 0.05, s, floor), at(b - 0.05, s, floor)], high, each, WHITE, rim.rails.plate) }
    for (const stand of rim.stands1) {
      const [from, to] = stand.map(w => besideGate(w)?.(s) ?? w), bays = between(from, to, bowl1, 13.3)
      for (const [a, b] of bays) bay(mesh, [at(a + 0.05, s, floor), at(b - 0.05, s, floor)], high, each, side((from + to) / 2) ? SILVER : WHITE, side((from + to) / 2) ? 0 : rim.rails.plate)
    }
    const [, [gap0, gap1]] = rim.gaps.w; bay(mesh, course(rim.box.w[1] - 1.5, rim.gaps.parapet[1][0], s, floor), high, 1.5, SILVER); if (gap1 < gap0) throw Error('切れ目の向き')
  },
  bowl2_front_rail({ mesh, bars }) {
    const [from, to] = rim.ends2, [s0, z0] = rim.edge2.rail_foot, [s1, z1] = rim.front2.wall_top, { each, frame: [f0, f1], toe: [t0, t1], stile, mesh: gap, rail: top, post: [slim, deep] } = rim.edge2, lean = z => mix(s0, s1, (z - z0) / (z1 - z0)), run = z => course(from, to, lean(z), z, 2)
    rail(mesh, run(z1), 0, top, STEEL)
    for (const [low, high, line] of [[f0, f1, run((f0 + f1) / 2)], [t0, t1, run((t0 + t1) / 2)]]) for (const [p, q] of pairs(line)) mesh.beam(p, q, 0.03, CREAM, KIND.plain, high - low)
    const foot = run(z0), head = run(z1)
    for (const [i, [p, q]] of pairs(foot).entries()) {
      const [a, b] = [head[i], head[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / each)), spot = (z, d) => { const k = (z - z0) / (z1 - z0); return p.map((v, c) => mix(mix(v, q[c], d), mix(a[c], b[c], d), k)) }
      for (let j = i ? 1 : 0; j <= n; j++) {
        const d = j / n, half = stile / 2 / l; mesh.beam(spot(z0, d), spot(z1, d), slim, STEEL, KIND.steel, deep)
        mesh.quad(spot(t1, d - half), spot(t1, d + half), spot(f0, d + half), spot(f0, d - half), CREAM, KIND.plain)
      }
    }
    const low = run(t1), high = run(f0); let i = 0
    net({ quad: (...sides) => { bars.quad(low[i], low[i + 1], high[i + 1], high[i], ...sides.slice(4)); i++ } }, low, [0, f0 - t1], { gap, bar: 0.003 }, 0x3a3a38)
  },
  bowl2_walk_rail_front({ mesh }) { const { s: [s], z, rail_front: top } = rim.walk2; for (const [a, b] of between(...rim.ends2, bowl2, s)) bay(mesh, [at(a + 0.05, s + 0.04, z), at(b - 0.05, s + 0.04, z)], top - z, rim.rails.walk.each, SILVER, rim.rails.plate) },
  bowl2_walk_rail_back({ mesh }) { const { s: [, end], rail_back: [s, top] } = rim.walk2, z = rim.steps2_rear[0][1]; for (const [a, b] of between(...rim.ends2, bowl2, s, holes)) bay(mesh, [at(a + 0.05, end + 0.05, z), at(b - 0.05, end + 0.05, z)], top - z, rim.rails.walk.each, SILVER, rim.rails.plate) },
  bowl2_vom_rail({ mesh }) {
    const { wall: { s: row, thick, side_top: [[s0, z0], [s1, z1]] }, board: { z: [, high] }, rail_top: top } = rim.mouths
    for (const [a, b] of holes) {
      const line = [at(a + 0.06, row + 0.08, high), at(b - 0.06, row + 0.08, high)]; rail(mesh, line, top - high, 0.05, WHITE); posts(mesh, line, (b - a) / 3, [0, top - high], 0.045, WHITE)
      for (const w of [a + thick / 2, b - thick / 2]) { const foot = [at(w, s0 + 0.05, z0), at(w, s1, z1)]; for (const h of [0.25, 0.5]) rail(mesh, foot, h, 0.045, WHITE); posts(mesh, foot, 1.2, [0, 0.5], 0.045, WHITE); mesh.beam(at(w, s0 - 0.04, rim.walk2.z), at(w, s0 - 0.04, z0 + 0.5), 0.05, WHITE, KIND.steel) }
    }
  },
  bowl2_vom_sign({ mesh }) {
    const { wall: { s: row }, board: { z: [low, high] }, sign, lamp } = rim.mouths, s = row - 0.06
    holes.forEach(([a, b], i) => {
      const mid = (a + b) / 2, centre = (low + high) / 2 + 0.22, half = sign * 0.33, plate = (h, z0, z1) => [at(mid - h, s, z0), at(mid + h, s, z0), at(mid + h, s, z1), at(mid - h, s, z1)]
      letters(mesh, 'EFGHIJKLM'[i], plate(half, centre - sign / 2, centre + sign / 2), looks.bowl2_vom[0]); mesh.quad(...plate(lamp / 2, low + 0.08, low + 0.08 + lamp), 0xf4f6ee, K.lit, [1, 0, 1, 0, 1, 1, 1, 1])
    })
  },
  bowl2_rear_rail({ mesh }) {
    const { s, top } = rim.rear_rail, z = rim.steps2_rear.at(-1)[1], { w: columns } = rim.columns
    for (const [a, b] of pairs(columns)) { const line = [at(a + 0.1, s, z), at(b - 0.1, s, z)]; rail(mesh, line, top - z, 0.045, SILVER); rail(mesh, line, (top - z) * 0.55, 0.035, SILVER); posts(mesh, line, 2.2, [0, top - z], 0.045, SILVER) }
  },
  hook({ mesh }) {
    const { each, s, size } = rim.hooks, [from, to] = rim.ends2, z = rim.front2.beam.bottom - size / 2 - 0.02, r = size / 2
    for (const [x, y] of along(course(from + 3, to - 3, s, z, 2), each)) { const l = Math.hypot(x, y), corner = i => [x + y / l * r * Math.sin(i * Math.PI / 3), y - x / l * r * Math.sin(i * Math.PI / 3), z + r * 1.5 * Math.cos(i * Math.PI / 3)]; for (let i = 0; i < 6; i++) mesh.beam(corner(i), corner(i + 1), 0.018, 0x202224, KIND.plain) }
  },
  concsign({ mesh }) {
    const { off, s, z: [z0, z1], width } = rim.foot_boxes
    for (const w of rim.columns.w) { const v = w + off; if (rim.box_gaps.some(([a, b]) => v > a && v < b) || v > rim.ends2[1]) continue; const [p, q] = [at(v, s, (z0 + z1) / 2), at(v + 1, s, 0)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; mesh.box(p, [t[0] * width / 2, t[1] * width / 2, 0], [-t[1] * 0.1, t[0] * 0.1, 0], [0, 0, (z1 - z0) / 2], albedo(0xf0f2ee), KIND.plain) }
  },
  conctube({ mesh }) {
    const { s, z, long } = rim.tubes
    for (const [i, [a, b]] of pairs(rim.columns.w).entries()) { if (i % 2 || holes.some(([p, q]) => b > p && a < q)) continue; const mid = (a + b) / 2, [p, q] = [at(mid - long / 2, s, z), at(mid + long / 2, s, z)]; mesh.quad([p[0], p[1], z], [q[0], q[1], z], at(mid + long / 2, s + 0.16, z), at(mid - long / 2, s + 0.16, z), 0xf6f4e4, K.lit, [1.6, 0, 1.6, 0, 1.6, 1, 1.6, 1]); mesh.beam([p[0], p[1], z + 0.06], [q[0], q[1], z + 0.06], 0.1, 0xb8bab4, KIND.plain) }
  }
}

export const kinds = `if (kind == ${OWN.paint}) {
  add = c * uSunCol * vec3(.13, .11, .02) * step(vP.z, 6.);
  if (vP.z < 1. && dot(n.xy, inward(vP.xy)) < -.5) add += c * (uSunCol.r > 0. ? vec3(.38, .3, .22) : uFlood > .5 ? vec3(.03) : vec3(.4, .42, .2));
  float drip = noise(vec2(u.x * 5., 1.)) * smoothstep(.2, 1., noise(vec2(u.x * .9, vP.z * .6))); c *= (.88 + .2 * fbm(vec2(u.x * .6, vP.z * 1.4))) * (1. - .12 * drip) * (1. - .16 * smoothstep(.28, .0, vP.z) * step(n.z, .5)); c = mix(c, vec3(.2, .13, .07), .06 * smoothstep(.66, .9, noise(vec2(u.x * 4.3, vP.z * .5 + 7.))));
  if (uFlood > .5) c *= vP.z > 6. ? vec3(.72, .55, .4) : vec3(1.1, .85, .62) / frontLit(vP);
}
else if (kind == ${OWN.raw} || kind == ${OWN.hall}) { if (kind == ${OWN.hall}) sunny = 0.; c *= (.8 + .34 * fbm(vec2(u.x * .7, vP.z * 1.1 + u.x * .1))) * (1. - .22 * band(fract(u.x / 4.8) - .5, .008)) * (1. - .14 * smoothstep(.45, .8, noise(vec2(u.x * 3.1, vP.z * .4)))); }
else if (kind == ${OWN.ledge}) { c *= (.72 + .5 * fbm(vec2(u.x * 2.3, u.y * 5.))) * (1. - .75 * band(fract(u.x / ${rim.edge2.each}) - .5, .013)); }
else if (kind == ${OWN.panel}) { c *= (.86 + .24 * fbm(vec2(u.x * .7, vP.z * 1.1))) * (1. - .4 * band(fract(u.x / 1.2) - .5, .022)); }
else if (kind == ${OWN.shutter}) { c *= (.9 + .16 * fbm(vec2(u.x, vP.z))) * (1. - .45 * band(fract(vP.z / .3) - .5, .1)); }
else if (kind == ${OWN.drape}) { c *= .9 + .16 * noise(vec2(u.x * 1.3 + u.y * .6, u.y * .8)); }
else if (kind == ${OWN.ribbed}) { c *= (.84 + .26 * fbm(vec2(u.x * .7, vP.z))) * (1. - .35 * band(fract(u.x / .9) - .5, .06)); }
else if (kind == ${OWN.well}) { shade = .3; sunny = 0.; }
else if (kind == ${OWN.stall}) {
  shade = .3; sunny = 0.; vec2 q = vec2(u.x / .58, u.y * 3.), g = fract(q) - .5; float one = hash(floor(q) + 11.), bulb = smoothstep(.32, .06, length(g * vec2(1., .9))) * step(.3, one) * step(.6, u.y);
  add = (vec3(.6, .28, .16) * bulb + mix(vec3(.04, .038, .008), vec3(.04, .014, .007), step(.6, one)) * step(u.y, .34) + vec3(.006, .004, .003)) * (uFlood > .5 ? 1. : 2.);
}
else if (kind == ${OWN.beam}) { c *= (.82 + .3 * fbm(vec2(u.x * .7, vP.z * 1.1))) * (1. - .3 * band(fract(u.x / 4.8) - .5, .008)); if (n.z < -.5) c *= u.y > .753 ? vec3(1.15, 1.5, 1.9) : vec3(.98, 1., 1.17) * (1. - .6 * band(u.y - .745, .016)); if (n.z > -.5 && vP.z < 6.24 && sideS(vP.xy) < 10.) at += vec3(inward(vP.xy) * .55, 0.); }
else if (kind == ${OWN.sign}) { if (vP.z < 6.3) at += vec3(inward(vP.xy) * .55, 0.); }
else if (kind == ${OWN.apron}) { float dark = uSunCol.r > 0. ? 1. - sunlit(vP) : 0.; add = c * uSunCol * vec3(.3, .13, 0.) * dark; c *= mix(vec3(1.), vec3(1., .95, .74), dark) * (.92 + .14 * fbm(vP.xy * .5)); }
else if (kind == ${OWN.floor}) { c *= (.84 + .3 * fbm(vP.xy * .5)) * (.95 + .1 * noise(vP.xy * 6.)); }`
