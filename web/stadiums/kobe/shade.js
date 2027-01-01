import * as THREE from '../../vendor/three.used.min.js'
import { d, stadium } from './geometry.js'
import { lamps } from './lamps.js'
import { crown, mouth as X, roof } from './roof.js'
import { endBays } from './rooms.js'
import { backWalls, tiers } from './stands.js'
import { bunches } from '../../src/detail/glow.js'

const f = x => x.toFixed(4), vector = v => new THREE.Vector3(...v), vec = (...list) => `vec${list.length}(${list.map(f).join(', ')})`
const { arc, axis, tube, band, fin, rear, front, panels, short, short_rear: hind, leg } = roof, { behind } = stadium.shell.stands

const area = ({ row, at: [x, y] }) => row.startsWith('beam') ? row : `${row.startsWith('rib') ? 'rib' : 'corner'} ${Math.sign(x)} ${Math.sign(y - axis)}`
const total = lamps.reduce((sum, { power = 1 }) => sum + power, 0), groups = bunches(lamps.map(lamp => ({ ...lamp, row: area(lamp) })), 45).map(({ at, aim, power }) => ({ at, aim: vector(aim).sub(vector(at)).normalize().toArray(), power: power / total }))

function even(points, degree = 4) {
  const n = degree + 1, scale = points.at(-1)[0], rows = points.map(([x, y]) => [Array.from({ length: n }, (_, i) => (x / scale) ** (2 * i)), y]), a = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, j) => rows.reduce((sum, [p]) => sum + p[i] * p[j], 0)), rows.reduce((sum, [p, y]) => sum + p[i] * y, 0)])
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (j !== i) { const k = a[j][i] / a[i][i]; a[j] = a[j].map((v, c) => v - k * a[i][c]) }
  const c = a.map((row, i) => row[n] / row[i]), at = `min(x * x / ${f(scale * scale)}, 1.)`
  return { at: x => c.reduceRight((sum, v) => sum * Math.min(1, (x / scale) ** 2) + v, 0), glsl: `float t = ${at}; return ${c.reduceRight((sum, v) => sum ? `(${sum}) * t + ${f(v)}` : f(v), '')};` }
}
const dense = list => list.slice(1).flatMap(([x, y], i) => [0, 0.25, 0.5, 0.75].map(k => [list[i][0] + (x - list[i][0]) * k, list[i][1] + (y - list[i][1]) * k])).concat([list.at(-1)])
export const curves = { rearAt: even(dense(rear.line.map(([x, Y]) => [x, Y + rear.deep]))), rearLow: even(dense(rear.line.map(([x, , z]) => [x, z - rear.drop]))), wallTop: even(dense(behind.top)) }

const E = stadium.shell.rooms.end_window, [north_end, south_end] = ['north', 'south'].map(name => endBays.find(bay => bay.name === name)), ends = { x: north_end.x, north: north_end.a, south: south_end.a, step: (north_end.b - north_end.a) / E.north.sets, low: north_end.low, high: north_end.high }
const LATTICE = 0.3, lawn = stadium.shell.rooms.ground.turf
const knots = [0, 20, 40.5, 57.35, 79.2].map(x => rear.line.find(([at]) => at === x)), SILL = 0.25
const cuts = knots.slice(1).map(([x1, Y1], i) => { const [x0, Y0] = knots[i], lean = (Y0 - Y1) / (x1 - x0); return [lean, lean * x0 + Y0 + rear.deep * Math.hypot(lean, 1)] })
const xs = [-X, -20, 20, X], corner = (x, side) => `edge(${f(x)}, ${f(crown(x))}, ${f(side)}, q)`
const window_ = [...xs.map(x => corner(x, -1)), ...xs.toReversed().map(x => corner(x, 1))]

const { upper } = stadium.shell.stands, rim = backWalls.main.filter(p => p.x >= 0)
const wings = [upper.wing_south, upper.wing_north].map(w => vec(w.from, w.to, w.low, w.top))
function wallPlane(i, j) {
  const p = rim[i], q = rim[j]
  if (i + 1 === j) {
    const dy = (q.y - p.y) / (q.x - p.x), dz = (q.z - p.z) / (q.x - p.x)
    return vec(p.y - p.x * dy, dy, p.z - p.x * dz, dz)
  }
  const m = (i + j) >> 1
  return `(base + slope * ${f(rim[m].y - rim[0].y)} < ${f(rim[m].x)} ? ${wallPlane(i, m)} : ${wallPlane(m, j)})`
}

const head = `
const float AXIS = ${f(axis)}, LAWN = ${f(lawn[0])}, LAWN_Y = ${f(lawn[2])};
float crown(float x) { return ${f(arc.top - arc.radius)} + sqrt(max(${f(arc.radius ** 2)} - x * x, 0.)); }
float sag(vec2 z, float y) { return mix(z.x, z.y, min(y * y / ${f(short.half ** 2)}, 1.2)); }
float rearAt(float x) { ${curves.rearAt.glsl} }
float rearLow(float x) { ${curves.rearLow.glsl} }
float wallTop(float x) { ${curves.wallTop.glsl} }`

const glsl = `${head}
float court(vec2 p, vec2 a, vec2 b) { return max(max(a.x - p.x, p.x - b.x), max(a.y - p.y, p.y - b.y)); }
float bowl(vec2 p) { return ${bowl()}; }
bool aloft(vec3 p) {
  float x = abs(p.x), y = abs(p.y - AXIS);
  if (y > ${f(tube.y - 0.6)}) return x < ${f(leg.inner[0][0])} ? p.z > mix(crown(x), rearLow(x), clamp((y - ${f(tube.y)}) / (rearAt(x) - ${f(tube.y)}), 0., 1.)) - .6 : x < 85. && p.z > min(${f(leg.inner[0][2])} - (x - ${f(leg.inner[0][0])}) * ${f((leg.inner[0][2] - leg.inner.at(-1)[2]) / (leg.inner.at(-1)[0] - leg.inner[0][0]))} + .8, rearLow(x)) - 1.;
  return x > ${f(X - 1)} && p.z > mix(${f(front.back_low)}, ${f(hind.low[1])}, clamp((x - ${f(front.back)}) / ${f(hind.low[0] - front.back)}, 0., 1.)) - .6;
}
vec2 slant(vec3 r) { vec2 k = r.xy / max(r.z, .02); return vec2(abs(k.x) < 1e-4 ? 1e-4 : k.x, abs(k.y) < 1e-4 ? 1e-4 : k.y); }
float skyward(vec3 p, vec2 k) {
  vec3 q = vec3(p.x, p.y - AXIS, p.z), c; vec2 e = ${vec(X, tube.y)}, a = (-e - q.xy) / k, b = (e - q.xy) / k, lo = min(a, b), hi = max(a, b);
  float from = max(lo.x, lo.y), to = min(hi.x, hi.y), on = 1., soft; if (to < max(from, 0.)) return 0.;
  if (from > 0.) {
    c = q + vec3(k, 1.) * from; soft = .03 + .004 * from;
    if (lo.y > lo.x) on = smoothstep(soft, -soft, c.z - crown(c.x));
    else {
      float back = ${f(panels.mid.x - X)} / abs(k.x), wall = ${f(front.x - X)} / abs(k.x), y = c.y - k.y * wall;
      on = smoothstep(soft, -soft, c.z - sag(${vec(...panels.top.low)}, c.y)) * smoothstep(soft, -soft, c.z - back - sag(${vec(...panels.mid.low)}, c.y - k.y * back)) * mix(1., ${f(LATTICE)}, smoothstep(-soft, soft, c.z - wall - ${f(front.low)})) * smoothstep(soft, -soft, c.z - wall - sag(${vec(...front.top)}, y));
    }
  }
  if (hi.y < hi.x) {
    float side = sign(k.y) * q.y, t = (${f(band.y)} - side) / abs(k.y); c = q + vec3(k, 1.) * t; soft = .03 + .004 * t; on *= smoothstep(-soft, soft, c.z - crown(min(abs(c.x), 60.)) - ${f(band.high + band.edge)});
    t = (${f(fin.y)} - side) / abs(k.y); c = q + vec3(k, 1.) * t; return on * smoothstep(-soft, soft, c.z - crown(min(abs(c.x), 60.)) - ${f(fin.high)});
  }
  c = q + vec3(k, 1.) * to; soft = .03 + .004 * to; return on * smoothstep(-soft, soft, c.z - sag(${vec(...panels.top.high.map(z => z + panels.top.eave))}, c.y));
}
float slats(vec3 p, vec2 k, float t) {
  vec2 y = p.y + k.y * (t - vec2(.1, .07) / abs(k.x)), wide = vec2(${f((1 - E.group) * ends.step / 2)}, .045) + abs(k.y / k.x) * vec2(.1, .05); float z = p.z + t, from = k.x > 0. ? ${f(ends.north)} : ${f(ends.south)}; y = (y - from) / ${f(ends.step)};
  float post = abs(fract(y.x + .5) - .5) * ${f(ends.step)}, thin = abs(abs(fract(y.y) - .5) * ${f(ends.step)} - ${f(E.group * ends.step / 6)});
  return smoothstep(-.08, .08, z - ${f(ends.low)}) * smoothstep(.04, -.04, z - ${f(ends.high)}) * step(0., y.x) * step(y.x, ${f(E.north.sets)}) * smoothstep(-.03, .03, post - wide.x) * smoothstep(-.03, .03, thin - wide.y);
}
float leave(vec2 cut, float u, float v, float a, float w) { a *= cut.x; u *= cut.x; float t = (cut.y - u - v) / (a + w), b = (cut.y + (w > a ? u - v : v - u)) / max(abs(w - a), 1e-3); return min(t > 0. ? t : 1e4, b > 0. ? b : 1e4); }
float mainWindow(vec3 p, vec2 k) {
  float front = (-${f(tiers.W3a.first.s0 - upper.thick)} - p.y) / k.y;
  vec2 hit = p.xz + vec2(k.x, 1.) * front;
  vec4 wing = hit.x < 0. ? ${wings[0]} : ${wings[1]};
  if (front > 0. && hit.x > wing.x && hit.x < wing.y && hit.y > wing.z && hit.y < wing.w) return 0.;
  float slope = k.x / k.y, base = p.x + slope * (${f(rim[0].y)} - p.y), side = base < 0. ? -1. : 1.;
  slope *= side; base *= side;
  vec4 plane = ${wallPlane(0, rim.length - 1)};
  float t = (p.y - plane.x - plane.y * side * p.x) / max(.001, plane.y * side * k.x - k.y);
  if (t <= 0.) return 1.;
  float top = plane.z + plane.w * side * (p.x + k.x * t), soft = .03 + .004 * t;
  return smoothstep(-soft, soft, p.z + t - top);
}
float crack(vec3 p, vec2 k) {
  float v = (p.y - AXIS) * sign(k.y), w = abs(k.y), u = p.x * sign(k.x), a = abs(k.x), t = ${cuts.reduceRight((rest, cut) => `min(leave(${vec(...cut)}, u, v, a, w), ${rest})`, '1e4')}, e = (${f(hind.eave[1][0])} - u) / a, h = p.z + e, x = p.x + k.x * t, z = p.z + t, free = step(p.z + max(${f(short.line.at(-1)[0])} - u, 0.) / a, ${f(leg.inner.at(-1)[2] + 0.5)});
  if (e < t) return max(free * step(${f(hind.eave_end)}, abs(p.y + k.y * e - AXIS)) * smoothstep(-.08, .08, h - ${f(behind.window.north[2])}), slats(p, k, (${f(ends.x)} - u) / a) * smoothstep(.08, -.08, h - ${f(hind.eave[1][1])}));
  float open_ = smoothstep(-.08, .08, z - wallTop(x) - ${f(SILL)}) * max(free * step(${f(rear.line.at(-1)[0] + rear.deep * 0.75)}, abs(x)), smoothstep(.08, -.08, z - rearLow(x) + ${f(SILL)}));
  return open_ > 0. && k.y < 0. ? open_ * mainWindow(p, k) : open_;
}
float plate(vec3 p, vec2 k, vec4 ends, vec2 z) {
  vec2 d = ends.zw - ends.xy, n = vec2(d.y, -d.x), o = p.xy - ends.xy; float t = -dot(o, n) / dot(k, n), at = dot(o + k * t, d) / dot(d, d);
  return t > 0. && at > 0. && at < 1. && p.z + t > z.x && p.z + t < z.y ? 0. : 1.;
}
float sunlit(vec3 p) {
  if (uSunCol.r <= 0. || uSun.z <= 0.) return 0.; if (aloft(p)) return 1.;
  vec2 k = slant(uSun); float lit = max(skyward(p, k), crack(p, k));
  return lit > 0. ? lit * ${[roof.screens.south_west, roof.screens.north_east].map(({ from, to, z }) => `plate(p, k, ${vec(...from, ...to)}, ${vec(...z)})`).join(' * ')} : lit;
}
vec3 side2(vec3 a, vec3 b) { float x = dot(a, b), y = abs(x), v = (.8543985 + (.4965155 + .0145206 * y) * y) / (3.417594 + (4.1616724 + y) * y); return cross(a, b) * (x > 0. ? v : .5 * inversesqrt(max(1. - x * x, 1e-7)) - v); }
float seen(vec3 v, vec3 n) { float l = length(v); return max(0., (l * l + dot(v, n)) / (l + 1.)); }
vec3 edge(float x, float z, float side, vec3 q) {
  float high = smoothstep(${f(tube.y + 3)}, ${f(tube.y - 7)}, side * q.y), out_ = smoothstep(${f(front.x + 3)}, ${f(X - 7)}, sign(x) * q.x), end = step(${f(X - 1)}, abs(x));
  return normalize(vec3(x * mix(1., mix(${f(front.x / X)}, 1., out_), end), side * mix(${f(tube.y)}, ${f(fin.y)}, high), mix(z, z + ${f(fin.high)}, high) + end * out_ * ${f(panels.top.high[1] + panels.top.eave - crown(X) - fin.high)} * high) - q);
}
vec3 gap(vec3 p) {
  vec3 q = vec3(p.x, p.y - AXIS, p.z), first = ${window_[0]}, was = first, now, v = vec3(0.);
  ${window_.slice(1).map(at => `now = ${at}; v += side2(was, now); was = now;`).join(' ')}
  return v + side2(was, first);
}
float grass(vec3 p) { return p.z > .3 ? 1. : mix(1.9, uFlood > .5 ? .52 : uSunCol.r > 0. ? .85 : .42, smoothstep(.5, -.5, max(abs(p.x) - LAWN, abs(p.y) - LAWN_Y))); }
vec2 ambient(vec3 p, vec3 n) {
  float face = max(0., dot(n.xy, inward(p.xy))); vec3 v = gap(p);
  return vec2(seen(v, n) * (p.z > .3 ? mix(uSunCol.r > 0. ? 1.15 : 1.4, uSunCol.r > 0. ? 1.15 : 2.6, smoothstep(30., 38., p.z)) : 1.), ((.55 + .55 * face) * (.85 - .1 * n.z) + .25 * max(-n.z, 0.)) * (uSunCol.r > 0. ? mix(4.1, 1.45, smoothstep(0., 26., p.z)) : mix(3.8, .45, smoothstep(2., uFlood > .95 ? 20. : 24., p.z)) * (uFlood > .95 ? 1. : 1.9)) * grass(p));
}
vec3 farCrowd(vec3 p) { return vec3(mix(.3, 1.15, pow(hash(floor(p.xy * 2.7) + .5), 1.4)) * mix(1., .6, smoothstep(12., 26., p.z))); }
float opening(vec3 p, vec3 r) { return r.z < .02 ? 0. : smoothstep(.02, .12, r.z) * skyward(p, slant(r)); }
const vec3 AIM[${groups.length}] = vec3[${groups.length}](${groups.map(g => vec(...g.aim))}); const float POWER[${groups.length}] = float[${groups.length}](${groups.map(g => f(g.power))});
float floodlight(vec3 p, vec3 n) {
  float e = 0.; for (int i = 0; i < ${groups.length}; i++) { vec3 v = uLamp[i] - p; float r = length(v), on = max(dot(n, v) / r, 0.) * smoothstep(.25, .85, dot(-v / r, AIM[i])); e += POWER[i] * on / max(r * r, 900.); }
  float stands = uStands * mix(1.15, .14, smoothstep(5., 21., p.z));
  float front = smoothstep(-.85, 1., bowl(p.xy)) * (1. - smoothstep(6., 22., p.z));
  return e * (uFlood > .95 ? 10000. : 7500.) * (p.z > .5 ? stands * (1. + .91 * front) : 1.);
}`

function bowl() {
  const added = stadium.plan.front_wall.filter(([x]) => x === -d.front_wall_south_added).map(([, y]) => y), low = Math.min(...added), high = Math.max(...added), rect = (a, b) => `court(p, ${vec(...a)}, ${vec(...b)})`
  return `min(${rect([-d.front_wall_south_added, -d.front_wall_main], [d.front_wall_north, d.front_wall_back])}, min(${rect([-d.front_wall_south, -d.front_wall_main], [0, low])}, ${rect([-d.front_wall_south, high], [0, d.front_wall_back])}))`
}

export const hidden = `${head}
float hidden(vec3 lamp, vec3 eye) {
  float off = 0.; for (float s = -1.; s < 2.; s += 2.) {
    float a = s * (lamp.y - AXIS), b = s * (eye.y - AXIS), m = (${f(band.back)} - b) / (a - b); if (m <= 0. || m >= 1.) continue;
    vec3 c = mix(eye, lamp, m); if (abs(c.x) < ${f(band.end)}) off = max(off, smoothstep(-.3, .2, c.z - crown(c.x) - ${f(tube.wide)}));
  }
  return off;
}`

const north = 352.95, noon = [195, 43], suns = { day: noon, cloudy: noon, evening: [280 - north, 6], dusk: [285 - north, 1] }
export const shade = () => ({ glsl, lamps: groups.map(g => vector(g.at)), suns })
