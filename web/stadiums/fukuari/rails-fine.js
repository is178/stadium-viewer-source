import { blocks, d, decks, dim, rowLine, stadium, toDeck } from './geometry.js'
import { path, point } from './pen.js'
import { spans, stairs } from './stands.js'
import { letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { along } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const R = stadium.shell.rails, T = stadium.shell.stands, M = R.make, behind = stadium.shell.chairs.riser_behind, [[, lowLast], [upFirst, lastRow]] = stadium.stands.tiers
const ink = Object.fromEntries(Object.entries(R.colours.items).map(([key, hex]) => [key, albedo(parseInt(hex.slice(1), 16))]))

const tread = (stand, row) => { const { at, floor } = rowLine(row, stand), deep = dim(row >= upFirst ? 'row_depth_upper' : 'row_depth', stand); return { floor, front: row === 1 ? 0 : at - deep + behind, back: row === lowLast ? Math.max(at + behind, dim('walk_edge', stand) ?? 0) : at + behind } }
const platform = stand => stand === 'south' ? T.rear.platform : [0, 0]
const rearFloor = stand => tread(stand, lastRow).floor + platform(stand)[0]
function floorAt(stand, s) {
  if (s < 0) return 0
  for (let row = 1; row <= lastRow; row++) { const t = tread(stand, row); if (s >= t.front && s <= t.back) return t.floor }
  if (s > tread(stand, lowLast).back && s < tread(stand, upFirst).front) return d.walk_floor
  return s > tread(stand, lastRow).back + platform(stand)[1] ? rearFloor(stand) : tread(stand, lastRow).floor
}

// 席の表で横に続く所（cover）と、その中の席の無い所（aisles：縦の通路と区画の端の余りの床）。stands.js の spans をそのまま使い、通路の決め方を stands とそろえる。steps は、段の付いた本当の縦の通路（幅が通路2本分より狭い所）。
function seating(stand, row) {
  const list = spans(stand, row).toSorted((p, q) => p[0] - q[0]), cover = []
  for (const [a, b] of list) { const last = cover.at(-1); if (last && a - last[1] < 1e-3) last[1] = Math.max(last[1], b); else cover.push([a, b]) }
  const aisles = list.filter(([, , kind]) => kind !== 'seat').map(([a, b]) => [a, b])
  return { cover, aisles, steps: list.filter(([a, b, kind]) => kind === 'aisle' && b - a < 2 * d.aisle_width).map(([a, b]) => [a, b]) }
}
const minus = (ranges, holes) => holes.reduce((left, [p, q]) => left.flatMap(([a, b]) => [[a, Math.min(b, p)], [Math.max(a, q), b]].filter(([x, y]) => y - x > 0.05)), ranges)
const bridge = (ranges, most) => ranges.reduce((out, [a, b]) => { const last = out.at(-1); if (last && a - last[1] < most) last[1] = b; else out.push([a, b]); return out }, [])

// 線（上の縁の折れ線）を、縦の通路の所で切る。線の角と切れた所だけを残す。
function cut(stand, line, holes) {
  if (!holes.length) return [line]
  const deck = decks[stand], out = []
  let run = []
  const close = () => { if (run.length > 1) { run.at(-1).keep = true; out.push(run.filter(q => q.keep).map(q => q.p)) } run = [] }
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1))
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      const p = a.map((v, k) => v + (b[k] - v) * j / n), { u } = toDeck(deck, { x: p[0], y: p[1] })
      if (holes.some(([lo, hi]) => u > lo && u < hi)) { close(); continue }
      run.push({ p, keep: !run.length || j === 0 || j === n })
    }
  }
  close()
  return out
}

// 手すり：上の縁が線。横の棒は上の縁から bars だけ下、柱は真下の床まで（high より長くしない）。square は角のパイプ、flat は平たい棒。
const pipe = (mesh, p, q, thick, colour) => mesh.pipes.add(p, q, thick / 2, colour)
function frame(mesh, stand, run, spec, footOf) {
  const deck = decks[stand], colour = ink[spec.colour], r = spec.flat ? spec.flat[1] / 2 : spec.pipe / 2, foot = footOf ?? (p => Math.max(floorAt(stand, toDeck(deck, { x: p[0], y: p[1] }).s), p[2] - spec.high)), feet = run.map(foot)
  const bar = (p, q) => spec.flat ? mesh.beam(p, q, spec.flat[0], colour, KIND.steel, spec.flat[1]) : spec.square ? mesh.beam(p, q, spec.pipe, colour, KIND.steel) : pipe(mesh, p, q, spec.pipe, colour)
  for (const drop of spec.bars) for (let k = 1; k < run.length; k++) {
    const [p, q] = [run[k - 1], run[k]], zp = p[2] - drop - r, zq = q[2] - drop - r
    if (zp > feet[k - 1] + r && zq > feet[k] + r) bar([p[0], p[1], zp], [q[0], q[1], zq])
  }
  for (const p of along(run, spec.gap, spec.post)) { const z = foot(p), a = [p[0], p[1], z], b = [p[0], p[1], p[2] - 2 * r]; if (b[2] > z) spec.square ? mesh.beam(a, b, spec.post, colour, KIND.steel) : pipe(mesh, a, b, spec.post, colour) }
}
const lines = name => Object.values(R.lines[name] ?? T.lines[name] ?? {}).flat()
const fromLine = (mesh, name, stand, spec, row) => { for (const line of lines(name)) for (const run of cut(stand, line, row ? seating(stand, row).aisles : [])) frame(mesh, stand, run, spec) }
const level = (mesh, stand, row, s, z, spec) => { const { cover, aisles } = seating(stand, row); for (const [a, b] of minus(cover, aisles)) frame(mesh, stand, path(decks[stand], a, b, s, z), spec) }

// shell.stands の線（2階の前の壁の上）を、板の u で引けるようにする。
function wallOf(stand) {
  const deck = decks[stand], list = lines(`${stand}_upper_wall`).flatMap(line => line.map(p => ({ ...toDeck(deck, { x: p[0], y: p[1] }), z: p[2] }))).toSorted((a, b) => a.u - b.u)
  return u => {
    if (list.length < 2) return { s: tread(stand, upFirst).front, z: d.upper_front_top }
    const k = Math.min(list.length - 1, Math.max(1, list.findIndex(q => q.u >= u))), a = list[k - 1], b = list[k], t = Math.min(1, Math.max(0, (u - a.u) / (b.u - a.u || 1)))
    return { s: a.s + (b.s - a.s) * t, z: a.z + (b.z - a.z) * t }
  }
}
function upperRail(mesh, stand) {
  const deck = decks[stand], wall = wallOf(stand), { cover, aisles } = seating(stand, upFirst), on = T.wall.upper_thick / 2
  for (const [a, b] of minus(cover, aisles)) {
    const n = Math.max(1, Math.ceil((b - a) / 2))
    frame(mesh, stand, Array.from({ length: n + 1 }, (_, i) => { const u = a + (b - a) * i / n, w = wall(u); return point(deck, u, w.s + on, w.z + M.upper.high) }), M.upper)
  }
}
// 線の無い横の通路の手すりは、上の端をメインとバックの線の高さの平均にそろえる。
const walkTop = () => { const z = ['back_walk_rail', 'main_walk_rail'].flatMap(name => lines(name).flat().map(p => p[2])); return z.length ? z.reduce((a, b) => a + b, 0) / z.length : d.walk_floor + M.walk.high }
const walkRail = (mesh, stand) => level(mesh, stand, lowLast, tread(stand, lowLast).back + 0.05, walkTop(), M.walk)
const rearRail = (mesh, stand) => stand === 'south'
  ? level(mesh, stand, lastRow, tread(stand, lastRow).back + platform(stand)[1] - 0.05, rearFloor(stand) + M.south_rear.high, M.south_rear)
  : level(mesh, stand, lastRow, tread(stand, lastRow).back + 0.035, tread(stand, lastRow).floor + M.rear.high, M.rear)

function fence({ mesh, bars }, stand) {
  const deck = decks[stand], { high, out, gap, pipe: thick, top, post, eye, wire } = M.fence, colour = ink[M.fence.colour]
  const s = tread(stand, lastRow).back + platform(stand)[1] + T.rear.deep - 0.05, z = rearFloor(stand), code = -(Math.round(eye * 1000) + 1000 * Math.round(wire * 1000)), at = (u, h) => point(deck, u, s + out * h / high, z + h)
  for (const [a, b] of bridge(seating(stand, lastRow).cover, 15)) {
    const us = path(deck, a, b, s, z).map(p => toDeck(deck, { x: p[0], y: p[1] }).u)
    let run = 0
    for (let k = 1; k < us.length; k++) { const p = at(us[k - 1], 0), q = at(us[k], 0), v = run + Math.hypot(q[0] - p[0], q[1] - p[1]); bars.quad(p, q, at(us[k], high), at(us[k - 1], high), ink[M.fence.net], code, [run, 0, v, 0, v, high, run, high]); run = v }
    for (let k = 1; k < us.length; k++) mesh.pipes.add(at(us[k - 1], high), at(us[k], high), top / 2, colour)
    for (const h of M.fence.bars.filter(h => h < high)) for (let k = 1; k < us.length; k++) pipe(mesh, at(us[k - 1], h), at(us[k], h), thick, colour)
    for (const p of along(path(deck, a, b, s, z), gap)) { const { u } = toDeck(deck, { x: p[0], y: p[1] }); mesh.pipes.add(at(u, 0), at(u, high - top * 0.3), post / 2, colour, { round: [0, 0] }) }
  }
}

// 横の通路から2階へ上がる鉄の階段（stands.js の stairs の centre）の、通路側の桁の上の手すり。段の向き・勾配・上の端のずれ・壁からの離れは、stands と同じく階段の線（shell.stands.lines の main_stairs・back_stairs）から読み、線の無い南と北はバックの形を写す。
function stairShape(stand) {
  const from = T.lines[`${stand}_stairs`] ? stand : 'back', deck = decks[from], wall = wallOf(from), centres = stairs.filter(t => t.stand === from).map(t => t.centre), high = tread(from, upFirst).floor
  const reads = lines(`${from}_stairs`).map(line => {
    const [bot, top] = line.map(p => ({ p, ...toDeck(deck, { x: p[0], y: p[1] }) })).toSorted((m, n) => m.p[2] - n.p[2]), centre = centres.reduce((c, u) => Math.abs(u - top.u) < Math.abs(c - top.u) ? u : c, Infinity)
    return { du: top.u - centre, ds: top.s - wall(top.u).s, slope: (top.p[2] - bot.p[2]) / Math.abs(top.u - bot.u), way: Math.sign(top.u - bot.u), drop: high - top.p[2] }
  })
  const mean = key => reads.reduce((sum, r) => sum + r[key], 0) / reads.length
  return { du: mean('du'), ds: mean('ds'), slope: mean('slope'), drop: mean('drop'), way: Math.sign(mean('way')) }
}
function stairRails(mesh, stand) {
  const deck = decks[stand], wall = wallOf(stand), walk = d.walk_floor, spec = M.stairs, { du, ds, slope, drop, way } = stairShape(stand), zTop = tread(stand, upFirst).floor - drop
  for (const { centre } of stairs.filter(x => x.stand === stand)) {
    const top = centre + du, s = wall(top).s + ds + 0.03, bottom = top - way * (zTop - walk) / slope
    if ([top, s, bottom].every(Number.isFinite)) frame(mesh, stand, [point(deck, bottom, s, walk + spec.high), point(deck, top, s, zTop + spec.high)], spec, p => p[2] - spec.high)
  }
}

function rampLines() {
  const drawn = lines('main_corner_ramp')
  if (drawn?.length) return drawn
  const front = (lines('main_front_wall') ?? []).flat(), board = lines('corner_passage') ?? []
  return stadium.plan.cuts.filter(c => c.corner === 'sw' || c.corner === 'nw').map(({ poly: [a, b], edge }) => {
    if (edge) {   // 門の縁の上（stands.js の GATES の1本目と同じ線）。両端は、縁の上に残る北・南の端の席に体が当たらないよう 0.7 m ずつ詰める
      const L = Math.hypot(edge[1][0] - edge[0][0], edge[1][1] - edge[0][1]), at = t => edge[0].map((v, j) => v + (edge[1][j] - v) * t)
      ;[a, b] = [at(0.7 / L), at(1 - 0.7 / L)]
    }
    const near = (pts, v) => pts.reduce((m, p) => Math.hypot(p[0] - v[0], p[1] - v[1]) < Math.hypot(m[0] - v[0], m[1] - v[1]) ? p : m)
    return [a, b].map(v => [...v, floorAt('main', toDeck(decks.main, { x: v[0], y: v[1] }).s)])   // 上の端は、斜めの壁の上（stands.js の門の1本目）と同じメインの列の床
  })
}
function cornerRails(mesh) {
  const spec = M.corner
  for (const line of rampLines()) {
    const [p, q] = line, stand = 'main',
    top = v => [v[0], v[1], Math.max(floorAt(stand, toDeck(decks[stand], { x: v[0], y: v[1] }).s) + spec.high, v[2] + 0.3)], wall = v => { const t = Math.hypot(v[0] - p[0], v[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1]); return p[2] + (q[2] - p[2]) * Math.min(1, t) }
    frame(mesh, stand, [top(p), top(q)], spec, wall)
  }
}

function aisleRails(mesh, stand) {
  const deck = decks[stand], { high, every, post, pipe: thin, loop: [wide, tall], inset, colour } = M.aisle, c = ink[colour], r = wide / 2, n = 4
  for (const [from, to] of stadium.stands.tiers) for (let row = to; row >= from; row -= every) {
    const { floor, front } = tread(stand, row), s = front + 0.15
    for (const [a] of seating(stand, row).steps) {
      const u = a + inset, at = (du, h) => point(deck, u + du, s, floor + h), neck = high - tall, bend = high - r
      mesh.pipes.add(at(0, 0), at(0, neck + 0.02), post / 2, c, { round: [0, 1] })
      for (const side of [-1, 1]) mesh.pipes.add(at(side * r, neck), at(side * r, bend), thin / 2, c, { round: [1, 0] })
      for (let k = 0; k < n; k++) { const [p, q] = [k, k + 1].map(i => Math.PI * i / n); mesh.pipes.add(at(r * Math.cos(p), bend + r * Math.sin(p)), at(r * Math.cos(q), bend + r * Math.sin(q)), thin / 2, c, { round: [0, 0] }) }
    }
  }
}

// 入口の口の両わきの手すり。口の場所は stands と同じ式（shell.stands.entrance）、壁の s は shell.stands の2階の前の壁の線。
function entranceRails(mesh) {
  const E = T.entrance, spec = M.entrance, walk = d.walk_floor
  for (const stand of ['main', 'south', 'back', 'north']) {
    const deck = decks[stand], wall = wallOf(stand)
    for (const k of E.at) {
      const u = k * dim('block_upper', stand) - E.shift, { s } = wall(u)
      for (const side of [u - E.wide / 2 - 0.05, u + E.wide / 2 + 0.05]) frame(mesh, stand, [point(deck, side, s - spec.reach, walk + spec.high), point(deck, side, s - 0.05, walk + spec.high)], spec, () => walk)
    }
  }
}

// 入口 A〜P の口の上の番号の板。口の場所は stands と同じ式（shell.stands.entrance）で出し、2階の前の壁の帯の面に貼る。
function signs(mesh) {
  const { wide, tall } = R.sign, E = T.entrance
  for (const stand of ['main', 'south', 'back', 'north']) {
    const deck = decks[stand], wall = wallOf(stand)
    E.at.forEach((k, i) => {
      const u = k * dim('block_upper', stand) - E.shift, { s, z } = wall(u), z0 = z - T.wall.upper_band + (T.wall.upper_band - tall) / 2, at = (du, dz) => point(deck, u + du, s - 0.02, z0 + dz)
      letters(mesh, E.names[stand][i], [at(wide / 2, 0), at(-wide / 2, 0), at(-wide / 2, tall), at(wide / 2, tall)], ink.plate)
    })
  }
}

export const looks = {}
export const pieces = {
  back_rear_rail({ mesh }) { for (const line of lines('back_rear_rail')) frame(mesh, 'back', line, M.rear) },
  main_stairs_rail({ mesh }) { stairRails(mesh, 'main') },
  back_stairs_rail({ mesh }) { stairRails(mesh, 'back') },
  south_stairs_rail({ mesh }) { stairRails(mesh, 'south') },
  corner_end_rail({ mesh }) { cornerRails(mesh) },
  back_walk_rail({ mesh }) { fromLine(mesh, 'back_walk_rail', 'back', M.walk) },
  back_upper_rail({ mesh }) { fromLine(mesh, 'back_upper_rail', 'back', M.upper) },
  main_front_rail({ mesh }) { fromLine(mesh, 'main_front_rail', 'main', M.front) },
  main_walk_rail({ mesh }) {
    const { tall, band } = R.board, low = (v, h) => [v[0], v[1], v[2] - h]
    for (const run of lines('main_walk_rail')) {
      frame(mesh, 'main', run, { ...M.walk, colour: 'board' })
      for (let k = 2; k < run.length; k += 4) {
        const [p, q] = [run[k - 1], run[k]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l * 0.01, -(q[0] - p[0]) / l * 0.01, 0], off = (v, h, m) => low(v.map((c, i) => c + n[i] * m), h)
        for (const [top, bottom, colour] of [[0, band, ink.band], [band, tall, ink.board]]) { mesh.quad(off(p, bottom, 1), off(q, bottom, 1), off(q, top, 1), off(p, top, 1), colour, KIND.plain); mesh.quad(off(q, bottom, -1), off(p, bottom, -1), off(p, top, -1), off(q, top, -1), colour, KIND.plain) }
      }
    }
  },
  south_upper_rail({ mesh }) { fromLine(mesh, 'south_upper_rail', 'south', M.upper) },
  main_upper_rail({ mesh }) { upperRail(mesh, 'main') },
  main_rear_rail({ mesh }) { rearRail(mesh, 'main') },
  south_walk_rail({ mesh }) { walkRail(mesh, 'south') },
  south_rear_rail(kit) { rearRail(kit.mesh, 'south'); fence(kit, 'south') },
  back_rear_fence(kit) { fence(kit, 'back') },
  north_rails(kit) { walkRail(kit.mesh, 'north'); upperRail(kit.mesh, 'north'); rearRail(kit.mesh, 'north'); fence(kit, 'north'); stairRails(kit.mesh, 'north'); aisleRails(kit.mesh, 'north') },
  entrance_sign({ mesh }) { signs(mesh) },
  entrance_rail({ mesh }) { entranceRails(mesh) },
  main_aisle_rail({ mesh }) { aisleRails(mesh, 'main') },
  back_aisle_rail({ mesh }) { aisleRails(mesh, 'back') },
  south_aisle_rail({ mesh }) { aisleRails(mesh, 'south') },
}
export const kinds = ''
export const head = ''
