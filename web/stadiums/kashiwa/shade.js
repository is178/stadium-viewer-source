import * as THREE from '../../vendor/three.used.min.js'
import { shapes } from './build.js'
import { decks, stadium } from './geometry.js'
import { lamps } from './lamps.js'
import { frontOf } from './pen.js'
import { cover, mastAt, mr, roof, visitor } from './roof.js'
import { bunches } from '../../src/detail/glow.js'

const f = x => x.toFixed(4), vector = v => new THREE.Vector3(...v), vec = v => `vec${v.length}(${v.map(f)})`, list = (type, name, items) => `const ${type} ${name}[${items.length}] = ${type}[${items.length}](${items.map(v => Array.isArray(v) ? vec(v) : f(v))});`
const { stands: S, rooms: { building: hut } } = stadium.shell, rear = S.rear.items, highest = ({ boards }) => Math.max(...boards.z)

const walls = { back: [rear.wall_back_rear, highest(roof.back)], mr: [rear.wall_mr_rear, Math.max(rear.wall_mr_rear.top, highest(mr))], visitor: [rear.wall_vd_rear, rear.wall_vd_rear.top], away: [rear.wall_away_rear, highest(visitor)], sunrise: [rear.wall_sun_rear, highest(roof.home)], terrace: [rear.wall_terrace_rear, rear.wall_terrace_rear.top] }
const tiers = Map.groupBy(S.tiers.items, ({ deck, rows }) => `${deck} ${deck === 'terrace' || deck === 'away' || deck === 'corner' || rows[0] === 1}`)
const wedges = [...tiers.values()].map(parts => {
  const deck = decks[parts[0].deck], rows = parts.flatMap(part => part.rows), [first, last] = [Math.min(...rows), Math.max(...rows)].map(row => deck.rows.get(row)), ends = parts.flatMap(part => part.edge), wall = !deck.rows.has(Math.max(...rows) + 1) && walls[deck.name]
  const slope = (last.floor - first.floor) / (last.at - first.at), from = parts[0].front ?? first.at - 0.55
  return { out: [-deck.c, -deck.s], s: [from, wall ? wall[0].s : last.at + (deck.name === 'ss' ? roof.wall.y + last.at : -0.75) * -1], u: [Math.min(...ends), Math.max(...ends)], low: first.floor + (from - first.at) * slope, slope, top: wall ? wall[1] : 0 }
})
wedges.push({ out: [0, -1], s: hut.y.map(y => -y), u: hut.x, low: hut.z[1], slope: 0, top: hut.z[1] })

const { x: [roofA, roofB], y: [lip, tail] } = roof.deck, under = y => cover(0, y).z, lean = (under(tail) - under(lip)) / (tail - lip)
const { screen } = roof, sides = screen.boards.items.map(([a, b]) => [a, b, ...screen.boards.z]), boards = [[...screen.y, ...screen.z], ...sides]
const { radius, frame, lamps: panel, feet } = roof.masts, masts = Object.keys(feet).map(name => ({ ...mastAt(name), foot: feet[name] }))

const total = lamps.reduce((sum, { power = 1 }) => sum + power, 0), groups = bunches(lamps, 30).map(({ at, aim, power }) => ({ at: vector(at), aim: vector(aim).sub(vector(at)).normalize(), power: power / total }))

const HALF = 128, FLAT = 1015, NEAREST = 1003, RED = 1028, far = new Float32Array(HALF * 2).fill(-1e3), forest = new THREE.DataTexture(far, HALF * 2, 1, RED, FLAT); forest.magFilter = forest.minFilter = NEAREST
const outside = []; shapes.build((name, points) => { if (/^far_(?!ground)/.test(name)) outside.push(points) }, false)
let cast
export function castFar([way, high]) {
  if (cast === `${way} ${high}`) return
  cast = `${way} ${high}`; far.fill(-1e3); const rad = Math.PI / 180, x = Math.cos(way * rad), y = Math.sin(way * rad), rise = Math.tan(high * rad), put = (k, v) => { if (k >= 0 && k < far.length && v > far[k]) far[k] = v }
  for (const points of outside) points.forEach((q, i) => {
    const p = points.at(i - 1), [a, b] = [p, q].map(e => ({ along: e.x * x + e.y * y, side: e.y * x - e.x * y + HALF, z: e.z })); if (a.along < 0 || b.along < 0) return
    const [c, d] = a.side < b.side ? [a, b] : [b, a], line = e => e.z - e.along * rise, wide = d.side - c.side
    put(Math.floor(c.side), line(c)); put(Math.floor(d.side), line(d)); for (let k = Math.ceil(c.side); k <= Math.floor(d.side); k++) { const v = line(c) + (line(d) - line(c)) * (k - c.side) / Math.max(wide, 1e-6); put(k, v); put(k - 1, v) }
  })
  forest.needsUpdate = true
}

const solid = `
const int WEDGES = ${wedges.length};
${list('vec4', 'OUT', wedges.map(w => [...w.out, ...w.s]))}
${list('vec4', 'SPAN', wedges.map(w => [...w.u, w.low, w.slope]))}
${list('float', 'TOP', wedges.map(w => w.top))}
float ground2(int i, float s) { float h = SPAN[i].z + (s - OUT[i].z) * SPAN[i].w; return s > OUT[i].w - .05 ? max(h, TOP[i]) : h; }
float over(int i, vec3 p, vec3 d, float reach, out float at) {
  vec2 n = OUT[i].xy, m = vec2(-n.y, n.x), q = vec2(dot(p.xy, n), dot(p.xy, m)), w = vec2(dot(d.xy, n), dot(d.xy, m)); w += step(abs(w), vec2(1e-5)) * 2e-5; at = 0.;
  vec2 a = (vec2(OUT[i].z, SPAN[i].x) - q) / w, b = (vec2(OUT[i].w, SPAN[i].y) - q) / w, near = min(a, b), away = max(a, b); float t0 = max(near.x, near.y), t1 = min(min(away.x, away.y), reach);
  if (t1 < max(t0, 0.) + .02) return 99.;
  float leave = p.z + d.z * t1 - ground2(i, q.x + w.x * t1), enter = t0 > 0. ? p.z + d.z * t0 - ground2(i, q.x + w.x * t0) : p.z - ground2(i, q.x - .1) + 1.;
  at = leave < enter ? t1 : max(t0, 0.); return min(leave, enter);
}
float toRoofPlane(vec3 p, vec3 d) { float t = (${f(under(0 + lip) - lean * lip)} + ${f(lean)} * p.y - p.z) / (d.z - ${f(lean)} * d.y); return t > 0. ? t : -1.; }
float edge2(vec2 q) { return min(min(q.x - ${f(roofA)}, ${f(roofB)} - q.x), min(${f(lip)} - q.y, q.y - ${f(tail)})); }`

const glsl = `${solid}
uniform highp sampler2D uFar;
${list('vec4', 'BOARD', boards)}
${list('vec4', 'MAST', masts.map(({ foot, a }) => [...foot, ...a]))}
${list('float', 'LOW', masts.map(({ low }) => low))}
float bowl(vec2 p) { float main = p.x > ${f(frontOf('ss_rail').right)} && p.x < ${f(frontOf('ss_rail').left)} ? ${f(frontOf('ss_rail').s)} : ${f(frontOf('mr_fence').s)}; return max(p.x > 0. ? p.x - ${f(frontOf('away_glass').s)} : -p.x - ${f(frontOf('terrace_glass').s)}, p.y < 0. ? -p.y - main : p.y - ${f(frontOf('back_fence').s)}); }
float pass(float d, float t) { float soft = .02 + .0047 * t; return smoothstep(-soft, soft, d); }
float masted(vec3 p, vec3 d) {
  float lit = 1.; vec2 k = d.xy;
  for (int i = 0; i < ${masts.length}; i++) {
    vec2 to = MAST[i].xy - p.xy; float t = dot(to, k) / dot(k, k); if (t < 1.) continue;
    float z = p.z + d.z * t, off = abs(to.x * k.y - to.y * k.x) / length(k), low = LOW[i]; if (off > 6.) continue;
    lit *= 1. - (1. - pass(off - (${f(radius[0])} - ${f(radius[1])} * z), t)) * step(z, low + ${f(roof.masts.walks[1])});
    vec2 a = MAST[i].zw, b = vec2(a.y, -a.x); float turn = dot(k, a); if (abs(turn) < .02) continue;
    float s = (dot(to, a) + ${f(panel.out[1])}) / turn, side = abs(dot(p.xy + k * s - MAST[i].xy, b)) - ${f(frame.wide / 2)}, up = p.z + d.z * s - low;
    lit *= 1. - .72 * (1. - pass(max(side, abs(up - ${f(panel.high / 2 - 0.05)}) - ${f(panel.high / 2 + 0.35)}), s));
  }
  return lit;
}
float beam(vec3 p) {
  if (uSunCol.r <= 0.) return 0.;
  if (abs(p.x) > 90. || abs(p.y) > 78.) return 1.;
  vec3 d = uSun; float lit = 1., at, t = toRoofPlane(p, d);
  if (t > 0.) lit *= pass(-edge2(p.xy + d.xy * t), t);
  for (int i = 0; i < WEDGES; i++) { if (lit < .01) return 0.; float room = over(i, p, d, 1e4, at); if (room < 9.) lit *= pass(room, at); }
  if (d.x > .02) for (int i = 0; i < ${boards.length}; i++) { t = (${f(screen.x[0])} - p.x) / d.x; if (t > 0.) { vec2 q = p.yz + d.yz * t; lit *= pass(max(max(BOARD[i].x - q.x, q.x - BOARD[i].y), max(BOARD[i].z - q.y, q.y - BOARD[i].w)), t); } }
  lit *= masted(p, d);
  vec2 k = normalize(d.xy); float side = p.y * k.x - p.x * k.y + ${f(HALF)}, foot = p.z - dot(p.xy, k) * d.z / length(d.xy); int j = int(side);
  if (j >= 0 && j < ${HALF * 2}) lit *= smoothstep(-.4, .4, foot - texelFetch(uFar, ivec2(j, 0), 0).r);
  return lit;
}
vec3 castAt = vec3(1e6); float castLit = 0.;
float sunlit(vec3 p) { vec3 d = p - castAt; if (dot(d, d) > 1e-8) { castAt = p; castLit = beam(p); } return castLit; }
vec3 farCrowd(vec3 p) { float guest = max(step(${f(frontOf('away_glass').s)}, p.x), step(${f(frontOf('ss_rail').left)}, p.x) * step(p.y, 0.)); float far = smoothstep(20., 90., distance(p, uEye)); return mix(vec3(1.), mix(vec3(1.03, 1.02, .42), vec3(.68, .84, 1.05), guest), far) * mix(1., uSunCol.r > 0. ? .45 : uFlood > .95 ? 2. : uFlood > .3 ? 1.5 : .55, far); }
vec3 side2(vec3 a, vec3 b) { float x = dot(a, b), y = abs(x), v = (.8543985 + (.4965155 + .0145206 * y) * y) / (3.417594 + (4.1616724 + y) * y); return cross(a, b) * (x > 0. ? v : .5 * inversesqrt(max(1. - x * x, 1e-7)) - v); }
float seen(vec3 p, vec3 n, vec3 a, vec3 b, vec3 c, vec3 d) { a = normalize(a - p); b = normalize(b - p); c = normalize(c - p); d = normalize(d - p); vec3 v = side2(a, b) + side2(b, c) + side2(c, d) + side2(d, a); v *= sign(dot(v, a + c)); float l = length(v); return max(0., (l * l + dot(v, n)) / (l + 1.)); }
float lid(vec3 p, vec3 n) {
  if (p.y > -25. || p.y < ${f(roof.wall.y - 0.3)} || abs(p.x) > 60. || p.z > ${f(under(lip))}) return 0.;
  float back = ${f(roof.wall.y)}, foot = min(p.z, 8.);
  return min(1., seen(p, n, vec3(${f(roofA)}, ${f(lip)}, ${f(under(lip))}), vec3(${f(roofB)}, ${f(lip)}, ${f(under(lip))}), vec3(${f(roofB)}, back, ${f(under(roof.wall.y))}), vec3(${f(roofA)}, back, ${f(under(roof.wall.y))}))
    + (p.y > back + .1 ? seen(p, n, vec3(${f(hut.x[0])}, back, foot), vec3(${f(hut.x[1])}, back, foot), vec3(${f(hut.x[1])}, back, ${f(under(roof.wall.y))}), vec3(${f(hut.x[0])}, back, ${f(under(roof.wall.y))})) : 0.));
}
// ピッチから客席に上がるにつれ、投光とスタンドからの照り返しを増やす。
float standGain(float z) { return smoothstep(.5, 3., z); }
vec2 ambient(vec3 p, vec3 n) {
  float face = max(0., dot(n.xy, inward(p.xy))), shut = lid(p, n);
  float sky = (.3 + .25 * n.z + .1 * face) * (1. - .92 * shut);
  float bounce = (.5 + .5 * face) * (.9 - .2 * n.z) * (1. - .45 * shut);
  if (uFlood > .95) bounce *= 1. + standGain(p.z) * (.5 + .5 * face);
  return vec2(sky, bounce) * (uSunCol.r > 0. ? 1.2 : 1.);
}
float opening(vec3 p, vec3 r) { float t = toRoofPlane(p, r); return smoothstep(0., .04, r.z) * (t > 0. && edge2(p.xy + r.xy * t) > 0. ? 0. : 1.); }
${list('vec3', 'AIM', groups.map(g => g.aim.toArray()))} ${list('float', 'POWER', groups.map(g => g.power))}
float floodlight(vec3 p, vec3 n) {
  float e = 0.; for (int i = 0; i < ${groups.length}; i++) { vec3 v = uLamp[i] - p; float r = length(v), t = toRoofPlane(p, v / r), lit = t > 0. ? smoothstep(.15, -.15, edge2(p.xy + v.xy / r * t)) : 1.; e += lit * POWER[i] * max(dot(n, v) / r, 0.) / max(r * r, 900.) * smoothstep(.25, .85, dot(-v / r, AIM[i])); }
  return e * (uFlood > .95 ? 10000. : 7500.) * mix(1., uStands, standGain(p.z));
}`

export const hidden = `${solid}
float blocked(vec3 lamp, vec3 eye) { vec3 d = lamp - eye; float r = length(d), t, at, shut = 0.; d /= r; t = toRoofPlane(eye, d); if (t > 0. && t < r) shut = smoothstep(-.1, .1, edge2(eye.xy + d.xy * t)); for (int i = 0; i < WEDGES; i++) shut = max(shut, smoothstep(.1, -.1, over(i, eye, d, r, at))); return shut; }
float hidden(vec3 lamp, vec3 eye) { return 1. - (1. - blocked(lamp, eye)) * (at.w > .5 && uFlood < .7 ? .12 : 1.); }`

const north = stadium.place.facing, day = [203.4 - north, 38.6]
export const suns = { day, cloudy: day, evening: [280 - north, 6], dusk: [285 - north, 1] }
export const shade = () => ({ glsl, lamps: groups.map(g => g.at), suns, uniforms: { uFar: { value: forest } } })
