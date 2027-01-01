import { d, stadium } from './geometry.js'
import { mix, pairs, point } from './pen.js'
import { clear, galleries, hoardings, light, modules, tables } from './rooms.js'
import { EXTRA } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { posts, rail } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const { rooms, stands, rails } = stadium.shell
const { players, balcony } = stands
const { lounge, hall, press, desk, bench, platforms, led, boards, ground } = rooms
const SKY = 70, INSIDE = 71, PASSAGE = 72, FRAME = 73, LED = 74, PANEL = 75, LEAVES = 76, BUILDING = 77
const BENCH = 78, DUGOUT = 79, MAT = 80, PRESS = 81, BLIND = 82
const BOARD = 83, HOOD = 84, PIER = 85
const concrete = [albedo(0x92918b, .73), PIER]
const glazing = (players.benchEnd - players.half - 2*bench.edge)/bench.divisions
const f = v => v.toFixed(4)
export const looks = {
  ...Object.fromEntries(Object.entries(light).map(([name, colour]) => [name, [albedo(colour, 0.8), KIND.concrete]])),
  ...Object.fromEntries(clear.map(name => [name, [albedo(light[name], 0.65), EXTRA.pane]])),
  gate_team: [albedo(light.gate_team,.8), DUGOUT], gate_frost: [albedo(light.gate_frost,.82), DUGOUT],
  gate_bench_floor: [albedo(light.gate_bench_floor,.8), MAT],
  room_press: [albedo(light.room_press,.76), PRESS], room_broadcast: [albedo(light.room_broadcast,.76), PRESS],
  room_press_deck: [albedo(light.room_press_deck,.76), PRESS], room_blinds: [albedo(light.room_blinds,.7), BLIND],
  room_hood: [albedo(light.room_hood,.8), HOOD],
  ...Object.fromEntries(hoardings.map(({face}) => [face, [albedo(light[face],.8), BOARD]])),
  side_led: [0x1b46ce, LED], side_led_panel: [0x142858, PANEL], side_led_case: [0x161c25, PANEL],
  side_board_back: [0x61686b, PANEL], side_board_frame: [0x989c9d, FRAME], side_technical: [albedo(0xecece4), KIND.plain],
  far_trees: [0x778e72, LEAVES], far_buildings: [0xadb5bb, BUILDING],
  room_piers: concrete, room_corners: concrete, room_reveal: concrete,
  room_vip_inside: [0x76624d, INSIDE], room_vip_divider: [0x88837e, PASSAGE], room_frame: [0xa9acad, FRAME],
  room_recess: [0x494b50, PASSAGE], room_home_shadow: [0x242833, PASSAGE], room_vip_open: [0x292d34, PASSAGE],
  room_soffit: [0x808281, PASSAGE], far_sky: [0x101317, SKY]
}

// 横長の灯具から、通路の天井・奥壁・柱へ届く光。メインとバックは鏡像。
function stripLight(row, axis) {
  const [first, next] = row, [x,y,z] = first.at, start = first.at[axis], pitch = next.at[axis]-start
  const point = axis ? 'p.yxz' : 'vec3(p.x,-abs(p.y),p.z)'
  return `hallLight(${point} - vec3(${f(start)},${f(axis ? x : y)},${f(z)}), ${f(pitch)}, ${f(row.length-1)}, ${f(first.length/2)})`
}
const side = rails.lights.filter(s=>s.axis[0] > 0)
const end = rails.lights.filter(s=>!s.axis[0])
export const head = `
float hallLight(vec3 q, float pitch, float count, float halfWidth) {
  float i = clamp(floor(q.x / pitch + .5),0.,count);
  q.x = max(0.,abs(q.x - pitch * i) - halfWidth);
  return 1. / (1. + dot(q,q) * 1.7);
}
float hallGlow(vec3 p) {
  if (p.z > ${balcony.vip}) return ${stripLight(end.filter(s=>s.at[2]>balcony.vip),1)};
  return max(${stripLight(side,0)}, ${stripLight(end.filter(s=>s.at[2]<balcony.vip),1)});
}`
export const kinds = `if (kind == ${SKY}) {
  sunny = 0.; shade = .1; add = uLow * (.36 + .3 * noise(vec2(u.x * .24, u.y))) * smoothstep(0., .65, u.y + .32);
} else if (kind == ${INSIDE}) {
  float bay = u.x / ${f(d.bay)} + (abs(n.x) > .9 ? .5 : 0.);
  float lamps = fract((fract(bay) - ${f(hall.pier/2/d.bay)}) * ${f(lounge.lamps*d.bay/(d.bay-hall.pier))}) - .5;
  float lightRoom = .21 + hash(vec2(floor(bay),sign(vP.y))) * .58;
  sunny = 0.; shade = .18; c *= .84 + .18 * noise(vec2(u.x * 3., u.y));
  float wash = smoothstep(.12,.99,u.y) * (1. - .74 * smoothstep(.02,.52,abs(lamps)));
  add = lightRoom * vec3(.15,.084,.042) * (.09 + .16 * uIndoor + .76 * uFlood) * (.12 + wash);
} else if (kind == ${PASSAGE} || kind == ${PIER}) {
  float glass = smoothstep(${f(d.front_wall_short)},${f(d.front_wall_short + d.balcony_edges[0])},-vP.x);
  float lamp = hallGlow(vP);
  sunny = .08; shade = .32;
  c *= .83 + .28 * fbm(vec2(u.x, vP.z));
  if (kind == ${PIER}) {
    sunny = .6; shade = .87;
    float front = max(0.,dot(n.xy,inward(vP.xy)));
    c *= .59 + .41 * smoothstep(.0,.16,min(u.y,1.-u.y));
    float sky = uSunCol.r > 0. ? 1. : .24;
    add = c * (sky * uSky * (.073 + .24 * glass) + .053 * uFlood) * (.5 + .68 * front);
  } else if (abs(n.z) < .1) {
    float light = uSunCol.r > 0. ? smoothstep(.38,.75,uSun.z) : .38;
    add = c * (uSky * (.03 + .21 * glass) * (.23 + light) + .16 * uFlood);
  }
  if (n.z < -.85) {
    float setback = tiers(vP.xy) - ${f(d.balcony_edges[0])};
    shade *= 1. - .69 * smoothstep(.05,${f(hall.pierSetback)},setback);
  }
  if (n.z < -.5 && kind == ${PASSAGE}) {
    float edge = .45 + .55 * smoothstep(.02, .5, min(u.y, 1. - u.y));
    add += c * vec3(.12,.071,.04) * (.3 + .7 * edge) * (.6 + .4 * uIndoor);
  }
  add += c * vec3(.47,.37,.22) * lamp;
  if (kind == ${PASSAGE}) under *= 1. - .5 * twilight();
} else if (kind == ${LED}) {
  float panel = (vP.y - (${f(led.span[0])})) / ${f((led.span[1]-led.span[0])/led.count)};
  float seam = band(fract(panel+.5)-.5,.013), edge = smoothstep(.0,.08,min(u.y,1.-u.y));
  float angle = abs(dot(n,normalize(uEye-vP)));
  if (uSign > .5) {
    float section = panel * ${f(6 / led.count)};
    vec3 screen = mix(vec3(.012,.052,.29), vec3(.033,.19,.6), smoothstep(.1,.9,u.y));
    c = lettering(screen, vec2(section, u.y), ${f((led.span[1]-led.span[0]) / (6 * (led.height - led.rim * 2)))}, 8. + mod(floor(section) * 3., 8.));
    c *= 1. - .22 * band(fract(u.y * 98.) - .5, .16) * (1. - smoothstep(.003, .012, fwidth(u.y)));
  }
  c *= (1. - seam*.6) * (.93 + .07*hash(vec2(floor(panel),0.))) * (.72 + .28*edge);
  add = c * (.65 + .32 * angle);
} else if (kind == ${BOARD}) {
  float fold = fbm(vec2(u.x*1.8,u.y*.7));
  float lip = smoothstep(.0,.13,min(u.y,1.-u.y));
  if (uSign > .5) {
    const float centres[${hoardings.length}] = float[${hoardings.length}](${boards.centres.map(f).join(', ')});
    int slot = 0;
    for (int i = 1; i < ${hoardings.length}; i++) if (u.x > .5 * (centres[i] + centres[i-1])) slot = i;
    float width = slot == ${Math.floor(hoardings.length / 2)} ? ${f(2*boards.width)} : ${f(boards.width)};
    c = lettering(c, vec2(.5 + (u.x - centres[slot]) / width, u.y), width / ${f(boards.height)}, 8. + mod(float(slot)*3. + 1., 8.));
  }
  c *= (.84 + .25 * fold) * (.68 + .32 * lip);
  add = c * (.09 + .16 * u.y) * (1. - .68 * min(1.,uFlood));
} else if (kind == ${PANEL}) {
  c *= .73 + .23*fbm(vec2(u.x*1.3, u.y*6.)) + .09*band(u.y-.93,.04); sunny = .17;
  under *= 1. + 2. * smoothstep(.95,1.2,uFlood) + 2. * overcast();
} else if (kind == ${LEAVES}) {
  c *= .49 + .9*fbm(vec2(u.x*.8, vP.z*1.75)); add = uLow * .16;
} else if (kind == ${BUILDING}) {
  c *= .9 - .39 * band(fract(vP.z/2.7)-.5,.36) * band(fract(u.x/2.)-.5,.76); add = uLow*.28;
} else if (kind == ${FRAME}) {
  sunny = .15; shade = .75; add = .32 * gloss(vP,n,normalize(uEye-vP));
  if (vP.z < ${players.low+bench.bar} && vP.y < -${f(d.front_wall_long-.1)}) add += c * .18;
} else if (kind == ${BENCH}) {
  float bevel = 1. - abs(dot(n,normalize(uEye-vP)));
  shade = .55 + .38 * smoothstep(.32,1.1,vP.z); sunny = .06;
  float pad = (1. - smoothstep(.25,.73,abs(u.x))) * smoothstep(.04,.31,u.y);
  c *= (.65 + .53 * pad) * (1. - .78 * smoothstep(.6,1.,u.y));
  add = c * (.22 + .42 * max(0.,n.z)) + vec3(.032,.04,.058) * bevel * bevel;
} else if (kind == ${DUGOUT}) {
  sunny = .2;
  shade = .55 + .3 * smoothstep(.2,${players.low},vP.z);
  if (n.z > .9) add = vec3(.15,.23,.22) * (.8 + .2 * u.y);
  else if (n.y > .9) {
    float panel = fract((abs(vP.x)-${f(players.half+bench.edge)})/${f(glazing)} + .5) - .5;
    c *= .55 + .29 * smoothstep(.12,${players.low},vP.z) - .12 * band(panel,.025);
    float reach = 1. - smoothstep(${f(players.benchEnd-bench.edge-.8)},${f(players.benchEnd-bench.edge)},abs(vP.x));
    add = vec3(.045,.067,.059) * (.38 + .62 * reach) * smoothstep(.2,${players.low},vP.z);
  }
} else if (kind == ${MAT}) {
  float wall = abs(abs(vP.x) - ${players.half});
  float end = abs(vP.x) < ${players.half} ? ${players.end} : ${bench.end};
  shade = .38 + .57 * smoothstep(0.,1.,min(wall,end + vP.y)); sunny = .04;
  c *= .78 + .36 * fbm(vP.xy*4.);
} else if (kind == ${EXTRA.pane} && vP.z < ${players.low}) {
  // 選手ベンチの前端から奥へ傾いた緑の透明板と銀の押さえ。
  vec3 v = normalize(uEye - vP), r = reflect(-v,n);
  float grazing = pow(1. - clamp(dot(v,n),0.,1.), 3.);
  float joint = fract((abs(vP.x)-${f(players.half+bench.edge)})/${f(glazing)}+.5)-.5;
  opacity = .31 + .34 * grazing;
  add = mix(vec3(.13,.23,.16),uLow*.48,smoothstep(-.3,.5,r.z)) * (.46 + .74 * grazing);
  c *= 1. - .55 * band(joint, ${f(2*bench.bar/glazing)});
} else if (kind == ${PRESS}) {
  float line = band(fract(u.x / ${f(press.boxHalf*2/press.cells)} + .5) - .5, .008);
  c *= (.86 + .25 * fbm(vec2(u.x*1.4,vP.z*2.3))) * (1. - .42 * line);
  if (n.z < -.5) shade = .27;
  else add = c * (.057 + .11 * max(n.z,0.));
  under *= 1. + .5 * twilight();
} else if (kind == ${BLIND}) {
  float h = vP.z / ${f(hall.frame)};
  float slat = 1. - smoothstep(.08,.85,fract(h));
  c *= mix(.52 + .8 * slat, .91, smoothstep(.27,.89,fwidth(h)));
  add = c * (.06 + .05 * uIndoor) * (1. - .63 * u.y);
} else if (kind == ${HOOD}) {
  float joint = band(fract(u.x / ${f(press.boxHalf*2/press.cells)}+.5)-.5,.014);
  c *= (.72 + .35 * u.y) * (1. - .48 * joint);
  if (n.z < -.5) shade = .28;
  else add = c * (.036 + .4 * uFlood);
} else if (kind == ${EXTRA.pane} && abs(n.z) < .1 && vP.z < ${press.z[2]+hall.frame}) {
  // 向かいのスタンドの高さと窓を見る角度で、ガラスの反射と室内の見え方を変える。
  vec3 view = normalize(uEye-vP), r = reflect(-view,n);
  float grazing = pow(1. - clamp(dot(view,n),0.,1.),3.);
  float h = vP.z - r.z * 2. * dot(n.xy,vP.xy) / max(dot(n,r),.2);
  float strip = band(h - ${balcony.vip},1.2) + band(h - ${balcony.upper},1.2);
  vec3 facing = mix(vec3(.07,.105,.058),vec3(.035,.055,.1),smoothstep(-4.,1.,h));
  float sky = smoothstep(${f(d.upper_wall_top)},${f(d.upper_wall_top+4)},h);
  opacity = .28 + .49 * grazing;
  sunny = .1; shade = .29;
  add = mix(facing + .12 * strip, uLow * .72, sky) * (.4 + 2.4 * grazing) * (1. - .6 * min(1.,uFlood));
  under *= 1. - .5 * max(lowSun(), twilight());
  if (vP.z < ${balcony.vip}) under *= 1. - .5 * overcast();
}`

const signs = [-1, 1]
export const pieces = {
  gate_bench_seats, gate_canopy_frame, side_board_trim, side_board_legs, side_led_legs, side_cable, side_grates, side_deck_a, side_deck_b,
  seat_desk_parts({ mesh }) {
    for (const { a, b, s, z, size: [h, depth, thick, inset], count } of tables) {
      const y = -(s + inset + depth/2), top = z+h-thick, [w,height] = desk.partition
      const line = [[a,y,z],[b,y,z]]
      posts(mesh, line, desk.spacing, [0,h-thick], desk.leg, 0x26272b, desk.inset)
      mesh.beam([a,y+depth/2-w,top-desk.apron/2], [b,y+depth/2-w,top-desk.apron/2], w, 0x35353a, KIND.plain, desk.apron)
      for (const x of [a+w/2,b-w/2]) {
        mesh.box([x,y,top-height/2],[w/2,0,0],[0,depth/2,0],[0,0,height/2],0x35353a)
      }
      for (let j=1; j<count; j++) {
        const x = mix(a,b,j/count)
        mesh.beam([x,y-depth/2,z+h],[x,y+depth/2,z+h],thick/7,0x141619)
      }
    }
  },
  room_press_rail({ mesh }) {
    const [height, width, spacing] = press.rail, y = -press.deckFront - press.wall/2, z = press.z[0]
    const edge = d.bay - press.opening, line = [[-edge,y,z],[edge,y,z]], steel = 0xa6acb1
    rail(mesh,line,height,width,steel)
    posts(mesh,line,spacing,[press.deckWall,height],width,steel)
    for (const k of signs) {
      const start = k * d.bay, end = start - k * press.opening, bottom = stands.exits.top
      const path = [[end,y,z], [start,y,bottom]]
      rail(mesh,path,height,width,steel)
      posts(mesh,path,spacing,[0,height],width,steel)
    }
  },
  room_vip_lamps({ mesh }) {
    for (const { deck, bays, s } of galleries) for (const { a, b, open } of bays) {
      if (open) continue
      const [w, h] = lounge.lightSize
      const pos = (x, y) => point(deck, x, s + y, stands.balcony.underside[1] - hall.frame)
      for (let j = 0; j < lounge.lamps; j++) {
        const u = mix(a,b,(j + 0.5) / lounge.lamps), v = lounge.depth / 2
        mesh.quad(pos(u-w/2,v),pos(u+w/2,v),pos(u+w/2,v+h),pos(u-w/2,v+h),0xffefcc,EXTRA.lit,[2,0,2,0,2,1,2,1])
      }
    }
  },
  room_vip_handles({ mesh }) {
    for (const { deck, bays, s } of galleries) for (const { a, b, open } of bays) {
      if (open) continue
      for (const k of signs) {
        const x = (a+b)/2 + k * lounge.mullion * 2, z = stands.balcony.vipBack + (stands.balcony.underside[1] - stands.balcony.vipBack) / 2
        const at = (y, h) => point(deck, x, s + lounge.glassOffset - y, z + h)
        const half = lounge.handle / 2
        mesh.beam(at(lounge.rail,-half), at(lounge.rail,half), lounge.mullion / 2, 0xbfc1c0, KIND.steel)
        for (const e of signs) mesh.beam(at(0,e*half),at(lounge.rail,e*half),lounge.mullion/2,0x959999)
      }
    }
  }
}

function gate_bench_seats({ mesh }) {
  const { seatWidth:w, seatBase:h, seatDepth:l, seatHeight:high, seatPitch:pitch, bar } = bench
  const blue = 0x2f5899, edge = 0x101d34, cushion = 0x234881
  const cover = [[-1,0],[-.86,.77],[-.68,.16],[0,.48],[.68,.16],[.86,.77],[1,0]]
  for (const k of signs) for (const [j,[n,back,step]] of bench.rows.entries()) for (let i=0; i<n; i++) {
    const x = k * (bench.first + (i+j/2)*pitch), y = -back
    const at = (a,b,c) => [x+a,y+b,step+c]
    const seat = (width,depth,z) => [[-width,depth,z],[width,depth,z]]
    const profile = [seat(w/2,-l/2,h),seat(w/2,-l*.61,high*.8),seat(w*.34,-l*.65,high),seat(w*.34,-l*.82,high),seat(w/2,-l*.76,h)]
    // 青い背と両脇の盛り上がり。肩から上は外縁に合わせて幅を絞る。
    const face = (j,[x,y]) => {
      const [half,depth,z] = profile[j][1]
      return at(x*half,depth + bar*y*(j===2 ? 0 : 1),z)
    }
    const t = j => (profile[j][0][2]-h)/(high-h)
    for (let f=1; f<=2; f++) {
      const low = t(f-1), top = t(f)
      for (const [a,b] of pairs(cover)) {
        const tint = Math.abs(a[0]+b[0]) < 1 ? blue : edge
        mesh.quad(face(f-1,a),face(f-1,b),face(f,b),face(f,a),tint,BENCH,[a[0],low,b[0],low,b[0],top,a[0],top])
      }
    }
    for (let f=3; f<profile.length; f++) {
      const [a,b] = profile[f-1], [c,d] = profile[f]
      mesh.quad(at(...a),at(...b),at(...d),at(...c),edge)
    }
    for (const e of [0,1]) {
      const p = profile.map(line=>at(...line[e]))
      mesh.quad(p[0],p[1],p[3],p[4],edge)
      mesh.quad(p[1],p[2],p[3],p[3],edge)
      const u = (e-0.5)*(w-bar)
      mesh.beam(at(u,-l*.48,h+bar*4),at(u,l*.4,h+bar*4),bar,edge)
      mesh.beam(at(u,l*.34,h+bar),at(u,l*.34,h+bar*4),bar,edge)
    }
    mesh.box(at(0,0,h),[w/2,0,0],[0,l/2,0],[0,0,bar],cushion)
    mesh.box([x,y,(h+step)/2],[w*.28,0,0],[0,l*.42,0],[0,0,(h+step)/2],0x191b1c)
  }
}

function gate_canopy_frame({ mesh }) {
  const { half, benchEnd, low } = stands.players, y = d.front_wall_long, { divisions, edge, frontHeight, bar, end } = bench
  for (const k of signs) {
    const a = k*(half+edge), b = k*(benchEnd-edge), silver = 0xc4c9c6
    for (let i=0; i<=divisions; i++) {
      const u = mix(a,b,i/divisions)
      mesh.beam([u,-y,frontHeight],[u,-end,low],bar,silver,FRAME)
    }
    mesh.beam([a,-y,frontHeight],[b,-y,frontHeight],bar,silver,FRAME)
    mesh.beam([a,-end,low],[b,-end,low],bar,silver,FRAME)
  }
}

function side_board_trim({ mesh }) {
  const {height, bar} = boards, lip = bar/2, y = boards.y-lip, frame = 0x80888b
  for (const {range: [a,b]} of hoardings) {
    for (const z of [lip,height-lip]) mesh.beam([a,y,z],[b,y,z],bar,frame,FRAME)
    for (const x of [a+lip,b-lip]) mesh.beam([x,y,bar],[x,y,height-bar],bar,frame,FRAME)
  }
}

function side_board_legs({ mesh }) {
  const { y, thick, bar, height, foot, pitch } = boards, rear = y + thick, steel = 0x424947
  for (const {range: [a,b]} of hoardings) {
    const n = Math.round((b-a)/pitch)
    for (let i=0; i<=n; i++) {
      const x = mix(a+bar,b-bar,i/n), base = [x,rear,bar/2], end = [x,y+foot,bar/2], top = [x,rear,height-bar]
      mesh.beam(base,top,bar,steel)
      mesh.beam(base,end,bar,steel)
      mesh.beam(end,top,bar,steel)
    }
    mesh.beam([a,rear,height/2],[b,rear,height/2],bar,steel)
  }
}

function side_led_legs({ mesh }) {
  const x = ground.apronX, { rim:r, thick, leg, height, panel:[bottom,top] } = led
  for (const k of signs) for (const [a,b] of modules) {
    const foot = k*(x+leg), y = a+r/2, rear = k*(x+thick), base = [foot,y,r], head = [rear,y,height-r]
    mesh.beam(base,head,r,0x171c24)
    mesh.beam([rear,y,r],base,r,0x11171e)
    mesh.beam([foot,y,bottom],[rear,y,top],r/2,0x0e1623)
    mesh.beam([rear,a,height-r],[rear,b,height-r],r,0x2c3137)
    mesh.beam([rear,a,top],[rear,b,top],r,0x191f26)
    for (const u of [mix(a,b,.25),mix(a,b,.75)]) mesh.box([rear + k*r/2,u,(top+height)/2],[r/2,0,0],[0,r,0],[0,0,r],0x373c40)
  }
}

function side_cable({ mesh }) {
  const [w,h] = led.cable
  for (const k of signs) for (const y of led.span) {
    const a = k * (ground.apronX + led.leg), b = k * d.front_wall_short
    mesh.beam([a,y,h/2],[b,y,h/2],w,0x171a1e,KIND.plain,h)
    for (const e of signs) {
      const u = y+e*w/3
      mesh.beam([a,u,h],[b,u,h],w/5,0xf5bb30,KIND.plain,h/3)
    }
  }
}

function side_grates({ mesh }) {
  const [w,h] = ground.grate, z = ground.height * 2
  for (const [name,positions] of Object.entries(ground.covers)) for (const x of positions) {
    const y = (name === 'main' ? -1 : 1) * (d.front_wall_long - h/2)
    mesh.box([x,y,z],[w/2,0,0],[0,h/2,0],[0,0,z/2],0x252b29)
    for (let u=x-w/2; u<x+w/2; u+=h/4) mesh.beam([u,y-h/2,z*2],[u,y+h/2,z*2],z,0x8f9794)
  }
}

function side_deck_a({ mesh }) {
  const { main:[a,b,y0,y1], width:w, centre:r, cable, height:h } = platforms
  const x = (a+b)/2, y = (y0+y1)/2, dark = 0x191d20
  mesh.box([x,y1-w/2,h/2],[(b-a)/2,0,0],[0,w/2,0],[0,0,h/2],dark)
  for (const u of [a+w/2,b-w/2]) mesh.box([u,y-w/2,h/2],[w/2,0,0],[0,(y1-y0-w)/2,0],[0,0,h/2],dark)
  mesh.tube([x,y,0],[x,y,h],r,dark,KIND.plain,16)
  const rim = Array.from({length:17},(_,i)=>[x+r*Math.cos(i*Math.PI/8),y+r*Math.sin(i*Math.PI/8),h])
  for (const [a,b] of pairs(rim)) mesh.quad(a,b,[x,y,h],[x,y,h],0x373b40)
  mesh.beam([x,y0,ground.height],[x-cable*4,-d.front_wall_long,ground.height],cable,0x477967,KIND.plain,ground.height*3)
}

function side_deck_b({ mesh }) {
  const { south, height:h, foot, thick } = platforms
  for (const [i,corners] of south.entries()) {
    const top = corners.map(([x,y]) => [x,y,h]), wood = i ? 0x2a2824 : 0x4a3c30
    for (let j=1; j<top.length-1; j++) mesh.quad(top[0],top[j],top[j+1],top[j+1],wood)
    for (const [[x,y],[u,v]] of pairs([...corners,corners[0]])) {
      mesh.quad([x,y,h-thick],[u,v,h-thick],[u,v,h],[x,y,h],0x433a34)
      mesh.beam([x,y,0],[x,y,h-thick],foot,0x191c22)
    }
  }
}
