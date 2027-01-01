import { blocks, cornerAxis, cornerGate, cornerWall, d, decks, stadium, toDeck } from './geometry.js'
import { mix, onDeck, pairs } from './pen.js'
import { display } from './roof.js'

const { front, players, gate, lower, balcony, home, cross, exits, steps } = stadium.shell.stands
const { rooms, roof } = stadium.shell, signs = [-1, 1], root = Math.SQRT2
const centre = (d.front_wall_short - d.front_wall_long) / root, mouth = (d.front_wall_short - front.halfLong) / root
const rearOf = deck => [...deck.rows.values()].at(-1).back
const ends = (u, width) => [u - width / 2, u + width / 2]
const sorted = items => items.toSorted((a, b) => a[0] - b[0])
const gaps = ([a, b], holes) => {
  const spans = []
  for (const [u, v] of sorted(holes)) {
    if (u > a + 0.001) spans.push([a, Math.min(b, u)])
    a = Math.max(a, v)
    if (a >= b) break
  }
  if (b > a + 0.001) spans.push([a, b])
  return spans
}

export const light = {
  step_lower: 0xb1b2b1, step_lower_aisle: 0xc0c1bf, step_corner: 0xbcbebc, step_nosing: 0x54575a,
  step_end: 0x9b9c9e, step_cut: 0xaaabae, step_rear_platform: 0x98999b, step_vip: 0xa5a5a4,
  step_upper_front: 0xb0b1b0, step_cross: 0xadadab, step_upper_back: 0x949594, step_upper_aisle: 0xb9b9b9,
  step_exit: 0x9c9e9e, step_last: 0x686867, step_home_mid: 0xb2b3b2, step_home_link: 0xb3b4b3,
  step_home_front: 0xacacab, step_home_cross: 0xa5a7a8, step_home_back: 0x999a9b,
  wall_front: 0xbcbab5, wall_feet: 0x292c30, wall_boxes: 0xc7c8c5, wall_walk: 0x838588, wall_low_back: 0x9d9c98,
  wall_vip: 0xbbbbbb, wall_upper: 0xb4b5b7, wall_home_mid: 0xb7b7b6, wall_home_top: 0xb2b3b3,
  wall_home_return: 0x929495, wall_cross: 0xb6b5b0, wall_stair: 0xcbccc9, wall_rear: 0x686a6f, wall_rear_brace: 0x73767b,
  gate_cuts: 0xc3c1bd, gate_lintel: 0xb9bab8, gate_doors: 0x616469, gate_players: 0xc2c3c2, gate_inner: 0xaeafaf,
  gate_gutter: 0x2b2e30, gate_other_grates: 0x31343a, step_brass: 0xaaaeb0, gate_shade: 0x21242a,
  gate_lower: 0xb2b1ae, gate_home_lower: 0xb1b1ad, gate_aisle: 0xb9bab9, gate_steps: 0x74797f,
  gate_frame: 0xbdbfbe, gate_a: 0x262930, gate_b: 0x2e3035, gate_c: 0x272a32, gate_d: 0x26282f,
  gate_corner: 0x35373d, exit_light: 0xe0e3e8, exit_door: 0x787979
}

function section(deck, add, fine) {
  const { name, tier, edge } = deck, side = name.split('_')[0], north = side === 'north', corner = side.length === 2
  const mid = corner ? -Math.sign(deck.c * deck.s) * centre : 0
  const half = corner ? (d.front_wall_long + d.front_wall_short) / root - edge : root * cornerWall(tier) - edge
  const bounds = s => ends(mid, 2 * (half + (s - edge) * (root - 1)))
  const draw = onDeck(add, deck), seats = blocks.filter(b => b.deck === deck)
  const runs = row => sorted(seats.flatMap(b => b.lines.get(row)?.runs ?? []).map(r => [r.right - r.pitch/2, r.left + r.pitch/2]))
  const slab = (key, s, t, z, a, b, nextA = a, nextB = b) => {
    if (Math.max(b - a, nextB - nextA) < 0.001) return
    add(key, [draw.at(a,s,z), draw.at(b,s,z), draw.at(nextB,t,z), draw.at(nextA,t,z)], [a,0,b,0,nextB,1,nextA,1])
  }
  return { add, deck, side, tier, north, corner, mid, edge, bounds, draw, runs, slab, fine }
}

function stairs(ctx, key, [a,b], s, t, z, high, count, base = true) {
  const { draw, fine } = ctx
  if (!fine) {
    draw.band(key, [s,z], [t,high], a,b)
    return
  }
  for (let i = 0; i < count; i++) {
    const x = mix(s,t,i/count), y = mix(s,t,(i+1)/count)
    const h = mix(z,high,(base ? i : i+1)/count), prev = mix(z,high,(base ? i-1 : i)/count)
    if (i || !base) {
      draw.strip(key, [[x,prev],[x,h],[y,h]], a,b)
      if (base) for (const u of [a,b]) draw.fin('step_end',u,[[x,z],[y,z],[y,h],[x,h]])
    } else draw.band(key,[x,h],[y,h],a,b)
    const lip = h + steps.lipLift
    draw.band('step_nosing', [x,lip], [x+steps.nosing,lip], a+steps.inset,b-steps.inset)
  }
}

function fans(ctx,row,s,t,z,high) {
  const { mid, bounds, draw, slab, fine, runs, add } = ctx
  const seats = runs(row), split = mix(s,t,.5), h = mix(z,high,.5)
  for (const k of signs) {
    const near = k < 0 ? seats[0]?.[0] : seats.at(-1)?.[1]
    const end = near === undefined || k*(near-mid)<0 ? cornerAxis(mid)+k*(mouth+gate.thick) : near
    const outer = x => bounds(x)[k < 0 ? 0 : 1]
    const outside = mid*k > 0, widest = outside ? 2*steps.fanWidth : steps.fanWidth
    const span = Math.min(k*(outer(split)-end), widest)
    if (span <= steps.inset*2) continue
    const u = outer(split)-k*span
    if (!fine) {
      add('step_corner',[draw.at(u,split,z),draw.at(outer(split),split,z),draw.at(outer(t),t,high),draw.at(u,t,high)])
      continue
    }
    const v = outer(split), lip = h+steps.lipLift
    draw.band('step_corner',[split,z],[split,h],u,v)
    const ends = s => k < 0 ? [outer(s),u] : [u,outer(s)]
    slab('step_corner',split,t,h,...ends(split),...ends(t))
    draw.fin('step_end',u,[[split,z],[t,z],[t,h],[split,h]])
    add('step_end',[draw.at(v,split,z),draw.at(outer(t),t,z),draw.at(outer(t),t,h),draw.at(v,split,h)])
    const n = Math.ceil(span / steps.fanWidth)
    for (let i=0; i<n; i++) {
      const a = mix(u,v,i/n)+k*steps.inset, b = mix(u,v,(i+1)/n)-k*steps.inset
      draw.band('step_nosing',[split,lip],[split+steps.nosing,lip],a,b)
    }
  }
}

function posts(ctx,row) {
  const { deck, side, corner, tier } = ctx
  if (corner || tier !== 3 || side === 'main') return []
  const { nodes, sum } = roof.truss, w = roof.support.width
  const s = side === 'back' ? sum-nodes[0][0] : nodes.at(-1)[0]
  const line = deck.rows.get(row)
  if (line.front >= s+w/2 || line.back <= s-w/2) return []
  return signs.map(k => ends(k*(sum-s),w))
}

function aisles(ctx, row) {
  const { side, corner, mid, tier, north, runs } = ctx
  if (corner && tier === 1) return row < 13 ? [] : [ends(cornerAxis(mid), d.aisle)]
  if (tier === 3 && row < 4 && (north || side === 'south')) {
    const count = north ? 5 : 4
    return signs.flatMap(k => Array.from({length: count}, (_,i) => ends(k*(i+1)*d.bay, d.aisle)))
  }
  const strips = runs(row)
  const list = pairs(strips).flatMap(([[,a],[b]]) => b-a > d.aisle/2 && b-a < 1.5*d.aisle ? [[a,b]] : [])
  if (tier === 1 && side === 'main' && row >= 4 && row < 13) for (const k of signs) list.push(ends(k*d.bay/2, d.aisle))
  if (tier === 3 && side === 'main' && (row === 4 || row === 5)) {
    return aisles(ctx,6).filter(([a,b]) => !strips.some(([l,r]) => l < b-.001 && a+.001 < r))
  }
  if (tier === 3 && row > 5 && (north || side === 'south')) {
    for (const [[,a],[b]] of pairs(strips)) for (const k of signs) {
      const mid = k*d.bay/2, w = roof.support.width/2
      if (b-a < 1.5*d.aisle || mid < a || mid > b) continue
      if (mid-w-a > d.aisle/2) list.push([Math.max(a,mid-w-d.aisle),mid-w])
      if (b-mid-w > d.aisle/2) list.push([mid+w,Math.min(b,mid+w+d.aisle)])
    }
  }
  return list
}

function exitSpans(ctx) {
  const { corner, side, mid, north, deck, runs } = ctx
  const name = { main:'gate_a', back:'gate_c', south:'gate_b', north:'gate_d' }[side] ?? 'gate_corner'
  const width = corner ? exits.cornerWidth : north ? exits.northWidth : exits.width
  const row = deck.rows.get(4), seats = runs(4)
  const offset = side === 'south' ? exits.southOffset : exits.offset
  return (exits[side] ?? [mid]).map((u,i) => {
    const [a,b] = ends(u,width + 2*exits.jamb)
    const left = seats.findLast(([,v]) => v < u)?.[1] ?? a, right = seats.find(([v]) => v > u)?.[0] ?? b
    const cut = [Math.max(a,left), Math.min(b,right)]
    return { name, u, a,b,cut, daylight:exits.daylight[side][i], s:row.front-cross.back+offset, end:row.back }
  })
}

function behindScreen({ deck, side }) {
  const { base } = roof.boards
  return display.filter(({ id }) => id === side).map(({ at, left, right }) => {
    const u = [left-base,right+base].map(v => { const [x,y] = at(v,0,0); return toDeck(deck,{x,y}).u })
    return u.sort((a,b) => a-b)
  })
}

function cutouts(ctx, row, doors) {
  const { side, corner, mid, tier, runs } = ctx
  if (tier === 1) {
    if (corner && row < 13) return [ends(cornerAxis(mid), 2*mouth)]
    const slots = row <= 2 ? (front.boxes[side] ?? []).map(u => ends(u,front.boxWidth)) : []
    if (side === 'main' && row < 13) slots.push(ends(0,2*(row <= 3 ? players.benchEnd : players.half)))
    return slots
  }
  if (tier !== 3 || row < 4) return []
  const cuts = row === 4 ? doors.map(e => e.cut) : []
  cuts.push(...posts(ctx,row))
  if (side === 'main') {
    const near = runs(row).find(([u]) => u > 0)
    cuts.push(ends(0, 2 * (near[0] - d.aisle/2)))
  }
  if (row > roof.boards.ledge) cuts.push(...behindScreen(ctx))
  return cuts
}

function terraces(ctx, doors) {
  const { deck, tier, corner, side, north, bounds, draw, slab } = ctx
  const main = side === 'main', rear = d.lower_floors.length
  const key = tier === 1 ? 'step_lower' : north ? 'step_home_mid' : 'step_vip'
  const rows = [...deck.rows].filter(([r]) => tier !== 1 || r <= rear)
  let prior = []
  for (const [row, {front:s,back:t,floor:z}] of rows) {
    const behind = tier === 3 && row >= 4
    const label = tier !== 3 ? key : behind ? north ? 'step_home_back' : 'step_upper_back' : north ? 'step_home_front' : 'step_upper_front'
    const [lo,hi] = bounds(s), [low,high] = bounds(t), cuts = cutouts(ctx,row,doors)
    const spans = gaps([lo,hi],cuts)
    const before = deck.rows.get(row-1), next = deck.rows.get(row+1)
    const start = tier === 3 && row === 4, base = start ? undefined : before?.floor
    const paths = next ? aisles(ctx,row).filter(([a,b]) => spans.some(([p,q]) => p <= a+0.001 && b <= q+0.001)) : []
    for (const [a,b] of spans) {
      const l = a === lo ? low : a, r = b === hi ? high : b
      if (tier === 1 && corner && row === 1) {
        const m = gate.sum/root, [p,q] = bounds(m)
        const [u,v] = a === lo ? [p,ctx.mid-mouth] : [ctx.mid+mouth,q]
        slab(label,s,m,z,a === lo ? a : b,a === lo ? a : b,u,v)
        slab(label,m,t,z,u,v,l,r)
      } else if (ctx.fine && paths.length) {
        for (const [i,j] of gaps([a,b],paths)) slab(label,s,t,z,i,j,i === a ? l : i,j === b ? r : j)
      } else slab(label,s,t,z,a,b,l,r)
      if (base !== undefined) for (const [p,q] of gaps([a,b],row === 5 ? doors.map(e => e.cut) : [])) draw.band(label,[s,base],[s,z],p,q)
    }
    if (!start && before && !(tier === 3 && main)) for (const [a,b] of cuts) {
      for (const u of [a,b]) if (!prior.some(p => p.includes(u))) draw.fin('step_end',u,[[s,base],[t,base],[t,z],[s,z]])
      for (const [p,q] of gaps([a,b],prior)) draw.band('step_end',[s,base],[s,z],p,q)
    }
    prior = cuts
    if (!next || tier === 3 && row === 3) continue
    const n = tier === 1 ? lower.divisions : tier === 2 && !north ? balcony.vipSteps : balcony.divisions
    if (tier === 1 && corner && row > 1) fans(ctx,row,s,t,z,next.floor)
    if (behind) foldSteps(ctx,s,t,z,next.floor)
    const type = tier !== 1 ? 'step_upper_aisle' : corner || main && row < 13 ? 'gate_aisle' : 'step_lower_aisle'
    for (const path of paths) stairs(ctx,type,path,s,t,z,next.floor,n)
  }
}

function platform(ctx) {
  const { deck, draw, side, slab, bounds } = ctx
  const last = d.lower_floors.length, {back:s,floor:z} = deck.rows.get(last)
  const t = s+d.accessible_depth, paths = aisles(ctx,last)
  const deep = ctx.north ? rooms.home.lowerRear : decks[side+'_middle'].edge+d.balcony_edges[0]+rooms.hall.pierSetback+rooms.hall.outside
  const behind = bounds(t), [lo,hi] = bounds(s), [a,b] = behind
  for (const [l,r] of gaps([lo,hi],paths)) {
    slab('step_rear_platform',s,t,lower.platform,l,r,l === lo ? a : l,r === hi ? b : r)
    draw.strip('wall_low_back',[[s,z],[s,lower.wall],[s+front.thick,lower.wall],[s+front.thick,lower.platform]],l,r)
  }
  for (const span of paths) {
    stairs(ctx,'gate_lower',span,s,t,z,lower.platform,lower.steps,false)
    for (const u of span) {
      draw.fin('wall_low_back',u,[[s,z],[t,z],[t,lower.platform],[s,lower.platform]])
      draw.fin('wall_low_back',u,[[s,lower.platform],[s+front.thick,lower.platform],[s+front.thick,lower.wall],[s,lower.wall]])
    }
  }
  draw.band('wall_walk',[t,lower.platform],[t,lower.walk],a,b)
  slab('wall_walk',t,deep,lower.walk,a,b,...bounds(deep))
}

function frontWall(ctx) {
  const { side, edge:s, draw, deck, fine } = ctx
  const long = s === d.front_wall_long, half = long ? front.halfLong : front.halfShort
  const { top, bottom, thick:w, foot, recess, boxWidth, boxDepth, boxTop } = front
  const cuts = cutouts(ctx,1,[])
  for (const [a,b] of gaps([-half,half],cuts)) {
    draw.strip('wall_front',[[s,bottom],[s,top],[s+w,top],[s+w,deck.rows.get(1).floor]],a,b)
    draw.strip('wall_feet',[[s,bottom],[s+recess,bottom],[s+recess,0]],a,b)
    const n = long ? 6 : 3.5
    for (let i=-n; i<=n; i++) {
      const u = i*d.bay
      if (a < u && u < b) draw.box('wall_front',ends(u,foot[0]),[s,s+foot[1]],[0,bottom],['bottom','top'])
    }
  }
  for (const u of [-half,half]) draw.fin('wall_feet',u,[[s,0],[s+recess,0],[s+recess,bottom],[s,bottom]])
  for (const u of front.boxes[side] ?? []) {
    const [a,b] = ends(u,boxWidth), t = s+boxDepth, end = deck.rows.get(2).back
    draw.strip('wall_boxes',[[s,0],[t,0],[t,boxTop],[t+w,boxTop],[t+w,deck.rows.get(2).floor],[end,deck.rows.get(2).floor]],a,b)
    for (const k of signs) {
      const p = k < 0 ? a : b, q = p - k*w
      draw.fin('wall_boxes',p,[[s,0],[t+w,0],[t+w,boxTop],[s,top]])
      if (fine) draw.fin('wall_boxes',q,[[s,0],[t,0],[t,boxTop],[s,top]])
      draw.band('wall_boxes',[s,top],[t,boxTop],p,q)
    }
  }
}

function tunnel(ctx) {
  const { corner, draw, deck, side, fine, add } = ctx
  const mid = corner ? cornerAxis(ctx.mid) : ctx.mid
  const p = corner ? gate : players, width = corner ? mouth : players.half
  const x = corner ? gate.sum/root : players.start, y = corner ? gate.endSum/root : players.end
  const bottom = corner ? front.top : players.low, top = corner ? gate.top : players.high
  const key = corner ? 'gate_cuts' : 'gate_players', beam = corner ? 'gate_lintel' : key
  const t = deck.rows.get(13).front, z = deck.rows.get(13).floor, w = p.thick
  const [a,b] = ends(mid,2*width), back = y+gate.recess
  const path = corner ? cornerGate(deck, ctx.mid) : [[mid,x,bottom],[mid,y,top]]
  for (const k of signs) {
    const u = mid+k*width, v = u+k*w
    for (const [[axis,s,h],[next,t,z]] of pairs(path)) {
      const l = axis+k*width, r = next+k*width
      for (const off of [0,k*w]) {
        add(key,[draw.at(l+off,s,0),draw.at(r+off,t,0),draw.at(r+off,t,z),draw.at(l+off,s,h)],[s,0,t,0,t,1,s,1])
      }
      add(key,[draw.at(l,s,h),draw.at(l+k*w,s,h),draw.at(r+k*w,t,z),draw.at(r,t,z)],[l,0,l+k*w,0,r+k*w,1,r,1])
    }
    const lip = path[0][0]+k*width
    draw.band(key,[x,0],[x,bottom],lip,lip+k*w)
    draw.fin('gate_shade',u,[[y,0],[back,0],[back,p.soffit],[y,p.soffit]])
    if (!corner) {
      const s = deck.edge, wall = [[s,0],[x,0],[x,bottom],[s,p.nose]]
      for (const q of [u,v]) draw.fin(key,q,wall)
      draw.band(key,[s,0],[s,p.nose],u,v)
      draw.band(key,[s,p.nose],[x,bottom],u,v)
    }
  }
  const lip = Math.min(y,t)
  draw.strip(beam,[[back,p.soffit],[lip,p.soffit],[lip,top],[y+w,top],[y+w,z]],a,b)
  if (t > y+w) draw.band('step_cut',[y+w,z],[t,z],a,b)
  for (const u of [a,b]) draw.fin('step_cut',u,[[lip,z],[y+w,z],[y+w,top],[lip,top]])
  if (!corner) {
    const [span,h,depth] = players.inner, [l,r] = ends(mid,span)
    draw.strip('gate_inner',[[y-depth,h],[y,h],[y,p.soffit]],a,b)
    for (const strip of [[a,l],[r,b]]) draw.band('gate_inner',[y,0],[y,h],...strip)
    draw.band('gate_shade',[back,0],[back,p.soffit],a,b)
    if (fine) {
      const gap = span/4
      for (const [v,q] of [[l,-gap],[gap,r]]) draw.band('exit_door',[back-w,0],[back-w,h],v,q)
      draw.band('exit_light',[back-w,0],[back-w,h/2],-gap,gap)
      draw.box('gate_inner',ends(mid,front.thick/3),[back-2*w,back-w],[0,h])
    }
    return
  }
  const [door,h] = gate.wicket
  draw.band('gate_doors',[back,0],[back,p.soffit],a,b)
  if (!fine) return
  const [at,size] = gate.grate, m = x+at
  draw.band(side === 'sw' ? 'gate_gutter' : 'gate_other_grates',[m-size/2,0.012],[m+size/2,0.012],a,b)
  for (const k of signs) {
    const v = m+k*size/2
    draw.band('step_brass',[v,0.012],[v+k*steps.inset,0.012],a,b)
  }
  draw.band('gate_shade',[back-w,0],[back-w,p.soffit],...ends(mid,steps.nosing))
  const u = side === 'ne' || side === 'nw' ? b-door : a+door
  draw.band('exit_door',[back-w,0],[back-w,h],...ends(u,door))
  draw.fin('exit_door',a+w,[[y+w,0],[y+w+door,0],[y+w+door,h],[y+w,h]])
}

function balconyEdge(ctx) {
  const { deck, draw, north, tier, bounds, slab } = ctx
  const vip = tier === 2, first = deck.rows.get(vip && north ? 25 : 1), last = deck.rows.get(vip && north ? 33 : 3)
  const s = vip && north ? deck.edge+d.north_middle_wall_start : first.front, t = last.back
  const key = north ? vip ? 'wall_home_mid' : 'wall_home_top' : vip ? 'wall_vip' : 'wall_upper'
  const top = north ? vip ? home.middle : home.upper : vip ? balcony.vip : balcony.upper
  const bottom = (north ? home : balcony).underside[tier-2], w = front.thick
  const paths = north && vip ? aisles(ctx,25).map(([a,b]) => ends((a+b)/2,home.linkWidth)) : []
  for (const [a,b] of gaps(bounds(s),paths)) {
    draw.strip(key,[[s,bottom],[s,top],[s+w,top],[s+w,first.floor]],a,b)
    if (paths.length) draw.band(key,[s+w,first.floor],[first.front,first.floor],a,b)
  }
  if (!vip || !north) slab(key,s,t,bottom,...bounds(s),...bounds(t))
  if (vip && !north) draw.band(key,[t,last.floor],[t,balcony.vipBack],...bounds(t))
  if (north && vip) paths.sort((p,q) => p[0]-q[0]).forEach((span,i) => homeFlight(ctx,span,first,homeTurn(i)))
}

export const homeTurn = i => i%2 ? -1 : 1

function homeFlight(ctx, [a,b], first, k) {
  const { draw, fine } = ctx
  const [s,t] = home.link, [p,far] = k > 0 ? [b,a] : [a,b], end = p + k*home.linkRun
  const base = lower.walk, top = first.floor, n = fine ? home.linkSteps : 1
  draw.strip('step_home_link',[[s,base],[s,top],[first.front,top]],a,b)
  draw.strip('step_home_link',[[t,base],[t,top]],a,b)
  draw.fin('step_home_link',far,[[s,base],[t,base],[t,top],[s,top]])
  for (let i=0; i<n; i++) {
    const u = mix(end,p,i/n), v = mix(end,p,(i+1)/n)
    const z = mix(base,top,i/n), h = mix(base,top,(i+1)/n)
    draw.fin('gate_home_lower',u,[[s,z],[t,z],[t,h],[s,h]])
    draw.band('gate_home_lower',[s,h],[t,h],u,v)
  }
  for (const x of [s,t]) {
    const high = (top-base)/home.linkSteps
    ctx.add('step_home_link',[draw.at(end,x,base),draw.at(p,x,base),draw.at(p,x,top),draw.at(end,x,base+high)])
  }
}

function opening(ctx, door, { walk, floor: landing, wall: start, high }) {
  const { deck, draw, slab, add, north, side, fine } = ctx
  const { name, a, b, s, end, u, daylight, cut:[l,r] } = door
  const head = north ? exits.northHead : exits.head, top = north ? exits.northTop : exits.top
  const w = exits.jamb, back = s+exits.depth, row = deck.rows.get(4), t = row.front, beam = t+exits.lintel
  const rise = mix(high,top,(t-s)/(beam-s))
  const left = a+w, right = b-w, first = deck.rows.get(5).floor, low = first-front.thick
  draw.band(name,[back,walk],[back,low],left,right)
  draw.band(name,[start,walk],[back,walk],a,b)
  draw.strip(name,[[beam,head],[end,head],[end,low],[back,low]],left,right)
  for (const v of [left,right]) {
    draw.fin(name,v,[[beam,walk],[end,walk],[end,head],[beam,head]])
    draw.fin(name,v,[[end,walk],[back,walk],[back,low],[end,low]])
  }
  if (!daylight && exits.closed.includes(side)) {
    draw.band('exit_door',[back-w,walk],[back-w,low],left,right)
    if (fine) draw.band('gate_shade',[back-2*w,walk],[back-2*w,low],...ends(u,steps.nosing))
  } else if (daylight) {
    const width = (right-left)*Math.abs(daylight)
    const start = daylight > 0 ? right-width : left
    draw.band('exit_light',[back-w,walk],[back-w,low],start,start+width)
  }
  for (const [v,p,q] of [[a,left,l],[b,right,r]]) {
    draw.band('gate_frame',[s,walk],[s,high],v,p)
    if (s > start) draw.fin('gate_frame',v,[[start,walk],[s,walk],[s,high],[start,high]])
    add('gate_frame',[draw.at(v,s,walk),draw.at(q,t,walk),draw.at(q,t,rise),draw.at(v,s,high)])
    draw.fin('gate_frame',q,[[t,walk],[beam,walk],[beam,top],[t,rise]])
    draw.fin('gate_frame',q,[[beam,walk],[end,walk],[end,top],[beam,top]])
    draw.fin('gate_frame',p,[[s,walk],[beam,walk],[beam,top],[s,high]])
    add('gate_frame',[draw.at(v,s,high),draw.at(p,s,high),draw.at(p,t,rise),draw.at(q,t,rise)])
    draw.band('gate_frame',[t,rise],[beam,top],p,q)
    if (q !== v) slab('step_exit',s,t,landing,Math.min(v,q),Math.max(v,q),q,q)
  }
  draw.band('gate_frame',[beam,head],[beam,top],left,right)
  draw.band('gate_frame',[beam,top],[end,top],l,r)
  draw.band('step_exit',[end,top],[end,first],l,r)
}

export function crossBlocks({ side, corner, mid, north }, paths, [lo, hi]) {
  const door = u => exits.north.toSorted((a,b) => Math.abs(a-u)-Math.abs(b-u))[0]
  const turn = u => {
    if (corner) return [Math.sign(mid-u)]
    if (north) return [Math.sign(door(u)-u)]
    return (cross.both[side] ?? []).some(v => Math.abs(Math.abs(u)-v) < 0.1) ? signs : [-Math.sign(u)]
  }
  const { end, down, both, fold } = cross.flat, half = d.aisle/2
  const extra = side === 'main' ? signs.flatMap(k => cross.press.aisles.map(u => ends(k*u,d.aisle))) : []
  const deck = side === 'main' ? signs.map(k => {
    const [near,far] = cross.press.flat, flat = k < 0 ? [-far,-near] : [near,far]
    return { open: flat, dirs: [-k], flat, top: cross.press.top, steps: cross.press.steps }
  }) : []
  return [
    ...deck,
    ...[...paths,...extra].map(([a,b]) => {
      const u = (a+b)/2, dirs = turn(u), reach = k => dirs.length > 1 ? both : dirs[0] === k ? down : end
      return { open: [a,b], dirs, flat: [u-reach(-1),u+reach(1)] }
    }),
    { open: [lo,lo+half], dirs: [1], flat: [lo,lo+fold], fold: 0 },
    { open: [hi-half,hi], dirs: [-1], flat: [hi-fold,hi], fold: 1 }
  ]
}

export function crossLevels({ deck, north }) {
  const row = deck.rows.get(4), [walk,high,steps] = north ? [cross.northWalk,cross.northWall,cross.northSteps] : [cross.walk,cross.wall,cross.steps]
  return { walk, high, steps, floor: row.floor, end: row.front, wall: row.front-cross.back, face: row.front-cross.face }
}

function crossStair({ add, draw, slab, bounds, fine }, { dirs, flat: [a,b], fold, top, steps: n }, { walk, wall, face }) {
  const key = 'wall_stair', inner = face+cross.cheek, rear = bounds(wall)
  slab(key,face,wall,top,a,b,fold === 0 ? rear[0] : a,fold === 1 ? rear[1] : b)
  draw.band(key,[face,walk],[face,top],a,b)
  for (const [i,u] of [a,b].entries()) {
    if (fold === i) {
      add(key,[draw.at(u,face,walk),draw.at(rear[i],wall,walk),draw.at(rear[i],wall,top),draw.at(u,face,top)])
    } else if (!dirs.includes(signs[i])) draw.fin(key,u,[[face,walk],[wall,walk],[wall,top],[face,top]])
  }
  for (const k of dirs) {
    const from = k < 0 ? a : b, to = from+k*n*cross.tread
    const slope = (key,s,t) => add(key,[draw.at(from,s,top),draw.at(from,t,top),draw.at(to,t,walk),draw.at(to,s,walk)])
    const side = s => add(key,[draw.at(from,s,walk),draw.at(to,s,walk),draw.at(to,s,walk),draw.at(from,s,top)])
    side(face)
    slope(key,face,inner)
    if (!fine) { slope('gate_steps',inner,wall); continue }
    side(inner)
    for (let i=0; i<n; i++) {
      const [u,v] = [i,i+1].map(j => mix(from,to,j/n)), [z,h] = [i,i+1].map(j => mix(top,walk,j/n)), lip = z+steps.lipLift
      draw.fin('gate_steps',u,[[inner,h],[wall,h],[wall,z],[inner,z]])
      if (i < n-1) draw.band('gate_steps',[inner,h],[wall,h],u,v)
      draw.band('step_nosing',[inner+steps.inset,lip],[wall-steps.inset,lip],u-k*steps.nosing,u)
    }
  }
}

function crossWalk(ctx, doors) {
  const { deck, draw, slab, side, north, bounds } = ctx, levels = crossLevels(ctx)
  const { walk, high, floor, end, wall } = levels
  const third = deck.rows.get(3), first = third.back, key = north ? 'step_home_cross' : 'step_cross'
  draw.band(key,[first,third.floor],[first,walk],...bounds(first))
  slab(key,first,wall,walk,...bounds(first),...bounds(wall))
  for (const span of aisles(ctx,3)) stairs(ctx,'step_upper_aisle',span,third.front,first,third.floor,walk,lower.steps)

  const openings = doors.map(({a,b}) => [a,b]), paths = aisles(ctx,6)
  if (side === 'main') openings.push(ends(0,2*rooms.press.half))
  const [lo,hi] = bounds(wall), [a,b] = bounds(end), t = wall+front.thick
  for (const [l,r] of gaps([lo,hi],openings)) slab('step_exit',wall,end,floor,l,r,l === lo ? a : l,r === hi ? b : r)
  for (const [l,r] of gaps([lo,hi],[...openings,...crossBlocks(ctx,paths,[lo,hi]).map(b => b.open)])) {
    draw.strip('wall_cross',[[wall,walk],[wall,high],[t,high],[t,floor]],l,r)
    for (const u of [l,r]) draw.fin('wall_cross',u,[[wall,floor],[t,floor],[t,high],[wall,high]])
  }
  for (const block of crossBlocks(ctx,paths,bounds(levels.face))) crossStair(ctx,{ top: floor, steps: levels.steps, ...block },levels)
  for (const door of doors) opening(ctx,door,levels)
}

function foldSteps({ add, bounds, draw, slab, fine }, s, t, z, high) {
  const key = 'step_upper_aisle', n = balcony.divisions, width = d.aisle/2
  for (const [i,k] of signs.entries()) {
    const outer = x => bounds(x)[i], span = (u,x) => k < 0 ? [outer(x),u] : [u,outer(x)]
    if (!fine) {
      const [a,b] = [s,t].map(x => outer(x)-k*width)
      add(key,[draw.at(a,s,z),draw.at(outer(s),s,z),draw.at(outer(t),t,high),draw.at(b,t,high)])
      continue
    }
    for (let j=0; j<n; j++) {
      const x = mix(s,t,j/n), y = mix(s,t,(j+1)/n), h = mix(z,high,j/n), u = outer(x)-k*width, lip = h+steps.lipLift
      if (j) {
        draw.band(key,[x,mix(z,high,(j-1)/n)],[x,h],...span(u,x))
        slab(key,x,y,h,...span(u,x),...span(u,y))
        draw.fin('step_end',u,[[x,z],[y,z],[y,h],[x,h]])
      }
      const [a,b] = span(u,x)
      draw.band('step_nosing',[x,lip],[x+steps.nosing,lip],a+steps.inset,b-steps.inset)
    }
  }
}

function rearWall(ctx) {
  const { side, corner, deck, mid, bounds, slab, draw } = ctx
  const rows = [...deck.rows], [last, {back:t,floor:z}] = rows.at(-1)
  const top = d.upper_wall_top + d.pitch_offset, [a,b] = bounds(t)
  const rear = corner ? roof.rear.sum/root : t
  const half = corner ? (rearOf(decks.back_upper)+rearOf(decks.south_upper))/root-rear : roof.rear.sum-t
  const screen = roof.boards[side]
  const cut = side === 'main' ? [ends(0,2*rooms.press.slopeEnd)] : cutouts(ctx,last,[])
  if (corner) slab('step_last',t,rear,z,a,b,mid-half,mid+half)
  else {
    const s = rows.at(-1)[1].front, foot = rows.at(-2)[1].floor, start = bounds(s)
    for (const [i,u] of [a,b].entries()) {
      ctx.add('step_end',[draw.at(start[i],s,foot),draw.at(u,t,foot),draw.at(u,t,z),draw.at(start[i],s,z)])
    }
  }
  for (const [l,r] of gaps(ends(mid,half*2),cut)) {
    draw.band('step_last',[rear,z],[rear,z+front.thick],l,r)
    draw.band('wall_rear',[rear,z+front.thick],[rear,top],l,r)
  }
  if (screen) {
    const [l,r] = cut[0], stop = deck.rows.get(roof.boards.ledge)
    const height = screen.z[0] - screen.apron - roof.boards.base
    draw.strip('step_end',[[stop.back,stop.floor],[stop.back,height],[rear,height]],l,r)
    for (const [row,{front:s,back,floor}] of rows) if (row > roof.boards.ledge) {
      const end = row === last ? rear : back, foot = row === roof.boards.ledge+1 ? floor : stop.floor, head = Math.max(floor,height)
      for (const u of [l,r]) draw.fin('step_end',u,[[s,foot],[end,foot],[end,head],[s,head]])
    }
    draw.band('wall_rear',[rear,height],[rear,top],l,r)
  }
  for (const [row,line] of rows) for (const cut of posts(ctx,row)) {
    draw.box('wall_rear_brace',cut,[line.front,line.back],[line.floor,line.floor+front.thick],['bottom'])
  }
}

function northReturns(ctx) {
  const { add, draw, bounds, slab, deck, tier } = ctx
  const side = (s,t,z,high,end = high) => {
    for (const k of [0,1]) {
      const a = bounds(s)[k], b = bounds(t)[k]
      const face = (v,w) => add('wall_home_return',[draw.at(v,s,z),draw.at(w,t,z),draw.at(w,t,end),draw.at(v,s,high)],[s,0,t,0,t,1,s,1])
      face(a,b)
      if (end !== high) {
        const inset = signs[k]*front.thick
        face(a-inset,b-inset)
        add('wall_home_return',[draw.at(a,s,high),draw.at(b,t,end),draw.at(b-inset,t,end),draw.at(a-inset,s,high)],[s,0,t,0,t,1,s,1])
        draw.band('wall_home_return',[s,z],[s,high],a-inset,a)
      }
    }
  }
  const start = decks.south_middle.rows.get(1).front, upper = decks.north_upper.rows.get(1).front
  const [under,high] = home.underside
  if (tier === 2) {
    const rear = rooms.home.rear, last = [...deck.rows.values()].at(-1)
    const base = deck.edge+d.north_middle_wall_start, third = decks.north_upper.rows.get(3).back
    const end = third + Math.max(0,home.half-bounds(third)[1])/(root-1)
    side(start,upper,balcony.underside[0],balcony.vip,balcony.vipBack)
    side(upper,base,balcony.underside[0],high)
    side(base,rear,under,high)
    side(rear,rooms.home.lowerRear,lower.walk,last.floor)
    for (const k of signs) {
      const span = s => k < 0 ? [bounds(s)[0],-home.half] : [home.half,bounds(s)[1]]
      slab('wall_home_return',last.back,rear,last.floor,...span(last.back),...span(rear))
      slab('wall_home_return',end,rear,high,...span(end),...span(rear))
      draw.band('wall_home_return',[rear,last.floor],[rear,high],...span(rear))
    }
    return
  }
  const other = decks.south_upper, end = [...deck.rows.values()].at(-1).back
  side(start,upper,balcony.underside[1],balcony.upper,home.upper)
  const breaks = new Set([upper,end])
  const wall = deck => deck.rows.get(4).front-cross.back
  for (const d of [deck,other]) {
    breaks.add(wall(d))
    for (const {front,back} of d.rows.values()) { breaks.add(front); breaks.add(back) }
  }
  const profile = (deck,x,walk) => [...deck.rows.values()].find(r => x >= r.front && x < r.back)?.floor ?? (x >= wall(deck) ? deck.rows.get(4).floor : walk)
  for (const [s,t] of pairs([...breaks].sort((a,b) => a-b))) {
    if (s < upper || t > end || t-s < 0.001) continue
    side(s,t,Math.max(high,profile(other,s,cross.walk)),profile(deck,s,cross.northWalk))
  }
}

export function build(add, fine) {
  for (const deck of Object.values(decks)) {
    const ctx = section(deck,add,fine), doors = deck.tier === 3 ? exitSpans(ctx) : []
    terraces(ctx,doors)
    if (deck.tier === 1) {
      platform(ctx)
      if (!ctx.corner) frontWall(ctx)
      if (ctx.corner || ctx.side === 'main') tunnel(ctx)
    } else {
      balconyEdge(ctx)
      if (ctx.north) northReturns(ctx)
      if (deck.tier === 3) { crossWalk(ctx,doors); rearWall(ctx) }
    }
  }
}

