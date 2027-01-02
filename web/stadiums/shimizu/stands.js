import { blocks, d, decks, stadium, toPitch } from './geometry.js'
import { mix, pairs, pen } from '../../src/pen.js'

const T = stadium.shell.stands, { wall, slab, support } = T, { M, B } = T.decks
const front = { M: d.fronts[0], B: d.fronts[1], W1: d.fronts[2], E1: d.fronts[3], W2: T.decks.W2.front[0], E2: T.decks.E2.front[0] }
export const light = {
  stand_gatePane: 0xe1e0d8,
  stand_terrace: 0xb5b2ae, stand_steps: 0xd3d1c9, stand_crossing: 0xbdbbb5, stand_skirt: 0x999993, stand_ends: 0xdad8cd,
  stand_rear: 0x77797a, stand_front: 0xdddcd4, stand_gate: 0xe1e0d8, stand_passage: 0x393939, stand_ramp: 0xd3d2cb, stand_rampCover: 0x306fa2,
  stand_lip: 0xd3d2c9, stand_piers: 0xaaa9a5, stand_westPiers: 0xa4a3a0, stand_soffit: 0x989791, stand_gallery: 0x97978e,
  stand_pods: 0xde6c25, stand_platform: 0x555457, stand_vip: 0x637989, stand_vipBand: 0xdf5025, stand_vipSide: 0x415763,
  stand_office: 0x536a77, stand_officeWall: 0xd6d4c9, stand_mullion: 0x393e42, stand_press: 0xdddcd6, stand_pressDeck: 0xb4b1a9,
  stand_box: 0xd96828, stand_suiteDeck: 0xaaa9a2
}

const centre = ([a, b]) => (a + b) / 2
const point = deck => (u, s, z) => ({ ...toPitch(deck, u, s), z })
const on = (add, deck) => pen(add, { at: point(deck) })
const between = ([a, b], holes) => {
  const spans = []
  let edge = a
  for (const [l, r] of holes.toSorted(([p], [q]) => p - q)) {
    if (l > edge) spans.push([edge, Math.min(b, l)])
    edge = Math.max(edge, r)
    if (edge >= b) break
  }
  if (edge < b) spans.push([edge, b])
  return spans
}
function rowSpaces(deck, n) {
  const occupied = blocks.filter(b => b.deck === deck).flatMap(b => b.lines.get(n)?.runs ?? [])
    .map(r => [r.right - r.pitch / 2, r.left + r.pitch / 2])
  if (deck === decks.E1) occupied.push(T.decks.E1.pods.family, T.decks.E1.pods.pair)
  return between([-Infinity, Infinity], occupied)
}
function aisles(section, n, spaces) {
  return section.stairs.filter(([, first, last]) => n >= first && n <= last).map(([u]) => {
    const [a, b] = spaces.find(([a, b]) => a < u && b > u)
    return [Math.max(a, u - T.aisle / 2), Math.min(b, u + T.aisle / 2)]
  })
}
function edges(id, s, n) {
  const { span, ends } = T.decks[id]
  if (id === 'E1' || id === 'W1') return span
  if (id === 'E2' || id === 'W2') return ends[0].map(p => p[0])
  return ends.map((line, i) => {
    if (id === 'B' && i && n > 17) return line[2][0]
    const side = [[span[i], front[id]], ...line.slice(0, id === 'M' ? 3 : 2)]
    const j = side.findIndex(([, depth]) => depth >= s)
    if (j <= 0) return side[j === 0 ? 0 : side.length - 1][0]
    const [a, x] = side[j - 1], [b, y] = side[j]
    return mix(a, b, (s - x) / (y - x))
  })
}

function doors(section, rows) {
  const { gates = [], walk, ramp } = section
  const mouths = gates.map(({ span, profile }) => {
    const start = walk.row + 1, first = rows[start - 1], last = rows.findLast(r => r.at <= profile[2][0] + r.pitch / 2 && r.spaces.some(([a, b]) => a < centre(span) && centre(span) < b))
    const [l, r] = first.spaces.find(([a, b]) => a < centre(span) && centre(span) < b)
    const inner = [Math.max(l, span[0]) + wall, Math.min(r, span[1]) - wall]
    return { name: 'stand_gate', main: section === M, span, inner, start, end: last.n, toe: first.start, back: last.end, level: walk.floor, profile }
  })
  if (ramp) {
    const profile = ramp.map(([, , s, z]) => [s, z]), span = ramp[0].slice(0, 2)
    mouths.push({ name: 'stand_ramp', span, inner: [span[0] + wall, span[1] - wall], start: 2, end: 8, toe: rows[1].start, back: rows[7].end, level: rows[0].floor, profile, ramp })
  }
  return mouths
}

function flight(p, name, [a, b], s, end, bottom, top, count) {
  let low = bottom
  for (let i = 0; i < count; i++) {
    const x = mix(s, end, i / count), y = mix(s, end, (i + 1) / count), z = mix(bottom, top, (i + 1) / count)
    p.strip(name, [[x, low], [x, z], [y, z]], a, b)
    if (i + 1 < count) for (const u of [a, b]) p.fin(name, u, [[x, z], [y, z], [y, top], [x, top]])
    low = z
  }
}

function terraces(add, deck, fine) {
  const id = deck.name, section = T.decks[id], { walk, platform, piers } = section, p = on(add, deck)
  const pitch = deck.rows.get(2).at - deck.rows.get(1).at
  const rows = [...deck.rows].map(([n, { at, floor }]) => {
    const spaces = rowSpaces(deck, n)
    let end = at + T.rear
    if (n === deck.rows.size) end = id === 'M' ? M.office.at : piers ? piers.face + support.depth + support.passage : at + pitch / 2
    return { n, at, floor, pitch, end, spaces, stairs: fine ? aisles(section, n, spaces) : [] }
  })
  for (const [i, row] of rows.entries()) row.start = !i ? front[id] : walk?.row === i ? row.at - pitch + T.rear : rows[i - 1].end
  const mouths = doors(section, rows)
  for (const row of rows) {
    const { n, start, end, stairs, floor } = row, prev = rows[n - 2], crossing = n - 1 === walk?.row
    const low = crossing ? walk.floor : prev?.floor ?? floor
    const holes = mouths.filter(m => m.start <= n && m.end >= n).map(m => m.inner)
    const side = s => edges(id, s, n)
    const sheet = (name, from, to, cuts) => {
      const a = side(from[0]), b = side(to[0])
      for (const [l, r] of between([-Infinity, Infinity], cuts)) {
        const l0 = Math.max(l, a[0]), r0 = Math.min(r, a[1]), l1 = Math.max(l, b[0]), r1 = Math.min(r, b[1])
        if (l0 >= r0 || l1 >= r1) continue
        add(name, [p.at(l0, ...from), p.at(r0, ...from), p.at(r1, ...to), p.at(l1, ...to)], [l0, 0, r0, 0, r1, 1, l1, 1])
      }
    }
    function edgeFaces(a, b, z) {
      for (let i = 0; i < 2; i++) {
        const u = side(a)[i], v = side(b)[i], base = platform ? z - slab : 0
        add(platform ? 'stand_soffit' : 'stand_skirt', [p.at(u, a, base), p.at(v, b, base), p.at(v, b, z), p.at(u, a, z)], [a, 0, b, 0, b, 1, a, 1])
      }
    }
    if (crossing) {
      const { edge, rise } = walk, a = prev.end, z = prev.floor, landing = id === 'B' ? start : edge
      const active = prev.stairs
      sheet('stand_crossing', [a, z], [edge, z], active)
      sheet('stand_crossing', [edge, z], [edge, low], active)
      sheet('stand_crossing', [edge, low], [start, low], landing > edge ? active : [])
      edgeFaces(a, edge, z); edgeFaces(edge, start, low)
      for (const span of active) flight(p, 'stand_crossing', span, a, landing, z, low, rise)
      if (platform) p.strip('stand_soffit', [[a, z - slab], [edge, z - slab], [edge, low - slab], [start, low - slab]], ...side(edge))
    }
    const cuts = [...holes, ...stairs]
    if (prev) sheet('stand_terrace', [start, low], [start, floor], cuts)
    const breaks = [start, end]
    if (id === 'M') for (const [, s] of M.ends[0].slice(0, 2)) if (start < s && s < end) breaks.splice(-1, 0, s)
    if (id === 'B') for (const [, s] of B.ends.map(l => l[0])) if (start < s && s < end) breaks.splice(-1, 0, s)
    for (const [a, b] of pairs(breaks)) {
      sheet('stand_terrace', [a, floor], [b, floor], cuts)
      edgeFaces(a, b, floor)
    }
    for (const span of stairs) {
      if (!prev) {
        p.band('stand_crossing', [start, floor], [row.at - pitch / 2, floor], ...span)
        p.band('stand_steps', [row.at - pitch / 2, floor], [end, floor], ...span)
      } else {
        const stop = Math.min(end, start + pitch)
        flight(p, 'stand_steps', span, start, stop, low, floor, Math.max(2, Math.round((floor - low) / .215)))
        if (end > stop + 1e-5) p.band('stand_crossing', [stop, floor], [end, floor], ...span)
      }
    }
    if (platform) {
      if (prev) sheet('stand_soffit', [start, low - slab], [start, floor - slab], holes)
      sheet('stand_soffit', [start, floor - slab], [end, floor - slab], holes)
    }
    if (n === rows.length) p.band('stand_skirt', [end, platform ? floor - slab : 0], [end, floor], ...side(end))
  }
  for (const mouth of mouths) entrance(add, p, mouth, rows)
}

function entrance(add, p, { name, span, inner, profile, ramp, toe, level, back, end, main }, rows) {
  const entry = Math.max(profile[0][0], toe)
  if (entry > toe) p.band('stand_crossing', [toe, level], [entry, level], ...inner)
  const cap = T.gate.cap, dark = 'stand_passage', bottom = level - T.gate.drop, [l, r] = inner, last = rows[end - 1].floor
  const sill = profile.at(-1)[1] - cap
  const sides = profile.map(([s, z], j) => ramp ? ramp[j] : [span[0], span[1], s, z])
  const tail = profile.at(-1)[0]
  for (const i of [0, 1]) {
    const u = inner[i], v = u + (i ? wall : -wall), [a, h] = profile[0]
    const edge = Math.abs(span[i] - v) > .01 && !ramp
    p.band(name, [a, level], [a, h], u, v)
    if (edge) p.band(name, [a, level], [a, h], span[i], span[i] + (i ? -cap : cap))
    if (toe < a) p.fin('stand_skirt', u, [[toe, level], [a, level], [a, h], [toe, level + .28]])
    for (const [j, [[s, z], [t, top]]] of pairs(profile).entries()) {
      const x = sides[j][i], y = sides[j + 1][i]
      const trim = main && !edge ? cap : 0
      p.fin('stand_skirt', u, [[s, level], [t, level], [t, top], [s, z]])
      p.fin('stand_skirt', v, [[s, level], [t, level], [t, top - trim], [s, z - trim]])
      if (edge) {
        const side = x + (i ? -.08 : .08), base = z - .065, crown = top - .065
        p.fin(name, side, [[s, base - .045], [t, crown - .045], [t, crown], [s, base]])
        p.band(name, [s, base], [t, crown], side, side + (i ? -.04 : .04))
        p.band(name, [s, z], [t, top], u, v)
      } else {
        add(name, [p.at(u, s, z), p.at(x, s, z), p.at(y, t, top), p.at(u, t, top)], [s, 0, s, 1, t, 1, t, 0])
        if (main || ramp) add(name, [p.at(x, s, z), p.at(y, t, top), p.at(y, t, top - cap), p.at(x, s, z - cap)], [s, 1, t, 1, t, 0, s, 0])
      }
    }
    p.fin(dark, u, [[entry, bottom], [tail, bottom], [tail, level], [entry, level]])
    if (tail < back) p.fin('stand_skirt', u, [[tail, level], [back, level], [back, last], [tail, sill]])
  }
  const [a, b] = sides.slice(-2), cover = ramp ? 'stand_rampCover' : main ? 'stand_gatePane' : name
  for (const offset of [0, -cap]) {
    const pts = [a, b].map(([lo, hi, s, z]) => [p.at(Math.max(lo, l - wall), s, z + offset), p.at(Math.min(hi, r + wall), s, z + offset)])
    add(cover, [...pts[0], ...pts[1].reverse()], [a[0], 0, a[1], 0, b[1], 1, b[0], 1])
  }
  for (const [x, y, s, top] of [a, b]) {
    p.band(name, [s, top - cap], [s, top], Math.max(l - wall, x), Math.min(r + wall, y))
    if (x < l - wall) p.band(name, [s - .095, top - cap], [s - .095, top], x, l - wall)
    if (y > r + wall) p.band(name, [s - .095, top - cap], [s - .095, top], r + wall, y)
  }
  p.band('stand_skirt', [tail, sill], [tail, last], l, r)
  if (tail < back) p.band('stand_terrace', [tail, last], [back, last], l, r)
  p.band(dark, [tail, bottom], [tail, last], l, r)
  const steps = Math.ceil(T.gate.drop / .2)
  for (let i = 0; i < steps; i++) {
    const s = mix(entry, tail, i / steps), t = mix(entry, tail, (i + 1) / steps), z = mix(level, bottom, (i + 1) / steps)
    p.strip(dark, [[s, z + T.gate.drop / steps], [s, z], [t, z]], l, r)
  }
}

function ends(add, deck) {
  const id = deck.name, p = on(add, deck), { ends, platform, span } = T.decks[id]
  const last = deck.rows.get(deck.rows.size), back = last.at + (last.at - deck.rows.get(deck.rows.size - 1).at) / 2
  function rim([u, s, z], [v, t, h], foot, end, sign, measured = true) {
    const line = (x, y, a, b, offset) => [p.at(u + offset, s, x), p.at(v + offset, t, y), p.at(v + offset, t, b), p.at(u + offset, s, a)]
    const uv = [s, 0, t, 0, t, 1, s, 1], cap = measured ? .55 : wall / 2, shift = sign * wall, band = measured ? 'stand_ends' : 'stand_skirt'
    for (const offset of [0, shift]) {
      add(band, line(z - cap, h - cap, z, h, offset), uv)
      add('stand_skirt', line(foot, end, z - cap, h - cap, offset), uv)
    }
    add(band, [p.at(u, s, z), p.at(v, t, h), p.at(v + shift, t, h), p.at(u + shift, s, z)], uv)
    for (const [x, y, base, top] of [[u, s, foot, z], [v, t, end, h]]) p.band('stand_skirt', [y, base], [y, top], x, x + shift)
  }
  if (platform) {
    const [rear, lower, upper] = ends
    for (const sign of [-1, 1]) {
      const at = ([u, s, z]) => [sign * Math.abs(u), s, z]
      rim(...lower.map(at), deck.rows.get(1).floor - slab, deck.rows.get(8).floor - slab, sign)
      rim(...upper.map(at), deck.rows.get(9).floor - slab, last.floor - slab, sign)
    }
    const [[a, s, top], [b]] = rear
    p.strip('stand_ends', [[s, top - wall], [s, top], [back + wall, top]], a, b)
    p.strip('stand_rear', [[back, last.floor - slab], [back, top - wall], [s, top - wall]], a, b)
    const start = deck.rows.get(19).at + T.rear
    p.box('stand_platform', platform, [start, back], [deck.rows.get(19).floor, last.floor + wall])
    p.box('stand_platform', platform, [start, start + wall], [last.floor + wall, last.floor + .93])
    return
  }
  for (const [i, line] of ends.entries()) {
    const sign = i ? 1 : -1
    const start = [span[i], front[id], deck.rows.get(1).floor + wall]
    rim(start, line[0], deck.rows.get(1).floor, deck.rows.get(1).floor, sign, false)
    rim(line[0], line[1], deck.rows.get(1).floor, id === 'M' ? deck.rows.get(3).floor : deck.rows.get(6).floor, sign)
    if (id === 'M') {
      rim(line[1], line[2], deck.rows.get(3).floor, last.floor - slab, sign)
      const [a, s, top] = line[2], b = line[3][0]
      p.box('stand_ends', [a, b], [s, s + wall], [top - .68, top])
      p.box('stand_rear', [a, b], [s, s + wall], [last.floor, top - .68], ['bottom', 'top'])
    }
  }
  if (id === 'B') {
    const [[, [west, s0, high]], [, [east, s1, top], [split]]] = ends
    const lastEast = deck.rows.get(17), s = lastEast.at + T.rear
    p.box('stand_ends', [split, east], [s1, s1 + wall], [top - wall, top], [])
    p.strip('stand_rear', [[s1 + wall, top], [s, top], [s, lastEast.floor]], split, east)
    p.band('stand_skirt', [s, 0], [s, lastEast.floor], split, east)
    p.fin('stand_rear', east, [[s1, lastEast.floor], [s, lastEast.floor], [s, top], [s1, top]])
    p.fin('stand_rear', west, [[s0, deck.rows.get(22).floor], [back, deck.rows.get(22).floor], [back, high], [s0, high]])
    p.box('stand_rear', [west, B.vip.span[0]], [back, back + wall], [last.floor, high])
    const roof = stadium.shell.roof.back, end = -roof.east - roof.pitch * roof.bays, half = roof.postWidth / 2
    const outer = roof.postY[1] + half
    p.box('stand_rear', [end - half, B.vip.span[0]], [back, outer], [0, roof.postFoot])
    p.box('stand_rear', [end - half, west], [roof.openY - half, back], [0, roof.postFoot])
  }
}

function fronts(add) {
  const p = on(add, decks.M), [s, bottom, top] = M.front
  p.box('stand_front', M.span, [s, s + wall], [bottom, top])
  p.band('stand_skirt', [s, 0], [s, bottom], ...M.span)
  for (const id of ['E2', 'W2']) {
    const deck = decks[id], p = on(add, deck), { front: [at, low, high], ends } = T.decks[id]
    const span = ends[0].map(([u]) => u), z = deck.rows.get(1).floor
    p.box('stand_lip', span, [at, at + wall], [low, high], [])
    p.box('stand_soffit', span, [at + wall, at + wall + support.tip], [low, z - slab], [])
    if (high < z) p.band('stand_soffit', [at, high], [at, z], ...span)
  }
}

function lowerTier(add, deck, fine) {
  const { piers, pods, span } = T.decks[deck.name], { u: centres, face, head } = piers, p = on(add, deck)
  const east = !!pods, overDeck = decks[east ? 'E2' : 'W2'], upper = T.decks[overDeck.name], [lip, tip] = upper.front
  const last = deck.rows.get(deck.rows.size), z = last.floor, rear = face + support.depth, exit = rear + support.passage
  const { width, girder, beam, headroom, ledge } = support, height = z + headroom
  const spaces = rowSpaces(deck, deck.rows.size)
  for (const [i, u] of centres.entries()) {
    const half = width / 2, name = east ? 'stand_piers' : 'stand_westPiers', column = [u - half, u + half]
    const room = spaces.some(([a, b]) => a <= column[0] && b >= column[1])
    if (room) p.box(name, column, [face, rear], [z, head])
    else {
      const over = z + headroom
      p.box(name, column, [last.at + T.rear, rear], [z, over])
      p.box(name, column, [face, rear], [over, head], [])
      if (east) p.box(name, [u - .06, u + .02], [face, face + .09], [z, over])
    }
    const centre = [u - girder / 2, u + girder / 2], knee = mix(lip, face, .26)
    const section = [[lip, tip, tip + support.tip], [knee, tip + support.tip, tip + beam], [face, head, head + beam], [rear, head, head + beam]]
    for (const [[a, low, high], [b, base, top]] of pairs(section)) {
      p.band('stand_soffit', [a, low], [b, base], ...centre)
      for (const x of centre) p.fin('stand_soffit', x, [[a, low], [b, base], [b, top], [a, high]])
    }
    p.box('stand_soffit', column, [face - wall, rear], [head - slab, head + wall], [])
    if (!i) continue
    const a = centres[i - 1] + half, b = u - half, mid = (a + b) / 2, gap = support.exit / 2
    if (i > 1 && i < centres.length - 1) {
      for (const side of [[a, mid - gap], [mid + gap, b]]) p.box('stand_gallery', side, [rear, rear + wall], [z, z + 1.05])
      if (fine) for (const x of [mid - gap, mid + gap]) p.fin('stand_gallery', x, [[rear + wall, z], [exit, z], [exit, height], [rear + wall, height]])
    }
    p.band('stand_passage', [exit, z], [exit, height], centres[i - 1], u)
  }
  p.box('stand_gallery', span, [rear, exit], [height, height + ledge], [])
  const ceiling = [...overDeck.rows.values()].find(row => row.at + T.rear >= exit).floor - slab
  for (const [a, b] of pairs([span[0], ...centres, span[1]])) {
    const limit = height + ledge
    p.band('stand_passage', [exit, limit], [exit, ceiling], a, b)
    if (fine) p.box('stand_gallery', [a, a + wall], [rear, exit], [limit, head])
  }
  const start = front[deck.name], first = deck.rows.get(1).floor
  for (const [i, u] of span.entries()) {
    const x = centres.at(i ? -1 : 0)
    p.band('stand_passage', [exit, z], [exit, height], u, x)
    p.fin('stand_gallery', u, [[start, first], [exit, first], [exit, height], [start, height]])
    const edge = upper.ends[0][i][0], soffit = Math.max(lip, start)
    if (lip < start) {
      const bend = mix(lip, face, .26), top = overDeck.rows.get(1).floor - slab
      const inset = edge + (i ? -girder : girder)
      p.fin('stand_soffit', edge, [[lip, tip], [bend, tip], [bend, top + support.tip], [lip, top]])
      p.band('stand_soffit', [lip, tip], [bend, tip], edge, inset)
      p.fin('stand_soffit', inset, [[lip, tip], [bend, tip], [bend, top + support.tip], [lip, top]])
    }
    if (start < soffit) p.fin('stand_gallery', u, [[start, height], [soffit, height], [soffit, tip], [start, tip]])
    p.fin('stand_soffit', u, [[soffit, height], [exit, height], [exit, ceiling], [soffit, overDeck.rows.get(1).floor - slab]])
  }
  if (pods) for (const [i, [s, top]] of pods.boards.entries()) {
    for (const band of i ? [pods.pair, pods.family] : [pods.pair]) {
      const base = top - pods.height, row = deck.rows.get(i * 2 + 1)
      p.box('stand_pods', band, [s, s + pods.thick], [base, top], [])
      if (i) {
        const low = deck.rows.get(i * 2).floor, end = row.at + T.rear
        p.box('stand_terrace', band, [s, end], [low, Math.max(base, row.floor + .015)])
      }
    }
  }
}

function suites(add, fine) {
  const p = on(add, decks.B), { span: [a, b], at, depth, levels: [base, low, high, top], panes } = B.vip
  const name = 'stand_vip', rear = at + depth
  p.band(name, [at, low], [at, high], a, b)
  p.band(name, [at, base], [at + wall, base], a, b)
  p.box('stand_vipBand', [a, b], [at, rear], [high, top - .08], [])
  p.box(name, [a, b], [at - .04, at + wall], [top - .08, top])
  p.band('stand_vipBand', [at + wall, top], [rear, top], a, b)
  p.box('stand_skirt', [a, b], [at + wall, rear], [decks.B.rows.get(21).floor, low])
  p.band('stand_skirt', [rear, low], [rear, high], a, b)
  for (const u of [a, b]) {
    p.band(name, [at, base], [at, top], u, u + (u === a ? -wall : wall))
    p.fin('stand_vipSide', u, [[at, low], [rear, low], [rear, high], [at, high]])
    const x = at + depth / 2
    p.box('stand_mullion', [u - .045, u + .045], [x - .045, x + .045], [low, high])
  }
  if (fine) for (let i = 0; i <= panes; i++) {
    const u = mix(a, b, i / panes)
    p.box('stand_mullion', [u - .034, u + .034], [at - .05, at + .015], [low, high])
  }
}

function headquarters(add, fine) {
  const p = on(add, decks.M), { bays, at, depth, sill, centre, top, height } = M.office
  const white = 'stand_officeWall', window = 'stand_office', frame = 'stand_mullion'
  const rear = at + depth, floor = decks.M.rows.get(25).floor
  p.box(white, [-10, 10], [at, rear], [floor, sill])
  p.box(white, [-10, 10], [at, rear], [top, height], [])
  p.band(white, [rear, sill], [rear, top], -10, 10)
  for (const u of [-10, 10]) p.fin(white, u, [[at, sill], [rear, sill], [rear, top], [at, top]])
  for (const [i, [a, b]] of pairs(bays).entries()) {
    const middle = i === 1, s = middle ? at : at + .13, base = middle ? centre : sill
    p.band(window, [s, base], [s, top], a, b)
    if (middle) p.box(white, [a, b], [at, rear], [sill, base])
    else p.box(frame, [a, b], [s - .06, s], [(base + top) / 2, (base + top) / 2 + .065])
    if (fine) for (let j = 1; j < 4; j++) {
      const u = mix(a, b, j / 4)
      p.box(frame, [u - .03, u + .03], [s - .05, s], [base, top])
    }
  }
  for (const [i, u] of bays.entries()) {
    const a = i === 0 ? -10 : u - wall / 2, b = i === bays.length - 1 ? 10 : u + wall / 2
    p.box(white, [a, b], [at - .05, at + wall], [sill, top])
  }
}

function press(add) {
  const p = on(add, decks.M), { faces, bottom, wall: h } = M.press, name = 'stand_press', deck = 'stand_pressDeck'
  const last = decks.M.rows.get(25), end = M.office.at
  for (const [i, [a, b, s, z]] of faces.entries()) {
    const base = i ? faces[i - 1][3] - h : bottom, [l, r, t, next] = faces[i + 1] ?? [a, b, end, last.floor + h]
    const floor = z - h
    p.box(name, [a, b], [s, s + wall], [Math.max(base, z - (i ? .88 : z - bottom)), z])
    p.band(deck, [s, i ? base : decks.M.rows.get(12).floor], [s, i ? z - .88 : bottom], a, b)
    p.band(deck, [s + wall, floor], [t, floor], a, b)
    for (const [u, v] of [[a, l], [b, r]]) {
      const uv = [s, 0, t, 0, t, 1, s, 1]
      add(i === faces.length - 1 ? deck : name, [p.at(u, s, z - h), p.at(v, t, next - h), p.at(v, t, next), p.at(u, s, z)], uv)
      add(deck, [p.at(u, s, floor - h), p.at(v, t, floor - h), p.at(v, t, next - h), p.at(u, s, z - h)], uv)
    }
  }
  const { span: [x, y], at, base, top, depth, level, places } = M.box, start = at + .14, back = at + depth
  p.box('stand_box', [x, y], [start, start + wall], [base, top])
  p.box('stand_suiteDeck', [x, y], [start + wall, back], [decks.M.rows.get(24).floor, level])
  p.box('stand_suiteDeck', [x - places - 1, x], [at + T.rear, back], [decks.M.rows.get(24).floor, level])
}

export function build(add, fine = true) {
  for (const deck of Object.values(decks)) {
    terraces(add, deck, fine)
    if (T.decks[deck.name].piers) lowerTier(add, deck, fine)
    else ends(add, deck)
  }
  fronts(add)
  suites(add, fine)
  headquarters(add, fine)
  press(add)
}
