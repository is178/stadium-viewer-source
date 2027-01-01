import * as THREE from '../../vendor/three.used.min.js'
import { d, EVEN, ringOf, stadium } from './geometry.js'
import { lamps } from './lamps.js'
import { deckOf, spot } from './pen.js'
import { lipOf } from './rails.js'
import { follow, roof, spread } from './roof.js'
import { bunches } from '../../src/detail/glow.js'

const f = x => x.toFixed(4), vector = v => new THREE.Vector3(...v), vec = v => `vec${v.length}(${v.map(f)})`, list = (type, name, items) => `const ${type} ${name}[${items.length}] = ${type}[${items.length}](${items.map(v => Array.isArray(v) ? vec(v) : f(v))});`
const total = lamps.reduce((sum, { power = 1 }) => sum + power, 0), groups = bunches(lamps, 30).map(({ at, aim, power }) => ({ at: vector(at), aim: vector(aim).sub(vector(at)).normalize(), power: power / total }))

const between = (...parts) => parts.reduce((sum, [stand, part]) => sum + lipOf(deckOf(stand, part)) / parts.length, 0)
const wall = { x: between(['north', '1F後'], ['south', '1F後']), y: between(['main', '1F前'], ['back', '1F前']), turn: 32 }, corner = ringOf('back', '1F前').centre

const { stands: T } = stadium.shell, { fascia, deck, fold, skirt, screen_north: north, screen_south: south } = roof, tan = degree => Math.tan(degree * Math.PI / 180), degree = 180 / Math.PI
const [long, short] = [['back', 'long'], ['north', 'short']].map(([stand, key]) => { const ring = ringOf(stand, '2F前'); return { ring, lip: ring.radius - T.walls.off[`2F前 ${key}`] } }), centre = long.ring.centre[0], lift = long.ring.centre[1], lip = (long.lip + short.lip) / 2
const inset = [5, 25, 40, 55].reduce((sum, u) => { const p = spot(deckOf('main', '2F後'), u, T.walls.main_band, 0), [x, y] = [p.x, p.y].map((v, i) => Math.abs(v - stadium.plan.middle[i])); return sum + (Math.hypot(Math.max(x - centre, 0), y - lift) - lip) / 4 }, 0)
const gap = [T.ends.at['2F前 long'] - centre, 90 / degree * EVEN - T.ends.at['2F前 short']].map(u => Math.tan(u / EVEN))
const climb = (stadium.rows.long['4F'].floor[1] - d.upper_front_top) / (deckOf('back', '4F').line(77).at - T.walls.off['4F'] - long.lip - lift)
const NONE = 400, thin = points => {
  const [a, b] = [points[0], points.at(-1)], off = points.map(p => { const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2))); return Math.hypot(...[0, 1, 2].map(i => p[i] - a[i] - (b[i] - a[i]) * k)) }), i = off.indexOf(Math.max(...off))
  return off[i] > 0.45 ? [...thin(points.slice(0, i + 1)), ...thin(points.slice(i)).slice(1)] : [a, b]
}
const rimOf = (stand, part, line) => { const own = deckOf(stand, part), first = own.line(own.rows[0]).at; return thin(line.map(([u, s, z]) => { const { x, y } = spot(own, u, first + s, z), [a, b] = [Math.abs(x), Math.abs(y)]; return [a, b, z, b > deck.front ? follow(deck.rear, a, 2) : NONE] })) }
const long4 = rimOf('back', '4F', T.rear.line.filter(([u]) => u !== 'front')), short2 = rimOf('north', '2F後', [...T.rear_side.line].reverse())
short2[0][0] += 0.35; short2[0][1] += 0.3
const rim = [[0, ...long4[0].slice(1)], ...long4.slice(1), ...short2]
const over = (p, q) => Math.max(0, ([p, q].reduce((sum, [x, y]) => sum + follow(deck.rear, x) - y, 0)) / 2)
const edges = rim.slice(1).map((q, i) => {
  const p = rim[i], [ex, ey] = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(ex, ey), n = [-ey / l, ex / l].map(v => v * Math.sign(ex * p[1] - ey * p[0])), open = i === long4.length - 1
  return { n: [...n, n[0] * p[0] + n[1] * p[1], over(p, q) * n[1]], from: [ex / l, ey / l, (ex * p[0] + ey * p[1]) / l, l], low: open ? [13.8, 13.8] : [p[2], q[2]], high: [p[3], p[3] < NONE && q[3] === NONE ? p[3] : q[3]] }
})
const boards = [[north.x, [north.panel[0], north.frame[1]], north.panel.slice(2), 1], [south.x, [-south.y - 0.3, south.y + 0.3], [south.z[0] - 0.15, south.z[1] + 0.3], 1], [roof.bridge.x[0], [-roof.bridge.half, roof.bridge.half], [roof.bridge.low, roof.bridge.girder[1]], 0.6]]
const mast = roof.mast.axis, lean = [0, 1].map(i => (mast[2][i] - mast[0][i]) / (mast[2][2] - mast[0][2])), wide = z => follow(roof.mast.wide, z) / 2
const nodes = spread(8.5, 8.5 + 6 * 17, 7), ends = [0, 1].map(k => [fold.tubes[0][1 + k], fold.tubes[6][1 + k], fold.tubes.at(-1)[1 + k]]), [fx0, fx1] = [fold.tubes[0][0], fold.tubes.at(-1)[0]], bend = (fold.tubes[6][0] - fx0) / (fx1 - fx0)
const curve = ([a, m, b]) => { const c = (m - a - (b - a) * bend) / (bend * bend - bend); return [a, b - a - c, c] }

const lipAt = (...v) => `Lip(${v.map(f)})`
const places = `
const vec2 GAP = ${vec(gap)}, MIDDLE = ${vec(stadium.plan.middle)}; const float EDGE = ${f(fascia.y)}, FOOT = ${f(fascia.foot)};
${list('vec2', 'FRONT', nodes.map(x => [follow(fascia.edge, x), follow(fascia.edge, x, 2)]))}
vec2 frontOf(float x) { float k = clamp((abs(x) - 8.5) / 17., 0., 5.999); int i = int(k); return mix(FRONT[i], FRONT[i + 1], k - float(i)); }
struct Lip { float low, high, back; };
Lip tierLip(vec2 p) { vec2 q = abs(p - MIDDLE); if (p.y < 0. && q.x - ${f(centre)} < q.y * .75) return ${lipAt(d.upper_front_bottom_main, d.upper_front_top_main, inset)}; return ${lipAt(d.upper_front_bottom, d.upper_front_top, 0)}; }
float pastLip(vec2 p) { vec2 q = abs(p - MIDDLE); q.x = max(q.x - ${f(centre)}, 0.); if (q.x < q.y * .75) q.y -= ${f(lift)}; return length(q) - ${f(lip)} - tierLip(p).back; }
float cornerOf(vec2 p) { vec2 q = abs(p - MIDDLE); float k = (q.x - ${f(centre)}) / max(q.y, .1); return step(GAP.x, k) * step(k, GAP.y); }
float underTier(vec3 p) { return p.z < tierLip(p.xy).low + .3 ? pastLip(p.xy) - 90. * cornerOf(p.xy) : -30.; }
float foldOf(vec2 p) { float t = clamp((p.x - ${f(fx0)}) / ${f(fx1 - fx0)}, 0., 1.); return dot(mix(${vec(curve(ends[0]))}, ${vec(curve(ends[1]))}, min(abs(p.y) / ${f(fold.end[0])}, 1.)), vec3(1., t, t * t)); }
float byFold(vec3 p, vec2 k, float far, float blur) {
  vec2 a = (vec2(${f(fx0)}, -EDGE) - p.xy) / k, b = (vec2(${f(fx1)}, EDGE) - p.xy) / k, lo = min(a, b), hi = max(a, b); float t0 = max(max(lo.x, lo.y), 0.), t1 = min(hi.x, hi.y); if (t0 >= t1 || t1 <= 0. || t0 > far) return 0.;
  float z = p.z + min(t1, far), soft = .1 + t1 * .005 + blur, top = lo.x > lo.y && k.x > 0. ? mix(${f(skirt.crest[0][1])}, ${f(skirt.crest.at(-1)[1])}, abs(p.y + k.y * t0) / EDGE) : foldOf(p.xy + k * t0) + 4.;
  return smoothstep(-soft, soft, z - foldOf(p.xy + k * min(t1, far))) * smoothstep(soft, -soft, p.z + t0 - top) * smoothstep(0., soft, t1 - t0);
}
`

const glsl = `
${places}
float bowl(vec2 p) {
  vec2 q = abs(p) - ${vec(corner)}; float flat2 = max(abs(p.x) - ${f(wall.x)}, abs(p.y) - ${f(wall.y)}); if (min(q.x, q.y) < 0.) return flat2;
  return max(flat2, length(q) - (q.x < q.y * ${f(tan(wall.turn))} ? ${f(wall.y - corner[1])} : ${f(wall.x - corner[0])}));
}
${list('vec4', 'RIM', edges.map(e => e.n))}
${list('vec4', 'RUN', edges.map(e => e.from))}
${list('vec4', 'RISE', edges.map(e => [...e.low, ...e.high]))}
struct Rim { float t, low, high; };
Rim rimAhead(vec2 p, vec2 k) {
  Rim best = Rim(1e3, 0., ${f(NONE)}); vec2 way = vec2(k.x < 0. ? -1. : 1., k.y < 0. ? -1. : 1.);
  for (int j = 0; j < 3; j++) {
    vec2 s = j == 0 ? way : j == 1 ? vec2(-way.x, way.y) : vec2(way.x, -way.y), q = p * s, m = k * s;
    for (int i = 0; i < ${edges.length}; i++) { float down = dot(RIM[i].xy, m); if (down > 1e-4) { float t = (RIM[i].z - dot(RIM[i].xy, q)) / down; if (t < best.t) { float at = clamp((dot(RUN[i].xy, q + m * t) - RUN[i].z) / RUN[i].w, 0., 1.); best = Rim(t, mix(RISE[i].x, RISE[i].y, at), mix(RISE[i].z, RISE[i].w, at) - RIM[i].w / down); } } }
  }
  return best;
}
bool aloft(vec3 p) {
  if (p.x > ${f(fx0 - 4)} && p.x < ${f(fx1 + 4)} && abs(p.y) < EDGE && p.z > (p.x < ${f(fx0 + 2)} ? 49.5 : foldOf(p.xy) + 2.)) return true;
  if (abs(p.y) < EDGE - .3 || abs(p.x) > FOOT) return p.z > 70.;
  float k = clamp((abs(p.y) - ${f(deck.front)}) / ${f(deck.rear[0][1] - deck.front)}, 0., 1.); return p.z > mix(frontOf(p.x).x - .6, max(frontOf(p.x).x - 7., 40.), k);
}
float byEnds(vec3 p, vec2 k, float far) {
  float hit = 0.; vec2 way = vec2(k.x < 0. ? -1. : 1., k.y < 0. ? -1. : 1.);
  for (int j = 0; j < 6; j++) {
    int c = j / 2; vec2 s = c == 0 ? way : c == 1 ? vec2(-way.x, way.y) : vec2(way.x, -way.y), q = p.xy * s, m = k * s; float g = j - c * 2 == 0 ? GAP.x : GAP.y, t = (${f(centre)} + g * q.y - q.x) / (m.x - g * m.y); vec2 e = q + m * t;
    if (t > 0. && t < far && e.y > 20.) { float h = pastLip(e * s); Lip lip = tierLip(e * s); if (h > 0.) hit = max(hit, smoothstep(.15, -.15, p.z + t - lip.high - (h + lip.back) * ${f(climb)}) * smoothstep(-.1, .1, p.z + t - lip.low)); }
  }
  return hit;
}
float byMasts(vec3 p, vec2 k) {
  float hit = 0.; vec2 lean = ${vec(lean)}, foot = ${vec([0, 1].map(i => mast[0][i] - mast[0][2] * lean[i]))};
  for (int i = 0; i < 4; i++) {
    vec2 s = vec2(i < 2 ? 1. : -1., i == 0 || i == 2 ? 1. : -1.), m = k - s * lean, off = p.xy - s * (foot + lean * p.z); float t = -dot(off, m) / dot(m, m), z = p.z + t; if (t < 1. || z > 96. || z < 11.5) continue;
    float soft = .05 + t * .005; hit = max(hit, smoothstep(soft, -soft, length(off + m * t) - (z < 37. ? mix(${f(wide(11.5))}, ${f(wide(37))}, sqrt((z - 11.5) / 25.5)) : mix(${f(wide(37))}, ${f(wide(86))}, (z - 37.) / 49.))));
  }
  return hit;
}
float penumbra(float off) { return .58 * smoothstep(-1.2, 1., off) + (off < 0. ? .21 * smoothstep(-11., -3., off) : .42 * min(.5 + off / 12., 1.)); }
float ground(vec3 p) { return smoothstep(3., 1., p.z); }
float reach(vec3 p, vec2 k) {
  float lit = 1., inside = pastLip(p.xy); Lip lip = tierLip(inside > -.2 ? p.xy : p.xy + k * (14. - p.z));
  if (p.z < lip.high) { vec2 q = p.xy + k * ((inside > -.2 ? lip.low : lip.high) - p.z); lit = 1. - smoothstep(-.1, .1, pastLip(q)) * (1. - cornerOf(q)); if (lit <= 0.) return 0.; }
  float way = k.y < 0. ? -1. : 1., y = p.y * way, slow = max(abs(k.y), 1e-4), z, soft; Rim rim = Rim(-1., 0., 0.);
  if (y < -EDGE) {
    float t = (-EDGE - y) / slow, x = p.x + k.x * t; rim = rimAhead(p.xy, k); soft = .1 + t * .005;
    if (t < rim.t && abs(x) < FOOT) lit *= smoothstep(soft, -soft, p.z + t - frontOf(x).x); else if (rim.t < t) { z = p.z + rim.t; return lit * smoothstep(-.15, .15, z - rim.low) * smoothstep(.15, -.15, z - rim.high); }
  }
  bool high = dot(k, k) < .7; float t = max((EDGE - y) / slow, 0.), x = p.x + k.x * t, below = 0., edge = 0.; vec2 front = frontOf(x); z = p.z + t; soft = .1 + t * .005;
  bool under = abs(x) < FOOT; if (under) { below = t > 0. ? high ? step(z, front.x) : smoothstep(soft, -soft, z - front.x) : 1.; edge = high && t > 0. ? penumbra((z - front.y) * slow * 43. / max(t, 1.)) : smoothstep(-soft, soft, z - front.y); lit *= max(below, edge); }
  if (lit <= 0.) return 0.;
  if (below > 0. || dot(k, k) > .7) { if (rim.t < 0.) rim = rimAhead(p.xy, k); z = p.z + rim.t; if (t > rim.t) below = 0.; lit *= max(1. - below * smoothstep(-.15, .15, z - rim.high), high ? edge : 0.) * smoothstep(-.15, .15, z - rim.low); if (lit > 0. && dot(k, k) > .7) lit *= 1. - byEnds(p, k, rim.t); }
  if (lit > 0.) lit *= 1. - byMasts(p, k);
  if (lit > 0.) { float thin = high && p.z < 2. ? 1. : 0.; lit *= 1. - ${f(1 - roof.cover.through.roof_fold)} * (1. - .5 * thin) * byFold(p, k, 1e3, 14. * thin); }
  if (lit > 0. && abs(k.x) > .4) { ${boards.map(([x, [y0, y1], [z0, z1], solid]) => `{ float t = (${f(x)} - p.x) / k.x; vec2 q = vec2(p.y + k.y * t, p.z + t); if (t > 0.) lit *= 1. - ${f(solid)} * smoothstep(.15, -.15, max(max(${f(y0)} - q.x, q.x - ${f(y1)}), max(${f(z0)} - q.y, q.y - ${f(z1)}))); }`).join(' ')} }
  return lit;
}
float sunlit(vec3 p) { return uSunCol.r <= 0. ? 0. : aloft(p) ? 1. : (1. - .3 * smoothstep(16., 66., p.x) * ground(p)) * reach(p, vec2(uSun.x == 0. ? 1e-5 : uSun.x, uSun.y == 0. ? 1e-5 : uSun.y) / max(uSun.z, .02)); }
float skyPart(vec3 p, vec3 n) {
  float up = max(frontOf(p.x).x - p.z, .5), h = underTier(p); vec2 a = normalize(vec2(EDGE - p.y, up)), b = normalize(vec2(-EDGE - p.y, up));
  if (h > 0. && abs(p.y) > abs(p.x) * .8) { vec2 c = normalize(vec2(h, max(tierLip(p.xy).low - p.z, .3))); if (p.y > 0.) a = vec2(min(a.x, -c.x), a.x < -c.x ? a.y : c.y); else b = vec2(max(b.x, c.x), b.x > c.x ? b.y : c.y); }
  float turn = max(atan(a.x, a.y) - atan(b.x, b.y), 0.), tall = length(vec2(max(abs(p.y) - EDGE, 0.), up)), w = ${f(fx0)} - p.x, far = w / length(vec2(w, tall));
  float open = turn > 0. ? max(0., .5 * (n.z * (a.x - b.x) + n.y * (b.y - a.y))) * (.5 + .5 * far) + turn * .159 * (n.x > 0. ? n.x * max(far, 0.) : -n.x * min(1., 1. + far)) : 0.;
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1. : 1., x = p.x * s; vec2 c = normalize(vec2(max(FOOT - x, 0.), max(${f(roof.deck.rear.at(-1)[2])} - p.z, .5))), e = normalize(vec2(max(${f(rim.at(-1)[0])} - x, .5), max(${f(rim.at(-1)[2])} - p.z, 0.)));
    if (e.x > c.x) open += max(0., .5 * (n.z * (e.x - c.x) + n.x * s * (c.y - e.y))) * (i == 0 ? 1. - turn * .318 : 1.);
  }
  return open;
}
float centre(vec3 p) { return 1.3 - (p.x > -12. ? .72 : .5) * smoothstep(8., 66., abs(p.x + 12.)) + .3 * smoothstep(12., 40., abs(p.y)); }
// 高い日の、メインの屋根の先の影の線から、日なたの側へ何 m か（y の向き）。低い日や、反対から来る日では 0。
float past(vec3 p) { if (uSunCol.r <= 0. || uSun.y >= 0. || uSun.z < .5) return 0.; vec2 k = uSun.xy / uSun.z; float t = (p.y + EDGE) / -k.y; return p.y + EDGE + k.y * (frontOf(p.x + k.x * t).y - p.z); }
float wing(vec3 p) { return abs(p.y) - (p.x > 0. && uSunCol.r > 1e-4 ? 40. * smoothstep(-4., 4., p.x * .69 - abs(p.y)) : 0.); }
float sides(vec3 p) {
  float side = abs(p.x) * .69 - abs(p.y); if (side < -4.) return 1.;
  return mix(1., p.x > 0. ? mix(1., .42, smoothstep(12., 31., p.z)) : mix(mix(.5, 1., smoothstep(-5., 5., past(p))), 1., smoothstep(11., 17., p.z)), smoothstep(-4., 4., side) * smoothstep(1., 3., p.z));
}
float cave(vec3 p) { return mix(1., .3, smoothstep(-1.5, 6., underTier(p))); }
float roofed(vec3 p) { return clamp((36.5 - p.z) * .18, 0., 1.) * clamp((p.z - 1.) * .5, 0., 1.) * (1. - (p.x > 0. ? .2 : 1.) * clamp((abs(p.x) * .69 - abs(p.y)) * .125 + .5, 0., 1.)); }
vec2 ambient(vec3 p, vec3 n) {
  float turn = dot(n.xy, inward(p.xy)), face = max(0., turn), day = step(1e-4, uSunCol.r);
  float dim = mix(.7, .15, day), back = max(dim + (1.35 - dim) * pow(.5 + .5 * turn, 1.4) + (n.z > 0. ? mix(mix(.18, mix(.1, -.45, day), smoothstep(19., 31., p.z)), -.18, ground(p)) * n.z : -.46 * n.z), .15) * (1. + .35 * day * smoothstep(30., 50., p.y));
  float shut = 1., rear = day * clamp(-1.7 * turn - .35, 0., 1.) * clamp(1.2 - 2. * n.z, 0., 1.), under_ = day * roofed(p);
  if (under_ > 0.) { float upper = clamp((p.z - 12.) * .125, 0., 1.); shut = (1. - .78 * under_ * upper * max(clamp((n.z - .3) * 2.5, 0., 1.) * clamp(1.2 - 2. * turn, 0., 1.), clamp(-2. * turn, 0., 1.))) * (1. - mix(.74, .42, upper) * rear * under_); }
  else if (rear > 0. && p.x < 0. && p.z > 2.) back += 3.2 * rear * clamp((20. - p.z) * .17, 0., 1.) * smoothstep(-3., 3., past(p));
  if (aloft(p)) return vec2(.5 * max(n.z, 0.) + .12 * face + .1, .55 - .35 * n.z + .4 * face);
  return mix(1., centre(p), max(n.z, 0.) * day * ground(p)) * shut * vec2(skyPart(p, n) + .045 * back * cave(p), back * cave(p)) * mix(mix(mix(vec2(2.2 - .8 * max(n.z, 0.), 2.6), vec2(1.3, 1.2), ground(p)), vec2(1.25, 1. + .4 * smoothstep(4., 40., p.z)), smoothstep(.1, .7, uFlood)), vec2(1., 4.), day) * (1. - mix(mix(.35, 0., smoothstep(.1, .7, uFlood)), .78, day) * smoothstep(29., 36.5, p.z) * smoothstep(EDGE, EDGE + 25., wing(p))) * (1. - .3 * day * smoothstep(14., 24., p.z) * smoothstep(EDGE, EDGE + 15., wing(p))) * (day > 0. ? sides(p) : 1.);
}
${list('vec3', 'AIM', groups.map(g => g.aim.toArray()))} ${list('float', 'POWER', groups.map(g => g.power))}
float floodlight(vec3 p, vec3 n) {
  float e = 0., h = underTier(p), over = h > .05 ? (tierLip(p.xy).low - p.z) / h : 99.;
  for (int i = 0; i < ${groups.length}; i++) { vec3 v = uLamp[i] - p; float r = length(v); e += POWER[i] * max(dot(n, v) / r, 0.) / max(r * r, 900.) * smoothstep(.25, .85, dot(-v / r, AIM[i])) * smoothstep(over + .05, over - .05, v.z / length(v.xy)); }
  return e * (uFlood > .95 ? 10000. : 7500.) * (p.z > .5 ? uStands * mix(1., .45, smoothstep(18., 38., p.z)) * mix(1., .3, smoothstep(50., 80., p.x)) : 1.);
}
vec3 indoor(vec3 p, vec3 n) { float h = underTier(p); return h < 0. ? vec3(0.) : uIndoor * vec3(1., .94, .82) * .05 * smoothstep(0., 7., h) * (uFlood > .5 ? 1.6 : 1.); }
vec3 veil(vec3 p) { return uFlood > .5 ? vec3(.0035, .0045, .006) * smoothstep(30., 130., distance(p, uEye)) : vec3(0.); }
vec3 farCrowd(vec3 p) { return vec3(mix(.6, 1.4, hash(floor(p.xy * 2.7) + .5))); }
float opening(vec3 p, vec3 r) { if (r.z < .02) return 0.; vec2 q = p.xy + r.xy * max(frontOf(p.x).x - p.z, 0.) / r.z; return max(smoothstep(1., -1., abs(q.y) - EDGE) * smoothstep(1., -1., q.x - ${f(fx0)}), smoothstep(-1., 1., -q.x - FOOT)); }
`

// 灯が隠れる割合（glow.js）。
export const hidden = `${places}
float hidden(vec3 lamp, vec3 eye) {
  float h = underTier(eye), rise = lamp.z - eye.z, up = rise / max(length(lamp.xy - eye.xy), 1.); if (rise <= .5) return 0.;
  return max(h > 0. ? smoothstep(-.02, .02, up - (tierLip(eye.xy).low - eye.z) / h) : 0., byFold(eye, (lamp.xy - eye.xy) / rise, rise - .5, 0.));
}`

const turn = 345.87 - 360, noon = [234 - turn, 66]
const suns = { day: noon, cloudy: noon, evening: [280 - turn, 6], dusk: [285 - turn, 1] }
export const shade = () => ({ glsl, lamps: groups.map(g => g.at), suns })
