import { d, halfRow, stadium } from './geometry.js'
import { deckOf, decks, facets, lengthTo, locate, onDeck, pairs, point, spot } from './pen.js'
import { pen } from '../../src/pen.js'

const T = stadium.shell.stands, { colours: C, walls: W, ends, front: F, side: Q, corner, walk, tier, mouths, cutouts, rear, rear_side: rim, diagonal, end_face: E, centre: M, screen } = T, hex = text => parseInt(text.slice(1), 16)
export const light = {
  step_rows: hex(C.step), step_bare: hex(C.step), step_aisle: hex(C.aisle), step_aisle_half: hex(C.aisle), step_empty_screen: hex(C.step), step_walk_1f: hex(C.walk), step_walk_front: hex(C.walk), step_walk_upper: hex(C.walk), step_walk_behind: hex(C.walk), step_corner: hex(C.walk), step_super: hex(C.step), seat_wheelchair: hex(C.walk), step_diagonal: hex(C.step),
  wall_front_main: hex(C.deck_edge), wall_front_gap: hex(C.gap), wall_front_deck: hex(C.walk), wall_front_back: hex(C.back_wall), wall_kerb: 0xd8d2c8, wall_kerb_inner: 0x8a6a58, gate_corner_slopes: hex(C.back_wall), wall_corner_seam: hex(C.cap),
  wall_side: 0xb3b8b9, wall_side_cap: hex(C.cap), wall_side_planks: hex(C.planks), wall_side_panel: hex(C.panel), wall_side_gaps: 0x9aa6a8,
  wall_tier_front: hex(C.band), wall_tier_soffit: 0x4c4a47, wall_mid1: hex(C.wall), wall_mid2: hex(C.wall), wall_mid3: hex(C.wall), wall_rear: hex(C.rear), wall_rear_pilasters: 0x9ba3a6, wall_side_rear: hex(C.rear), wall_rear_diagonal: 0xd3d7d8, wall_end_faces: 0xb4babb, wall_end_holes: 0x23211f, wall_end_shade: 0x332e2a, wall_end_brace: 0x1c1b1b,
  gate_mid_mouths: 0x6d7274, gate_seat_cutouts: 0x9da19f, gate_cutout_stairs: hex(C.aisle), gate_cutout_boards: 0xe4e6e6, gate_inside: 0x6b6c6e, gate_lower_mouths: hex(C.lintel), room_north_shutter: 0xc3cac8, room_south_window: 0x14161a
}

const LONG = ['main', 'back'], long = deck => LONG.includes(deck.stand), pick = (table, deck) => table[deck.name] ?? table[`${deck.part} ${long(deck) ? 'long' : 'short'}`] ?? table[deck.part]
const last = list => list[list.length - 1], between = (v, a, b) => v > a && v < b, both = ranges => ranges.flatMap(([a, b]) => [[-b, -a], [a, b]]), mirrored = list => list.flatMap(v => v ? [-v, v] : [0]).sort((a, b) => a - b)
const minus = (ranges, holes) => holes.reduce((left, [p, q]) => left.flatMap(([a, b]) => [[a, Math.min(b, p)], [Math.max(a, q), b]].filter(([x, y]) => y - x > 0.01)), ranges)
function along(line, v) { const i = Math.max(1, line.findIndex(p => p[0] >= v)), [a, b] = v >= last(line)[0] ? [last(line), last(line)] : [line[i - 1], line[i]], k = b[0] > a[0] ? Math.max(0, (v - a[0]) / (b[0] - a[0])) : 0; return a.map((x, j) => x + (b[j] - x) * k) }

const floorOf = (deck, row) => deck.line(row).floor, firstAt = deck => deck.line(deck.rows[0]).at, frontOf = deck => deck.stand === 'main' && deck.part === '2F後' ? W.main_glass[0] : firstAt(deck) - (pick(W.off, deck) ?? 0), wider = (deck, u, s, m) => u + m * Math.sign(u) / (lengthTo(deck, Math.abs(u), s) - lengthTo(deck, Math.abs(u) - 1, s))
const below = deck => deckOf(deck.stand, { '2F後': '2F前', '3F': '2F後', '4F': '3F' }[deck.part]), lowFloor = deck => floorOf(below(deck), last(below(deck).rows))
const named = (list, deck) => list.filter(({ decks }) => decks.includes(deck.name)).flatMap(({ at, half, top }) => mirrored(at).map(u => ({ u, half, top })))

const half = rear.line.flatMap(([a, ...rest]) => a === 'front' ? [-1, 1].map(k => [rest[0] + k * rear.front_half, rest[1], rest[2] - rear.front_drop, 1]).filter(([u]) => u > 0) : [[a, ...rest, 0]])
const rearLine = (deck, points) => { const at = firstAt(deck), right = points.filter(([u]) => u > 0).map(([u, ...rest]) => [-u, ...rest]).reverse(); return [...right, ...points].map(([u, s, ...rest]) => [u, at + s, ...rest]) }
const rears = new Map(decks.flatMap(deck => deck.part === '4F' ? [[deck, rearLine(deck, half)]] : !long(deck) && deck.part === '2F後' ? [[deck, rearLine(deck, rim.line)]] : []))

const cornerLines = new Map(['north', 'south'].map(stand => {
  const deck = deckOf(stand, '1F後'), sign = stand === 'north' ? 1 : -1, on = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const [x, y] = [0, 1].map(k => a[k] + (b[k] - a[k]) * i / n), { u, s } = locate(deck, { x: sign * x, y }); return [Math.abs(u), s] })
  return [deck, [...on(corner.front, corner.p, 4), ...on(corner.p, corner.q, 12).slice(1)]]
}))

function endAt(deck, s) { const u = pick(ends.at, deck), back = pick(ends.taper, deck); return back ? u + (back - u) * Math.min(1, Math.max(0, (s - frontOf(deck)) / (deck.line(last(deck.rows)).at + 1.2 - frontOf(deck)))) : u }
function endOf(deck, row) {
  if (deck.part === '4F') { const [[u1, s1], [u0, s0]] = rear.end.line, k = Math.min(1, Math.max(0, (deck.line(row).at - firstAt(deck) - s0) / (s1 - s0))); return u0 + (u1 - u0) * k }
  return !long(deck) && deck.part === '1F後' && row < 12 ? Q.end : endAt(deck, deck.line(row).at + halfRow)
}
function holesOf(deck, row) {
  const n = row - deck.rows[0], cut = cutouts.at[deck.name]
  if (cut && n < cutouts.rows) return [...both(cut), ...(deck.name === 'main 3F' ? [[-M.terrace_u.seat_p5_p8[1], M.terrace_u.seat_p5_p8[1]]] : [])]
  if (deck.name === 'main 2F後') return [[-W.main_side, W.main_side]]
  if (deck.name === 'main 3F') return [[-M.terrace_u.seat_p5_p8[1], M.terrace_u.seat_p5_p8[1]]]
  if (deck.name === 'main 1F前' && deck.line(row).at < F.gate_back) return [F.gate]
  return deck.name === 'main 1F後' && row >= M.pit_rows[0] && row <= M.pit_rows[1] ? M.pits : []
}
const extras = (deck, row) => stadium.shell.chairs.extra.filter(e => e.stand === deck.stand && e.part === deck.part && e.kind === 'seat_red_arm' && e.rows.some(([r]) => r === row)).flatMap(e => e.runs.map(([right, left]) => ({ right, left })))

function layout(deck) {
  const runs = new Map(deck.rows.map(row => [row, [...deck.line(row).runs, ...extras(deck, row)].sort((a, b) => a.right - b.right)])), aisles = [], upper = !deck.part.startsWith('1F') && deck.part !== '2F前'
  const wide = (row, a, b) => { const { at } = deck.line(row); return lengthTo(deck, b, at) - lengthTo(deck, a, at) }
  for (const row of deck.rows) {
    const list = runs.get(row), edge = endOf(deck, row), gaps = pairs(list).map(([a, b]) => [a.left, b.right])
    if (upper && list.length) { gaps.push([-edge, list[0].right], [last(list).left, edge]); for (const [a, b] of holesOf(deck, row + cutouts.rows)) { const near = list.filter(r => r.right >= b)[0], far = last(list.filter(r => r.left <= a)); if (near) gaps.push([b, near.right]); if (far) gaps.push([far.left, a]) } }
    for (const [a, b] of gaps) { const w = wide(row, a, b); if (w < 0.7 || w > 2.4) continue; const same = aisles.find(list => { const [, p, q] = last(list); return Math.min(b, q) - Math.max(a, p) > 0.3 * Math.min(b - a, q - p) }); same ? same.push([row, a, b]) : aisles.push([[row, a, b]]) }
  }
  return row => {
    const near = Math.min(last(deck.rows), row), list = runs.get(near) ?? [], edge = endOf(deck, near), reach = row > last(deck.rows) ? [] : list
    const ways = aisles.map(all => all.reduce((best, one) => Math.abs(one[0] - near) < Math.abs(best[0] - near) ? one : best)).filter(([r, a, b]) => Math.abs(r - near) < 16 && !reach.some(run => Math.min(run.left, b) - Math.max(run.right, a) > 0.25)).map(([, a, b]) => [a, b, 'aisle'])
    return minus([[-edge, edge]], holesOf(deck, near)).flatMap(([from, to]) => {
      const inner = ways.map(([a, b, kind]) => [Math.max(a, from), Math.min(b, to), kind]).filter(([a, b]) => b - a > 0.15).sort((a, b) => a[0] - b[0]), rest = minus([[from, to]], inner).flatMap(([a, b]) => {
        const here = reach.map(run => [Math.max(run.right, a), Math.min(run.left, b)]).filter(([p, q]) => q - p > 0.1); if (!here.length) return [[a, b, 'bare']]
        const p = here[0][0] - a < 1.2 ? a : here[0][0], q = b - last(here)[1] < 1.2 ? b : last(here)[1]; return [[a, p, 'bare'], [p, q, 'seat'], [q, b, 'bare']].filter(([x, y]) => y - x > 0.01)
      })
      return [...inner, ...rest]
    })
  }
}
function sheetOn(add, deck, folds = facets) {
  return (name, from, to, low, high, marks = []) => {
    const cuts = [...folds(deck, from, to), ...marks.filter(u => between(u, from + 0.01, to - 0.01))].sort((a, b) => a - b).filter((u, i, all) => !i || u - all[i - 1] > 0.005)
    for (const [a, b] of pairs(cuts)) { const points = [[a, low], [b, low], [b, high], [a, high]].map(([u, line]) => [u, ...line(u)]), [u, v] = [a, b].map(w => lengthTo(deck, w, points[0][1])); if (Math.max(...points.slice(2).map(([, s, z], i) => Math.hypot(s - points[1 - i][1], z - points[1 - i][2]))) > 0.005) add(name, points.map(([w, s, z]) => spot(deck, w, s, z)), [u, 0, v, 0, v, 1, u, 1]) }
  }
}

// 重なる面を離す高さ（ちらつき止め）と、床と縁の端を、端の壁の中へ引く長さ。
const APART = 0.012, INSET = 0.12
const straight = (add, deck) => pen(add, { at: (u, s, z) => spot(deck, u, s, z), run: (u, s) => lengthTo(deck, u, s) })
function steps(add, deck, fine) {
  const bent = onDeck(add, deck), flatDraw = straight(add, deck), bentSheet = sheetOn(add, deck), flatSheet = sheetOn(add, deck, (_, a, b) => [a, b]), parts = layout(deck), wall = rears.get(deck)?.filter(p => !p[3]), final = last(deck.rows), depth = u => wall ? along(wall, u)[1] : Infinity
  const names = { seat: 'step_rows', aisle: 'step_aisle', bare: 'step_bare' }, nameOf = ([a, b, kind]) => (fine ? kind === 'bare' : b - a < 40) && deck.part === '2F後' && !long(deck) && Math.abs(a + b) / 2 < 14.5 ? 'step_empty_screen' : names[fine ? kind : 'seat']
  const top = floorOf(deck, final) + floorOf(deck, final) - floorOf(deck, final - 1), level = row => row > final ? top : floorOf(deck, row), rows = wall ? [...deck.rows, final + 1] : deck.rows
  const marksAt = s => wall ? pairs(wall).filter(([a, b]) => (a[1] - s) * (b[1] - s) < 0).map(([a, b]) => a[0] + (b[0] - a[0]) * (s - a[1]) / (b[1] - a[1])) : []
  const merge = list => fine ? list : list.sort((a, b) => a[0] - b[0]).reduce((out, [a, b, kind]) => { const prev = last(out), name = nameOf([a, b, kind]); prev && Math.abs(prev[1] - a) < 0.02 && prev[3] === name ? prev[1] = b : out.push([a, b, kind, name]); return out }, [])
  const tight = wall && !long(deck), startOf = row => { const need = deck.line(final).at + (row - final) * 0.8 - halfRow + rim.tread, i = wall.findIndex(([u, s]) => u >= 0 && s >= need); if (i < 0) return Infinity; const [a, b] = [wall[i - 1], wall[i]]; return a[0] < 0 ? 0 : a[0] + (b[0] - a[0]) * (need - a[1]) / (b[1] - a[1]) }
  const starts = tight ? new Map([...rows, final + 2].map(row => [row, Math.min(startOf(row), ...(row > deck.rows[0] && row <= final ? deck.line(row - 1).runs.flatMap(run => [run.right, run.left]).map(Math.abs) : []))]).map(([row, u]) => [row, [-1, 1].map(sign => { const way = parts(row).find(([a, b, kind]) => kind === 'aisle' && between(sign * u, a, b)); return way ? Math.max(...way.slice(0, 2).map(v => sign * v)) : u })])) : new Map()
  if (tight) for (const row of rows.slice(1)) { const s = deck.line(final).at + (row - final) * 0.8 - halfRow; starts.get(row).forEach((u, i) => { const sign = i * 2 - 1; if (u > 0 && u < endOf(deck, row)) bent.fin(fine ? 'step_bare' : 'step_rows', sign * u, [[s, level(row - 1)], [depth(u), level(row - 1)], [depth(u), level(row)], [s, level(row)]]) }) }
  for (const row of rows) {
    const at = deck.line(Math.min(row, final)).at + (row > final ? 0.8 : 0), s0 = at - halfRow, s1 = row > final ? 1e3 : at + halfRow, z = level(row), list = merge(parts(row)), marks = wall ? [...wall.filter(([, s]) => s > s0 && s < s1).map(([u]) => u), ...marksAt(s0), ...marksAt(s1)] : []
    for (const part of list) {
      const [a, b, kind] = part, name = part[3] ?? nameOf(part), narrow = kind === 'aisle' && fine && row > deck.rows[0] && row < final, draw = narrow ? flatDraw : bent, sheet = narrow ? flatSheet : bentSheet
      const beam = row === 12 && Math.max(-a, b) > 80 && cornerLines.get(deck)
      if (tight) {
        const [from, up] = [row, row + 1].map(r => starts.get(r)), sides = [-up[0], -from[0], from[1], up[1]].filter(Number.isFinite)
        for (const [p, q] of pairs([a, ...sides.filter(u => between(u, a + 0.01, b - 0.01)), b].sort((x, y) => x - y))) {
          const m = Math.abs(p + q) / 2, i = p + q > 0 ? 1 : 0; if (m < from[i]) continue
          sheet(name, p, q, () => [s0, z], m < up[i] ? u => [depth(u), z] : () => [s1, z], marks); if (m < up[i]) continue
          draw.band(name, [s1, z], [s1, level(row + 1)], p, q); if (fine && kind === 'aisle') halfStep(flatDraw, [p, q], [at, s1], z, level(row + 1))
        }
        continue
      }
      if (wall) sheet(name, a, b, u => [Math.min(s0, depth(u)), z], u => [Math.min(s1, depth(u)), z], marks); else if (beam) bentSheet(name, a, b, u => [Math.max(s0, along(beam, Math.abs(u))[1] + 0.03), z], () => [s1, z], beam.flatMap(([u]) => [-u, u])); else draw.band(name, [s0, z], [s1, z], a, b)
      if (row >= final && !wall || row > final) continue
      const next = level(row + 1), open = minus([[a, b]], holesOf(deck, row + 1)), clear = u => depth(u) > s1 - 0.01
      for (const [p, q] of open) {
        if (wall) sheet(name, p, q, () => [s1, z], u => [s1, clear(u) ? next : z], marksAt(s1).flatMap(u => [u - 0.02, u + 0.02])); else draw.band(name, [s1, z], [s1, next], p, q)
        if (fine && kind === 'aisle' && [p, q].every(u => clear(u))) halfStep(flatDraw, [p, q], [at, s1], z, next)
      }
    }
  }
}
function halfStep(draw, [a, b], [s0, s1], z, next) {
  const mid = (z + next) / 2; draw.band('step_aisle_half', [s0, z], [s0, mid], a, b); draw.band('step_aisle_half', [s0, mid], [s1, mid], a, b)
}

const lip = (draw, s, z, floor, from, to, wide, names = ['wall_kerb', 'wall_kerb_inner']) => { draw.band(names[0], [s, z], [s + wide, z], from, to); draw.band(names[1], [s + wide, z], [s + wide, floor], from, to) }

const edge = (draw, s, z, floor, from, to, wide) => { lip(draw, s, z, z - W.kerb_line, from, to, wide); draw.band('wall_kerb', [s + wide, z - W.kerb_line], [s + wide, floor], from, to) }

function lower(add, fine) {
  for (const stand of LONG) {
    const deck = deckOf(stand, '1F前'), after = deckOf(stand, '1F後'), draw = onDeck(add, deck), behind = onDeck(add, after), s = frontOf(deck), end = pick(ends.at, deck), high = stand === 'main' ? F.main_top : d.front_wall_top, floor = high - F.floor_drop, { at, floor: first } = deck.line(deck.rows[0])
    const ranges = stand === 'main' ? minus([[-end, end]], [F.gate]) : [[-end, end]], deckName = stand === 'main' ? 'wall_front_deck' : 'step_walk_front'
    for (const [a, b] of ranges) {
      if (stand === 'main') {
        const [low, up] = F.gap, back = s + F.gap_deep
        draw.strip('wall_front_main', [[s, 0], [s, F.curb], [s + 0.2, F.curb]], a, b); draw.strip('wall_front_gap', [[s + 0.2, F.curb], [back, low], [back, up], [s, up]], a, b); draw.band('wall_front_main', [s, up], [s, high], a, b)
        for (const u of [a, b]) if (Math.abs(u) < 5) { draw.fin('wall_front_gap', u, [[s, F.curb], [back, F.curb], [back, up], [s, up]]); draw.fin('wall_front_main', u, [[s, up], [at - halfRow, up], [at - halfRow, high], [s, high]]) }
      } else draw.band('wall_front_back', [s, 0], [s, high], a, b)
      lip(draw, s, high, floor, a, b, F.kerb); draw.strip(deckName, [[s + F.kerb, floor], [at - halfRow, floor], [at - halfRow, first]], a, b)
    }
    if (stand === 'main') { const row = deck.rows.find(r => deck.line(r).at > F.gate_back); draw.band('step_bare', [F.gate_back, 0], [F.gate_back, floorOf(deck, row)], ...F.gate); for (const u of F.gate) for (const r of deck.rows.filter(r => r < row)) { const { at, floor } = deck.line(r); draw.fin('step_bare', u, [[at - halfRow, 0], [at + halfRow, 0], [at + halfRow, floor], [at - halfRow, floor]]) } }
    const nine = deck.line(last(deck.rows)), ten = after.line(after.rows[0]), z = d.cross_aisle_floor, s0 = nine.at + halfRow, s1 = ten.at - halfRow
    draw.strip('step_walk_1f', [[s0, nine.floor], [s0, z], [s1, z], [s1, ten.floor]], -end, end)
    if (fine) { for (const [a, b, kind] of layout(deck)(last(deck.rows))) if (kind === 'aisle') halfStep(draw, [a, b], [nine.at, s0], nine.floor, z); for (const [a, b, kind] of layout(after)(after.rows[0])) if (kind === 'aisle') halfStep(behind, [a, b], [s1 - halfRow, s1], z, ten.floor) }
    slope(add, deck, after)
  }
  for (const stand of ['north', 'south']) sideWall(add, deckOf(stand, '1F後'), fine)
  for (const deck of decks.filter(({ part }) => part === '1F後')) {
    const draw = onDeck(add, deck), { at, floor } = deck.line(last(deck.rows)), s = at + halfRow, z = floor + walk.behind[0], end = pick(ends.at, deck), mid = deck.stand === 'main' ? [[-W.main_side, W.main_side]] : []
    draw.band('step_rows', [s, floor], [s, z], -end, end); for (const [a, b] of minus([[-end, end]], mid)) draw.band('seat_wheelchair', [s, z], [s + walk.behind[1], z], a, b)
    for (const [a, b] of mid) draw.band('seat_wheelchair', [s, z], [s + walk.behind_main_centre, z], a, b)
  }
}
function slope(add, first, second) {
  const [thick, high] = corner.seam, end = pick(ends.at, first), after = Math.hypot(corner.q[0] - first.ring.centre[0], corner.q[1] - first.ring.centre[1]) + first.ring.centre[1]
  const rowsOf = deck => deck.rows.map(row => deck.line(row)), line = [[frontOf(first), first.stand === 'main' ? F.main_top : d.front_wall_top], ...[...rowsOf(first), ...rowsOf(second)].map(({ at, floor }) => [at, floor + high]), [second.line(last(second.rows)).at + 1.2, floorOf(second, last(second.rows)) + walk.behind[0] + high]]
  const marks = [line[0][0], line[1][0] - 0.6, after, last(line)[0]]
  for (const sign of [-1, 1]) for (const [s0, s1] of pairs(marks)) {
    const draw = onDeck(add, s0 < after ? first : second), name = s0 < after ? 'gate_corner_slopes' : 'wall_corner_seam', [z0, z1] = s0 === marks[0] ? [line[0][1], line[0][1] + 0.05] : [s0, s1].map(s => along(line, s)[1]), low = s0 < after ? 0 : along(line, s0)[1] - 1.6, u = sign * end, [n0, n1] = [s0, s1].map(s => wider(first, u, s, -thick))
    draw.fin(name, u, [[s0, low], [s1, low], [s1, z1], [s0, z0]])
    const top = [[u, s0, z0], [n0, s0, z0], [n1, s1, z1], [u, s1, z1]], inner = [[n0, s0, z0 - 0.9], [n1, s1, z1 - 0.9], [n1, s1, z1], [n0, s0, z0]]
    for (const face of [top, inner]) add(name, face.map(p => draw.at(...p)), [0, 0, 1, 0, 1, 1, 0, 1])
  }
}
function sideWall(add, deck, fine) {
  const draw = onDeck(add, deck), sheet = sheetOn(add, deck), s = frontOf(deck), face = s + Q.cap_out, back = face + 0.3, { at, floor } = deck.line(deck.rows[0]), [low, high] = Q.cap, end = Q.end, plank = Q.planks, tall = (plank.z[1] - plank.z[0]) / plank.count
  draw.strip('wall_side_cap', [[back, low], [s, low], [s, high]], -end, end); lip(draw, s, high, floor - 0.08, -end, end, Q.cap_wide, ['wall_side_cap', deck.stand === 'south' ? 'wall_side_cap' : 'wall_kerb_inner']); draw.strip('step_walk_front', [[s + Q.cap_wide, floor - 0.08], [at - halfRow, floor - 0.08], [at - halfRow, floor]], -end, end)
  draw.strip('wall_side_panel', [[face - 0.4, -0.03], [face, -0.03], [face, Q.panel], [back, Q.panel]], -end, end); draw.band('wall_side_gaps', [back, Q.panel], [back, low], -end, end)
  for (const [a, b] of [plank.groups[0], ...both(plank.groups.slice(1))]) for (let i = 0; i < plank.count; i += fine ? 1 : 3) {
    const outer = last(last(plank.groups)), [p, q] = [a, b].map((u, k) => { const m = (plank.count - 1 - i) * (Math.abs(u) === outer ? plank.step_end : plank.step) / Math.abs(lengthTo(deck, Math.abs(u) + 0.5, face) - lengthTo(deck, Math.abs(u) - 0.5, face)); return k ? u - m : u + m }), z = plank.z[0] + i * tall
    draw.strip('wall_side_planks', fine ? [[face + 0.03, z], [face, z + 0.02], [face, z + tall - 0.03], [back, z + tall - 0.03]] : [[face, z], [face, z + tall * 3]], p, q)
  }
  for (const c of plank.posts.u.flatMap(u => [-u, u])) { const half = plank.posts.wide / 2 / Math.abs(lengthTo(deck, Math.abs(c) + 0.5, face) - lengthTo(deck, Math.abs(c) - 0.5, face)); draw.box('wall_side', [c - half, c + half], [face - 0.02, back], [0, low], ['back', 'top', 'bottom']) }
  const line = cornerLines.get(deck).slice(0, 5), lead = u => along(line, Math.abs(u))[1] + 0.03
  for (const sign of [-1, 1]) for (const row of [10, 11]) {
    const { at, floor } = deck.line(row), s0 = row === 10 ? s : at - halfRow, s1 = at + halfRow, k = line.findIndex(([, v]) => v > s1), [[u0, v0], [u1, v1]] = [line[k - 1], line[k]], tip = u0 + (u1 - u0) * (s1 - v0) / (v1 - v0), [a, b] = [sign * end, sign * tip].sort((p, q) => p - q)
    sheet('step_corner', a, b, u => [Math.min(s1, Math.max(s0, lead(u))), floor], () => [s1, floor], line.map(([u]) => sign * u)); draw.band('step_corner', [s1, floor], [s1, floorOf(deck, row + 1)], a, b)
  }
}

const WALLS = { '2F後': 'wall_mid1', '3F': 'wall_mid2', '4F': 'wall_mid3' }, TOPS = { '2F後': d.wall_34_top, '3F': d.wall_44_top, '4F': d.wall_53_top }
// 上の層の裏の、奥の端 [s, z]。
const SOFFIT_END = [tier.join.long[0], tier.join.long[1] + 0.03]
function tierFront(add, deck, s, [low, high], floor, from, to, inner) {
  const draw = onDeck(add, deck), [out, down] = tier.slope
  draw.strip('wall_tier_front', [[s, low], [s, high], [s + inner, high], [s + inner, floor]], from, to); draw.strip('wall_tier_soffit', [[s, low], [s + out, low - down], ...(long(deck) ? [[SOFFIT_END[0], low - down], SOFFIT_END] : [])], from, to)
}
const deepest = (deck, u, s, goal) => { const under = deckOf(deck.stand, '1F後'); let [a, b] = [s, s + 40]; for (let i = 0; i < 20; i++) { const mid = (a + b) / 2; locate(under, spot(deck, u, mid, 0)).s < goal ? a = mid : b = mid } return b }
function tierBack(add, deck, s, z, end) {
  const draw = onDeck(add, deck), side = !long(deck), stop = side ? tier.open : end, cuts = facets(deck, -stop, stop), goal = (side ? firstAt(deck) - W.off['2F前 short'] + tier.deep : s) + 0.1
  sheetOn(add, deck, () => cuts)('wall_tier_soffit', -stop, stop, () => [s, z], u => [deepest(deck, u, s, goal), z + 0.01])
  if (side) for (const [a, b] of both([[stop, end]])) { const inner = Math.abs(a) < Math.abs(b) ? a : b, line = [[s, z], ...E.short.slice(2, 5)], back = deepest(deck, inner, s, goal); draw.strip('wall_tier_soffit', line, a, b); draw.fin('wall_tier_soffit', inner, [[s, z], [line[2][0], z], line[2], line[1]]); draw.fin('wall_tier_soffit', inner, [[line[2][0], z], [back, z + 0.01], [back, line[3][1]], line[2]]) }
}
function upper(add, fine) {
  for (const deck of decks.filter(({ part }) => !part.startsWith('1F'))) {
    const draw = onDeck(add, deck), s = frontOf(deck), { at, floor } = deck.line(deck.rows[0]), end = pick(ends.at, deck), final = deck.line(last(deck.rows)), top = TOPS[deck.part], name = WALLS[deck.part], main2 = deck.name === 'main 2F後'
    if (!rears.has(deck)) { const next = deckOf(deck.stand, { '2F前': '2F後', '2F後': '3F', '3F': '4F' }[deck.part]); const far = frontOf(next) + 0.5, stop = endAt(deck, far) - INSET; draw.band('step_walk_behind', [final.at + halfRow, final.floor], [far, final.floor], -stop, stop) }
    if (long(deck) ? deck.part === (deck.stand === 'main' ? '2F後' : '2F前') : deck.part === '2F前') { const [back, z] = long(deck) ? SOFFIT_END : [s + tier.slope[0], d.upper_front_bottom - tier.slope[1]]; tierBack(add, deck, back, z, end) }
    if (deck.part === '2F前') { tierFront(add, deck, s, [d.upper_front_bottom, d.upper_front_top], floor, -end, end, Math.min(W.kerb_tier, at - halfRow - s)); if (at - halfRow - s > W.kerb_tier) draw.band('step_walk_upper', [s + W.kerb_tier, floor], [at - halfRow, floor], INSET - end, end - INSET); continue }
    if (main2) { superRooms(add, deck); for (const [a, b] of both([[W.main_side, end]])) { draw.band(name, [s, W.main_glass[1]], [s, d.wall_36_top_main], a, b); edge(draw, s, d.wall_36_top_main, floor, a, b, Math.max(0.05, at - halfRow - s)) } continue }
    const low = lowFloor(deck), through = named(mouths.through, deck), windows = named(mouths.window, deck), reach = end, gapsOf = list => list.map(({ u, half }) => [u - half, u + half]), recess = deck.part === '4F' ? both([[W.recess.u[0], reach]]) : []
    const solid = minus([[-reach, reach]], [...gapsOf(through), ...recess])
    for (const [a, b] of minus(solid, gapsOf(windows))) draw.band(name, [s, low - 0.2], [s, top], a, b)
    for (const [a, b] of solid) { const [p, q] = [Math.max(a, INSET - end), Math.min(b, end - INSET)]; edge(draw, s, top, floor, p, q, W.kerb); draw.band('step_walk_upper', [s + W.kerb, floor], [at - halfRow, floor], p, q) }
    for (const { u, half, top: strip } of windows) {
      const [a, b] = [u - half, u + half], z = top - strip, back = s + mouths.deep, jamb = s + 0.45
      draw.band(name, [s, z], [s, top], a, b); draw.band('gate_mid_mouths', [s - 0.1, low + APART], [jamb, low + APART], a, b); draw.band('gate_mid_mouths', [s, z], [jamb, z], a, b); for (const v of [a, b]) draw.fin('gate_mid_mouths', v, [[s, low], [jamb, low], [jamb, z], [s, z]])
      draw.box('gate_inside', [a, b], [jamb, back], [low + APART, z], ['front'])
    }
    for (const { u, half } of through) {
      const [a, b] = [u - half, u + half], s1 = at - halfRow; draw.band('gate_mid_mouths', [s, low + APART], [s1, low + APART], a, b)
      for (const [v, k] of [[a, -1], [b, 1]]) { const w = v + k * cutouts.wall; draw.fin('gate_mid_mouths', v, [[s, low], [s1, low], [s1, top], [s, top]]); draw.band(name, [s + W.kerb, top], [s1, top], Math.min(v, w), Math.max(v, w)); draw.fin(name, w, [[s + W.kerb, floor], [s1, floor], [s1, top], [s + W.kerb, top]]) }
    }
    const boards = cutouts.board.at[deck.name] ?? []
    for (const range of both(cutouts.at[deck.name])) cutout(add, deck, range, { low, floor, mouth: through.find(({ u }) => between(u, ...range)), board: boards.some(v => between(v, ...range.map(Math.abs).sort((a, b) => a - b))) }, fine)
    if (deck.part === '4F') for (const sign of [-1, 1]) recessed(add, deck, sign, low, top, fine)
  }
  rearWalls(add); endFaces(add, fine)
  for (const [stand, name, [y0, y1, z0, z1]] of [['north', 'room_north_shutter', screen.shutter], ['south', 'room_south_window', screen.window]]) {
    const deck = deckOf(stand, '2F後'), s = frontOf(deck), x = spot(deck, 0, s, 0).x, [a, b] = [y0, y1].map(y => locate(deck, { x, y }).u).sort((p, q) => p - q); onDeck(add, deck).band(name, [s - 0.03, z0], [s - 0.03, z1], a, b)
  }
}
function cutout(add, deck, [a, b], { low, floor, mouth, board }, fine) {
  const draw = onDeck(add, deck), first = deck.rows[0], s0 = deck.line(first).at - halfRow, s1 = s0 + 0.8 * cutouts.rows, foot = s1 - cutouts.landing, roof = floorOf(deck, first + cutouts.rows), [z0, z1] = cutouts.lintel.map(v => roof + v), back = s1 + cutouts.deep, name = 'gate_seat_cutouts'
  for (const u of [a, b]) for (let i = 0; i < cutouts.rows; i++) { const { at, floor } = deck.line(first + i); draw.fin(name, u, [[at - halfRow, low], [at + halfRow, low], [at + halfRow, floor], [at - halfRow, floor]]) }
  const flights = mouth ? [[a, mouth.u - mouth.half], [mouth.u + mouth.half, b]] : [[a, b]], n = cutouts.treads, deep = (foot - s0) / n, rise = (floor - low) / (n + 1)
  for (const [p, q] of flights) {
    if (!fine) { draw.band('gate_cutout_stairs', [s0, floor], [foot, low], p, q); for (const u of [p, q]) draw.fin('gate_cutout_stairs', u, [[s0, low], [foot, low], [foot, low], [s0, floor]]); continue }
    const flight = Array.from({ length: n }, (_, i) => [s0 + i * deep, s0 + (i + 1) * deep, floor - (i + 1) * rise])
    draw.strip('gate_cutout_stairs', [[s0, floor], ...flight.flatMap(([p, q, z]) => [[p, z], [q, z]]), [foot, low]], p, q); if (mouth) for (const [u] of [[mouth.u - mouth.half], [mouth.u + mouth.half]].filter(([u]) => u === p || u === q)) for (const [s, e, z] of flight) draw.fin('gate_cutout_stairs', u, [[s, low], [e, low], [e, z], [s, z]])
  }
  draw.band('gate_mid_mouths', [foot, low], [s1, low], a, b); if (mouth) draw.band('gate_mid_mouths', [s0, low], [foot, low], mouth.u - mouth.half, mouth.u + mouth.half)
  draw.box('gate_inside', [a, b], [s1, back], [low, z0 + APART], ['front']); draw.strip(name, [[s1 + cutouts.wall, z0], [s1, z0], [s1, z1], [s1 + cutouts.wall, z1], [s1 + cutouts.wall, roof]], a, b)
  if (board) { const { z: [p, q], inset } = cutouts.board; draw.box('gate_cutout_boards', [a + inset, b - inset], [s1 - 0.02, s1 + 0.04], [roof + p - APART, roof + q], fine ? [] : ['bottom', 'back', 'left', 'right', 'top']) }
}
function recessed(add, deck, sign, low, top, fine) {
  const draw = onDeck(add, deck), s = frontOf(deck), { at, floor } = deck.line(deck.rows[0]), inner = at - W.recess.off, [u0, u1] = W.recess.u.map(u => u * sign), order = (a, b) => [Math.min(a, b), Math.max(a, b)], name = WALLS[deck.part]
  draw.band('step_walk_behind', [s + 0.4, low], [inner, low], ...order(u0, sign * endAt(deck, s))); draw.band(name, [inner, low - 0.2], [inner, top], ...order(u0, u1)); draw.band(name, [inner, top], [at - halfRow, top], ...order(u0, u1)); draw.fin(name, u0, [[s, low], [inner, low], [inner, top], [s, top]])
  const [[a, za], [b, zb]] = diagonal.line.map(([u, z]) => [u * sign, z]), wide = 0.14, bar = (sa, sb, da, db) => [[a, sa, za + da], [b, sa, zb + da], [b, sb, zb + db], [a, sb, za + db]], t = diagonal.thick
  for (const face of [bar(s, s, -t, 0), bar(s, s + wide, 0, 0), bar(s, s + wide, -t, -t), bar(s + wide, s + wide, -t, 0)]) add('wall_rear_diagonal', face.map(p => draw.at(...p)), [0, 0, 3, 0, 3, 1, 0, 1])
  const n = fine ? 13 : 1
  for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map(k => u0 + (u1 - u0) * k / n), z = fine ? floor - (floor - low) * (i + 1) / (n + 1) : floor, e = fine ? z : low; add('step_diagonal', [[p, s, z], [q, s, e], [q, inner, e], [p, inner, z]].map(c => draw.at(...c)), [0, 0, 0.3, 0, 0.3, 1, 0, 1]); if (fine && i) { const up = z + (floor - low) / (n + 1); add('step_diagonal', [[p, s, z], [p, inner, z], [p, inner, up], [p, s, up]].map(c => draw.at(...c)), [0, 0, 1.4, 0, 1.4, 1, 0, 1]) } }
}
function superRooms(add, deck) {
  const draw = onDeck(add, deck), s = W.main_band, end = pick(ends.at, deck), rowsOf = (kind, d2 = deck) => stadium.shell.chairs.extra.filter(e => e.kind === kind).flatMap(e => e.rows).map(([row, z]) => ({ at: d2.line(row).at, floor: z ?? floorOf(d2, row) }))
  const terrace = (pen, name, rows, [before, after], start, stop, [a, b]) => pen.strip(name, [start, ...rows.flatMap(({ at, floor }, i) => [[at - before, floor], [i < rows.length - 1 ? rows[i + 1].at - before : at + after, floor]]), ...stop], a, b)
  const low = rowsOf('seat_box_front'), [before] = M.terrace.seat_box_front
  for (const [a, b] of both([[W.main_side, end]])) {
    tierFront(add, deck, s, [d.upper_front_bottom_main, d.upper_front_top_main], W.super, a, b, W.kerb_tier); draw.band('step_super', [s + W.kerb_tier, W.super], [low[0].at - before, W.super], a, b); terrace(draw, 'step_super', low, M.terrace.seat_box_front, [low[0].at - before, W.super], [], [a, b])
    const u = Math.abs(a) < Math.abs(b) ? a : b; for (const [p, q] of pairs([{ at: s + before, floor: d.upper_front_top_main - 0.3 }, ...low, { at: last(low).at + 1 }])) draw.fin('step_super', u, [[p.at - before, d.upper_front_bottom_main - 0.4], [q.at - before, d.upper_front_bottom_main - 0.4], [q.at - before, p.floor + 0.3], [p.at - before, p.floor + 0.3]])
  }
  const press = rowsOf('seat_p1_p4'), behind = deck.line(last(deck.rows)), foot = [press[0].at - 1.1, press[0].floor], edge = last(press).at + M.terrace.seat_p1_p4[1], side = [-W.main_side, W.main_side]
  terrace(draw, 'step_super', press, M.terrace.seat_p1_p4, foot, [[edge, behind.floor], [behind.at + halfRow, behind.floor]], side); draw.band('step_super', [foot[0], foot[1] - 0.5], foot, ...side)
  for (const u of side) for (const [p, q] of pairs([{ at: foot[0], floor: press[0].floor }, ...press.map(p => ({ at: p.at - 0.5, floor: p.floor })), { at: behind.at + halfRow }])) draw.fin('step_super', u, [[p.at, 20], [q.at, 20], [q.at, p.floor + 0.15], [p.at, p.floor + 0.15]])
  const third = deckOf('main', '3F'), high = rowsOf('seat_p5_p8', third), pen = onDeck(add, third), half = M.terrace_u.seat_p5_p8[1], [lead, tail] = M.terrace.seat_p5_p8, stop = third.line(last(third.rows)), edges = [-half, half]
  terrace(pen, 'step_super', high, [lead, tail], [high[0].at - lead, floorOf(third, third.rows[0])], [[last(high).at + tail, stop.floor], [stop.at + halfRow, stop.floor]], edges)
  for (const u of edges) for (const [p, q] of pairs([...high.map(p => ({ at: p.at - lead, floor: p.floor })), { at: last(high).at + tail }])) pen.fin('step_super', u, [[p.at, p.floor - 1.3], [q.at, p.floor - 1.3], [q.at, p.floor], [p.at, p.floor]])
}
function rearWalls(add) {
  for (const [deck, line] of rears) {
    const sheet = sheetOn(add, deck), draw = onDeck(add, deck), tall = deck.part === '4F', at = firstAt(deck), bottom = s => { const row = Math.min(last(deck.rows) + 1, Math.max(deck.rows[0], Math.floor((s - at + halfRow) / 0.8) + deck.rows[0])); return floorOf(deck, Math.min(row, last(deck.rows))) - (tall ? 0.9 : 1.6) }, cap = tall ? rear.cap : rim.cap
    for (const [p, q] of pairs(line)) {
      const name = !tall ? 'wall_side_rear' : p[3] || q[3] ? 'wall_rear_pilasters' : 'wall_rear', low = Math.min(bottom(p[1]), bottom(q[1])), point = (u, k) => along([p, q], u)[k]
      sheet(name, p[0], q[0], u => [point(u, 1), low], u => [point(u, 1), point(u, 2)]); if (!p[3] && !q[3]) sheet(name, p[0], q[0], u => [point(u, 1), point(u, 2)], u => [point(u, 1) + cap, point(u, 2)])
    }
    line.forEach((f, i) => { if (!f[3] || !line[i + 1]?.[3]) return; const [p, q] = [line[i - 1], line[i + 2]], back = u => along([p, q], u).slice(1, 3); sheet('wall_rear_pilasters', p[0], q[0], u => along(line, u).slice(1, 3), back, [f[0], line[i + 1][0]]); sheet('wall_rear', p[0], q[0], back, u => { const [s, z] = back(u); return [s + cap, z] }) })
    if (tall) for (const sign of [-1, 1]) {
      const end = rear.end.line.map(([u, s, z]) => [u * sign, at + s, z]), low = lowFloor(deck) - 0.2
      for (const [[u0, a, za], [u1, b, zb]] of pairs(end)) add('wall_rear', [[u0, a, low], [u1, b, low], [u1, b, zb], [u0, a, za]].map(p => draw.at(...p)), [0, 0, 1.5, 0, 1.5, 1, 0, 1])
    }
  }
}
function endTop(deck) {
  const h = long(deck) ? ends.top : ends.top_short, wall = rears.get(deck), next = { '2F前': '2F後', '2F後': '3F', '3F': '4F' }[deck.part], final = deck.line(last(deck.rows)), foot = ({ at, floor }) => [at - 0.2, floor + h], tail = [final.at, final.floor + h]
  const join = upper => { const { at, floor } = below(upper).line(last(below(upper).rows)); return v => [v, along([[at, floor + h], foot(upper.line(upper.rows[0]))], v)[1]] }
  const front = deck.part === '2F前' ? [[frontOf(deck), d.upper_front_top], [firstAt(deck), floorOf(deck, deck.rows[0]) + h]] : deck.name === 'main 2F後' ? [...M.super_end, [firstAt(deck), floorOf(deck, deck.rows[0]) + h]] : [join(deck)(frontOf(deck)), foot(deck.line(deck.rows[0]))]
  if (deck.part === '4F') { const corner4 = firstAt(deck) + last(rear.end.line)[1]; return [front[0], ...(corner4 > front[1][0] + 0.05 ? [front[1]] : []), [corner4 - 0.04, front[1][1]], [corner4 - 0.03, last(rear.end.line)[2]], ...E.pier.back] }
  if (!wall) { const upper = deckOf(deck.stand, next); return [...front, tail, join(upper)(frontOf(upper) + 0.3)] }
  return [...front, tail, [Math.max(along(wall, pick(ends.taper, deck) ?? pick(ends.at, deck))[1], final.at + 0.1), tail[1] + final.floor - floorOf(deck, last(deck.rows) - 1)]]
}
// 両サイドの、メインに近い端の壁の上に立つ手すりの足もと。いちばん後ろの壁の手前まで。
export const endRails = () => ends.rail.stands.flatMap(stand => {
  const lines = ['2F前', '2F後'].map(part => deckOf(stand, part)).map(deck => [deck, endTop(deck)]), sign = point(lines[0][0], 60, lines[0][1][0][0])[1] < 0 ? 1 : -1, start = frontOf(lines[1][0])
  return [lines.flatMap(([deck, line], i) => line.filter(([s]) => i || s < start).slice(i ? 0 : 1).map(([s, z]) => point(deck, wider(deck, sign * endAt(deck, s), s, -ends.wide / 2), s, z)))]
})
function endFaces(add, fine) {
  for (const deck of decks.filter(({ part }) => !part.startsWith('1F'))) {
    const draw = onDeck(add, deck), line = endTop(deck), s = line[0][0], far = last(line)[0], under = long(deck) ? E[deck.stand] : E.short, hole = long(deck) ? E.hole : [], low = (deck.stand === 'main' ? d.upper_front_bottom_main : d.upper_front_bottom) - tier.slope[1]
    const marks = [...new Set([s, far, ...[...line, ...under, ...hole].map(([v]) => v), ...E.post.slice(0, 2)])].filter(v => v >= s && v <= far).sort((a, b) => a - b), within = (a, b, p, q) => a >= p - 0.01 && b <= q + 0.01
    const bottomAt = (v, side) => { const i = under.findIndex(([p]) => side > 0 ? p > v : p >= v); return i < 1 ? (i < 0 ? last(under)[1] : under[0][1]) : along([under[i - 1], under[i]], v)[1] }
    for (const sign of [-1, 1]) {
      const u = v => sign * endAt(deck, v), n = v => wider(deck, u(v), v, -ends.wide), fin = (name, [a, a0, a1], [b, b0, b1], at = u) => add(name, [[at(a), a, a0], [at(b), b, b0], [at(b), b, b1], [at(a), a, a1]].map(p => draw.at(...p)), [a, 0, b, 0, b, 1, a, 1])
      for (const [a, b] of pairs(marks).filter(([a, b]) => b - a > 0.005)) {
        const [ta, tb] = [a, b].map(v => along(line, v)[1]), post = long(deck) && within(a, b, ...E.post), [la, lb] = post ? [E.post[2], E.post[2]] : [Math.min(ta, bottomAt(a, 1)), Math.min(tb, bottomAt(b, -1))]
        if (hole.length && within(a, b, hole[0][0], hole[1][0])) { const [p, q] = [a, b].map(v => along(hole, v)); fin('wall_end_faces', [a, la, p[1]], [b, lb, q[1]]); fin('wall_end_holes', p, q); fin('wall_end_faces', [a, p[2], ta], [b, q[2], tb]) } else fin('wall_end_faces', [a, la, ta], [b, lb, tb])
        if (post && Math.abs(a - E.post[0]) < 0.01) { const z = bottomAt(a, -1) + 0.05; add('wall_end_faces', [[u(a), a, E.post[2]], [n(a), a, E.post[2]], [n(a), a, z], [u(a), a, z]].map(p => draw.at(...p)), [0, 0, 1, 0, 1, 1, 0, 1]) }
        if (long(deck) && b <= E.post[0] + 0.01 && lb > low + 0.05) { const [ha, hb] = fine ? [Math.min(la + 0.05, ta - 0.9), Math.min(lb + 0.05, tb - 0.9)] : [la + 0.05, lb + 0.05]; if (hb > low) fin('wall_end_shade', [a, low, Math.max(low, ha)], [b, low, hb], n) }
        add('wall_end_faces', [[u(a), a, ta], [n(a), a, ta], [n(b), b, tb], [u(b), b, tb]].map(p => draw.at(...p)), [a, 0, a, 1, b, 1, b, 0]); if (fine) fin('wall_end_faces', [a, ta - 0.9, ta], [b, tb - 0.9, tb], n)
      }
    }
  }
  for (const stand of LONG) for (const sign of [-1, 1]) {
    const deck = deckOf(stand, '3F'), draw = onDeck(add, deck), { s, inner, z: [low, high], back } = E.pier, out = sign * endAt(deck, s), into = wider(deck, out, s, -inner), [[s0, z0], [s1, z1]] = E.brace, wide = 0.12
    draw.band('wall_end_shade', [s, low], [s, high], Math.min(out, into), Math.max(out, into)); draw.fin('wall_end_shade', into, [[s, low], [last(back)[0], low], [last(back)[0] - (high - low) * 0.26, high], [s, high]])
    const middle = (out + into) / 2; draw.fin('wall_end_brace', middle, [[s0, z0 - wide], [s1, z1 - wide], [s1, z1 + wide], [s0, z0 + wide]])
  }
}
function centrePits(add) {
  const deck = deckOf('main', '1F後'), draw = onDeck(add, deck), [r0, r1] = M.pit_rows, z = floorOf(deck, M.floor_row), s0 = deck.line(r0).at - halfRow, s1 = deck.line(r1).at + halfRow, [low, high] = M.lintel
  for (const [a, b] of M.pits) {
    draw.band('step_bare', [s0, z], [s1, z], a, b); for (const u of [a, b]) for (let row = r0; row <= r1; row++) { const { at, floor } = deck.line(row); draw.fin('gate_lower_mouths', u, [[at - halfRow, z], [at + halfRow, z], [at + halfRow, floor], [at - halfRow, floor]]) }
    draw.box('gate_inside', [a, b], [s1, s1 + 2.5], [z, low + APART], ['front']); draw.strip('gate_lower_mouths', [[s1 + 0.25, low], [s1, low], [s1, high], [s1 + 0.25, high], [s1 + 0.25, floorOf(deck, r1 + 1) - 0.1]], a, b)
  }
}

export function build(add, fine) {
  for (const deck of decks) steps(add, deck, fine)
  lower(add, fine); upper(add, fine); centrePits(add)
}
