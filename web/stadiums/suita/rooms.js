import { blocks, cornerGate, cornerWall, d, decks, stadium } from './geometry.js'
import { mix, onDeck, p3, pairs } from './pen.js'
import { PITCH } from '../../src/field.js'

const { rooms, stands, turf } = stadium.shell
const { hall, lounge, home, press, desk, bench, ground: floor, boards, led, outside } = rooms
const { players, balcony, gate, front, lower, cross, exits } = stands
const signs = [-1, 1], root = Math.SQRT2
const span = (x, w) => [x - w / 2, x + w / 2]
const sequence = (n, a, b) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n))
const centre = deck => -Math.sign(deck.c * deck.s) * (d.front_wall_short - d.front_wall_long) / root
const recess = d.balcony_edges[0] + hall.pierSetback

export const ground = ['side_turf','side_apron','side_paving','side_main']
const swatch = ([r,g,b]) => r * 65536 + g * 256 + b

export const light = {
  gate_team: 0xb2b3b0, gate_canopy: 0x85aba4, gate_frost: 0xb5d2c6, gate_bench_floor: 0x5b7359,
  side_turf: 0x599748, side_apron: swatch(floor.apron), side_main: swatch(floor.main), side_paving: swatch(floor.paving),
  side_drain: swatch(floor.drain), side_technical: 0xf5f5e9, side_tunnel: 0x343a3c, side_gate_approach: swatch(floor.paving),
  side_boards: 0xf3ede3, side_boards_red: 0xbe3942, side_boards_gold: 0xe0b959, side_boards_blue: 0x2869b3,
  side_board_frame: 0x929694, side_board_back: 0x5c6369, side_led: 0x1949c2, side_led_case: 0x11151c, side_led_panel: 0x162b58,
  room_press: 0x8d8d89, room_press_return: 0x686b70, room_press_deck: 0xa1a3a6, room_media: 0x7b7d80,
  room_broadcast: 0xb1b2b1, room_hood: 0x34373e, room_studio_back: 0x141721, room_glass: 0x232930, room_blinds: 0xb4b6b2,
  seat_table_desk: 0x383a40, seat_press_desk: 0x212329,
  room_piers: 0x84837e, room_corners: 0x939390, room_recess: 0x292b31, room_soffit: 0x54555a, room_reveal: 0x777772,
  room_passage_glass: 0x656b70, room_vip: 0x52606a, room_vip_inside: 0x635449, room_vip_open: 0x202229, room_vip_floor: 0x878781,
  room_vip_divider: 0x827c73, room_frame: 0x9a9c9a, room_home_struts: 0x747578, room_home_supports: 0x666769,
  room_home_shadow: 0x191d25, far_sky: 0xdeebf4, far_trees: 0x919e88, far_buildings: 0xb3bec6
}

export const clear = ['room_vip', 'room_glass', 'gate_canopy', 'room_passage_glass']
const half = (deck, corner, t) => (corner ? (d.front_wall_short + d.front_wall_long) / root : root * cornerWall(deck.tier)) - deck.edge + (root - 1) * t

export const galleries = ['main', 'back', 'south', 'nw', 'ne', 'sw', 'se'].map(side => {
  const deck = decks[side + '_middle'], corner = side.length === 2, mid = corner ? centre(deck) : 0
  const width = t => span(mid, 2 * half(deck, corner, t)), s = deck.edge + recess
  const n = side === 'south' ? hall.bays[1] : hall.bays[0]
  const offsets = side === 'ne' ? hall.neOffsets : [-hall.cornerPitch, hall.cornerPitch]
  const centres = corner ? offsets.map(u => mid + u) : sequence(n, -n * d.bay / 2, n * d.bay / 2)
  const [lo, hi] = width(recess), r = hall.pier / 2
  const bays = pairs([lo - r, ...centres, hi + r]).map(([u, v]) => {
    const x = (u + v) / 2
    const open = side === 'south' && x > lounge.openSouth[0] && x < lounge.openSouth[1]
    return { a: u + r, b: v - r, open, bright: corner || open && x < lounge.southLight }
  })
  return { deck, side, corner, centres, bays, width, s }
})

function concourse(add, fine, { deck, side, corner, centres, bays, width, s }) {
  const draw = onDeck(add, deck), [under, top] = balcony.underside, z = balcony.vipBack
  const [a, b] = width(recess), rear = s + hall.depth, beyond = s + hall.outside
  const sheet = (name, start, end, level) => {
    const [l, r] = width(start - deck.edge), [p, q] = width(end - deck.edge)
    add(name, [draw.at(l, start, level), draw.at(r, start, level), draw.at(q, end, level), draw.at(p, end, level)])
  }
  sheet('room_soffit', deck.rows.get(3).back, beyond, under)
  sheet('room_vip_floor', deck.rows.get(3).back, beyond, z)
  sheet('room_soffit', deck.rows.get(3).back, beyond, top)
  const [left, right] = width(recess + hall.outside)
  if (side === 'ne') {
    const distance = s + outside.step, mid = centre(deck), [lo,hi] = span(mid, outside.width)
    draw.band('far_sky', [distance + hall.depth, outside.bottom], [distance + hall.depth, top + hall.pier], lo, hi)
    const cells = sequence(fine ? 96 : 12, lo, hi)
    const tree = u => outside.canopy + outside.variation * (.55*Math.cos(u*.8) + .27*Math.sin(u*1.6) + .18*Math.sin(u*7))
    for (const [u,v] of pairs(cells)) {
      add('far_trees', [draw.at(u,distance,outside.bottom), draw.at(v,distance,outside.bottom), draw.at(v,distance,tree(v)), draw.at(u,distance,tree(u))], [u,0,v,0,v,1,u,1])
    }
    draw.band('far_buildings', [distance+hall.pier,outside.bottom], [distance+hall.pier,outside.canopy+outside.variation], lo, mid)
    draw.band('far_buildings', [distance-hall.pier,outside.bottom], [distance-hall.pier,outside.roof], mid, hi)
  } else draw.band('far_sky', [beyond, lower.walk], [beyond, top], left, right)
  const [start, end] = width(recess + hall.depth)
  if (corner) {
    draw.band('room_passage_glass', [rear, lower.walk], [rear, under], start, end)
    for (const { a, b } of bays) for (const u of sequence(4, a, b).slice(1)) {
      draw.box('room_reveal', span(u, hall.frame * 2), [rear - hall.frame, rear + hall.frame], [lower.walk, under])
    }
  } else {
    let last = start
    for (const [u, size] of [...hall.openings[side], [end, 0]]) {
      const [l, r] = span(u, size)
      if (l > last) draw.box('room_recess', [last, l], [rear, rear + hall.pier], [lower.walk, under], ['bottom', 'top', 'back'])
      if (size) for (const x of [l, r]) {
        draw.box('room_reveal', span(x, hall.frame), [rear - hall.returnDepth[side], rear], [lower.walk, under], ['top', 'bottom', 'back'])
      }
      last = r
    }
  }
  for (const u of centres) {
    const name = corner ? 'room_corners' : 'room_piers'
    for (const heights of [[lower.walk, under], [z, top]]) draw.box(name, span(u, hall.pier), span(s, hall.pier), heights, ['bottom', 'top'])
  }
  const back = s + lounge.depth, [backLeft, backRight] = width(back - deck.edge)
  for (const { a: lo, b: hi, open, bright } of bays) {
    if (!bright) {
      const l = lo <= a ? backLeft : lo - hall.pier / 2, r = hi >= b ? backRight : hi + hall.pier / 2
      draw.band(open ? 'room_vip_open' : 'room_vip_inside', [back, z], [back, top], l, r)
    }
    if (!open && fine) draw.band('room_vip', [s + lounge.glassOffset, z], [s + lounge.glassOffset, top], lo, hi)
    if (open || !fine) continue
    const at = s + lounge.glassOffset, frame = span(at, lounge.rail)
    for (const v of [z, top - lounge.sill]) draw.box('room_frame', [lo, hi], frame, [v, v + lounge.sill], [])
    const count = Math.max(2, Math.round((hi - lo) * lounge.panels / (d.bay - hall.pier)))
    for (const [i, x] of sequence(count, lo, hi).entries()) {
      const joint = i * 2 === count
      for (const k of joint ? signs : [0]) {
        const u = x + k * lounge.mullion
        draw.box('room_frame', span(u, lounge.mullion), span(at + k * lounge.mullion / 2, lounge.rail), [z, top], ['bottom', 'top'])
      }
    }
  }
  if (!corner) for (const x of [a, ...centres, b]) {
    const open = side === 'south' && x > lounge.openSouth[0] && x < lounge.openSouth[1]
    if (!open) draw.box('room_vip_divider', span(x, lounge.partition), [s + hall.pier / 2, back], [z, top], ['top', 'bottom'])
  }
}

function homeEnd(add) {
  const deck = decks.north_middle, draw = onDeck(add, deck), rows = [...deck.rows.values()], last = rows.at(-1)
  const [under, high] = stands.home.underside, [w, h] = home.beam, [u, gap] = home.slots
  const { foot, head } = home, [lo, hi] = span(0, 2 * stands.home.half)
  const base = deck.edge + d.north_middle_wall_start, limit = x => half(deck, false, x - deck.edge)
  const slab = (x, z, y, v) => add('room_soffit', [draw.at(-limit(x), x, z), draw.at(limit(x), x, z), draw.at(limit(y), y, v), draw.at(-limit(y), y, v)])
  let soffit = under
  for (const row of rows) {
    const z = row.floor - front.thick
    if (z > soffit) slab(row.front, soffit, row.front, z)
    slab(row === rows[0] ? base : row.front, z, row.back, z)
    soffit = z
  }
  slab(last.back, soffit, home.lowerRear, soffit)
  draw.band('room_recess', [home.lowerRear, lower.walk], [home.lowerRear, last.floor], -limit(home.lowerRear), limit(home.lowerRear))
  draw.band('room_home_shadow', [last.back, last.floor], [home.rear, last.floor], lo, hi)
  const start = decks.north_upper.rows.get(3).back, top = high + home.rise
  draw.band('room_soffit', [start, high], [home.rear, top], lo, hi)
  draw.band('room_home_shadow', [home.rear, last.floor], [home.rear, top], lo, hi)
  for (const k of signs) {
    const [a, b] = span(k * u, gap)
    draw.fin('room_home_shadow', k * hi, [[start, high], [home.rear, high], [home.rear, top], [start, high]])
    draw.band('far_sky', [home.rear - hall.frame, last.floor], [home.rear - hall.frame, top], a, b)
    draw.box('room_frame', span(k * u, hall.frame), [home.rear - 2 * hall.frame, home.rear], [last.floor, top])
  }
  for (let i = 0; i < home.count; i++) {
    const y = (i - (home.count - 1) / 2) * d.bay
    const member = (name, profile, width) => {
      const ends = span(y, width)
      draw.strip(name, [...profile, profile[0]], ...ends)
      for (const side of ends) draw.fin(name, side, profile)
    }
    draw.box('room_home_supports', span(y, home.post), [last.back, last.back + home.post], [last.floor - h, top])
    draw.box('room_home_supports', span(y, w), span(foot[0], w), [lower.walk, soffit])
    member('room_home_supports', [[base, lower.walk], [head[0], head[1] - h], [head[0], soffit], [base, under]], w)
    const dz = head[1] - foot[1], dx = foot[0] - head[0], thick = home.brace * Math.hypot(dx, dz) / dz
    const profile = [[foot[0]-thick/2,foot[1]], [foot[0]+thick/2,foot[1]], [head[0]+thick/2,head[1]], [head[0]-thick/2,head[1]]]
    member('room_home_struts', profile, home.brace)
  }
}

export const tables = []
for (const b of blocks.filter(b => b.deck === decks.main_upper && b.rows.at(-1) === 3)) {
  for (const { front, floor, runs } of b.lines.values()) for (const run of runs) {
    const left = run.left + run.pitch / 2, right = run.right - run.pitch / 2
    const a = right > 0 ? Math.max(desk.gap, right) : right, c = left < 0 ? Math.min(-desk.gap, left) : left
    if (a < c) tables.push({ kind: 'seat_table_desk', a, b: c, s: front, z: floor, size: desk.table, count: Math.round((c-a)/run.pitch) })
  }
}
export const pressRows = signs.flatMap(k => press.rows.map(([a,b,s,t,z]) => ({
  a: k < 0 ? -b : a, b: k < 0 ? -a : b, s, t, z
})))
for (const row of pressRows) tables.push({ ...row, kind: 'seat_press_desk', size: desk.press, count: 1 })

function broadcasting(add, fine) {
  const deck = decks.main_upper, draw = onDeck(add, deck), { boxHalf: w, face: s, z: [base, sill, head, cap], wall, deckFront: front } = press
  const depth = [...deck.rows.values()].at(-1).back, edge = deck.rows.get(4).front - cross.back
  const bottom = cross.walk, top = exits.top, over = press.overhang
  const centre = d.bay, door = exits.main.find(x => x > 0), opening = exits.width / 2 + exits.jamb
  const wings = blocks.filter(b => b.deck === deck && b.right > 0)
  for (const k of signs) {
    const extent = (a,b) => k < 0 ? [-b,-a] : [a,b]
    const aisles = cross.press.aisles.map(u => [u-d.aisle/2,Math.min(u+d.aisle/2,press.half)]).toSorted((a,b) => a[0]-b[0])
    const stops = [door+opening,...aisles.flat(),press.half], floor = deck.rows.get(4).floor
    for (const [a, b] of [[0,door-opening],...stops.flatMap((u,i) => i%2 ? [] : [[u,stops[i+1]]])]) {
      if (b > a) draw.strip('room_press', [[edge,bottom],[edge,cross.wall],[front,cross.wall],[front,top]], ...extent(a,b))
    }
    for (const [a, b] of aisles) {
      draw.strip('room_press', [[edge,floor],[front,floor],[front,top]], ...extent(a,b))
      for (const u of [a,b]) draw.fin('room_press', k*u, [[edge,floor],[front,floor],[front,cross.wall],[edge,cross.wall]])
    }
    const stairs = centre - press.opening
    draw.strip('room_press_deck', [[front,top],[front,base+press.deckWall],[front+wall,base+press.deckWall],[front+wall,base],[s,base]], ...extent(0,stairs))
    draw.fin('room_press_deck', k*stairs, [[front,base],[front+wall,base],[front+wall,base+press.deckWall],[front,base+press.deckWall]])
    const n = fine ? press.steps : 1
    for (let i = 0; i < n; i++) {
      const a = mix(stairs,centre,i/n), b = mix(stairs,centre,(i+1)/n)
      const z = mix(base,top,i/n), next = mix(base,top,(i+1)/n)
      draw.strip('room_press_deck', [[front,top],[front,z],[s,z]], ...extent(a,b))
      draw.fin('room_press_deck', k*b, [[front,next],[s,next],[s,z],[front,z]])
    }
    const beam = deck.rows.get(4).front + exits.lintel
    draw.band('room_press', [front,top], [beam,top], ...extent(centre,door-opening))
    draw.band('room_press', [front,top], [beam,top], ...extent(door+opening,w))
    draw.strip('room_press', [[beam,top],[s,top],[s,base]], ...extent(centre,w))
    for (const { a, b, s, t, z } of pressRows.filter(r => k * r.a > 0)) {
      draw.box('room_press', [a,b], [s,t], [Math.abs(b) <= w ? top : cross.wall,z], ['bottom'])
    }
    const outer = press.rows.filter(([a]) => a > w), wing = outer.at(-1), high = wing[4]
    draw.band('room_press', [front,cross.wall], [wing[3],cross.wall], ...extent(w,press.half))
    draw.band('room_press', [wing[3],cross.wall], [wing[3],high], ...extent(w,press.half))
    const gap = row => Math.min(...wings.flatMap(b => b.lines.get(row)?.runs.map(r => r.right - r.pitch/2) ?? [])) - d.aisle/2
    let prev = high, end = press.half
    for (const [i,row] of deck.rows) {
      if (i < 4) continue
      const level = outer.find(([,,s,t]) => row.at >= s && row.at < t)?.[4] ?? high
      const cut = gap(i), z = Math.max(level, row.floor), start = Math.max(row.front, wing[3])
      const low = row.front < wing[3] ? cross.wall : prev
      const foot = Math.min(row.floor, low)
      draw.box('room_press_return', extent(cut-wall,cut), [i === 4 ? front : row.front,row.back], [foot,z+press.cheek], ['bottom'])
      if (row.back > start) {
        draw.band('room_press_return', [start,z], [row.back,z], ...extent(w,cut-wall))
        if (z > prev) draw.band('room_press_return', [start,prev], [start,z], ...extent(w,cut-wall))
        if (cut > end) draw.box('room_press_return', extent(end-wall,cut-wall), [start,start+wall], [z,z+press.cheek], ['bottom'])
      }
      end = cut
      prev = z
    }
    const x = k * w
    draw.fin('room_press', x, [[front,cross.wall],[s,cross.wall],[s,top],[front,top]])
    draw.fin('room_press', x, [[s,cross.wall],[wing[3],cross.wall],[wing[3],base],[s,base]])
    draw.fin('room_broadcast', x, [[s,base],[depth,base],[depth,cap],[s,cap]])
    draw.fin('room_studio_back', x + k * wall, [[s,sill],[s+d.bay/2,sill],[s+d.bay/2,head],[s,head]])
    if (fine) {
      draw.fin('room_glass', x + k * wall * 1.5, [[s,sill],[s+d.bay/2,sill],[s+d.bay/2,head],[s,head]])
      for (const z of [sill,head]) draw.box('room_frame', extent(w,w+2*wall), [s,s+d.bay/2], span(z,hall.frame), [])
      for (const y of [s,s+d.bay/2]) draw.box('room_frame', extent(w,w+2*wall), span(y,hall.frame), [sill,head])
    }
  }
  draw.box('room_broadcast', [-w,w], [s,depth], [base,sill], [])
  draw.box('room_hood', [-w,w], [s,depth], [head,cap], [])
  draw.box('room_hood', [-w-over,w+over], [s-over,s+wall], [head,head+wall], [])
  draw.band('room_press_return', [depth,base], [depth,d.upper_wall_top+d.pitch_offset], -press.slopeEnd,press.slopeEnd)
  draw.strip('room_studio_back', [[s,sill],[s+lounge.depth,sill],[s+lounge.depth,head],[s,head]],-w,w)
  const panes = sequence(press.cells,-w,w)
  for (const [i,[a,b]] of pairs(panes).entries()) {
    if (i === 1 || press.blinds.includes(i)) draw.band('room_blinds', [s+wall,i === 1 ? (sill+head)/2 : sill],[s+wall,head],a,b)
    if (fine) draw.band('room_glass', [s,sill],[s,head],a,b)
  }
  if (fine) {
    for (const x of panes) draw.box('room_frame',span(x,hall.frame),span(s,wall),[sill,head],['top','bottom'])
    for (const z of [sill,head]) draw.box('room_frame',[-w,w],span(s,wall),span(z,hall.frame),[])
  }

  for (const { kind, a, b, s, z, size: [h, depth, thick, inset] } of tables) {
    const y = s + inset, height = z + h
    if (fine) draw.box(kind, [a,b], [y,y+depth], [height-thick,height], [])
    else draw.band(kind, [y,height],[y+depth,height],a,b)
  }
  for (const [side,wide] of Object.entries(press.mediaHalf)) {
    const stage = decks[side+'_upper'], start = stage.rows.get(1), last = stage.rows.get(3)
    const floor = side === 'back' ? cross.walk : last.floor
    const at = side === 'back' ? last.back : start.front + stands.front.thick
    const end = side === 'back' ? stage.rows.get(4).front - cross.back : last.back
    onDeck(add,stage).box('room_media', [-wide,wide], [at,end], [side === 'back' ? floor : start.floor, floor + press.platform])
  }
}


function dugouts(add, fine) {
  const draw = onDeck(add, decks.main_lower), { half, benchEnd, start, low } = players
  const y = d.front_wall_long, z = bench.frontHeight, under = bench.end - bench.frosted
  const height = mix(z,low,(under-y)/(bench.end-y))
  for (const k of signs) {
    const span = k < 0 ? [-benchEnd,-half] : [half,benchEnd], inside = k * (benchEnd - bench.edge)
    const panels = k < 0 ? [inside,-half] : [half,inside]
    draw.band('gate_bench_floor',[y,0],[bench.end,0],...span)
    draw.box('gate_team',span,[bench.end,start],[0,low])
    const profile = [[y,0],[bench.end,0],[bench.end,low],[y,z]]
    for (const x of [inside,k*benchEnd]) draw.fin('gate_team',x,profile)
    draw.band('gate_team',[y,z],[bench.end,low],inside,k*benchEnd)
    draw.band('gate_team',[y,0],[y,z],inside,k*benchEnd)
    if (fine) draw.band('gate_canopy',[y,z],[under,height],...panels)
    draw.band('gate_frost',[fine ? under : y, fine ? height : z],[bench.end,low],...panels)
    const end = decks.main_lower.rows.get(4).front
    if (end > start) draw.band('gate_team',[start,decks.main_lower.rows.get(4).floor],[end,decks.main_lower.rows.get(4).floor],...span)
  }
}

function surround(add, fine) {
  const [l,w] = turf.lawn, {apronX:x, apronY:y, height} = floor
  const a = PITCH.length/2, b = PITCH.width/2, X = d.front_wall_short, Y = d.front_wall_long
  const slab = (key,x0,x1,y0,y1,z=0) => add(key,[p3(x0,y0,z),p3(x1,y0,z),p3(x1,y1,z),p3(x0,y1,z)])
  for (const k of signs) {
    slab('side_turf',k*a,k*l,-b,b)
    slab('side_turf',-l,l,k*b,k*w)
    slab('side_apron',k*l,k*x,-w,w)
    slab('side_paving',k*x,k*X,-front.halfShort,front.halfShort)
    slab('side_paving',k*x,k*front.halfLong,front.halfShort,Y)
    slab('side_paving',k*x,k*front.halfLong,-Y,-front.halfShort)
    for (const j of signs) {
      const deck = decks[(k<0 ? 's' : 'n')+(j<0 ? 'w' : 'e')+'_lower'], draw = onDeck(add,deck)
      const mid = centre(deck), [[,start],[axis,bend],[,rear]] = cornerGate(deck, mid)
      const split = start + gate.grate[0], end = rear + gate.recess
      const width = (X - front.halfLong) * root
      const p = p3(k*front.halfLong,j*front.halfShort,0)
      add('side_paving',[p,p3(k*X,j*front.halfShort,0),p3(k*front.halfLong,j*Y,0),p])
      const turn = (u,s) => draw.at(u,s,0), d0 = width/2
      add('side_gate_approach',[turn(mid-d0,start),turn(mid+d0,start),turn(axis+d0,bend),turn(axis-d0,bend)])
      draw.band('side_gate_approach',[bend,0],[split,0],...span(axis,width))
      if (fine) {
        const near = d.front_wall_corner, [u,v] = span(mid,width+2*(start-near)), [l,r] = span(mid,width)
        add('side_gate_approach',[draw.at(u,near,0),draw.at(v,near,0),draw.at(r,start,0),draw.at(l,start,0)])
      }
      draw.band('side_tunnel',[split,0],[end,0],...span(axis,width))
    }
  }
  slab('side_apron',-x,x,w,y)
  slab('side_main',-x,x,-Y,-w)
  slab('side_paving',-x,x,y,Y)
  slab('gate_bench_floor',-players.half,players.half,-players.end,-Y)
  slab('side_tunnel',-players.half,players.half,-players.end-gate.recess,-players.end)
  for (const side of ['main','back','north','south']) {
    const deck = decks[side+'_lower'], draw = onDeck(add,deck)
    const half = deck.edge === X ? front.halfShort : front.halfLong
    const bands = side === 'main' ? [[-half,-players.benchEnd],[players.benchEnd,half]] : [[-half,half]]
    for (const [a,b] of bands) {
      draw.band('side_drain',[deck.edge,0],[deck.edge+front.recess,0],a,b)
      if (fine) draw.band('side_drain',[deck.edge-floor.drainWidth,height],[deck.edge,height],a,b)
    }
  }
  const [lo,hi,at,line,len,pitch] = floor.technical
  for (const k of signs) {
    for (let u=lo; u<hi; u+=pitch) slab('side_technical',k*u,k*Math.min(u+len,hi),at-line/2,at+line/2,height)
    for (const x of [k*lo,k*hi]) for (let v=at; v>-Y; v-=pitch) slab('side_technical',x-line/2,x+line/2,v,Math.max(-Y,v-len),height)
  }
}

const boardFaces = ['side_boards','side_boards','side_boards_gold','side_boards_red','side_boards_red','side_boards_blue','side_boards','side_boards_red','side_boards']
export const hoardings = boards.centres.map((x,i) => ({ range: span(x, boards.width * (i === Math.floor(boards.centres.length / 2) ? 2 : 1)), face: boardFaces[i] }))
export const modules = pairs(sequence(led.count,...led.span))
function advertising(add, fine) {
  const draw = onDeck(add,decks.main_lower), y = boards.y, h = boards.height, back = y + boards.thick
  for (const { range, face } of hoardings) {
    draw.band(face,[-y,0],[-y,h],...range)
    draw.band('side_board_back',[-back,0],[-back,h],...range)
    draw.box('side_board_frame',range,[-back,-y],[0,h],['front','back','bottom'])
  }
  const x = floor.apronX, t = x + led.thick, [bottom,top] = led.panel
  for (const side of ['south','north']) {
    const board = onDeck(add,decks[side+'_lower']), k = side === 'south' ? -1 : 1
    const part = (a,b) => k < 0 ? [-b,-a] : [a,b]
    const extent = part(...led.span)
    board.band('side_led',[x,led.rim],[x,led.height-led.rim],...extent)
    board.box('side_led_case',extent,[x,t],[0,led.height],['front','bottom'])
    for (const z of [0,led.height-led.rim]) board.band('side_led_case',[x,z],[x,z+led.rim],...extent)
    for (const [a,b] of fine ? modules : [led.span]) {
      const interval = part(a,b)
      board.band('side_led_panel',[x+led.leg,bottom],[t,top],...interval)
      if (fine) {
        for (const u of interval) board.fin('side_led_case',u,[[t,0],[x+led.leg,0],[x+led.leg,bottom],[t,top]])
        board.box('side_led_case',span(interval[0],led.rim),[t,t+led.rim],[top,led.height],['bottom','front'])
      }
    }
  }
}

export function build(add, fine) {
  for (const gallery of galleries) concourse(add, fine, gallery)
  homeEnd(add)
  broadcasting(add, fine)
  dugouts(add, fine)
  surround(add, fine)
  advertising(add, fine)
}
