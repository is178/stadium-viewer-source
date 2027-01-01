import * as THREE from '../../vendor/three.used.min.js'
import { d, decks, stadium } from './geometry.js'
import { lamps } from './lamps.js'
import { back, by, face, main, mainTop, north, screen, wall } from './roof.js'
import { bunches } from '../../src/detail/glow.js'

const f = x => x.toFixed(4), vector = v => new THREE.Vector3(...v), vec = list => `vec${list.length}(${list.map(f).join(', ')})`, last = list => list.at(-1)
const { stands: S, rooms: { family, around } } = stadium.shell
const total = lamps.reduce((sum, { power = 1 }) => sum + power, 0), groups = bunches(lamps, 30).map(({ at, aim, power }) => ({ at, aim: vector(aim).sub(vector(at)).normalize().toArray(), power: power / total }))

const line = ([a, p], [b, q]) => { const slope = (q - p) / (b - a); return [p - slope * a, slope] }
const lip = by(back.front[0]), tail = by(back.rear[0]), eaves = north.line[0], roofs = {
  main: { box: [-main.half, main.half, main.back[0], main.front[0] + main.fascia.out], low: [[main.front[0], main.front[1] - main.fascia.cap - main.fascia.drop], [main.back[0], mainTop(main.back[0]) - main.edge]], high: [main.front, main.back], along: 1 },
  back: { box: [...back.x, lip, tail], low: [[lip, back.under[0][1]], [tail, last(back.under)[1]]], high: [[lip, back.front[1]], [tail, back.rear[1]]], along: 1 },
  north: { box: [eaves[0], wall, ...north.y], low: [[eaves[0], eaves[1] - north.fascia], [wall, north.rear[1] - north.edge]], high: [eaves, [wall, north.rear[1]]], along: 0 }
}
const span = ({ box, low, high, along }) => `span(p, k, ${vec(box)}, ${vec(line(...low))}, ${vec(line(...high))}, ${f(along)})`, crate = (box, [z0, z1]) => `span(p, k, ${vec(box)}, ${vec([z0, 0])}, ${vec([z1, 0])}, 1.)`
const underside = ({ box: [x0, x1, y0, y1], low, along }) => { const [z0, slope] = line(...low), at = (x, y) => vec([x, y, z0 + slope * (along ? y : x)]); return `quad(p, ${at(x0, y0)}, ${at(x1, y0)}, ${at(x1, y1)}, ${at(x0, y1)})` }

const chairTop = (deck, high = d.chair_back_top) => { const rows = [...decks[deck].rows.values()]; return line(...[rows[0], last(rows)].map(({ at, floor }) => [at + d.eye_from_back, floor + high])) }
const upper = S.main_upper, NOSE = upper.front[1], SOFFIT = 0.8, floorOf = chairTop('main_upper', -SOFFIT)
const skyline = around.blocks.filter(([name]) => name.startsWith('far_block_sw')).map(([, corners, top]) => ({ box: [0, 1].flatMap(i => [Math.min, Math.max].map(pick => pick(...corners.map(c => c[i])))), top })), road = { y: around.viaduct.front[1][1], top: around.viaduct.fence }
const stands = {
  main: { at: ['p.x', '-p.y', 'k.x', '-k.y'], ends: [-upper.end[1], upper.end[1]], front: [d.front_wall_main, d.front_wall_main_top], brow: upper.front[2], rear: [upper.rear.s[0], upper.rear.top], low: line(S.main.end_line.north[0], S.main.end_line.north[1]), high: line(upper.end_line[2], upper.end_line[3]) },
  back: { at: ['p.x', 'p.y', 'k.x', 'k.y'], ends: [-S.back.end[1], S.back.end[1]], front: [d.front_wall_back, d.front_wall_back_top], brow: [S.back.foot.s[0], S.back.foot.top], rear: [S.back.rear.wall, S.back.rear.top], low: line(S.back.end_line[0], S.back.end_line[3]), high: line(S.back.end_line[4], S.back.end_line[6]) },
  north: { at: ['p.y', 'p.x', 'k.y', 'k.x'], ends: north.y, front: [d.front_wall_north, d.front_wall_north_top], brow: [S.north.mid[0], S.north.mid[2]], rear: [wall, north.rear[1]], low: line(S.north.end_line.west[0], S.north.end_line.west[1]), high: chairTop('north_upper') },
  south: { at: ['p.y', '-p.x', 'k.y', '-k.x'], ends: S.south.rear_u, front: [d.front_wall_south, d.front_wall_south_top], brow: [S.south.mid[0], S.south.mid[2]], rear: [S.south.rear[0], S.south.rear[2]], low: line(...S.south.low_line), high: line(...S.south.side_line) }
}
const stand = ({ at, ends, front, brow, rear, low, high }) => `stand(vec2(${at[0]}, ${at[1]}), p.z, vec2(${at[2]}, ${at[3]}), ${vec([...ends, ...rear])}, ${vec([...front, ...brow])}, ${vec([...low, ...high])})`

const places = `
bool sheltered(vec3 p) { float s = -p.y; return s > ${f(NOSE[0])} && s < ${f(upper.rear.s[1])} && abs(p.x) < ${f(upper.end[1])} && p.z < max(${f(NOSE[1])}, ${f(floorOf[0])} + ${f(floorOf[1])} * s); }
float dim(vec3 p) { return p.z < ${f(eaves[1])} ? mix(1., .2, smoothstep(${f(S.north.mid[0] - 1)}, ${f(S.north.mid[0] + 3)}, p.x)) : 1.; }
float shut(vec3 lamp, vec3 p) {
  float off = 0., m;
  if (sheltered(p)) { m = lamp.y - p.y; off = m < .5 ? 1. : smoothstep(-.4, .1, mix(p.z, lamp.z, clamp((-p.y - ${f(NOSE[0])}) / m, 0., 1.)) - ${f(NOSE[1])}); }
  if (lamp.z > ${f(back.front[1])} && p.z < lamp.z) { m = lamp.y - p.y; off = max(off, p.y > ${f(lip - back.fascia.out)} ? 1. : smoothstep(.2, -.2, mix(lamp.z, p.z, clamp((lamp.y - ${f(lip - back.fascia.out)}) / m, 0., 1.)) - ${f(back.front[1])})); }
  if (p.x > ${f(eaves[0])} && p.z < ${f(eaves[1])} && lamp.x < ${f(eaves[0])}) off = max(off, smoothstep(-.4, .1, mix(p.z, lamp.z, (p.x - ${f(eaves[0])}) / (p.x - lamp.x)) - ${f(eaves[1] - north.fascia)}));
  if (p.x > ${f(eaves[0])}) { m = ((lamp.y > p.y ? ${f(north.y[1])} : ${f(north.y[0])}) - p.y) / (lamp.y - p.y); vec3 c = mix(p, lamp, m); if (m > 0. && m < 1. && c.x > ${f(north.side_wall.x)} && c.z > ${f(north.side_wall.bottom)}) off = 1.; }
  return off;
}`
export const hidden = `${places}\nfloat hidden(vec3 lamp, vec3 eye) { return shut(lamp, eye); }`

const glsl = `
float bowl(vec2 p) { return max(p.x > 0. ? p.x - ${f(d.front_wall_north)} : -p.x - ${f(d.front_wall_south)}, p.y < 0. ? -p.y - ${f(d.front_wall_main)} : p.y - ${f(d.front_wall_back)}); }
${places}
vec2 slant(vec3 r) { vec2 k = r.xy / max(r.z, .02); return vec2(abs(k.x) < 1e-4 ? 1e-4 : k.x, abs(k.y) < 1e-4 ? 1e-4 : k.y); }
float span(vec3 p, vec2 k, vec4 box, vec2 low, vec2 high, float along) {
  vec2 a = (box.xz - p.xy) / k, b = (box.yw - p.xy) / k; float v = mix(p.x, p.y, along), w = mix(k.x, k.y, along), from = max(max(min(a.x, b.x), min(a.y, b.y)), .02), to = min(max(a.x, b.x), max(a.y, b.y));
  float dl = 1. - low.y * w, dh = 1. - high.y * w, tl = (low.x + low.y * v - p.z) / dl, th = (high.x + high.y * v - p.z) / dh;
  if (dl > 0.) from = max(from, tl); else to = min(to, tl);
  if (dh > 0.) to = min(to, th); else from = max(from, th);
  float soft = .03 + .004 * max(from, 0.); return 1. - smoothstep(-soft, soft, to - from);
}
float stand(vec2 q, float z, vec2 k, vec4 body, vec4 fore, vec4 chairs) {
  vec2 a = (vec2(body.x, fore.x) - q) / k, b = (vec2(body.y, body.z) - q) / k; float from = max(max(min(a.x, b.x), min(a.y, b.y)), 0.), to = min(max(a.x, b.x), max(a.y, b.y)); if (to <= from) return 1.;
  float s = q.y + k.y * to, over = z + to - (s > body.z - .05 ? body.w : s > fore.z ? max(fore.w, chairs.z + chairs.w * s) : chairs.x + chairs.y * s);
  if (from > 0.) { s = q.y + k.y * from; over = min(over, z + from - (s > body.z - .05 ? body.w : s > fore.z ? max(fore.w, chairs.z + chairs.w * s) : max(fore.y, chairs.x + chairs.y * s))); }
  float t = (fore.z - q.y) / k.y; if (t > from && t < to) over = min(over, z + t - fore.w);
  return smoothstep(-.08, .08, over);
}
float sunlit(vec3 p) {
  if (uSunCol.r <= 0. || uSun.z <= 0.) return 0.;
  vec2 k = slant(uSun);
  if (sheltered(p)) { float t = (-${f(NOSE[0])} - p.y) / k.y; if (k.y < 0. || p.z + t > ${f(NOSE[1])} || abs(p.x + k.x * t) > ${f(upper.end[0])}) return 0.; }
  else if (k.y < 0. && p.y > ${f(-NOSE[0])}) { float t = (-${f(NOSE[0])} - p.y) / k.y; if (p.z + t < ${f(NOSE[1])} && abs(p.x + k.x * t) < ${f(upper.end[1])}) return 0.; }
  if (uSun.z < .4) {
    if (k.y < 0. && p.y > ${f(road.y)} && p.z + (${f(road.y)} - p.y) / k.y < ${f(road.top)}) return 0.;
    if (${skyline.map(({ box, top }) => `${crate(box, [around.ground, top])} < .5`).join(' || ')}) return 0.;
  }
  float lit = ${Object.values(roofs).map(span).join(' * ')};
  if (lit > 0.) lit *= ${Object.values(stands).map(stand).join(' * ')};
  if (lit > 0.) lit *= ${crate([face - screen.depth, face, ...screen.y], screen.z)} * ${crate([...family.x, family.front, family.rear], [family.curb[1], family.rear_top])};
  if (lit > 0. && p.x > ${f(eaves[0])}) { float t = ((k.y > 0. ? ${f(north.y[1])} : ${f(north.y[0])}) - p.y) / k.y, x = p.x + k.x * t; if (t > 0. && x > ${f(north.side_wall.x)} && x < ${f(wall)} && p.z + t > ${f(north.side_wall.bottom)}) lit = 0.; }
  return lit;
}
vec3 side2(vec3 a, vec3 b) { float x = dot(a, b), y = abs(x), v = (.8543985 + (.4965155 + .0145206 * y) * y) / (3.417594 + (4.1616724 + y) * y); return cross(a, b) * (x > 0. ? v : .5 * inversesqrt(max(1. - x * x, 1e-7)) - v); }
vec3 quad(vec3 p, vec3 a, vec3 b, vec3 c, vec3 d) { a = normalize(a - p); b = normalize(b - p); c = normalize(c - p); d = normalize(d - p); return side2(a, b) + side2(b, c) + side2(c, d) + side2(d, a); }
float seen(vec3 v, vec3 n) { float l = length(v); return max(0., (l * l + dot(v, n)) / (l + 1.)); }
float cave(vec3 p) { return sheltered(p) ? mix(.3, 1., smoothstep(.1, 1.6, (${f(NOSE[1])} - p.z) / (-p.y - ${f(NOSE[0])} + .3))) : 1.; }
float hollow = 0.;
vec2 ambient(vec3 p, vec3 n) {
  float roofed = 0., lid = 0., face = max(0., dot(n.xy, inward(p.xy))); vec3 v;
  ${Object.values(roofs).map(r => `v = ${underside(r)}; roofed += seen(v, n); lid += seen(v, vec3(0., 0., 1.));`).join('\n  ')}
  bool day = uSunCol.r > 0.; float deep = p.z > .5 && bowl(p.xy) > 0. ? mix(1., day ? .6 : 1., smoothstep(.15, .6, lid)) : 1.;
  if (!day && uFlood < .3 && p.x > 60. && lid > .3) deep *= 1.35;
  if (uFlood > .5) deep *= dim(p); else if (hollow > 0. && bowl(p.xy) > 0. && !(p.x > ${f(d.front_wall_north)} && p.y > ${f(north.y[0] - 0.01)})) deep *= mix(1., .35, smoothstep(.15, .6, lid) * max(smoothstep(.5, .9, n.z), smoothstep(0., -.6, dot(n.xy, inward(p.xy)))));
  return vec2(max(0., .5 + .5 * n.z - roofed), (.35 + .65 * face) * (.85 - .15 * n.z) + .45 * max(-n.z, 0.)) * cave(p) * deep * (day ? vec2(1.3, 1.45) : vec2(1., uFlood < .3 ? 3.4 : 1.));
}
float glare(vec3 p) { return uFlood > .5 ? 3. * dim(p) : 3.; }
float nearCrowd(vec3 p) { return uFlood > .5 ? mix(1., .4, smoothstep(.9, .3, dim(p))) : 1.; }
float opening(vec3 p, vec3 r) {
  if (r.z < .02 || sheltered(p)) return 0.;
  vec2 k = slant(r); return smoothstep(.02, .12, r.z) * ${Object.values(roofs).map(span).join(' * ')};
}
const vec3 AIM[${groups.length}] = vec3[${groups.length}](${groups.map(g => vec(g.aim))}); const float POWER[${groups.length}] = float[${groups.length}](${groups.map(g => f(g.power))});
float floodlight(vec3 p, vec3 n) {
  if (p.z < .5 && n.z > .9) return (uFlood > .95 ? 1.9 : 2.3) * mix(1., .3, smoothstep(46., 86., abs(p.x))) * mix(1., .72, smoothstep(16., 46., abs(p.y)));
  float e = 0.; for (int i = 0; i < ${groups.length}; i++) { vec3 v = uLamp[i] - p; float r = length(v), on = max(dot(n, v) / r, 0.) * smoothstep(.25, .85, dot(-v / r, AIM[i])); if (on > 0.) e += POWER[i] * on / max(r * r, 900.) * (1. - shut(uLamp[i], p)); }
  return e * (uFlood > .95 ? 10000. : 7500.) * (p.z > .5 ? uStands * dim(p) : 1.);
}`

const facing = 26.75, noon = [200, 41], suns = { day: noon, cloudy: noon, evening: [280 - facing, 6], dusk: [285 - facing, 1] }
export const shade = () => ({ glsl, lamps: groups.map(g => vector(g.at)), suns })
