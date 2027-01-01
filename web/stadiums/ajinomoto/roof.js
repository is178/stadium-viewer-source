import { edgeOf, facing, floorOf, lap, ring, stadium } from './geometry.js'
import { at, clamp, columns, mix, pen, point, sAt, shift } from './pen.js'

export const roof = stadium.shell.roof
const { cover, joints, beams, eave, windows, outer, front, lamps: lights, ballasts, cases, decks, arrays, hung, screens: boards } = roof, half = lap / 2

// under は、屋根材の下の面の高さ。
export const under = far => cover.high - cover.fall * (far - cover.from)
export const shadow = { from: cover.from, high: cover.high, fall: cover.fall, joints: joints.at, band: { far: front.top.slice(0, 2), z: front.top.slice(2) }, eave: { far: eave.far, z: [eave.low, eave.high] }, window: { far: windows.far, z: [windows.low, windows.top], wall: windows.wall }, through: roof.through }

export const light = {
  roof_cover_side: 0xada284, roof_cover_end: 0xbab8a9, 'roof_cover_end:south': 0x84847a, roof_joint_strip: 0x7a7668, 'roof_joint_strip:gap': 0x9fb4b6,
  roof_beams: 0x3d3b35, 'roof_beams:web': 0x34332e, 'roof_beams:foot': 0x62574a, 'roof_beams:out': 0x8d9698, roof_gussets: 0x33322d, roof_braces: 0x45443d, roof_eave_beam: 0x403f39, 'roof_eave_beam:soffit': 0x2f2f2b,
  upwin_posts: 0x3f4341, upwin_rails: 0x2a2b29, 'upwin_rails:sill': 0x3d3f3a, upwin_mullions: 0x2e302e, upwin_panes: 0xbdd3e6, upwin_louvers: 0xb4bcbf, upwin_extra_bars: 0x26282a, upwin_joint_posts: 0x3f403b, 'upwin_joint_posts:side': 0x51534b, upwin_joint_walls: 0x565552, upwin_joint_boxes: 0x17181a, upwin_hung_box: 0x1b1c1e,
  outer_ring: 0xc3c9cb, outer_vees: 0xa0a8aa, outer_stubs: 0x6e7577, outer_struts: 0xd5dadb,
  front_band_top: 0x4a4a45, front_band_low: 0x55544d, front_arms: 0x5b5b56, 'front_arms:thin': 0x64635d, front_catwalk: 0x7f7e79, light_lamps: 0x575b5c, light_slim: 0x3c4246, light_ballasts: 0x6d747b, front_white_cases: 0xd5dce2, front_low_decks: 0x9a9da0,
  speaker_line_arrays: 0x232a38, speaker_hung: 0x141820, screen_north: 0x13151a, screen_south: 0x0e1319, screen_north_speaker: 0x8d8c81, screen_north_cap: 0xb9c4c6, screen_south_cap: 0xa9b6ba, screen_north_top: 0x8d8b82, screen_south_top: 0x6d7374, screen_backs: 0x3b3d3e, 'screen_backs:floor': 0x77736a
}
export const clear = ['upwin_panes']
export const screens = ['screen_north', 'screen_south']

// 柱の線の間 82 か所。joint は、始まりの柱の線が継ぎ目なら、その番号。
const wrapped = s => (s % lap + lap) % lap, apart = (a, b) => Math.abs((a - b + 1.5 * lap) % lap - half)
export const spans = columns.map((s, i) => { const next = columns[i + 1] ?? columns[0] + lap, middle = wrapped((s + next) / 2); return { s, next, i, end: next - s < 6, side: joints.at.some((j, k) => k % 2 === 0 && middle > j && middle < joints.at[k + 1]), joint: joints.at.findIndex(j => apart(j, s) < 0.1) } })
export const along = ({ s, next }, k) => mix(s, next, k), quarters = [0, 0.25, 0.5, 0.75]
const [wall0, wall1] = windows.wall, behindWall = s => wrapped(s) > wall0 && wrapped(s) < wall1
const band0 = wall1 - lap - 1.2, band1 = wall0 + 1.2

const reachAim = (s, row) => { const turn = facing(s), { x, y } = ring(s, 8), c = Math.cos(turn), n = Math.sin(turn), k = lights.reach[row]; return [clamp(n * n * x * 0.85 - c * 50 * k, -52, 52), clamp(c * c * y * 0.75 - n * 33 * k, -34, 34), 0] }
let run = 0
export const lamps = stadium.lamps.posts.flatMap(([s, rows], i, all) => { if (i && s - all[i - 1][0] > 4) run++; return [...rows].map(step => ({ at: point(s, ...lights.rows[step]), aim: reachAim(s, step), step, row: `edge${run}`, power: 1 })) })
export const slimPosts = [0, half].flatMap(middle => [-1, 1].flatMap(way => lights.slim.map(q => middle + way * q)))
const boxGroups = [[1, 0, 'east'], [1, 0, 'north_east'], [-1, half, 'east'], [-1, half, 'south_east'], [1, half, 'west'], [-1, lap, 'west']].flatMap(([way, from, key]) => ballasts[key].map(([a, b]) => [from + way * a, from + way * b].sort((p, q) => p - q)))
export function facingOf({ at: p, aim }) {
  const v = aim.map((c, i) => c - p[i]), long = Math.hypot(...v), axis = v.map(c => c / long), flat = Math.hypot(axis[0], axis[1]), side = [-axis[1] / flat, axis[0] / flat, 0]
  return { axis, side, up: [axis[1] * side[2] - axis[2] * side[1], axis[2] * side[0] - axis[0] * side[2], axis[0] * side[1] - axis[1] * side[0]] }
}
export const octagon = [[-1, -0.45], [-0.45, -1], [0.45, -1], [1, -0.45], [1, 0.45], [0.45, 1], [-0.45, 1], [-1, 0.45]]
export const plates = [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]]
export const lampRim = (lamp, grow = 1, back = 0) => { const { axis, side, up } = facingOf(lamp), [w, h] = lights.size; return octagon.map(([a, b]) => lamp.at.map((c, i) => c + side[i] * a * grow * w / 2 + up[i] * b * grow * h / 2 - axis[i] * back)) }

export function build(add, fine = true) {
  const draw = pen(add), { quad } = draw
  const bar = (name, p, q, wide, high = wide) => {
    const v = [q.x - p.x, q.y - p.y, q.z - p.z], long = Math.hypot(...v), flat = Math.hypot(v[0], v[1]), s = [-v[1] / flat * wide / 2, v[0] / flat * wide / 2, 0], t = [v[1] * s[2] - v[2] * s[1], v[2] * s[0] - v[0] * s[2], v[0] * s[1] - v[1] * s[0]].map(c => c / long * high / wide)
    const spot = (e, i, j, u) => ({ x: e.x + i * s[0] + j * t[0], y: e.y + i * s[1] + j * t[1], z: e.z + i * s[2] + j * t[2], u })
    for (const [i, j, k, l] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].slice(0, fine ? 4 : 1)) quad(name, spot(p, i, j, 0), spot(q, i, j, long), spot(q, k, l, long), spot(p, k, l, 0))
  }
  const slab = (name, s, [low, high], [f0, z0], [f1, z1], [g0, g1] = [low, high]) => quad(name, { ...at(shift(s, low, f0), f0, z0), u: 0 }, { ...at(shift(s, g0, f1), f1, z1), u: f1 - f0 }, { ...at(shift(s, g1, f1), f1, z1), u: f1 - f0 }, { ...at(shift(s, high, f0), f0, z0), u: 0 })
  const crate = (name, s, wide, [f0, f1], z, bottom = false) => draw.block(name, [shift(s, -wide / 2, f0), shift(s, wide / 2, f0)], [f0, f1], z, bottom)
  const tools = { ...draw, bar, slab, crate }
  for (const part of [covers, girders, rearWindows, frame, frontEdge, lighting, speakers, boardNorth, boardSouth]) part(tools, fine)
}

function covers({ quad, slab }, fine) {
  const steps = [cover.from, ...fine ? cover.purlins : [], cover.to]
  for (const span of spans) {
    const name = span.side ? 'roof_cover_side' : Math.abs(wrapped(span.s) - half) < 60 ? 'roof_cover_end:south' : 'roof_cover_end', cuts = span.end ? [0, 0.5, 1] : [0, 1]
    for (let k = 1; k < cuts.length; k++) for (let j = 1; j < steps.length; j++) {
      const corner = (t, far) => ({ ...at(along(span, t), far, under(far)), u: span.i + t, v: far })
      quad(name, corner(cuts[k - 1], steps[j - 1]), corner(cuts[k], steps[j - 1]), corner(cuts[k], steps[j]), corner(cuts[k - 1], steps[j]))
    }
  }
  joints.at.forEach((s, k) => {
    const way = k % 2 ? -1 : 1, z = f => under(f) - 0.05, [f0, f1] = [cover.from, eave.far[0]], range = (middle, wide) => [middle - wide / 2, middle + wide / 2]
    const strip = (name, [a, b], wide, toward) => slab(name, s, range(toward * a, wide), [f0, z(f0)], [f1, z(f1)], range(toward * b, wide))
    strip('roof_joint_strip', joints.strip[k], joints.wide, way); strip('roof_joint_strip:gap', joints.gap, 0.7, -way)
  })
}

function girders({ bar, slab, quad, fin, band }, fine) {
  const { deep, foot } = beams, [f0, f1] = [cover.from, eave.far[0]], [b0, z0, b1, z1] = beams.brace, [g0, g1, drop] = beams.gusset
  for (const { s, joint } of spans) {
    for (const [middle, wide] of joint < 0 ? [[0, beams.wide]] : [[-beams.twin, beams.twin_wide], [beams.twin, beams.twin_wide]]) {
      const lay = (name, w, down) => slab(name, s, [middle - w / 2, middle + w / 2], [f0, under(f0) - down], [f1, under(f1) - down])
      if (!fine) { lay('roof_beams', wide, deep / 2); continue }
      const base = foot * wide / beams.wide, inside = f => shift(s, middle, f); lay('roof_beams', wide, 0.13); lay('roof_beams:foot', base, deep)
      quad('roof_beams:web', at(inside(f0), f0, under(f0) - deep, 0), at(inside(f1), f1, under(f1) - deep, f1 - f0), at(inside(f1), f1, under(f1) - 0.13, f1 - f0), at(inside(f0), f0, under(f0) - 0.13, 0))
      slab('roof_beams', s, [middle - wide / 2, middle + wide / 2], [f0, under(f0) - 0.13], [f0 + 0.01, under(f0) - deep], [middle - base / 2, middle + base / 2])
    }
    const cut = behindWall(s) ? 0.64 : 1, [near, wide] = beams.brace_apart; for (const way of fine ? [-1, 1] : [0]) bar('roof_braces', at(shift(s, way * near / 2, b0), b0, z0), at(shift(s, way * mix(near, wide, cut) / 2, b1), mix(b0, b1, cut), mix(z0, z1, cut)), fine ? beams.brace_wide : 0.2)
    if (!fine) continue
    bar('roof_beams:out', at(s, eave.far[1], eave.high + 0.2), at(s, beams.end, beams.end_high), 0.5)
    const top = f => under(f) - deep + 0.03; fin('roof_gussets', s, g0, [top(g0) - 0.12, top(g0)], g1, [top(g1) - drop, top(g1)]); slab('roof_gussets', s, [-0.17, 0.17], [g0, top(g0) - 0.12], [g1, top(g1) - drop])
  }
  const [first] = columns, [e0] = eave.far, all = [first, first + lap]
  band('roof_eave_beam', e0, eave.low, e0, under(e0) + 0.01, ...all); band('roof_eave_beam:soffit', e0, eave.low, windows.far, eave.low, ...all)
}

function rearWindows({ band, block, crate, quad, slab }, fine) {
  const { far, deep, low, top, rails, thin, thick } = windows, face = far - 0.1, range = [band0, band1]
  rails.forEach(([z0, z1], i) => { const name = i ? 'upwin_rails' : 'upwin_rails:sill'; band(name, face, z0, face, z1, ...range); if (fine) { band(name, face, z0, far + 0.1, z0, ...range); band(name, face, z1, far + 0.1, z1, ...range) } })
  if (fine) for (const [z0, z1] of [[rails[0][1], top], [rails[1][1], rails[0][0]], [low, rails[1][0]]]) for (const { s, next, end } of spans) for (const [a, b] of end ? [[s, (s + next) / 2], [(s + next) / 2, next]] : [[s, next]]) {
    if (behindWall(a) && behindWall(b)) continue
    quad('upwin_panes', { ...at(a, far, z0), u: 0, v: 0.1 }, { ...at(b, far, z0), u: 0.3, v: 0.1 }, { ...at(b, far, z1), u: 0.3, v: 0.9 }, { ...at(a, far, z1), u: 0, v: 0.9 })
  }
  for (const span of spans) {
    const { s, joint } = span; if (behindWall(s)) continue
    if (joint < 0) crate('upwin_posts', s, windows.post, [far - deep, far + 0.05], [rails[2][0], eave.low + 0.05])
    if (fine && !behindWall(along(span, 0.5))) for (const k of windows.bars) for (const [w, z0, z1] of [[thin, rails[0][1], top], [thick, low, rails[0][0]]]) {
      const m = along(span, k), [a, b] = [-w / 2, w / 2].map(v => shift(m, v, face)); band('upwin_mullions', face, z0, face, z1, a, b); for (const e of [a, b]) quad('upwin_mullions', at(e, face, z0, 0), at(e, far, z0, 0.1), at(e, far, z1, 0.1), at(e, face, z1, 0))
    }
  }
  for (const [a, b] of roof.louvers) band('upwin_louvers', face - 0.03, low, face - 0.03, rails[0][0], a, b)
  for (const s of roof.extra_bars) crate('upwin_extra_bars', s, 0.6, [far - 0.25, far], [low, eave.low + 0.03])
  const posts = roof.joint_posts, [boxWide, ...boxHigh] = posts.box
  for (const s of joints.at) {
    const [m0, m1] = posts.middle, [t0, t1] = posts.wall_top, [w0, w1] = posts.wall_foot, stand = far - deep - 0.12, z0 = rails[2][0], z1 = posts.wall_high
    for (const range of [[m0, -0.06], [0.09, m1]]) block('upwin_joint_posts', range.map(v => s + v), [far - deep, far], [z0, eave.low + 0.05], false); band('upwin_joint_posts', far - 0.2, z0, far - 0.2, eave.low, s - 0.1, s + 0.1)
    for (const range of posts.sides) block('upwin_joint_posts:side', range.map(v => s + v), [far - deep + 0.1, far], [z0, eave.low + 0.05], false)
    quad('upwin_joint_walls', at(s + w0, stand, z0), at(s + w1, stand, z0), at(s + t1, stand, z1), at(s + t0, stand, z1)); quad('upwin_joint_walls', at(s + t0, stand, z1), at(s + t1, stand, z1), at(s + t1, far, z1), at(s + t0, far, z1))
    for (const [a, b] of [[w0, t0], [w1, t1]]) quad('upwin_joint_walls', at(s + a, stand, z0, 0), at(s + a, far, z0, 1), at(s + b, far, z1, 1), at(s + b, stand, z1, 0))
    for (const e of posts.boxes) crate('upwin_joint_boxes', s + e, boxWide, [far - 0.45, far], boxHigh)
  }
  const box = roof.hung_box; crate('upwin_hung_box', box.s, box.wide, box.far, box.z, true)
}

function frame({ bar }, fine) {
  const { far, high, ring: thick, vee: [veeFar, veeHigh, veeThick], strut: [s0, z0, s1, z1, strutThick] } = outer
  for (const span of spans) {
    const middle = along(span, 0.5), node = s => at(s, far, high), root = at(middle, veeFar, veeHigh), stops = span.end ? [span.s, middle, span.next] : [span.s, span.next]
    for (let i = 1; i < stops.length; i++) bar('outer_ring', node(stops[i - 1]), node(stops[i]), thick)
    if (!fine) continue
    for (const s of [span.s, span.next]) bar('outer_vees', node(s), root, veeThick)
    bar('outer_stubs', node(middle), root, veeThick); bar('outer_struts', at(span.s, s0, z0), at(span.s, s1, z1), strutThick)
  }
}

function frontEdge({ sweep, bar, block, quad }, fine) {
  const [first] = columns, all = [first, first + lap], [a, b, low, high] = front.top, [c, e, z0, z1] = front.low, [f0, y0, f1, y1] = front.arm
  sweep('front_band_top', ...all, fine ? [[a, low], [a, high], [b, high], [b, low], [a, low]] : [[b, low], [a, low], [a, high]]); sweep('front_band_low', ...all, fine ? [[c, z1], [c, z0 + 0.05], [e, z0], [e, z1 + 0.1]] : [[c, z1], [c, z0 + 0.05], [e, z0]])
  for (const span of spans) for (const k of fine ? quarters : [0]) bar(k ? 'front_arms:thin' : 'front_arms', at(along(span, k), f0, y0), at(along(span, k), f1, y1), k ? front.arm_thin : front.arm_wide, k ? front.arm_thin : 0.28)
  const { walk: [w0, w1, w2], walk_side: open } = front, floor = (span, k0, k1, a, b, v0, v1) => quad('front_catwalk', ...[[k0, a, v0], [k1, a, v0], [k1, b, v1], [k0, b, v1]].map(([k, line, v]) => ({ ...at(along(span, k), ...line), u: span.i + k, v })))
  for (const span of spans) { floor(span, 0, 1, w0, w1, 0, 1); if (fine) for (const [k0, k1] of [[0, open], [open, 1 - open], [1 - open, 1]]) floor(span, k0, k1, w1, w2, 1, 1.35) }
  for (const range of cases.at) block('front_white_cases', range, cases.far, cases.z); for (const range of decks.at) block('front_low_decks', range, decks.far, decks.z, false)
}

function lighting({ quad, crate, band }, fine) {
  const spot = ([x, y, z], u, v) => ({ x, y, z, u, v }), uv = octagon.map(([a, b]) => [a / 2 + 0.5, b / 2 + 0.5])
  for (const [index, lamp] of lamps.entries()) {
    const rim = lampRim(lamp, fine ? 1 : 1.37).map((p, i) => spot(p, index * 2 + uv[i][0], uv[i][1]))
    for (const face of fine ? plates : [[1, 2, 5, 6]]) quad('light_lamps', ...face.map(i => rim[i]))
  }
  const { far, z, wide, each } = ballasts, [w, h] = lights.slim_size
  for (const [a, b] of boxGroups) if (fine) for (let i = 0; i < each; i++) crate('light_ballasts', mix(a, b, (i + 0.5) / each), wide, [far, far + 0.25], z); else band('light_ballasts', far, z[0], far, z[1], a, b)
  if (fine) for (const s of slimPosts) for (const high of lights.slim_rows) { const middle = mix(lights.rows.T[0], lights.rows.B[0], (lights.rows.T[1] - high) / (lights.rows.T[1] - lights.rows.B[1])); crate('light_slim', s, w, [middle - 0.1, middle + 0.1], [high - h / 2, high + h / 2], true) }
}

function speakers({ bar, crate }) {
  for (const [top, foot] of arrays.at) {
    const spot = k => { const [x, y, z] = top.map((v, i) => mix(v, foot[i], k)); return { x, y: y - 0.16 * Math.sin(k * Math.PI), z } }
    for (let i = 0; i < 4; i++) bar('speaker_line_arrays', spot(i / 4), spot((i + 1) / 4), arrays.wide, arrays.deep)
  }
  const { long, short, beside, deep } = hung
  for (const s of hung.at) for (const [[far, wide, low, high], m] of [[long, 0], [short, beside]]) crate('speaker_hung', shift(s, m, far), wide, [far - deep / 2, far + deep / 2], [low, high], true)
}

function board({ quad, box, band, bar }, name, { x, y: [y0, y1], z: [z0, z1], cap, top, top_high: tall, gap }, way, edge = y0) {
  const [left, right] = way < 0 ? [y0, y1] : [y1, y0], face = x + way * 0.03, rear = x - way * boards.deep, depth = [x, rear].sort((a, b) => a - b), wide = [edge, y1]
  quad(name, { x: face, y: left, z: z0, u: 0, v: 0 }, { x: face, y: right, z: z0, u: 1, v: 0 }, { x: face, y: right, z: z1, u: 1, v: 1 }, { x: face, y: left, z: z1, u: 0, v: 1 })
  box('screen_backs', depth, wide, [z0 - 0.12, z1]); box('screen_backs', [rear - 0.1, rear + 0.1], wide, [15.9, z0]); box(name + '_cap', [x - 0.12, x + 0.12], wide, [z1, z1 + cap])
  for (const v of top) { box(name + '_top', [x - 0.05, x + 0.05], [v - 0.05, v + 0.05], [z1, tall - 0.45]); box(name + '_top', [x - 0.2, x + 0.2], [v - 0.22, v + 0.22], [tall - 0.5, tall]) }
  const floor = 'screen_backs:floor'
  for (let k = 7; k < 21; k++) { band(floor, edgeOf(2, k), floorOf(2, k === 7 ? 5 : k - 1), edgeOf(2, k), floorOf(2, k), ...gap); band(floor, edgeOf(2, k), floorOf(2, k), edgeOf(2, k + 1), floorOf(2, k), ...gap) }
  const last = edgeOf(2, 21), { rear: high } = stadium.upper; band(floor, last, floorOf(2, 20), last, high, ...gap); band(floor, last, high, windows.far + 0.27, high, ...gap)
}
const boardNorth = draw => {
  const { north } = boards, [b0, b1] = north.box, [z0, z1] = north.z, face = north.x - 0.03, u = y => y - b0
  board(draw, 'screen_north', north, -1, b0)
  draw.quad('screen_north_speaker', { x: face, y: b0, z: z0, u: u(b0), v: 0 }, { x: face, y: b1, z: z0, u: u(b1), v: 0 }, { x: face, y: b1, z: z1, u: u(b1), v: z1 - z0 }, { x: face, y: b0, z: z1, u: u(b0), v: z1 - z0 })
}
const boardSouth = draw => board(draw, 'screen_south', boards.south, 1)
export const arraySpots = arrays.at.map(([top]) => sAt(top[0], 8))
