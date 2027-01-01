import { blocks, d, decks, dim, rowLine, stadium, toDeck, toPitch } from './geometry.js'
import { onDeck, pairs } from './pen.js'

const T = stadium.shell.stands, C = Object.fromEntries(Object.entries(T.colours.items).map(([key, text]) => [key, parseInt(text.slice(1), 16)]))
const STANDS = ['main', 'back', 'south', 'north'], behind = stadium.shell.chairs.riser_behind, [[, lowLast], [upFirst, lastRow]] = stadium.stands.tiers
const aisleName = { main: ['main_aisle_low', 'main_aisle_up'], back: ['back_aisle_low', 'back_aisle_up_steps'], south: ['south_aisles', 'south_aisles_rest'], north: ['north_aisles', 'north_aisles'] }
const stairName = { main: 'main_stairs', back: 'back_stairs', south: 'south_stairs', north: 'north_stairs' }
const each = (keys, colour) => Object.fromEntries(STANDS.flatMap(stand => keys.map(key => [`${stand}_${key}`, colour(key)])))
export const light = {
  ...each(['tread', 'riser'], key => C[key]), ...each(['end'], () => C.end), ...each(['walkway'], () => C.walk), ...each(['rear_wall'], () => C.rear),
  ...each(['front_wall_rest'], () => C.front_low), ...each(['upper_wall_rest', 'upper_wall_low'], () => C.upper_low), ...each(['upper_wall'], () => C.upper_band),
  ...Object.fromEntries(STANDS.flatMap(stand => aisleName[stand].flatMap(name => [[name, C.aisle], [`${name}_rest`, C.aisle]]))), ...Object.fromEntries(STANDS.flatMap(stand => [[stairName[stand], C.stairs], [`${stairName[stand]}_rest`, C.stairs]])),
  main_front_wall: C.front_band, main_front_wall_low: C.front_low, main_front_wall_rest: C.front_band, back_front_wall: C.back_band, back_front_wall_low: C.front_low, north_front_wall: C.front_band, north_front_wall_low: C.front_low, south_front_wall: C.south_band, south_front_wall_low: C.south_low,
  corner_front: C.end, south_rear_platform: C.rear, entrance: C.mouth, main_corner_ramp: C.board, main_corner_ramp_low: C.end, back_corner_ramp: C.board, back_corner_ramp_low: C.end, corner_passage: C.end, corner_passage_jamb: C.end, corner_passage_inside: C.dark, main_tunnel: C.tunnel, main_tunnel_box: C.tunnel
}

// 席の表から、スタンドと列ごとの、横に続く所（u の範囲）。席の間が widest までなら通路（区画の端の余りも入る）。メインとバックの端は、となりのスタンドの同じ列まで stand_gap をつなぐ。
// 2階の前の壁の前の面の s。13列目の椅子の線から upper_back だけ前。線の無い所の壁と、13列目の踏み面の前の縁（壁の裏）に使う。線のある所の13列目は、線の壁の裏から始める。
const wallS = stand => rowLine(upFirst, stand).at - T.wall.upper_back
// 12列目の踏み面の後ろ（横の通路の前の縁）は、dims に walk_edge があればそこまで延ばす（メインは列を前へ詰めたが、通路の縁は写真の線のまま）。
export const tread = (stand, row) => { const { at, floor } = rowLine(row, stand), deep = dim(row >= upFirst ? 'row_depth_upper' : 'row_depth', stand); return { at, floor, front: row === 1 ? 0 : row === upFirst ? wallS(stand) + T.wall.upper_thick : at - deep + behind, back: row === lowLast ? Math.max(at + behind, dim('walk_edge', stand) ?? 0) : at + behind } }
// 曲がった板では、帯ごとに折れ目の u がずれると、踏み面と上がる面の間にすき間ができて向こうが見える。段の帯は、細かい3Dでは同じ u の目（2 m）で折る。
const pieces = (a, b, fine) => { const step = 2, cuts = []; if (fine) for (let u = (Math.floor(a / step) + 1) * step; u < b - 1e-6; u += step) cuts.push(u); return pairs([a, ...cuts, b]) }
function gridded(add, deck, fine) {
  const pen = onDeck(add, deck)
  const band = (name, p0, p1, a, b) => { for (const [p, q] of pieces(a, b, fine)) pen.band(name, p0, p1, p, q) }
  return { ...pen, band, strip: (name, profile, a, b) => { for (const [p, q] of pairs(profile)) band(name, p, q, a, b) } }
}
const seats = new Map()
for (const b of blocks) for (const [row, { runs }] of b.lines) { const key = `${b.stand}:${row}`; seats.set(key, [...seats.get(key) ?? [], ...runs.map(r => [r.right - r.pitch / 2, r.left + r.pitch / 2])]) }
const neighbour = { main: [['south', 'left'], ['north', 'right']], back: [['north', 'left'], ['south', 'right']] }, blank = (stand, row) => stand === 'south' && !!stadium.holes.south && row >= stadium.holes.south.rows[0]
const table = new Map()
// 椅子の無い灰色の段（holes.main_step）は、通路の外から、その前の列の端まで踏み面を続ける。
function bare(stand, row) {
  const step = stand === 'main' && stadium.holes.main_step
  if (!step || row < step.rows[0] || row > step.rows[1]) return []
  const edge = Math.max(...(seats.get(`${stand}:${step.rows[0] - 1}`) ?? []).map(([, b]) => b))
  return [[step.u[0] + d.aisle_width / 2, Math.min(step.u[1], edge)]]
}
// 記者席の箱の下（holes.main の列）は、席の端から press_half まで踏み面を続ける。箱の端と席の端の間に床の無い所を残さない。
function press(stand, row) {
  const box = stand === 'main' && stadium.holes.main, list = seats.get(`${stand}:${row}`) ?? [], half = d.press_half, out = []
  if (!box || row < box.rows[0] || row > box.rows[1]) return out
  const inner = list.filter(([a]) => a > 0).map(([a]) => a), outer = list.filter(([, b]) => b < 0).map(([, b]) => b)
  if (inner.length && Math.min(...inner) > half + 0.05) out.push([half, Math.min(...inner)])
  if (outer.length && Math.max(...outer) < -half - 0.05) out.push([Math.max(...outer), -half])
  return out
}
// 席の表で椅子だけを抜き、床は残る所（plan.cuts）。箱席の前と後ろの列（seat_box の13・17列目）と、メイン2階 x 31.5〜38.6 の17列目。その列の、切れ目にかかる椅子と椅子の間を踏み面でつなぐ（抜くと下が見える）。
const FLOOR_CUTS = ['seat_box', 'main_up_row17']
const floorCuts = Object.fromEntries(STANDS.map(stand => [stand, stadium.plan.cuts.filter(c => FLOOR_CUTS.includes(c.corner) && c.poly).map(c => ({ rows: c.rows, u: c.poly.map(([x, y]) => toDeck(decks[stand], { x, y })) })).filter(c => { const runs = [...Array(c.rows[1] - c.rows[0] + 1)].flatMap((_, k) => seats.get(`${stand}:${c.rows[0] + k}`) ?? []), lo = Math.min(...runs.map(r => r[0])), hi = Math.max(...runs.map(r => r[1])); return runs.length && c.u.every(p => p.s > 0 && p.s < 40 && p.u > lo - 2 && p.u < hi + 2) }).map(c => ({ rows: c.rows, u: [Math.min(...c.u.map(p => p.u)), Math.max(...c.u.map(p => p.u))] }))]))
const keepFloor = (stand, row, p, q) => floorCuts[stand].some(c => row >= c.rows[0] && row <= c.rows[1] && q > c.u[0] && p < c.u[1])
// 車いす席の台（plan.platforms）の列（rows）は、台の u の範囲も席と同じに数える。台の横の縦の通路が残り、台の下の段も続く（席の表で椅子を抜いた所に穴が開かない）。
// 表の u の範囲に、まだ椅子が残る所（メインの区画の端は表の通路と合わない）は、椅子の端から 0.15 m 離れた所までにする（座った人の体を壁に入れない）。
const seatFree = p => { const runs = []; for (let r = p.rows[0]; r <= p.rows[1]; r++) runs.push(...(seats.get(`${p.stand}:${r}`) ?? []).map(([x, y]) => [x - 0.15, y + 0.15])); const free = runs.reduce((left, [m, n]) => left.flatMap(([a, b]) => [[a, Math.min(b, m)], [Math.max(a, n), b]].filter(([x, y]) => y - x > 0.01)), [p.u]); return free.reduce((best, r) => !best || r[1] - r[0] > best[1] - best[0] ? r : best, null) }
export const platforms = (stadium.plan.platforms?.items ?? []).map(p => ({ ...p, u: seatFree(p) ?? p.u })).filter(p => p.u[1] - p.u[0] > 1)
const onPlatform = (stand, row) => platforms.filter(p => p.stand === stand && row >= p.rows[0] && row <= p.rows[1]).map(p => [p.u[0], p.u[1]])
function spansOf(stand, row) {
  const list = [...seats.get(`${stand}:${row}`) ?? [], ...bare(stand, row), ...press(stand, row), ...onPlatform(stand, row)].toSorted((p, q) => p[0] - q[0]), out = []
  for (const [a, b] of list) {
    const last = out.at(-1), gap = last ? a - last[1] : Infinity
    if (gap < 1e-3) { last[1] = b; continue }
    if (gap <= T.aisle.widest) out.push([last[1], a, 'aisle'])
    else if (last && (blank(stand, row) || keepFloor(stand, row, last[1], a))) out.push([last[1], a, 'seat'])
    out.push([a, b, 'seat'])
  }
  for (const [other, side] of neighbour[stand] ?? []) {
    const far = table.get(`${other}:${row}`), { at } = tread(stand, row)
    if (!out.length || !far?.length) continue
    const u = toDeck(decks[stand], toPitch(decks[other], side === 'left' ? far.at(-1)[1] : far[0][0], at)).u
    if (side === 'left' && out[0][0] - u > 0 && out[0][0] - u < d.stand_gap + 0.4) out.unshift([u, out[0][0], 'gap'])
    if (side === 'right' && u - out.at(-1)[1] > 0 && u - out.at(-1)[1] < d.stand_gap + 0.4) out.push([out.at(-1)[1], u, 'gap'])
  }
  return out
}
for (const stand of ['south', 'north', 'main', 'back']) for (let row = 1; row <= lastRow; row++) table.set(`${stand}:${row}`, spansOf(stand, row))
// となりの列の端が短い列（南の23列は席が 2 m ほど手前で終わる）は、gap が付かず、隅の下が空く（下に何も無いので穴になる）。前後の列に gap があれば、その幅の平均だけ同じ向きに足す。
for (const stand of ['main', 'back']) for (let row = 2; row < lastRow; row++) for (const first of [true, false]) {
  const end = list => list.length ? (first ? list[0] : list.at(-1)) : null, here = table.get(`${stand}:${row}`), [p, n] = [row - 1, row + 1].map(r => end(table.get(`${stand}:${r}`)))
  if (!here.length || end(here)[2] === 'gap' || p?.[2] !== 'gap' || n?.[2] !== 'gap') continue
  const w = (p[1] - p[0] + n[1] - n[0]) / 2
  if (first) here.unshift([here[0][0] - w, here[0][0], 'gap']); else here.push([here.at(-1)[1], here.at(-1)[1] + w, 'gap'])
}
export const spans = (stand, row) => table.get(`${stand}:${row}`) ?? []
const merged = list => list.map(([a, b]) => [a, b]).toSorted((p, q) => p[0] - q[0]).reduce((out, [a, b]) => { const last = out.at(-1); if (last && a - last[1] < 1e-3) last[1] = Math.max(last[1], b); else out.push([a, b]); return out }, [])
export const minus = (ranges, holes) => holes.reduce((left, [p, q]) => left.flatMap(([a, b]) => [[a, Math.min(b, p)], [Math.max(a, q), b]].filter(([x, y]) => y - x > 0.01)), ranges)
const cover = (stand, row) => merged(spans(stand, row)), both = (list, [a, b]) => list.map(([p, q]) => [Math.max(a, p), Math.min(b, q)]).filter(([p, q]) => q - p > 0.01)

// 写真の線（shell.stands.lines。proof の線の写し）を、そのまま上の前の縁にする。点ごとに板の u を出し、u が増える向きにそろえる。
const outward = ([ax, ay], [bx, by]) => { const l = Math.hypot(bx - ax, by - ay), n = [(by - ay) / l, -(bx - ax) / l]; return n[0] * (ax + bx) + n[1] * (ay + by) < 0 ? [-n[0], -n[1]] : n }
function samples(deck, line, step = 1) {
  const pts = []
  for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = 0; j < n; j++) pts.push(a.map((v, k) => v + (b[k] - v) * j / n)) }
  pts.push(line.at(-1))
  const list = pts.map(p => ({ p, ...toDeck(deck, { x: p[0], y: p[1] }) }))
  return list[0].u > list.at(-1).u ? list.reverse() : list
}
const P = (p, z, [nx, ny] = [0, 0], off = 0) => ({ x: p[0] + nx * off, y: p[1] + ny * off, z }), lerp = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t)
// 帯は線から band だけ下がる前の面と、外へ thick の笠。その下は low の名前で foot まで（holes の u では、口の上 top まで）。笠の裏は back の高さまで下がる。
function ribbon(add, deck, line, { name: given, low, band, thick, foot, back, holes = [], step, recess = 0, floor = false, inside, outName }) {
  const list = samples(deck, line, step)
  for (let i = 0; i + 1 < list.length; i++) {
    const A = list[i], B = list[i + 1], mid = (A.u + B.u) / 2, name = inside && (mid < inside[0] - 1e-6 || mid > inside[1] + 1e-6) ? outName : given,   // 線の外へ延ばした所（inside の u の外）は outName
    n = outward(A.p, B.p), face = (nm, a, b, ta, tb, ba, bb, r = 0) => add(nm, [P(a, ba, n, r), P(b, bb, n, r), P(b, tb, n, r), P(a, ta, n, r)])
    face(name, A.p, B.p, A.p[2], B.p[2], A.p[2] - band, B.p[2] - band)
    // recess：帯の下の壁を奥へ引っ込める（帯の下の面と、線の両端のふたも張る）。
    // 線が折れる点では、となりの区間の奥の壁と帯の下の面を、両方の区間の奥の線の交わる点（留め）で突き合わせる。区間ごとにずらすだけだと、外へ折れる所に「折れの角度×引っ込み」のすき間（北の u 21.4 で 0.18 m、外が見えた）、内へ折れる所に重なり（南でちらつき）ができる。
    const miter = (p, q) => { const k = 1 + p[0] * q[0] + p[1] * q[1]; return [(p[0] + q[0]) / k, (p[1] + q[1]) / k] }, na = i > 0 ? miter(outward(list[i - 1].p, A.p), n) : n, nb = i + 2 < list.length ? miter(n, outward(B.p, list[i + 2].p)) : n
    const nt = t => [na[0] + (nb[0] - na[0]) * t, na[1] + (nb[1] - na[1]) * t], deep = (t1, t2, bottom) => { const a = lerp(A.p, B.p, t1), b = lerp(A.p, B.p, t2); add(low, [P(a, bottom, nt(t1), recess), P(b, bottom, nt(t2), recess), P(b, b[2] - band, nt(t2), recess), P(a, a[2] - band, nt(t1), recess)]) }
    if (recess) { add(low, [P(A.p, A.p[2] - band), P(A.p, A.p[2] - band, na, recess), P(B.p, B.p[2] - band, nb, recess), P(B.p, B.p[2] - band)]); if (floor) add(low, [P(A.p, foot + 0.035), P(B.p, foot + 0.035), P(B.p, foot + 0.035, nb, recess), P(A.p, foot + 0.035, na, recess)]); for (const [k, E] of [[0, A], [list.length - 2, B]]) if (i === k) add(low, [P(E.p, foot), P(E.p, foot, n, recess), P(E.p, E.p[2] - band, n, recess), P(E.p, E.p[2] - band)]) }
    add(name, [P(A.p, A.p[2]), P(B.p, B.p[2]), P(B.p, B.p[2], n, thick), P(A.p, A.p[2], n, thick)])
    if (back !== undefined) add(low, [P(A.p, A.p[2], n, thick), P(B.p, B.p[2], n, thick), P(B.p, back, n, thick), P(A.p, back, n, thick)])
    const at = u => Math.min(1, Math.max(0, (u - A.u) / (B.u - A.u)))
    let t0 = 0
    for (const [p, q, top] of [...holes.filter(([p, q]) => q > A.u && p < B.u), [Infinity, Infinity]]) {
      const t1 = at(p), t2 = at(q)
      if (t1 > t0) deep(t0, t1, foot)
      if (t2 > t1 && top !== null) deep(t1, t2, top)
      t0 = Math.max(t0, t2)
    }
  }
  return list
}
const reach = list => [list[0].u, list.at(-1).u]
const sAt = (list, u) => { const k = Math.max(1, list.findIndex(q => q.u >= u)), a = list[k - 1], b = list[k] ?? a; return b.u > a.u ? a.s + (b.s - a.s) * Math.min(1, Math.max(0, (u - a.u) / (b.u - a.u))) : a.s }

// 入口 A〜P：2階の前の壁の下の口。区画の真ん中から shift だけ右。
const blockUpper = stand => dim('block_upper', stand)
export const entrances = STANDS.flatMap(stand => T.entrance.at.map((k, i) => { const seen = T.entrance.seen?.[stand], u = seen?.index === i ? seen.u : k * blockUpper(stand) - T.entrance.shift; return { stand, letter: T.entrance.names[stand][i], u0: u - T.entrance.wide / 2, u1: u + T.entrance.wide / 2 } }))
export const upperWall = {}

const FRONT = { main: { beam: 0.9, deep: 1.6, post: 0.6 }, south: { beam: 0.9, deep: 1.6, post: 0.6, end: 1, cut: 'sw' }, north: { beam: 0.9, deep: 1.6, post: 0.6, end: 0, cut: 'nw' } }
const uIn = (stand, p) => toDeck(decks[stand], { x: p[0] ?? p.x, y: p[1] ?? p.y }).u
const mainEnd = end => { const all = cover('main', 1); return toPitch(decks.main, end ? all[0][0] : all.at(-1)[1], 0) }
const pitRange = stand => { const f = FRONT[stand]; if (!f) return null; const all = cover(stand, 1); if (!all.length) return null; if (!f.cut) return [all[0][0], all.at(-1)[1]]; const edge = stadium.plan.cuts.find(c => c.corner === f.cut)?.edge; if (!edge) return null; const e = uIn(stand, edge[0]), m = uIn(stand, mainEnd(f.end)); return f.end ? [e, m] : [m, e] }
// 線の外の梁（メインの端と隅）の上の高さは、メインの前の壁の線のその側の端の高さ（front_wall_top にすると、線の端で 0.18 m の段ができた。写真の梁は1本の高さ）。
const frontEnds = (() => { const pts = Object.values(T.lines.main_front_wall ?? {}).flat().flat(); return pts.length ? [pts.reduce((m, q) => q[0] < m[0] ? q : m)[2], pts.reduce((m, q) => q[0] > m[0] ? q : m)[2]] : [d.front_wall_top, d.front_wall_top] })()
const beamTop = (stand, u) => stand === 'south' ? frontEnds[0] + 0.02 : stand === 'north' ? frontEnds[1] + 0.02 :   /* 南北の隅の梁は 2 cm 上（メインの梁と斜めに重なる笠を同じ高さにしない） */ stand === 'main' ? frontEnds[toPitch(decks.main, u, 0).x < 0 ? 0 : 1] : d.front_wall_top
// メインの前の壁の線を門の始めまで延ばした（frontLines）ので、南と北の隅の梁は、門の始め（plan.cuts の edge の1点目）より先を張らない。
const hidden = stand => { const f = FRONT[stand]; if (!f?.cut) return []; const all = cover(stand, 1), edge = stadium.plan.cuts.find(c => c.corner === f.cut)?.edge, m = edge ? uIn(stand, edge[0]) : uIn(stand, mainEnd(f.end)), out = [f.end ? [m, all.at(-1)[1] + 1] : [all[0][0] - 1, m]]
  for (const g of Object.values(GATES)) { if (!g || stand !== 'north' || g.run[0] !== 'n') continue;   // 南は門の前に残りの面が要る（south_front_wall_rest はここにしか無い）
    const e = uIn(stand, g.pts.at(-1)), o = uIn(stand, g.pts[0]); out.push(o > e ? [e, all.at(-1)[1] + 1] : [all[0][0] - 1, e]) }
  return out }
const RECESS = 2.0, UPPER_BAND = 1.0, PANELS = STANDS
const frontLines = stand => { const lines = Object.values(T.lines[`${stand}_front_wall`] ?? {}).flat(); if (stand !== 'main') return lines; return lines.map(line => { let out = line; for (const g of [GATES.sw, GATES.nw]) { if (!g) continue; const p = g.pts[0]; for (const [end, next, at] of [[out[0], out[1], 'start'], [out.at(-1), out.at(-2), 'end']]) { const far = Math.hypot(end[0] - p[0], end[1] - p[1]); if (far < 12 && far > 0.05 && Math.hypot(next[0] - p[0], next[1] - p[1]) > far) out = at === 'start' ? [[p[0], p[1], end[2] - 0.05], ...out] : [...out, [p[0], p[1], end[2] - 0.05]] } } if (out === line) return line; const us = line.map(q => toDeck(decks.main, { x: q[0], y: q[1] }).u); return Object.assign(out, { inside: [Math.min(...us), Math.max(...us)] }) }) }   // 延ばした所は線の外なので _rest の名前（ribbon の inside）。門の端では 5 cm 下げる（北・南の1列目の床と同じ高さで重なるので）
const ends = {}
function walls(add, fine) {
  const walk = d.walk_floor, { band, thick, upper_thick } = T.wall, upper_band = UPPER_BAND, step = fine ? 1 : 4
  for (const stand of STANDS) {
    const deck = decks[stand], draw = gridded(add, deck, fine), first = tread(stand, 1), top13 = tread(stand, upFirst), rest = `${stand}_upper_wall_rest`, s = wallS(stand)
    const pit = FRONT[stand], whole = pit && !pit.cut, fb = whole ? pit.beam : band, inPit = pitRange(stand)
    const front = frontLines(stand).map(line => reach(ribbon(add, deck, line, { name: `${stand}_front_wall`, inside: line.inside, outName: `${stand}_front_wall_rest`, low: `${stand}_front_wall_low`, band: fb, thick, foot: 0, back: first.floor, step, recess: whole ? pit.deep : 0, floor: whole })))
    const restOf = minus(minus(cover(stand, 1), front), hidden(stand)), pieces2 = inPit ? [...minus(restOf, [inPit]).map(r => [...r, false]), ...(whole ? both(restOf, inPit) : minus([inPit], [...front, ...hidden(stand)])).map(r => [...r, true])] : restOf.map(r => [...r, false])   // 隅の梁は、1列目の席の無い所（帯の低い端の手前）も切らずに張る
    for (const [a, b, here] of pieces2) {
      if (!here) { draw.band(`${stand}_front_wall_rest`, [0, 0], [0, d.front_wall_top], a, b); draw.band(`${stand}_front_wall_rest`, [0, d.front_wall_top], [-thick, d.front_wall_top], a, b); continue }
      const top = beamTop(stand, (a + b) / 2), zb = top - pit.beam, r = pit.deep, rest = 'main_front_wall_rest', low = 'main_front_wall_low'   // 南と北の隅の分も、メインから続く梁なのでメインの名前
      draw.band(rest, [0, zb], [0, top], a, b); draw.band(rest, [0, top], [-thick, top], a, b); draw.band(rest, [0, zb], [r, zb], a, b); draw.band(low, [r, 0], [r, zb], a, b); draw.band(low, [r, 0.035], [0, 0.035], a, b)
      const all1 = cover(stand, 1)
      for (const u of [a, b]) if (Math.abs(u - all1[0][0]) > 0.01 && Math.abs(u - all1.at(-1)[1]) > 0.01) draw.fin(low, u, [[0, 0], [r, 0], [r, zb], [0, zb]])   // 列の端は、段の端の面（_end）がふさぐ
    }
    if (pit) for (const [a, b, kind] of spans(stand, 1)) if (kind === 'aisle' && inPit && (a + b) / 2 > inPit[0] && (a + b) / 2 < inPit[1]) { const u = (a + b) / 2; onDeck(add, deck).box(`${stand}_end`, [u - pit.post / 2, u + pit.post / 2], [0.2, pit.deep], [0, beamTop(stand, u) - pit.beam], ['bottom', 'top', 'back']) }
    const holes = entrances.filter(e => e.stand === stand).map(e => [e.u0, e.u1, walk + T.entrance.high]), lists = []
    const upper = Object.values(T.lines[`${stand}_upper_wall`] ?? {}).flat().map(line => { const list = ribbon(add, deck, line, { name: `${stand}_upper_wall`, low: `${stand}_upper_wall_low`, band: upper_band, thick: upper_thick, foot: walk, back: top13.floor, holes, step, recess: T.wall.upper_recess ?? RECESS }); lists.push(list); return reach(list) })
    // 階段の上の口（線と線の間の短い切れ目）の壁は、両側の線の壁と同じ面に置く。s（線の無い所の壁）に下げると、両側に線の壁との段ができ、その横から2階の下を通って外が見える（メインで 1.1 m）。
    const gaps = []
    for (const [a, b] of minus(merged([...cover(stand, lowLast), ...cover(stand, upFirst)]), upper)) {
      const left = upper.findIndex(([, q]) => Math.abs(q - a) < 0.05), right = upper.findIndex(([p]) => Math.abs(p - b) < 0.05), open = b - a < T.stairs.opening && left >= 0 && right >= 0, top = open ? top13.floor : d.upper_front_top
      // 線の外の端（隅の側）の壁も、となりの線の端と同じ面に置く。s に戻すと、線の端との段（メインの南の端で 0.37 m）の横から外が見える。
      const at = left >= 0 && right >= 0 ? (sAt(lists[left], a) + sAt(lists[right], b)) / 2 : left >= 0 ? sAt(lists[left], a) : right >= 0 ? sAt(lists[right], b) : s
      if (at !== s) gaps.push([a, b, at])
      const r = T.wall.upper_recess ?? RECESS, zb = top - upper_band, lr = at + r
      for (const [p, q] of minus([[a, b]], holes)) draw.band(rest, [lr, walk], [lr, walk + T.entrance.high], p, q)
      const zs = stand === 'south' || stand === 'north' ? zb + 0.05 : zb, ct = open ? top - 0.02 : top   // 隅で南北とメイン・バックの帯の下の面が重なるので南北は 2 cm 上。階段の上の口の笠は13列目の踏み面と同じ高さなので 2 cm 下
      draw.band(rest, [lr, walk + T.entrance.high], [lr, zs], a, b); draw.band(rest, [lr, zs], [at, zs], a, b); draw.band(rest, [at, zb], [at, ct], a, b); draw.band(rest, [at, ct], [at + upper_thick, ct], a, b)
      const row13 = cover(stand, upFirst), f13 = tread(stand, upFirst).front
      // 13列目の端の面（_end）がある所は、同じ面に重ねないよう 3 cm 内側に、引っ込みの奥まで張る（隅で引っ込みの横から外が見えないように）
      for (const u of [a, b]) { const atEnd = row13.some(([p, q]) => Math.abs(u - p) < 0.01 || Math.abs(u - q) < 0.01), w = atEnd ? u + (u === a ? 0.03 : -0.03) : u; draw.fin(rest, w, [[at, walk], [lr, walk], [lr, zs], [at, zs]]) }
    }
    upperWall[stand] = u => { const list = lists.find(l => u >= l[0].u && u <= l.at(-1).u), gap = gaps.find(([a, b]) => u >= a && u <= b); return list ? sAt(list, u) : gap ? gap[2] : s }
    const doors = []
    if (stand === 'main') {
      const sh = shapeOf(stand), run = (top13.floor - walk) / sh.slope, cs = stairs.filter(t => t.stand === stand).map(t => t.centre), wall = merged([...cover(stand, lowLast), ...cover(stand, upFirst)])
      for (let k = 0; k + 1 < cs.length; k++) {
        const [p, q] = [cs[k] + 0.4, cs[k + 1] - 0.4], body = sh.way > 0 ? cs[k + 1] + sh.du - run : cs[k] + sh.du + run, [f0, f1] = sh.way > 0 ? [p, body - 0.3] : [body + 0.3, q], w = Math.min(0.4 * (cs[k + 1] - cs[k]), f1 - f0 - 0.6), m = (f0 + f1) / 2
        if (w > 1 && !holes.some(([a, b]) => b > m - w / 2 && a < m + w / 2) && wall.some(([a, b]) => a <= m - w / 2 && b >= m + w / 2)) doors.push([m - w / 2, m + w / 2])
      }
      for (const [a, b] of doors) onDeck(add, deck).band('entrance', [upperWall[stand]((a + b) / 2) + (T.wall.upper_recess ?? RECESS) - 0.02, walk + 0.02], [upperWall[stand]((a + b) / 2) + (T.wall.upper_recess ?? RECESS) - 0.02, walk + T.entrance.high], a, b)
    }
    if (PANELS.includes(stand)) {
      const r = T.wall.upper_recess ?? RECESS, zb = d.upper_front_top - upper_band, box = onDeck(add, deck).box, posts = spans(stand, upFirst).filter(([, , kind]) => kind === 'aisle').map(([a, b]) => [(a + b) / 2 - 0.4, (a + b) / 2 + 0.4])
      for (const [a, b] of posts) { const s = upperWall[stand]((a + b) / 2); box(`${stand}_end`, [a, b], [s + 0.05, s + 0.85], [walk, zb], ['bottom', 'top']) }
      const ledge = onDeck(add, deck), z0 = walk + 0.42, z1 = walk + 0.48
      for (const [a, b] of minus(merged([...cover(stand, lowLast), ...cover(stand, upFirst)]), [...holes, ...posts, ...doors])) {
        for (const [p, q] of pieces(a, b, true)) { const s = upperWall[stand]((p + q) / 2) + r; ledge.band(`${stand}_end`, [s - 0.17, z0], [s - 0.17, z1], p, q); ledge.band(`${stand}_end`, [s - 0.17, z1], [s, z1], p, q) }   // 出は 0.17（0.14 だと、隅で15列目の上がる面（corner_front、地面から）と同じ面に重なった）
      }
    }    const all = merged([...cover(stand, lowLast), ...cover(stand, upFirst)]); ends[stand] = [all[0][0], all.at(-1)[1]]
  }
  // 隅で、となりのスタンドの横の通路と2階の前の壁の端どうしを、床と壁でつなぐ（くさび形のすき間から外が見えないように）。
  const pt = (stand, u, s, z) => ({ ...toPitch(decks[stand], u, s), z }), top = d.upper_front_top
  for (const [A, B, i, j] of [['main', 'south', 0, 1], ['main', 'north', 1, 0], ['back', 'north', 0, 1], ['back', 'south', 1, 0]]) {
    const uA = ends[A][i], uB = ends[B][j], sA = upperWall[A](uA), sB = upperWall[B](uB), bA = tread(A, lowLast), bB = tread(B, lowLast)
    if (Math.hypot(pt(A, uA, sA, 0).x - pt(B, uB, sB, 0).x, pt(A, uA, sA, 0).y - pt(B, uB, sB, 0).y) > 6) continue
    // 端どうしを1本の直線でつなぐと、隅の弧より前（ピッチ側）へふくらみ、12列目の端の席に通路の上がる面が入る（5 m で約 0.2 m）。B の板の上で u と s を割ってつなぐ。
    const inB = (u, s) => toDeck(decks[B], pt(A, u, s, 0)), f0 = { u: uB, s: bB.back }, f1 = inB(uA, bA.back), g0 = { u: uB, s: sB }, g1 = inB(uA, sA), n = 8, w0 = { u: uB, s: sB + 0.03 }, w1 = inB(uA, sA + 0.03), r0 = { u: uB, s: bB.back - 0.06 }, r1 = inB(uA, bA.back - 0.06)   // 壁は両方の壁の端に重なるので 3 cm 奥
    const on = (a, b, k, z) => pt(B, a.u + (b.u - a.u) * k / n, a.s + (b.s - a.s) * k / n, z)
    for (let k = 0; k < n; k++) {
      add(`${A}_upper_wall_rest`, [on(w0, w1, k + 1, walk), on(w0, w1, k, walk), on(w0, w1, k, top), on(w0, w1, k + 1, top)])
      add(`${A}_walkway`, [on(f0, f1, k + 1, walk - 0.04), on(g0, g1, k + 1, walk - 0.04), on(g0, g1, k, walk - 0.04), on(f0, f1, k, walk - 0.04)])   // 両方のスタンドの通路の端に重なるので、4 cm 下げる（同じ高さだとちらつく）
      add(`${A}_walkway`, [on(r0, r1, k + 1, bA.floor), on(r0, r1, k, bB.floor), on(r0, r1, k, walk), on(r0, r1, k + 1, walk)])   // 前の面は両方の通路の前の面に重なるので 3 cm 手前
    }
  }
  for (const e of entrances) { const s = upperWall[e.stand]((e.u0 + e.u1) / 2) + (T.wall.upper_recess ?? RECESS); onDeck(add, decks[e.stand]).box('entrance', [e.u0, e.u1], [s, s + T.entrance.deep], [walk + 0.02, walk + T.entrance.high], ['front']) }   // 床は通路の床より 2 cm 上（同じ高さで重なるとちらつく）
}

// 縦の通路のうち、写真の線（各列の段の前の角）がある通路だけを線の名前にし、ほかは _rest。線の無い名前は全部その名前。
const lineRanges = (stand, runs) => Object.values(runs).map(lines => { const at = lines.flat().map(p => toDeck(decks[stand], { x: p[0], y: p[1] })), us = at.map(q => q.u), ss = at.map(q => q.s); return [Math.min(...us), Math.max(...us), Math.min(...ss), Math.max(...ss)] })
const aisleLines = { main: [T.lines.main_aisle_low, null], back: [T.lines.back_aisle_low, null], south: [T.lines.south_aisles && { low: T.lines.south_aisles.low }, null], north: [null, null] }
const aisleRanges = Object.fromEntries(STANDS.map(stand => [stand, aisleLines[stand].map(runs => runs ? lineRanges(stand, runs) : null)]))
function aisleOf(stand, row, a, b, kind, front, back) {
  const tier = row >= upFirst ? 1 : 0, name = aisleName[stand][tier], ranges = aisleRanges[stand][tier]
  if (!ranges) return name
  return kind === 'aisle' && ranges.some(([p, q, s0, s1]) => b > p - 0.3 && a < q + 0.3 && front < s1 + 0.3 && back > s0 - 0.3) ? name : `${name}_rest`
}

// 曲がった板では、踏み面と上がる面の継ぎ目に数 mm のすき間が残る。踏み面を前後に LAP だけ重ねて、継ぎ目を上から見えなくする。
const LAP = 0.03
// 南と北の列の端が、となり（メイン・バック）の同じ列の席の踏み面の上まで来る所（席の表で隅の席が重なる）は、南北の踏み面を張らない。同じ高さで重なるとちらつく。
const meets = { south: [['main', 1, 0], ['back', 0, 1]], north: [['main', 0, 1], ['back', 1, 0]] }
const trim = (stand, row, a, b) => (meets[stand] ?? []).reduce((r, [A, high, last]) => { if (!r) return r; const all = spans(A, row), seat = all.filter(([, , k]) => k !== 'gap'); if (!seat.length || (last ? all.at(-1) : all[0])[2] !== 'gap') return r;   /* となりの gap の踏み面が無い列は切らない（切ると穴になる） */ const t = tread(A, row), u = toDeck(decks[stand], toPitch(decks[A], last ? seat.at(-1)[1] : seat[0][0], (t.front + t.back) / 2)).u, [p, q] = high ? [r[0], Math.min(r[1], u - 0.6)] : [Math.max(r[0], u + 0.6), r[1]]   /* 板どうしが斜めなので 0.6 m 手前まで（その先はとなりの gap の踏み面がふさぐ） */; return q - p > 0.01 ? [p, q] : null }, [a, b])
// 段：踏み面、前の列から上がる面、列の端の横の面、通路の中の段。前の列が無い所は地面から上げる（四隅の前の縁）。
function steps(add, fine) {
  for (const stand of STANDS) {
    const draw = gridded(add, decks[stand], fine)
    for (let row = 1; row <= lastRow; row++) {
      const { floor, front, back } = tread(stand, row), here = cover(stand, row)
      const next = row === lowLast ? d.walk_floor : row < lastRow ? tread(stand, row + 1).floor : null
      for (const [a, b, kind] of fine ? spans(stand, row) : here) {
        const name = kind && kind !== 'seat' ? aisleOf(stand, row, a, b, kind, front, back) : `${stand}_tread`
        const kept = trim(stand, row, a, b), dz = kept && (kept[0] !== a || kept[1] !== b) ? 0.06 : kind === 'gap' ? 0.02 : 0   // 端を切った踏み面は、まだとなりの踏み面と斜めに重なるので 6 cm 下げる
        if (!kept) continue
        if (row === upFirst) for (const [p, q] of pieces(...kept, fine)) draw.band(name, [upperWall[stand]((p + q) / 2) + T.wall.upper_thick, floor - dz], [back, floor - dz], p, q)
        else draw.band(name, [row === 1 ? front : front - LAP, floor - dz], [back + (row === lastRow ? 0 : LAP), floor - dz], ...kept)   // 最後列は後ろの床と同じ高さなので重ねない。となりのスタンドへつなぐ所（gap）は、となりの踏み面に重なるので 2 cm 下げる
        if (fine && kind !== 'seat' && next !== null && next - floor > 0.25) { const mid = (floor + next) / 2, s = (front + back) / 2; draw.band(name, [s, floor], [s, mid], a, b); draw.band(name, [s, mid], [back, mid], a, b) }
      }
            // 1列目の前は、前の壁（地面から front_wall_top まで、1列目の全部）がふさぐので、上がる面も corner_front も張らない（同じ面に重なると、白黒のまだらにちらつく）
      // 口の上の縁から下げた上がる面の下は、口の前のくぼみになる。くぼみの横が開くと、段の下を通って外が見える（北西の口の北の端）。口の両端で、上がる面から口の面までを、地面から口の上の縁までふさぐ。
      if (row !== upFirst) {   // 梁の下が引っ込む所（pitRange）の1列目の前は、地面からの面を張らない
        const before = cover(stand, row - 1), lower = tread(stand, row - 1).floor
        // となりへつなぐ所（gap）は、となりのスタンドの列の前の面と同じ所に重なるので、3 cm 奥に張る（消すと隅に穴が開く。手前にすると端の面との間にすき間が開く）
        const gaps = spans(stand, row).filter(([, , kind]) => kind === 'gap'), cut = (p, q) => [...minus([[p, q]], gaps).map(r => [...r, front]), ...gaps.flatMap(g => both([[p, q]], g)).map(r => [...r, front + 0.03])]
        for (const range of (row === 1 ? [] : here)) { for (const [p0, q0] of both(before, range)) for (const [p, q, sf] of cut(p0, q0)) draw.band(`${stand}_riser`, [sf, lower - 0.03], [sf, floor], p, q);   /* 下の踏み面より 3 cm 下まで（gap の踏み面は 2 cm 下げたので） */ for (const [p0, q0] of minus([range], before)) for (const [p, q, sf] of cut(p0, q0)) for (const [m, n, foot, mouth] of mouths(stand, p, q, front)) { draw.band('corner_front', [sf, foot], [sf, floor], m, n);   /* 口の上の白い板は、門の水平の縁（gates の over）が張る。ここは列の前の面 */ if (mouth) for (const u of [m, n]) { const face = mouthS(stand, mouth, u); if (face > front + 0.01 && !(face <= back + 0.05 && foot <= floor + 0.01 && here.some(r => Math.abs(r[0] - u) < 0.015 || Math.abs(r[1] - u) < 0.015))) draw.fin('corner_front', u, [[front, 0], [face, 0], [face, foot], [front, foot]]) }   /* 列の端の面（_end）と同じ所に来たら、そちらが覆うので張らない */ } }
      }
      for (const [a, b] of here) for (const u of [a, b]) draw.fin(stand !== 'main' && stand !== 'back' && floor <= d.front_wall_top + 0.01 && toPitch(decks[stand], u, front).y < -35 ? 'main_front_wall_low' : `${stand}_end`, u, [[front, 0], [back, 0], [back, floor], [front, floor]])
      if (row === lowLast) walkway(draw, stand)
      else if (row === lastRow) rear(draw, stand)
      else for (const [a, b] of minus(here, cover(stand, row + 1))) draw.band(stand === 'main' ? 'main_rear_wall' : `${stand}_end`, [back + LAP, floor], [back + LAP, floor + T.rear.kerb], a, b)   // 踏み面の重ねの端（隅でとなりの前の面と同じ所に重ねない）
    }
  }
  const pt = (stand, u, s, z) => ({ ...toPitch(decks[stand], u, s), z })
  for (const [A, B, i, j] of [['main', 'south', 0, 1], ['main', 'north', 1, 0], ['back', 'north', 0, 1], ['back', 'south', 1, 0]]) for (let row = 1; row <= lastRow; row++) {
    const ca = cover(A, row), cb = cover(B, row)
    if (!ca.length || !cb.length) continue
    const uA = i ? ca.at(-1)[1] : ca[0][0], uB = j ? cb.at(-1)[1] : cb[0][0], ta = tread(A, row), tb = tread(B, row), fa = pt(A, uA, ta.front, ta.floor), fb = pt(B, uB, tb.front, tb.floor)
    if (Math.hypot(fa.x - fb.x, fa.y - fb.y) > 0.6 || Math.abs(ta.floor - tb.floor) > 0.25) continue   // 南の2階は、ほかより 0.2 m 高い
    const ba = pt(A, uA, ta.back, ta.floor), bb = pt(B, uB, tb.back, tb.floor), both = q => { add(`${A}_tread`, q); add(`${A}_tread`, q.toReversed()) }, dip = p => ({ ...p, z: p.z - 0.04 })
    both([fa, ba, bb, fb].map(dip))   // 両方の列の端（gap は 2 cm 下げてある）に重なるので 4 cm 下げる
    const low = row === 1 ? 0 : tread(A, row - 1).floor
    if (row > 1 || A !== 'back') both([{ ...fa, z: low }, { ...fb, z: low }, fb, fa])   // バックの1列目の前は、前の壁の高さの壁（seams）がふさぐ
  }
}
const boardMouth = ([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = 0.3 / l, p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], q = [b[0] - (b[0] - a[0]) * k, b[1] - (b[1] - a[1]) * k], top = Math.min(a[2], b[2]) - T.wall.upper_band; return [[[...p, 0], [...p, top], [...q, top], [...q, 0]]] }
// 板の線：席の表の plan.cuts に「<隅>_front」の edge（板の前だけを抜く切れ目の、板の上の縁）があれば、それを板の上の縁にする（南東：ピッチの中央を向く斜めの板）。無ければ写真の線。
const boardLines = Object.fromEntries(Object.entries(T.lines.back_corner_ramp ?? {}).map(([run, lines]) => { const edge = stadium.plan.cuts.find(c => c.corner === `${run}_front`)?.edge; return [run, edge ? [edge] : lines] }))
const passageLines = { ...Object.fromEntries(Object.entries(boardLines).map(([run, [line]]) => [run, boardMouth([line[0], line.at(-1)])])), ...T.lines.corner_passage }
const passage = Object.entries(passageLines).map(([run, [line]]) => ({ run, line, top: Math.min(...line.filter(p => p[2] > 0.5).map(p => p[2])), board: !T.lines.corner_passage[run] }))
const span = (stand, line) => { const us = line.map(p => toDeck(decks[stand], { x: p[0], y: p[1] }).u); return [Math.min(...us), Math.max(...us)] }
const depth = (stand, line) => { const ss = line.map(p => toDeck(decks[stand], { x: p[0], y: p[1] }).s); return [Math.min(...ss), Math.max(...ss)] }
// 板から作った口（線の無い隅）は、段の上がる面を口の上の縁まで上げない。両わきの面が無いので、上げると段の下から外が見える（南東の板の西の端）。
const mouthsOf = Object.fromEntries(STANDS.map(stand => [stand, passage.filter(m => !m.board).map(m => ({ ...m, range: span(stand, m.line), depth: depth(stand, m.line) })).filter(m => m.range[1] - m.range[0] < 12)]))
// 口の上の縁から上だけにするのは、口の面がその段の上がる面のすぐ下（s が 1.5 m 以内）にある所だけ。口が離れていれば地面から上げる。
function mouths(stand, p, q, s = 0) {
  const list = mouthsOf[stand].filter(m => m.range[1] > p && m.range[0] < q && s > m.depth[0] - 1.5 && s < m.depth[1] + 1.5)
  return [...minus([[p, q]], list.map(m => m.range)).map(([a, b]) => [a, b, 0]), ...list.map(m => [Math.max(p, m.range[0]), Math.min(q, m.range[1]), m.top, m])]
}
// 口の面の、u での s（口の上の縁の点を板に写して、間を直線でつなぐ）。
const mouthS = (stand, m, u) => { const at = m.line.filter(p => p[2] >= 0.5).map(p => toDeck(decks[stand], { x: p[0], y: p[1] })).sort((a, b) => a.u - b.u), k = Math.max(1, at.findIndex(q => q.u >= u)), a = at[k - 1], b = at[k] ?? a; return b.u > a.u ? a.s + (b.s - a.s) * Math.min(1, Math.max(0, (u - a.u) / (b.u - a.u))) : a.s }
function corners(add, fine) {
  const { deep, thick } = T.corner, step = fine ? 1 : 4
  for (const { line, board } of passage) {
    const tops = line.filter(p => p[2] >= 0.5), [a, b] = [tops[0], tops.at(-1)], n = outward(a, b), far = (p, z) => P(p, z, n, deep)
    const edge = (p, z) => P(p, z, n, 0.5), inside = 'corner_passage_inside'
    const cp = board ? 'back_corner_ramp_low' : 'corner_passage'   // 板から作った口は corner_passage の線が無いので、その名前にしない（check-proof で線から離れる）
    add(cp, [P(a, a[2]), P(b, b[2]), edge(b, b[2]), edge(a, a[2])]); for (const p of [a, b]) add(line.some(q => q[2] < 0.5 && Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.3) ? cp : inside, [P(p, 0), edge(p, 0), edge(p, p[2]), P(p, p[2])])
    // 口の両わきに、口の面の向きへ 2.5 m の面。前の列の無い段の下は中が空いていて、箱の横から奥の通路の下まで空が抜ける（北東の口の左右）。
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5, ua = [a[0] - (b[0] - a[0]) / l, a[1] - (b[1] - a[1]) / l], ub = [b[0] + (b[0] - a[0]) / l, b[1] + (b[1] - a[1]) / l]
    if (!board) { add('corner_passage_jamb', [P(ua, 0), P(a, 0), P(a, a[2]), P(ua, a[2])]); add('corner_passage_jamb', [P(b, 0), P(ub, 0), P(ub, b[2]), P(b, b[2])]) }   // 板から作った口は、両わきが板と斜めの壁なので張らない
    add(board ? inside : 'corner_passage_jamb', [far(a, 0), far(b, 0), far(b, b[2]), far(a, a[2])]); add(inside, [P(a, 0.03), P(b, 0.03), far(b, 0.03), far(a, 0.03)]);   /* 口の中の床は芝の外の床より 2 cm 上 */ add(inside, [edge(a, a[2]), edge(b, b[2]), far(b, b[2]), far(a, a[2])])
    for (const p of [a, b]) add(inside, [edge(p, 0), far(p, 0), far(p, p[2]), edge(p, p[2])])
  }
  // main_corner_ramp に線が無いときは、席の表の隅の切れ目（plan.cuts の sw・nw の poly のメイン側の辺）を上の縁にする。高さは、その場所の段の床（前の壁の上より低くしない）。となりの席の目より高くしない。
  const floorAt = (stand, rows, p) => { const { s } = toDeck(decks[stand], { x: p[0], y: p[1] }); let z = d.front_wall_top; for (let r = 1; r <= rows[1]; r++) { const t = tread(stand, r); if (s >= t.front - 0.01) z = Math.max(z, t.floor) } return z }
  const behindTop = (stand, rows, p) => { const { u, s } = toDeck(decks[stand], { x: p[0], y: p[1] }), q = toPitch(decks[stand], u, s + 0.6); return floorAt(stand, rows, [q.x, q.y]) + 1.0 }
  const straight = c => { const stand = c.corner === 'sw' ? 'south' : 'north', [a, b] = c.edge, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25), pr = pitRange(stand), j = pr && toPitch(decks[stand], FRONT[stand].end ? pr[0] : pr[1], 0); return [c.corner, [[...(j ? [[j.x, j.y, beamTop(stand, 0)]] : []), ...Array.from({ length: n + 1 }, (_, k) => { const p = lerp(a, b, k / n); return [p[0], p[1], Math.min(p[2], behindTop(stand, c.rows, p))] })]]] }
  const cut = c => c.edge ? straight(c) : cutSteps(c), cutSteps = c => { const stand = c.corner === 'sw' ? 'south' : 'north', [a, b, e] = c.poly, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25), pts = Array.from({ length: n + 1 }, (_, k) => lerp(a, b, k / n)); return [c.corner, [[...pts, e].map(p => [p[0], p[1], floorAt(stand, c.rows, p)])]] }
  const ramps = { main_corner_ramp: T.lines.main_corner_ramp ?? Object.fromEntries(stadium.plan.cuts.filter(c => c.corner === 'sw' || c.corner === 'nw').map(cut)), back_corner_ramp: boardLines }
  for (const { run, line, board } of passage) {
    const ramp = ramps.main_corner_ramp[run]?.[0]
    if (board || !ramp) continue
    const tops = line.filter(p => p[2] >= 0.5), [a, b] = [tops[0], tops.at(-1)], n = outward(a, b), Z = Math.min(Math.max(...ramp.map(p => p[2])), Math.min(a[2], b[2]) + 0.6), f = (p, z, k) => P(p, z, n, k), L = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]
    const near = Math.hypot(ramp.at(-1)[0] - a[0], ramp.at(-1)[1] - a[1]) < Math.hypot(ramp.at(-1)[0] - b[0], ramp.at(-1)[1] - b[1]) ? a : b, way = near === a ? -1 : 1
    // 柱：帯の側の口の端から外へ 0.8 m、口の面から前へ 0.3 m、奥へ 0.5 m
    const c0 = [near[0] + dir[0] * way * 0.03, near[1] + dir[1] * way * 0.03, near[2]], c1 = [near[0] + dir[0] * way * 0.83, near[1] + dir[1] * way * 0.83, near[2]], top = near[2]   // 口の横の面と同じ所に重ねないよう 3 cm 離す
    const col = (p, k, z) => f(p, z, k), sides = [[[c0, -0.35], [c1, -0.35]], [[c1, -0.35], [c1, 0.5]], [[c1, 0.5], [c0, 0.5]], [[c0, 0.5], [c0, -0.35]]]
    for (const [[p, k], [q, m]] of sides) { const quad = [col(p, k, 0), col(q, m, 0), col(q, m, top), col(p, k, top)]; add('corner_passage_jamb', quad); add('corner_passage_jamb', quad.toReversed()) }
  }
  for (const run of ['ne']) {   // 板の奥のトンネルの天井。床の高さは門の上の縁。南東の切り口（se_front）は白い板よりピッチの側で、写真では口の前が開いているので蓋をしない（前は地面からの箱で、口の横にベージュの塊に見えた）
    const c = stadium.plan.cuts.find(k => k.corner === run || k.corner === `${run}_front`), g = GATES[run]
    if (!c || !g) continue
    const z = Math.min(g.pts[1][2], g.pts[2][2]) - 0.02, q = c.poly.map(p => ({ x: p[0], y: p[1], z }))
    add('back_corner_ramp_low', q); add('back_corner_ramp_low', q.toReversed())
  }
  const [f0, t0, t1, f1] = T.lines.main_tunnel.all[0], n = outward(t0, t1), far = (p, z) => P(p, z, n, T.tunnel.deep)
  const lip = (p, z) => P(p, z, n, 0.3)
  add('main_tunnel', [P(t0, t0[2] - 0.3), P(t1, t1[2] - 0.3), P(t1, t1[2]), P(t0, t0[2])]); add('main_tunnel', [P(t0, t0[2]), P(t1, t1[2]), lip(t1, t1[2]), lip(t0, t0[2])])
  for (const [f, t] of [[f0, t0], [f1, t1]]) { add('main_tunnel', [P(f, 0), lip(f, 0), lip(t, t[2]), P(t, t[2])]); add('main_tunnel_box', [lip(f, 0), far(f, 0), far(t, t[2]), lip(t, t[2])]) }
  add('main_tunnel_box', [lip(t0, t0[2]), lip(t1, t1[2]), far(t1, t1[2]), far(t0, t0[2])])
}


// 1階と2階の間の横の通路。前の縁は12列目の踏み面の後ろ、奥は2階の前の壁の裏まで。
function walkway(draw, stand) {
  const { floor, back } = tread(stand, lowLast), end = wallS(stand) + (T.wall.upper_recess ?? RECESS) + 0.6,   /* 引っ込んだ壁の足もとより奥まで（線の壁は wallS からずれる） */ walk = d.walk_floor,   /* 南北の床は 2 cm 下げたので、壁の下のすき間の奥まで床を延ばす */ name = `${stand}_walkway`, lowRow = cover(stand, lowLast)
  for (const range of merged([...lowRow, ...cover(stand, upFirst)])) {
    const floorZ = stand === 'south' || stand === 'north' ? walk - 0.02 : walk   // 南と北の通路の床は、隅でメインとバックの通路の床に重なるので 2 cm 下げる（同じ高さだとちらつく）
    const rb = stand === 'south' || stand === 'north' ? back - 0.03 : back   // 隅でメイン・バックの通路の前の面と重なるので、南北は 3 cm 手前（床もそこから）
    draw.band(name, [rb, floorZ], [end, floorZ], ...range)
    for (const [p, q] of both(lowRow, range)) draw.band(name, [rb, floor], [rb, walk], p, q)
    for (const [p, q] of minus([range], lowRow)) draw.band(name, [back, 0], [back, walk], p, q)
    const f13 = Math.min(end, tread(stand, upFirst).front)   // 13列目の端の面と重ねない
    for (const u of range) draw.fin(`${stand}_end`, u, [[back, 0], [f13, 0], [f13, walk], [back, walk]])
  }
}

// 最後列の後ろ：床と外の縁の低い壁。南は一段高い台が先にある。
function rear(draw, stand) {
  const { floor, back } = tread(stand, lastRow), { deep, top, drop, platform: [lift, wide] } = T.rear, name = `${stand}_rear_wall`, thick = T.wall.thick
  for (const [a, b] of cover(stand, lastRow)) {
    let s = back, z = floor
    if (stand === 'south') { draw.strip('south_rear_platform', [[s, z], [s, z + lift], [s + wide, z + lift]], a, b); for (const u of [a, b]) draw.fin('south_rear_platform', u, [[s, 0], [s + wide, 0], [s + wide, z + lift], [s, z + lift]]); s += wide; z += lift }
    draw.band(name, [s, z + 0.02], [s + deep, z + 0.02], a, b)   // 最後列の踏み面と区切りの違う帯が細く重なるので 2 cm 上
    draw.strip(name, [[s + deep, z], [s + deep, z + top], [s + deep + thick, z + top], [s + deep + thick, z - drop]], a, b)
    for (const u of [a, b]) draw.fin(name, u, [[s, 0], [s + deep + thick, 0], [s + deep + thick, z + top], [s, z]])
  }
}

// 横の通路から2階へ上がる鉄の階段。2階の縦の通路1本に1つ（下の stairs）。形は写真の線（手前の桁の上の縁）から読む。線のある階段はその線の形、ほかは同じスタンドの線の平均の形、線の無いスタンドはバックの平均の形。
const stairLines = { main: T.lines.main_stairs, back: T.lines.back_stairs }
export const stairs = STANDS.flatMap(stand => {
  const B = blockUpper(stand), at = spans(stand, upFirst).filter(([, , kind]) => kind === 'aisle').map(([a, b]) => (a + b) / 2)
  const grid = floorCuts[stand].filter(c => upFirst >= c.rows[0] && upFirst <= c.rows[1]).flatMap(c => { const out = []; for (let k = Math.ceil((c.u[0] - 1) / B - 0.5); (k + 0.5) * B <= c.u[1] + 1; k++) out.push((k + 0.5) * B); return out }).filter(u => !at.some(c => Math.abs(c - u) < B / 2))
  return [...at, ...grid].toSorted((p, q) => p - q).map(centre => ({ stand, centre }))
})
const shapes = {}
function shapeOf(stand) {
  if (shapes[stand]) return shapes[stand]
  const from = stairLines[stand] ? stand : 'back', deck = decks[from], centres = stairs.filter(t => t.stand === from).map(t => t.centre), high = tread(from, upFirst).floor
  const reads = Object.values(stairLines[from]).flat().map(line => {
    const [bot, top] = line.map(p => ({ p, ...toDeck(deck, { x: p[0], y: p[1] }) })).toSorted((m, n) => m.p[2] - n.p[2]), centre = centres.reduce((c, u) => Math.abs(u - top.u) < Math.abs(c - top.u) ? u : c)
    const tilt = (top.s - upperWall[from](top.u) - bot.s + upperWall[from](bot.u)) / (top.u - bot.u)
    return { line, centre, top: top.u, du: top.u - centre, ds: top.s - upperWall[from](top.u), tilt, slope: (top.p[2] - bot.p[2]) / Math.abs(top.u - bot.u), way: Math.sign(top.u - bot.u), drop: high - top.p[2] }
  })
  const mean = key => reads.reduce((sum, r) => sum + r[key], 0) / reads.length
  return (shapes[stand] = { du: mean('du'), ds: mean('ds'), tilt: 0, slope: mean('slope'), drop: mean('drop'), way: Math.sign(mean('way')), lines: from === stand ? reads : [] })
}
const toSegment = (p, [a, b]) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = Math.max(0, Math.min(1, ((p.x - a[0]) * d[0] + (p.y - a[1]) * d[1] + (p.z - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))); return Math.hypot(p.x - a[0] - d[0] * t, p.y - a[1] - d[1] * t, p.z - a[2] - d[2] * t) }
function steel(add, fine) {
  const { wide, count, landing } = T.stairs, walk = d.walk_floor
  for (const { stand, centre } of stairs) {
    const all = shapeOf(stand), own = all.lines.find(r => Math.abs(r.centre - centre) < 1), shape = own ?? all, { way, slope } = shape, line = own?.line, top = centre + shape.du, high = tread(stand, upFirst).floor, zTop = high - shape.drop, rise = (high - walk) / count, going = rise / slope
    const wall = upperWall[stand](top), s0 = wall + shape.ds, s1 = s0 + wide, name = stairName[stand]
    const pick = pts => !stairLines[stand] ? name : line && pts.every(p => toSegment(p, line) <= 0.9) ? name : `${name}_rest`
    const draw = onDeck((n, pts, uv) => add(pick(pts), pts, uv), decks[stand]), nose = z => top - way * (zTop - z) / slope, at = u => zTop - slope * way * (top - u)
    if (!fine) { add(pick([]), [draw.at(nose(walk), s0, walk), draw.at(nose(high), s0, high), draw.at(nose(high), s1, high), draw.at(nose(walk), s1, walk)]); continue }
    for (let i = 1; i <= count; i++) {
      const z = walk + rise * i - (i === count ? 0.04 : 0), u0 = nose(walk + rise * i), u1 = i < count ? u0 + way * going : u0 + way * landing, [p, q] = [u0, u1].toSorted((m, n) => m - n), back = i < count ? s1 : wall
      for (const [a, b, skip] of [[s0, s0 + 0.85, ['back']], [s0 + 0.85, back, i < count ? ['front'] : ['front', 'back']]]) draw.box(name, [p, q], [a, b], [z - 0.05, z], skip)   // 2枚の間の面は張らない（同じ所に2枚重なる）
    }
    for (const s of [s0 - 0.03, s1 + 0.03]) for (let i = 0; i < count; i++) {   // 桁は段の板の外の面より 3 cm 外（同じ面に重ねない）
      const [u0, u1] = [nose(walk + rise * i), nose(walk + rise * (i + 1))], [z0, z1] = [at(u0), at(u1)]
      const [a, b] = [s + shape.tilt * (u0 - top), s + shape.tilt * (u1 - top)]
      const quad = [draw.at(u0, a, Math.max(walk, z0 - 0.5)), draw.at(u1, b, Math.max(walk, z1 - 0.5)), draw.at(u1, b, z1), draw.at(u0, a, z0)]
      add(pick(quad), quad)
    }
  }
}

function platformsOf(add) {
  for (const p of platforms) {
    const both = (name, pts, uv) => { add(name, pts, uv); add(name, pts.toReversed()) }, draw = onDeck(both, decks[p.stand]), [u0, u1] = p.u, f = p.front_s, b = tread(p.stand, p.rows[1]).back, low = tread(p.stand, p.rows[0] - 1).floor - 0.03, floor = p.floor ?? d.walk_floor, top = p.top ?? floor + 0.25, w = 0.2, wall = `${p.stand}_upper_wall_rest`
    draw.band(`${p.stand}_walkway`, [f + w, floor + 0.02], [b, floor + 0.02], u0 + w, u1 - w)   // 床は通路の床と重ならないよう 2 cm 上
    draw.band(wall, [f, low], [f, top], u0, u1); draw.band(wall, [f, top], [f + w, top], u0 + w, u1 - w); draw.band(wall, [f + w, floor], [f + w, top], u0 + w, u1 - w)
    for (const [u, k] of [[u0, 1], [u1, -1]]) { draw.fin(wall, u, [[f, low], [b, low], [b, top], [f, top]]); draw.fin(wall, u + k * w, [[f + w, floor], [b, floor], [b, top], [f + w, top]]); draw.band(wall, [f, top], [b, top], ...[u, u + k * w].toSorted((m, n) => m - n)) }
  }
}

const DEEP = 0.3
const cutEdge = k => stadium.plan.cuts.find(c => c.corner === k)?.edge
// 門の両端は、そのスタンドの前の壁の線のいちばん近い端までつなぐ（写真では、斜めの縁がそのまま前の壁の上の縁になる）。前の壁は線が前の面なので、門のピッチの側の面がそこに来るよう、つなぐ点は線の端から外へ DEEP。
const joinWall = (stand, p) => {
  let best
  for (const line of Object.values(T.lines[`${stand}_front_wall`] ?? {}).flat()) for (const [e, nb] of [[line[0], line[1]], [line.at(-1), line.at(-2)]]) { const far = Math.hypot(e[0] - p[0], e[1] - p[1]); if (!best || far < best.far) best = { far, e, nb } }
  if (!best || best.far > 10 || best.far < 0.05) return null
  const n = outward(best.e, best.nb); return [best.e[0] + n[0] * DEEP, best.e[1] + n[1] * DEEP, best.e[2]]
}
const extend = (g, a, b) => { if (!g) return g; const s = a && joinWall(a, g.pts[0]), e = b && joinWall(b, g.pts.at(-1)); return { ...g, over: (g.over ?? 1) + (s ? 1 : 0), joined: !!s, pts: [...s ? [s] : [], ...g.pts, ...e ? [e] : []] } }
export const GATES = (() => { const sw = cutEdge('sw'), nw = cutEdge('nw'), se = cutEdge('se_front'), ne = T.lines.back_corner_ramp?.ne?.[0]; return {
  sw: extend(sw && { run: 'sw', band: FRONT.main.beam, pts: [sw[0], sw[1], [-68.017, -40.253, 5.621], [-63.851, -32.064, 2.204]] }, null, 'south'),
  nw: extend(nw && { run: 'nw', band: FRONT.main.beam, pts: [nw[0], nw[1], [67.996, -40.386, 5.343], [65.063, -34.268, 2.05]] }, null, 'north'),
  se: extend(se && { run: 'se', band: UPPER_BAND * 0.8, pts: [[-56.68, 42.37, 2.2], se[1], se[0], [-65.0, 33.0, 2.145]] }, 'back', 'south'),
  ne: extend(ne && { run: 'ne', band: 0.9, over: 2, pts: [[53.56, 42.23, 1.95], [57.99, 41.95, 1.95], ne.at(-1), ne[0], [64.49, 32.69, 2.02]] }, 'back', 'north'),
} })()
function gates(add) {
  const both = (name, pts) => { add(name, pts); add(name, pts.toReversed()) }
  const miter = (p, q) => { const k = 1 + p[0] * q[0] + p[1] * q[1]; return [(p[0] + q[0]) / k, (p[1] + q[1]) / k] }
  for (const g of Object.values(GATES)) {
    if (!g) continue
    const pts = g.pts, ns = pts.slice(1).map((B, i) => outward(pts[i], B)), mv = pts.map((_, i) => i === 0 ? ns[0] : i === pts.length - 1 ? ns.at(-1) : miter(ns[i - 1], ns[i]))
    const mouth = passage.find(m => m.run === g.run), name = 'main_corner_ramp', low = 'main_corner_ramp_low', run2 = { se: 1, ne: 1 }   // 南東・北東の口の上の水平の縁は、白い板の線（back_corner_ramp）の名前
    for (let i = 0; i + 1 < pts.length; i++) {
      const A = pts[i], B = pts[i + 1], za = A[2] - g.band, zb = B[2] - g.band, over = i === g.over, top = over && run2[g.run] ? 'back_corner_ramp' : g.run === 'ne' && g.joined && i === 0 ? 'main_front_wall_rest' : name   /* 北東のバック側の端から前の壁の端までつないだ区間は、前の壁の続きの白い帯（線の無い名前。門の線の表は門の点から始まる） */
      const F = (p, k, z) => P(p, z, mv[k], -DEEP)   // ピッチの側の面
      both(top, [F(A, i, za), F(B, i + 1, zb), F(B, i + 1, B[2]), F(A, i, A[2])]); both(top, [P(A, za), P(B, zb), P(B, B[2]), P(A, A[2])])
      both(top, [P(A, A[2]), P(B, B[2]), F(B, i + 1, B[2]), F(A, i, A[2])])
      if (over) { both(top, [P(A, za), P(B, zb), F(B, i + 1, zb), F(A, i, za)]); if (mouth && Math.min(za, zb) > mouth.top) both(low, [F(A, i, mouth.top - 0.03), F(B, i + 1, mouth.top - 0.03), F(B, i + 1, zb), F(A, i, za)]) }
      else both(low, [F(A, i, 0), F(B, i + 1, 0), F(B, i + 1, zb), F(A, i, za)])
      if (i === pts.length - 2 && !over) both(low, [P(A, za), P(B, zb), F(B, i + 1, zb), F(A, i, za)])
    }
  }
}
// バックと南・北の1階の前の壁（_front_wall_rest）は、スタンドの境で 0.5 m 離れて終わり、すき間から奥の段が見えた（北東・南東の隅）。両端を、同じ高さの壁と笠でつなぐ。
function seams(add) {
  for (const [other, side] of neighbour.back) {
    const a = cover('back', 1), b = cover(other, 1)
    if (!a.length || !b.length) continue
    const p = toPitch(decks.back, side === 'left' ? a[0][0] : a.at(-1)[1], 0), q = toPitch(decks[other], side === 'left' ? b.at(-1)[1] : b[0][0], 0), far = Math.hypot(p.x - q.x, p.y - q.y)
    if (far < 0.05 || far > 3) continue
    const top = d.front_wall_top, n = outward([p.x, p.y], [q.x, q.y]), at = (o, z, k = 0) => ({ x: o.x + n[0] * k, y: o.y + n[1] * k, z })
    for (const f of [[at(p, 0), at(q, 0), at(q, top), at(p, top)], [at(p, top), at(q, top), at(q, top, T.wall.thick), at(p, top, T.wall.thick)]]) { add('back_front_wall_rest', f); add('back_front_wall_rest', f.toReversed()) }
  }
}
export function build(add, fine) {
  walls(add, fine)
  seams(add)
  platformsOf(add)
  corners(add, fine)
  gates(add)
  steps(add, fine)
  steel(add, fine)
}
