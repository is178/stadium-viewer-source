import { facing, ring, stadium } from './geometry.js'
import { benchCover, benchLeg, benchRib, curbs, R, bayRange } from './rooms-front.js'
import { gates, wings } from './wings.js'
import { PITCH } from '../../src/field.js'
import { albedo } from '../../src/detail/shade.js'

const { pitch_side: P, curb: C, bay: B, benches: S } = R, f = v => v.toFixed(3), v2 = list => `vec2(${list.map(f)})`
const colour = (hex, power = 1.9) => { const v = albedo(hex, power); return `vec3(${[16, 8, 0].map(k => f(((v >> k & 255) / 255) ** 2.2))})` }
const [nx, back, main] = P.natural, rectangle = ([x0, x1, y0, y1]) => `box(p, ${v2([(x0 + x1) / 2, (y0 + y1) / 2])}, ${v2([Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2])})`
const beyond = (s, way) => { const { x, y } = ring(s, -1), a = facing(s); return `(dot(p - ${v2([x, y])}, ${v2([-Math.sin(a) * way, Math.cos(a) * way])}) > 0.)` }
const [north, east, south] = curbs, inCurb = `(p.x > 60. && ${beyond(north[0], 1)} && ${beyond(north[1], -1)} || p.y > 30. && ${beyond(east[0], 1)} && ${beyond(east[1], -1)} || p.x < -60. && ${beyond(south[0], 1)} && ${beyond(south[1], -1)})`
const arcs = { back: [[79.6, 54.6], [81.6, 52.6], [83.4, 50], [83.9, 47], [83.6, 43]], main: [[77, 50.6], [80, 49.6], [82.6, 47.6], [84.6, 45.2], [86.2, 42.6]] }
const most = (list, pick = 'max') => list.reduce((all, one) => `${pick}(${all}, ${one})`)
const joint = (axis, positions) => `p.${axis} - (${positions.slice(1).map((v, i) => `p.${axis} < ${f((positions[i] + v) / 2)} ? ${f(positions[i])} : `).join('')}${f(positions.at(-1))})`
const sheet = (axis, positions) => positions.map(v => `step(${f(v)}, p.${axis})`).join(' + ')
const outsideArc = list => most(list.slice(1).map(([bx, by], i) => { const [ax, ay] = list[i], l = Math.hypot(bx - ax, by - ay); return `dot(q - ${v2([ax, ay])}, ${v2([(ay - by) / l, (bx - ax) / l])})` }))
const [open, shut] = B.ramps[0], [open2, shut2] = B.ramps[1], [, r1] = B.ramp.outer, inner = B.ramp.inner

const courts = Object.entries(P.courts).map(([side, [across, ...middles]]) => {
  const ends = side === 'north' || side === 'south', [u, v] = ends ? ['p.y', 'p.x'] : ['p.x', 'p.y'], [a, b] = middles.sort((p, q) => q - p), split = (a + b) / 2, sign = Math.sign(across)
  return `if (${v} * ${f(sign)} > ${f(Math.abs(across) - P.court[1] - 0.5)} && ${v} * ${f(sign)} < ${f(Math.abs(across) + P.court[1] + 0.5)}) faded = max(faded, ${side === 'main' ? '.6 * ' : ''}court(vec2(${u} - (${u} > ${f(split)} ? ${f(a)} : ${f(b)}), ${v} - ${f(across)})));`
}).join('\n')
const [cx, rx, ry] = P.loop, [long, wide, arc, circle] = P.court
const dugouts = [S.south, S.fourth, S.north], [rear] = S.rear, [toe] = S.foot, seatEnd = S.seat_y + .36
const shadow = (path, count, cover) => path.slice(1).map(([y, z], i) => {
  const [y0, z0] = path[i], covered = !!cover && z0 >= cover.bottom && y <= cover.front
  return `shade = max(shade, rib(p, ${v2([0, y0])} - k * ${f(z0)}, ${v2([0, y])} - k * ${f(z)}, span, ${count}, ${covered}));`
}).join('\n  ')

const quadrant = ({ x, y }) => `step(0., ${f(Math.sign(x))} * p.x) * step(0., ${f(Math.sign(y))} * p.y)`, way = (from, to) => `dot(p - ${v2([from.x, from.y])}, ${v2([to.x - from.x, to.y - from.y])})`
const halls = gates.map(({ spot }) => `mix(-1., ${way(spot(0.5), spot(0.5, 1))}, ${quadrant(spot(0.5))})`)
const hollows = wings.map(({ heel, spot }) => {
  const [o, end, deep] = [spot(0), spot(heel), spot(0, 1)], [ux, uy] = [(end.x - o.x) / heel, (end.y - o.y) / heel], side = Math.sign(ux * (deep.y - o.y) - uy * (deep.x - o.x)), along = way(o, { x: o.x + ux, y: o.y + uy })
  return `mix(-1., min(${way(o, { x: o.x - side * uy, y: o.y + side * ux })}, 4. * min(${along}, ${f(heel)} - ${along})), ${quadrant(o)})`
})
const strips = [['NEa', 2, 16], ['NEb', 1.5, 16.5], ['SEb', 1.5, 11], ['NWa', 6.5, 11]].map(([code, from, to]) => { const { spot } = wings.find(w => w.code === code); return `max(abs(${way(spot(0), spot(0, -1))} - .35) - .35, abs(${way(spot(0), spot(1))} - ${f((from + to) / 2)}) - ${f((to - from) / 2)})` })

const head = `
float dim = 0.;
vec2 mowingRows(vec2 p) {
  vec2 centre = ${v2([PITCH.circle, PITCH.small.width / 2])}, area = ${v2([PITCH.length / 2 - PITCH.area.depth, PITCH.area.width / 2])};
  vec2 edge = ${v2([PITCH.length / 2, PITCH.width / 2])}, q = min(abs(p), edge - .4);
  return sign(p) * (2. * min(q / centre, 1.) + vec2(5., 2.) * clamp((q - centre) / (area - centre), 0., 1.) + 3. * max(q - area, 0.) / (edge - area));
}
vec3 mow(vec2 p, vec3 eye) {
  vec2 way = normalize(p - eye.xy), side = smoothstep(-.06, .06, sin(mowingRows(p) * 3.14159)) * 2. - 1.;
  return (1. - .25 * smoothstep(-.65, -.35, max(abs(p.x) - ${f(nx)}, -p.y - ${f(main)}))) * (uFlood > .5 ? vec3(.5, .64, .7) : vec3(.50, .45, .55) * mix(vec3(1.), vec3(.6, 1., .5), dim)) * exp(uCheck * (side.x * way.y * vec3(-.096, -.072, -.158) + side.y * way.x * vec3(.11, .075, .22)));
}
float band(float d, float w); float box(vec2 p, vec2 c, vec2 h); float inside(float d);
float stitching(vec2 p, float across, float along) {
  float gap = abs(across) < abs(along) ? across : along;
  float lightSide = noise(p * .29 + 5.), fray = noise(p * 1.6);
  float stitch = band(gap, .039) * mix(-.58, .43, smoothstep(.39, .63, lightSide));
  float lip = band(gap + .035, .03) * .21 * (1. - lightSide);
  // 人工芝の継ぎ目は近くでは起毛が見え、遠くでは芝の色に溶け込む。
  float near = 1. - smoothstep(.025, .14, fwidth(gap));
  return (stitch + lip) * (.42 + .58 * near) * smoothstep(.2, .65, noise(p * .5 + 9.) + .28 * fray);
}
// 幌の断面を地面へ投影し、画素に最も近い管と、管の間の透明板が遮る直射光を分ける。
float rib(vec2 p, vec2 a, vec2 b, float span, float count, bool covered) {
  vec2 d = b - a;
  float y = clamp((p.y - a.y) / (abs(d.y) > .001 ? d.y : .001), 0., 1.);
  float x = p.x - mix(a.x, b.x, y), pitch = span / count;
  vec2 r = p - a - vec2(pitch * clamp(floor(x / pitch + .5), 0., count), 0.);
  float t = clamp(dot(r, d) / max(dot(d, d), .00001), 0., 1.);
  float bar = inside(length(r - d * t) - (count > 2. ? .04 : .032));
  float sheet = max(abs(x - span * .5) - span * .5, abs(p.y - .5 * (a.y + b.y)) - abs(d.y) * .5);
  return covered ? max(bar, .17 * inside(sheet)) : bar;
}
float dugout(vec2 p, vec2 k, float span, float count) {
  float halfSpan = .5 * span;
  float base = box(p, vec2(halfSpan, ${f((rear + seatEnd) / 2)}), vec2(halfSpan, ${f((seatEnd - rear) / 2)}));
  float foot = abs(abs(p.x - halfSpan) - halfSpan);
  if (count > 4.) foot = min(foot, abs(p.x - halfSpan));
  float wheel = length(vec2(foot, min(abs(p.y - ${f(rear + .12)}), abs(p.y - ${f(toe - .12)}))));
  float contact = .42 * (1. - smoothstep(-.14, .32, base)) + .46 * (1. - smoothstep(.04, .19, wheel));
  if (uSunCol.r <= 0.) return contact;
  float posts = count > 4. ? 2. : 1.;
  float shade = inside(box(p + .115 * k, vec2(halfSpan, ${f((rear + seatEnd) / 2)}), vec2(halfSpan, ${f((seatEnd - rear) / 2)})));
  shade = max(shade, inside(box(p + .54 * k, vec2(halfSpan, ${f(S.seat_y + .24)}), vec2(halfSpan - .12, .22))));
  ${shadow([benchRib[0], benchRib[1], benchRib[3], benchRib[5], [benchCover.front, S.tip[1]], S.tip], 'count', benchCover)}
  ${shadow([benchLeg[0], benchLeg[2], benchLeg[4]], 'posts')}
  ${[S.rear, S.rail, S.tip].map(([y, z]) => `shade = max(shade, inside(box(p + k * ${f(z)}, vec2(halfSpan, ${f(y)}), vec2(halfSpan, .04))));`).join('\n  ')}
  sunny *= 1. - .96 * shade;
  return contact;
}
float rub(vec2 a) { return .3 * (fbm(a * vec2(.025, .26)) - .5) + .24 * (noise(a * vec2(.05, 1.3)) - .5) + .2 * clamp(1.4 - 3. * fwidth(a.y * 3.1), 0., 1.) * (noise(a * vec2(.09, 3.1)) - .5); }
const float LANES[64] = float[64](${P.lanes.flat().map(f)});
float lane(vec2 side, float d) { int i = side.x > .5 ? 0 : side.x < -.5 ? 16 : side.y > .5 ? 32 : 48; float x = clamp(d - .5, 0., 14.99); return mix(LANES[i + int(x)], LANES[i + int(x) + 1], fract(x)); }
float court(vec2 p) {
  vec2 q = abs(p); float side = box(p, vec2(0.), ${v2([long, wide])}), a = band(side, .1), goal = length(vec2(${f(long)} - q.x, max(q.y - 1.5, 0.)));
  a = max(a, band(p.x, .1) * step(side, 0.)); a = max(a, band(length(p) - ${f(circle)}, .1)); a = max(a, band(goal - ${f(arc)}, .1) * step(side, 0.));
  return max(a, band(q.x - ${f(long)}, .1) * step(abs(q.y - 1.5 - 5.), .25));
}`

export const floor = {
  size: [260, 200], edge: 30, head, tint: 'mow(p, uEye)',
  paint: `
if (o > ${f(C.gutter[0])} && o < ${f(stadium.front_wall.base)} && ${inCurb}) discard;
float past = o > .3 ? 1.5 : 0.; bool bay = p.y < -50. && p.x > ${f(ring(bayRange[0], 3).x)} - past && p.x < ${f(ring(bayRange[1], 3).x)} + past;
if (bay && o > ${f(r1)} && o < ${f(inner)} && (p.x > ${f(open)} && p.x < ${f(shut)} || p.x > ${f(shut2)} && p.x < ${f(open2)})) discard;
vec2 rim = vec2(q.x - ${f(nx)}, max(p.y - ${f(back)}, -p.y - ${f(main)})), side = rim.x > rim.y ? vec2(sign(p.x), 0.) : vec2(0., sign(p.y)); float turf = max(rim.x, rim.y), edge = turf + ${f(-P.gap[1])}, lean = dot(uEye.xy - p, side) / max(uEye.z, .5);
bool ends = q.x > 54.; float turned = smoothstep(50., 58., q.x), streak = mix(rub(p), 1.35 * rub(p.yx + 7.), turned), wild = smoothstep(p.x > 55. ? 11. : 14., mix(21., 28., turned), turf), worn = mix(lane(vec2(0., sign(p.y)), turf), lane(vec2(sign(p.x), 0.), turf), smoothstep(-7., 7., rim.x - rim.y)) * (1. + streak * (1. - .6 * wild)); vec3 look = normalize(uEye - vP);
vec3 mat = ${colour(0x7e7f3b)} * vec3(mix(.92, .95, turned), .9, 1.1) * (.85 + .3 * mottle) * pow(vec3(worn), vec3(.8, 1.07, 1.)) * vec3(1., 1., 1. + .2 * smoothstep(4., .5, turf)) * mix(1., grain, .6), teal = ${colour(0x5f8f7c)} * (.86 + .26 * fbm(p * .7)) * mix(1., grain, .25), stone = ${colour(0xa5a294)} * (.86 + .26 * fbm(p * .8));
if (turf > -.3) {
  vec2 fibre = ends ? p.yx : p;
  float comb = noise(fibre * vec2(.46, 8.3)) - .5, clear = 1. - smoothstep(.04, .16, fwidth(fibre.y));
  mat *= .964 + .22 * comb * clear + .14 * (noise(fibre * vec2(.14, 1.9)) - .5);
  if (ends || p.y > ${f(back)}) {
    vec2 gap = ends ? vec2(100., ${joint('y', P.seams.ends)}) : vec2(${joint('x', P.seams.back.x)}, ${joint('y', P.seams.back.y)});
    vec2 sheet = ends ? vec2(sign(p.x), ${sheet('y', P.seams.ends)}) : vec2(${sheet('x', P.seams.back.x)}, ${sheet('y', P.seams.back.y)});
    mat *= (1. + stitching(p, gap.x, gap.y)) * (.935 + .13 * hash(sheet));
  }
}
mat *= mix(vec3(1.), vec3(.93, .82, .92), .8 * smoothstep(.56, .74, fbm((ends ? p.yx : p) * vec2(.06, .3) + 31.)));
mat *= mix(vec3(1.), vec3(.68, .64, .9), .85 * inside(${most([...P.worn.map(([a, b, c, e]) => `box(vec2(q.x, p.y), ${v2([(a + b) / 2, (c + e) / 2])}, ${v2([(b - a) / 2, (e - c) / 2])})`), `box(vec2(q.x, p.y), ${v2([(P.bare[0] + P.bare[1]) / 2, (P.bare[2] + P.bare[3]) / 2])}, ${v2([(P.bare[1] - P.bare[0]) / 2, (P.bare[3] - P.bare[2]) / 2])})`], 'min')}));
mat *= 1. - .07 * inside(box(p, vec2(-.5, 46.), vec2(2., 9.6)));
{ float steep = smoothstep(.1, .3, look.z); mat *= mix(vec3(1.), mix(mix(vec3(.88, .92, 1.), vec3(.76, .84, .86), steep), p.x > 0. ? mix(vec3(.8, .75, .8), vec3(.65, .66, .64), steep) : mix(vec3(.74, .8, .85), vec3(.56, .69, .54), steep), turned), wild); }
if (uFlood < .5) mat *= 1. + pow(1. - look.z, 4.) * (vec3(.155, .15, .13) - (uSunCol.r > 0. ? dot(normalize(look.xy), normalize(uSun.xy)) : 0.) * vec3(.075, .045, .11));
mat = mix(mat, mat * vec3(.82, .92, .82), .8 * inside(min(${rectangle([-67, -59, 17.5, 27.5])}, min(${rectangle([-65, -63, 8, 18])}, ${rectangle([54.2, 55.2, -41.2, -37.8])}))));
mat = mix(mat, mat * vec3(.5, .95, .6), (.25 + .75 * noise(p * .45)) * max(inside(${rectangle([-80, -56, 37.45, 37.75])}), max(inside(${rectangle([55, 58, -37.05, -36.75])}), inside(${rectangle([53.85, 54.15, 38, 55])}))));
if (uFlood > .5) mat *= vec3(.5, .74, .72);
if (uSunCol.r > 0.) { float off = ringOf(p + uSun.xy / max(uSun.z, .02) * ${f(stadium.shell.roof.lattice.z)}); dim = off > ${f(stadium.shell.roof.lattice.far[1] + 0.3)} ? 1. : off > 4.5 ? 1. - sunlit(vP) : 0.; mat *= mix(vec3(1.), vec3(.57, .98, .48), dim); }
if (uSunCol.r > 0.) mat *= mix(vec3(.85, .90, .98), vec3(1.23, 1.16, 1.29), dim);
c = mat;
float fresh = ${most(P.patches.map(rectangle), 'min')};
vec3 newer = ${colour(0x2f6230)} * vec3(.4, 1.15, .6) * (.8 + .4 * hash(floor(vec2(p.x / 4.85, p.y / 2.) + .5))) * mix(1., grain, .6);
if (fresh < .2 && uSunCol.r > 0.) newer *= mix(vec3(.97), vec3(1.82, 1.19, 1.68), sunlit(vP)) * (.91 + .18 * noise(p * vec2(.8, 4.)));
c = mix(c, newer, inside(fresh));
float faded = 0.;
${courts}
faded *= (.18 + 1.21 * noise(p * .9)) * (.64 + .72 * noise(p * 3.8)) * (p.y > 53. ? 1.7 : 1.);
${P.boxes.map(b => `faded = max(faded, .7 * band(${rectangle(b)}, .1));`).join('\n')}
{ vec2 k = vec2(max(q.x - ${f(cx)}, 0.) / ${f(rx)}, q.y / ${f(ry)}); float r = pow(pow(k.x, 2.1) + pow(k.y, 2.1), 1. / 2.1); if (p.y > -40.) faded = max(faded, .45 * band((r - 1.) * 50., .1)); }
c = mix(c, vec3(.32, .33, .21), .055 * clamp(faded, 0., 1.));
c *= 1. + .2 * smoothstep(.6, .15, turf);
{ float along = dot(p, side.yx), day = uSunCol.r > 0. ? clamp(2.4 * dot(side, uSun.xy) / max(uSun.z, .1), 0., 1.) : .5; vec3 sand = ${colour(0xe3b59c)} * (uSunCol.r > 0. ? 1. : .4), blades = c; day *= day;
  c = mix(c, sand, inside(edge - ${f(P.gap[0] - P.gap[1])}) * (.4 + .6 * smoothstep(.3, .6, noise(vec2(along * .12, side.x * 3. + side.y * 5.)))) * (.75 + .25 * noise(vec2(along * 1.7, 3.))));
  c = mix(c, mix(blades * mix(vec3(.36, .42, .26), mix(vec3(.62, .5, .4), vec3(.97), smoothstep(.3, .62, noise(vec2(along * .11, 7.)))), day), sand, .5 * day * smoothstep(4.5, 1.5, lean)), inside(edge - clamp(lean * ${f(P.gap[2])}, 0., ${f(P.gap[0] - P.gap[1])}))); lawn = inside(edge + ${f(P.step)} * lean); }
if (q.x > 60.5 && q.y > 36.) {
  float edge = min(p.y > 0. ? ${outsideArc(arcs.back)} : ${outsideArc(arcs.main)}, q.y - 41.), foot = p.y > 0. ? -1. : q.y - 50.5;
  c = mix(c, stone * .5, step(p.y, 0.) * inside(50. - q.y) * step(q.x, 74.)); c = mix(c, teal, inside(-max(edge, foot))); c = mix(c, stone, .8 * inside(${most(strips, 'min')}));
}
if (bay) {
  ${B.plates.map(([a, b]) => `c = mix(c, stone * .75, inside(max(abs(p.x - ${f((a + b) / 2)}) - ${f((b - a) / 2)}, abs(o - 2.2) - .55)));`).join('\n  ')}
  c = mix(c, teal * .8, inside(${f(B.curb.far[1])} - o)); float deep = smoothstep(3.2, 4.4, o); spread = mix(1., .25, deep); c *= mix(1., .18, deep); sunny *= 1. - deep;
}
if (!bay) c *= 1. - .22 * smoothstep(-2.1, -1.55, o) * step(o, -1.5);
if (p.y < -36. && q.x < 38.) {
  vec2 k = uSunCol.r > 0. ? uSun.xy / max(uSun.z, .02) : vec2(0.), drift = k * ${f(S.tip[1])};
  vec2 lo = min(p, p + drift) - .42, hi = max(p, p + drift) + .42;
  if (lo.y < ${f(toe)} && hi.y > ${f(rear)}) {
    ${dugouts.map(({ x: [a, b], bays }) => `if (lo.x < ${f(b)} && hi.x > ${f(a)}) c *= 1. - dugout(p - vec2(${f(a)}, 0.), k, ${f(b - a)}, ${f(bays)});`).join('\n    ')}
  }
}
if (q.x > 60. && q.y > 40.) { float hall = max(smoothstep(-.3, 1.5, min(${most(halls)}, 20.)), .9 * smoothstep(-.4, 1.6, ${most(hollows)})); spread *= mix(1., .2, hall); c *= mix(1., .25, hall); sunny *= 1. - smoothstep(0., .3, hall); }`,
  marks: `if (abs(p.y - ${f(P.tech.y)}) < .3) { float s = q.x - ${f(P.tech.north[0])}, dash = inside(abs(mod(s + .5, 2.) - 1.) - .5); line = max(line, .8 * band(p.y - ${f(P.tech.y)}, .1) * dash * step(0., s) * step(q.x, ${f(P.tech.north[1])})); }
if (abs(p.y - ${f(P.tech.y - 0.45)}) < .75) line = max(line, .8 * band(min(abs(q.x - ${f(P.tech.north[0])}), abs(q.x - ${f(P.tech.north[1])})), .1));`
}
