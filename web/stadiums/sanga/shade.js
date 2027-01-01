import * as THREE from '../../vendor/three.used.min.js'
import { d, decks, stadium } from './geometry.js'
import { lamps } from './roof.js'
import { skylight, shadeFrame } from './skylight.js'
import { bunches } from '../../src/detail/glow.js'

const f = x => x.toFixed(4), vector = v => new THREE.Vector3(...v), list = v => v.map(f).join(', '), vec3 = v => `vec3(${list(v)})`
const { roof, stands: S } = stadium.shell, { axis_y: axis, half, corner: C, reach, deck: D, rim: K, walk: W, screens } = roof, root = Math.SQRT1_2, OUT = 21

const eight = (name, [x, y, sum]) => `float ${name}(vec2 p) { p = abs(p - vec2(0., ${f(axis)})); return max(max(p.x - ${f(x)}, p.y - ${f(y)}), (p.x + p.y - ${f(sum)}) * ${f(root)}); }`
const { main3: M3, main4: M4, balcony } = S, upper = stadium.plan.upper_front, across = ([x, y]) => Math.abs(x) + Math.abs(y - axis)
const tier = [d.upper_front_side, d.upper_front_back - axis, across(upper[3])], ledge = across([0, 0]) + (decks.ne.rows.get(1).at + decks.nw.rows.get(1).at - 2 * S.front.out) / 2 / root - axis
const places = `
const float LID = ${f(d.upper_front_bottom)}, FOOT = ${f(balcony.foot)}, EAVE = ${f(M4.eave.z[0])};
${eight('pastHole', [K.r, K.r - OUT, C.sum + K.d / root])}
${eight('pastTier', tier)}
${eight('pastWalk', [W.r[0], W.r[0] - OUT, C.sum + W.d[0] / root])}
float pastUpper(vec2 p) { return p.y < 0. && abs(p.x) < ${f(M3.x)} ? -p.y - ${f(d.upper_front_main)} : pastTier(p); }
float pastLedge(vec2 p) { return (abs(p.x) + abs(p.y - ${f(axis)}) - ${f(ledge)}) * ${f(root)}; }
float pastEave(vec2 p) { return min(-p.y - (abs(p.x) < ${f((M4.eave.x + M4.boxes.x[0]) / 2)} ? ${f(M4.eave.y)} : ${f(M4.boxes.y[0])}), ${f(M4.boxes.x[1])} - abs(p.x)); }`

const slope = (D.node - D.bend) / (reach.bend - reach.node), mid = [(half.mb + reach.node) / 2, (half.ns + reach.node - OUT) / 2], peak = mid.map(v => v + C.fold * root)
const fall = (D.node - slope * (peak[0] - reach.node) - D.peak) / (peak[1] - half.ns), ridge = (D.node - D.peak) / C.fold
const screen = key => { const { left: a, right: b, z } = screens[key], way = Math.sign(a[0]), sum = (across(a) + across(b)) / 2, side = p => Math.abs(p[0]) - Math.abs(p[1] - axis); return `{ float a = (${f(sum)} - (p.x + p.y - ${f(axis)}) * ${f(way)}) / ((k.x + k.y) * ${f(way)}); vec2 g = p.xy + k * a; if (a > 0.) lit *= step2(max(abs((g.x - g.y + ${f(axis)}) * ${f(way)} - ${f((side(a) + side(b)) / 2)}) - ${f(Math.abs(side(a) - side(b)) / 2)}, abs(p.z + a - ${f((z[1] + screens.case_low) / 2)}) - ${f((z[1] - screens.case_low) / 2)}), .1); }` }
const sunlit = `
${shadeFrame}
float step2(float d, float soft) { return smoothstep(-soft, soft, d); }
float bar(float d, float wide, float soft) { return step2(d + wide, soft) - step2(d - wide, soft); }
float glassed(vec3 p, vec2 k, float slant) {
  float side = p.y - ${f(axis)} + k.y * 25. > 0. ? 1. : -1.; vec2 o = vec2(-p.x, (p.y - ${f(axis)}) * side), h = vec2(-k.x, k.y * side);
  float z = ${f(D.node)} - ${f(slope)} * (o.x - ${f(reach.node)}) - p.z, e = 1. + ${f(slope)} * h.x, t = z / max(e, .05);
  t = min(t, (z - ${f(fall)} * (o.y - ${f(half.ns)})) / max(e + ${f(fall)} * h.y, .05));
  t = min(t, (${f(D.node)} - ${f(ridge * root)} * (o.x + o.y - ${f(C.sum)}) - p.z) / max(1. + ${f(ridge * root)} * (h.x + h.y), .05));
  if (t < 0.) return 1.;
  vec2 g = o + h * t, c = vec2(g.x - g.y - ${f(mid[0] - mid[1])}, g.x + g.y - ${f(C.sum)}) * ${f(root)}; float soft = .03 + .0047 * t * slant, hip = ${f(C.hip)} * (1. - c.y / ${f(C.fold)});
  float lit = step2(${f(reach.bend)} - g.x, soft) * step2(max(${f(half.ns)} - g.y, min(${f(C.fold)} - c.y, c.x + hip)), soft); if (lit <= 0.) return 0.;
  vec2 w = abs(h);
  lit *= clearFrame(p, k, soft);
  float under = ${f(D.node - W.low)} - ${f(slope)} * (g.x - ${f(reach.node)}), walk = pastWalk(p.xy + k * (t - under)) - ${f((W.r[1] - W.r[0]) / 2)};
  return lit * ${f(roof.glass.through)} * exp(-w.y * .06) * (1. - .6 * bar(walk, ${f((W.r[1] - W.r[0]) / 2)}, soft));
}
float beam(vec3 p) {
  vec2 k = uSun.xy / max(uSun.z, .02), a = p.xy + k * (${f(K.top - K.tall)} - p.z), b = p.xy + k * (${f(K.top)} - p.z); float slant = length(vec3(k, 1.)), soft = .03 + .0047 * max(${f(K.top)} - p.z, 0.) * slant;
  if (p.z > ${f(K.top - 0.02)}) return 1.;
  float over = p.z > ${f(K.top - K.tall)} ? pastHole(b) : max(pastHole(a), pastHole(b)), lit = step2(-over, soft);
  if (lit < 1. && b.x < ${f(-mid[0])}) lit = max(lit, step2(over - .5, soft) * glassed(p, k, slant));
  if (lit <= 0.) return 0.;
  if (p.z < ${f(d.upper_front_top)}) { vec2 g = p.xy + k * (LID - p.z), h = p.xy + k * (${f(d.upper_front_top)} - p.z); lit *= step2(-max(p.z < LID ? pastUpper(g) : -1., pastUpper(p.xy) < 0. ? pastUpper(h) : -1.), .05); }
  if (p.z < ${f(W.low - 1)}) { float a = pastWalk(p.xy + k * (${f(W.low)} - p.z)), b = pastWalk(p.xy + k * (${f((W.high + W.lamp_beam.z) / 2)} - p.z)), h = length(k) * .1 + .075; lit *= (1. - bar(a, h, soft)) * (1. - bar(a - ${f(W.r[1] - W.r[0])}, h, soft)) * (1. - bar(b + ${f(W.r[0] - (W.top.r + W.lamp_beam.r) / 2)}, h, soft)); }
  if (p.z < FOOT && pastLedge(p.xy) > 0.) lit *= step2(-pastLedge(p.xy + k * (FOOT - p.z)), .05);
  if (p.y < -55. && p.z < EAVE) lit *= step2(-pastEave(p.xy + k * (EAVE - p.z)), .05);
  if (p.z < ${f(d.front_wall_top)} && bowl(p.xy) < 0.) lit *= step2(-bowl(p.xy + k * (${f(d.front_wall_top)} - p.z)), .05);
  ${['ne', 'sw'].map(screen).join('\n  ')}
  return lit;
}
vec3 castAt = vec3(1e6); float castLit = 0.;
float direct(vec3 p) { vec3 d = p - castAt; if (dot(d, d) > 1e-8) { castAt = p; castLit = beam(p); } return castLit; }
bool seated(vec3 p) { return p.z > .5 && p.z < 25. && bowl(p.xy) > 0.; }
vec3 indoor(vec3 p, vec3 n) {
  float s = dot(n, uSun);
  if (uSunCol.r > 0.) return seated(p) ? uSunCol * .2 * (1. - max(s, 0.)) * (1. - .6 * max(n.z, 0.)) * smoothstep(.7, .2, -n.z) * direct(p) : vec3(0.);
  return uFlood > .3 && uFlood < .5 && p.z > 22. && s > 0. ? vec3(4., 2.4, 1.2) * s * direct(p) : vec3(0.);
}
float sunlit(vec3 p) { return uSunCol.r > 0. ? direct(p) * (seated(p) ? 1.55 : 1.) : 0.; }`

const cage = 2.4, spots = lamps.map(lamp => ({ ...lamp, power: Math.abs(lamp.at[0]) > 60 ? cage : 1 })), total = spots.reduce((sum, { power }) => sum + power, 0), groups = bunches(spots, 30).map(({ at, aim, power }) => ({ at, aim: vector(aim).sub(vector(at)).normalize().toArray(), power: power / total }))

const glsl = `
${places}
float bowl(vec2 p) { return max(abs(p.x) - ${f(d.front_wall_side)}, p.y < 0. ? -p.y - ${f(d.front_wall_main)} : p.y - ${f(d.front_wall_back)}); }
${sunlit}
vec3 side2(vec3 a, vec3 b) { float x = dot(a, b), y = abs(x), v = (.8543985 + (.4965155 + .0145206 * y) * y) / (3.417594 + (4.1616724 + y) * y); return cross(a, b) * (x > 0. ? v : .5 * inversesqrt(max(1. - x * x, 1e-7)) - v); }
vec3 lens(vec3 a, vec3 b, vec3 c, vec3 d) { a = normalize(a); b = normalize(b); c = normalize(c); d = normalize(d); return side2(a, b) + side2(b, c) + side2(c, d) + side2(d, a); }
float seen(vec3 v, vec3 n) { float l = length(v); return max(0., (l * l + dot(v, n)) / (l + 1.)); }
const vec4 HOLE = vec4(${list([K.r - 1, K.r - OUT - 0.7, K.top - 0.4, axis])});
float brow(vec3 p) {
  float a = pastUpper(p.xy), b = pastLedge(p.xy), lid = min(p.z < LID && a > 0. ? (LID - p.z) / a : 99., p.z < FOOT && b > 0. ? (FOOT - p.z) / b : 99.);
  if (p.y < -55. && p.z < EAVE) { a = pastEave(p.xy); if (a > 0.) lid = min(lid, (EAVE - p.z) / a); }
  return lid;
}
vec2 skyPart(vec3 p, vec3 n) {
  vec3 o = vec3(p.x, p.y - HOLE.w, p.z); float glass = 0., hole = seen(lens(vec3(-HOLE.xy, HOLE.z) - o, vec3(HOLE.x, -HOLE.y, HOLE.z) - o, HOLE.xyz - o, vec3(-HOLE.x, HOLE.yz) - o), n);
  if (p.x < 0.) glass = seen(lens(vec3(-89.5, -38., 25.) - o, vec3(-62., -34., 26.8) - o, vec3(-62., 34., 26.8) - o, vec3(-89.5, 38., 25.) - o), n);
  float lid = brow(p); if (lid > 90.) return vec2(hole, glass);
  vec2 far = abs(o.xy) + HOLE.xy, near = max(abs(o.xy) - HOLE.xy, .5); float up = HOLE.z - p.z, low = up / max(far.x * step(HOLE.x, abs(p.x)), far.y), high = up / length(near), open = smoothstep(low * .8, max(high, low * 1.2), lid);
  return vec2(hole, glass) * open;
}
float high(vec3 p) { return smoothstep(8.5, 11., p.z); }
vec2 ambient(vec3 p, vec3 n) {
  float turn = dot(n.xy, inward(p.xy)), away = bowl(p.xy) < 0. ? max(0., -turn) : 0., face = max(turn, away), cave = mix(.42, 1., smoothstep(.1, 1.6, brow(p))), back = (mix(.18, 1., max(0., face)) + .45 * max(-n.z, 0.)) * cave; vec2 sky = skyPart(p, n);
  bool day = uSunCol.r > 0.; if (day && seated(p)) back -= .12 * cave * smoothstep(.1, -.4, turn) * (1. - max(-n.z, 0.)); back *= day ? 2.1 * mix(1.05, .85, high(p)) * (1. + mix(dot(n.xy * vec2(.45, .8), normalize(uSun.xy)), .6, away)) : mix(1.5, .45, high(p));
  return vec2((sky.x + sky.y * .3 + .03 * cave) * 1.1, back + (uFlood > .5 ? 0. : .5 * sky.y));
}
float opening(vec3 p, vec3 r) {
  if (r.z < .02) return 0.; vec2 k = r.xy / r.z; if (p.z > HOLE.z) return smoothstep(0., .04, r.z);
  if (p.z < LID && pastUpper(p.xy + k * (LID - p.z)) > 0.) return 0.;
  vec2 q = p.xy + k * (HOLE.z - p.z); return max(smoothstep(2., -2., pastHole(q)), .5 * smoothstep(2., -2., max(abs(q.y - HOLE.w) - 38., max(q.x + 62., -90. - q.x))));
}
const vec3 AIM[${groups.length}] = vec3[${groups.length}](${groups.map(g => vec3(g.aim))}); const float POWER[${groups.length}] = float[${groups.length}](${groups.map(g => f(g.power))});
float floodlight(vec3 p, vec3 n) {
  float e = 0., over = brow(p); for (int i = 0; i < ${groups.length}; i++) { vec3 v = uLamp[i] - p; float r = length(v); e += POWER[i] * max(dot(n, v) / r, 0.) / max(r * r, 3600.) * smoothstep(-.4, .85, dot(-v / r, AIM[i])) * smoothstep(over + .05, over - .05, v.z / length(v.xy)); }
  return e * (uFlood > .95 ? 17600. : 13200.) * (p.z > .5 ? uStands * mix(.92, .25, high(p)) : 1.);
}`

const north = 356.07, suns = { day: [232 - north, 42], cloudy: [232 - north, 42], evening: [292 - north, 6], dusk: [285 - north, 1] }
export const hidden = `${places}
float hidden(vec3 lamp, vec3 eye) { vec3 v = lamp - eye; vec2 k = v.xy / max(v.z, .1); return max(eye.z < LID ? smoothstep(-.2, .2, pastUpper(eye.xy + k * (LID - eye.z))) : 0., eye.y < -55. && eye.z < EAVE ? smoothstep(-.2, .2, pastEave(eye.xy + k * (EAVE - eye.z))) : 0.); }`
export const shade = () => ({ glsl, lamps: groups.map(g => vector(g.at)), suns, ...skylight() })
