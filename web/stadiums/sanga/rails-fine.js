import { blocks, decks, d, stadium, toDeck, toPitch } from './geometry.js'
import { away, hang, home } from './fabric.js'
import { mix, pairs, point } from './pen.js'
import { R, balconyBacks, balconyFronts, balconyMids, benchFronts, cameras, folds, gates, landings, light, lowerBacks, lowerFronts, lowerHoops, mouths, pitchStairs, platformRails, premium, premiumEnds, press, row14, row3, row6, screenRails, skybox, slopes, stepSigns, tunnel, upperBacks, upperFront, upperHoops, wheels } from './rails.js'
import { EXTRA, letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { along } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const hex = text => parseInt(text.slice(1), 16), { bar: B } = R, zinc = hex(B.colour), paper = hex(R.colours.w)
const up = ([x, y, z], h) => [x, y, z + h], lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t)), less = (p, q) => p.map((v, i) => v - q[i]), far = (p, q) => Math.hypot(...less(p, q)), unit = v => { const l = Math.hypot(...v); return v.map(c => c / l) }

function rod(mesh, points, thick = B.cap, { bend = B.bend, parts = 2, colour = zinc, round = [1, 1] } = {}) {
  const line = points.filter((p, i) => !i || far(p, points[i - 1]) > 1e-3), bent = [{ p: line[0] }]
  for (let i = 1; i < line.length - 1; i++) {
    const [a, b, c] = line.slice(i - 1, i + 2), size = Math.min(bend, far(a, b) * 0.45, far(b, c) * 0.45), [from, to] = [a, c].map(e => lerp(b, e, size / far(b, e)))
    for (let k = 0; k <= parts; k++) { const t = k / parts; bent.push({ p: from.map((v, j) => v * (1 - t) ** 2 + 2 * b[j] * t * (1 - t) + to[j] * t * t), way: unit(from.map((v, j) => (b[j] - v) * (1 - t) + (to[j] - b[j]) * t)) }) }
  }
  bent.push({ p: line.at(-1) })
  for (const [i, [a, b]] of pairs(bent).entries()) { const own = unit(less(b.p, a.p)); mesh.pipes.add(a.p, b.p, thick / 2, colour, { ways: [a.way ?? own, b.way ?? own], round: [i ? 0 : round[0], i < bent.length - 2 ? 0 : round[1]] }) }
}
function plate(mesh, foot, head, [x, y], { deep, wide } = B.post, colour = zinc) {
  const at = (e, a, b) => [e[0] + x * a * wide / 2 - y * b * deep / 2, e[1] + y * a * wide / 2 + x * b * deep / 2, e[2]]
  for (const [[a, b], [c, e]] of pairs([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]])) mesh.quad(at(foot, a, b), at(foot, c, e), at(head, c, e), at(head, a, b), colour, KIND.steel)
}
const heading = (p, q) => unit([q[0] - p[0], q[1] - p[1]])
function fence(mesh, path, { bars = [[B.over, B.cap]], gap = 1.05, foot = B.foot, edge = 0.04, bend = 0, post, stands = () => true } = {}) {
  const top = bars[0][0]; for (const [h, thick] of bars) rod(mesh, path.map(p => up(p, h)), thick, { bend: bend || B.bend })
  for (const [i, [a, b]] of pairs(path).entries()) if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.3) for (const [k, p] of along([a, b], gap, edge).entries()) if (stands(i, !k, far(p, b) < edge * 1.5)) plate(mesh, up(p, foot), up(p, top), heading(a, b), post)
}
const two = [[B.over, B.cap], [B.mid, B.thin]]

function hoop(mesh, { deck, u, s: [front, back], floor, top }) {
  const at = (s, z) => point(deck, u, s, z), { hoop: thick, thin } = B, low = top - R.hoops.low
  rod(mesh, [at(front, floor), at(front, top), at(back, top), at(back, floor + (top - floor) * 0.25)], thick, { bend: R.hoops.bend, parts: 3, round: [0, 0] }); mesh.pipes.add(at(front, low), at(back, low), thin / 2 * 0.8, zinc, { round: [0, 0] })
}
function gate(mesh, { deck, u, s, z }) {
  const { over, wide, thick } = R.upper_gate, at = (a, h) => point(deck, u + a, s, z + h), h = wide / 2
  for (const [p, q] of [[at(-h, B.over), at(-h, over)], [at(h, B.over), at(h, over)], [at(-h - thick / 2, over), at(h + thick / 2, over)]]) mesh.beam(p, q, thick, zinc, KIND.steel)
}
function frame(mesh, { frame: feet }) {
  const { over_frame: over, post } = R.landing, [p, q] = [feet[0], feet.at(-1)].map(e => up(e, over))
  for (const e of feet) plate(mesh, up(e, -0.3), up(e, over), heading(p, q), post)
  mesh.beam(p, q, post.deep, zinc, KIND.steel, post.wide)
}
const sloping = (mesh, { path, closed }) => fence(mesh, path, { bars: [[R.landing.over, B.cap], [R.landing.mid, B.thin]], gap: 0.72, foot: -0.12, stands: (i, first, last) => i ? i === path.length - 2 && !first : closed || !last })

function mouthRail(mesh, { path }) {
  const { over, wing } = R.mouth, [a, b, c, e] = path; rod(mesh, path.map(p => up(p, over)))
  for (const [p, q] of [[a, b], [e, c]]) for (let i = 0; i < wing; i++) { const at = lerp(p, q, mix(0.03, 0.97, i / (wing - 1))); plate(mesh, up(at, -0.05), up(at, over), heading(p, q)) }
}
function platformRail(mesh, { path, free }) {
  const { over, mid, gap, turn, post } = R.platform, foot = -0.15, front = free[0] ? 1 : 0
  fence(mesh, path, { bars: [[over, B.cap], [mid, B.thin]], gap, foot, stands: (i, first, last) => i === front && !(first && !free[0] || last && !free[1]) })
  for (const [end, corner] of [free[0] && path.slice(0, 2), free[1] && path.slice(-2).reverse()].filter(Boolean)) {
    const at = lerp(corner, end, post / turn); plate(mesh, up(at, foot), up(at, over), heading(corner, end)); mesh.pipes.add(up(end, mid), up(end, over), B.thin / 2, zinc)
  }
}
function wheelRail(mesh, { path }) { const { over, mid, low, gap } = R.wheel; fence(mesh, path, { bars: [[over, B.cap], [mid, B.thin], [low, B.thin]], gap, foot: 0 }) }

function backRail(mesh, { deck, us, s, z }) { const { over, mid, gap } = R.balcony_back; fence(mesh, us.map(u => point(deck, u, s, z)), { bars: [[over, B.cap], [mid, B.thin]], gap, foot: 0 }) }
function midRail(mesh, { path, wall }) { const { over, mid, gap, panel } = R.balcony_mid; fence(mesh, path, { bars: [[over, B.cap], [mid, B.thin]].slice(0, wall ? 1 : 2), gap: wall ? panel : gap, foot: 0 }) }
function slopeRail(mesh, { b: { deck }, way, path }) {
  const { over, gap, post, side } = R.slope, zero = toPitch(deck, 0, 0), one = toPitch(deck, way * side, 0), off = [one.x - zero.x, one.y - zero.y]; rod(mesh, path.map(p => up(p, over)))
  for (const [x, y, z] of along([path[0], path[1]], gap, 0.1)) plate(mesh, [x + off[0], y + off[1], z - post], [x + off[0], y + off[1], z + over], heading(path[0], path[1]))
}
function sideRail(mesh, { b, way, path: [[x, y]] }) {
  const { reach, over } = R.side, { deck } = b, { u, s } = toDeck(deck, { x, y }), z = b.lines.get(9).floor, [p, q] = [0.1, -reach].map(t => point(deck, u + way * t, s, z))
  rod(mesh, [up(p, over), up(q, over)], B.thin); plate(mesh, q, up(q, over), heading(p, q))
}
function flat(mesh, [p, q], foot, gap = R.premium.gap) {
  const { wide, thick, colour, post } = R.premium; mesh.beam(up(p, -thick / 2), up(q, -thick / 2), wide, hex(colour), KIND.steel, thick)
  for (const e of along([p, q], gap, 0.3)) plate(mesh, [e[0], e[1], foot], up(e, -thick), heading(p, q), { deep: 0.015, wide: 0.1 }, hex(post))
}
function numbered(mesh, { deck, us: [from, to], s, z }, code, rows) {
  const { over, board: [wide, high] } = R.row14, top = z + over - 0.05, foot = top - high, [a, b] = [to - 0.06 - wide, to - 0.06]
  fence(mesh, [from + 0.03, to - 0.03].map(u => point(deck, u, s, z)), { bars: [[over, B.cap], [over - 0.06 - high, B.thin]], gap: 1.5, foot: 0 })
  const sheet = (u0, u1, off, z0, z1, text) => { const face = [point(deck, u1, s + off, z0), point(deck, u0, s + off, z0), point(deck, u0, s + off, z1), point(deck, u1, s + off, z1)]; text ? letters(mesh, text, face, paper, { dark: true }) : mesh.quad(...face, paper, KIND.plain) }
  sheet(a, b, 0.012, foot, top); sheet(a, b, -0.012, foot, top); sheet(b - 0.42, b - 0.2, 0.016, foot + 0.05, top - 0.05, code.slice(1)); sheet(a + 0.06, a + 0.4, 0.016, foot + 0.09, top - 0.09, rows)
}

function riserSign(mesh, { deck, u, way, s, top, rise, code, rows }) {
  const { ground, code: big, rows: small, ends: [near, wall] } = R.step_sign, left = way > 0 ? s - near : s - wall, at = (t, z) => point(deck, u, left + way * t, z)
  for (const [text, [from, wide, high, low]] of [[code, big], [rows, small]]) { const z = top - rise + low; letters(mesh, text, [at(from, z), at(from + wide, z), at(from + wide, z + high), at(from, z + high)], hex(ground), { dark: true }) }
}

function cups(mesh) {
  const { radius, high, below, out, colour } = R.cup, sides = 6, black = hex(colour), tops = { balcony: R.cup.balcony, lower: d.front_wall_top_inside, upper: d.upper_front_top }
  for (const b of blocks) if (b.lines.has(1)) {
    const { at, runs } = b.lines.get(1), top = tops[b.tier === 2 ? 'upper' : b.rows.at(-1) === 5 ? 'balcony' : 'lower'] - below + high / 2
    for (const { right, count, pitch } of runs) for (let i = 0; i < count; i++) {
      const [x, y, z] = point(b.deck, right + i * pitch, at - 0.7 + out, top); mesh.pipes.add([x, y, z - high], [x, y, z], radius, black, { round: [0, 0] })
      const ring = Array.from({ length: sides }, (_, k) => [x + radius * Math.cos(k * Math.PI / 3), y + radius * Math.sin(k * Math.PI / 3), z]); mesh.quad(ring[0], ring[1], ring[2], ring[3], 0x0b0c0e, KIND.plain); mesh.quad(ring[3], ring[4], ring[5], ring[0], 0x0b0c0e, KIND.plain)
    }
  }
}
const turned = ([x, y], way, half) => { const r = way * Math.PI / 180, side = [-Math.sin(r) * half, Math.cos(r) * half]; return [[x - side[0], y - side[1]], [x + side[0], y + side[1]]] }
const upright = (mesh, [p, q], z0, z1, colour, kind, uv) => mesh.quad([...p, z0], [...q, z0], [...q, z1], [...p, z1], colour, kind, uv)

const AD = 130, SIGN = 131
const paperKind = name => {
  if (name === 'step_landing_panel') return KIND.steel
  if (name === 'wall_back_rear_sign') return SIGN
  return /^board_|^wall_(upper|front|balcony)_boards$/.test(name) ? AD : KIND.plain
}
export const looks = Object.fromEntries(Object.entries(light).map(([name, colour]) => [name, [albedo(colour, 1.1), paperKind(name)]]))
export const pieces = {
  pitch_banners_front({ mesh }) {
    const colours = { home, away, plum: 0x3d2048, charcoal: 0x27242e, ivory: 0xd8d3c9, wine: 0x942f60 }
    for (const deck of [decks.north, decks.south]) {
      const { at, floor } = deck.rows.get(1), s = at - R.front.before, top = floor + B.over
      const over = { drop: top - d.front_wall_top - .05, depth: s - d.front_wall_side + R.boards.out + .08 }
      for (const [i, [a, b, bottom, colour, lower]] of stadium.shell.banners[deck.name].entries()) {
        hang(mesh, point(deck, b, s, top), point(deck, a, s, top), top - bottom, colours[colour], { over, lower: colours[lower], word: (i * 3 + (deck === decks.north ? 1 : 4)) % 8 })
      }
    }
  },
  rail_front_lower({ mesh }) { for (const path of [...lowerFronts, ...benchFronts]) fence(mesh, path, { gap: R.front.gap.lower }) },
  rail_front_upper({ mesh }) { fence(mesh, upperFront, { gap: R.front.gap.upper }) },
  rail_front_upper_gate({ mesh }) { for (const g of gates) gate(mesh, g) },
  rail_front_balcony({ mesh }) { for (const path of balconyFronts) fence(mesh, path, { gap: R.front.gap.balcony }) },
  rail_pitch_stair({ mesh }) { for (const path of pitchStairs) { rod(mesh, [path[0], up(path[0], R.pitch_stair.bars[0]), up(path[1], R.pitch_stair.bars[0]), path[1]], B.cap); mesh.pipes.add(up(path[0], R.pitch_stair.bars[1]), up(path[1], R.pitch_stair.bars[1]), B.thin / 2, zinc) } },
  rail_tunnel({ mesh }) { fence(mesh, tunnel, { gap: R.tunnel.gap, foot: 0.3 }) },
  rail_row14({ mesh }) { for (const [i, place] of row14.entries()) numbered(mesh, place, R.row14.blocks[i], R.row14.rows[i]) },
  rail_aisle_lower({ mesh }) { for (const h of lowerHoops) hoop(mesh, h) },
  rail_aisle_upper({ mesh }) { for (const h of upperHoops) hoop(mesh, h) },
  rail_mouth_front({ mesh }) { for (const path of row3) fence(mesh, path, { bars: two, gap: R.row3.gap, foot: 0 }) },
  rail_landing({ mesh }) { for (const place of [...landings, ...folds]) frame(mesh, place) },
  rail_landing_slope({ mesh }) { for (const place of [...landings, ...folds]) sloping(mesh, place) },
  rail_row6({ mesh }) { for (const path of row6) fence(mesh, path, { bars: two, gap: R.row6.gap, foot: 0 }); for (const place of platformRails) platformRail(mesh, place) },
  rail_screen({ mesh }) { for (const path of screenRails) fence(mesh, path, { bars: [[R.platform.over, B.cap], [R.platform.mid, B.thin]], gap: R.platform.gap, foot: -0.15 }) },
  rail_mouth({ mesh }) { for (const place of mouths) mouthRail(mesh, place) },
  rail_wheelchair({ mesh }) { for (const place of wheels) wheelRail(mesh, place) },
  rail_back_lower({ mesh }) { const { over, mid, gap } = R.back_lower; for (const path of lowerBacks) fence(mesh, path, { bars: [[over, B.cap], [mid, B.thin]], gap, foot: 0 }) },
  rail_back_balcony({ mesh }) { for (const place of balconyBacks) backRail(mesh, place) },
  rail_balcony_mid({ mesh }) { for (const place of balconyMids) midRail(mesh, place) },
  rail_slope({ mesh }) { for (const place of slopes) slopeRail(mesh, place) },
  rail_side({ mesh }) { for (const place of slopes) sideRail(mesh, place) },
  rail_premium({ mesh }) { flat(mesh, premium, R.premium.foot) },
  rail_premium_end({ mesh }) { for (const path of premiumEnds) fence(mesh, path, { bars: [[R.premium.end_over, B.cap]], gap: 1.1, foot: 0 }) },
  rail_skybox({ mesh }) { for (const line of skybox) flat(mesh, line, line[0][2] - 0.55) },
  rail_press({ mesh }) { const { foot, over, mid, gap } = R.press; for (const path of press) fence(mesh, path, { bars: [[over, B.cap], [mid, B.thin]], gap, foot, stands: (i, first) => !i || !first }) },
  rail_camera({ mesh }) { const { bars, gap } = R.camera; for (const path of cameras) fence(mesh, path, { bars: bars.toReversed().map((h, i) => [h, i ? B.thin : B.cap]), gap, foot: 0 }) },
  rail_upper_back({ mesh }) { const { over, bars, gap } = R.upper_back; for (const path of upperBacks) fence(mesh, path, { bars: [[over, B.cap], ...bars.map(h => [h, 0.02])], gap, foot: 0 }) },
  rail_cup({ mesh }) { cups(mesh) },
  step_sign({ mesh }) { for (const place of stepSigns) riserSign(mesh, place) },
  room_conc_signs({ mesh }) { const { wide, z, list, ...ink } = R.conc_signs; for (const { at, way, fill, wide: own = wide, z: high = z } of list) upright(mesh, turned(at, way, own / 2), ...high, hex(ink[fill]), KIND.plain) },
  room_conc_exit_lights({ mesh }) {
    const { size, colour, list } = R.exit_lights, h = size / 2, green = hex(colour)
    for (const { at: [x, y, z], way } of list) { const [p, q] = turned([x, y], way, h); letters(mesh, '>', [[...p, z - h], [...q, z - h], [...q, z + h], [...p, z + h]], green, { glow: true }); mesh.pipes.add([x, y, z + h], [x, y, d.upper_front_bottom], 0.012, 0x55595d, { round: [0, 0] }) }
  }
}
export const kinds = `
if (kind == ${AD}) { if (u.x >= 1.5) {
  float id = floor(u.x * .5), x = u.x - id * 2., pick = hash(vec2(id, 7.));
  float mark = 8. + mod(id * 5. + floor(vP.z), 16.);
  vec3 paper = vec3(.66, .67, .69), ink = pick < .22 ? vec3(.42, .04, .06) : pick < .45 ? vec3(.04, .1, .34) : pick < .55 ? vec3(.05, .22, .14) : vec3(.07, .07, .09);
  float bar = .25 + .47 * pick;
  bool pale = min(c.r, min(c.g, c.b)) > .45;
  vec2 size = wordSize(mark, signAspect(vP, ux, uy), vec2(pale ? .81 : .71, .56));
  float text = word((vec2(x, u.y) - .5) / size + .5, mark, ux / size, uy / size);
  float edge = abs(x - bar * .22 - .39) - .39, px = max(abs(ux.x) + abs(uy.x), .002);
  vec3 board = pale ? c : mix(c, paper, smoothstep(-px, px, edge));
  c = mix(board, pale ? ink : paper, text * .79);
} }
else if (kind == ${SIGN}) {
  vec2 border = min(u, 1. - u);
  float frame = smoothstep(.0, .025 + fwidth(u.y), min(border.x * 3.9, border.y));
  c *= mix(.69, 1., frame);
  shade = uFlood > .5 ? .43 : .71;
}`
export const head = ``
