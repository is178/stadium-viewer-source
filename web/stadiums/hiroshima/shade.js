import * as THREE from '../../vendor/three.used.min.js'
import { decks, stadium } from './geometry.js'
import { lamps } from './lamps.js'
import { canopyBars as bars, cover, deckAt } from './roof.js'
import { bunches } from '../../src/detail/glow.js'

const f = x => x.toFixed(4), vector = v => new THREE.Vector3(...v), list = v => v.map(f).join(', '), vec3 = v => `vec3(${list(v)})`
const { roof, stands: S, rooms } = stadium.shell, { edge, canopy, wing, north_wall: wall, screens, masts, south } = roof
const [southX, northX] = edge.x, rim = edge.y[0][1]

// 1段目：屋根の下の面の高さ、端へ下がる傾き、後ろの縁の y。2段目：2層の段の後ろの縁の y と高さ（メイン、バック）。
const swell = canopy.x[0] - 0.5, FROM = -100, STEP = 0.5, COUNT = 366, FLAT = 1015, NEAREST = 1003, RGBA = 1023
const along = (line, x) => { const i = Math.max(1, line.findIndex(([v]) => v >= x)), [p, q] = [line[i - 1], line[i]]; return p[1] + (q[1] - p[1]) * Math.min(1, Math.max(0, (x - p[0]) / (q[0] - p[0]))) }
const outer = x => { const far = x < southX || x > northX ? south.side : rim; if (!cover(x, far + 0.01)) return far; let [a, b] = [far, 110]; while (b - a > 1e-3) { const m = (a + b) / 2; if (cover(x, m)) a = m; else b = m } return a }
const rows = [...decks.back_upper.rows.values()], first = rows[0], last = rows.at(-1), rise = (last.floor - first.floor) / (last.at - first.at), treadAt = y => first.floor + (y - first.at) * rise
const back = [...S.upper_rear.back].sort((a, b) => a[0] - b[0]), { broadcast: box, corner_deck: deck } = rooms, within = ([a, b]) => x => x >= a && x <= b
const rears = x => {
  const y = along(back, x), own = [y - 0.5, treadAt(y - 0.5) + 0.62], behind = within(box.x)(x) ? [box.front, box.z[1]] : box.wings.some(w => within(w)(x)) ? [box.wing_front, box.wing_top] : own
  return [...behind, ...own]
}
const table = new Float32Array(COUNT * 8)
for (let i = 0; i < COUNT; i++) {
  const x = FROM + i * STEP, held = Math.min(roof.north.line.at(-1)[0], Math.max(south.line[0][0], x)), steep = x < held ? 57 * (held - x) : x > held ? 2 * (x - held) : 0
  table.set([deckAt(held, 0) - steep, (deckAt(held, rim) - deckAt(held, rim + 10)) / 10, outer(x), x < swell ? 0 : 1.2], i * 4); table.set(rears(x), (COUNT + i) * 4)
}
const form = new THREE.DataTexture(table, COUNT, 2, RGBA, FLAT); form.magFilter = form.minFilter = NEAREST; form.needsUpdate = true

const total = lamps.reduce((sum, { power = 1 }) => sum + power, 0), groups = bunches(lamps, 30).map(({ at, aim, power }) => ({ at, aim: vector(aim).sub(vector(at)).normalize().toArray(), power: power / total }))

const { roof: hut } = deck, F = S.upper_front, T = S.terrace_front, [sideNear, sideFar] = S.upper_sides.south, lean = (sideFar[0] - sideNear[0]) / (sideFar[1] - sideNear[1])
const [, , , , [backX, backY], [foreX, longY], [bendX], [endX, endY]] = stadium.plan.terrace_front, long = stadium.dims.front_wall_long.value, side = stadium.dims.front_wall_side.value, SLIM = 0.1
const stairs = [...decks.south.rows.values()], foot = stairs[0], climb = (stairs.at(-1).floor - foot.floor) / (stairs.at(-1).at - foot.at), flank = S.south_back.end + 0.15
const slopes = (at, deck, ...marks) => marks.slice(1).map((m, i) => { const [p, q] = [deck.rows.get(marks[i]), deck.rows.get(m)]; return `${f(p.floor)} + (${at} - ${f(p.at)}) * ${f((q.floor - p.floor) / (q.at - p.at))}` })
const chop = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; return `dot(vec2(p.x, q), vec2(${f(n[0])}, ${f(n[1])})) - ${f(n[0] * a[0] + n[1] * a[1])}` }
const places = `
const float LID = ${f(T.under)}, DECK = ${f(F.under)}, FACE = ${f(F.face)};
float pastTerrace(vec2 p) { float q = abs(p.y); return max(max(q - ${f(longY)}, p.x - ${f(backX)}), max(${chop([bendX, longY], [endX, endY])}, ${chop([backX, backY], [foreX, longY])})); }
float pastUpper(vec2 p) { float q = abs(p.y); return min(q - FACE, min(p.x - ${f(sideNear[0])} - (q - FACE) * ${f(lean)}, ${f(S.upper_sides.north[0][0])} - p.x)); }`

const HOLE = [southX - 6, edge.south_z - 1, northX, edge.north_z + 1.5]
const gutter = (1 - roof.south_ribs.canopy) * bars.ribs.step + 0.38
const sunlit = `
uniform highp sampler2D uForm;
vec4 row(float x, int k) { float u = clamp((x - ${f(FROM)}) * ${f(1 / STEP)}, 0., ${f(COUNT - 1.001)}); int i = int(u); return mix(texelFetch(uForm, ivec2(i, k), 0), texelFetch(uForm, ivec2(i + 1, k), 0), u - float(i)); }
float step2(float d, float soft) { return smoothstep(-soft, soft, d); }
float bar(float d, float wide, float soft) { soft += .02; return step2(d + wide, soft) - step2(d - wide, soft); }
float near(float v, float first, float step) { return abs(mod(v - first + step * .5, step) - step * .5); }
float beside(vec2 p, vec2 k, vec3 a, vec3 b, float r) { vec2 s = a.xy - k * a.z, e = b.xy - k * b.z - s, d = p - s; float t = clamp(dot(d, e) / dot(e, e), 0., 1.), h = mix(a.z, b.z, t); return 1. - bar(length(d - e * t), r, .003 * h * length(vec3(k, 1.))); }
float behind2(vec3 p, vec2 k, float w) {
  float y = p.y * w, v = k.y * w; if (v < .02) return 0.; vec4 r; float t = 0.; int i = 0;
  if (y < FACE) { t = (FACE - y) / v; float x = p.x + k.x * t, z = p.z + t; if (x > ${f(sideNear[0])} && z > DECK && z < ${f(F.top)}) return 0.; }
  for (; i < 4; i++) { r = row(p.x + k.x * t, 1); t = ((w < 0. ? r.x : r.z) - y) / v; }
  float x = p.x + k.x * t, lit = 1.;
  if (x > ${f(sideFar[0])}) return step2(p.z + t - (w < 0. ? r.y : r.w), .1);
  float cut = (${f(sideNear[0])} + (y - FACE) * ${f(lean)} - p.x) / (k.x - v * ${f(lean)}), at = y + v * cut;
  if (cut > 0. && at > FACE && at < ${f(sideFar[1])} && p.z + cut > DECK) lit *= step2(p.z + cut - ${f(first.floor + 1.15)} - (at - ${f(first.at)}) * ${f(rise)}, .1);
  float low = (${f(deck.rear[0][1] - deck.rear[0][0])} - y + p.x) / (v - k.x); if (low > 0.) lit *= step2(p.z + low - ${f(deck.low)}, .1);
  low = (${f(hut.ridge[0][1] - hut.ridge[0][0])} - y + p.x) / (v - k.x); if (low > 0. && abs(p.x + k.x * low - ${f((hut.ridge[0][0] + hut.ridge[1][0]) / 2)}) < ${f((hut.ridge[0][0] - hut.ridge[1][0]) / 2)}) lit *= step2(p.z + low - ${f(hut.peak)}, .1);
  if (y < ${f(flank)}) { low = (${f(flank)} - y) / v; x = p.x + k.x * low; if (low > .5 && x < ${f(-foot.at)}) lit *= step2(p.z + low - ${f(foot.floor + 0.28)} + (x + ${f(foot.at)}) * ${f(climb)}, .1); }
  return lit;
}
float ceiling(vec3 p, vec2 k) {
  float t = 41.5 - p.z;
  for (int i = 0; i < 8; i++) {
    vec2 q = p.xy + k * t; float u = (q.x - ${f(FROM)}) * ${f(1 / STEP)}, h = clamp(u, 0., ${f(COUNT - 1.001)}), side = abs(q.y) - ${f(rim)}; int j = int(h);
    vec4 a = texelFetch(uForm, ivec2(j, 0), 0), b = texelFetch(uForm, ivec2(j + 1, 0), 0) - a; float beyond = u - float(j);
    float z = a.x + b.x * beyond - (a.y + b.y * (h - float(j))) * max(side, 0.), up = b.x * ${f(1 / STEP)} * k.x - (side > 0. ? a.y * k.y * sign(q.y) : 0.);
    t -= (p.z + t - z) / max(1. - up, .2);
  }
  return t;
}
float beam(vec3 p) {
  if (uSunCol.r <= 0.) return 0.;
  vec2 k = uSun.xy / max(uSun.z, .02), q; float slant = length(vec3(k, 1.)); vec4 r = row(p.x, 0);
  if (p.z > r.x - r.y * max(abs(p.y) - ${f(rim)}, 0.) + .03) return 1.;
  float t = ceiling(p, k);
  q = p.xy + k * t; float soft = .06 + .0047 * t * slant, y = abs(q.y), v = k.y * sign(q.y), across = step2(${f(rim)} - max(v, 0.) * ${f(edge.band)} - y, soft), lit = across * step2(q.x - ${f(southX)}, soft) * step2(${f(northX)} - q.x, soft);
  float roofed = across * step2(${f(southX)} - q.x, soft) * step2(q.x - ${f(canopy.x[0])}, soft);
  if (roofed > 0.) { vec2 s = abs(k); lit += roofed * ${f(canopy.through)} * (1. - bar(near(q.y - k.y * .37, 0., ${f(bars.ribs.step)}), ${f(bars.ribs.width / 2)} + s.y * .37, soft)) * (1. - bar(near(q.y - k.y * .29, ${f(gutter)}, ${f(bars.gutters.step)}), ${f(bars.gutters.width / 2)} + s.y * .13, soft)) * (1. - bar(near(q.x - k.x * .2, ${f(bars.purlins.x[0])}, ${f(bars.purlins.x[0] - bars.purlins.x[1])}), ${f(bars.purlins.width / 2)} + s.x * .13, soft)); }
  if (lit > 0.) lit *= 1. - max(bar(q.x - ${f(southX - 0.58)} - k.x * .05, .08 + abs(k.x) * .15, soft), bar(q.x - ${f(southX)} - k.x * .26, .06 + abs(k.x) * .14, soft));
  if (lit < .99) { vec2 g = q.x < ${f(swell)} ? q : q - k * .8; r = row(g.x, 0); if (g.x < ${f(wall.side_from)} && abs(g.y) > r.z - r.w) lit = max(lit, behind2(p, k, sign(k.y))); }
  if (lit <= 0.) return 0.;
  if (p.z < DECK) { vec2 g = p.xy + k * (DECK - p.z); lit *= step2(-pastUpper(g), .1); }
  { float top = pastTerrace(p.xy) < 0. ? ${f(T.top)} : LID; if (p.z < top) lit *= step2(-pastTerrace(p.xy + k * (top - p.z)), .1); }
  if (p.z < ${f(S.front.side.outer)}) { vec2 g = p.xy + k * max(${f(S.front.long.outer)} - p.z, 0.), h = p.xy + k * (${f(S.front.side.outer)} - p.z); lit *= step2(max(${f(long)} - abs(g.y), abs(p.y) - ${f(long - SLIM)}), .05) * step2(max(${f(side)} - abs(h.x), abs(p.x) - ${f(side - SLIM)}), .05); }
  if (k.x < 0.) { float a = (${f(screens.north.x + 1)} - p.x) / k.x, c = (${f(screens.south.x)} - p.x) / k.x; if (a > 0.) lit *= step2(max(abs(p.y + k.y * a) - ${f(screens.north.y[1])}, abs(p.z + a - ${f((screens.north.z[0] + screens.north.z[1]) / 2)}) - ${f((screens.north.z[1] - screens.north.z[0]) / 2)}), .1); if (c > 0.) lit *= step2(max(abs(p.y + k.y * c - ${f((screens.south.y[0] + screens.south.clock[1]) / 2)}) - ${f((screens.south.clock[1] - screens.south.y[0]) / 2)}, abs(p.z + c - ${f((screens.south.z[0] + screens.south.z[1]) / 2)}) - ${f((screens.south.z[1] - screens.south.z[0]) / 2)}), .1 + .003 * c); }
  vec2 g = p.xy - k * p.z; ${masts.south.map(([a, b]) => [-1, 1].map(s => `lit *= beside(g, k, ${vec3([a[0], s * a[1], a[2]])}, ${vec3([b[0], s * b[1], b[2]])}, ${f(masts.radius)});`).join(' ')).join(' ')}
  return lit;
}
vec3 castAt = vec3(1e6); float castLit = 0.;
float direct(vec3 p) { vec3 d = p - castAt; if (dot(d, d) > 1e-8) { castAt = p; castLit = beam(p); } return castLit; }
float end2(vec2 p) { return smoothstep(-.05, .05, abs(p.x) / 58. - abs(p.y) / 40.); }
float sunlit(vec3 p) { return direct(p) * (p.z > .5 && p.z < 30. && bowl(p.xy) > 0. ? mix(p.y < 0. ? 1.9 : 1.5, p.x > 0. ? 1.35 : 1.2, end2(p.xy)) : 1.); }`

const glsl = `
const vec4 HOLE = vec4(${list(HOLE)});
${places}
float bowl(vec2 p) { return max(abs(p.x) - ${f(side)}, abs(p.y) - ${f(long)}); }
${sunlit}
vec3 side2(vec3 a, vec3 b) { float x = dot(a, b), y = abs(x), v = (.8543985 + (.4965155 + .0145206 * y) * y) / (3.417594 + (4.1616724 + y) * y); return cross(a, b) * (x > 0. ? v : .5 * inversesqrt(max(1. - x * x, 1e-7)) - v); }
vec3 hole(vec3 p) {
  vec3 a = normalize(vec3(HOLE.x, -${f(rim)}, HOLE.y) - p), b = normalize(vec3(HOLE.z, -${f(rim)}, HOLE.w) - p), c = normalize(vec3(HOLE.z, ${f(rim)}, HOLE.w) - p), d = normalize(vec3(HOLE.x, ${f(rim)}, HOLE.y) - p);
  return side2(a, b) + side2(b, c) + side2(c, d) + side2(d, a);
}
float brow(vec3 p) { float a = pastUpper(p.xy), b = pastTerrace(p.xy); return min(p.z < DECK && a > 0. ? (DECK - p.z) / a : 99., p.z < LID && b > 0. ? (LID - p.z) / b : 99.); }
float cave(vec3 p) { return mix(.42, 1., smoothstep(.1, 1.6, brow(p))); }
float skyPart(vec3 p, vec3 n) {
  vec3 v = hole(p); float l = length(v), e = max(0., (l * l + dot(v, n)) / (l + 1.)), lid = brow(p); if (lid > 90.) return e;
  vec2 far = abs(p.xy) + vec2(${f((northX - southX) / 2)}, ${f(rim)}), near = max(abs(p.xy) - vec2(${f(northX)}, ${f(rim)}), .5); float up = 36. - p.z, low = up / max(far.x * step(${f(northX)}, abs(p.x)), far.y), high = up / length(near);
  return e * smoothstep(low * .8, max(high, low * 1.2), lid);
}
float level(vec3 p) { return smoothstep(${f(S.floor_3f.floor - 0.5)}, ${f(S.floor_3f.floor)}, p.z) * step(p.z, DECK) * (p.x > ${f(-side)} || abs(p.y) > ${f(flank)} ? 1. : 0.); }
float shadow(vec3 p) {
  vec4 side = mix(p.y > 0. ? vec4(.22, .15, .2, 1.1) : vec4(.7, .75, .5, 2.2), p.x > 0. ? vec4(.62, .75, 1., 1.) : vec4(mix(.2, .45, smoothstep(3., 7., p.z)), .52, .85, .85), end2(p.xy));
  return mix(mix(mix(side.x, side.y, smoothstep(7.5, 9.5, p.z)), side.z, smoothstep(14., 15., p.z)), side.w, smoothstep(23., 29., p.z));
}
float tread(vec3 p) {
  if (p.z > DECK && pastUpper(p.xy) > 0.) return ${f(first.floor)} + (abs(p.y) - ${f(first.at)}) * ${f(rise)};
  vec2 q = abs(p.xy); float d = (q.x + q.y) * .70711; return ${[slopes('q.y', decks.main, 1, 14, 24), slopes('q.x', decks.south, 7, 14, 25, 48), slopes('d', decks.se, 7, 14, 24)].flat().reduce((a, b) => `max(${a}, ${b})`)};
}
bool person = false;
float leaning(vec3 p, vec3 n) {
  if (uSunCol.r <= 0. || person || p.z < .5 || bowl(p.xy) < .5) return 0.;
  if (p.z > DECK && pastUpper(p.xy) > 0.) { vec4 r = row(p.x, 1); if (abs(p.y) > (p.y < 0. ? r.x : r.z) + .15) return 0.; }
  float high = p.z - tread(p); return high > -.3 && high < .9 ? smoothstep(.03, .2, abs(n.z)) * smoothstep(.9, .8, n.z) * smoothstep(-.8, -.6, n.z) : 0.;
}
vec2 got = vec2(0.);
vec2 ambient(vec3 p, vec3 n) {
  float toward = dot(n.xy, inward(p.xy)), face = max(toward, 0.), deep = smoothstep(38., 88., max(abs(p.y), abs(p.x) - 18.)), under = smoothstep(18., 26., p.z), far = p.x > ${f(northX)} ? smoothstep(3., 18., p.x - ${f(northX)}) : 0.;
  bool day = uSunCol.r > 0.;
  float first = bowl(p.xy), back = mix(.22 + .13 * min(toward, 0.), .6, max(level(p), (day ? .9 : .45) * step(-.05, first) * smoothstep(.9, .5, first) * step(p.z, 2.4)));
  float open = smoothstep(.85, 1., n.z), dim = day && p.z > .5 && p.z < 30. && first > 0. ? mix(.78, 1., level(p)) : 1.;
  float lit = mix(1., .4, max(deep, far) * under); if (day && p.z > .5 && first > 0.) lit = mix(lit, shadow(p), smoothstep(.03, .2, n.z) * smoothstep(1., .98, n.z));
  if (n.z < 0.) dim *= mix(1., .5, leaning(p, n));
  return got = dim * vec2(skyPart(p, n) + .03 * cave(p), (mix(back, 1., face) + .45 * max(-n.z, 0.)) * cave(p) * lit * (uFlood > .5 ? 1. + .9 * under : 1.)) * (day ? vec2(p.z < .3 ? .54 : mix(.8, 1.08, open), mix(2.2, 1.85, under)) : vec2(p.z < .3 ? .6 : mix(1., 1.15, open), 1.));
}
vec3 indoor(vec3 p, vec3 n) {
  float lean = leaning(p, n); if (lean <= 0.) return vec3(0.);
  vec3 v = p - uEye; float r = length(v), glow = max(dot(v.xy, uSun.xy) / (r * length(uSun.xy)), 0.);
  float grey = p.z > DECK && pastUpper(p.xy) > 0. ? smoothstep(76., 84., abs(p.y)) : smoothstep(87., 95., -p.x);
  return lean * mix((uSky * got.x + uBounce * got.y) * mix(vec3(-.1, 0., -.3), mix(vec3(-1., -.36, -.25), vec3(-.33, -.27, -.43), grey), smoothstep(15., 60., r)), uSunCol * vec3(1., 1., .85) * uSun.z * (.07 + 1.1 * glow * glow) * smoothstep(.15, -.05, dot(n, uSun)), direct(p));
}
vec3 veil(vec3 p) { return uSunCol.r > 0. ? vec3(.0007, .0016, .0036) : vec3(0.); }
float opening(vec3 p, vec3 r) {
  if (r.z < .02) return 0.; vec2 k = r.xy / r.z; if (p.z > 34.) return smoothstep(0., .04, r.z);
  if (p.z < DECK && pastUpper(p.xy + k * (DECK - p.z)) > 0. || p.z < LID && pastTerrace(p.xy + k * (LID - p.z)) > 0.) return 0.;
  vec2 q = p.xy + k * (36. - p.z); return mix(.3, .03, level(p)) * smoothstep(3., -3., max(abs(q.y) - ${f(rim)}, max(q.x - HOLE.z, HOLE.x - q.x)));
}
vec2 crowdAmbient(vec3 p, vec3 n) { person = true; return ambient(p, n); }
float nearCrowd(vec3 p) { person = true; return 1.; }
float glare(vec3 p) { return uFlood < .8 ? .5 : 3.; }
const vec3 AIM[${groups.length}] = vec3[${groups.length}](${groups.map(g => vec3(g.aim))}); const float POWER[${groups.length}] = float[${groups.length}](${groups.map(g => f(g.power))});
float floodlight(vec3 p, vec3 n) {
  float e = 0., over = brow(p); for (int i = 0; i < ${groups.length}; i++) { vec3 v = uLamp[i] - p; float r = length(v); e += POWER[i] * max(dot(n, v) / r, 0.) / max(r * r, 900.) * smoothstep(.25, .85, dot(-v / r, AIM[i])) * smoothstep(over + .05, over - .05, v.z / length(v.xy)); }
  return e * (uFlood > .95 ? 10000. : 7500.) * (p.z > .5 ? uStands : 1.);
}`

const north = 18.3, suns = { day: [190, 30], cloudy: [190, 30], evening: [280 - north, 6], dusk: [285 - north, 1] }
export const hidden = `${places}
float hidden(vec3 lamp, vec3 eye) { vec3 v = lamp - eye; vec2 k = v.xy / max(v.z, .1); return max(eye.z < DECK ? smoothstep(-.2, .2, pastUpper(eye.xy + k * (DECK - eye.z))) : 0., eye.z < LID ? smoothstep(-.2, .2, pastTerrace(eye.xy + k * (LID - eye.z))) : 0.); }`
export const shade = () => ({ glsl, lamps: groups.map(g => vector(g.at)), suns, uniforms: { uForm: { value: form } } })
