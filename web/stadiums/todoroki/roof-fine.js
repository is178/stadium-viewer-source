import { lines, place } from './geometry.js'
import { facets, mix, pairs } from './pen.js'
import { letters, posts as uprights, rail } from './rails.js'
import { bays, beams, boards, edge, flat, hoop, hung, lamps, lean, main, main3, over, posts, reach, sag, sides, towerAt, towerRows, towers, under } from './roof.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const R = { membrane: 90, clamp: 91, bowlSteel: 92, ceiling: 93, skylight: 94, metal: 95, blue: 96, shell: 97, stiff: 98, steel: 99, lamp: 100, mouth: 101, louver: 102, glow: 103, hoop: 104, flag: 105, hung: 106, post: 107, rim: 108, purlin: 109 }
const lit = hex => albedo(hex), dim = hex => albedo(hex, 0.6), white = lit(0xe6e8e8), cream = dim(0x8f8875), pale = dim(0xb9b3a2), dark = 0x1c1f22, grey = dim(0xb4bcbc)
const { plain } = KIND

export const looks = {
  bowlmembrane: [lit(0xdedacd), R.membrane], membraneclamp: [dim(0x746b5c), R.clamp], bowlarch: [white, R.hoop], bowltippipe: [white, R.bowlSteel], bowlbeam: [cream, R.bowlSteel],
  bowlpostfront: [lit(0xddd8c9), R.post], bowlpostrear: [lit(0xcfc8b8), R.post], bowlreargirder: [dim(0x8c8470), R.stiff],
  lighttower: [lit(0xd9a447), R.metal], towerhead: [lit(0x8b9094), R.metal], northvision: [dim(0x6b675e), plain], southvision: [lit(0x35373a), plain], clockpanel: [lit(0x35383b), plain], visiongroove: [dim(0x4a4740), plain], visionslot: [0x14150f, plain], visionads: [lit(0x8d9aa8), plain],
  mainroofhigh: [lit(0xb9c1bf), R.metal], mainroofsouth: [lit(0xb9c1bf), R.metal], mainroofnorth: [lit(0xb9c1bf), R.metal], mainfrontbeam: [dim(0x8d9791), R.stiff], mainmouth: [dim(0x3a4144), R.mouth], mainlouver: [dim(0x929b94), R.louver],
  mainskylight: [lit(0xb9defa), R.skylight], mainceiling: [dim(0x3c444a), R.ceiling], mainpurlin: [dim(0x3e4d53), R.purlin], mainbeam: [dim(0x777b7c), R.steel], maincolumn: [dim(0x9aa19b), R.post], mainshoe: [0x14181d, plain],
  mainheadgirder: [dim(0x5d696a), R.stiff], bluepanel: [dim(0x18445f), R.blue], mainendedge: [lit(0xb2b6b4), R.rim], mainendpanel: [lit(0xa9b2b2), R.shell], steppost: [lit(0x9aa3a2), R.metal]
}

const bowl = (w, s, z) => flat(place(lines.bowl, w, s, z)), stand = (w, s, z) => flat(place(lines.main, w, s, z))
const plus = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), minus = (a, b) => a.map((v, i) => v - b[i]), unit = v => { const l = Math.hypot(...v); return v.map(x => x / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const between = (a, b, k) => a.map((v, i) => mix(v, b[i], k))
const axes = (at, w, s) => { const o = at(w, s, 0); return [unit(minus(at(w + 0.05, s, 0), o)), unit(minus(at(w, s + 0.05, 0), o))] }
const chest = (mesh, at, w, s, z, [wide, deep, tall], colour, kind) => { const [x, y] = axes(at, w, s); mesh.box(at(w, s, z), x.map(v => v * wide / 2), y.map(v => v * deep / 2), [0, 0, tall / 2], colour, kind) }
const disc = (mesh, o, x, y, r, colour, kind, n = 8) => {
  const p = Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * (i + 0.5) / n; return [Math.cos(a), Math.sin(a)] }), at = i => plus(plus(o, x, r * p[i % n][0]), y, r * p[i % n][1]), uv = i => p[i % n]
  for (let i = 1; i < n - 1; i += 2) mesh.quad(at(0), at(i), at(i + 1), at(Math.min(i + 2, n)), colour, kind, [0, i, i + 1, Math.min(i + 2, n)].flatMap(uv))
}

const { tip, pipes, truss, column, arch, lamp } = sides, beamed = dim(0x8f856f)
const run = (mesh, s, z, r, colour, kind, from = posts[0], to = posts.at(-1)) => { for (const [a, b] of pairs([from, ...posts.filter(w => w > from + 0.1 && w < to - 0.1), to])) mesh.tube(bowl(a, s, z), bowl(b, s, z), r, colour, kind, 5) }

function lampsOf(mesh, rows, r = main.lamps.r) {
  for (const { at, aim } of lamps.filter(lamp => rows.some(row => lamp.row.startsWith(row)))) {
    const way = unit(minus(aim, at)), x = unit(cross(way, [0, 0, 1])), y = cross(x, way), back = plus(at, way, -0.26)
    mesh.tube(back, at, r, dim(0x6d7376), R.metal, 6); disc(mesh, back, x, y, r, dim(0x5f6568), R.metal, 6); disc(mesh, plus(at, way, 0.01), x, y, r * 0.94, lit(0xc9ced0), R.lamp, r < 0.29 ? 8 : 6)
    mesh.beam(plus(back, [0, 0, 1], -r), plus(back, [0, 0, 1], -r - 0.22), 0.07, dark, R.metal)
  }
}

const { rail: bar, frames, rods, s: rowS } = main.lamps, ironwork = lit(0x4a4f55)
const crest = (key, from, to) => (key === 'high' ? [from, ...[80.7, 120.8].filter(w => w > from && w < to), to] : [...new Set([...facets('main', from, to), ...main.value.edge_w_s_z.map(([w]) => w).filter(w => key === 'south' && w > from && w < to)])].sort((a, b) => a - b)).map(w => main3(key, w, rowS, edge(key, w)))
const highX = x => x + 80.69, highFrom = main.members.high_from, highTo = highX(bar.high_to_x)
function fence(mesh, points, [low, middle, top], gap) {
  for (const h of [low, middle, top]) rail(mesh, points, h, 0.07, ironwork)
  uprights(mesh, points, gap, [0, top + 0.14], 0.07, ironwork)
}
const wingEnds = { south: [frames.south[0][1], reach.south[1]], north: [reach.north[0], frames.north[0][0]] }

function cage(mesh, o, x, y, z, cells, colour, t = 0.08) {
  const at = (i, j, k) => plus(plus(plus(o, x, i - 0.5), y, j - 0.5), z, k), line = (p, q) => mesh.beam(p, q, t, colour, R.hung)
  for (const j of [0, 1]) { for (const k of [0, 0.5, 1]) line(at(0, j, k), at(1, j, k)); for (let i = 0; i <= cells; i++) line(at(i / cells, j, 0), at(i / cells, j, 1)) }
  for (const i of [0, 1]) for (const k of [0, 0.5, 1]) line(at(i, 0, k), at(i, 1, k))
  mesh.quad(at(0, 0, 0), at(1, 0, 0), at(1, 1, 0), at(0, 1, 0), colour, R.hung)
}

const { clocks, timer } = boards.members, chalk = { north: dim(0x9b9680), south: lit(0xe8eaea) }
function dial(key, k) { const { y, z } = clocks[key], way = key === 'north' ? 1 : -1; return (u, v) => [boards[key].x - way * 0.22, y + way * u, z[k] + v] }
const stroke = (mesh, at, [u0, v0], [u1, v1], wide, colour) => { const l = Math.hypot(u1 - u0, v1 - v0), [a, b] = [-(v1 - v0) / l * wide / 2, (u1 - u0) / l * wide / 2]; mesh.quad(at(u0 - a, v0 - b), at(u1 - a, v1 - b), at(u1 + a, v1 + b), at(u0 + a, v0 + b), colour, R.glow, [0.35, 0, 0.35, 0, 0.35, 1, 0.35, 1]) }
const polar = (r, turn) => [r * Math.sin(2 * Math.PI * turn), r * Math.cos(2 * Math.PI * turn)]

export const pieces = {
  bowlpipe({ mesh }) { for (const [s, z] of pipes) run(mesh, s, z, 0.075, pale, R.bowlSteel) },
  bowlrod({ mesh }) {
    const stops = [[tip.s + 0.2, tip.pipe - 0.1], ...pipes]
    for (const [a, b] of bays) for (const [[s0, z0], [s1, z1]] of pairs(stops)) { mesh.beam(bowl(a, s0, z0), bowl(b, s1, z1), 0.022, cream, R.bowlSteel); mesh.beam(bowl(b, s0, z0), bowl(a, s1, z1), 0.022, cream, R.bowlSteel) }
  },
  bowltruss({ mesh }) {
    const { s, z, size, rail: [high, low], tube: [from, level, r] } = truss, line = (p, q, t, colour = beamed) => mesh.beam(p, q, t, colour, R.bowlSteel)
    for (const [a, b] of bays) {
      const m = (a + b) / 2, top = t => mix(high, low, 1 - Math.abs(2 * t - 1)), at = (t, h) => bowl(mix(a, b, t), s - 0.2, h)
      line(bowl(a, s, z), bowl(b, s, z), size)
      for (const [p, q] of [[0, 0.5], [0.5, 1]]) line(at(p, top(p)), at(q, top(q)), 0.05)
      for (const t of [0.1, 0.18, 0.26, 0.74, 0.82, 0.9]) line(at(t, z), at(t, top(t)), 0.05)
      for (const w of [a, b]) mesh.tube(bowl(m, from, level), bowl(w, arch.back, level), r, beamed, R.bowlSteel, 5)
    }
  },
  archlink({ mesh }) { for (const [a, b] of bays) for (const [i, [w, z]] of hoop(a, b, 14).entries()) if (i % 2 === 1) mesh.quad(bowl(w - 0.05, arch.s[0], z - 0.03), bowl(w + 0.05, arch.s[0], z - 0.03), bowl(w + 0.05, arch.s[1], z - 0.03), bowl(w - 0.05, arch.s[1], z - 0.03), white, R.bowlSteel) },
  archstrut({ mesh }) { for (const [a, b] of bays) { const m = (a + b) / 2; for (const side of [-1, 1]) mesh.beam(bowl(m, tip.s + 0.1, tip.pipe), bowl(m + side * arch.strut, arch.s[0] + 0.05, arch.top - arch.ring), 0.06, white, R.bowlSteel) } },
  bowlend({ mesh }) {
    for (const [w, way] of [[posts[0], -1], [posts.at(-1), 1]]) {
      const out = w + way * 0.8, end = bowl(out, tip.s, tip.pipe)
      mesh.tube(bowl(w, tip.s, tip.pipe), end, tip.pipe_r, white, R.bowlSteel, 6)
      for (const [s, z] of [[tip.s + 0.9, tip.top - 0.05], [tip.s + 0.9, tip.bottom - 0.05]]) mesh.beam(bowl(w, s, z), end, 0.07, white, R.bowlSteel)
      for (const [s, z] of pipes) mesh.tube(bowl(w, s, z), bowl(w + way * 0.35, s, z), 0.075, cream, R.bowlSteel, 5)
    }
  },
  bowlstiffener({ mesh }) { for (const w of posts) for (const [s] of [...pipes, [column.s], [24.4]]) mesh.quad(bowl(w - 0.11, s, under(s)), bowl(w + 0.11, s, under(s)), bowl(w + 0.11, s, over(s)), bowl(w - 0.11, s, over(s)), cream, R.bowlSteel) },
  postlamp({ mesh }) {
    const { s, dw, z, size: [wide, deep, tall] } = lamp, green = dim(0x2f6f5e), back = s + deep / 2
    for (const post of posts) {
      const at = (i, front, k) => bowl(post + dw + i * wide / 2, front ? back - deep * (k ? 1 : 0.55) : back, z + (k - 0.5) * tall), side = (list, colour) => mesh.quad(...list.map(p => at(...p)), colour, R.hung)
      side([[-1, 1, 0], [1, 1, 0], [1, 1, 1], [-1, 1, 1]], dim(0x9aa39f)); side([[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]], green); side([[-1, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 1, 0]], green)
      for (const i of [-1, 1]) side([[i, 0, 0], [i, 1, 0], [i, 1, 1], [i, 0, 1]], green)
    }
  },
  belllamp({ mesh }) {
    const { posts: list, s, z: [low, high], r } = hung.bells, orange = dim(0x9c5a34), n = 8
    for (const w of list.map(i => posts[i])) {
      const o = bowl(w, s, 0), at = (turn, k, z) => [o[0] + k * Math.cos(turn), o[1] + k * Math.sin(turn), z]
      for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map(j => 2 * Math.PI * j / n); mesh.quad(at(a, r, low), at(b, r, low), at(b, r * 0.9, high - 0.2), at(a, r * 0.9, high - 0.2), orange, R.hung); mesh.quad(at(a, r * 0.9, high - 0.2), at(b, r * 0.9, high - 0.2), at(b, r * 0.3, high), at(a, r * 0.3, high), orange, R.hung) }
      disc(mesh, at(0, 0, low + 0.04), [1, 0, 0], [0, 1, 0], r * 0.9, lit(0xe8e4d8), R.glow); mesh.beam(at(0, 0, high), at(0, 0, under(s) + 0.05), 0.05, dark, R.hung)
    }
  },
  hungdevice({ mesh }) { const { w: list, s, z } = hung.devices; for (const w of list) { for (const side of [-0.25, 0.25]) mesh.beam(bowl(w + side, s, under(s) + 0.1), bowl(w + side, s, z), 0.04, grey, R.hung); mesh.beam(bowl(w - 0.5, s, z), bowl(w + 0.6, s, z), 0.06, dim(0x9a9d9a), R.hung); chest(mesh, bowl, w + 0.55, s, z + 0.05, [0.35, 0.3, 0.35], dim(0x6d7270), R.hung); chest(mesh, bowl, w - 0.45, s, z - 0.05, [0.25, 0.25, 0.2], dim(0x9a9d9a), R.hung) } },
  screenspot({ mesh }) { const { w, s, z } = hung.screenspot; mesh.beam(bowl(w, s, pipes[1][1]), bowl(w, s, z), 0.04, grey, R.hung); chest(mesh, bowl, w, s, z - 0.1, [0.3, 0.45, 0.25], lit(0xe2e4e2), R.hung) },
  redpole({ mesh }) {
    const { w: list, s, r, tall, high, top } = hung.redpoles, red = lit(0xb06a62), ends = []
    for (const w of list) { const end = bowl(w, s, tall.includes(w) ? high : top); mesh.tube(bowl(w, s, 0), end, r, red, plain, 6); if (tall.includes(w)) { ends.push(end); mesh.tube(end, plus(end, [0, 0, 0.35]), r * 0.8, dark, plain, 6) } }
    for (const [a, b] of pairs(ends)) for (let i = 0; i < 6; i++) { const at = k => plus(between(a, b, k), [0, 0, -0.5 - 4 * 1.4 * k * (1 - k)]); mesh.beam(at(i / 6), at((i + 1) / 6), 0.02, dark, plain) }
  },
  roofflag({ mesh }) {
    const { w: list, s, z: [low, high], wide, pennant } = hung.flags, colours = [[0x8fb9dd, 0x26282d], [0xe9e9e4], [0xe6c02c], [0xb9343a]], n = 6
    list.forEach((w, k) => {
      const at = (t, z) => bowl(w + (t - 0.5) * wide, s + 0.09 * Math.sin(t * 7 + k * 2) * (high - z) / (high - low), z)
      for (let i = 0; i < n; i++) mesh.quad(at(i / n, low), at((i + 1) / n, low), at((i + 1) / n, high), at(i / n, high), lit(colours[k][Math.floor(i / n * colours[k].length)]), R.flag, [i / n, 0, (i + 1) / n, 0, (i + 1) / n, 1, i / n, 1])
      mesh.beam(at(-0.03, high), at(1.03, high), 0.05, grey, plain)
      for (const t of [0.05, 0.95]) mesh.beam(at(t, high), bowl(w + (t - 0.5) * wide, s, pipes[0][1]), 0.02, dark, plain)
    })
    const { w, z: [foot, top] } = pennant, tip = bowl(w + pennant.wide, s, (foot + top) / 2); mesh.quad(bowl(w, s, foot), tip, tip, bowl(w, s, top), lit(0xe9e9e4), R.flag, [0, 0, 1, 0.5, 1, 0.5, 0, 1]); mesh.beam(bowl(w, s, top), bowl(w, s, pipes[0][1]), 0.02, dark, plain)
  },
  towerlamps({ mesh }) { lampsOf(mesh, ['tower'], towers.head.lamp_r) },
  towerframe({ mesh }) {
    const { wide, tall, z } = towers.head, steel = lit(0x8b9094)
    for (const key of ['north', 'south']) {
      const at = towerAt(key), oval = (i, r = 1) => { const a = 2 * Math.PI * i / 28; return at(r * wide / 2 * Math.cos(a), 0.05, z + r * tall / 2 * Math.sin(a)) }
      for (let i = 0; i < 28; i++) mesh.beam(oval(i), oval(i + 1), 0.12, steel, R.metal)
      for (let u = -6; u <= 6; u += 2) { const h = tall / 2 * Math.sqrt(1 - (2 * u / wide) ** 2); mesh.beam(at(u, -0.25, z - h), at(u, -0.25, z + h), 0.12, steel, R.metal) }
      for (const { n, z: row } of towerRows) { const half = n * towers.head.pitch / 2; mesh.beam(at(-half, 0.45, row - 0.1), at(half, 0.45, row - 0.1), 0.05, steel, R.metal) }
      const low = z - tall / 2; for (const u of [-3, -1, 1, 3]) mesh.beam(at(u, 0, low + 0.3), at(u, 0, low - 0.8), 0.07, steel, R.metal); mesh.beam(at(-3, 0, low - 0.8), at(3, 0, low - 0.8), 0.08, steel, R.metal)
    }
  },
  towerrod({ mesh }) { for (const key of ['north', 'south']) { const at = towerAt(key), top = towers.head.z + towers.head.tall / 2; mesh.beam(at(0, 0, top), at(0, 0, top + towers.rod), 0.07, lit(0x8b9094), R.metal); for (const u of [-1.6, 1.6]) mesh.beam(at(u, 0, top - 0.1), at(u, 0, top + 0.35), 0.05, lit(0x8b9094), R.metal) } },
  visionclock({ mesh }) {
    for (const [key, { r }] of Object.entries(clocks)) {
      const at = dial(key, 0), c = chalk[key]; for (let i = 0; i < 12; i++) stroke(mesh, at, polar(r * 0.78, i / 12), polar(r, i / 12), 0.07, c)
      stroke(mesh, at, [0, 0], polar(r * 0.45, 0.53), 0.09, c); stroke(mesh, at, [0, 0], polar(r * 0.68, 0.0), 0.07, c)
    }
  },
  matchclock({ mesh }) {
    for (const [key, { r }] of Object.entries(clocks)) {
      const at = dial(key, 1), c = chalk[key], n = 18; for (let i = 0; i < n; i++) stroke(mesh, at, polar(r, 0.75 * i / n), polar(r, 0.75 * (i + 1) / n), 0.05, c)
      for (let i = 0; i <= 9; i++) stroke(mesh, at, polar(r * 0.84, 0.75 * i / 9), polar(r, 0.75 * i / 9), 0.05, c)
      for (const turn of [0, 0.75]) stroke(mesh, at, [0, 0], polar(r, turn), 0.05, c)
      if (key === 'south') letters(mesh, '45', [at(-0.82, 0.18), at(-0.2, 0.18), at(-0.2, 0.6), at(-0.82, 0.6)], looks.clockpanel[0])
    }
  },
  matchtime({ mesh }) {
    const { y: [from, to], z: [low, high] } = timer, high2 = high - low, step = Math.abs(to - from) / 3, wide = step * 0.62, amber = lit(0xf08a2c), at = (u, v) => [boards.south.x + 0.22, from - u, low + v]
    for (let i = 0; i < 3; i++) { const a = i * step + step * 0.19, b = a + wide; for (const [p, q] of [[[a, 0], [b, 0]], [[b, 0], [b, high2]], [[b, high2], [a, high2]], [[a, high2], [a, 0]]]) stroke(mesh, at, p, q, 0.07, amber) }
    stroke(mesh, at, [step - 0.03, 0.03], [step + 0.05, 0.03], 0.08, amber)
  },
  visionside({ mesh }) {
    const { box_x: [x0, x1], box_y: [y0, y1], box_z: [low, high] } = boards.south, green = dim(0x7d8a80), y = y0 - 0.02, shadow = dim(0x2a3432), rung = dim(0x56625e)
    for (let i = 0; i < 4; i++) { const z = mix(low, high, (i + 0.5) / 4), h = (high - low) / 4 - 0.12; mesh.quad([x1 - 0.45, y, z - h / 2], [x0, y, z - h / 2], [x0, y, z + h / 2], [x1 - 0.45, y, z + h / 2], green, plain) }
    for (const x of [x0 - 0.2, x0 - 1.2]) for (const v of [y0 + 0.2, y0 + 1.6]) mesh.beam([x, v, low - 1.2], [x, v, high], 0.07, grey, R.metal)
    for (let z = low; z < high; z += 1.6) { mesh.beam([x0 - 0.2, y0 + 0.2, z], [x0 - 1.2, y0 + 0.2, z], 0.06, grey, R.metal); mesh.beam([x0 - 0.2, y0 + 0.2, z], [x0 - 1.2, y0 + 0.2, Math.min(high, z + 1.6)], 0.05, grey, R.metal) }
    for (const [a, b, top] of [[x0, x0 - 1.1, high - 0.1], [x0 - 1.1, x0 - 1.9, high - 2.6]]) {
      const v = y1 - 0.25; mesh.quad([a, v, low - 0.6], [b, v, low - 0.6], [b, v, top], [a, v, top], shadow, plain); mesh.beam([b, v + 0.05, low - 0.6], [b, v + 0.05, top], 0.08, rung, R.metal)
      for (let z = low; z < top; z += 0.95) mesh.beam([a, v + 0.05, z], [b, v + 0.05, z], 0.06, rung, R.metal)
    }
  },
  mainbrace({ mesh }) {
    const colour = dim(0x848e90)
    for (const [key, list] of Object.entries(beams)) for (const [a, b] of pairs(list)) for (const [s0, s1] of key === 'high' ? [[4.8, 10.8], [10.8, 13.7]] : [[4.8, 10.8], [10.8, 16.8]]) {
      const at = (w, s) => main3(key, w, s, edge(key, w) - sag(s) - 0.36); mesh.tube(at(a, s0), at(b, s1), 0.055, colour, R.steel, 5); mesh.tube(at(b, s0), at(a, s1), 0.055, colour, R.steel, 5)
    }
  },
  mainvbrace({ mesh }) {
    const { braces, brace_foot_z: footZ } = main.members, colour = dim(0x99a19d)
    for (const [a, b, w, z] of braces) {
      for (const [foot, side] of [[a, 1], [b, -1]]) mesh.tube(stand(foot + side * 0.35, lean(footZ), footZ), stand(w - side * 0.35, lean(z), z), 0.19, colour, R.post, 8)
      chest(mesh, stand, w, lean(z) - 0.02, z + 0.12, [1.3, 0.34, 0.5], colour, R.post)
    }
  },
  roofrail({ mesh }) {
    fence(mesh, crest('high', highFrom, highTo), bar.high, bar.gap)
    for (const key of ['south', 'north']) fence(mesh, crest(key, ...wingEnds[key]), bar.wing, bar.gap)
  },
  highlamps({ mesh }) { lampsOf(mesh, ['high']) },
  winglamps({ mesh }) { lampsOf(mesh, ['wing']) },
  endlamps({ mesh }) { lampsOf(mesh, ['end']); const [[from], [high, middle]] = frames.north, o = stand(from - 0.35, rowS, (high + middle) / 2), way = axes(stand, from, rowS)[0], face = plus(o, way, -0.3), case_ = dim(0x5f5a52); mesh.tube(o, face, main.lamps.r, case_, R.metal, 8); disc(mesh, face, [0, 0, 1], cross(way, [0, 0, 1]), main.lamps.r, case_, R.metal) },
  endframe({ mesh }) {
    for (const [key, [[from, to], heights]] of Object.entries(frames)) {
      const line = z => facets('main', from, to).map(w => stand(w, rowS + 0.25, z)); for (const z of heights) rail(mesh, line(z), 0, 0.08, ironwork)
      const n = Math.round(to - from); for (let i = 0; i <= n; i++) { const w = mix(from, to, i / n); mesh.beam(stand(w, rowS + 0.25, edge(key, w) - 0.02), stand(w, rowS + 0.25, heights[0] + 0.1), 0.07, ironwork, KIND.steel) }
    }
  },
  roofrods({ mesh }) { for (const x of rods.high.x) mesh.beam([x, main.lamps.high.y - 0.1, 29.6], [x, main.lamps.high.y - 0.1, rods.high.top], 0.05, ironwork, KIND.steel); for (const w of rods.wing.w) mesh.beam(stand(w, rowS + 0.2, 26.6), stand(w, rowS + 0.2, rods.wing.top), 0.05, ironwork, KIND.steel) },
  roofboxes({ mesh }) { const { boxes, box_z: [low, high], high: { y } } = main.lamps; for (const [a, b] of boxes) mesh.box([(a + b) / 2, y + 0.05, (low + high) / 2], [(b - a) / 2, 0, 0], [0, 0.2, 0], [0, 0, (high - low) / 2], lit(0x7d776d), plain) },
  raildevice({ mesh }) { for (const [x, z] of main.lamps.devices) { const y = main.lamps.high.y; mesh.beam([x, y, z - 1], [x, y, z + 0.1], 0.06, ironwork, plain); mesh.box([x, y + 0.12, z + 0.05], [0.17, 0, 0], [0, 0.2, 0], [0, 0, 0.17], lit(0xc6cccc), plain); mesh.box([x, y + 0.05, z - 0.25], [0.09, 0, 0], [0, 0.1, 0], [0, 0, 0.12], lit(0x9aa0a0), plain) } },
  roofstair({ mesh }) {
    const { ladder, fence: { w: [from, to], z: [low, high] } } = main.step, pale = lit(0xc2cac8)
    for (const x of ladder.x) mesh.beam([x, ladder.y, ladder.z[0]], [x, ladder.y, ladder.z[1] + 1], 0.06, pale, R.metal); for (let z = ladder.z[0] + 0.2; z < ladder.z[1]; z += 0.35) mesh.beam([ladder.x[0], ladder.y, z], [ladder.x[1], ladder.y, z], 0.03, pale, R.metal)
    const line = [stand(from, 0.95, low), stand(to, 0.95, low)]; for (const h of [0.05, high - low]) rail(mesh, line, h, 0.06, pale); uprights(mesh, line, 0.35, [0, high - low], 0.05, pale)
  },
  stepplatform({ mesh }) {
    const { w: [w0, w1], s: [s0, s1], z } = main.step.platform, deck = [stand(w0, s0, z), stand(w1, s0, z), stand(w1, s1, z), stand(w0, s1, z)], low = deck.map(p => plus(p, [0, 0, -0.35]))
    mesh.quad(...deck, 0x14181d, plain); mesh.quad(...low, 0x14181d, plain); for (const [a, b] of [[0, 1], [1, 2], [3, 0]]) mesh.quad(low[a], low[b], deck[b], deck[a], 0x14181d, plain)
    rail(mesh, [deck[3], deck[0], deck[1], deck[2]], 1.1, 0.06, ironwork); rail(mesh, [deck[3], deck[0], deck[1], deck[2]], 0.55, 0.04, ironwork); uprights(mesh, [deck[0], deck[1]], 1, [0, 1.1], 0.05, ironwork)
  },
  stepdevice({ mesh }) { const [x, y, z] = main.step.device; mesh.box([x, y, z], [0.2, 0, 0], [0, 0.18, 0], [0, 0, 0.14], lit(0xe6e8e6), plain); mesh.beam([x + 0.25, y - 0.1, z - 0.25], [x, y, z], 0.06, lit(0xe6e8e6), plain) },
  highpods({ mesh }) {
    const [y0, y1] = main.pods.high_y, y = (y0 + y1) / 2, long = y1 - y0
    for (const [x, low, high] of main.pods.high) {
      for (const side of [-1, 1]) { cage(mesh, [x + side * 0.72, y, low], [0.55, 0, 0], [0, long, 0], [0, 0, high - low], 1, grey); for (const v of [y0 + 0.2, y1 - 0.2]) mesh.beam([x + side * 0.72, v, high], [x + side * 0.72, v, high + 0.4], 0.08, grey, R.hung) }
      mesh.box([x, y1 - 0.6, mix(low, high, 0.45)], [0.32, 0, 0], [0, 0.5, 0], [0, 0, (high - low) * 0.4], dark, R.hung)
    }
  },
  wingpods({ mesh }) {
    const { inner, end, s } = main.pods
    for (const [w, low, high] of end) {
      const [x, y] = axes(stand, w, s), top = edge(w > 80 ? 'north' : 'south', w) - sag(s), mid = mix(low, high, 0.5), o = stand(w, s, low); cage(mesh, o, x.map(v => v * 1.65), y.map(v => v * 1.1), [0, 0, mid - low], 3, grey)
      for (const i of [-0.8, 0.8]) for (const j of [-0.5, 0.5]) mesh.beam(plus(plus(plus(o, x, i), y, j), [0, 0, mid - low]), plus(plus([o[0], o[1], top], x, i), y, j), 0.07, grey, R.hung)
      mesh.box(plus(plus(o, x, 0.25), [0, 0, (mid - low) * 0.45]), x.map(v => v * 0.45), y.map(v => v * 0.35), [0, 0, (mid - low) * 0.3], dim(0x5c5f5e), R.hung)
    }
    for (const [w, low, high] of inner) {
      const side = w > 80 ? 1 : -1, [x, y] = axes(stand, w, s), top = edge(side > 0 ? 'north' : 'south', w) - sag(s), tall = (high - low) / 2, at = (i, j, z) => plus(plus(stand(w, s, z), x, i * side), y, j)
      for (const [i, base, wide] of [[-0.25, low, 2.1], [0.4, low + tall, 1.85]]) { cage(mesh, at(i, 0, base), x.map(v => v * wide), y.map(v => v * 1.1), [0, 0, tall], 3, grey); for (const u of [-0.8, 0.8]) mesh.beam(at(i + u, 0, base + tall), at(i + u, 0, top), 0.07, grey, R.hung) }
      for (const j of [-0.55, 0.55]) mesh.beam(at(-0.5, j, high), at(-1.25, j, low + tall), 0.07, grey, R.hung)
      mesh.box(at(-0.2, 0.2, low + tall * 0.5), x.map(v => v * 0.35), y.map(v => v * 0.35), [0, 0, tall * 0.35], dark, R.hung)
    }
  },
  northtubes({ mesh }) { const { x: [x0, x1], y } = main.pods.tubes; for (const [a, b] of y) { const z = 28.35; mesh.box([(x0 + x1) / 2, (a + b) / 2, z], [(x1 - x0) / 4, 0, 0], [0, (a - b) / 2, 0], [0, 0, 0.06], lit(0xeef0ee), R.glow) } }
}

const night = 'uFlood > .5', sun = 'uSunCol.r > 0.'
const within = `at = vec3(mix(vP.xy, vec2(0., -70.), .25), vP.z)`
const below = `at.z = min(at.z, mains(vP.xy) ? mainLid(mainW(vP.xy), mainS(vP.xy)) - 1.1 : sideLid(sideS(vP.xy)) - .8)`
export const kinds = `if (kind == ${R.membrane}) {
  bool dome = u.x < 1.5; float seam = dome ? band(fract(u.x * 4.) - .5, .05) : 0., deep = dome ? 1. - .4 * smoothstep(.0, .75, u.y) : mix(.5, .36, smoothstep(12., 27., sideS(vP.xy)));
  float cloth = (.94 + .12 * fbm(vP.xy * .35)) * (1. - .3 * seam); c *= 1. - .15 * seam;
  if (${night}) { float glow = poleGlow(vP.xy); c *= vec3(.8, .87, .98) * mix(.27, 1.05, glow) * (1. + 3.4 * smoothstep(50., 24., poleFar(vP.xy))); add = c * vec3(1., .96, .88) * mix(-.02, .2, deep) * cloth; } else add = (${sun} ? vec3(.21, .18, .145) : uSky * vec3(.27, .245, .21)) * deep * cloth;
  if (${sun}) { shade = .42; sunny = .8; }
}
else if (kind == ${R.clamp}) { sunny = 0.; float close = smoothstep(90., 40., far), dots = smoothstep(.28, .15, abs(fract(u.x / .5) - .5)) * smoothstep(.2, .5, u.y) * smoothstep(1., .7, u.y); c = mix(c, c * 1.5, dots * close); if (${night}) add = c * .15; }
else if (kind == ${R.bowlSteel}) { sunny = sideS(vP.xy) > TIP + .6 ? 0. : .5; c *= (.84 + .28 * fbm(vP.xy * .8 + vP.z)) * mix(1.15, .8, smoothstep(-.6, .6, n.z)); if (${night}) { c *= vec3(.62, .65, .7) * mix(.3, 1.1, poleGlow(vP.xy)); add = c * vec3(.05, .048, .044); } else if (${sun}) { if (sunny < .1) c *= vec3(.8, .68, .56); add = c * vec3(.12, .08, .04); } }
else if (kind == ${R.hoop}) { sunny = .9; c *= .9 + .1 * band(fract(u.x * 7.) - .5, .3); if (${night}) { c *= mix(.4, 1., poleGlow(vP.xy)); add = c * vec3(.1, .097, .09); } }
else if (kind == ${R.ceiling}) { sunny = 0.; ${within}; at.z += 6.; c *= ${night} ? vec3(.62, .54, .42) : ${sun} ? vec3(1.2, 1.28, 1.2) : vec3(.62); float close = smoothstep(140., 50., far), rib = band(fract(u.x / .6) - .5, .28); c *= 1. + (.3 * rib - .12) * close; if (${night}) add = c * .25 * (1. - .5 * u.y); }
else if (kind == ${R.skylight}) { sunny = 0.; float rib = band(fract(u.x / .64) - .5, .3), steep = smoothstep(.1, .4, normalize(vP - uEye).z); add = (${night} ? vec3(.012, .013, .012) : uSky * vec3(.34, .5, .56) + (${sun} ? vec3(.1, .13, .1) : vec3(0.))) * mix(vec3(1.), vec3(.42, .5, .42), rib) * mix(.12, 1., steep); c *= ${night} ? vec3(.03, .025, .015) : vec3(.5); }
else if (kind == ${R.metal}) { sunny = .9; c *= .94 + .1 * fbm(vP.xy * .5 + vP.z * .7); if (${night}) { c = mix(c, vec3(dot(c, vec3(.3, .5, .2))), .9) * vec3(1.15, 1., 1.05); if (!mains(vP.xy)) c *= mix(.3, .62, smoothstep(20., 42., vP.z)); add = c * (n.z < .3 ? .22 : .08); } }
else if (kind == ${R.blue}) { sunny = 0.; ${within}; at.z += 8.; float close = smoothstep(180., 60., far); c *= (.9 + .16 * fbm(vec2(u.x * .35, u.y * 3.))) * (1. - .3 * band(fract(u.x / 2.5) - .5, .02) * close) * (1. - .1 * band(fract(u.y * 9.) - .5, .08) * close) * mix(1.05, .85, u.y); if (${night}) { c *= vec3(2.7, 2.05, 1.65) * (.8 + .5 * fbm(vec2(u.x * .16, u.y * 1.6))); add = c * vec3(.16, .17, .17) * (1.2 - .7 * u.y); } }
else if (kind == ${R.shell}) { sunny = .9; ${within}; at.z = 15.; float close = smoothstep(200., 70., far), x = dot(vP.xy, vec2(.77, -.63)); c *= (.95 + .08 * fbm(vec2(x * .4, vP.z * .3))) * (1. - .12 * band(fract(x / .5) - .5, .1) * close); add = ${night} ? c * .15 : c * uSky * .7; }
else if (kind == ${R.stiff}) { sunny = 0.; float web = step(-.5, n.z); c *= mix(.3, (.86 + .24 * fbm(vec2(u.x * .6, vP.z * 2.))) * (1. + .3 * band(fract(u.x / 1.3) - .5, .035)) * (1. - .3 * band(fract(u.x / 1.3) - .54, .03)) * (1. + .25 * smoothstep(.12, .06, min(u.y, 1. - u.y))), web); if (!mains(vP.xy)) c *= ${night} ? vec3(.27, .31, .36) : ${sun} ? vec3(.37, .32, .25) : vec3(.62, .6, .55); if (${night}) { add = c * vec3(.1, .092, .078); } }
else if (kind == ${R.rim}) { sunny = .9; ${within}; at.z = 15.; if (${night}) c *= .3; }
else if (kind == ${R.steel} || kind == ${R.purlin}) { sunny = 0.; ${within}; at.z += 6.; bool thin = kind == ${R.purlin}; c *= ${night} ? vec3(.62, .56, .46) : ${sun} ? vec3(1.1, 1.1, .98) : vec3(.95, 1.02, 1.) * (thin ? .46 : 1.); c *= (.92 + .14 * fbm(vP.xy * .6 + vP.z)) * mix(1.12, .85, smoothstep(-.6, .6, n.z)); if (${night}) add = c * .22; else if (${sun} && !thin) add = c * vec3(.08, .06, .02); }
else if (kind == ${R.lamp}) { float r = length(u), on = step(.05, uFlood); c = mix(c * .35, c, smoothstep(.98, .86, r)) * (.75 + .35 * smoothstep(.9, .1, r)); if (on > .5) add = vec3(4.6, 4.6, 4.4) * smoothstep(1., .8, r) * min(1., uFlood * 3.); }
else if (kind == ${R.mouth}) { sunny = 0.; float close = smoothstep(120., 50., far); c *= mix(1., .55 + .9 * band(fract(u.x / .6) - .5, .3), close); }
else if (kind == ${R.louver}) {
  sunny = 0.; float row = u.y > .44 ? 1. : 0., post = band(fract(u.x / 1.2 + .2 * row) - .5, .13), hole = mix(step(u.y, .24) * smoothstep(12.5, 11., u.x), smoothstep(.62, .66, u.y) * smoothstep(.92, .88, u.y) * smoothstep(31., 27., u.x), row);
  add = (${night} ? c * .1 : uSky * vec3(.13, .155, .14) + (${sun} ? vec3(.12, .12, .1) : vec3(0.))) * hole * (1. - post); c *= mix(.8, .35, hole);
}
else if (kind == ${R.glow}) { float level = abs(u.x) < .36 && abs(u.x) > .34 ? .35 : 1.; if (level < .5) add = c * (${night} ? .9 : .25); else if (${night}) add = vec3(1.5, 1.35, 1.05); }
else if (kind == ${R.hung}) { sunny = 0.; if (${night}) { if (!mains(vP.xy)) c *= .45; add = c * .15; } }
else if (kind == ${R.post}) { ${below}; sunny = .9; c *= .88 + .2 * fbm(vec2(vP.x + vP.y, vP.z * .5) * 1.3); if (${night}) { if (!mains(vP.xy)) c *= vec3(.92, 1., 1.08) * mix(.5, 1., poleGlow(vP.xy)); add = c * .06 * vec3(1., .97, .86); } else if (${sun} && !mains(vP.xy)) add = c * vec3(.24, .18, .09); }
else if (kind == ${R.flag}) { sunny = .5; c *= .9 + .14 * sin(u.x * 14. + u.y * 2.); if (${night}) c *= vec3(.62, .8, .8); add = c * (${night} ? vec3(.06) : uSky * .25); }`
export const head = `float poleFar(vec2 p) { return min(${Object.values(towers.at).map(([x, y]) => `distance(p, vec2(${x.toFixed(2)}, ${y.toFixed(2)}))`).join(', ')}); }
float poleGlow(vec2 p) { float d = poleFar(p); return max(exp(-d * d / 2600.), .6 * smoothstep(60., 95., abs(p.x))); }`
