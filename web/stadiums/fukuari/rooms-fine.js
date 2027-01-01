import { stadium } from './geometry.js'
import { benches, bays, face, hoodOf, length, mats, out, widths } from './rooms.js'
import { KIND } from '../../src/detail/mesh.js'
import { EXTRA } from '../../src/detail/extras.js'
import { net, posts, rail } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const R = stadium.shell.rooms, B = R.box, K = { leaf: 71, art: 72, downlight: 73, lower: 74, inside: 75, panel: 76 }, SHADE = 0.6
const step = (p, n, s) => p.map((v, i) => v + n[i] * s)

export const looks = {
  main_rooms: [albedo(0xc9cbc9), KIND.concrete], main_rooms_end: [albedo(0xc6c8c6), K.panel], main_rooms_glass: [albedo(0xb8c8c8), EXTRA.pane], main_rooms_glass_teal: [albedo(0xc0d4d2), KIND.plain], main_rooms_glass_pale: [albedo(0xc4d6d5), KIND.plain], main_rooms_glass_deep: [albedo(0xb5c4c4), KIND.plain], main_rooms_inside: [albedo(0x2e3236), K.inside], main_rooms_inside_lit: [albedo(0xe0e3e1), K.inside],
  main_rooms_body: [albedo(0x9b9fa3), KIND.concrete], main_rooms_lower: [albedo(0xbfc1bd), KIND.concrete], main_rooms_ceiling: [albedo(0x8e9295, SHADE), K.downlight], main_rooms_eave: [albedo(0xcfd2d3), KIND.concrete],
  main_press: [albedo(0xc9c6bf, SHADE), KIND.plain],
  main_bench: [albedo(0xaeb3b7), KIND.steel], main_bench_north: [albedo(0xaeb3b7), KIND.steel], main_bench_roof: [albedo(0x8a969d), EXTRA.pane], main_bench_sign: [albedo(0x15171a), KIND.plain], main_bench_floor: [albedo(0x4d5a52), KIND.plain],
  main_tunnel_inside: [albedo(0x1a1b1d, SHADE), KIND.plain],
  apron: [albedo(0x8b9b83), KIND.mat], corner_apron: [albedo(0x8b9b83), KIND.plain], pitch_lawn_margin: [albedo(0x4f7a34), KIND.mat], apron_mat: [albedo(0x2f6c45), KIND.mat], pitch_grass_edge: [albedo(0x8b9b83), KIND.mat],
  ...Object.fromEntries(Object.entries({ pitch_boards: [0x6f7275, 0x55585b], pitch_boards_goal: [0xe2e1db, 0xd7b22c], pitch_boards_main: [0xe2e1db, 0xd7b22c] }).flatMap(([name, [back, frame]]) => [[name, [0x1b1d22, KIND.board]], [`${name}_back`, [albedo(back), KIND.plain]], [`${name}_frame`, [albedo(frame), KIND.steel]]])),
  main_wheelchair: [albedo(0xc6c8ca), KIND.plain], main_wheelchair_sign: [albedo(0xe9efe6), KIND.plain], north_front_tables: [albedo(0xd9d9d6), KIND.plain],
  outside_chimneys: [albedo(0xe6e3dc), K.art], outside_chimneys_band: [albedo(0xb5443a), K.art], outside_buildings: [albedo(0xa4a8a9), K.art], outside_tank: [albedo(0xb9c4bb), K.art], outside_trees: [albedo(0x3c4a2e), K.leaf]
}

const steel = albedo(0xc9cdd0), dark = albedo(0x1a1a1a)
export const pieces = {
  main_rooms_mullions({ mesh }) {
    const [g0, g1] = B.glass, r = -B.recess + 0.06, at = (t, z, w = 0.09) => step(face(t, z), out(t), r + 0.045 - w / 2)
    bays.forEach((t, i) => mesh.beam(at(t, g0, widths[i]), at(t, g1, widths[i]), widths[i], steel, KIND.steel))
    for (const [s0, s1, zs] of B.transoms ?? []) {
      const cut = [s0 / length, ...bays.filter(t => t > s0 / length + 1e-3 && t < s1 / length - 1e-3), s1 / length]
      for (const z of zs) cut.slice(1).forEach((t, i) => mesh.beam(at(cut[i], z), at(t, z), 0.06, steel, KIND.steel))
    }
  },
  main_rooms_units({ mesh }) {
    const top = Math.max(...Object.values(R.lines.main_rooms).flat(2).map(p => p[2])), grays = [0x8f9396, 0xa5a9ab, 0x7b8083]   // 箱の屋上（前の面の上の縁の高さ。B.roof ではない）
    B.machines?.forEach(([x, y, w, d, h], i) => mesh.box([x, y, top + 0.03 + h / 2], [w / 2, 0, 0], [0, d / 2, 0], [0, 0, h / 2], albedo(grays[i % 3]), KIND.plain))
  },
  main_rooms_top({ mesh }) {
    const line = Object.values(R.lines.main_rooms_top ?? {}).flat(1)
    for (const l of line) {
      const foot = l.map(([x, y, z]) => [x, y, z - 1])
      rail(mesh, foot, 1, 0.05, steel); rail(mesh, foot, 0.5, 0.03, steel); posts(mesh, foot, 2, [0.05, 1], 0.04, steel)
    }
  },
  main_bench_seats({ mesh }) {
    benches.forEach(({ x0, x1, rear, floor }, k) => {
      const colour = albedo(k ? 0xd47a9c : 0x2d5fae), n = Math.floor((x1 - x0 - 0.4) / R.bench.seat), y = rear + 0.75, z = floor + 0.42
      for (let i = 0; i < n; i++) {
        const x = x0 + 0.2 + (i + 0.5) * R.bench.seat
        // box は真ん中と半分の長さ。幅 0.42 m の座面と背もたれ（席の間隔 0.55 m に収める。前は 0.88 m 幅で、となりと重なっていた）。
        mesh.box([x, y + 0.01, z + 0.03], [0.21, 0, 0], [0, 0.21, 0], [0, 0, 0.03], colour, KIND.seat)
        mesh.box([x, y - 0.295, z + 0.26], [0.21, 0, 0], [0, 0.035, -0.01], [0, -0.03, 0.25], colour, KIND.seat)
        mesh.beam([x, y, floor], [x, y, z], 0.05, dark, KIND.steel)
      }
    })
  },
  main_bench_ribs({ mesh }) {
    const metal = albedo(0xaeb3b7)
    for (const b of benches) {
      const { x0, x1, y, tops } = b, n = Math.max(2, Math.round((x1 - x0) / R.bench.rib)), lip = x => tops.reduce((best, p) => Math.abs(p[0] - x) < Math.abs(best[0] - x) ? p : best)
      for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, h = hoodOf(b, [x, y, lip(x)[2]]); for (const [p, q] of h.slice(1).map((q, j) => [h[j], q])) mesh.beam(p, q, 0.045, metal, KIND.steel) }
      for (const k of [2, 4, 7]) { const a = hoodOf(b, [x0, y, tops[0][2]])[k], c = hoodOf(b, [x1, y, tops.at(-1)[2]])[k]; mesh.beam(a, c, 0.04, metal, KIND.steel) }
    }
  },
  // ゴールの網（後ろと横）と、後ろの黒い支柱。枠は共通の部品が描く。
  goal_net({ bars, glass }) {
    const { back, top } = R.goal_net, wide = 3.66, white = albedo(0xeeeeee)
    for (const sx of [1, -1]) {
      const x0 = sx * 52.56, x1 = sx * (52.5 + back)
      net(bars, [[x1, -wide, 0], [x1, wide, 0]], [0, top], { gap: 0.12, bar: 0.006 }, white)
      for (const sy of [1, -1]) net(bars, [[x0, sy * wide, 0], [x1, sy * wide, 0]], [0, top], { gap: 0.12, bar: 0.006 }, white)
      glass.quad([x0, -wide, 2.44], [x0, wide, 2.44], [x1, wide, top], [x1, -wide, top], white, EXTRA.pane)
    }
  },
  goal_net_support({ mesh }) {
    const { back, top } = R.goal_net
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const foot = [sx * (52.5 + back + 0.1), sy * 3.8, 0], head = [foot[0], foot[1], top + 0.15]
      mesh.tube(foot, head, 0.035, dark, KIND.steel, 6); mesh.tube(head, [sx * 52.6, sy * 3.72, 2.44], 0.03, dark, KIND.steel, 6)
    }
  },
  // LED の板の前の脚と後ろの控え、机の脚。
  pitch_boards_legs({ mesh }) {
    const { back } = R.boards, leg = albedo(0x55585b)
    for (let x = back.x[0]; x < back.x[1] - 0.3; x += back.panel) for (const k of [0.4, back.panel - 0.46]) {
      const foot = [x + k, back.y + back.depth, 0], [, z1] = back.z
      mesh.beam([x + k, back.y + 0.03, 0], [x + k, back.y + 0.03, back.z[0]], 0.05, leg, KIND.steel); mesh.beam(foot, [x + k, back.y + back.lean + 0.1, z1 - 0.05], 0.05, leg, KIND.steel)
    }
  },
  north_front_tables_legs({ mesh }) {
    const N = R.north_tables
    for (const y of N.y) for (const x of N.x) for (const v of [y + 0.05, y + N.long - 0.05]) mesh.beam([x, v, 0], [x, v, N.top - 0.04], 0.03, albedo(0x8a8d90), KIND.steel)
  }
}

const roomKinds = `else if (kind == ${K.panel}) { float joint = max(band(fract(u.x / 1.5) - .5, .012), band(fract(u.y / 3.) - .5, .006)), groove = band(fract(u.x / .3) - .5, .06); c *= (1. - .3 * joint) * (1. - .12 * groove) * (.94 + .12 * noise(vP.xz * .4));
  shade = 1.8; sunny = .55; }
else if (kind == ${K.inside}) {
  shade = .75; sunny = 0.;
  if (n.z < -.5) { float strip = band(fract(vP.x / 1.8) - .5, .22); c = mix(c * .8, vec3(.95, .94, .9), strip * .85); add = vec3(1., .96, .88) * strip * (uFlood > .5 ? .5 : .18); }
  else if (n.z > .5) c *= .4;
  else { float room = hash(vec2(floor(vP.x / 1.6), 2.)); c *= .5 + .7 * room * smoothstep(.1, .5, u.y); c = mix(c, vec3(.8, .78, .72), .3 * step(.8, room) * step(.5, u.y)); if (uFlood > .5) add = c * .35; }
}
else if (kind == ${K.lower}) {
  float x = fract(u.x / 1.8), mull = min(1., band(x - .5, .03) + band(u.y - .28, .035) + band(u.y - .86, .03)), glass = step(.28, u.y) * (1. - mull), room = hash(vec2(floor(u.x / 1.8), 7.));
  vec3 v = normalize(uEye - vP), inside = mix(vec3(.05, .055, .06), vec3(.3, .28, .25), smoothstep(.55, .95, room) * smoothstep(.35, .8, u.y));
  c *= .9 + .15 * fbm(vec2(u.x * .4, u.y * 2.)); c = mix(c, inside, glass); c = mix(c, vec3(.6, .62, .63), mull * step(.25, u.y));
  add = glass * mix(uLow * .16, uSky * .07, u.y) * (.12 + .9 * pow(1. - abs(dot(n, v)), 3.)); if (uFlood > .5) add += glass * inside * .7;
  shade = mix(.85, .5, glass); sunny = mix(.35, .1, glass);
}`
export const kinds = `if (kind == ${K.leaf}) { c *= .65 + .7 * fbm(vec2(u.x * .35, vP.z * .45)); shade = .8; }
else if (kind == ${K.art}) { c *= .9 + .2 * noise(vP.xy * .05); }
else if (kind == ${K.downlight}) { vec2 g = (fract(u.xy / vec2(2.4, 1.8)) - .5) * vec2(2.4, 1.8); float spot = smoothstep(.13, .07, length(g)) * smoothstep(70., 20., far); c = mix(c, vec3(.95, .92, .85), spot); add = vec3(1., .93, .8) * spot * (uFlood > .5 ? 1.4 : .6); }` + roomKinds
export const head = ''

const f = v => v.toFixed(3), lin = (hex, light) => { const v = albedo(hex, light); return `vec3(${[16, 8, 0].map(k => f(((v >> k & 255) / 255) ** 2.2))})` }
const [lx, ly] = R.lawn.half, round = R.lawn.round
export const floor = {
  size: [190, 150], edge: 0.6, stripe: 5.5,
  paint: `
lawn = inside(box(p, vec2(0.), vec2(${f(lx - round)}, ${f(ly - round)})) - ${f(round)});
c = (uFlood > .95 ? ${lin(0x717b55, 1.25)} : ${lin(0x8a9b8e, 1.25)}) * (.9 + .16 * mottle + .12 * (fbm(p * .8) - .5)) * mix(1., grain, .5);
float mat = 0.;
${mats.map(([x0, x1, y0, y1]) => `mat = max(mat, inside(box(p, vec2(${f((x0 + x1) / 2)}, ${f((y0 + y1) / 2)}), vec2(${f((x1 - x0) / 2)}, ${f((y1 - y0) / 2)}))));`).join('\n')}
c = mix(c, ${lin(0x2f6c45)} * (.9 + .15 * mottle), mat * (1. - lawn));
c *= 1. - .25 * smoothstep(-1.5, 0., o) * (1. - lawn);
spread = mix(1., .55, smoothstep(4., 9., max(q.x - 52.5, q.y - 34.)));`
}
