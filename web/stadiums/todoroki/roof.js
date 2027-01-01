import { lines, place, stadium } from './geometry.js'
import { block, facets, mix, p3, pairs, pen } from './pen.js'

export const { bowl: sides, bowl_hung: hung, screens: boards, towers, main } = stadium.shell.roof
export const posts = stadium.shell.bowl.columns.w, bays = pairs(posts)
export const { value: columns } = stadium.shell.roof.main_columns
export const lean = z => columns.s + columns.lean * (columns.z - z)
const { value: known, members, ends, step, lamps: fittings } = main, straight = lines.main[1].to, centre = (lines.main[1].from + straight) / 2

export const light = {
  bowlmembrane: 0xbfbbae, bowlarch: 0xe6e8e8, bowltippipe: 0xd6d9da, bowlbeam: 0x9a9583, bowlpostfront: 0xd8d2c1, bowlpostrear: 0xc9c2b0, bowlreargirder: 0x6b6050,
  lighttower: 0xc9a24a, lampband: 0xc4cacd, northvision: 0x6b675e, southvision: 0x35373a, vision_lit: 0x1d2a3a, clockpanel: 0x3d4043,
  mainroofhigh: 0xa9b1ae, mainroofsouth: 0xa9b1ae, mainroofnorth: 0xa9b1ae, mainfrontbeam: 0x8d9791, mainmouth: 0x2c3133, mainlouver: 0xaab3ae, mainskylight: 0xa9c4d3, mainceiling: 0x56636a, mainpurlin: 0x68747a,
  mainbeam: 0x7c868a, maincolumn: 0x7d8780, mainshoe: 0x1a1f26, mainheadgirder: 0x7b8588, bluepanel: 0x2f6f96, mainendedge: 0x8f9899, mainendpanel: 0x9aa4a5, steppost: 0x868e8d
}
export const screens = ['vision_lit']

const { arch, tip, column, rear, end, post } = sides
const lid = s => s < column.s ? mix(tip.top, column.top, (s - arch.s[0]) / (column.s - arch.s[0])) : mix(column.top, end.z, (s - column.s) / (end.s - column.s))
const sole = s => s < column.s ? mix(tip.bottom, column.bottom, (s - arch.s[0]) / (column.s - arch.s[0])) : s < rear.s ? mix(column.bottom, rear.bottom, (s - column.s) / (rear.s - column.s)) : mix(rear.bottom, end.z - 0.1, (s - rear.s) / (end.s - rear.s))
export const under = sole, over = lid
export function hoop(a, b, n, cut = 0) {
  const m = (a + b) / 2, half = (b - a) / 2 - arch.side - cut, tall = arch.top - arch.foot - cut
  return Array.from({ length: n + 1 }, (_, i) => { const angle = Math.PI * i / n, k = Math.cos(angle), r = (Math.abs(k) ** arch.power + Math.sin(angle) ** arch.power) ** (-1 / arch.power); return [m - half * k * r, arch.foot + tall * Math.sin(angle) * r] })
}
function bowlRoof(add, fine) {
  const draw = pen(add, 'bowl'), { at } = draw, n = fine ? 14 : 8, [s0, s1] = arch.s, thin = 0.09
  const sheet = (name, corners, uv) => add(name, corners.map(p => at(...p)), uv)
  const clamp = (p, q, r, wide = 0.1) => {
    const toward = a => { const v = r.map((x, i) => x - a[i]), k = wide / Math.hypot(...v); return a.map((x, i) => x + v[i] * k) }, long = Math.hypot(...p.map((x, i) => x - q[i]))
    sheet('membraneclamp', [p, q, toward(q), toward(p)].map(([w, s, z]) => [w, s, z - 0.03]), [0, 0, long, 0, long, 1, 0, 1])
    if (r[1] !== p[1]) sheet('membraneclamp', [p, q, q, p].map(([w, s, z], i) => [w, s, z - (i < 2 ? 0.14 : 0.03)]), [0, 0, long, 0, long, 1, 0, 1])
  }
  for (const [a, b] of bays) {
    const m = (a + b) / 2, outer = hoop(a, b, n), skin = hoop(a, b, n, 0.06), inner = hoop(a, b, n, arch.ring), apex = [m, ...arch.apex], rim = (list, s) => list.map(([w, z]) => [w, s, z])
    pairs(rim(skin, s1)).forEach(([p, q], i) => sheet('bowlmembrane', [p, q, apex, apex], [i / n, 0, (i + 1) / n, 0, (i + 0.5) / n, 1, (i + 0.5) / n, 1]))
    const across = s => [a, b].map(w => [w, s, lid(s)]), [[left, right], [near, far], [back, beyond]] = [s0, column.s, arch.back].map(across), [heel, toe] = [skin.at(-1), skin[0]].map(([w, z]) => [w, s1, z])
    sheet('bowlmembrane', [left, heel, apex, near], [2, 0, 2.05, 0, 2.5, 1, 2, 1]); sheet('bowlmembrane', [toe, right, far, apex], [2.95, 0, 3, 0, 3, 1, 2.5, 1])
    sheet('bowlmembrane', [near, apex, back, back], [2, 0, 2.5, 0, 2, 1, 2, 1]); sheet('bowlmembrane', [apex, far, beyond, beyond], [2.5, 0, 3, 0, 3, 1, 3, 1]); sheet('bowlmembrane', [apex, beyond, back, back], [2.5, 0, 3, 1, 2, 1, 2, 1])
    draw.band('bowlmembrane', [arch.back, lid(arch.back)], [end.s, end.z], a, b)
    const [o, i, o2] = [rim(outer, s0), rim(inner, s0), rim(outer, s1)]
    for (let k = 0; k < n; k++) {
      const u = [k / n, 0, (k + 1) / n, 0, (k + 1) / n, 1, k / n, 1]
      sheet('bowlarch', [i[k], i[k + 1], o[k + 1], o[k]], u)
      if (!fine) { sheet('bowlarch', [o[k], o[k + 1], o2[k + 1], o2[k]], u); continue }
      for (const [list, s] of [[outer, s0], [inner, s0], [outer, s1 - thin]]) sheet('bowlarch', [k, k + 1].map(j => [list[j][0], s, list[j][1]]).concat([k + 1, k].map(j => [list[j][0], s + thin, list[j][1]])), u)
    }
    if (fine) for (const [p, r] of [[left, near], [right, far], [near, left], [far, right], [back, near], [beyond, far]]) clamp(p, apex, r)
  }
  for (const w of posts) {
    const profile = [[arch.s[0], column.s], [column.s, rear.s], [rear.s, end.s]], half = 0.12
    for (const [p, q] of profile) {
      draw.fin('bowlbeam', w, [[p, sole(p)], [q, sole(q)], [q, lid(q)], [p, lid(p)]])
      if (fine) for (const z of [sole, s => lid(s) - 0.03]) sheet('bowlbeam', [[w - half, p, z(p)], [w + half, p, z(p)], [w + half, q, z(q)], [w - half, q, z(q)]], [0, 0, 1, 0, 1, 1, 0, 1])
    }
    const r = post.size / 2, skip = fine ? ['bottom'] : ['bottom', 'top', 'back']
    draw.box('bowlpostfront', [w - r, w + r], [column.s - r, column.s + r], [post.front_foot, post.front_top], skip)
    draw.box('bowlpostrear', [w - r, w + r], [post.rear_s - r, post.rear_s + r], [post.rear_foot, post.rear_top], skip)
    if (fine) for (const [name, s, z] of [['bowlpostfront', column.s, post.front_top], ['bowlpostrear', post.rear_s, post.rear_top]]) draw.box(name, [w - post.neck / 2, w + post.neck / 2], [s - post.neck / 2, s + post.neck / 2], [z, sole(s) + 0.02], ['bottom', 'top'])
  }
  const [from, to] = [posts[0], posts.at(-1)]
  draw.band('bowlreargirder', [rear.s, rear.bottom], [rear.s, lid(rear.s)], from, to)
  if (!fine) return draw.band('bowltippipe', [tip.s, tip.pipe - tip.pipe_r], [tip.s, tip.pipe + tip.pipe_r], from, to)
  draw.band('bowlreargirder', [rear.s - 0.18, rear.bottom], [rear.s + 0.18, rear.bottom], from, to)
  const ring = Array.from({ length: 7 }, (_, i) => { const a = Math.PI / 3 * i; return [tip.s + tip.pipe_r * Math.cos(a), tip.pipe + tip.pipe_r * Math.sin(a)] })
  draw.strip('bowltippipe', ring, from, to)
}

export const face = (key, k) => { const side = boards[key], [y0, y1] = side.lit_y; return key === 'north' ? y0 + k : y1 - k }
function screen(add, key, fine) {
  const { x, box_x, lit_y, lit_z, box_y, box_z } = boards[key], front = x + (key === 'north' ? -1 : 1) * 0.15, wide = lit_y[1] - lit_y[0], { ads, slot } = boards.members
  const panel = (name, [a, b], [low, high], out = 0) => { const at = front + (key === 'north' ? -out : out), [ya, yb] = [face(key, a), face(key, b)]; add(name, [p3(at, ya, low), p3(at, yb, low), p3(at, yb, high), p3(at, ya, high)], [0, 0, 1, 0, 1, 1, 0, 1]) }
  block(add, key + 'vision', box_x, box_y, box_z, [])
  panel('vision_lit', [0, wide], lit_z)
  if (key === 'south') {
    panel('clockpanel', [lit_y[1] - box_y[1] + 0.05, -0.12], [Math.max(box_z[0], ads.z[1] + 0.1), box_z[1] - 0.05])
    if (fine) for (let i = 0; i < ads.n; i++) panel('visionads', [i * (ads.wide + 0.4), i * (ads.wide + 0.4) + ads.wide], ads.z)
  } else if (fine) {
    panel('visionslot', slot.across, slot.z, 0.05)
    for (let a = box_y[0] - lit_y[0] + slot.rib / 2; a < -0.2; a += slot.rib) panel('visiongroove', [a, a + slot.groove], [box_z[0], box_z[1] - 0.05])
  }
}

export const towerAt = key => { const [x, y] = towers.at[key], l = Math.hypot(x, y); return (u, out, z) => [x - y / l * u - x / l * out, y + x / l * u - y / l * out, z] }
export const towerRows = towers.head.rows.map((n, k) => ({ n, z: towers.head.z + (2.5 - k) * towers.head.step }))
function tower(add, key, fine) {
  const at = towerAt(key), [low, high] = towers.r, top = towers.head.z + 1.6, n = fine ? 12 : 6, point = (i, r, z) => { const a = 2 * Math.PI * i / n; return p3(...at(r * Math.cos(a), r * Math.sin(a) - 0.75, z)) }
  for (let i = 0; i < n; i++) add('lighttower', [point(i, low, 0), point(i + 1, low, 0), point(i + 1, high, top), point(i, high, top)], [i / n, 0, (i + 1) / n, 0, (i + 1) / n, 1, i / n, 1])
  for (const { n: count, z } of towerRows) {
    const half = count * towers.head.pitch / 2, quad = (name, list) => add(name, list.map(p => p3(...at(...p))), [0, 0, 2 * half, 0, 2 * half, 1, 0, 1])
    if (!fine) { quad('lampband', [[-half, 0, z - 0.28], [half, 0, z - 0.28], [half, 0, z + 0.28], [-half, 0, z + 0.28]]); continue }
    quad('towerhead', [[-half, 0.1, z - 0.36], [half, 0.1, z - 0.36], [half, -0.6, z - 0.36], [-half, -0.6, z - 0.36]]); quad('towerhead', [[-half, 0.1, z - 0.42], [half, 0.1, z - 0.42], [half, 0.1, z - 0.34], [-half, 0.1, z - 0.34]])
  }
}

const along = (list, w) => { const i = Math.max(1, Math.min(list.length - 1, list.findIndex(([v]) => v >= w) < 0 ? list.length - 1 : list.findIndex(([v]) => v >= w))), [p, q] = [list[i - 1], list[i]], last = p.length - 1; return mix(p[last], q[last], Math.min(1, Math.max(0, (w - p[0]) / (q[0] - p[0])))) }
const spot = { south: (w, s, z) => place(lines.main, w, s, z), north: (w, s, z) => place(lines.main, w, s, z), high: (w, s, z) => w > straight ? p3(w - centre, lines.main[1].y - s, z) : place(lines.main, w, s, z) }
export const flat = ({ x, y, z }) => [x, y, z], main3 = (key, w, s, z) => flat(spot[key](w, s, z))
export const edge = (key, w) => along(key === 'north' ? known.north_low_w_s_z : known.edge_w_s_z, w)
export const sag = s => members.under.drop + (s - 1.2) * members.under.slope
const ceiling = (key, w, s) => edge(key, w) - sag(s)
export const reach = { south: [known.edge_w_s_z[0][0], members.high_from], high: [members.high_from, members.high_to], north: [known.north_low_w_s_z[0][0], known.north_low_w_s_z.at(-1)[0]] }
const wingBeams = Object.entries(members.wing_beams).filter(([, list]) => Array.isArray(list)).flatMap(([key, list]) => list.map(w => ({ key, w })))
export const beams = { south: [...members.wing_beams.south, members.high_from], high: members.high_beams.front_x.map(x => x + centre), north: members.wing_beams.north }
const head = w => along(members.head, w)
const folds = key => [...new Set([...facets('main', ...reach[key]), ...known.edge_w_s_z.map(([w]) => w).filter(w => key === 'south' && w > reach.south[0] && w < reach.south[1])])].sort((a, b) => a - b)
const beamDrop = (key, w) => { const [top, bottom] = members.beam[key]; if (key !== 'south') return [top, bottom]; const [w0, w1] = members.beam.south_rise_w, k = Math.min(1, Math.max(0, (w - w0) / (w1 - w0))), [t, b] = members.beam.high; return [mix(top, t, k), mix(bottom, b, k)] }
const [cutA, cutB] = known.rear.high_north_end, trim = (key, w, s) => key === 'high' && w === reach.high[1] ? w + (cutB[0] - cutA[0]) * (s - 1) / (cutA[1] - cutB[1]) : w

function mainRoof(add, key, fine) {
  const list = folds(key), roof = 'mainroof' + key, board = members.fascia[key], { s: bs, deep } = members.beam, bb = bs + deep, [, m1] = members.mouth, [k0, k1] = members.sky, back = key === 'high' ? 27 : members.back
  const at = (w, s, drop) => spot[key](trim(key, w, s), s, edge(key, w) - drop), drops = (w, d) => typeof d === 'function' ? d(w) : d
  const band = (name, s0, d0, s1, d1) => { let u = 0; for (const [a, b] of pairs(list)) { const v = u + b - a; add(name, [at(a, s0, drops(a, d0)), at(b, s0, drops(b, d0)), at(b, s1, drops(b, d1)), at(a, s1, drops(a, d1))], [u, 0, v, 0, v, 1, u, 1]); u = v } }
  const top = w => beamDrop(key, w)[0], bottom = w => beamDrop(key, w)[1]
  band(roof, 1, board, 1, 0); band(roof, 1, 0, back, 0.04 * back)
  if (fine) { band(roof, 0.93, 0.2, 0.93, -0.03); band(roof, 0.93, 0.2, 1, 0.24); band(roof, 0.93, -0.03, 1.4, -0.03) }
  band('mainmouth', 1, board, bs, board)
  if (key === 'south') band('mainlouver', bs - 0.05, top, bs - 0.05, board)
  band('mainfrontbeam', bs, bottom, bs, w => top(w) - 0.02)
  if (fine) { band('mainfrontbeam', bs, bottom, bb, bottom); band('mainfrontbeam', bb, bottom, bb, sag(bb)) }
  band('mainmouth', bb, sag(bb), m1, sag(m1)); band('mainskylight', k0, sag(k0), k1, sag(k1)); band('mainceiling', k1, sag(k1), back, sag(back))
  const across = members.purlins.filter(s => key !== 'high' || s < 12), size = 0.3
  for (const s of across) { band('mainpurlin', s, sag(s) + size, s, sag(s)); if (fine) { band('mainpurlin', s, sag(s) + size, s + size, sag(s) + size); band('mainpurlin', s + size, sag(s) + size, s + size, sag(s)) } }
}
function girder(add, name, key, a, b, wide) {
  const side = k => [[a, 0], [b, 0], [b, 1], [a, 1]].map(([[w, s, low, high], up]) => spot[key](w + k * wide / 2, s, up ? high : low))
  for (const k of [-1, 1]) add(name, side(k), [0, 0, 1, 0, 1, 1, 0, 1])
  add(name, [[a, -1], [a, 1], [b, 1], [b, -1]].map(([[w, s, low], k]) => spot[key](w + k * wide / 2, s, low)), [0, 0, 1, 0, 1, 1, 0, 1])
}
function mainFrame(add, fine) {
  const { high_beams: high, wing_beams: wing } = members, s0 = members.beam.s + 0.25, s1 = lines.main[1].y - high.rear_y, [a, b] = columns.size.map(v => v / 2 + 0.05), shoe = (w, low, up) => pen(add, 'main').box('mainshoe', [w - a, w + a], [lean(low) - b, lean(low) + b], [low, up], ['top'])
  high.front_x.forEach((x, i) => girder(add, 'mainbeam', 'high', [x + centre, s0, edge('high', x + centre) - members.beam.high[1] - 0.02, ceiling('high', x + centre, s0)], [high.rear_x[i] + centre, s1, high.rear_z, ceiling('high', high.rear_x[i] + centre, s1)], high.wide))
  for (const { key, w } of wingBeams) {
    const top = head(w) + members.shoe
    girder(add, 'mainbeam', key, [w, s0, edge(key, w) - beamDrop(key, w)[1] - 0.02, ceiling(key, w, s0)], [w, wing.s, top, ceiling(key, w, wing.s)], wing.wide)
    pillar(add, 'maincolumn', key, w, head(w)); shoe(w, head(w), top - 0.08)
  }
  const { w, top, up } = step.column
  pillar(add, 'maincolumn', 'north', w, top); shoe(w, top, up)
  for (const [a, b, , z] of members.braces) pen(add, 'main').box('mainheadgirder', [a, b], [lean(z) - 0.15, lean(z) + 0.15], [z + 0.1, z + 0.1 + members.girder], fine ? [] : ['back', 'top', 'left', 'right'])
}
export function pillar(add, name, key, w, topZ) {
  const [a, b] = columns.size.map(v => v / 2), ring = z => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, y]) => spot[key](w + x, lean(z) + y, z)), [low, high] = [ring(columns.foot_z), ring(topZ)]
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; add(name, [low[i], low[j], high[j], high[i]], [0, 0, 1, 0, 1, 1, 0, 1]) }
}

function blue(add) {
  const { top: [topS], bottom: [bottomS, bottomZ] } = stadium.shell.roof.blue_panel.value
  for (const [key, from, to, sign] of [['south', 0, 36.6, -1], ['north', 126, 160.8, 1]]) {
    const upper = w => spot[key](w, topS, ceiling(key, w, topS)), lower = w => spot[key](w, bottomS, bottomZ), corner = ([x, y, z]) => p3(sign * x, y, z), list = facets('main', from, to)
    const cols = list.map(w => [w, lower(w), upper(w)]), last = [sign > 0 ? to + 4 : from - 4, corner(ends.blue_bottom), corner(ends.blue_top)]
    for (const [[a, p, q], [b, r, t]] of pairs(sign > 0 ? [...cols, last] : [last, ...cols])) add('bluepanel', [p, r, t, q], [a, 0, b, 0, b, 1, a, 1])
  }
  const { w } = step.column, k = (step.platform.z - bottomZ) / (ceiling('north', 126, topS) - bottomZ), at = (v, low) => place(lines.main, v, mix(bottomS, topS, low), low ? step.platform.z : bottomZ)
  add('bluepanel', [at(w, 0), at(126, 0), at(126, k), at(w, k)], [w, 0, 126, 0, 126, k, w, k])
}
function rim(points) {
  const [a, b] = [points[0], points.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), way = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], flatOf = p => [(p[0] - a[0]) * way[0] + (p[1] - a[1]) * way[1], p[2]]
  const turn = (p, q) => { const [u, v] = [flatOf(p), flatOf(q)], d = Math.hypot(v[0] - u[0], v[1] - u[1]); return [(v[0] - u[0]) / d, (v[1] - u[1]) / d] }
  return points.map((p, i) => { const thick = mix(...ends.thick, i / (points.length - 1)), list = [points[i - 1] && turn(points[i - 1], p), points[i + 1] && turn(p, points[i + 1])].filter(Boolean), t = [0, 1].map(k => list.reduce((sum, v) => sum + v[k], 0) / list.length); return { outer: p, inner: [p[0] + way[0] * t[1] * thick, p[1] + way[1] * t[1] * thick, p[2] - t[0] * thick], way } })
}
function mainEnds(add, fine) {
  const uv = [0, 0, 1, 0, 1, 1, 0, 1], q = (name, ...list) => add(name, list.map(p => p3(...p)), uv), mirror = ([x, y, z]) => [-x, y, z], { blue_top: top, blue_bottom: bottom } = ends
  for (const [key, points, w] of [['north', ends.rim_north, reach.north[1]], ['south', ends.rim_south, reach.south[0]]]) {
    const list = rim(points), side = key === 'north' ? 1 : -1, behind = ([x, y, z]) => [x - 0.21 * side, y - 0.27, z], corner = side > 0 ? top : mirror(top), upto = points.filter(([x]) => Math.abs(x) < top[0]).length
    for (const [a, b] of pairs(list)) { q('mainendedge', a.inner, b.inner, b.outer, a.outer); q('mainendedge', a.outer, b.outer, behind(b.outer), behind(a.outer)); q('mainendedge', a.inner, b.inner, behind(b.inner), behind(a.inner)) }
    const [s1] = stadium.shell.roof.blue_panel.value.top, near = main3(key, w, 1.2, ceiling(key, w, 1.2)), far = main3(key, w, s1, ceiling(key, w, s1)), upper = main3(key, w, 1, edge(key, w)), rear = main3(key, w, members.back, edge(key, w) - 0.8)
    q('mainceiling', near, list[0].inner, far, far); q('mainceiling', far, list[upto - 1].inner, corner, corner); q('mainroof' + key, upper, list[0].outer, rear, rear)
    for (const [a, b] of pairs(list.slice(0, upto))) { q('mainceiling', far, a.inner, b.inner, b.inner); q('mainroof' + key, rear, a.outer, b.outer, b.outer) }
    const [p0, p1] = [list[0].inner, list[upto - 1].inner], [ex, ey] = [p1[0] - p0[0], p1[1] - p0[1]]
    for (const s of members.purlins) {
      const a = main3(key, w, s, ceiling(key, w, s)), b = main3(key, w + side, s, 0), [dx, dy] = [b[0] - a[0], b[1] - a[1]], det = dx * ey - dy * ex, long = ((p0[0] - a[0]) * ey - (p0[1] - a[1]) * ex) / det, k = ((p0[0] - a[0]) * dy - (p0[1] - a[1]) * dx) / det
      const end = [a[0] + dx * long, a[1] + dy * long, mix(p0[2], p1[2], Math.min(1, k))], low = ([x, y, z]) => [x, y, z - 0.3]
      q('mainpurlin', low(a), low(end), end, a); if (fine) q('mainpurlin', low(a), low(end), [end[0] - 0.24 * side, end[1] - 0.18, end[2] - 0.3], main3(key, w, s + 0.3, a[2] - 0.3))
    }
    if (side < 0) { q('mainendpanel', mirror(bottom), points.at(-1), corner, corner); for (const [a, b] of pairs(list.slice(upto - 1))) q('mainendedge', a.inner, b.inner, corner, corner); continue }
    const [turnAt, tipAt, low] = ends.low_north, [backTop, backLow] = ends.back_north
    q('mainendpanel', bottom, tipAt, corner, corner); q('mainendpanel', bottom, turnAt, tipAt, tipAt); q('mainendpanel', turnAt, low, tipAt, tipAt); q('mainendpanel', backLow, low, turnAt, backTop)
  }
  const cut = (key, w, back) => q('mainroof' + key, main3(key, w, 1, edge(key, w) - members.fascia[key]), main3(key, trim(key, w, back), back, ceiling(key, w, back)), main3(key, trim(key, w, back), back, edge(key, w) - 0.04 * back), main3(key, w, 1, edge(key, w)))
  cut('high', reach.high[1], 27); cut('north', reach.north[0], members.back)
  girder(add, 'mainbeam', 'north', [reach.north[0] + 0.2, members.beam.s + 0.25, edge('north', reach.north[0]) - members.beam.north[1], ceiling('north', reach.north[0], 1.7)], [reach.north[0] + 0.2, members.wing_beams.s, head(129.6) + 0.9, ceiling('north', reach.north[0], 18.3)], 0.35)
}
function stepParts(add) {
  const { post: { x, y, size, z }, pad } = step, r = size / 2
  block(add, 'steppost', [x - r, x + r], [y - r, y + r], z); block(add, 'steppost', pad.x, [y - 0.6, y + 0.6], pad.z)
}
export function lampBands(add) {
  const { high, wing, ends: tiers, s } = fittings, r = 0.28, quad = (a, b) => add('lampband', [p3(a[0], a[1], a[2] - r), p3(b[0], b[1], b[2] - r), p3(b[0], b[1], b[2] + r), p3(a[0], a[1], a[2] + r)], [0, 0, 1, 0, 1, 1, 0, 1])
  for (const [, x0, x1, z] of high.rows) quad([x0 - r, high.y, z], [x1 + r, high.y, z])
  for (const [, w0, z0, w1, z1] of [...Object.values(wing), ...Object.values(tiers).flat()]) for (const [a, b] of pairs(facets('main', w0, w1))) quad(flat(place(lines.main, a, s, mix(z0, z1, (a - w0) / (w1 - w0)))), flat(place(lines.main, b, s, mix(z0, z1, (b - w0) / (w1 - w0)))))
}

export const lamps = (() => {
  const out = [], put = (at, aim, row) => out.push({ at, aim, row }), spread = i => (i * 0.618) % 1 - 0.5, { high, wing, ends: tiers, s } = fittings
  high.rows.forEach(([n, x0, x1, z], k) => { for (let i = 0; i < n; i++) { const x = mix(x0, x1, i / (n - 1)); put([x, high.y, z], [x * 0.9 + spread(i) * 30, -30 + 50 * ((i * 0.37) % 1), 0], 'high' + (k + 1)) } })
  const line = ([n, w0, z0, w1, z1], i) => flat(place(lines.main, mix(w0, w1, i / (n - 1)), s, mix(z0, z1, i / (n - 1))))
  for (const [key, side] of [['south', -1], ['north', 1]]) {
    for (let i = 0; i < wing[key][0]; i++) put(line(wing[key], i), [side * 25 + spread(i) * 40, 5, 0], 'wing' + key)
    for (let i = 0; i < tiers[key][0][0]; i++) for (const tier of tiers[key]) put(line(tier, i), [side * 20 + spread(i) * 40, 10, 0], 'end' + key)
    const at = towerAt(key); towerRows.forEach(({ n, z }, k) => { for (let i = 0; i < n; i++) put(at((i - (n - 1) / 2) * towers.head.pitch, 0.1, z), [side * 10 + spread(i) * 60, -10 + 40 * spread(k + 1), 0], 'tower' + key) })
  }
  return out
})()

// 灯具を、列ごとに長さ each（m）くらいの組に分けた、組の真ん中。
export function lampGroups(each) {
  const rows = new Map()
  for (const lamp of lamps) rows.set(lamp.row, [...rows.get(lamp.row) ?? [], lamp])
  return [...rows].flatMap(([row, list]) => {
    const wide = Math.hypot(...list[0].at.map((v, k) => v - list.at(-1).at[k])), size = Math.ceil(list.length / Math.max(1, Math.round(wide / each))), out = []
    for (let i = 0; i < list.length; i += size) { const part = list.slice(i, i + size), mean = key => [0, 1, 2].map(k => part.reduce((sum, lamp) => sum + lamp[key][k], 0) / part.length); out.push({ row, count: part.length, at: mean('at'), aim: mean('aim') }) }
    return out
  })
}
export function build(add, fine) {
  bowlRoof(add, fine)
  for (const key of ['north', 'south']) { screen(add, key, fine); tower(add, key, fine) }
  for (const key of ['south', 'high', 'north']) mainRoof(add, key, fine)
  mainFrame(add, fine); blue(add); mainEnds(add, fine); stepParts(add)
  if (!fine) lampBands(add)
}
