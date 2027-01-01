import { a, end, endWall, middle, rampAt, sides } from './annex.js'
import { lines, place, stadium } from './geometry.js'
import { K } from './kinds.js'
import { facets, flat, mix, p3, pairs } from './pen.js'
import { grille, letters, posts, rail } from './rails.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const { at: poles, head: poleHead } = stadium.shell.roof.towers, LOW = 80, UP = 81, NORTH = 82, WAVE = 83, RIB = 84, SKY = 85, ROOM = 86, PANEL = 87, WALL = 88, HEDGE = 89
const under = hex => albedo(hex, 0.6), deep = hex => albedo(hex, 0.32), bare = hex => albedo(hex, 1)

export const looks = {
  windowlow: [under(0x54646a), LOW], windowup: [under(0x4c5b5b), UP], windownorth: [under(0x556b73), NORTH], beltgrey: [under(0xa7b4ae), PANEL], beltcap: [under(0xbac5c0), KIND.plain], boxsill: [under(0x263238), KIND.plain], boxunder: [deep(0x010713), KIND.plain], boxend: [under(0x7e8582), PANEL], boxfloor: [under(0x6c7573), KIND.concrete],
  upwall: [under(0x535951), WALL], uppillar: [under(0x757b72), WALL], corridor: [deep(0x040608), KIND.plain], blackwall: [deep(0x030b14), RIB], blackdoor: [deep(0x262f38), KIND.plain], lowstep: [under(0x7d8179), KIND.concrete], reardeck: [under(0x8d938d), KIND.concrete], backbrown: [deep(0x3a322b), KIND.plain],
  boxpost: [under(0x4e5550), KIND.concrete], annexstair: [deep(0x04080d), KIND.plain], northshade: [deep(0x010307), KIND.plain], mediadeck: [under(0xb5b7ae), KIND.concrete], mediawall: [under(0x6a7167), WALL], medialattice: [deep(0x20262a), SKY], deckpillar: [deep(0x2f3633), KIND.concrete], mediabox: [under(0x7d806e), KIND.plain], greybox: [under(0x9fa094), KIND.plain],
  stairtower: [bare(0xa4a9a4), KIND.plain], walkroof: [bare(0xd0d6d3), WAVE], lookout: [bare(0x8a8c89), KIND.plain], passage: [bare(0x7fbbd4), KIND.plain], passagefloor: [bare(0x7b8486), KIND.concrete], gapbox: [bare(0x7fbbd4), KIND.plain], gapmouth: [bare(0x4a463c), ROOM], gapfloor: [bare(0x55544c), KIND.concrete], gaphedge: [bare(0x3a4a2a), HEDGE],
  ramp: [bare(0xd4dfe5), KIND.concrete], rampbeam: [bare(0xa3a59b), KIND.concrete], rampwall: [bare(0x95968a), KIND.concrete], rampcolumn: [bare(0xb2b0a0), KIND.concrete], rampdoor: [bare(0xc2ced2), KIND.plain], rampgate: [bare(0x144383), KIND.plain], rampmouth: [bare(0x05070a), ROOM],
  mainendwall: [albedo(0xb1ada6, 0.4), KIND.concrete], endhollow: [albedo(0x96918a, 0.4), KIND.concrete], endmouth: [under(0x14181b), ROOM]
}

const at = (w, s, z) => flat(middle(w, s, z)), run = ([from, to], s, z) => [at(from, s, z), at(to, s, z)]
const curve = ([from, to], s, z) => facets('main', from, to).map(w => flat(place(lines.main, w, s, z)))
const steel = under(0x838d96), pale = under(0xa9b1b0), dark = under(0x20282c), fence = bare(0x7f8682), white = bare(0xc9d0ce), glassTint = 0x9fb2b4

const { balcony, belt } = { balcony: a.balcony, belt: a.box.belt }
const chairs = { ...a.box_seats, blue: under(0x4e6675), dull: under(0x53646a) }
function seat(mesh, w, colour) {
  const { x, y } = middle(w, chairs.s, 0), z = balcony.floor_z, low = z + 0.12, top = z + chairs.back_top + 0.1
  mesh.box([x, y, z + 0.42], [0.22, 0, 0], [0, 0.22, 0], [0, 0, 0.05], colour); mesh.box([x, y - 0.25, (low + top) / 2], [0.22, 0, 0], [0, 0.04, 0], [0, 0, (top - low) / 2], colour)
}
const slope = side => { const c = a.ends, e = c[side], where = end(side), point = s => ([t, z]) => flat(where(t, s, z)); return { c, e, where, point } }
const nose = (line, s) => { const [p, q] = pairs(line).find(([, q]) => s <= q[0]) ?? pairs(line).at(-1); return mix(p[1], q[1], (s - p[0]) / (q[0] - p[0])) }
function endFence({ mesh, bars }, side, t, line, [from, to]) {
  const where = endWall(side), foot = [from, ...line.map(([s]) => s).filter(s => s > from && s < to), to].map(s => flat(where(t, s, nose(line, s)))), high = a.end_wall.fence
  grille(bars, foot, [0.02, high - 0.06], { gap: 0.18, bar: 0.095 }, steel); rail(mesh, foot, high, 0.06, steel); rail(mesh, foot, high - 0.1, 0.05, steel); posts(mesh, foot, 1.7, [0, high], 0.05, steel)
}

export const pieces = {
  main_box_seats({ mesh }) { for (const [list, n] of [[chairs.five, 5], [chairs.ten, 10]]) for (const from of list) for (let i = 0; i < n; i++) seat(mesh, from + chairs.pitch * (i + 0.5), from === chairs.grey ? chairs.dull : chairs.blue) },
  main_box_glass({ mesh, glass }) {
    const [w0, w1] = balcony.rail_w, s = belt[2][0], z0 = balcony.floor_z, z1 = balcony.rail_top_z
    glass.quad(at(w0, s, z0), at(w1, s, z0), at(w1, s, z1), at(w0, s, z1), glassTint, K.pane, [w0, 0, w1, 0, w1, 1, w0, 1]); rail(mesh, run([w0, w1], s, z1), 0, 0.05, pale); posts(mesh, run([w0, w1], s + 0.06, z0), balcony.rail_step, [0, z1 - z0], 0.03, under(0x7b8788))
  },
  corridor_rail({ mesh, bars }) { const { w, floor_z: [, z], rail_z: top } = a.corridor, foot = run(w, a.box.s[0] + 0.04, z); grille(bars, foot, [0.05, top - z], { gap: 0.16, bar: 0.05, post: 1.6, width: 0.07 }, dark); rail(mesh, foot, top - z, 0.05, dark) },
  corridor_lamp({ mesh }) { const { lamps_w: list, lamp_s: s } = a.corridor, z = a.box.z[3] - 0.03; for (const w of list) mesh.quad(at(w - 0.25, s - 0.3, z - 0.14), at(w + 0.25, s - 0.3, z - 0.14), at(w + 0.25, s, z), at(w - 0.25, s, z), 0xffffff, K.lit, [1.6, 0, 1.6, 0, 1.6, 1, 1.6, 1]) },
  boxspeaker({ mesh }) { for (const w of a.speakers.w) { const { x, y, z } = middle(w, a.speakers.s, a.speakers.z); mesh.box([x, y, z], [0.35, 0, 0], [0, 0.2, 0], [0, 0, 0.24], under(0x4c5a5d)) } },
  mediadeck_rail({ mesh }) {
    const { w: [w0, w1], s: [front], z: [, floor], rail_z: top } = a.deck, high = top - floor, sides = [[...run([w0 + 0.05, w1 - 0.05], front + 0.05, floor)], [at(w0 + 0.05, front + 0.05, floor), at(w0 + 0.05, front + 2.6, floor)], [at(w1 - 0.05, front + 0.05, floor), at(w1 - 0.05, front + 2.6, floor)]]
    for (const line of sides) { posts(mesh, line, 1.95, [0, high], 0.045, pale); for (const h of [high, high * 0.5]) rail(mesh, line, h, 0.04, pale) }
  },
  rearfence({ mesh, bars }) { const { w, s, fence: [z0, z1] } = a.rear; for (const span of w) { const foot = curve(span, s[1], z0); const colour = span[1] > 125 ? dark : pale; grille(bars, foot, [0.08, z1 - z0], { gap: 0.13, bar: 0.03, post: 2, width: 0.05 }, colour); rail(mesh, foot, z1 - z0, 0.05, colour) } },
  tower_rail({ mesh, bars }) {
    for (const side of sides) {
      const { c, e, point } = slope(side), style = { gap: c.fence_gap, bar: 0.03, post: 1.5, width: 0.05 }, [front, rear] = [c.s[0] + 0.03, c.s[1] - 0.24], [f0, f1, , f] = e.floor2, [g0, g1, , g] = e.floor1, fences = [[front, [[f0, f], ...e.stair]], [c.stair_s[1] - 0.03, e.stair], [rear, [[f0, f], [f1, f]]], [rear, [[g0, g], [g1, g]]], [front, [[g0, g], [e.stair.at(-2)[0] + 1.2, g]]]]
      for (const [s, list] of fences) { const foot = list.map(point(s)); grille(bars, foot, [0.03, c.fence], style, fence); rail(mesh, foot, c.fence, 0.05, fence) }
    }
  },
  tower_brace({ mesh }) { for (const side of sides) { const { c, e, where } = slope(side); for (const [t0, s0, t1, s1] of e.braces) mesh.beam(flat(where(t0, s0, c.lookout_z[0] - 0.1)), flat(where(t1, s1, e.roof[0][1])), 0.2, fence, KIND.plain) } },
  tower_pipe({ mesh }) {
    const { c, e, where } = slope('north'), [t, s] = e.columns[1], [, top] = e.roof[0], p = (dt, z) => flat(where(t + dt, s - 0.26, z)), line = [p(0, top - c.roof_thick), p(0, 6.1), p(0.28, 5.9), p(0.28, 0.5), p(0, 0.2)]
    for (const [q, r] of pairs(line)) mesh.beam(q, r, 0.11, white, KIND.plain); mesh.beam(flat(where(e.columns[0][0], s - 0.3, 4.6)), flat(where(e.columns[0][0], s - 0.3, 6.1)), 0.14, 0xffffff, KIND.plain)
  },
  lookout_rail({ mesh, bars }) {
    for (const side of sides) {
      const { c, e, where } = slope(side), [t0, t1] = e.lookout, [s0, s1] = c.lookout_s, z = c.lookout_z[1], high = c.lookout_rail_z - z, foot = [[t0, s0], [t1, s0], [t1, s1], [t0, s1]].map(([t, s]) => flat(where(t, s, z)))
      grille(bars, foot, [0, high], { gap: 0.13, bar: 0.03, post: 1.3, width: 0.05 }, fence); rail(mesh, foot, high, 0.05, fence)
      for (let i = 0; i < e.plates; i++) { const t = mix(t0, t1, (i + 0.75) / (e.plates + 0.35)); mesh.quad(...[[-0.16, 0.05], [0.16, 0.05], [0.16, 0.8], [-0.16, 0.8]].map(([d, h]) => flat(where(t + d, s0 + 0.12, z + h))), white, KIND.plain) }
    }
  },
  passage_rail({ mesh, bars }) {
    for (const side of sides) {
      const { c, e, where } = slope(side), g = a.gap, sign = side === 'north' ? 1 : -1, z = g.floor_z, x0 = g.front_x[side], [f0, f1] = g.side_floor.map(v => x0 + v), edge = s => { const { x, y } = where(e.floor1[1], s, 0); return [x, y, e.floor1[3]] }
      for (const list of [[edge(c.s[0]), [sign * Math.abs(edge(c.s[0])[0]), g.band_y[0], z], [sign * (x0 + 0.2), g.band_y[0], z]], [edge(c.s[1] - 0.24), [sign * f0, g.floor_y[0], z], [sign * f1, g.floor_y[0], z]]]) { grille(bars, list, [0.03, 1.15], { gap: 0.13, bar: 0.03, post: 1.5, width: 0.05 }, fence); rail(mesh, list, 1.15, 0.05, fence) }
    }
  },
  gapbox_sign({ mesh }) { for (const side of sides) { const g = a.gap, sign = side === 'north' ? 1 : -1, x = sign * (g.front_x[side] + 0.1), y = (g.mouth_y[0] + g.mouth_y[1]) / 2, p = (d, z) => flat(p3(x, y + sign * d, z)); letters(mesh, '>', [p(-0.3, g.mouth_z + 0.06), p(0.3, g.mouth_z + 0.06), p(0.3, g.mouth_z + 0.36), p(-0.3, g.mouth_z + 0.36)], 0x12a05a) } },
  greenfence({ mesh, bars }) { const { xy, high } = a.green_fence, foot = xy.map(([x, y]) => [x, y, 0]), green = bare(0x1d6a4c); grille(bars, foot, [0.05, high], { gap: 0.12, bar: 0.05, post: 1.2, width: 0.06 }, green); for (const h of [0.08, high]) rail(mesh, foot, h, 0.05, green) },
  main_end_fence_s(out) { const e = a.end_wall; endFence(out, 'south', e.t + 0.04, e.nose, [0, 18.2]) },
  main_end_fence_2(out) { const e = a.end_wall; for (const side of sides) endFence(out, side, e.top2_t[side] + 0.04, e.nose2, [e.nose2[0][0], 22.6]) },
  main_ramp_rail({ mesh }) { const list = a.ramp.top.map(([k, z]) => flat(rampAt(k, a.ramp.thick / 2, z))); rail(mesh, list, 0.25, 0.05, white); posts(mesh, list, 1.6, [0, 0.25], 0.035, white) }
}

const f = v => Number(v).toFixed(3), low = a.window_low, up = balcony.glass, north = balcony.north, lattice = a.deck.lattice, night = 'uFlood > .5'
export const head = `
float annexNear(float x, float p) { return abs(fract(x / p + .5) - .5) * p; }
float annexSpot(vec2 q, float many) { return step(1. - many, hash(floor(q))) * smoothstep(.38, .2, length(fract(q) - .5)); }
float poleMirror(vec3 p, vec3 eye) {
  vec3 d = p - eye; if (d.y > -1.) return 0.; d.y = -d.y; float sum = 0.; vec3 at[2] = vec3[2](${Object.values(poles).map(([x, y]) => `vec3(${f(x)}, ${f(y)}, ${f(poleHead.z)})`).join(', ')});
  for (int i = 0; i < 2; i++) { vec2 q = p.xz + d.xz * (at[i].y - p.y) / d.y - at[i].xz, e = q / vec2(${f(poleHead.wide * 0.43)}, ${f(poleHead.tall / 2)}); if (dot(e, e) < 1.) sum += .3 + .9 * smoothstep(.46, .2, length(fract(q / vec2(${f(poleHead.pitch * 1.3)}, ${f(poleHead.step)})) - .5)); }
  return sum * (.55 + .7 * noise(p.xz * vec2(.8, 2.3)));
}
`
export const kinds = `if (kind == ${LOW}) {
  float x = u.x, z = vP.z, y = (z - ${f(low.glass_z[0])}) / ${f(low.glass_z[1] - low.glass_z[0])}, one = x - ${f(low.w[0] + low.first)};
  float bar = max(max(band(annexNear(one, ${f(low.step * 2)}), .12), band(annexNear(one, ${f(low.step)}), .05)), max(1. - inside(-y * 2.), 1. - inside((y - 1.) * 2.))); if (x > ${f(low.w[1] - 0.55)}) bar = 1.;
  float open = ${low.open.map(([from, to]) => `step(${f(from)}, x) * step(x, ${f(to)})`).join(' + ')}, pane = hash(vec2(floor(one / ${f(low.step)}), 3.));
  float desk = step(${f(low.desks_from)}, x) * band(y - .23, .2) * smoothstep(.12, .3, noise(vec2(x * .35, 5.))) * (.75 + .5 * noise(vec2(x * 4., 2.))), legs = band(annexNear(x, 1.6), .06) * band(y - .08, .12), stuff = smoothstep(.62, .8, noise(vec2(x * 2.6, y * 5.))) * smoothstep(.75, .4, y);
  vec3 pale = c * 1.9; c *= mix(.86, 1.14, pane) * mix(1.06, .9, y); c = mix(c, c * .12, open); c = mix(c, pale, desk * mix(.75, 1., open)); c += pale * .2 * stuff; c *= 1. - .5 * legs;
  if (${night}) {
    float part = ${f(low.step * 4)}, room = hash(vec2(floor(one / part), 5.)), pillar = band(annexNear(one + .3, part), .2) * step(.35, y) * step(${f(low.desks_from)}, x), spot = annexSpot(vec2(x, z) * 4., .03) * step(${f(low.desks_from)}, x) * step(.3, y);
    add = (vec3(.012, .014, .012) + vec3(.62, .64, .48) * (desk * mix(.05, .34, room * room) + pillar * .05 + spot * mix(.1, .5, room))) * (1. - bar); c *= .24;
  } if (uFlood > .05) add += vec3(poleMirror(vP, uEye) * (1. - clamp(bar, 0., 1.))); c = mix(c, vec3(.012, .016, .02), clamp(bar, 0., 1.));
}
else if (kind == ${UP}) {
  float t = mod(u.x - ${f(up.first)}, ${f(up.period)}), bar = band(annexNear(u.x - ${f(up.first)}, ${f(up.period)}), .1); ${up.bars.slice(1).map(at => `bar = max(bar, band(t - ${f(at)}, .1));`).join(' ')} bar = max(bar, band(t - ${f((up.bars[0] + up.bars[1]) / 2)}, .04));
  float door = step(${f(up.door[0])}, t); bar = max(bar, band(t - ${f(up.door[0])}, .05)); c *= .92 + .16 * noise(vec2(u.x * .8, u.y * 4.)); c = mix(c, c * vec3(.8, 1.03, 1.2), door);
  if (${night}) { 
    float lit = step(u.x, ${f(up.lit_to)}), lamp = band(annexNear(t - .87, 1.55), .5) * smoothstep(.8, .95, u.y);
    add = mix(vec3(.045, .045, .031) * (.35 + .4 * u.y + .8 * lamp) * (.5 + noise(vec2(u.x * 1.7, u.y * 3.))), vec3(.006, .045, .085), door) * mix(.15, 1., lit) * (1. - bar); c *= .5;
  } if (uFlood > .05) add += vec3(poleMirror(vP, uEye) * (1. - bar)); c = mix(c, vec3(.012, .016, .02), bar);
}
else if (kind == ${NORTH}) {
  float bar = max(band(annexNear(u.x - ${f(north.first)}, ${f(north.step)}), .07), band(vP.z - ${f(balcony.floor_z + 0.05)}, .1)); c *= .94 + .12 * hash(vec2(floor((u.x - ${f(north.first)}) / ${f(north.step)}), 9.)) + .06 * (u.y - .5); if (${night}) { add = vec3(.6, .62, .5) * (.02 + .6 * annexSpot(vec2(u.x, vP.z) * 3., .03)) * (1. - bar); c *= .5; } if (uFlood > .05) add += vec3(poleMirror(vP, uEye) * (1. - bar)); c = mix(c, vec3(.012, .016, .02), bar);
}
else if (kind == ${WAVE}) { float x = annexNear(u.x, .3) / .15; c *= mix(1., .78 + .36 * x, clamp(1.4 - fwidth(u.x) * 6., 0., 1.)); if (n.z < -.5) c *= .55; }
else if (kind == ${RIB}) { if (${night}) add = vec3(.0075, .0048, .0015); c *= (.8 + .4 * fbm(vec2(u.x * .5, vP.z * .4))) * (1. - .35 * band(annexNear(u.x, .3), .05)); }
else if (kind == ${SKY}) { float gap = band(annexNear(u.x, ${f(lattice.step)}), ${f(lattice.step * 0.52)}); add = uLow * gap * .95; }
else if (kind == ${ROOM}) { if (${night}) add = c * vec3(1., .92, .75) * .22 * (.4 + .6 * u.y); shade = .5; }
else if (kind == ${PANEL}) { c *= (.96 + .08 * fbm(vec2(u.x * .4, vP.z * 2.))) * (1. - .16 * band(annexNear(u.x - 1.2, ${f(low.step * 4)}), .025)); }
else if (kind == ${WALL}) { c *= .94 + .12 * fbm(vec2(u.x * .6, vP.z * 1.5)); if (${night}) { c *= vec3(1.24, 1., 1.05); add = c * (vP.z > 19. ? mix(.1, .9, u.y) : .4); } }
else if (kind == ${HEDGE}) { c *= (.35 + 1.1 * fbm(vec2(u.x, vP.z) * 2.6)) * mix(.45, 1.1, u.y); }`
