import * as THREE from '../../vendor/three.used.min.js'
import { lines, place, stadium, visitors } from './geometry.js'
import { lampGroups, lamps } from './roof.js'

const f = x => x.toFixed(4), { bowl: rim, main: { main2_front: { value: front2 } }, roof: { bowl: roof, main: { value: high }, screens } } = stadium.shell
const [, northEast, , southEast] = lines.bowl, [southWest, , northWest] = lines.main, rad = Math.PI / 180, turn = stadium.lines.main.heading * rad, radius = northEast.radius - lines.bowl.inset
const [endX, endY] = stadium.lines.main.start, middle = southWest.to + (northWest.from - southWest.to) / 2, edges = high.edge_w_s_z.map(([w, , z]) => [w - middle, z]), [low] = high.north_low_w_s_z

const edgeCode = edges.slice(1).reduceRight((rest, [w, z], i) => `w < ${f(w)} ? mix(${f(edges[i][1])}, ${f(z)}, clamp((w - ${f(edges[i][0])}) / ${f(w - edges[i][0])}, 0., 1.)) : ${rest}`, f(low[2]))

export const places = `
const float TIP = ${f(roof.tip.s)}, TAIL = ${f(roof.end.s)}, DECK = ${f(rim.front2.tip[0])}, DECK2 = ${f(front2.s)};
float sideS(vec2 p) { return length(vec2(p.x - clamp(p.x, ${f(southEast.cx)}, ${f(northEast.cx)}), max(p.y, 0.))) - ${f(radius)}; }
float mainS(vec2 p) { return length(vec2(p.x - clamp(p.x, ${f(southWest.cx)}, ${f(northWest.cx)}), p.y)) - ${f(southWest.radius)}; }
float mainW(vec2 p) { float x = clamp(p.x, ${f(southWest.cx)}, ${f(northWest.cx)}); return x + ${f(southWest.radius)} * atan(p.x - x, max(-p.y, 1e-3)); }
bool mains(vec2 p) { return p.y < 0. && (abs(p.x) - ${f(-endX)}) * ${f(Math.cos(turn))} + (p.y - ${f(endY)}) * ${f(-Math.sin(turn))} < .6; }
vec2 wayOf(vec2 p) { return p.y < 0. && mains(p) ? normalize(vec2(clamp(p.x, ${f(southWest.cx)}, ${f(northWest.cx)}) - p.x, -p.y + .01)) : -normalize(vec2(p.x - clamp(p.x, ${f(southEast.cx)}, ${f(northEast.cx)}), max(p.y, .01))); }
float sideLid(float s) { return ${f(roof.tip.bottom)} - ${f((roof.tip.bottom - roof.rear.bottom) / (roof.rear.s - roof.tip.s))} * (s - TIP); }
float mainEdge(float w) { return ${edgeCode}; }
float mainLid(float w, float s) { return mainEdge(w) - .5 - .145 * max(s, 0.); }
float soffit(float s) { return s < ${f(rim.front2.beam.s[1] - 0.22)} ? ${f(rim.front2.beam.bottom + 0.02)} : min(${f(rim.soffit[1][1] + 0.02)} + .47 * max(s - ${f(rim.soffit[1][0])}, 0.), 11.5); }
float hood(vec3 p) { if (mains(p.xy)) return p.z < ${f(front2.bottom_z)} ? mainS(p.xy) - DECK2 : -30.; float s = sideS(p.xy); return p.z < soffit(s) ? s - DECK : -30.; }
bool outside(vec3 p) { return mains(p.xy) ? mainS(p.xy) > 38. : p.y < -47.5 || sideS(p.xy) > 28.7; }
bool aloft(vec3 p) { if (mains(p.xy)) { float s = mainS(p.xy); return s > -1.5 && p.z > mainLid(mainW(p.xy), s) - 1.; } float s = sideS(p.xy); return s > TIP - .6 && p.z > sideLid(s) - .7; }
`

const groups = lampGroups(24).map(({ at, aim, count }) => { const from = new THREE.Vector3(...at); return { at: from, aim: new THREE.Vector3(...aim).sub(from).normalize(), power: count / lamps.length } })
const vec3 = v => `vec3(${v.toArray().map(f)})`

const glsl = `
${places}
float bowl(vec2 p) { return mains(p) ? mainS(p) : sideS(p); }
float bySides(vec3 p, vec2 k) {
  float hit = 0., t = soffit(sideS(p.xy)) - p.z; if (t > 0.) { t = max(soffit(sideS(p.xy + k * t)) - p.z, 0.); vec2 q = p.xy + k * t; hit = smoothstep(-.1, .1, sideS(q) - DECK) * step(-47., q.y); }
  t = ${f(rim.back.fin[1][1])} - p.z; if (t > 0.) { vec2 q = p.xy + k * t; hit = max(hit, smoothstep(-.1, .1, sideS(q) - ${f(rim.back.s)}) * step(-47., q.y)); }
  t = max(18.5 - p.z, 0.); float s = 0., soft; vec2 q;
  for (int i = 0; i < 3; i++) { q = p.xy + k * t; vec2 g = vec2(q.x - clamp(q.x, ${f(southEast.cx)}, ${f(northEast.cx)}), max(q.y, 0.)); float d = max(length(g), 1.); s = d - ${f(radius)}; t = max(t - (p.z + t - sideLid(clamp(s, TIP, TAIL))) / max(1. + .16 * dot(k, g) / d, .4), 0.); }
  q = p.xy + k * t; s = sideS(q); soft = .08 + t * .006;
  return t <= 0. ? hit : max(hit, smoothstep(-soft, soft, s - TIP) * smoothstep(-soft, soft, TAIL - s) * step(-46.2, q.y));
}
float byMain(vec3 p, vec2 k) {
  float t = 28. - p.z, soft; if (t <= 0.) return 0.; vec2 q = p.xy;
  for (int i = 0; i < 3; i++) { q = p.xy + k * t; if (q.y > -10.) return 0.; t = max(mainLid(mainW(q), min(mainS(q), 34.)) - p.z, 0.); }
  q = p.xy + k * t; soft = .08 + t * .006; float hit = q.y > -10. ? 0. : smoothstep(-soft, soft, mainS(q) - 1.) * smoothstep(-soft, soft, 82.4 - abs(mainW(q)));
  t = ${f(front2.bottom_z)} - p.z; if (t > 0. && mains(p.xy)) hit = max(hit, smoothstep(-.1, .1, mainS(p.xy + k * t) - DECK2)); return hit;
}
float byScreens(vec3 p, vec2 k) {
  float hit = 0.; ${['north', 'south'].map(key => { const { x, box_y: [y0, y1], box_z: [z0, z1] } = screens[key]; return `if (abs(k.x) > 1e-3) { float t = (${f(x)} - p.x) / k.x; vec2 q = vec2(p.y + k.y * t, p.z + t); if (t > 0.) hit = max(hit, smoothstep(.15, -.15, max(max(${f(y0)} - q.x, q.x - ${f(y1)}), max(${f(z0)} - q.y, q.y - ${f(z1)})))); }` }).join('\n  ')}
  return hit;
}
float sunlit(vec3 p) { if (uSunCol.r <= 0.) return 0.; vec2 k = uSun.xy / max(uSun.z, .04); if (aloft(p) || sideS(p.xy) > 28.7) return 1.; float lit = 1. - byMain(p, k); if (lit > 0.) lit *= 1. - bySides(p, k); if (lit > 0.) lit *= 1. - byScreens(p, k); return lit; }
float skyPart(vec3 p, vec3 n) {
  bool m = mains(p.xy); vec2 way = wayOf(p.xy); float s = m ? mainS(p.xy) : sideS(p.xy), h = hood(p), top = m ? mainEdge(mainW(p.xy)) : ${f(roof.tip.top)};
  vec2 own = normalize(vec2(s - (m ? 1. : TIP), max(top - p.z, .4))); if (h > 0.) { vec2 c = normalize(vec2(h, max((m ? ${f(front2.bottom_z)} : ${f(rim.front2.beam.bottom)}) - p.z, .3))); if (c.x > own.x) own = c; }
  float across = way.y < -.05 ? (p.y + 61.) / -way.y : way.y > .05 ? (69. - p.y) / way.y : 1e3, ends = abs(way.x) > .05 ? (way.x < 0. ? p.x + 101. : 105. - p.x) / abs(way.x) : 1e3;
  vec2 far = normalize(vec2(max(min(across, ends), 5.), max((across < ends && way.y < 0. ? 29.8 : 21.) - p.z, 1.)));
  if (own.x > far.x) return 0.; float beside = abs(dot(n.xy, vec2(-way.y, way.x))) * (atan(own.y, own.x) - atan(far.y, far.x)) * .159;
  return .5 * max(0., n.z * (far.x - own.x) + dot(n.xy, way) * (own.y - far.y)) + max(0., beside);
}
float cave(vec3 p) { return mix(1., .28, smoothstep(-2., 6., hood(p))); }
float canopy(vec3 p, vec3 n) { return mains(p.xy) ? 0. : smoothstep(-3., 6., sideS(p.xy) - TIP) * (.55 + .45 * n.z) * step(hood(p), 0.); }
float loft(vec3 p) { return step(6.5, p.z) * smoothstep(-1., 1., sideS(p.xy) - DECK) * smoothstep(66., 44., abs(p.x)); }
bool pit(vec3 p) { return p.z > .3 && mains(p.xy) && abs(mainS(p.xy) + 3.2) < 2.9; }
bool vip(vec3 p) { return p.z > 3.9 && p.z < 5.7 && mains(p.xy) && abs(p.x) < 10.4 && abs(mainS(p.xy) - 8.) < 1.4; }
bool brink(vec3 p) { return p.z > 6.5 && p.z < 8.05 && p.x < 32. && p.y > 0. && abs(sideS(p.xy) - 9.4) < .55; }
bool gleam(vec3 p) { return abs(p.z - ${f(rim.concourse.rail_top)}) < .06 && p.y > 0. && abs(sideS(p.xy) - ${f(rim.rails.rear.s)}) < .15; }
float frontLit(vec3 p) { return 1. + .9 * step(p.z, 1.1) * step(sideS(p.xy), .3) * step(0., p.y) * smoothstep(50., 34., abs(p.x)); }
float after(vec3 p) { return uFlood > .5 ? mains(p.xy) ? 1.3 * mix(.78, 1.12, smoothstep(78., 22., abs(p.x + 3.))) * (p.z > 10. && mainS(p.xy) > 9.9 ? mix(.66, 1., smoothstep(62., 36., abs(p.x - 5.))) : pit(p) ? .62 : vip(p) ? .45 : 1.) : .45 * mix(1., .6, loft(p)) * (brink(p) ? .45 : gleam(p) ? 2.4 : 1.) * frontLit(p) : 1.; }
vec2 ambient(vec3 p, vec3 n) {
  float front = dot(n.xy, wayOf(p.xy)), face = max(0., front), h = hood(p); bool day = uSunCol.r > 0.;
  if (outside(p)) return vec2(.42 + .4 * n.z, .3 - .15 * n.z) * (day ? vec2(1.3, 2.) : vec2(1.2, 1.));
  if (aloft(p)) return vec2(.5 * max(n.z, 0.) + .12 * face + .1, (.55 - .35 * n.z) * mix(.7, 1.7, face) * (day ? 2. : 1.)) * (uFlood > .5 ? .5 : 1.);
  float below = p.z - (mains(p.xy) ? ${f(front2.bottom_z)} : ${f(rim.front2.beam.bottom)}), turned = h > 0. ? (1. + 2.4 * max(-n.z, 0.) * smoothstep(9., 0., h) * mix(.1, 1., smoothstep(1., .3, below))) * (1. + .55 * min(front, 0.)) * (1. - .75 * max(n.z, 0.) * smoothstep(-1., 2., h)) : 1.;
  float lit = uFlood > .5 ? 0. : canopy(p, n), dim = mains(p.xy) && !day && uFlood < .2 ? mix(1., .55, pit(p) ? .62 : smoothstep(-2., 4., mainS(p.xy))) : 1.;
  return vec2(skyPart(p, n) + .03 * cave(p), (.5 + .5 * face) * (.9 - .2 * n.z) * cave(p) * turned + lit * .7) * (day ? vec2(1.3, 2.) : vec2(uFlood > .2 ? 1. : 1.3)) * dim * after(p);
}
const vec3 AIM[${groups.length}] = vec3[${groups.length}](${groups.map(g => vec3(g.aim))}); const float POWER[${groups.length}] = float[${groups.length}](${groups.map(g => f(g.power))});
float field(vec2 p) {
  vec2 q = abs(p); return .87 * (1. - .28 * smoothstep(26., 44., q.y)) * (1. - .32 * smoothstep(55., 88., q.x)) * (1. - .6 * smoothstep(42., 68., q.x) * smoothstep(2., 36., p.y));
}
float floodlight(vec3 p, vec3 n) {
  bool m = mains(p.xy); vec2 way = wayOf(p.xy); float e = 0., level = 0., s = m ? mainS(p.xy) : sideS(p.xy), h = hood(p), off = s - (m ? 1. : TIP), over = off > .05 ? ((m ? mainEdge(mainW(p.xy)) - 1. : ${f(roof.tip.bottom)}) - p.z) / off : 99.;
  if (h > .05) over = min(over, ((m ? ${f(front2.bottom_z)} : ${f(rim.front2.beam.bottom)}) - p.z) / h);
  for (int i = 0; i < ${groups.length}; i++) {
    vec3 v = uLamp[i] - p; float r = length(v), flat2 = length(v.xy), limit = over > 98. ? 99. : over * max(dot(v.xy, way) / flat2, 0.);
    float beam = POWER[i] / max(r * r, 900.) * smoothstep(.25, .85, dot(-v / r, AIM[i])) * smoothstep(limit + .05, limit - .05, v.z / flat2); e += beam * max(dot(n, v) / r, 0.); level += beam * v.z / r;
  }
  if (s < -.5 && p.y > -58.) return e / max(level, 1e-6) * field(p.xy) * (uFlood > .95 ? 1. : .73);
  return e * (uFlood > .95 ? 15000. : 11000.) * (p.z > .5 && !outside(p) ? uStands * after(p) : 1.) * (aloft(p) ? .15 : 1.);
}
vec3 indoor(vec3 p, vec3 n) {
  float h = hood(p); if (h > 0.) return uIndoor * vec3(1., .92, .76) * .05 * smoothstep(0., 9., h) * (uFlood > .5 ? 1.6 * after(p) : 1.);
  return uFlood > .5 && !mains(p.xy) ? vec3(1., .86, .6) * .05 * smoothstep(4., 14., sideS(p.xy)) * step(6., p.z) * mix(1., .35, loft(p)) : vec3(0.);
}
vec3 veil(vec3 p) { return uFlood > .5 ? (mains(p.xy) ? vec3(.0035, .0045, .006) : vec3(.0018, .0018, .0012)) * smoothstep(30., 130., distance(p, uEye)) * (outside(p) ? .15 : 1.) : vec3(0.); }
bool visitor(vec3 p) { return mains(p.xy) ? p.z < ${f(front2.bottom_z)} && mainW(p.xy) < ${f(visitors.main1 - middle)} : p.x < 0. && p.y < ${f(place(lines.bowl, visitors.bowl, 0).y)}; }
vec3 garb(vec3 p) { float k = hash(floor(p.xy * 2.7) + 7.5); return visitor(p) ? vec3(1.) : k < .5 ? vec3(.76, 1.06, 1.28) : k < .75 ? vec3(.5, .45, .42) : vec3(1.45, 1.38, 1.3); }
vec3 farCrowd(vec3 p) {
  vec3 tone = uFlood > .5 ? mains(p.xy) ? vec3(.95) : vec3(1.05, .95, .8) * mix(.8, .45, loft(p)) : uSunCol.r > 0. ? vec3(1.05, 1.05, .95) * mix(1., .7, smoothstep(52., 62., abs(p.x))) : mains(p.xy) ? vec3(1.05, .84, .7) : vec3(1., 1., .9) * mix(.82, .58, smoothstep(7.5, 5.5, p.z));
  return tone * garb(p) * mix(.6, 1.4, hash(floor(p.xy * 2.7) + .5));
}
float nearCrowd(vec3 p) { return uFlood > .5 ? .8 : 1.; }
float opening(vec3 p, vec3 r) { if (r.z < .02) return 0.; vec2 q = p.xy + r.xy * max(21. - p.z, 0.) / r.z; return mains(q) ? smoothstep(2., -1., mainS(q)) : smoothstep(12., 9., sideS(q)); }
`

export const suns = { day: [232, 42], cloudy: [232, 42], evening: [280, 6], dusk: [285, 1] }
export const shade = () => ({ glsl, lamps: groups.map(g => g.at), suns })
