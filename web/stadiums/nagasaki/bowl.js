import { sections, blocks, line, section } from './geometry.js'

export const bowlColors = {
  bowlTread: 0xb6b4af, bowlRiser: 0x888782, bowlSteps: 0xd1cfc7, bowlGroove: 0x767672,
  bowlMarker: 0x4c5055, bowlWall: 0xbcbab3, bowlCoping: 0x969791, rail: 0xbcc0bc,
  bowlAisle: 0xb2b0a9, bowlSoffit: 0x686969, bowlConcourse: 0x989590, bowlRear: 0xaeaead,
  bowlReveal: 0x868581, bowlShadow: 0x232831, bowlGate: 0xc2bfb4, bowlBridge: 0xc0bdb6,
  eastLintel: 0xbab8b0, playerMouth: 0x1e3055, playerDeck: 0xbab8b1, ribbon: 0x1961b0,
  terraceBand: 0x222a36, terraceDeck: 0x999892, wheelDeck: 0x263952,
  pressLedge: 0x868784, pressWindow: 0x304051
}

const main = (u, d, z = 0) => ({ x: u, y: -d, z })
const back = (u, d, z = 0) => ({ x: u, y: d, z })
const end = side => (u, d, z = 0) => ({ x: side * d, y: u, z })
const sides = [1, -1]
const corners = new Set(['101', '102', '116', '117', '128', '142', '316'])
const stands = [
  { id: 'main', at: main, front: 39.1, top: .95, edge: 53.6, band: 11.5, gates: [-5.5, -3.5, -1.5, 1.5, 3.5, 5.5].map(n => n * 8.7) },
  { id: 'back', at: back, front: 39.9, top: .95 },
  { id: 'north', at: end(1), front: 57.6, top: 1.05, edge: 72.05, band: 11.45, gates: [-34.8, -8.7, 8.7, 34.8] },
  { id: 'south', at: end(-1), front: 57.4, top: 1.05, edge: 72.05, band: 11.4, gates: [-34.8, -8.7, 8.7, 34.8] }
]

const atZ = (p, z) => ({ x: p.x, y: p.y, z })
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t })
const offset = (p, x, y) => ({ x: p.x + x, y: p.y + y, z: p.z })
const length = (a, b) => Math.hypot(b.x - a.x, b.y - a.y)
const upperMainEdge = d => d <= 56.575 ? 66.85 + .42 * (d - 54.45) : Math.min(71.3, 67.7425 + (d - 56.575) * 1.4)
const mainSoffitEnd = 61.5
export const southSoffit = 71.2
const sideEdge = (t, d) => Math.min(43.25, 36.95 + (d - t.first) * .35 / t.tread)

function rowEdges(id, tier, row) {
  const { tread } = sections[id][tier - 1]
  const { depth, floor } = section(id, tier, row)
  return { near: depth - tread / 2, far: depth + tread / 2, floor }
}

function aisleSpans(id, tier, row) {
  const axis = id === 'main' || id === 'back' ? 0 : 1
  const spans = []
  for (const block of blocks) {
    if (block.stand !== id || block.tier !== tier || corners.has(block.code)) continue
    const seats = line(block.code, row)
    if (seats) spans.push([seats.left[axis], seats.right[axis]].sort((a, b) => a - b))
  }
  spans.sort((a, b) => a[0] - b[0])
  const gaps = []
  for (let i = 1; i < spans.length; i++) {
    const a = spans[i - 1][1], b = spans[i][0]
    if (b - a > 4) continue
    const mid = (a + b) / 2, half = Math.min(.62, (b - a) / 2 - .045)
    gaps.push([mid - half, mid + half])
  }
  return gaps
}

export function bowl(add, detail = true) {
  const face = (name, a, b, c, d) => add(name, [a, b, c, d])
  const flat = (name, a, b, c, d, z) => face(name, atZ(a, z), atZ(b, z), atZ(c, z), atZ(d, z))
  const wall = (name, a, b, lo, hi, loB = lo, hiB = hi) =>
    face(name, atZ(a, lo), atZ(b, loB), atZ(b, hiB), atZ(a, hi))
  const rect = (name, p, u, v, a, b, z) => face(name, p(u, a, z), p(v, a, z), p(v, b, z), p(u, b, z))

  function landing(a, b, c, z) {
    const middle = mix(mix(a, b, .5), c, 1 / 3)
    for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]]) {
      flat('bowlAisle', p, mix(p, q, .5), middle, mix(p, r, .5), z)
    }
  }

  function box(name, p, u, v, a, b, lo, hi) {
    rect(name, p, u, v, a, b, hi)
    rect(name, p, u, v, b, a, lo)
    wall(name, p(u, a), p(v, a), lo, hi)
    wall(name, p(v, b), p(u, b), lo, hi)
    wall(name, p(u, b), p(u, a), lo, hi)
    wall(name, p(v, a), p(v, b), lo, hi)
  }

  function bar(a, b, z, width, name = 'rail', endZ = z) {
    const r = width / 2, k = r / length(a, b)
    const dx = (a.y - b.y) * k, dy = (b.x - a.x) * k
    const e = offset(a, dx, dy), f = offset(b, dx, dy)
    const g = offset(b, -dx, -dy), h = offset(a, -dx, -dy)
    for (const dr of [-r, r]) {
      face(name, atZ(e, z + dr), atZ(f, endZ + dr), atZ(g, endZ + dr), atZ(h, z + dr))
    }
    wall(name, e, f, z - r, z + r, endZ - r, endZ + r)
    wall(name, g, h, endZ - r, endZ + r, z - r, z + r)
  }

  function post(p, lo, hi, width = .035) {
    const r = width / 2
    const a = offset(p, -r, -r), b = offset(p, r, -r), c = offset(p, r, r), d = offset(p, -r, r)
    wall('rail', a, b, lo, hi)
    wall('rail', b, c, lo, hi)
    wall('rail', c, d, lo, hi)
    wall('rail', d, a, lo, hi)
  }

  function guard(a, b, lo, hi, { spacing = 1.55, rails = 1, sharedEnds = false, name = 'rail' } = {}) {
    bar(a, b, hi, .037, name)
    if (!detail) return
    const count = Math.ceil(length(a, b) / spacing)
    const inset = sharedEnds ? 1 : 0
    for (let i = inset; i <= count - inset; i++) post(mix(a, b, i / count), lo, hi)
    for (let i = 1; i < rails; i++) bar(a, b, lo + (hi - lo) * i / rails, .024)
  }

  function parapet(a, b, c, d, floor, top, name, bottom = 0, height = .29) {
    wall(name, a, b, bottom, top)
    wall('bowlCoping', d, c, floor, top)
    flat('bowlCoping', a, b, c, d, top)
    for (const [s, t] of [[a, d], [b, c]]) wall('bowlCoping', s, t, floor, top)
    guard(mix(a, d, .6), mix(b, c, .6), top, top + height)
  }

  function stairs(a, b, c, d, lo, hi, count, row = 0) {
    const h = (hi - lo) / count
    for (let i = 0; i < count; i++) {
      const left = mix(a, d, i / count), right = mix(b, c, i / count)
      const l = mix(a, d, (i + 1) / count), r = mix(b, c, (i + 1) / count)
      const z = lo + h * (i + 1)
      wall('bowlSteps', left, right, z - h, z)
      flat('bowlSteps', left, right, r, l, z)
      wall('bowlSteps', left, l, lo, z)
      wall('bowlSteps', r, right, lo, z)
      if (!detail) continue
      for (const t of [.07, .16]) {
        flat('bowlGroove', mix(left, l, t), mix(right, r, t), mix(right, r, t + .037), mix(left, l, t + .037), z + .003)
      }
      if (row && row % 2 === 0 && i === count - 1) {
        const x = mix(left, right, .1), y = mix(left, right, .9)
        const s = mix(l, r, .1), t = mix(l, r, .9)
        flat('bowlMarker', mix(x, s, .4), mix(y, t, .4), mix(y, t, .78), mix(x, s, .78), z + .003)
      }
    }
  }

  function flights(stand, tier, row) {
    const { id, at: p, gates } = stand
    const t = sections[id][tier - 1]
    const { near, floor } = rowEdges(id, tier, row)
    const crossesAisle = t.aisle && row === t.aisle.after + 1
    const low = section(id, tier, row - 1).floor
    const count = tier === 1 ? 2 : crossesAisle ? 10 : 3
    const run = crossesAisle ? Math.min(1.6, t.aisle.depth) : t.tread
    const start = near - run + run / count
    const previous = aisleSpans(id, tier, row - 1)
    for (const [left, right] of aisleSpans(id, tier, row)) {
      const overlap = previous.find(([a, b]) => left < b && a < right)
      if (!crossesAisle && !overlap) continue
      const a = crossesAisle ? left : Math.max(left, overlap[0]), b = crossesAisle ? right : Math.min(right, overlap[1])
      if (crossesAisle && gates.some(u => Math.abs((a + b) / 2 - u) < 1.3)) continue
      const rise = (floor - low) / count
      stairs(p(a, start), p(b, start), p(b, near), p(a, near), low, floor - rise, count - 1, row)
      if (!detail || tier === 1 && row !== t.last) continue
      const x = a + .037
      const s = p(x, start + .04), e = p(x, near - .04)
      const height = low + .91, endHeight = crossesAisle ? floor + .66 : height
      post(s, low + rise, height, .042)
      post(e, floor - rise, endHeight, .042)
      bar(s, e, height, .045, 'rail', endHeight)
    }
  }

  function rowStrip(a, b, c, d, floor, low) {
    flat('bowlTread', a, b, c, d, floor)
    if (low < floor) wall('bowlRiser', a, b, low, floor)
    if (detail) flat('bowlGroove', mix(a, d, .031), mix(b, c, .031), mix(b, c, .046), mix(a, d, .046), floor + .002)
  }

  function lowerLong(stand) {
    const { id, at: p, front, top } = stand
    const isMain = id === 'main', t = sections[id][0]
    const edge = r => isMain ? 54.25 + (r - 1) * .32 : 53.5 + (r - 1) * .36
    const tip = (s, r) => back(s * (57.45 + (r - 1) * .65), isMain ? -34.86 - (r - 1) * .47 : 39.215 + (r - 1) * .45)
    const first = rowEdges(id, 1, 1)
    const half = isMain ? 17 : 0
    if (!isMain) {
      parapet(p(-53.1, front), p(53.1, front), p(53.1, front + .085), p(-53.1, front + .085), t.floor, top, 'bowlWall')
    }
    for (const s of sides) {
      const a = p(s * half, front), b = p(s * 53.1, front)
      const c = p(s * edge(.5), first.near), d = p(s * half, first.near)
      if (isMain) parapet(a, b, p(s * 53.1, front + .19), p(s * half, front + .19), t.floor, top, 'bowlWall')
      flat('bowlAisle', a, b, c, d, t.floor)
      if (!isMain) wall('bowlRiser', b, c, 0, t.floor)
      if (isMain) {
        const e = tip(s, .5)
        const f = offset(e, -s * .49, .25)
        flat('bowlAisle', b, f, e, c, t.floor)
        parapet(b, f, mix(e, f, .64), mix(c, b, .78), t.floor, top, 'bowlCoping')
      }
    }
    for (let r = 1; r <= t.last; r++) {
      const { near, far, floor } = rowEdges(id, 1, r)
      const previous = section(id, 1, Math.max(1, r - 1)).floor
      const gap = isMain ? r < 10 ? 17 : 0 : r >= 10 && r <= 15 ? 13.02 : r === 19 ? 31.4 : 0
      for (const s of sides) {
        const a = p(s * gap, near), b = p(s * edge(r - .5), near)
        const c = p(s * edge(r + .5), far), d = p(s * gap, far)
        rowStrip(a, b, c, d, floor, previous)
        if (gap && r < 19) wall('bowlRiser', a, d, isMain ? 0 : section(id, 1, 9).floor, floor)
        if (!isMain && r < 12) {
          wall('bowlRiser', b, c, 0, floor)
          continue
        }
        const e = tip(s, r - .5), f = tip(s, r + .5)
        const low = !isMain && r === 12 ? floor - .65 : previous
        rowStrip(b, e, f, c, floor, low)
        wall('bowlRiser', e, f, 0, floor)
        if (isMain) {
          wall('bowlCoping', e, f, floor, floor + .38, floor, floor + .38 + t.rise)
          if (detail) {
            post(e, floor + .38, floor + .76)
            bar(e, f, floor + .76, .035, 'rail', floor + .76 + t.rise)
            if (r === t.last) post(f, floor + .38 + t.rise, floor + .76 + t.rise)
          }
        } else if (r === 12) {
          guard(b, e, floor, floor + .8, { spacing: 1.5, rails: 2 })
        }
        if (r === t.last) {
          const outer = offset(c, 0, isMain ? -3.5 : 3.5)
          const rear = offset(f, 3.5 * s, 0)
          flat('bowlConcourse', c, f, rear, outer, floor)
          wall('bowlRear', outer, rear, 0, floor + .72)
          guard(outer, rear, floor + .72, floor + 1.06, { sharedEnds: true })
        }
      }
      if (r > 1) flights(stand, 1, r)
    }
  }

  function lowerEnd(stand) {
    const { id, at: p, front, top } = stand
    const t = sections[id][0], start = t.first - t.tread / 2
    const high = sideEdge(t, start)
    parapet(p(-17.4, front), p(high, front), p(high, front + .1), p(-17.4, front + .1), t.floor, top, 'bowlWall', 0, .21)
    rect('bowlAisle', p, -17.4, high, front, start, t.floor)
    const recess = start + 2 * t.tread
    const lowWall = t.floor + 2 * t.rise
    wall('bowlCoping', p(-17.4, front), p(-17.4, recess), 0, top, 0, lowWall + .39)
    parapet(p(-31, recess - .19), p(-17.4, recess - .19), p(-17.4, recess), p(-31, recess), lowWall, lowWall + .39, 'bowlCoping')
    for (let r = 1; r <= t.last; r++) {
      const { near, far, floor } = rowEdges(id, 1, r)
      const lo = r < 3 ? -17.4 : r < 18 ? -31 : -43.2
      const b = p(sideEdge(t, near), near), c = p(sideEdge(t, far), far)
      const a = p(lo, near), d = p(lo, far)
      rowStrip(a, b, c, d, floor, r === 1 || r === 18 ? floor : floor - t.rise)
      wall('bowlRiser', b, c, 0, floor)
      if (r >= 3 && r < 18) {
        wall('bowlRiser', a, d, 0, floor)
        wall('bowlCoping', a, d, floor, floor + .44, floor, floor + .44 + t.rise)
      }
      if (r === 18) {
        const right = p(-31, near)
        wall('bowlRiser', right, b, floor - t.rise, floor)
        wall('bowlBridge', a, right, floor - .68, floor + .55)
        rect('bowlSoffit', p, -43.2, -31, near, start + t.tread * t.last, floor - .68)
        guard(a, right, floor + .55, floor + .79)
      }
      if (r > 1) flights(stand, 1, r)
    }
  }

  function upperGates(stand, depth, low, floor) {
    const { at: p, gates, id } = stand
    const top = floor + .64
    const railHeight = id === 'main' ? 15.55 : id === 'north' ? 15.45 : 15.5
    const span = id === 'main' ? upperMainEdge(depth) : 46.85
    const gaps = aisleSpans(id, 2, 4)
    const openings = gates.map(x => [x - 1.25, x + 1.25])
    for (const [a, b] of gaps) {
      if (gates.every(x => Math.abs(x - (a + b) / 2) >= 1.3)) openings.push([a, b])
    }
    let cursor = -span
    for (const [a, b] of [...openings.sort((a, b) => a[0] - b[0]), [span, span]]) {
      if (cursor < a) {
        box('bowlRear', p, cursor, a, depth - .095, depth, low, floor + .38)
        if (detail) bar(p(cursor, depth - .065), p(a, depth - .065), floor + .38, .045, 'bowlCoping')
      }
      cursor = b
    }
    for (const x of gates) {
      const a = x - 1.25, b = x + 1.25
      box('bowlGate', p, a, b, depth - .04, depth + .12, top - .22, top)
      wall('bowlShadow', p(a, depth - .012), p(b, depth - .012), low, top - .22)
      guard(p(a, depth), p(b, depth), top, railHeight, { spacing: 2.5, name: 'bowlGate' })
      for (const s of sides) {
        const jamb = x + s * 1.14
        box('bowlReveal', p, jamb - .11, jamb + .11, depth - .36, depth, low, top - .22)
        if (detail) box('bowlMarker', p, jamb - .063, jamb + .063, depth - .373, depth - .36, low + .87, low + 1.15)
      }
    }
  }

  function upper(stand) {
    const { at: p, id, band, edge } = stand
    const t = sections[id][1], isMain = id === 'main'
    const open = t.aisle.after, before = rowEdges(id, 2, open)
    const start = rowEdges(id, 2, 1), last = rowEdges(id, 2, t.last)
    const extent = isMain ? upperMainEdge : () => 46.85
    const half = isMain ? 66.6 : 46.85, lip = start.floor + .5
    const a = p(-half, edge), b = p(half, edge)
    wall('ribbon', a, b, band - .7, band)
    parapet(a, b, p(half, edge + .14), p(-half, edge + .14), start.floor, lip, 'bowlCoping', band, .15)
    flat('bowlAisle', a, b, p(extent(start.near), start.near), p(-extent(start.near), start.near), start.floor)
    if (!isMain) {
      for (const s of sides) {
        const u = s * 46.32
        for (let row = 1; row <= open; row++) {
          const r = rowEdges(id, 2, row), hi = r.floor + .72
          const a = p(u, r.near), b = p(u, r.far)
          wall('bowlCoping', a, b, r.floor, hi)
          guard(a, b, hi, hi + .34, { rails: 2 })
        }
        guard(p(s * 46.32, before.far), p(s * 40.8, before.far), before.floor, before.floor + .9, { rails: 3 })
      }
    }
    const limit = extent(last.far)
    const join = isMain ? mainSoffitEnd : 78.9
    const bottom = band - .7
    const lipDepth = id === 'south' ? southSoffit : 71.1
    if (!isMain) {
      box('bowlSoffit', p, -46.85, 46.85, lipDepth, edge, bottom, bottom + .12)
      bar(p(-46.85, lipDepth + .02), p(46.85, lipDepth + .02), bottom + .16, .08, 'bowlRear')
    }
    if (detail) {
      for (let u = -half + 4; u < half; u += isMain ? 9.55 : 8.7) {
        const front = isMain ? edge + .1 : lipDepth + .25
        for (const shift of [-.16, .16])
          bar(p(u + shift, front), p(u + shift, join), bottom - .2, .045, 'bowlSoffit')
        for (let d = front; d < join; d += .28)
          bar(p(u - .16, d), p(u + .16, d), bottom - .225, .026, 'bowlSoffit')
      }
    }
    flat('bowlSoffit', a, b, p(extent(join), join), p(-extent(join), join), bottom)
    face('bowlSoffit', p(-extent(join), join, bottom), p(extent(join), join, bottom),
      p(limit, last.far, last.floor - .78), p(-limit, last.far, last.floor - .78))
    for (let row = 1; row <= t.last; row++) {
      const { near, far, floor } = rowEdges(id, 2, row)
      const u = extent(near), v = extent(far)
      const low = row === 1 ? floor : section(id, 2, row - 1).floor
      if (row === open + 1) {
        const f = extent(before.far)
        flat('bowlAisle', p(-f, before.far), p(f, before.far), p(u, near), p(-u, near), low)
        upperGates(stand, near, low, floor)
      }
      rowStrip(p(-u, near), p(u, near), p(v, far), p(-v, far), floor, low)
      if (row > 1) flights(stand, 2, row)
      for (const s of sides) {
        if ((s < 0 || isMain) && row <= open + 1) continue
        const l = p(s * u, near), r = p(s * v, far)
        wall('bowlRear', l, r, bottom, floor + .62, bottom, floor + .62 + t.rise)
        if (s > 0 && !isMain && row === open + 1) {
          wall('bowlRear', p(u, before.far), l, bottom, low + .62)
        }
      }
    }
    wall('bowlRear', p(-limit, last.far), p(limit, last.far), last.floor - .78, last.floor + .8)
    guard(p(-limit, last.far), p(limit, last.far), last.floor + .8, last.floor + 1.13)
  }

  function upperCorner(stand, side) {
    const { at: p, edge, band } = stand
    const t = sections.main[1]
    const front = [main(side * 66.6, 53.6), p(-46.85, edge)]
    const rear = [main(side * 66.6, 53.74), p(-46.85, edge + .14)]
    face('ribbon', atZ(front[0], 10.8), atZ(front[1], band - .7), atZ(front[1], band), atZ(front[0], 11.5))
    wall('bowlCoping', ...front, 11.5, t.floor + .5, band, t.floor + .5)
    wall('bowlCoping', ...rear, t.floor, t.floor + .5)
    flat('bowlCoping', ...front, rear[1], rear[0], t.floor + .5)
    guard(...rear, t.floor + .5, t.floor + .65)
    function cut(d, q) {
      const u = upperMainEdge(d), sum = 121.3 + (d - 54.45) * 1.42
      return [main(side * u, d), main(side * (u + .08), sum - u - .08),
        p(-(sum - q + .1), q - .1), p(-46.85, q)]
    }
    function strip(a, b, height, low, name) {
      for (let i = 0; i < 3; i++) {
        flat(name, a[i], a[i + 1], b[i + 1], b[i], height)
        if (height > low) wall('bowlRiser', a[i], a[i + 1], low, height)
      }
    }
    const first = cut(rowEdges('main', 2, 1).near, rowEdges(stand.id, 2, 1).near)
    const start = [front[0], mix(...front, .1), mix(...front, .9), front[1]]
    strip(start, first, t.floor, t.floor, 'bowlAisle')
    wall('bowlRiser', front[1], first[3], band - .7, Math.max(t.floor, section(stand.id, 2, 1).floor))
    let prev = first
    for (let r = 1; r <= 4; r++) {
      const m = rowEdges('main', 2, r), e = rowEdges(stand.id, 2, r)
      const low = r === 1 ? m.floor : section('main', 2, r - 1).floor
      if (r === 4) {
        const next = cut(m.near, e.near)
        strip(prev, next, low, low, 'bowlAisle')
        wall('bowlRiser', prev[3], next[3], band - .7, Math.max(low, section(stand.id, 2, r - 1).floor))
        prev = next
      }
      const next = cut(m.far, e.far)
      strip(prev, next, m.floor, low, 'bowlTread')
      wall('bowlRiser', prev[3], next[3], band - .7, Math.max(m.floor, e.floor))
      prev = next
    }
    for (let i = 0; i < 3; i++) wall('bowlRear', prev[i], prev[i + 1], band - .7, side > 0 ? 15.48 : 18.9)
    const under = band - .71, joint = main(side * upperMainEdge(mainSoffitEnd), mainSoffitEnd)
    flat('bowlSoffit', ...front, prev[3], joint, under)
    wall('bowlSoffit', ...front, under, 10.8, under, band - .7)
    wall('bowlSoffit', front[0], joint, under, 10.8)
    wall('bowlSoffit', front[1], prev[3], under, band - .7)
  }

  function concourse(stand) {
    const { at: p, id, edge, band } = stand
    const t = sections[id][0], { far, floor } = rowEdges(id, 1, t.last)
    const wide = id === 'main', hotel = id === 'back'
    const radius = wide ? 60.49 : hotel ? 60.16 : 43.25
    const begin = wide || hotel ? -radius : -43.2
    rect('bowlConcourse', p, begin, radius, far, far + 3.5, floor)
    wall('bowlRear', p(begin, far + 3.5), p(radius, far + 3.5), 0, floor + .72)
    guard(p(begin, far + 3.5), p(radius, far + 3.5), floor + .72, floor + 1.06)
    if (hotel) return
    const count = wide ? 13 : 10, pitch = wide ? 9.55 : 8.7
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) / 2) * pitch
      box('bowlConcourse', p, u - .42, u + .42, far + .4, far + 1.23, floor, band - .71)
      if (detail) box('bowlSoffit', p, u - .3, u + .3, edge + .24, far + 3.5, band - .96, band - .71)
    }
  }

  function players() {
    const t = sections.main[0], p = main
    const front = 42.83, z = 2.13, w = 2.67
    const { near, floor } = rowEdges('main', 1, 10)
    box('playerMouth', p, -w, w, front, near, z - .15, z)
    wall('bowlShadow', p(-w, near), p(w, near), 0, z)
    wall('playerDeck', p(-w, near), p(w, near), z, floor - t.rise)
    rect('bowlReveal', p, -w, w, front, near, .015)
    rect('bowlReveal', p, -17, 17, 39.1, front, .015)
    wall('playerDeck', p(-17, near), p(17, near), floor, floor + .35)
    guard(p(-17, near), p(17, near), floor + .35, floor + .72)
    for (const s of sides) {
      const at = (x, y, h) => p(s * x, y, h)
      wall('bowlReveal', at(w, front), at(w, near), 0, z - .15)
      for (const [a, b] of [[w, 8], [9.5, 17]]) {
        const depth = (near - front) / 4
        for (let i = 0; i < 4; i++) {
          const h = 1.31 + i * .42
          const start = front + i * depth, stop = start + depth
          rect('playerDeck', at, a, b, start, stop, h)
          wall('playerDeck', at(a, start), at(b, start), i ? h - .42 : 0, h)
        }
        wall('playerDeck', at(a, near), at(b, near), 2.57, floor - t.rise)
        for (const u of [a, b]) {
          wall('playerDeck', at(u, front), at(u, near), u === w ? z - .15 : 0, z, u === w ? z - .15 : 0, 3.25)
        }
        guard(at(a, front), at(b, front), 1.31, 1.98, { spacing: 1.45, rails: 2 })
      }
      stairs(at(8, 40.35), at(9.5, 40.35), at(9.5, front), at(8, front), .01, 1.31, 7)
      stairs(at(8, front), at(9.5, front), at(9.5, near), at(8, near), 1.31, floor - t.rise, 12)
      wall('playerDeck', at(17, 39.1), at(17, front), 0, .95, 0, z)
    }
  }

  function terrace() {
    const p = back
    const first = rowEdges('back', 1, 9), upper = rowEdges('back', 1, 16)
    const u = 13.02, v = 12.33, front = 52.12
    rect('terraceDeck', p, -u, u, first.far, front + .35, first.floor)
    wall('bowlShadow', p(-u, front + .35), p(u, front + .35), first.floor, 5.65)
    box('terraceBand', p, -v, v, front, upper.near, 5.65, 6.36)
    wall('terraceDeck', p(-u, upper.near), p(u, upper.near), first.floor, section('back', 1, 15).floor)
    for (const side of sides) {
      box('terraceDeck', p, side * v, side * u, front, upper.near, first.floor, upper.floor)
      guard(p(side * v, first.far + .03), p(side * v, front), first.floor, first.floor + .83, { spacing: 1.4, rails: 2 })
    }
    if (detail) {
      for (let i = -4; i <= 4; i++) {
        const x = 3 * i
        box('terraceDeck', p, x - .055, x + .055, front + .09, front + .33, first.floor, 5.65)
      }
    }
    const last = rowEdges('back', 1, 19)
    const w = 31.4, z = last.floor
    rect('bowlConcourse', p, -w, w, last.near, last.far, z)
    wall('bowlRear', p(-w, last.near), p(w, last.near), section('back', 1, 18).floor, z)
    wall('wheelDeck', p(-w, last.near), p(w, last.near), z, z + .37)
    guard(p(-w, last.near), p(w, last.near), z + .37, z + .96, { spacing: 1.5 })
    for (const s of sides) guard(p(s * w, last.near), p(s * w, last.far + 1.05), z, z + .96, { spacing: 1.4, rails: 2 })
    if (detail) {
      for (let i = -20; i <= 20; i++) {
        const x = i * 1.5
        rect('bowlGroove', p, x - .016, x + .016, last.near + .05, last.far + .83, z + .004)
      }
    }
  }

  function eastCorner(stand, side) {
    const p = stand.at
    const t = sections[stand.id][0]
    const start = t.first - t.tread / 2
    const cornerRow = rowEdges('back', 1, 12)
    const sideLip = side > 0 ? back(62.45, 41.1) : back(-62.07, 40.57)
    const backLip = side > 0 ? back(57.97, 42.73) : back(-58.15, 43.18)
    const sill = side > 0 ? 2.85 : 2.89
    const outer = back(side * (53.5 + 10.5 * .36), cornerRow.near)
    const tip = back(side * (57.45 + 10.5 * .65), 39.215 + 10.5 * .45)
    const nearA = back(side * 53.1, 39.9), nearB = p(sideEdge(t, start), start)
    const innerA = offset(nearA, side * 1.86, -.84), innerB = offset(nearB, -side * 1.23, 1.43)
    const farA = back(side * (53.5 + 5.5 * .36), 45.5)
    const farB = p(sideEdge(t, 64.8), 64.8)
    const deck = cornerRow.floor - .65
    wall('eastLintel', backLip, sideLip, sill, deck)
    flat('bowlReveal', backLip, sideLip, tip, outer, deck)
    flat('bowlSoffit', backLip, sideLip, tip, outer, sill)
    wall('bowlShadow', outer, tip, 0, sill)
    for (const [a, b, c, d, e] of [[nearA, innerA, backLip, farA, outer], [nearB, innerB, sideLip, farB, tip]]) {
      stairs(a, b, c, d, .04, deck, 22)
      wall('bowlReveal', b, c, 0, .72, 0, deck + .17)
      wall('bowlReveal', c, e, 0, deck + .17)
      wall('bowlReveal', d, e, 0, deck)
      wall('bowlReveal', c, d, .04, deck)
      landing(c, d, e, deck)
      guard(c, d, deck, deck + .68, { spacing: 1.35, rails: 2 })
    }
    flat('bowlShadow', backLip, sideLip, tip, outer, .017)
    flat('bowlReveal', innerA, innerB, sideLip, backLip, .017)
    guard(sideLip, backLip, deck, deck + .71, { spacing: 1.4, rails: 2 })

    const sideLast = rowEdges(stand.id, 1, t.last), backLast = rowEdges('back', 1, 19)
    const heel = back(side * (57.45 + 18.5 * .65), 39.215 + 18.5 * .45)
    const rear = offset(heel, side * 3.5, 0)
    const joint = p(43.25, sideLast.far), outerEnd = p(43.25, sideLast.far + 3.5)
    const bendDepth = t.first + 18.5 * t.tread
    const bend = p(43.25, bendDepth)
    stairs(farB, tip, heel, bend, deck, backLast.floor, 19)
    wall('bowlReveal', farB, bend, 0, deck)
    wall('bowlReveal', tip, heel, 0, deck)
    flat('bowlSoffit', farB, tip, heel, bend, deck - .16)
    flat('bowlConcourse', bend, heel, rear, joint, backLast.floor)
    landing(joint, rear, outerEnd, backLast.floor)
    wall('bowlRear', bend, outerEnd, backLast.floor, sideLast.floor)
    wall('bowlRear', rear, outerEnd, 0, backLast.floor + .72)
    guard(rear, outerEnd, backLast.floor + .72, backLast.floor + 1.06)
  }

  function westCorner(stand, side) {
    const p = stand.at
    const a = rowEdges(stand.id, 1, 18), r = rowEdges(stand.id, 1, 3)
    const toe = main(side * (57.45 - .5 * .65), 34.86 - .5 * .47)
    const heel = main(side * (57.45 + 19.5 * .65), 34.86 + 19.5 * .47)
    const last = rowEdges(stand.id, 1, 22)
    const high = p(-43.2, a.near), low = p(-31, a.near)
    const front = p(-31, r.near)
    const rear = main(side * (Math.abs(heel.x) + 3.5), -heel.y)
    const sill = 2.96, deep = a.near + 3.6
    flat('bowlReveal', toe, front, low, heel, .012)
    landing(heel, low, high, .012)
    flat('bowlSoffit', p(-43.2, a.near), p(-31, a.near), p(-31, deep), p(-43.2, deep), sill)
    wall('bowlRear', high, low, sill, sill + 1.1)
    wall('bowlShadow', p(-43.2, deep), p(-31, deep), .012, sill)
    rect('bowlReveal', p, -43.2, -31, a.near, deep, .012)
    wall('bowlReveal', p(-31, a.near), p(-31, deep), 0, sill)
    const edge = p(-43.2, last.far), outside = p(-43.2, last.far + 3.5)
    const level = section('main', 1, 20).floor
    flat('bowlConcourse', heel, high, edge, rear, level)
    landing(edge, rear, outside, level)
    wall('bowlReveal', heel, high, 0, level)
    wall('bowlRear', outside, high, 0, level + .62)
    wall('bowlRear', rear, outside, 0, level + .72)
    guard(rear, outside, level + .72, level + 1.06)
  }

  function press() {
    const p = main
    box('pressLedge', p, -30.5, 30.5, 63.34, 69.4, 22.1, 22.94)
    box('pressWindow', p, -30.5, 30.5, 63.44, 69.3, 22.94, 25.05)
    box('pressLedge', p, -30.6, 30.6, 63.17, 69.5, 25.05, 25.29)
    const { far, floor } = rowEdges('main', 2, 8)
    const half = 12.95
    for (const sign of sides) {
      const a = p(30.6 * sign, 63.34), b = p(48.5 * sign, 63.34)
      wall('pressLedge', a, b, 20.85, 21.1)
      guard(a, b, 21.1, 21.76, { rails: 2 })
      rect('pressLedge', p, 30.6 * sign, 48.5 * sign, 63.34, 65.8, 20.85)
    }
    box('pressWindow', p, -half, half, far + .21, 68, floor, 22.1)
    box('pressLedge', p, -half, half, far + .08, far + .27, floor, floor + .95)
    if (!detail) return
    for (let i = -12; i <= 12; i++) {
      const x = i * 2.5
      box('pressLedge', p, x - .046, x + .046, 63.36, 63.45, 22.94, 25.05)
    }
    for (let i = -5; i <= 5; i++) {
      const x = i * 2.5
      box('pressLedge', p, x - .06, x + .06, far + .13, far + .22, floor + .95, 22.1)
    }
  }

  for (const stand of stands) {
    if (stand.id === 'main' || stand.id === 'back') lowerLong(stand)
    else {
      const side = stand.id === 'north' ? 1 : -1
      lowerEnd(stand)
      eastCorner(stand, side)
      westCorner(stand, side)
      upperCorner(stand, side)
    }
    concourse(stand)
    if (stand.id !== 'back') upper(stand)
  }
  players()
  terrace()
  press()
}
