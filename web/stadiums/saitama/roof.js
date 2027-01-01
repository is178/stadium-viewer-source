// メインとバックの2枚の屋根。前の縁の帯と灯の箱、膜、立体の網、後ろの格子、四隅の塔、V 字の柱、点検の通路。
import { stadium } from './geometry.js'
import { follow, mix, pen } from './shape.js'

const { roof } = stadium, { step, layer, towers, struts, walks } = roof, clamp = (v, low, high) => Math.max(low, Math.min(high, v)), sum = (a, b, k) => a.map((v, i) => mix(v, b[i], k))
const curve = ([z, a, b]) => x => { const t = (x / 100) ** 2; return z - a * t - b * t * t }
const inward = (v, end) => v >= 0 && v <= end

// 1枚の屋根。y は中央の線からの距離で、place が置く場所へ移す。
export const roofs = [['main', -1], ['back', 1]].map(([name, way]) => {
  const part = roof[name], { front, tip, cut: [cutX, cutY], section } = part, top = curve(part.top), chord = curve(part.chord), sag = curve([0, part.chord[1], part.chord[2]]), [arcX, arcY, radius] = part.arc
  const rim = x => { const q = Math.abs(x); return q > cutX ? mix(cutY, front, (q - cutX) / (tip - cutX)) : Math.sqrt(radius * radius - (q + arcX) ** 2) - arcY }
  const low = (x, y) => follow(part.low, y) + sag(x), high = (x, y) => low(x, y) + layer + 1.3 * clamp(1 - (y - part.net) / 9.4, 0, 1), skin = (x, y) => high(x, y) + roof.skin
  const pipe = x => [rim(x) - roof.rim_in, follow(part.rear, Math.abs(x))], stretch = x => (top(x) - chord(x)) / (top(0) - chord(0)), last = section.at(-1)[0], corner = (x, [deep, up]) => [front + deep, top(x) + up * stretch(x)]
  // 前の縁の断面。大梁の帯の端より先は、帯の端から屋根の先へ向かう斜めの線で終わる。
  function profile(x) {
    const over = Math.abs(x) - part.chord_end
    if (over <= 0) return section.map(p => corner(x, p))
    const foot = corner(x, section[1]), end = sum(corner(part.chord_end, section.at(-1)), corner(tip, section[1]), over / (tip - part.chord_end))
    return section.map((p, i) => i < 2 ? corner(x, p) : sum(foot, end, p[0] / last))
  }
  return { name, way, ...part, rimAt: rim, topAt: top, lowAt: low, highAt: high, skinAt: skin, pipe, profile, stretch, girder: front + roof.girder, place: (x, y, z) => ({ x, y: way * y, z }) }
})
const columns = Array.from({ length: 2 * Math.floor(roof.skin_end / step) + 1 }, (_, i) => (i - Math.floor(roof.skin_end / step)) * step)

// 立体の網。節は千鳥に並ぶ。下の層は i+j が偶数、上の層は奇数。棒は [端, 端, 'low' 下の層・'high' 上の層・'web' 間・'rim' 後ろの管へ]。
export function netOf({ net, lowAt, highAt, pipe }) {
  const bars = [], node = (i, j) => { const x = i * step, y = net + j * step; return j >= 0 && Math.abs(x) < roof.skin_end && y < pipe(x)[0] - 1 ? { x, y, down: [x, y, lowAt(x, y)], up: [x, y, highAt(x, y)] } : null }, n = Math.ceil(roof.skin_end / step)
  for (let i = -n; i <= n; i++) for (let j = 0, here; (here = node(i, j)); j++) {
    const lower = (i + j) % 2 === 0, key = lower ? 'down' : 'up', own = lower ? 'low' : 'high'
    for (const k of [-1, 1]) { const next = node(i + 1, j + k); if (next) bars.push([here[key], next[key], own]) }
    if (!lower) { if (!node(i, j + 1)) { const [y, z] = pipe(here.x); bars.push([here.up, [here.x + step, ...pipe(here.x + step)], 'rim'], [here.up, [here.x - step, ...pipe(here.x - step)], 'rim'], [[here.x, y, z], here.up, 'rim']) } continue }
    const across = node(i + 2, j); if (across) bars.push([here.down, across.down, 'low'])
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const next = node(i + a, j + b); if (next) bars.push([here.down, next.up, 'web']) }
    if (!node(i, j + 1)) bars.push([here.down, [here.x, ...pipe(here.x)], 'rim'])
  }
  return bars
}

// 塔と V 字の柱。[端, 端, 太さの半分, 名前]。
export function postsOf({ lowAt, heads, rings, strut_foot: foot }) {
  const [x0, x1] = towers.x, bars = [], levels = [...rings].sort((a, b) => a - b), head = x => x === x0 ? heads[0] : heads[1]
  for (const side of [-1, 1]) {
    const post = (x, y, z) => [side * x, y, z]
    for (const x of towers.x) for (const y of towers.y) bars.push([post(x, y, towers.foot - 1), post(x, y, head(x)), towers.post, 'tower'])
    const faces = [[[x0, towers.y[0]], [x1, towers.y[0]]], [[x0, towers.y[1]], [x1, towers.y[1]]], [[x0, towers.y[0]], [x0, towers.y[1]]], [[x1, towers.y[0]], [x1, towers.y[1]]]]
    for (const [p, q] of faces) {
      const tops = [p, q].map(([x]) => head(x) - 0.6), stops = [[levels[0] - towers.storey, levels[0] - towers.storey], ...levels.map(z => [z, z]), tops]
      stops.slice(1).forEach(([a, b], i) => { const [c, e] = stops[i]; bars.push([post(...p, a), post(...q, b), towers.ring, 'tower'], [post(...p, c), post(...q, b), towers.brace, 'tower'], [post(...q, e), post(...p, a), towers.brace, 'tower']) })
    }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = struts.x + a * struts.spread[0], y = struts.y + b * struts.spread[1]; bars.push([post(struts.x + a * struts.gap / 2, struts.y, foot), post(x, y, lowAt(x, y)), struts.post, 'strut']) }
  }
  return bars
}

// 点検の通路の、床の真ん中の線。
const mirror = line => line.map(([x, y]) => [-x, y]), whole = line => [...mirror(line.slice(1)).reverse(), ...line]
export const walksOf = ({ lowAt, outer_walk: outer }) => {
  const { inner, slant, link } = walks, joint = [[link, follow(inner, link)], [link, follow(outer, link)]]
  return [whole(inner), slant, mirror(slant), whole(outer), joint, mirror(joint)].map(line => line.map(([x, y]) => [x, y, lowAt(x, y)]))
}

// 灯。at は真ん中、row は前の列 'front' か奥の通路 'inner'、group は、灯のまとまりの番号。どれもピッチの向こう側へ、30度下を向く。
export function lampsOf({ profile, lowAt, front }) {
  const { frame, middle, ends_from: from, ends, inner, inner_ends: far, slant } = roof.lamps, out = [], put = (x, n, group) => {
    const [, , p, q] = profile(x), rows = n > 4 ? [[0.25, 3], [0.8, n - 3]] : [[0.5, n]]
    for (const [k, count] of rows) for (let i = 0; i < count; i++) { const v = x + (i - (count - 1) / 2) * Math.min(1.05, 3 / count), [y, z] = sum(p, q, k); out.push({ at: [v, y, z], row: 'front', group }) }
  }
  middle.forEach((n, i) => put((i + 0.5 - middle.length / 2) * frame, n, 1 + Math.floor(i / 8)))
  ends.forEach((n, i) => { for (const way of [-1, 1]) put(way * (from + (i + 0.5) * 3.28), n, way < 0 ? 0 : 4) })
  const over = (x, y, group) => out.push({ at: [x, y, lowAt(x, y) + walks.rail], row: 'inner', group }), spread = ([a, b, n]) => Array.from({ length: n }, (_, i) => mix(a, b, (i + 0.5) / n))
  for (const run of [...inner, ...far]) for (const x of spread(run)) over(x, follow(walks.inner, Math.abs(x)), 5 + Math.sign(Math.round(x / 40)))
  for (const k of spread([0, 1, slant])) for (const way of [-1, 1]) { const [x, y] = sum(...walks.slant, k); over(way * x, y, 5 + way) }
  return out
}

export function buildRoof(add, fine) {
  const { quad } = pen(add)
  for (const side of roofs) {
    const { place, tip, chord_end: chordEnd, girder, lowAt, skinAt, pipe, profile, stretch, topAt, front, way, rimAt } = side, all = (name, ...points) => quad(name, ...points.map(p => place(...p)))
    const [crownIn, crownUp] = roof.crown, strip = (xs, visit) => { for (let i = 1; i < xs.length; i++) visit(xs[i - 1], xs[i]) }, ends = [roof.skin_end, chordEnd, (chordEnd + tip) / 2, tip]
    strip([...ends.map(x => -x).reverse(), ...columns, ...ends], (a, b) => {
      const [p, q] = [a, b].map(profile), names = ['roofBand', 'roofPlate', 'roofBox', 'roofBox', 'roofScreen']
      names.forEach((name, k) => all(name, [a, ...p[k]], [b, ...q[k]], [b, ...q[k + 1]], [a, ...p[k + 1]]))
      const deep = x => Math.max(profile(x).at(-1)[0], Math.min(girder, rimAt(x))), floor = x => [x, deep(x), Math.abs(x) > chordEnd ? profile(x).at(-1)[1] : lowAt(x, Math.max(girder, front))], crown = x => [x, Math.min(front + crownIn, rimAt(x)), topAt(x) + crownUp * (Math.abs(x) > roof.skin_end ? 0 : stretch(x))]
      all('roofGirder', [a, ...p.at(-1)], [b, ...q.at(-1)], floor(b), floor(a)); all('roofTop', [a, ...p[0]], [b, ...q[0]], crown(b), crown(a))
      const chord = (x, [y, z]) => [[x, y - 0.32, z + 0.38], [x, y - 0.32, z - 0.12], [x, y + 0.1, z - 0.04]]; if (Math.max(Math.abs(a), Math.abs(b)) <= chordEnd + 0.01) { const [e, f] = [chord(a, p.at(-1)), chord(b, q.at(-1))]; for (const k of [0, 1]) all('roofChord', e[k + 1], f[k + 1], f[k], e[k]) }
      if (Math.max(Math.abs(a), Math.abs(b)) > columns.at(-1) + 0.01) return
      const behind = x => Math.max(girder, pipe(x)[0] - roof.hood[0]), eave = x => { const [y, z] = pipe(x); return [x, y, z + roof.lattice] }
      all('roofGirder', floor(a), floor(b), [b, girder, skinAt(b, girder)], [a, girder, skinAt(a, girder)]); all('roofTop', crown(a), crown(b), [b, girder, skinAt(b, girder)], [a, girder, skinAt(a, girder)])
      for (let k = 0; k < 8; k++) { const on = (x, v) => { const y = mix(girder, behind(x), v / 8); return [x, y, skinAt(x, y)] }; all('roofSkin', on(a, k), on(b, k), on(b, k + 1), on(a, k + 1)) }
      all('roofHood', [a, behind(a), skinAt(a, behind(a))], [b, behind(b), skinAt(b, behind(b))], eave(b), eave(a))
      for (const [up, tall] of [[-0.18, 0.36], [1, 0.1], [2, 0.1], [2.85, 0.15]]) all('roofLattice', ...[[a, 0], [b, 0], [b, tall], [a, tall]].map(([x, v]) => [x, pipe(x)[0], pipe(x)[1] + up + v]))
      for (const k of [0, 0.25, 0.5, 0.75]) { const x = mix(a, b, k), [y, z] = pipe(x), w = k ? 0.04 : 0.09; all('roofLattice', [x - w, y, z], [x + w, y, z], [x + w, y, z + roof.lattice], [x - w, y, z + roof.lattice]) }
    })
    if (!fine) for (const [p, q, kind] of netOf(side)) if (kind === 'low') ribbon(all, 'roofBar', p, q, 0.12)
    for (const [p, q, half, name] of postsOf(side)) beam(all, name, p, q, half)
    for (const line of walksOf(side)) for (let i = 1; i < line.length; i++) beam(all, 'walk', line[i - 1], line[i], fine ? 0.17 : 0.3)
    for (const { at: [x, y, z] } of lampsOf(side)) { const r = roof.lamps.size / 2, c = Math.cos(Math.PI / 6) * r, s = r / 2; all('lamp', [x - r, y - s, z - c], [x + r, y - s, z - c], [x + r, y + s - r, z + c], [x - r, y + s - r, z + c]) }
  }
}
export function netSteel(mesh, colour, kind, beamColour) {
  for (const { way, girder, pipe, skinAt } of roofs) for (const [i, x] of columns.entries()) {
    const back = pipe(x)[0] - roof.hood[0], tall = i % 2 ? 0.42 : 0.6, on = (k, down) => { const y = mix(girder, back, k / 8); return [x, way * y, skinAt(x, y) - down] }
    for (let k = 0; k < 8; k++) mesh.quad(on(k, tall), on(k + 1, tall), on(k + 1, 0.02), on(k, 0.02), beamColour, kind)
  }
  for (const side of roofs) for (const [p, q, layer] of netOf(side)) {
    const [a, b] = [p, q].map(([x, y, z]) => [x, side.way * y, z]), half = layer === 'web' ? 0.08 : 0.1, [dx, dy] = [b[0] - a[0], b[1] - a[1]], long = Math.hypot(dx, dy) || 1, out = [-dy / long, dx / long]
    for (const way of [-1, 1]) {
      const edge = ([x, y, z]) => [x + way * out[0] * half, y + way * out[1] * half, z + half * 0.4], keel = ([x, y, z]) => [x, y, z - half], k = mesh.nor.length
      mesh.quad(edge(a), edge(b), keel(b), keel(a), colour, kind); if (mesh.nor.length > k) for (const c of [0, 1]) mesh.nor.set([way * out[0] * 120, way * out[1] * 120, 0], k + c * 4)
      if (mesh.nor.length > k) for (const c of [2, 3]) mesh.nor.set([0, 0, -127], k + c * 4)
    }
  }
}
// 下から見える帯1枚の棒と、4つの面の棒。
function ribbon(all, name, p, q, half) { const [dx, dy] = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(dx, dy) || 1, [sx, sy] = [-dy / l * half, dx / l * half]; all(name, [p[0] - sx, p[1] - sy, p[2]], [q[0] - sx, q[1] - sy, q[2]], [q[0] + sx, q[1] + sy, q[2]], [p[0] + sx, p[1] + sy, p[2]]) }
export function beam(all, name, p, q, half) {
  const v = q.map((c, i) => c - p[i]), l = Math.hypot(...v), level = Math.hypot(v[0], v[1]), s = level < l * 1e-3 ? [half, 0, 0] : [-v[1] / level * half, v[0] / level * half, 0], t = [v[1] * s[2] - v[2] * s[1], v[2] * s[0] - v[0] * s[2], v[0] * s[1] - v[1] * s[0]].map(c => c / l), at = (e, i, j) => e.map((c, k) => c + i * s[k] + j * t[k])
  for (const [i, j, i2, j2] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) all(name, at(p, i, j), at(p, i2, j2), at(q, i2, j2), at(q, i, j))
}
