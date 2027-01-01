import { stadium } from './geometry.js'
import { block, deckOf, mix, onDeck, p3, pairs } from './pen.js'

export const { roof } = stadium.shell
const { deck, truss, second, fascia, rail, keel, back, walk, hung, mast, cables, stay, beam, link, fold, skirt, bogie, bridge, screen_north: north, screen_south: south } = roof, lights = roof.lamps
const { wall: pilasters } = stadium.shell.stands.pilasters

const sides = [-1, 1], quarters = sides.flatMap(sx => sides.map(sy => [sx, sy])), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sorted = list => [...new Set(list)].sort((a, b) => a - b)
export const spread = (a, b, n) => Array.from({ length: n }, (_, i) => n > 1 ? mix(a, b, i / (n - 1)) : (a + b) / 2), between = (p, q, k) => p.map((v, i) => mix(v, q[i], k))
// 折れ線の表 [[x, 値, 値…], …] を読む。端の外は、端の値。
export const follow = (line, x, k = 1) => { let i = 1; while (i < line.length - 1 && line[i][0] < x) i++; const [a, b] = [line[i - 1], line[i]]; return mix(a[k], b[k], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)) }

const rearAt = x => [1, 2].map(k => follow(deck.rear, Math.abs(x), k)), frontAt = x => follow(truss.top, Math.abs(x))
// 屋根の面の高さ。
export const skin = (x, y) => { const [far, z] = rearAt(x); return mix(frontAt(x), z, clamp((Math.abs(y) - deck.front) / (far - deck.front), 0, 1)) }
export const mastAt = z => { const { axis } = mast, i = axis.findIndex(p => p[2] >= z), [a, b] = [axis[Math.max(0, i - 1)], axis[Math.max(1, i)]]; return between(a, b, (z - a[2]) / (b[2] - a[2])) }
export const walkAt = x => follow(walk.front.line, Math.abs(x))
const walkBack = x => skin(x, walk.back.y) - walk.back.drop, foldAt = (x, y) => mix(follow(fold.tubes, x), follow(fold.tubes, x, 2), clamp(Math.abs(y) / fold.end[1], 0, 1))

function lampsOf() {
  const out = [], { front, cluster, back: rear, grid, corner } = lights
  for (const side of sides) {
    const list = [], hang = (name, x, y, z, far) => list.push({ at: [x, side * y, z], aim: [x * 0.7, side * far, 0], row: `${name.split('_')[1]} ${side}`, name })
    const both = (n0, n1, count, put) => { for (const way of sides) for (const x of spread(n0, n1, count)) put(way * x) }
    { const [a, b, n, z] = front.middle; for (const x of spread(a, b, n)) hang('lamp_front', x, front.y, z, -12) }
    for (const [a, b, n, z] of front.side) both(a, b, n, x => hang('lamp_front', x, front.y, z, -12))
    for (const [a, b, n, z] of cluster.rows) both(a, b, n, x => hang('lamp_front_cluster', x, cluster.y, z, -8))
    const [from, to, n] = rear.small
    for (const [a, b, count, up] of rear.middle) for (const x of spread(a, b, count)) hang('lamp_back', x, rear.y, follow(rear.base, Math.abs(x)) + up, 18)
    for (const [a, b, count, up] of rear.long) both(a, b, count, x => hang('lamp_back', x, rear.y, follow(rear.base, Math.abs(x)) + up, 18))
    for (const [a, b, count, up] of rear.short) both(a, b, count, x => hang('lamp_back', x, rear.y, follow(rear.low, Math.abs(x)) + up, 18))
    both(from, to, n, x => hang('lamp_back_small', x, rear.y, follow(rear.base, Math.abs(x)), 18))
    out.push(...list.sort((p, q) => p.row < q.row ? -1 : p.row > q.row ? 1 : p.at[0] - q.at[0]))
  }
  for (const [sx, sy] of quarters) for (const [name, places] of [['lamp_corner', corner], ['lamp_rear', lights.rear]]) for (const [x, y, z] of places) for (const down of [0, 0.8]) out.push({ at: [sx * x, sy * y, z - down], aim: [sx * 28, sy * 12, 0], row: `${name} ${sx} ${sy}`, name })
  return out
}
// 灯。at は場所、aim は照らす先、row は同じ並び、name は灯具の種類。先の灯は向こう半分、裏の灯は手前半分の芝を向く。
export const lamps = lampsOf()
export const gridLamps = quarters.flatMap(([sx, sy]) => lights.grid.y.map(y => [sx * lights.grid.x, sy * y, skin(lights.grid.x, y) - 1]))
export const rimLamps = Object.entries(lights.rim).filter(([, list]) => Array.isArray(list)).flatMap(([end, list]) => list.flatMap(([x, y, z]) => sides.map(side => [end === 'south' ? -x : x, side * y, z])))

export const screens = ['screen_north', 'screen_south']
export const light = {
  roof_deck: 0x3d3b38, roof_grid: 0x25272a, roof_eave: 0x46494d, roof_truss_top: 0x8a8d90, roof_truss_low: 0x74777b, roof_truss_web: 0x7c7f83, roof_truss_back: 0x65686c, roof_truss_tip: 0x9a9da0, roof_second_chord: 0x55585c,
  roof_fascia: 0xdfe4ea, roof_rail: 0x9aa3ad, roof_rail_post: 0x8a9097, roof_keel: 0x2b2d30, roof_keel_web: 0x2b2d30, roof_back_strut: 0x2f3133, roof_back_post: 0x2f3133, roof_back_edge: 0x3a3e3c, roof_corner_post: 0x3a3c3f,
  roof_catwalk_front: 0x808386, roof_catwalk_back: 0x55585b, roof_catwalk_lamp: 0x55585b, roof_box: 0xc4c7c9, roof_speaker: 0x2a2b2d, roof_black_hanger: 0x232426, roof_mast_ring: 0x3a3c3f,
  mast_pillar: 0x8d9298, mast_spire: 0xb0b5ba, mast_collar: 0x8d9298, mast_cable: 0x6d7175, mast_stay: 0x232426, mast_beam: 0x2c2d2f, mast_foot: 0xa9aaa8, side_corner_link: 0x8b8d8d,
  roof_fold_skirt: 0xe6e4dc, roof_fold_wave: 0x8d8a81, roof_fold_first: 0xd3d1c9, roof_fold_lid: 0x1f2022, roof_fold_top: 0xd9d7cf, roof_fold_arm: 0x3b3d40, roof_fold_plate: 0xb9bcbe, roof_fold_bogie: 0x35373a,
  roof_north_truss: 0x7d8185, roof_north_girder: 0x7d8185, roof_north_winch: 0x3b3d40, lamp_front: 0xdcdedf, lamp_front_cluster: 0xdcdedf, lamp_back: 0xb4b6b7, lamp_back_small: 0xb4b6b7, lamp_corner: 0x3a3b3d, lamp_rear: 0x3a3b3d, lamp_rim: 0x2b2c2e,
  screen_north: 0x1a1b1e, screen_north_panel: 0xd9dbdc, screen_north_clock: 0xe8e9e9, screen_north_digit: 0x1a1b1d, screen_north_frame: 0xcfd1d2, screen_north_back: 0xb4b9bc, screen_north_walk: 0x8b9094, screen_north_shelf: 0x2b2c2f, screen_north_leg: 0x74777a, screen_north_brace: 0x74777a,
  screen_south: 0x1a1b1e, screen_south_frame: 0xc9cbcc, screen_south_shelf: 0x8e9091, screen_south_wall: 0xd3d2cd, wall_screen_back: 0xd3d2cd
}

function brush(add, fine, [sx, sy] = [1, 1]) {
  const quad = (name, corners, uv) => add(name, corners.map(([x, y, z]) => p3(sx * x, sy * y, z)), uv)
  return {
    quad, sx, sy,
    bar(name, p, q, w, h = w, n = 4) {
      if (!fine && Math.max(w, h) < 0.3) return
      const d = q.map((v, i) => v - p[i]), long = Math.hypot(...d), level = Math.hypot(d[0], d[1]), s = level < long * 1e-3 ? [1, 0, 0] : [-d[1] / level, d[0] / level, 0], t = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]].map(v => v / long)
      const at = (e, a, b) => e.map((v, i) => v + s[i] * a * w / 2 + t[i] * b * h / 2), strip = ([a, b], [c, e], v0, v1) => quad(name, [at(p, a, b), at(q, a, b), at(q, c, e), at(p, c, e)], [0, v0, long, v0, long, v1, 0, v1])
      if (!fine) { strip([-1, 0], [1, 0], 0, 1); strip([0, -1], [0, 1], 0, 1); return }
      const ring = Array.from({ length: n + 1 }, (_, i) => n === 4 ? [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]][i] : [Math.cos(i / n * Math.PI * 2), Math.sin(i / n * Math.PI * 2)])
      pairs(ring).forEach(([a, b], i) => strip(a, b, i / n, (i + 1) / n))
    },
    stack(name, rings, n) {
      const at = ([[x, y, z], wide], i) => [x + Math.cos(i / n * Math.PI * 2) * wide / 2, y + Math.sin(i / n * Math.PI * 2) * wide / 2, z]
      for (const [a, b] of pairs(rings)) for (let i = 0; i < n; i++) quad(name, [at(a, i), at(a, i + 1), at(b, i + 1), at(b, i)])
    },
    sheet(name, xs, low, high) { for (const [a, b] of pairs(xs)) quad(name, [low(a), low(b), high(b), high(a)], [a, 0, b, 0, b, 1, a, 1]) }
  }
}

const nodes = truss.top.map(([x]) => x), inDeck = nodes.filter(x => x < deck.end), bay = x => { const i = clamp(nodes.findIndex(v => v > x) - 1, 0, nodes.length - 2); return i + (x - nodes[i]) / (nodes[i + 1] - nodes[i]) }
const reach = y => follow(deck.rear.map(([x, far]) => [-far, x]), -y)
function drawDeck({ quad, bar, sheet, sx }, fine) {
  const xs = sorted([...inDeck, ...deck.rear.map(([x]) => x)]), [wide, tall] = deck.beam, [first, gap, count] = deck.purlins, uv = (x, y) => [bay(x), (y - first) / gap]
  for (const [a, b] of pairs(xs)) for (const [k, l] of pairs(spread(0, 1, fine ? 5 : 2))) {
    const at = (x, v) => { const y = mix(deck.front, rearAt(x)[0], v); return [x, y, skin(x, y)] }, corners = [at(a, k), at(b, k), at(b, l), at(a, l)]
    quad('roof_deck', corners, corners.flatMap(([x, y]) => uv(x, y)))
  }
  for (const x of inDeck) {
    if (!x && sx < 0) continue
    const [far, z] = rearAt(x), at = (dx, end, down) => [x + dx, end ? far : deck.front, (end ? z : frontAt(x)) - down], w = wide / 2
    for (const dx of fine ? [-w, w] : [0]) quad('roof_grid', [at(dx, 0, tall), at(dx, 1, tall), at(dx, 1, 0), at(dx, 0, 0)])
    if (fine) quad('roof_grid', [at(-w, 0, tall), at(-w, 1, tall), at(w, 1, tall), at(w, 0, tall)])
  }
  for (let i = 0; i < count; i++) {
    const y = first + gap * i, end = reach(y), line = sorted([...xs.filter(x => x < end), end]), [w, h] = [deck.purlin[0] / 2, deck.purlin[1]], at = (dy, down) => x => [x, y + dy, skin(x, y) - down]
    if (fine) { sheet('roof_grid', line, at(-w, h), at(-w, 0)); sheet('roof_grid', line, at(w, h), at(w, 0)); sheet('roof_grid', line, at(-w, h), at(w, h)) } else if (i % 2) sheet('roof_grid', line, at(0, h), at(0, 0))
  }
  sheet('roof_back_edge', deck.rear.map(([x]) => x), x => { const [y, z] = rearAt(x); return [x, y, z - 0.12] }, x => { const [y, z] = rearAt(x); return [x, y, z + mix(back.plate, 0.4, x / deck.end)] })
  if (fine) for (const [a, b] of pairs(deck.rear)) bar('roof_back_edge', [a[0], a[1] - 0.45, a[2] - 0.3], [b[0], b[1] - 0.45, b[2] - 0.3], 0.26)
}

function drawEdge({ quad, bar, sheet, sx, sy }, add, fine) {
  const { y, foot, cap, edge } = fascia, last = edge.at(-1)[0], low = x => follow(edge, x), high = x => follow(edge, x, 2), xs = edge.map(([x]) => x), under = x => Math.min(x, foot), slope = x => mix(under(x), x, 1 - cap / (high(x) - low(x)))
  const line = (x, dy, z) => [x, y + dy, z]
  sheet('roof_fascia', xs, x => line(under(x), 0, low(x)), x => line(slope(x), 0, high(x) - cap)); sheet('roof_fascia', xs, x => line(under(x), 0, low(x)), x => line(under(x), 0.45, low(x)))
  if (fine) sheet('roof_fascia', xs, x => line(under(x), 0.45, low(x)), x => line(slope(x), 0.45, high(x) - cap))
  const [y0, y1] = [0.2, 1], top = high, box = [[y0, -cap], [y0, 0], [y1, 0], [y1, -cap]]
  for (const [[a, za], [b, zb]] of pairs(fine ? [...box, box[0]] : box.slice(0, 3))) sheet('roof_rail', xs, x => line(x, a, top(x) + za), x => line(x, b, top(x) + zb))
  sheet('roof_eave', sorted([...inDeck, deck.end]), x => [x, deck.front, frontAt(x) + 0.1], x => line(x, 0.45, low(x) + 0.12))
  if (sx > 0) return
  const [from, to] = rail.tail, [a, b] = rail.y, flip = pair => pair.map(v => sy * v).sort((p, q) => p - q)
  block(add, 'roof_rail', [-to, -from], flip([a, b]), rail.z, [])
  for (const x of rail.posts) { const z = follow(truss.top, x) + 0.2, mid = (a + b) / 2 + 0.5; bar('roof_rail_post', [x, mid, z], [x, (a + b) / 2, rail.z[0]], 0.5, 0.3); if (fine) for (const [v, w] of [[z, mid], [rail.z[0] - 0.08, (a + b) / 2]]) bar('roof_rail_post', [x - 0.7, w, v], [x + 0.7, w, v], 0.4, 0.2) }
}

const { y: [topY, lowY], top: topNodes, low: lowNodes, tip } = truss, topAt = ([x, z]) => [x, topY, z], lowAt = ([x, z]) => [x, lowY, z]
function drawTruss({ bar, sx }) {
  const [w0, w1, w2, w3] = truss.wide, named = (name, p, q) => Math.max(p[0], q[0]) > truss.tip_from + 1 ? 'roof_truss_tip' : name
  const run = (name, points, w, n) => { for (const [p, q] of pairs(points)) bar(named(name, p, q), p, q, w, w, n) }
  run('roof_truss_top', [...topNodes.map(topAt), tip], w0, 6); run('roof_truss_low', [[0, lowY, lowNodes[0][1]], ...lowNodes.map(lowAt), tip], w1, 8)
  lowNodes.forEach((node, i) => {
    const foot = lowAt(node)
    for (const next of [topNodes[i], topNodes[i + 1]]) {
      bar(named('roof_truss_web', foot, topAt(next)), foot, topAt(next), w2)
      if (rearAt(next[0])[0] > truss.back + 1) bar('roof_truss_back', foot, [next[0], truss.back, skin(next[0], truss.back)], w3)
    }
  })
  if (sx < 0) return
  const z = x => follow(lowNodes, Math.abs(x)) - second.below, line = [second.from, ...lowNodes.map(([x]) => x)].filter(x => x <= second.to).map(x => [x, lowY, z(x)])
  for (const [p, q] of pairs(sorted([...line.map(([x]) => x), -lowNodes[0][0]]).map(x => [x, lowY, z(x)]))) bar('roof_second_chord', p, q, second.wide, second.wide, 6)
  for (const [x, y, low] of line.slice(1)) bar('roof_second_chord', [x, y, low], [x, y, low + second.below], 0.25, 0.4)
}

export const keels = keel.at.map((at, i) => {
  const [lowX, low] = keel.low[i], end = Math.min(keel.ends[1], rearAt(at)[0] - 1.5), line = [[keel.ends[0], skin(at, keel.ends[0]), at], ...low.map(([y, z]) => [y, z, lowX]), [end, skin(at, end), at]]
  return { at, end, points: line.map(([y, z, x]) => [x, y, z]), under: y => [follow(line, y, 2), y, follow(line, y)] }
})
function drawKeels({ bar, sx }) {
  const [first, gap] = keel.web
  for (const { at, end, points, under } of keels) {
    if (!at && sx < 0) continue
    for (const [p, q] of pairs(points)) bar('roof_keel', p, q, keel.wide, keel.wide, 6)
    for (let y = first + gap / 2; y < end - 2; y += gap) for (const way of sides) { const v = Math.min(end, y + way * gap / 2); bar('roof_keel_web', under(y), [at, v, skin(at, v)], keel.web_wide) }
  }
}

function drawBack({ bar, sx }) {
  const wallAt = x => [x, follow(back.wall, x), follow(back.wall, x, 2)], { post: [end, wide], corner: [cx, cy, foot, thick] } = back
  for (const [x] of pilasters) {
    if (x > end - 1 || !x && sx < 0) continue
    for (const dx of back.strut) { const at = x + Math.sign(dx) * 0.25, [far, high] = rearAt(at), [, y0, z0] = wallAt(x + dx); bar('roof_back_strut', [x + dx, y0, z0 - 0.6], [at, far - 0.3, high], back.strut_wide, 0.32) }
  }
  const [, y, z] = wallAt(end); bar('roof_back_post', [end, y, z - 0.3], [end, y, skin(end, y)], wide)
  bar('roof_corner_post', [cx, cy, foot], [cx, cy, skin(cx, cy)], thick)
}

const boards = [['roof_catwalk_front', walk.front.y, walk.front.wide, walk.front.line.map(([x]) => x), walkAt], ['roof_catwalk_back', walk.back.y, walk.back.wide, spread(...walk.back.x, walk.back.rods), walkBack], ['roof_catwalk_lamp', walk.lamp.y, walk.lamp.wide, walk.lamp.line.map(([x]) => x), x => follow(walk.lamp.line, x)]]
// 手すりを付ける、通路の床の真ん中の線と、北の橋の上の両わきの線。
export const walkways = boards.flatMap(([name, y, wide, xs, z]) => sides.flatMap(side => (xs[0] ? sides.map(sx => xs.map(x => sx * x)) : [[...xs.slice(1).map(x => -x).reverse(), ...xs]]).map(line => ({ name, wide, line: line.map(x => [x, side * y, z(Math.abs(x))]) }))))
export const bridgeRails = bridge.x.map(x => [...bridge.top.slice(1).reverse().map(([y, z]) => [x, -y, z]), ...bridge.top.map(([y, z]) => [x, y, z])])
function drawWalks({ sheet, sx, sy }, add, fine) {
  for (const [name, y, wide, xs, z] of boards) {
    sheet(name, xs, x => [x, y - wide / 2, z(x)], x => [x, y + wide / 2, z(x)])
    for (const side of fine ? sides : [1]) sheet(name, xs, x => [x, y + side * wide / 2, z(x) - 0.2], x => [x, y + side * wide / 2, z(x) + 0.15])
  }
  const stand = (name, x, [w, deep, tall]) => { const at = [sx * x, sy * (walk.front.y - 0.12)], z = walkAt(x); block(add, name, [at[0] - w / 2, at[0] + w / 2], [at[1] - deep / 2, at[1] + deep / 2], [z + 0.05, z + 0.05 + tall], []) }
  for (const x of walk.boxes) stand('roof_box', x, walk.box)
  if (sx < 0) for (const x of walk.speakers) stand('roof_speaker', x, walk.speaker)
}

export const ropes = [...cables.list.map(([z, ...foot]) => { const top = mastAt(z), [dx, dy] = [foot[0] - top[0], foot[1] - top[1]], k = cables.gap / 2 / Math.hypot(dx, dy), off = [-dy * k, dx * k]; return ['mast_cable', [top, foot], [off, off], cables.wide] }), ['mast_stay', [stay.foot, stay.top], stay.apart, stay.wide]]
  .flatMap(([name, line, off, wide]) => sides.map(way => [name, ...line.map(([x, y, z], i) => [x + way * off[i][0], y + way * off[i][1], z]), wide]))

function drawMast({ bar, stack, sx, sy }, add, fine) {
  const n = fine ? 14 : 6, thick = z => follow(mast.wide, z), zs = fine ? [11.5, 12.3, 13.5, 15, 19, 23.5, 28, 32.5, 37, 41.5, 46, 51, 56, 61.5, 67, 73.5, 80, 86] : [11.5, 13.5, 19, 28, 37, 46, 67, 86]
  stack('mast_pillar', zs.map(z => [mastAt(z), thick(z)]), n); stack('mast_spire', mast.spire.map(([z, wide]) => [mastAt(z), wide]), fine ? 10 : 6)
  const { collar, ring: [round, ringZ], foot } = mast, disc = z => [mastAt(z), thick(z) + 0.9]
  if (fine) stack('mast_collar', [[mastAt(collar - 0.35), thick(collar)], disc(collar - 0.3), disc(collar + 0.1), [mastAt(collar + 0.15), thick(collar)]], n)
  const centre = mastAt(ringZ), on = (a, r) => { const [x, y] = [centre[0] + Math.cos(a) * r, centre[1] + Math.sin(a) * r]; return [x, y, skin(x, y) - 0.55] }, turn = i => i / 16 * Math.PI * 2
  for (let i = 0; i < 16; i++) { bar('roof_mast_ring', on(turn(i), round / 2), on(turn(i + 1), round / 2), 0.3, 0.55); if (i % 2) bar('roof_mast_ring', on(turn(i), 1.4), on(turn(i), round / 2), 0.2, 0.3) }
  const [x0, y0] = mast.axis[0]; stack('mast_foot', foot.map(([z, wide]) => [[x0, y0, z], wide]), 8)
  for (const [name, p, q, wide] of ropes) bar(name, p, q, wide)
  bar('mast_beam', beam.side, beam.long, beam.wide)
  const mid = (link.z[0] + link.z[1]) / 2, [x, y] = mastAt(mid), path = [[...link.ends[0], mid], [x, y, mid], [...link.ends[1], mid]]
  for (const [p, q] of pairs(path)) bar('side_corner_link', p, q, link.wide, link.z[1] - link.z[0])
}

const last = fold.tubes.length - 1, tubeEnd = i => mix(...fold.end, i / last), half = i => (fold.tubes[Math.min(last, i + 1)][0] - fold.tubes[Math.max(0, Math.min(last, i + 1) - 1)][0]) / 2
const soft = (line, t) => { const i = clamp(line.findIndex(([x]) => x >= t), 1, line.length - 1), [a, b] = [line[i - 1], line[i]], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1); return mix(a[1], b[1], k * k * (3 - 2 * k)) }
const tubeAt = ([, middle, end], t) => [soft([[0, middle], [0.4, middle], [0.68, middle + fold.rise], [0.86, middle + fold.rise * 0.6], [1, end]], t), soft([[0, 0.8], [0.3, 0.82], [0.62, 0.98], [0.9, 0.96], [1, 0.14]], t)]
function drawFold({ quad, bar, sheet }, fine) {
  const ts = fine ? [0, 0.2, 0.36, 0.44, 0.52, 0.6, 0.68, 0.78, 0.85, 0.9, 0.94, 0.97, 1] : [0, 0.4, 0.68, 0.9, 1], turns = spread(-90, 90, fine ? 7 : 3).map(a => a * Math.PI / 180), lidAt = (x, y) => foldAt(x, y) + 2.6
  fold.tubes.forEach((tube, i) => {
    const wide = half(i), at = (t, a) => {
      const [z, w] = tubeAt(tube, t), y = t * tubeEnd(i), tall = i ? soft([[0.3, 1.3], [0.62, 2], [0.88, 1.9], [1, 0.4]], t) : follow(skirt.foot, y, 2) + 0.4 - z
      return [i ? tube[0] + Math.sin(a) * w * wide : follow(skirt.foot, y) + 1.2 + Math.sin(a), y, z + tall * (1 - Math.cos(a))]
    }
    for (const [t, s] of pairs(ts)) pairs(turns).forEach(([a, b], k) => quad(i ? 'roof_fold_wave' : 'roof_fold_first', [at(t, a), at(s, a), at(s, b), at(t, b)], [t, k / (turns.length - 1), s, k / (turns.length - 1), s, (k + 1) / (turns.length - 1), t, (k + 1) / (turns.length - 1)]))
    const end = tubeEnd(i), [x, , low] = tube, foot = low + 0.7, top = foot + fold.arm_tall, corner = (y, z) => [x, y, z], arm = fold.arm
    if (i) { for (const [p, q, w] of [[corner(end - 1, foot), corner(arm, foot + 0.3), 0.32], [corner(end - 1, top), corner(arm, top), 0.32], [corner(end - 1, foot), corner(end - 1, top), 0.24], [corner(end + 3.4, foot), corner(end + 3.4, top), 0.24], [corner(end - 1, top), corner(end + 3.4, foot), 0.2], [corner(end + 3.4, foot), corner(arm, top), 0.2]]) bar('roof_fold_arm', p, q, w)
      quad('roof_fold_arm', [corner(end - 1, foot + 1.3), corner(arm, foot + 1.5), corner(arm, top), corner(end - 1, top)]) }
    quad('roof_fold_plate', [[x - 0.5, arm, foot], [x + 0.5, arm, foot], [x + 0.5, arm, top], [x - 0.5, arm, top]])
  })
  const xs = [fold.cage[1], ...fold.tubes.slice(1).map(([x]) => x)]; sheet('roof_fold_lid', xs, x => [x, 0, lidAt(x, 0)], x => [x, fold.arm, lidAt(x, fold.arm) + 1.4])
  sheet('roof_fold_lid', xs, x => [x, fold.arm - 0.4, foldAt(x, fold.arm) + 1.2], x => [x, fold.arm - 0.4, lidAt(x, fold.arm) + 1.4])

  const { foot, corner, section, crest } = skirt, vs = spread(0, 1, fine ? 25 : 9), edge = foot.at(-1)[0]
  const on = (v, [dx, h]) => { const b = v * edge; return [follow(foot, b) + dx * (1 - (dx < 0 ? 1 : 0.85) * v ** 3), v * mix(edge, corner, h), mix(follow(foot, b, 2), follow(crest, v * corner), h)] }
  for (const [a, b] of pairs(vs)) pairs(section).forEach(([p, q]) => quad('roof_fold_skirt', [on(a, p), on(b, p), on(b, q), on(a, q)], [a * corner, p[1], b * corner, p[1], b * corner, q[1], a * corner, q[1]]))
  const behind = section.at(-1); for (const [a, b] of pairs(vs)) for (const [k, l] of pairs(spread(0, 1, 5))) { const at = (v, t) => { const p = on(v, behind), x = mix(p[0], xs.at(-1), t); return [x, p[1], Math.max(lidAt(x, p[1]) + 1, mix(p[2], lidAt(xs.at(-1), p[1]) + 1, t ** 0.6))] }; quad('roof_fold_top', [at(a, k), at(b, k), at(b, l), at(a, l)]) }
}
function drawBogie({ bar, sy }, add) {
  const [long, wide] = bogie.size, top = bogie.z[1]
  for (const y of bogie.y) { for (const dx of [-1.2, 1.2]) bar('roof_fold_bogie', [bogie.x + dx, y, top - 0.1], [bogie.x + dx * 0.6, y, foldAt(bogie.x, y) + 2.4], 0.4); block(add, 'roof_fold_bogie', [bogie.x - long / 2, bogie.x + long / 2], [sy * y - wide / 2, sy * y + wide / 2], bogie.z, []) }
}

function drawBridge({ quad, bar }, fine) {
  const { x: [x0, x1], half: end, lattice, low, top, mesh, wide: [w, thin], girder } = bridge, high = y => follow(top, y), ys = spread(0, lattice, Math.round(lattice / mesh) + 1)
  for (const x of [x0, x1]) for (const [a, b] of pairs(ys)) {
    bar('roof_north_truss', [x, a, low], [x, b, low], w); bar('roof_north_truss', [x, a, high(a)], [x, b, high(b)], w)
    const mid = (a + b) / 2; bar('roof_north_truss', [x, a, high(a)], [x, mid, low], thin); bar('roof_north_truss', [x, mid, low], [x, b, high(b)], thin); for (const y of [mid, b]) bar('roof_north_truss', [x, y, low], [x, y, high(y)], thin)
  }
  for (const y of ys) for (const z of [low, high(y)]) bar('roof_north_truss', [x0, y, z], [x1, y, z], thin)
  if (!fine) quad('roof_north_truss', [[x1, 0, low + 0.9], [x1, lattice, low + 0.7], [x1, lattice, high(lattice) - 0.4], [x1, 0, high(0) - 0.6]])
  const at = (x, y, up) => [x, y, y === lattice ? up ? high(lattice) : low : girder[up]]
  for (const x of [x0, x1]) quad('roof_north_girder', [at(x, lattice, 0), at(x, end, 0), at(x, end, 1), at(x, lattice, 1)])
  for (const up of [0, 1]) quad('roof_north_girder', [at(x0, lattice, up), at(x0, end, up), at(x1, end, up), at(x1, lattice, up)])
}
function drawBridgeParts({ bar }, add) {
  const { x: [x0, x1], thick_posts, low, top, winch: [box, drum] } = bridge, x = (x0 + x1) / 2
  for (const y of thick_posts) bar('roof_north_truss', [x0, y, low], [x0, y, follow(top, Math.abs(y)) + 0.7], 0.4)
  block(add, 'roof_north_winch', [x0 + 0.3, x1 - 0.3], box, [low + 0.41, low + 2.32], []); bar('roof_north_winch', [x, drum[0], low + 1.57], [x, drum[1], low + 1.57], 1.7, 1.7, 10)
}

const upright = (add, name, x, [y0, y1], [z0, z1], uv) => add(name, [p3(x, y0, z0), p3(x, y1, z0), p3(x, y1, z1), p3(x, y0, z1)], uv)
function drawNorthScreen({ bar }, add) {
  const { x, y, z, panel: [p0, p1, low, high], clock_y, clocks, digit: [dz, dw, dh], frame, shelf: [s0, s1, sz, thick, deep], shelf_box: [by, bz, size], brace } = north
  upright(add, 'screen_north', x, y, z)
  block(add, 'screen_north_panel', [x, x + 0.9], [p0, p1], [low, high], ['bottom', 'high_y', 'high_x']); block(add, 'screen_north_frame', [x, x + 0.9], frame, [low, high], ['bottom', 'low_y', 'high_x'])
  for (const edge of [[z[1], high], [low, z[0]]]) upright(add, 'screen_north_frame', x + 0.02, [y[0] - 0.1, frame[0]], edge)
  upright(add, 'screen_north_back', x + 0.9, [p0, frame[1]], [low, high], [0, 0, frame[1] - p0, 0, frame[1] - p0, 1, 0, 1]); block(add, 'screen_north_frame', [x + 0.05, x + 0.9], [p1, frame[0]], [high - 0.05, high], ['bottom', 'low_y', 'high_y', 'high_x'])
  for (const [cz, wide] of clocks) upright(add, 'screen_north_clock', x - 0.06, [clock_y - wide / 2, clock_y + wide / 2], [cz - wide / 2, cz + wide / 2], cz === clocks[0][0] ? undefined : [2, 0, 3, 0, 3, 1, 2, 1])
  upright(add, 'screen_north_digit', x - 0.06, [clock_y - dw / 2, clock_y + dw / 2], [dz - dh / 2, dz + dh / 2])
  block(add, 'screen_north_shelf', [x - 0.4, x + 0.9], [s0, s1], [sz - thick / 2, sz + thick / 2], ['low_y', 'high_y', 'high_x']); block(add, 'screen_north_walk', [x - 0.4, x + 0.9], [s0, s1], [sz - thick / 2, sz + thick / 2], ['low_x', 'bottom', 'top']); block(add, 'screen_north_walk', [x + 0.9, x + deep], [s0, s1], [sz + thick / 2 - 0.06, sz + thick / 2], []); block(add, 'screen_north_shelf', [x + 0.4, x + 1.4], [by - size / 2, by + size / 2], [bz - size / 2, bz + size / 2], [])
  for (const side of sides) {
    const at = (px, py, pz) => [px, side * py, pz], [[y0, z0], [y1, z1], [y2, z2]] = brace, bottom = sz + thick / 2
    for (const [p, q] of [[at(96.6, 12.7, bridge.low), at(96.3, 13, bottom)], [at(97.6, 12.7, bridge.low), at(99.6, 13, bottom)], [at(96.45, 12.85, 28), at(98.5, 12.85, 28)], [at(96.45, 12.85, 28), at(99.6, 13, bottom)]]) bar('screen_north_leg', p, q, 0.3)
    for (const dx of [-0.45, 0.45]) { bar('screen_north_brace', at(97 + dx, y0, z0), at(97 + dx, y1, z1), 0.24); bar('screen_north_brace', at(97 + dx, y1, z1), at(97.8 + dx, y2, z2), 0.24) }
  }
}
function drawSouthScreen(add) {
  const { x, y, z: [low, high], shelf: [side, z, deep], wall: { rows, u: [inner, outer], lift }, band } = south, rim = 0.3
  upright(add, 'screen_south', x, [y, -y], [low, high])
  block(add, 'screen_south_frame', [x - 0.6, x - 0.04], [-y - rim, y + rim], [low - 0.15, high + rim], [])
  block(add, 'screen_south_shelf', [x - deep, x + 0.3], [-side, side], [z - 0.35, z], [])
  const stand = deckOf('south', '2F後'), draw = onDeck(add, stand), at = row => stand.line(row), profile = [[at(rows[0]).at - 0.05, at(rows[0]).floor - 0.4], ...spread(rows[0], rows[1], 6).map(row => [at(row).at, at(row).floor + lift]), [at(rows[1]).at, band]]
  draw.strip('screen_south_wall', profile, -inner, inner); for (const way of sides) draw.strip('wall_screen_back', profile, ...[way * inner, way * outer].sort((a, b) => a - b))
}

function drawLamps(add, fine) {
  const r = lights.size / 2, n = fine ? 8 : 4
  for (const { at, aim, name } of lamps) {
    const d = aim.map((v, i) => v - at[i]), long = Math.hypot(...d), [x, y, z] = d.map(v => v / long), flat = Math.hypot(x, y), s = [-y / flat, x / flat, 0], t = [-x * z / flat, -y * z / flat, flat], size = name === 'lamp_back_small' ? r * 0.7 : r
    const rim = i => { const a = (i + 0.5) / n * Math.PI * 2, [c, e] = [Math.cos(a) * size, Math.sin(a) * size]; return p3(...at.map((v, k) => v + s[k] * c + t[k] * e)) }
    if (fine) { add(name, [0, 1, 2, 3].map(rim)); add(name, [3, 4, 7, 0].map(rim)); add(name, [4, 5, 6, 7].map(rim)) } else add(name, [0, 1, 2, 3].map(rim))
  }
  const { post, box } = lights.rim
  for (const [x, y, z] of rimLamps) { const w = box / 2; block(add, 'lamp_rim', [x - w, x + w], [y - w, y + w], [z + post, z + post + box], []); if (fine) block(add, 'lamp_rim', [x - 0.06, x + 0.06], [y - 0.06, y + 0.06], [z, z + post], ['top', 'bottom']) }
}

export function build(add, fine) {
  for (const where of quarters) {
    const draw = brush(add, fine, where)
    drawDeck(draw, fine); drawEdge(draw, add, fine); drawTruss(draw); drawKeels(draw); drawBack(draw); drawWalks(draw, add, fine); drawMast(draw, add, fine)
    if (where[0] > 0) { drawFold(draw, fine); drawBogie(draw, add); drawBridge(draw, fine) }
  }
  const draw = brush(add, fine), [x, y, low, high, wide] = hung.black
  drawBridgeParts(draw, add); drawNorthScreen(draw, add); drawSouthScreen(add); drawLamps(add, fine)
  block(add, 'roof_black_hanger', [x - wide / 2, x + wide / 2], [-y - wide / 2, -y + wide / 2], [low, high], [])
}
