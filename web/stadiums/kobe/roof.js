import { stadium } from './geometry.js'
import { mix, p3, pairs } from './pen.js'

export const { roof } = stadium.shell
const { arc, axis, tube, band, trough, sheaves, fin, keel, ribs, rear, masts, leg, front, panels, short, short_rear: hind, lamps: lights, speakers, extras, screens: boards, through } = roof

const sides = [-1, 1], quarters = sides.flatMap(sx => sides.map(sy => [sx, sy])), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sorted = list => [...new Set(list)].sort((a, b) => a - b), many = (n, make) => Array.from({ length: n }, (_, i) => make(i))
export const spread = (a, b, n) => many(n, i => mix(a, b, i / (n - 1))), between = (p, q, k) => p.map((v, i) => mix(v, q[i], k))
// 折れ線の表 [[x, 値, 値…], …] を読む。端の外は、端の値。
export const follow = (line, x, k = 1) => { let i = 1; while (i < line.length - 1 && line[i][0] < x) i++; const [a, b] = [line[i - 1], line[i]]; return mix(a[k], b[k], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)) }

// 長い屋根の先の白い管の、下の縁の高さ。
export const crown = x => arc.top - arc.radius + Math.sqrt(arc.radius ** 2 - x * x)
const bow = ([middle, end], Y) => middle - (middle - end) * (Y / short.half) ** 2
const faceAt = Y => bow(panels.top.x, Y)
export const mouth = faceAt(22)
const shortAt = (X, Y, up = 0) => { const z = follow(short.line, X) + up; return bow([z, z - short.fall], Y) }
const rearAt = x => [follow(rear.line, x), follow(rear.line, x, 2)]
export const behind = (x, up, deep = rear.deep) => { const lean = (rearAt(x - 0.5)[0] - rearAt(x + 0.5)[0]) / (Math.min(x + 0.5, rear.line.at(-1)[0]) - x + 0.5), long = Math.hypot(lean, 1), [Y, z] = rearAt(x); return [x + deep * lean / long, Y + deep / long, z + up] }
const eaveAt = x => x <= leg.eave[0][0] ? [keel.y, crown(x) + keel.high] : [leg.outer[1][1], crown(x) + follow(leg.eave, x)]
const ceilingAt = (x, k) => { const [Y0, z0] = eaveAt(x), [Y1, z1] = rearAt(x); return [x, mix(Y0, Y1, k), mix(z0, z1 + rear.tall, k)] }
const edgeAt = X => follow(short.edge, X)

export function cover(x, y) {
  const X = Math.abs(x), Y = Math.abs(y - axis), hold = (z, share = 0) => ({ z, through: share })
  if (X < faceAt(Y) && Y < band.y) return null
  if (Y >= band.y && X <= rear.line.at(-1)[0]) {
    const [Y0, z0] = eaveAt(X), [Y1] = rearAt(X); if (Y > Y1 + rear.deep) return null
    return Y < Y0 ? hold(z0 + 0.4) : hold(ceilingAt(X, Math.min(1, (Y - Y0) / (Y1 - Y0)))[2], ribs.faces.some(([a, b]) => X > a && X < b) ? through.roof_skylight : 0)
  }
  if (X < front.x) return hold(bow(panels[X < panels.mid.x ? 'top' : 'mid'].low, Y))
  if (X <= short.line.at(-1)[0] && Y < leg.outer[1][1]) return x < 0 ? hold(shortAt(X, Y, short.deck), X > short.glow_from ? through.roof_south_deck : 0) : hold(shortAt(X, Y, short.board))
  const [[x0, z0], [x1, z1]] = hind.eave; return X <= x1 && Y <= hind.eave_end ? hold(mix(z0, z1, (X - x0) / (x1 - x0))) : null
}
export const rims = {
  long: spread(-band.end, band.end, 23).map(x => [x, crown(x) + (Math.abs(x) > band.step ? band.closed : band.low), crown(x) + fin.high]),
  short: spread(-short.half, short.half, 13).map(Y => [Y, bow(front.top, Y), bow(panels.top.high, Y) + panels.top.eave])
}

export const beamRail = x => {
  const { y, deep, up, size } = lights.beam
  return [x, y + deep / 2, crown(x) + up - size / 2 - 0.06]
}
// 灯。at は場所、aim は照らす先、foot は取付金具の足、row は同じ並び、name は灯具の種類、size は横と縦。
function lampsOf() {
  const out = [], put = (name, row, [sx, sy], [x, Y, z], aim, size, deep, foot) => out.push({ name, row, at: [sx * x, axis + sy * Y, z], aim, size, deep, foot })
  const { beam, rib, leg: hung, back } = lights, turn = Math.tan(beam.turn * Math.PI / 180) * 50
  for (const sy of sides) {
    const groups = [...beam.x.map((list, i) => [-1, [...list].reverse(), i]).reverse(), ...beam.x.map((list, i) => [1, list, i])]
    for (const [sx, list, i] of groups) for (const x of list) {
      const [, Y, z] = beamRail(x)
      put('lamp_beam', `beam ${sy}`, [sx, sy], [x, beam.y, crown(x) + beam.up], [sx * x * 0.85 + (i % 2 ? -turn : turn), -sy * 8, 0], [beam.size, beam.size], beam.deep, [sx * x, axis + sy * Y, z])
    }
  }
  for (const where of quarters) {
    const [sx, sy] = where, name = where.join(' ')
    for (const [a, b, Y0, Y1] of rib.faces) for (const [x, way] of [[a, -1], [b, 1]]) for (const Y of spread(Y0, Y1, rib.count)) {
      const [, , z] = ribLow(x, (Y - keel.y) / (rearAt(x)[0] - keel.y)), foot = [sx * x, axis + sy * Y, z + ribs.chord[1] / 2 - 0.04]
      put('lamp_rib', `rib ${name} ${x}`, where, [x + way * rib.off, Y, z + rib.up], [sx * (x + way * 14), sy * 6, 0], rib.size, rib.deep, foot)
    }
    const aim = [sx * 26, sy * 10, 0], g = hung.gap
    for (const [x, Y, z, n] of hung.frames) for (let i = 0; i < n; i++) for (const k of sides) put('lamp_corner_leg', `leg ${name} ${n}`, where, [x + (i - (n - 1) / 2) * g, Y, z + k * g / 2], aim, [hung.size, hung.size], hung.deep)
    const [p, q] = back.line, long = Math.hypot(q[0] - p[0], q[1] - p[1])
    for (const k of spread(0, 1, back.groups)) for (const i of sides) for (const j of sides) { const [x, Y, z] = between(p, q, k + i * g / 2 / long); put('lamp_corner_rear', `rear ${name}`, where, [x, Y, between(p, q, k)[2] + j * g / 2], aim, [hung.size, hung.size], hung.deep) }
  }
  return out
}
// 前後の骨組みの、下の弦と上の弦。k は、先が 0、後ろが 1。
export const ribLow = (x, k) => { const [Y, z] = rearAt(x); return [x, mix(keel.y, Y, k), mix(crown(x) + keel.low, z, k) + 4 * ribs.bow * k * (1 - k)] }
const ribTop = (x, k) => { const [Y, z] = rearAt(x); return [x, mix(keel.y, Y, k), mix(crown(x) + keel.high, z + rear.tall, k)] }
export const ribJoint = (x, i, n) => (i % 2 ? ribTop : ribLow)(x, i / n)
export const lamps = lampsOf()

export const screens = ['screen_led']
export const light = {
  roof_tube: 0xe3e6e6, roof_band: 0xc3cbd2, roof_band_edge: 0xe6e9ea, roof_band_back: 0x2f302f, roof_trough: 0x33332f, roof_ledge: 0x6a6a64, roof_track: 0xa58a69, roof_sheave: 0xe9ebea, roof_fin: 0xb7bec4,
  roof_keel: 0x77776f, roof_rib: 0x6f6f68, roof_skylight: 0xc9d2da, roof_walk: 0x55564f, roof_ceiling: 0x6b675b, roof_rear_truss: 0x68675f, roof_rear_cladding: 0x54595a, mast_column: 0x8d9298, mast_foot: 0x9c2836, mast_arm: 0x86867e,
  mast_leg: 0x7c7c74, roof_corner_gap: 0x232421, roof_corner_brace: 0x6a6a63,
  roof_front_truss: 0xdfe2df, roof_front_walk: 0x55606b, roof_front_deck: 0xa5a59c, roof_panel_mid: 0xcfcfc6, roof_panel_top: 0xcfcfc6, roof_panel_post: 0xe2e4e1, roof_panel_eave: 0xdde0e0, roof_panel_shadow: 0x20211f, roof_panel_brace: 0xdadcd8, roof_panel_gutter: 0xd3d8da, roof_panel_carriage: 0x8c8e8a,
  roof_ns_rib: 0x6e6c63, roof_north_ceiling: 0x6f6b5e, roof_south_deck: 0x4a4b46, roof_south_glow: 0xdfe3d3, roof_south_purlin: 0x85837a, roof_south_brace: 0x85837a, roof_ns_rear_truss: 0x7e7d75, roof_ns_glow: 0xd3dada, roof_ns_back: 0x3b3b38, roof_ns_eave: 0x7b7468,
  lamp_beam: 0xd9dad4, lamp_rib: 0x2c3440, lamp_corner_leg: 0xcfd1cc, lamp_corner_rear: 0xcfd1cc, roof_speaker_leg: 0x7a7d7a, roof_speaker_front: 0x232425, roof_speaker_white: 0xd9dbda,
  screen_led: 0x1d211f, screen_box: 0x101214, screen_clock: 0x14181f, screen_ad: 0xe4e7e6, screen_name: 0xe4e7e4, screen_support: 0x6d716f
}

const H = [[-1, -1], [1, -1], [1, -0.85], [0.1, -0.85], [0.1, 0.85], [1, 0.85], [1, 1], [-1, 1], [-1, 0.85], [-0.1, 0.85], [-0.1, -0.85], [-1, -0.85], [-1, -1]]
const square = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]
function brush(add, fine, [sx, sy]) {
  const quad = (name, corners, uv) => add(name, corners.map(([x, Y, z]) => p3(sx * x, axis + sy * Y, z)), uv)
  const bar = (name, p, q, w, h = w, n = 4) => {
    if (!fine && Math.max(w, h) < 0.3) return
    const d = q.map((v, i) => v - p[i]), long = Math.hypot(...d), level = Math.hypot(d[0], d[1]), s = level < long * 1e-3 ? [1, 0, 0] : [-d[1] / level, d[0] / level, 0], t = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]].map(v => v / long)
    const at = (e, a, b) => e.map((v, i) => v + s[i] * a * w / 2 + t[i] * b * h / 2), strip = ([a, b], [c, e], v0, v1) => quad(name, [at(p, a, b), at(q, a, b), at(q, c, e), at(p, c, e)], [0, v0, long, v0, long, v1, 0, v1])
    if (!fine) { strip([-1, 0], [1, 0], 0, 1); strip([0, -1], [0, 1], 0, 1); return }
    if (n === H || n === 4) {
      for (const [a, b] of pairs(n === H ? H : square)) {
        const web = Math.abs(a[0]) < 1 && Math.abs(b[0]) < 1
        strip(a, b, web ? -1 : 0, web ? 0 : 1)
      }
      return
    }
    // 丸い管の各面は、中心からの傾きを u.y − 2 に置く。面の境目で法線がつながる。
    const slope = Math.tan(Math.PI / n), circle = many(n + 1, i => [Math.cos(i / n * Math.PI * 2), Math.sin(i / n * Math.PI * 2)])
    for (const [a, b] of pairs(circle)) strip(a, b, 2 - slope, 2 + slope)
  }
  const sheet = (name, list, low, high, along = v => v) => { for (const [a, b] of pairs(list)) quad(name, [low(a), low(b), high(b), high(a)], [along(a), 0, along(b), 0, along(b), 1, along(a), 1]) }
  return {
    quad, bar, sheet, sx, sy,
    run(name, points, w, h, n) { for (const [p, q] of pairs(points)) bar(name, p, q, w, h, n) },
    box(name, [x0, x1], [y0, y1], [z0, z1]) {
      for (const Y of [y0, y1]) quad(name, [[x0, Y, z0], [x1, Y, z0], [x1, Y, z1], [x0, Y, z1]]); for (const x of [x0, x1]) quad(name, [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]]); for (const z of [z0, z1]) quad(name, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]])
    }
  }
}

const { joint: [jointFrom, jointGap] } = band, joints = many(30, k => jointFrom + jointGap * k), jointAt = x => (x - jointFrom) / jointGap + 1
const onBand = (x, up, Y = band.y) => { const at = Math.min(band.end, x + (up - band.low) * x / arc.radius); return [at, Y, crown(at) + up] }
function drawBand({ quad, bar, run, sheet }, fine) {
  const arcs = spread(0, front.x, fine ? 24 : 9), level = (Y, up) => x => [x, Y, crown(x) + up], inner = arcs.filter(x => x < band.end).concat(band.end)
  run('roof_tube', arcs.map(level(tube.y, tube.wide / 2)), tube.wide, tube.wide, 8)
  sheet('roof_ledge', inner.filter(x => x < band.step).concat(band.step), level(tube.y, tube.wide), level(band.back + 0.6, tube.wide))
  const xs = sorted([0, ...fine ? joints : joints.filter((_, i) => i % 3 === 0), band.step, band.end])
  for (const [a, b] of pairs(xs)) { const up = a < band.step ? band.low : band.closed; quad('roof_band', [onBand(a, up), onBand(b, up), onBand(b, band.high), onBand(a, band.high)], [jointAt(a), 0, jointAt(b), 0, jointAt(b), 1, jointAt(a), 1]) }
  for (const [from, to, up] of [[0, band.step, band.low], [band.step, band.end, band.closed]]) {
    const part = sorted([from, ...inner.filter(x => x > from && x < to), to]); sheet('roof_band_back', part, level(band.y, up), level(band.back, up)); sheet('roof_band_back', part, level(band.back, up), level(band.back, band.high))
  }
  const top = band.high + band.edge; sheet('roof_band_edge', inner, level(band.y - 0.05, band.high), level(band.y - 0.05, top)); sheet('roof_band_edge', inner, level(band.y - 0.05, top), level(band.back, top))
  sheet('roof_trough', inner, level(band.back, trough.floor + 0.3), level(fin.y, trough.floor)); sheet('roof_trough', arcs, level(fin.y, trough.floor), level(keel.y, keel.high))
  for (const [Y, up] of trough.rails) run('roof_track', inner.map(level(Y, up)), trough.thick, trough.tall)
  sheet('roof_fin', arcs.filter(x => x < fin.end).concat(fin.end), level(fin.y, trough.floor), level(fin.y, fin.high))
  const { y, foot, deep, list } = sheaves, n = fine ? 10 : 6
  for (const [x, wide, tall, base] of list) {
    const z = crown(x) + foot, rim = many(n + 1, i => { const a = i / n * Math.PI; return [x + Math.cos(a) * wide / 2, z + 0.7 + Math.sin(a) * (tall - 0.7)] }), front_ = y - deep / 2
    for (let i = 0; i < n / 2; i++) quad('roof_sheave', [rim[i], rim[i + 1], rim[n - i - 1], rim[n - i]].map(([a, b]) => [a, front_, b]))
    for (const [[a, za], [b, zb]] of pairs(rim)) quad('roof_sheave', [[a, front_, za], [b, front_, zb], [b, front_ + deep, zb], [a, front_ + deep, za]])
    bar('roof_sheave', [x - base / 2, y, z + 0.25], [x + base / 2, y, z + 0.25], deep + 0.1, 0.95)
  }
}

function drawKeel({ bar, run }) {
  const { nodes } = roof, low = x => [x, keel.y, crown(x) + keel.low], high = x => [x, keel.y, crown(x) + keel.high], tip = x => [x, tube.y, crown(x) + tube.wide / 2]
  run('roof_keel', nodes.map(low), ...keel.low_size); run('roof_keel', nodes.map(high), keel.high_size)
  for (const x of nodes) { bar('roof_keel', low(x), high(x), keel.post); bar('roof_keel', tip(x), low(x), keel.brace) }
  const between_ = (from, to) => nodes.filter(x => x >= from && x <= to)
  for (const [i, list] of [[0, between_(0, 10.2)], [1, between_(13.25, 33.7)], [1, between_(36.8, 57.3)]]) pairs(list).forEach(([a, b], k) => {
    const rises = (k + i) % 2 === 0; bar('roof_keel', rises ? low(b) : low(a), rises ? high(a) : high(b), keel.diagonal); bar('roof_keel', rises ? tip(b) : tip(a), rises ? low(a) : low(b), keel.brace)
  })
  for (const [a, b] of ribs.faces) if (b < 57) { bar('roof_keel', tip(a), low(b), keel.brace); bar('roof_keel', low(a), tip(b), keel.brace) }
}

function drawRibs({ bar, run, quad }, fine) {
  for (const [a, b, n] of ribs.faces) {
    for (const x of [a, b]) {
      run('roof_rib', spread(0, 1, fine ? n + 1 : 3).map(k => ribLow(x, k)), ...ribs.chord, H)
      bar('roof_rib', ribTop(x, 0), ribTop(x, 1), ...ribs.chord, H)
      for (let i = 1; i <= n; i++) {
        bar('roof_rib', ribLow(x, i / n), ribTop(x, i / n), ribs.post, ribs.post, H)
        bar('roof_rib', ribJoint(x, i - 1, n), ribJoint(x, i, n), ribs.diagonal, ribs.diagonal, 8)
      }
    }
    for (let i = 0; i < n; i++) {
      const [k, l] = [i / n, (i + 1) / n], mid = (k + l) / 2
      bar('roof_rib', ribLow(i % 2 ? a : b, k), ribLow(i % 2 ? b : a, l), ribs.brace, ribs.brace, 6)
      bar('roof_skylight', ribTop(a, l), ribTop(b, l), 0.25, 0.4, H)
      bar('roof_skylight', ribTop(i % 2 ? b : a, k), ribTop(i % 2 ? a : b, l), 0.3, 0.55, H)
      if (fine) bar('roof_skylight', ribTop(a, mid), ribTop(b, mid), 0.11, 0.16)
    }
    const { wide, up } = ribs.walk, mid = (a + b) / 2, at = (k, side) => { const [, Y, z] = ribLow(mid, k); return [mid + side * wide / 2, Y, z + up] }
    for (const [k, l] of pairs(spread(0, 1, fine ? n + 1 : 2))) {
      const corners = [at(k, -1), at(k, 1), at(l, 1), at(l, -1)]
      quad('roof_walk', corners, corners.flatMap(([x, Y]) => [x - mid, Y - keel.y]))
    }
  }
}

function ceiling(quad, name, xs, along, at, steps) { for (const [a, b] of pairs(xs)) for (const [k, l] of pairs(steps)) { const corners = [at(a, k), at(b, k), at(b, l), at(a, l)], deep = ([, Y]) => Y - keel.y; quad(name, corners, corners.flatMap((p, i) => [along(i === 0 || i === 3 ? a : b), deep(p)])) } }
function drawCeiling({ quad, sheet }, fine) {
  const last = rear.line.at(-1)[0], steps = spread(0, 1, fine ? 4 : 2), wide = 20.4 / 7, knots = rear.line.map(([x]) => x)
  for (const [from, to, zero] of [[0, 10.2, -10.2], [13.25, 33.7, 13.25], [36.8, 57.3, 36.8], [60, last, 60]]) {
    const xs = fine ? sorted([from, ...knots.filter(x => x > from && x < to), to]) : [from, (from + to) / 2, to]
    ceiling(quad, 'roof_ceiling', xs, x => (x - zero) / wide, ceilingAt, steps)
    sheet('roof_ceiling', xs, x => ceilingAt(x, 1), x => behind(x, rear.tall), x => (x - zero) / wide)
  }
  sheet('roof_rear_cladding', fine ? knots : knots.filter((_, i) => i % 3 === 0 || i === knots.length - 1), x => behind(x, -rear.drop, rear.deep + 0.3), x => behind(x, rear.tall + 0.1, rear.deep + 0.3))
}

function drawRear({ bar, run }, fine) {
  const xs = rear.line.map(([x]) => x), low = x => [x, ...rearAt(x)], high = x => { const [Y, z] = rearAt(x); return [x, Y, z + rear.tall] }, backLow = x => behind(x, -0.2), backHigh = x => behind(x, rear.tall - 0.3), isLow = x => rear.low.includes(x)
  run('roof_rear_truss', xs.map(low), rear.tube, rear.tube, 6); run('roof_rear_truss', xs.map(high), 0.35)
  if (fine) { run('roof_rear_truss', xs.map(backLow), 0.35); run('roof_rear_truss', xs.map(backHigh), 0.3) }
  for (const [a, b] of pairs(xs)) {
    if (isLow(a) !== isLow(b)) { bar('roof_rear_truss', isLow(a) ? low(a) : high(a), isLow(b) ? low(b) : high(b), rear.web, rear.web, 6); if (fine) bar('roof_rear_truss', isLow(a) ? backLow(a) : backHigh(a), isLow(b) ? backLow(b) : backHigh(b), 0.25) }
    if (fine) bar('roof_rear_truss', isLow(a) ? low(a) : backLow(a), isLow(b) ? low(b) : backLow(b), 0.25)
  }
  for (const x of xs) { bar('roof_rear_truss', low(x), high(x), isLow(x) ? 0.28 : rear.web); if (fine) bar('roof_rear_truss', low(x), backLow(x), 0.22) }
}

const mastFeet = masts.heads.map((head, i) => ({ head, feet: masts.feet[i].flatMap(x => [[x, ...rearAt(x)], behind(x, -0.2)]) }))
function drawMasts({ bar, box, sy }) {
  const { arm, column, down } = masts, w = column / 2
  for (const { head: [x, Y, z], feet } of mastFeet) {
    for (const foot of feet) bar('mast_arm', [x, Y, z], foot, arm, arm, 8)
    bar('mast_arm', [x, Y, z - 0.75], [x, Y, z + 0.1], 0.95, 0.95, 8); box(sy > 0 ? 'mast_foot' : 'mast_column', [x - w, x + w], [Y - w, Y + w], [z - down, z - 0.7])
  }
}

function drawLegs({ bar, run, sheet, quad }, fine) {
  const { inner, outer, wide, tie, web } = leg, at = line => x => [x, follow(line, x), follow(line, x, 2)], [i, o] = [at(inner), at(outer)]
  run('mast_leg', inner, wide, wide * 0.8); run('mast_leg', outer, wide, wide * 0.8)
  const nodes = sorted([...inner.slice(1, 4), ...outer.slice(1, 3)].map(([x]) => x)); for (const x of nodes) bar('mast_leg', i(x), o(x), tie)
  const zigzag = [outer[0], inner[1], outer[1], inner[2], outer[2], inner[3], outer[3]]; for (const [p, q] of pairs(zigzag)) bar('mast_leg', p, q, web)
  bar('mast_leg', i(60.4), o(60.4), tie); bar('mast_leg', inner[0], o(60.4), web)
  const xs = [front.x + 0.25, 60, 64, 67, 70, 73, 76, 79.2, 83.4], end = X => { const Y = edgeAt(X); return [X, Y, shortAt(X, Y, short.deck)] }
  sheet('roof_corner_gap', xs, end, X => { const [Y, z] = eaveAt(X); return [X, Y, z] })
  for (const [x, Y, z] of inner.slice(1, 4)) for (const dx of [-3.2, 0.4, 3.6]) { const X = Math.min(83, x + dx), [, y1, z1] = end(X); bar('roof_corner_brace', [x, Y, z], [X, y1 + 0.3, z1 - 0.5], web) }
}

function drawFront({ bar, run, sheet, sx, sy }, fine) {
  const { x, back, low, top, back_low: backLow, end, bay, post, diagonal, low_size: lowSize, top_size: topSize, walk } = front, half = bay / 2, ys = many(12, k => k * half).concat(end), high = Y => [x, Y, bow(top, Y)], foot = Y => [x, Y, low], rearFoot = Y => [back, Y, backLow], rearHigh = Y => [back, Y, shortAt(back, Y, short.board)]
  run('roof_front_truss', [foot(0), foot(end)], lowSize); run('roof_front_truss', ys.map(high), 0.45, topSize); run('roof_front_truss', [rearFoot(0), rearFoot(end)], 0.35, 0.47); run('roof_front_truss', ys.map(rearHigh), 0.35)
  for (const [k, Y] of ys.entries()) {
    if (Y || sy > 0) {
      bar('roof_front_truss', foot(Y), high(Y), post, post, H)
      bar('roof_front_truss', rearFoot(Y), rearHigh(Y), 0.33, 0.33, H)
      bar('roof_front_truss', foot(Y), rearFoot(Y), 0.28)
    }
    const next = ys[k + 1]; if (next === undefined) continue
    const rises = k % 2 === 0; bar('roof_front_truss', rises ? foot(Y) : high(Y), rises ? high(next) : foot(next), diagonal, diagonal, 6); bar('roof_front_truss', rises ? rearHigh(Y) : rearFoot(Y), rises ? rearFoot(next) : rearHigh(next), 0.3, 0.3, 6); bar('roof_front_truss', rises ? foot(Y) : rearFoot(Y), rises ? rearFoot(next) : foot(next), 0.26)
  }
  sheet('roof_front_walk', [0, end], Y => [walk.x[0], Y, walk.z], Y => [walk.x[1], Y, walk.z]); if (fine) for (const X of walk.x) sheet('roof_front_walk', [0, end], Y => [X, Y, walk.z - 0.12], Y => [X, Y, walk.z + 0.12])
  sheet('roof_front_deck', spread(0, end, fine ? 13 : 4), Y => [x + 0.25, Y, bow(top, Y) - 0.1], Y => [63, Y, shortAt(63, Y, short.deck)])
}

function drawPanels({ quad, bar, run, sheet, box }, fine) {
  const { bay, end, wall, soffit, post, sill, gutter: [thick, beyond], deep, fall } = panels, ys = many(13, k => k * bay)
  for (const [name, { x, low, high, eave = 0.12, end: last = end }] of [['roof_panel_mid', panels.mid], ['roof_panel_top', panels.top]]) {
    const on = x.at ? faceAt : () => x, at = (off, z, up = 0) => Y => [on(Y) + off, Y, bow(z, Y) + up], tall = low.map((v, i) => mix(v, high[i], soffit)), line = fine ? [...ys.slice(0, -1), last] : [0, 13.56, 27.12, last]
    sheet(name, line, at(wall, low), at(wall, tall), Y => Y); sheet(name, line, at(wall + 0.5, tall, 0.05), at(-0.1, high), Y => Y)
    sheet('roof_panel_eave', line, at(-0.12, high, -0.12), at(-0.12, high, eave)); sheet('roof_panel_eave', line, at(-0.12, high, eave), at(1.2, high, eave - 0.1))
    run('roof_panel_post', line.map(at(0, low, sill / 2)), 0.25, sill)
    for (const Y of ys) bar('roof_panel_post', at(0, low)(Y), at(0, high, -0.1)(Y), post, 0.3)
    sheet('roof_panel_shadow', line, at(wall, low, 0.05), at(deep, low, 0.05 - deep * fall)); sheet('roof_panel_shadow', line, at(wall, tall), at(wall + 0.5, tall, 0.05))
    quad('roof_panel_shadow', [at(0, low), at(deep, low, -deep * fall), at(deep, high, -deep * fall), at(0, high)].map(e => e(last)))
  }
  const { mid, top } = panels, edge = (key, Y) => [faceAt(Y) + 0.15, Y, bow(top[key], Y)]
  for (const k of [8, 10]) for (const [a, b] of [['low', 'high'], ['high', 'low']]) bar('roof_panel_brace', edge(a, ys[k]), edge(b, ys[k + 2]), 0.3)
  run('roof_panel_gutter', [...ys, end + beyond].map(Y => [mid.x - 0.2, Y, bow(mid.high, Y) + 0.12]), thick, thick, 8)
  for (const [x, Y] of [[faceAt(top.end) + 0.3, top.end], [mid.x + 0.3, end + 0.3]]) { const foot = crown(x) + band.high + 0.3; box('roof_panel_carriage', [x - 1.2, x + 1.2], [Y, Y + 1.5], [foot, foot + 0.9]); for (const dx of [-1, 1]) bar('roof_panel_carriage', [x + dx, Y + 0.2, foot + 0.9], [x, Y + 0.2, foot + 2.4], 0.3) }
}

function drawShort({ quad, bar, run, sheet, sx, sy }, fine) {
  const south = sx < 0, xs = short.line.map(([X]) => X), { bay, rib, rib_size: size, purlins, glow_from: glow } = short, kept = fine ? xs : xs.filter((_, i) => i % 2 === 0), at = (Y, up) => X => [X, Y, shortAt(X, Y, up)]
  for (let k = 0; k < 6; k++) {
    const Y = bay * k; if (!Y && sy < 0) continue
    if (fine) for (const dy of sides) run('roof_ns_rib', xs.map(at(Y + dy * rib / 2, 0)), size, 0.3, H)
    else sheet('roof_ns_rib', kept, at(Y - rib / 2, 0), at(Y + rib / 2, 0))
  }
  const deck = (name, from, to, up) => {
    const list = sorted([from, ...xs.filter(X => X > from && X < to), to]), steps = fine ? 7 : 3
    for (const [a, b] of pairs(list)) for (let i = 0; i < steps; i++) { const corner = (X, k) => { const Y = edgeAt(X) * k / steps; return [X, Y, shortAt(X, Y, up)] }, corners = [corner(a, i), corner(b, i), corner(b, i + 1), corner(a, i + 1)]; quad(name, corners, corners.flatMap(([X, Y]) => south ? [Y, X] : [Y / (bay / 3), X - xs[0]])) }
  }
  if (south) {
    deck('roof_south_deck', 63, glow, short.deck); deck('roof_south_glow', glow, xs.at(-1), short.deck)
    const rows = [xs[0], ...purlins], ys = many(6, k => bay * k)
    for (const X of purlins) run('roof_south_purlin', [...ys, edgeAt(X)].map(Y => at(Y, 0.1)(X)), short.purlin_size, short.purlin_size, H)
    pairs(rows).forEach(([a, b], j) => {
      for (const Y of ys) for (const way of sides) {
        const mid = Y + way * bay / 2
        if (mid < 0 || mid > edgeAt(b)) continue
        bar('roof_south_brace', at(j % 2 ? mid : Y, 0.1)(a), at(j % 2 ? Y : mid, 0.1)(b), short.brace, short.brace, 6)
      }
    })
  } else deck('roof_north_ceiling', xs[0], xs.at(-1), short.board)
}

function drawHind({ bar, run, sheet, sx, sy }, fine) {
  const { low: [x0, z0], top: [x1, ...top], third: [x2, z2], size, web, glow: [gx, gz], slope, shelf: [sx_, sz], end, eave: [[e0, ez0], [e1, ez1]], eave_end: eaveEnd } = hind, half = short.bay / 2, ys = many(12, k => k * half), low = Y => [x0, Y, z0], high = Y => [x1, Y, bow(top, Y)], third = Y => [x2, Y, z2], name = 'roof_ns_rear_truss'
  run(name, [low(0), low(end + 3)], size); run(name, ys.map(high), size); run(name, [third(0), third(end + 2)], 0.33)
  for (const [k, Y] of ys.entries()) {
    if (Y || sy > 0) { bar(name, low(Y), high(Y), web); bar(name, low(Y), third(Y), 0.24) }
    const next = ys[k + 1]; if (next === undefined) continue
    const rises = k % 2 === 0; bar(name, rises ? low(Y) : high(Y), rises ? high(next) : low(next), web, web, 6); bar(name, rises ? low(Y) : third(Y), rises ? third(next) : low(next), 0.24); if (fine) bar(name, rises ? third(Y) : high(Y), rises ? high(next) : third(next), 0.22)
  }
  if (fine) for (const Y of ys) if (Y || sy > 0) bar(name, third(Y), high(Y), web)
  const last = short.line.at(-1)[0], edge = [0, 12, 24, edgeAt(last)], roof_ = (X, up = 0) => Y => [X, Y, shortAt(last, Y, short.deck) - (X - last) * slope + up]
  sheet(sx < 0 ? 'roof_south_glow' : 'roof_ns_back', edge, roof_(last), roof_(gx), Y => Y); sheet('roof_ns_glow', edge, Y => [gx, Y, gz], roof_(gx), Y => Y); run(name, edge.map(roof_(gx - 0.1, -0.3)), 0.3, 0.45)
  sheet('roof_ns_back', [0, eaveEnd], Y => [gx, Y, gz], Y => [sx_, Y, sz], Y => Y); sheet('roof_ns_back', [0, eaveEnd], Y => [sx_, Y, ez0 - 0.3], Y => [sx_, Y, sz], Y => Y)
  sheet('roof_ns_eave', [0, eaveEnd], Y => [e0, Y, ez0], Y => [e1, Y, ez1]); sheet('roof_ns_eave', [0, eaveEnd], Y => [e0, Y, ez0], Y => [e0 + 0.15, Y, ez0 + 0.35]); sheet('roof_ns_eave', [0, eaveEnd], Y => [e0 + 0.15, Y, ez0 + 0.35], Y => [sx_, Y, ez0 + 0.35])
}

function drawHung({ box, sx, sy }) {
  const [w, d, h] = speakers.leg_size; for (const [x, Y, z] of speakers.leg) box('roof_speaker_leg', [x - w / 2, x + w / 2], [Y - d / 2, Y + d / 2], [z - h / 2, z + h / 2])
  if (sy < 0) return
  const X = (front.x + front.back) / 2, r = speakers.front_size / 2, on = y => y - axis; for (const y of speakers.front) box('roof_speaker_front', [X - r, X + r], [on(y) - r, on(y) + r], [speakers.front_z - r, speakers.front_z + r])
  const [y, zs, wide] = speakers.white; for (const z of zs) box('roof_speaker_white', [X - wide / 2, X + wide / 2], [on(y) - wide / 2, on(y) + wide / 2], [z - wide / 2, z + wide / 2])
}

function drawLamps(add, fine) {
  for (const { name, at, aim, size: [w, h], deep, foot } of lamps) {
    const d = aim.map((v, i) => v - at[i]), long = Math.hypot(...d), way = d.map(v => v / long), flat = Math.hypot(way[0], way[1]), s = [-way[1] / flat, way[0] / flat, 0], t = [-way[0] * way[2] / flat, -way[1] * way[2] / flat, flat]
    const spot = (i, j, k) => p3(...at.map((v, n) => v + s[n] * i * w / 2 + t[n] * j * h / 2 - way[n] * k * deep)), dark = [2, 0, 3, 0, 3, 1, 2, 1]
    add(name, [spot(-1, -1, 0), spot(1, -1, 0), spot(1, 1, 0), spot(-1, 1, 0)], [0, 0, 1, 0, 1, 1, 0, 1]); if (!fine) continue
    add(name, [spot(-1, -1, 1), spot(1, -1, 1), spot(1, 1, 1), spot(-1, 1, 1)], dark); for (const k of sides) { add(name, [spot(k, -1, 0), spot(k, 1, 0), spot(k, 1, 1), spot(k, -1, 1)], dark); add(name, [spot(-1, k, 0), spot(1, k, 0), spot(1, k, 1), spot(-1, k, 1)], dark) }
    if (foot) {
      const top = spot(0, -0.97, 0.7), rim = p => square.map(([i, j]) => p3(p.x + i * 0.04, p.y + j * 0.04, p.z))
      const base = rim(p3(...foot)), head = rim(top)
      for (let i = 0; i < 4; i++) add(name, [base[i], base[i + 1], head[i + 1], head[i]], dark)
    }
  }
}

// 大型画面の面。at(左の端からの長さ, 高さ z, 前への出) は [x, y, z]。
export const screenAt = key => { const { from: [x0, y0], to: [x1, y1], z } = boards[key], long = Math.hypot(x1 - x0, y1 - y0), d = [(x1 - x0) / long, (y1 - y0) / long], n = [d[1], -d[0]], toward = Math.sign(-(n[0] * x0 + n[1] * y0)); return { long, z, at: (s, h, out = 0) => [x0 + d[0] * s + n[0] * toward * out, y0 + d[1] * s + n[1] * toward * out, h] } }
export const screenKeys = Object.keys(boards).filter(key => boards[key].from)
function drawScreens(add) {
  const { clock, lit: [wide, tall], deep, name_z: [n0, n1], ad: [a0, a1, b0, b1] } = boards
  for (const key of screenKeys) {
    const { long, z: [low, high], at } = screenAt(key), [m0, m1] = boards[key].name
    const face = (name, [s0, s1], [z0, z1], out, uv) => add(name, [at(s0, z0, out), at(s1, z0, out), at(s1, z1, out), at(s0, z1, out)].map(p => p3(...p)), uv), side = (name, p, q) => add(name, [at(...p, 0), at(...q, 0), at(...q, -deep), at(...p, -deep)].map(p => p3(...p)))
    const mid = (clock + long) / 2, base = low + (high - low - tall) / 2 + 0.05
    face('screen_box', [clock, long], [low, high], 0); face('screen_box', [0, long], [low, high], -deep); side('screen_box', [0, high], [long, high]); side('screen_box', [0, low], [long, low]); side('screen_box', [0, low], [0, high]); side('screen_box', [long, low], [long, high])
    face('screen_clock', [0, clock], [low, high], 0, [0, high - low, clock, high - low, clock, 0, 0, 0]); face('screen_led', [mid - wide / 2, mid + wide / 2], [base, base + tall], 0.05)
    face('screen_ad', [a0, a1], [low + b0, low + b1], 0.08); for (const out of [0, -0.25]) face('screen_name', [m0, m1], [high + n0, high + n1], out)
    for (const s of [m0 + 0.6, (m0 + m1) / 2, m1 - 0.6]) face('screen_support', [s - 0.12, s + 0.12], [high - 0.1, high + n1 - 0.2], -0.35)
  }
}

export function build(add, fine) {
  for (const where of quarters) {
    const draw = brush(add, fine, where)
    drawBand(draw, fine); drawKeel(draw); drawRibs(draw, fine); drawCeiling(draw, fine); drawRear(draw, fine); drawMasts(draw); drawLegs(draw, fine)
    drawFront(draw, fine); drawPanels(draw, fine); drawShort(draw, fine); drawHind(draw, fine); drawHung(draw)
  }
  drawLamps(add, fine); drawScreens(add)
}
