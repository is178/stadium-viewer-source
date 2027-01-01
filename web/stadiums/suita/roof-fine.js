import { d, stadium } from './geometry.js'
import { corners, cornerWeb, display, gapLine, lamps, paths, rearHeight, roofAt, sides } from './roof.js'
import { mix, pairs } from './pen.js'
import { EXTRA, letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { along, posts, rail } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const { edge, grid, truss, walk, lighting, rear, boards } = stadium.shell.roof
const signs = [-1, 1], half = Math.SQRT1_2
const DECK = 90, WALL = 91, STEEL = 92, SHADED = 93, RIM = 94, WALK = 95, LAMP = 96, SKIRT = 97, DIAL = 98
const HIP = 99, GRID = 100
const steel = [albedo(0xb4bcc3, 1.2), STEEL], girder = [albedo(0x727983, 0.8), GRID], underHip = [albedo(0x59616d, 0.8), SHADED]
const zinc = [albedo(0x888e96, 0.8), WALK], grate = [zinc[0], EXTRA.pane], dark = 0x262b33, silver = 0x969b9f
export const looks = {
  roof_rim: [0x90979a, RIM], roof_fascia: [0xdae0e0, RIM], roof_deck: [albedo(0xa7afb1), DECK], roof_hip: [albedo(0xbac1c5), HIP],
  roof_t1: steel, roof_t2: steel, roof_t3: steel, roof_t4: underHip, roof_grid: girder, roof_corner_wall: [albedo(0xe6e9eb), WALL],
  roof_glass: [0x839ba5, EXTRA.pane], roof_corner_gap: [0xaabbc5, EXTRA.pane], roof_skirt: [0x83898e, SKIRT], roof_back: [0x3e4147, SHADED],
  mast_pillar: [albedo(0x8f9195,0.65), KIND.concrete], mast_bearing: [0x32353d, SHADED],
  roof_walk_side: grate, roof_walk_end: grate, roof_walk_corner: zinc, roof_walk_link: grate, roof_walk_other: grate,
  screen_ne: [0x203885, KIND.plain], screen_sw: [0x1c216e, KIND.plain], screen_ne_frame: [0x757880, SHADED],
  screen_sw_frame: [dark, SHADED], screen_base: [0x74777b, KIND.concrete], screen_support: [dark, SHADED]
}

const [long, , south] = sides
const rearX = truss.nodes.at(-1)[0], tip = truss.sum - rearX
const [cx,cy] = lighting.corner, lampGap = truss.wallOffset + (truss.sum-cx-cy)*half
const f = n => n.toFixed(4)
const webNodes = [cornerWeb[0][0], ...cornerWeb.flatMap(line=>line.slice(1))]
const webIndex = cornerWeb.map(line => {
  const a = line[0][0], b = line.at(-1)[0]
  return `clamp((u - ${f(a)}) / ${f(b-a)}, 0., 1.) * ${f(line.length-1)}`
}).join(' + ')
export const head = `
float roofRib(float u, float pitch) {
  float a = u / pitch;
  return mix(.5 + .5 * cos(a * 6.2831853), .5, smoothstep(.2, .65, fwidth(a)));
}
// 南の台形の四辺までの距離。ガラス越しの空から届く光を、端から外でも少し残す。
float glassMargin(vec3 p) {
  float s = -p.x - ${f(south.front)};
  float side = mix(${f(south.span)}, ${f(tip)}, s / ${f(rearX - south.front)});
  return min(min(s, ${f(rearX)} + p.x), (side - abs(p.y)) * .7071);
}
float overhead(vec3 p) { return 1. - smoothstep(45., 70., distance(p, uEye)); }
// 折板の急な斜面の照り返し。山が画素より細くなる所は山と谷の平均へ戻す。
float roofFold(float x) {
  float t = x / ${edge.rib}, rib = .5 + .5 * cos(t * 6.2831853);
  float a = .4 + .5 * rib + 1.65 * pow(rib, 7.);
  return mix(a, 1., smoothstep(.16, .68, fwidth(t)));
}
// 隅の投光器の棚とV字の鋼材を、日差しの向きに沿って背後の白い折板へ投影する。
float cornerShadow(vec3 p, vec3 n) {
  float sun = dot(n, uSun);
  if (sun <= .0) return 0.;
  vec3 ray = uSun / max(.04, sun);
  vec3 q = p + ray * ${f(lampGap)};
  float x = (abs(q.x) - abs(q.y) - ${f(cx-cy)}) * .7071;
  float z = ${lighting.top} - q.z, i = clamp(floor(z / ${lighting.drop} + .5), 0., ${f(lighting.shelves.length-1)});
  const float widths[${lighting.shelves.length}] = float[${lighting.shelves.length}](${lighting.shelves.map(w=>f(w/2)).join(',')});
  float shelf = max(abs(x) - widths[int(i)], abs(z - i * ${lighting.drop}) - ${f(lighting.size[1]/2+lighting.shelf[1])});
  q = p + ray * ${f(truss.wallOffset)};
  const vec2 joints[${webNodes.length}] = vec2[${webNodes.length}](${webNodes.map(p=>`vec2(${p.map(f).join(',')})`).join(',')});
  float u = abs(q.x);
  int j = min(${webNodes.length-2}, int(${webIndex}));
  vec2 axis = vec2(1.414214,1.), d = axis * (joints[j+1] - joints[j]);
  vec2 r = axis * (vec2(u,q.z) - joints[j]);
  float web = length(r - d * clamp(dot(r,d)/dot(d,d),0.,1.)) - ${f(truss.diagonal[2]/2)};
  float dist = min(shelf, web);
  return (1. - smoothstep(-.05,.16,dist)) * smoothstep(.02,.14,sun);
}`
export const kinds = `if (kind == ${DECK} || kind == ${HIP}) {
  vec2 q = abs(vP.xy) - vec2(${f(south.front)}, ${f(long.front)});
  float depth = max(q.x, q.y), corner = (abs(vP.x) - abs(vP.y)) * .7071;
  bool diagonal = kind == ${HIP} || (abs(vP.x) > ${f(long.span)} && abs(vP.y) > ${f(south.span)});
  float fold = kind == ${HIP} ? (abs(vP.x) + abs(vP.y)) * .7071 : diagonal ? corner : u.x;
  c *= roofFold(fold) * (.95 + .1 * noise(vP.xy * 1.5));
  sunny = 0.; shade = mix(.45, .22, smoothstep(.0, 26., depth));
  if (kind == ${HIP}) {
    // 南の斜面はガラスを通る光を受け、外壁に近付くほど暗くなる。
    float pane = smoothstep(-${f(truss.returnRun/half)}, 0., glassMargin(vP));
    float day = smoothstep(.49,.72,uSun.z) * step(.01,uSunCol.r);
    float deep = smoothstep(7., 22., depth);
    if (uFlood > .5) c *= mix(.21, .18, smoothstep(.8, 1.35, uFlood));
    else if (uFlood > .15) c *= .12;
    else if (uSunCol.r > 0.) c *= (.17 + .19 * day) * (1. - .26 * deep * (1. - day));
    else c *= .27;
    add = c * pane * (uSky * .055 + vec3(.58,.65,.46) * day);
    add += c * day * vec3(.062,.072,.051) * (1. - .68 * deep);
    // 日が低い昼と夕方は、芝の照り返しが屋根の奥まで届かない。曇りも、奥だけは少し暗い。
    float back = smoothstep(14., 28., depth);
    under *= mix(1., mix(.62, .25, back), lowSun()) * mix(1., .32, twilight() * smoothstep(8., 18., depth)) * mix(1., .65, overcast() * back);
  } else {
    // 主梁の間は8.6m。横梁が折板に取り付く所ほど空と芝からの反射が遮られる。
    float pitch = q.x > q.y ? ${f((south.chord-south.front)/3)} : ${f((long.chord-long.front)/3)};
    float crossbar = abs(fract(depth / pitch + .5) - .5) * pitch;
    float beam = abs(fract(u.x / ${d.bay} + (q.x > q.y ? 0. : .5)) - .5) * ${d.bay};
    float seam = diagonal ? 1.8 : min(crossbar / ${grid.cross[1]}, beam / ${grid.girder[1]});
    c *= mix(1., .32 + .68 * smoothstep(.15, 1.8, seam), 1. - smoothstep(.3, 1.4, fwidth(depth)));
    if (uFlood > .5) add = c * (.12 + .28 * exp(-.12 * abs(depth - 11.))) * mix(.2, 1.4, smoothstep(.5, 1.2, uFlood));
    else if (uSunCol.r > 0.) add = c * vec3(.21,.25,.135) * (1. - .88 * smoothstep(6.,30.,depth));
    else shade *= .61;
    under *= mix(1., .38, lowSun()) * mix(1., mix(.75, .13, smoothstep(12., 22., depth)), twilight() * overhead(vP));
  }
}
else if (kind == ${GRID}) {
  float depth = max(abs(vP.x) - ${f(south.front)}, abs(vP.y) - ${f(long.front)});
  float pane = smoothstep(-1.3, .3, glassMargin(vP)), bottom = abs(n.z);
  sunny = mix(.04, .38 * smoothstep(.26,.72,uSun.z), pane); shade = .24;
  if (uFlood > .5) {
    add = c * vec3(.6,.53,.38) * (.42 + .95 * bottom) * (1.3 - .85 * smoothstep(3.,28.,depth)) * mix(.2, 1., smoothstep(.5, 1.2, uFlood));
  } else {
    // 白く光る腹板と、空を背にして暗く見える下フランジを分ける。
    float day = smoothstep(.46,.74,uSun.z) * step(.01,uSunCol.r);
    float front = 1. - .73 * smoothstep(5.,28.,depth);
    if (uSunCol.r > 0.) add = c * vec3(.66,.76,.46) * front * (.24 + 1.14 * bottom) * (1. - pane) * (.37 + .63 * day);
    add += c * pane * (uSky * (.12 + .19 * abs(n.y)) + uSunCol * (.014 + .34 * day)) * (1.48 - 1.18 * bottom + .6 * abs(n.y));
  }
  under *= mix(1., mix(.5, .16, smoothstep(6., 14., depth)), twilight() * overhead(vP)) * (1. + .6 * overcast());
}
else if (kind == ${EXTRA.pane} && vP.z >= ${f(walk.z-.001)} && vP.z <= ${f(walk.z+walk.deck+.001)}) {
  // 点検通路は格子床。下面だけに目を通し、両脇の枠は透かさない。
  opacity = 1.; shade = .27; sunny = .1;
  if (abs(n.z) > .9) {
    if (vP.z > ${f(walk.z+walk.deck/2)}) discard;
    float holes = roofRib(vP.x, .08) * roofRib(vP.y, .08);
    float day = smoothstep(.28,.75,uSun.z) * step(.01,uSunCol.r);
    // 日が低い昼は、格子の奥の屋根が暗く、目がほとんど透けて見えない。曇りと夕方はその半分ほど。
    float dim = max(lowSun(), .6 * max(overcast(), twilight()));
    opacity -= holes * smoothstep(.17,.63,abs(normalize(uEye-vP).z)) * (1. - .9 * dim);
    add = c * day * smoothstep(-2.,0.,glassMargin(vP)) * .19;
    c *= .28;
    under *= 1. - .7 * dim;
  }
}
else if (kind == ${EXTRA.pane} && vP.x < -${f(south.front)} && vP.z > ${rear.gapTop} && abs(n.z) > .9) {
  float grazing = 1. - abs(dot(n,normalize(uEye-vP)));
  float sun = smoothstep(.22,.65,uSun.z) * step(.01,uSunCol.r);
  shade = .38; sunny = 0.;
  opacity = uFlood > .5 ? .3 : 1. - ${grid.transmission} + .18 * grazing + .16 * sun;
  // 頭上のガラスには明るい空が映り、端へ目を移すと鉄骨の反射が重なる。
  float edge = smoothstep(.15, 2.6, glassMargin(vP));
  opacity = mix(opacity, .84 + .08 * grazing, sun * (.45 + .55 * edge));
  add = uFlood > .5 ? vec3(1.9,1.8,.86) : uSunCol.r > 0. ? vec3(1.,.99,.91) * (.23 + sun * (1.38 + .64 * edge + 1.42 * grazing)) : vec3(.12 - .05 * overcast());
}
else if (kind == ${WALL}) {
  float line = (abs(vP.x) - abs(vP.y)) * .7071;
  c *= .78 + .29 * roofRib(line, ${truss.wallRib});
  if (dot(n.xy,vP.xy) > 0.) { shade = .13; sunny = 0.; c *= uFlood < .7 ? .14 : .31; }
  else if (uFlood > .5) { shade = .42; c *= mix(1.15, .68, smoothstep(.5, 1.2, uFlood)); add = c * .04; }
  else if (uFlood > .15) { shade = .54; c *= vec3(.31,.39,.53); }
  else {
    float late = uSunCol.r > 0. ? 1. - smoothstep(.3, .5, uSun.z) : 0.;
    shade = mix(1., .5, late); sunny *= mix(1., 1.7, late);
    add = c * mix(vec3(.27), vec3(.1,.13,.16), late);
    if (uSunCol.r > 0.) {
      add += c * uSky * .52 * smoothstep(.23, .64, uSun.z);
      float shadow = cornerShadow(vP,n);
      sunny *= 1. - .96 * shadow;
      under *= 1. - .25 * shadow;
    }
    under *= 1. + .9 * overcast() + .3 * highSun();
  }
}
else if (kind == ${STEEL}) {
  bool underCornerRoof = abs(vP.x) + abs(vP.y) > ${(truss.sum + (truss.wallOffset - .02) / half).toFixed(3)};
  if (vP.z < 31. || underCornerRoof) {
    shade = .19; sunny = .04;
    add = c * uSky * (.025 + .2 * smoothstep(-6., 0., glassMargin(vP)));
  }
  else if (uFlood > .5) { shade = .36; c *= mix(1.3, .62, smoothstep(.5, 1.2, uFlood)); }
  else if (uFlood > .15) { shade = .48; c *= .5; }
  else if (uSunCol.r <= 0.) { shade = .79; add = c * .12; }
  else {
    shade = .85; add = c * vec3(.46,.4,.29) * (1. + .62 * n.z);
    under *= 1. - .32 * (1. - smoothstep(.06,.15,min(u.y,1.-u.y))) * (1. - smoothstep(.1,.6,fwidth(u.y)));
  }
  // 客席から見上げる、ピッチに背を向けた側と下の面。空が見えないので、写真では影になる。日が高いとき、ガラスの真下だけは明るい。
  // 共通の式が最後に足す空の光も抑えるため、全体に掛ける。夜は照明の照り返しで明るいまま。
  float hidden = max(smoothstep(-.05, .3, -dot(n.xy, inward(vP.xy + .001))), smoothstep(.4, .8, -n.z));
  hidden *= overhead(vP) * (1. - highSun() * smoothstep(0., 3., glassMargin(vP)));
  under *= 1. - .9 * hidden * (1. - smoothstep(.62, .82, uFlood));
}
else if (kind == ${SHADED}) {
  sunny = .06; shade = .29;
  if (uFlood > .5) add = c * .045;
  else if (vP.z > ${f(rearHeight)} && uSunCol.r > 0.) {
    add = c * (.035 + .12 * abs(n.z) + .45 * smoothstep(-9., 0., glassMargin(vP)));
  }
  // 屋根の下の壁と骨組み。日が低い昼は光が届かない。頭上の骨組みと吊り材は、日が高い昼・曇り・夕方にも影になる。
  // 奥の壁には、日が高い昼と夜に、芝と照明の照り返しが残る。大型画面の枠などをまたぐので、高さと奥行きはなだらかにつなぐ。
  float high = smoothstep(${f(rearHeight-4)}, ${f(rearHeight)}, vP.z), rear = smoothstep(22., 30., max(abs(vP.x) - ${f(south.front)}, abs(vP.y) - ${f(long.front)}));
  float dim = lowSun() + (1. - rear) * overhead(vP) * (highSun() + max(.5 * overcast(), twilight()));
  under *= 1. + high * (rear * (.6 * highSun() + .5 * smoothstep(.95, 1.2, uFlood)) - .75 * dim);
}
else if (kind == ${RIM}) { shade = .85; add = c * (uFlood > .5 ? .12 : .18); if (n.z < -.5) c *= .38; }
else if (kind == ${WALK}) {
  sunny = .07; shade = .4;
  if (uFlood > .5) add = c * .3;
  else if (uSunCol.r > 0.) add = c * (.13 + .73 * smoothstep(-4.,0.,glassMargin(vP))) * (.05 + .95 * smoothstep(.2,.62,uSun.z));
  under *= 1. - .75 * overhead(vP) * max(lowSun(), max(.5 * overcast(), twilight()));
}
else if (kind == ${LAMP}) {
  vec2 q = abs(fract(u * vec2(3.,2.)) - .5);
  float cell = 1. - smoothstep(.39,.48,max(q.x,q.y));
  cell = mix(cell,.78,smoothstep(.18,.7,max(fwidth(u.x),fwidth(u.y))));
  c *= .13 + .8 * cell; shade = .46; sunny = .08;
  float on = step(.8, hash(floor(u * vec2(3.,2.))));
  add = vec3(1.,.98,.91) * cell * (uFlood > .5 ? 3.2 : .02 + .73 * on * smoothstep(.02,.08,uFlood));
}
else if (kind == ${SKIRT}) { c *= .74 + .4 * roofRib(vP.z, .18); }
else if (kind == ${DIAL}) {
  vec2 p = 2. * u - 1.; float r = length(p), a = atan(p.x,p.y);
  float marks = (1. - smoothstep(.88,.91,r)) * smoothstep(.72,.75,r) * (1. - smoothstep(.05,.08,abs(fract(a * 1.90986 + .5) - .5)));
  float hand = band(p.x * .95 - p.y * .312, .042) * step(0., p.y) * step(r,.78);
  if (vP.z > ${((boards.hours + boards.timer)/2).toFixed(2)}) hand += band(p.x * .55 + p.y * .835, .068) * step(p.x,0.) * step(r,.56);
  else marks += band(r - .86,.035) * step(.83,fract(a*7.16197));
  float white = min(1., marks + hand + step(r,.068));
  c = mix(c, vec3(.83), white); add = vec3(.57 * white);
}`

const lerp = (p, q, k) => p.map((v, i) => mix(v, q[i], k))
const move = (p, axis, shift) => p.map((v, i) => v + (axis[i] ?? 0) * shift)
const up = (p, h) => [p[0], p[1], p[2] + h]
const unit = p => p.map(v => v / Math.hypot(...p))
const scale = (p, k) => p.map(v => v*k)
const box = (mesh, p, [a,b,c], color, kind = SHADED) => mesh.box(p, [a/2,0,0], [0,b/2,0], [0,0,c/2], color, kind)

function braces({ mesh }) {
  for (const { axes, front, chord, span, back, at, z, end, name } of sides) {
    const pitch = (chord - front) / 3
    function tie(u, s, v, r) {
      const a = end(u) - s, b = end(v) - r
      if (Math.max(a,b) < .01) return
      const point = k => {
        const x = mix(u,v,k), y = mix(s,r,k)
        const height = mix(edge.soffit,grid.girder[1],Math.min(1,(y-front)/pitch))
        return at(x,y,z(x,y) - height + grid.brace/2)
      }
      mesh.tube(point(a < 0 ? a/(a-b) : 0), point(b < 0 ? a/(a-b) : 1), grid.brace/2, ...girder, 6)
    }
    for (const [a,b] of pairs([-span,...axes,span])) {
      const m = (a+b)/2, point = s => at(m,s,z(m,s)-grid.minor)
      if (name !== 'south') mesh.beam(point(front), point(end(m)), grid.minor, ...girder, grid.minor*2)
      for (let s = front; s < back; s += pitch*3) {
        const r = Math.min(back, s + pitch*2)
        tie(a,s,b,r); tie(b,s,a,r)
        if (r < back) { tie(a,r,m,Math.min(back,r+pitch)); tie(b,r,m,Math.min(back,r+pitch)) }
      }
    }
  }
  const [,[a,z],,[b]] = truss.nodes
  const length = (b-a)/half, depth = (rear.sum - truss.sum) * half, bays = Math.round(length / grid.cornerStep), rows = Math.round(depth / grid.cornerStep)
  for (const { x, y, face } of corners) {
    const board = x === y ? display[x > 0 ? 0 : 1] : null
    const height = board ? board.top + 2*grid.cross[1] : rear.gapTop + grid.cross[1]/2
    const point = (i,j) => face(mix(a,b,i/bays),j/rows * depth,mix(z,height,j/rows))
    for (let i=1; i<bays; i++) mesh.beam(point(i,0),point(i,rows),grid.cross[0],...underHip,grid.cross[1])
    for (let j=1; j<=rows; j++) mesh.beam(point(0,j),point(bays,j),grid.cross[0],...underHip,grid.cross[1])
    for (let i=0; i<bays; i++) for (let j=0; j<rows; j++) {
      const k = (i+j)%2
      mesh.beam(point(i,j+k),point(i+1,j+1-k),grid.brace,...underHip)
    }
  }
}

// 隅の主トラスの両翼。斜材の節から後壁までの梁を、壁際で4本ごとに横梁で受ける。
function wingGrid({ mesh }) {
  const { nodes, sum } = truss
  const [w,h] = grid.cross, [width,height] = grid.girder
  for (const { long, at, wall } of sides) for (const sign of signs) {
    const [a,innerZ] = nodes[long ? 1 : 3], [b,outerZ] = nodes[long ? 0 : 4]
    const start = long ? sum-a : a, count = truss.wingV*2, step = Math.abs(a-b)/count
    const point = (i,r) => {
      const u = start + i*step, z = mix(innerZ, outerZ, i/count) + h/2
      const [x,y] = at(sign*(sum-2*u+wall),wall,0)
      const endZ = Math.min(rear.gapTop+height, roofAt(x,y).z-height/2-grid.web)
      return at(sign*(sum-u+r), u+r, mix(z,endZ,r/(wall-u)))
    }
    let previous
    for (let i=0; i<=count; i++) {
      const end = wall-start-i*step
      if (i > 0) mesh.beam(point(i,0),point(i,end),w,...underHip,h)
      const line = [point(i,0)]
      for (let j=4; j<count; j+=4) {
        const r = end - 2*(j-i)*step
        if (r > 0 && i < j) line.push(point(i,r))
        if (i === j) {
          const d = (wall-start)/step - 2*j
          mesh.beam(point(Math.max(-d,0),Math.max(d,0)*step),point(i,end),width,...underHip,height)
        }
      }
      line.push(point(i,end))
      if (i > 0) for (let j=0; j<Math.min(previous.length,line.length)-1; j++) {
        const k = (i+j)%2
        mesh.beam(previous[j+k],line[j+1-k],grid.brace,...underHip)
      }
      previous = line
    }
  }
}

function sash({ mesh }) {
  const { axes, front, chord, span, at, z, profile } = south
  const { sash: width, web } = grid, point = (u,s,h) => at(u,s,z(u,s)-h)
  const step = d.bay/4, pitch = (chord-front)/3
  const onBeam = u => axes.some(x => Math.abs(x-u) < .001)
  const end = u => mix(rearX,front,Math.max(0,(Math.abs(u)-tip)/(span-tip)))
  // 台形の斜辺で縦横の桟を受ける縁梁。屋根の勾配が変わる位置で折る。
  const [w,height] = grid.girder, joints = [tip, ...profile.map(([u])=>u).filter(u=>u>tip)]
  for (const k of signs) for (const [a,b] of pairs(joints)) {
    const beam = (h,width,t) => mesh.beam(point(k*a,end(a),h),point(k*b,end(b),h),width,...girder,t)
    beam(height/2,web,height-2*web)
    for (const h of [web/2,height-web/2]) beam(h,w,web)
  }
  for (let u=-axes.at(-1)-step*3; u<span; u+=step) {
    if (onBeam(u)) continue
    const s = end(u)
    mesh.beam(point(u,front,width),point(u,s,width),web,...girder,2*(width-web))
    for (const h of [web/2, 2*width-web/2]) mesh.beam(point(u,front,h),point(u,s,h),width,...girder,web)
  }
  // 横桟は上下2本。ガラス越しに見える間のつなぎは、縦桟の位置とその中間にある。
  for (let s = front + pitch/2; s < rearX; s += pitch) {
    const limit = mix(span,tip,(s-front)/(rearX-front)), depth = grid.cross[1]
    const cuts = [-limit, ...axes.filter(u => Math.abs(u)<limit), limit]
    for (const [u,v] of pairs(cuts)) for (const h of [web/2,depth-web/2]) {
      mesh.beam(point(u,s,h),point(v,s,h),width,...girder,web)
    }
    for (let i = -Math.floor(limit*2/step); i<=Math.floor(limit*2/step); i++) {
      const u = i*step/2
      if (onBeam(u)) continue
      mesh.beam(point(u,s,i%2 ? web : width*2),point(u,s,depth-web),web,...girder)
    }
  }
}

function gapFrame({ mesh }) {
  for (const corner of corners) {
    const [p,q] = gapLine(corner), height = rear.gapTop-rearHeight
    for (let i=0; i<=rear.divisions; i++) {
      const a = lerp(p,q,i/rear.divisions)
      mesh.beam(a, up(a,height), rear.mullion, silver)
    }
    rail(mesh,[p,q],height,rear.mullion,silver)
  }
}

function skirtFrame({ mesh }) {
  const [x,y] = stadium.plan.roof_outer[2]
  for (const { long, at, wall, back } of sides) for (const k of signs) {
    const end = x+y-back, reach = rear.skirtEnds[long ? 0 : 1]
    const top = u => at(k*u, back - rear.strut/2, edge.eave)
    const base = u => at(k*u, back - rear.skirtIn - rear.strut/2, rear.skirtZ)
    const span = [top(rear.skirtTop), top(end)], foot = [base(rear.skirtBottom), base(reach)]
    mesh.beam(lerp(span[0],foot[0],.5),lerp(span[1],foot[1],.5),rear.strut,...girder)
    for (let i=0; ; i++) {
      const u = rear.skirtBottom + i*d.bay/2
      if (u >= end) break
      const point = v => [v < rear.skirtTop ? lerp(foot[0],span[0],(v-rear.skirtBottom)/(rear.skirtTop-rear.skirtBottom)) : top(v),
        v > reach ? lerp(foot[1],span[1],(v-reach)/(end-reach)) : base(v)]
      const [a,b] = point(u), mid = lerp(a,b,.5)
      mesh.beam(a,b,rear.strut,...girder)
      mesh.beam(point(Math.min(end,u+d.bay/2))[i%2], i%2 ? a : b, rear.brace,...girder)
      if (i && mid[2] < rearHeight) mesh.beam(mid,at(k*u,wall,mid[2]-rear.skirtIn),rear.tie,...girder)
    }
  }
}

function walks({ mesh }) {
  for (const { a, b, width, hang } of paths) {
    const v = unit([a[1]-b[1],b[0]-a[0]])
    for (const p of along([a,b],walk.pitch)) mesh.beam(move(p,v,-width/2),move(p,v,width/2),walk.post,...zinc,walk.deck)
    for (const k of signs) {
      const line = [a,b].map(p => up(move(p,v,k*width/2),walk.deck))
      mesh.beam(move(a,v,k*width/2),move(b,v,k*width/2),walk.post,...zinc,walk.deck)
      for (const h of [walk.rail/2,walk.rail]) rail(mesh,line,h,walk.post,silver)
      posts(mesh,line,walk.pitch,[0,walk.rail],walk.post,silver)
      if (hang) for (const [i,p] of along(line,d.bay/2).entries()) {
        const h = truss.straightBase - p[2]
        mesh.beam(p,up(p,h),walk.hanger*(i%2 ? 1 : 1.5),silver,SHADED)
      }
    }
  }
}

function floodlights(prefix) {
  return ({ mesh }) => {
    const [w,h,depth] = lighting.size
    for (const { at, aim, row } of lamps) if (row.startsWith(prefix)) {
      const n = unit(aim.map((v,i) => v - at[i])), r = unit([-n[1],n[0],0])
      const u = [-n[2]*r[1], n[2]*r[0], n[0]*r[1]-n[1]*r[0]]
      mesh.box(at, scale(r,w/2), scale(u,h/2), scale(n,depth/2), dark, SHADED)
      const lens = move(at,n,depth/2 + .006), pt = (i,j) => move(move(lens,r,w*i*.47),u,h*j*.47)
      mesh.quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),0xefeddf,LAMP)
    }
  }
}

function shelves({ mesh }) {
  const { shelves, shelf: [depth,h], top, drop, corner } = lighting
  for (const { at, tangent, normal } of corners) for (const [i,w] of shelves.entries()) {
    const p = at(...corner,top - i*drop - (lighting.size[1]+h)/2)
    mesh.box(p, [...scale(tangent,w/2),0], [...scale(normal,depth/2),0], [0,0,h/2], silver, STEEL)
    for (const k of signs) {
      const foot = move(p,tangent,k*w/3)
      mesh.beam(move(foot,normal,-depth/2),up(move(foot,normal,depth/2),-drop/2),h,silver,STEEL)
    }
  }
}

function aux({ mesh }) {
  const w = lighting.auxWidth
  const swivel = p => {
    mesh.tube(up(p,-w/2),up(p,w/2),w/2,dark,SHADED,8)
    box(mesh,up(p,w/2),[w,w,w/3],dark)
  }
  for (const { at, long } of sides) if (!long) for (const u of lighting.aux) swivel(at(u,walk.end[1],walk.z+walk.rail))
  for (const { face } of corners) {
    const p = truss.nodes[2][0], point = k => face(p + k*d.bay*half,-walk.cornerWidth,walk.cornerZ + walk.rail)
    for (const k of [-1,0,1]) swivel(point(k))
    for (const k of signs) box(mesh,point(k/2),[w,w,w],0xd2d7d8,STEEL)
  }
}

function speaker({ mesh }) {
  const [w,deep,h] = lighting.speaker
  for (const { at, long } of sides) for (const k of signs) {
    const [u,s] = long ? walk.side : walk.end
    for (let i=0; i<6; i++) {
      const angle = (5-i)**2*.023, p = at(k*(u+w/2), s+walk.width + deep*Math.sin(angle), lighting.speakerBase + (i+.5)*h/6)
      const out = at(0,Math.cos(angle),-Math.sin(angle)), axis = at(0,Math.sin(angle),Math.cos(angle)), across = at(1,0,0)
      mesh.box(p,scale(across,w/2),scale(out,deep/2),scale(axis,h/12),silver,SHADED)
      const q = move(p,out,deep/2+.01), pt = (x,y) => move(move(q,across,x*w*.43),axis,y*h*.072)
      mesh.quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),0x11141a,SHADED)
    }
  }
}

function rack({ mesh }) {
  for (const { at, long, sign } of sides) if (!long) for (const k of sign < 0 ? [0] : signs) {
    for (const [i,w] of lighting.boxes.entries()) box(mesh,at(k*d.bay + i*lighting.pitch,walk.end[1]+walk.width/2,walk.z+walk.deck+w/2),[w,w,w],i%2 ? dark : silver)
  }
}

const ne = display[0], clockU = ne.left + ne.clock/2
function clock(z) {
  return ({ mesh }) => {
    const pt = (x,y) => ne.at(clockU + x*boards.dial/2,-.022,z + y*boards.dial/2)
    mesh.quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),0x292f38,DIAL)
    if (z === boards.timer) letters(mesh,'45',[pt(-.6,.33),pt(-.25,.33),pt(-.25,.57),pt(-.6,.57)].map(p => move(p,[-1,-1],.01)),0x292f38)
  }
}
function windows({ mesh }) {
  const [width,h,z] = boards.windows, pitch = width/4
  for (let i=0; i<4; i++) {
    const at = (u,y) => ne.at(clockU-width/2 + (i+u)*pitch,-.018,z+y*h/2)
    mesh.quad(at(.05,-1),at(.95,-1),at(.95,1),at(.05,1),0x111317,SHADED)
  }
}
function mount({ mesh }) {
  for (const { at, left, right, bottom, top } of display) {
    const depth = boards.housing + boards.depth
    const far = u => at(u,depth,bottom), near = u => at(u,boards.housing,top)
    const n = Math.ceil((right-left)/(d.bay/2))
    for (let i=0; i<=n; i++) {
      const u = mix(left,right,i/n)
      mesh.beam(far(u),at(u,depth,top),boards.pipe*3,dark)
      mesh.beam(far(u),near(u),boards.pipe*2,dark)
    }
    rail(mesh,[far(left),far(right)],top-bottom,boards.pipe*3,dark)
  }
}

function screenRails({ mesh }) {
  for (const { at, left, right, bottom } of display) for (const [u,k] of [[left,-1],[right,1]]) {
    const line = [at(u+k*boards.base,-boards.base,bottom),at(u+k*boards.base,boards.housing+boards.depth,bottom)]
    rail(mesh,line,boards.rail,boards.pipe,silver)
    posts(mesh,line,walk.pitch,[0,boards.rail],boards.pipe,silver)
  }
}

export const pieces = {
  roof_braces: braces, roof_wing_grid: wingGrid, roof_sash: sash, roof_skirt_frame: skirtFrame, roof_gap_frame: gapFrame, roof_walk_rails: walks,
  lamp_side: floodlights('side_'), lamp_corner: floodlights('corner_'), lamp_reverse: floodlights('reverse_'), lamp_shelf: shelves, lamp_aux: aux,
  roof_speaker: speaker, roof_rack: rack, screen_clock: clock(boards.hours), screen_timer: clock(boards.timer), screen_windows: windows,
  screen_mount: mount, screen_rails: screenRails
}
