import * as THREE from '../../vendor/three.used.min.js'
import { chairFar, d, floorOf, lap, ring, stadium, stepOf, unring } from './geometry.js'
import { lamps } from './lamps.js'
import { roof, shadow } from './roof.js'
import { columns } from './pen.js'
import { KINDS } from './rows.js'
import { bandFar } from './upper.js'
import { hallColumns, hallWindows } from './rooms-concourse.js'
import { bunches } from '../../src/detail/glow.js'

const f = x => x.toFixed(4), vector = v => new THREE.Vector3(...v), vec = v => `vec${v.length}(${v.map(f)})`, list = (type, name, items) => `const ${type} ${name}[${items.length}] = ${type}[${items.length}](${items.map(v => Array.isArray(v) ? vec(v) : f(v))});`
const total = lamps.reduce((sum, { power = 1 }) => sum + power, 0), groups = bunches(lamps, 24).map(({ at, aim, power }) => ({ at: vector(at), aim: vector(aim).sub(vector(at)).normalize(), power: power / total }))
const { centre, end, side } = stadium.ring, half = side.half_angle * Math.PI / 180, { band, window: pane, through } = shadow, rim = (band.z[0] + band.z[1]) / 2, edge = band.far[0], [wall0, wall1] = pane.wall.map(s => ring(s, pane.far).x)
const top = stepOf(2, 'B', 19), crest = [chairFar(2, top) + 0.37, floorOf(2, top) + KINDS.upper_seats.back[1] - 0.1]
const joint = shadow.joints[0] / end.radius, { lamps: lights, screens: { north, south }, front: { rail }, lattice, arrays } = roof

// 横は輪に沿った長さ。屋根の縁の影と、下層奥の通路に光の入る位置。
//   赤は、縁に並ぶ灯とスピーカー。縦は、灯の柱の足もとから上まで
//   緑は、縁の帯と屋根材の間の骨組み。縦は、前の壁からの距離 NEAR〜NEAR + DEEP（高さ lattice.z の面で見た物）
//   青は通路の窓が開いている高さの割合、アルファは柱の幅。奥行きに合わせて読み取り幅を変える。
const COLUMNS = 4096, ROWS = 32, NEAR = 9, DEEP = 3, poleHigh = lights.top[1] - lights.foot[1]
function edgeShadow() {
  const data = new Uint8Array(COLUMNS * ROWS * 4), share = (i, a, b) => Math.max(0, Math.min(i + 1, b) - Math.max(i, a))
  const layer = channel => {
    const cover = new Float32Array(COLUMNS * ROWS); layers.push([cover, channel])
    return (s0, s1, y0, y1, value = 1) => {
      const [x0, x1] = [s0, s1].map(s => s / lap * COLUMNS), [j0, j1] = [y0 * ROWS, y1 * ROWS]
      for (let j = Math.max(0, Math.floor(j0)); j < Math.min(ROWS, j1); j++) for (let i = Math.floor(x0); i < x1; i++) { const at = j * COLUMNS + (i % COLUMNS + COLUMNS) % COLUMNS; cover[at] += (value - cover[at]) * share(i, x0, x1) * share(j, j0, j1) }
    }
  }, layers = [], lamp = layer(0), deck = layer(1), daylight = layer(2), pillar = layer(3)
  const { heights, ceiling, slit } = stadium.shell.rooms.concourse
  for (const { from, to, kind } of hallWindows) {
    const [base, top] = heights[kind], low = kind === 'stair' ? slit : base
    daylight(from, to, 0, 1, (top - low) / (ceiling - d.concourse_floor))
  }
  for (const [from, to] of hallColumns) pillar(from, to, 0, 1)
  const level = z => (z - lights.foot[1]) / poleHigh, block = (s, wide, low, high) => lamp(s - wide / 2, s + wide / 2, level(low), level(high)), [w, h] = lights.size
  for (const z of rail.bars) lamp(0, lap, level(z - rail.thick), level(z + rail.thick))
  for (const [s, rows] of stadium.lamps.posts) { block(s, 0.14, lights.foot[1], lights.top[1]); for (const step of rows) { const z = lights.rows[step][1]; block(s, w * 0.6, z - h * 0.72, z + h * 0.72); block(s, w, z - h * 0.46, z + h * 0.46) } }
  for (const [[x, y, top], [, , low]] of arrays.at) block(unring({ x, y }).s, arrays.wide, low, top)
  for (const s of arrays.posts) block(s, 0.12, lights.foot[1], arrays.crown); lamp(...arrays.frame, level(arrays.bar - 0.05), level(arrays.bar + 0.05))
  const row = far => (far - NEAR) / DEEP; deck(0, lap, row(lattice.far[0]), row(lattice.far[1] + 9))
  columns.forEach((s, i) => {
    const long = (columns[i + 1] ?? columns[0] + lap) - s, [thick, thin] = lattice.arms
    for (const [t0, t1, d0, d1, open] of lattice.holes) deck(s + t0 * long, s + t1 * long, row(d0), row(d1), 1 - open)
    for (const k of [0, 0.25, 0.5, 0.75]) { const half = (k ? thin : thick) / 2; deck(s + k * long - half, s + k * long + half, row(k ? lattice.arms_from : lattice.far[0]), row(lattice.far[1])) }
  })
  for (const [cover, channel] of layers) cover.forEach((v, i) => { data[i * 4 + channel] = Math.round(255 * Math.min(1, v)) })
  const map = new THREE.DataTexture(data, COLUMNS, ROWS); map.wrapS = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.needsUpdate = true
  return map
}

const places = `
const vec2 MIDDLE = ${vec(centre)}; const float EDGE = ${f(edge)}, RIM = ${f(rim)}, DECK = ${f(bandFar)}, LID = ${f(d.band_bottom)}, LOFT = 13.9, BROW = ${f(d.upper_wall_top)}, BACK = ${f(pane.far)}; const vec2 CREST = ${vec(crest)};
// 下層の前の壁の線（一周の輪）から、外へ何 m か。
float ringOf(vec2 p) {
  vec2 q = abs(p - MIDDLE);
  return q.x > (q.y + ${f(side.offset)}) * ${f(Math.tan(half))} ? length(q - vec2(${f(end.offset)}, 0.)) - ${f(end.radius)} : length(q + vec2(0., ${f(side.offset)})) - ${f(side.radius)};
}
float alongOf(vec2 p) {
  vec2 q = p - MIDDLE; bool ends = abs(q.x) > (abs(q.y) + ${f(side.offset)}) * ${f(Math.tan(half))};
  if (ends) { float a = atan(q.y, abs(q.x) - ${f(end.offset)}) * ${f(end.radius)}; return q.x > 0. ? a : ${f(lap / 2)} - a; }
  return q.y > 0. ? ${f(lap / 4)} + ${f(side.radius)} * atan(-q.x, q.y + ${f(side.offset)}) : ${f(lap * 0.75)} + ${f(side.radius)} * atan(q.x, ${f(side.offset)} - q.y);
}
`

const glsl = `
${places}
uniform sampler2D uPosts;
float bowl(vec2 p) { return ringOf(p); }
// 映ったり透けたりして見える空の色。high は、地平（0）から天頂（1）まで。曇りと夕方は、雲の色になる。
vec3 skyAt(float high) { return mix(mix(uLow, uTop, high), uCloud.rgb, uSunCol.r > 0. ? 0. : min(uCloud.a, 1.)); }
// 布か（1）、光を通す板か（0）。soft は、つなぎ目をぼかす幅。
float clothOf(vec2 p, float soft) { vec2 q = abs(p - MIDDLE); return smoothstep(-soft, soft, q.y - (q.x - ${f(end.offset)}) * ${f(Math.tan(joint))}); }
vec3 roofGlow(vec2 p, float cloth) {
  if (uSunCol.r > 0.) return uSunCol * uSun.z * mix(p.x > 0. ? ${vec(roof.glow.north)} : ${vec(roof.glow.south)}, p.y > 0. ? ${vec(roof.glow.back)} : ${vec(roof.glow.main)}, cloth);
  return uFlood > .5 ? vec3(0.) : uSky * mix(vec3(.27, .262, .225), vec3(.19, .168, .115), cloth);
}
float alongside(vec3 n, vec2 p) { vec2 m = inward(p); return .17 * abs(dot(n.xy, vec2(-m.y, m.x))); }
float roofPart(vec3 p, vec3 n, float here) {
  vec2 m = vec2(-dot(n.xy, inward(p.xy)), n.z), a = normalize(vec2(${f(lattice.far[1])} - here, max(${f(roof.cover.high)} - p.z, .1)));
  vec2 b = normalize(p.z > LOFT && here > DECK - .05 ? vec2(BACK - here, max(${f(shadow.eave.z[0])} - p.z, 0.)) : vec2(DECK - here, max((here > DECK - .05 ? LID : BROW) - p.z, 0.) + .001)); if (b.x <= a.x) return 0.;
  float l = length(m), s = m.x * a.y - m.y * a.x, t = m.x * b.y - m.y * b.x; if (dot(m, a) < 0.) s = l * sign(s); if (dot(m, b) < 0.) t = l * sign(t);
  return max(0., .5 * (s - t)) + alongside(n, p.xy) * length(a - b);
}
float thinOf(vec2 p) { return mix(p.x > 0. ? ${f(through.straight.north)} : ${f(through.straight.south)}, ${f(through.straight.side)}, clothOf(p, 8.)); }
float overOf(float far) { return ${f(shadow.high + roof.cover.thick)} - ${f(shadow.fall)} * (far - ${f(shadow.from)}); }
bool aloft(vec3 p, float here) { return p.z > ${f(band.z[1] - 0.1)} || here > ${f(band.far[1])} && p.z > overOf(max(here, ${f(shadow.from)})) + .02 && here < BACK; }
float drawn(vec2 at, float v, float blur, vec2 pick) { return dot(textureLod(uPosts, vec2(alongOf(at) / ${f(lap)}, v), max(log2(blur / ${f(lap / COLUMNS)}), 0.)).rg, pick); }
vec2 hallLight(vec2 p, float blur) { return textureLod(uPosts, vec2(alongOf(p) / ${f(lap)}, .5), max(log2(blur / ${f(lap / COLUMNS)}), 0.)).ba; }
float pastEdge(vec3 p, vec2 k, float t, float off, float speed, float soft) {
  vec2 lift = speed * vec2(${f(band.z[0] - lattice.z)}, ${f(band.z[1] - lattice.z)}); float low = ${f(band.far[0] - 0.22)} - max(lift.x, lift.y), high = ${f(band.far[1] + 0.08)} - min(lift.x, lift.y);
  float open = (1. - clamp((min(off + soft, high) - max(off - soft, low)) / (2. * soft), 0., 1.)) * smoothstep(soft, -soft, off - ${f(lattice.far[1])}); if (open <= 0.) return 0.;
  if (off > low) return open * (1. - drawn(p.xy + k * t, (off - ${f(NEAR)}) / ${f(DEEP)}, soft * 1.2, vec2(0., 1.)));
  if (speed < -.5) return open;
  float up = (${f(lights.foot[0])} - off - speed * ${f(lights.foot[1] - lattice.z)}) / (speed + ${f((lights.foot[0] - lights.top[0]) / poleHigh)});
  return up < 0. || up > ${f(poleHigh)} ? open : open * (1. - drawn(p.xy + k * (t + up + ${f(lights.foot[1] - lattice.z)}), up / ${f(poleHigh)}, soft * 1.2, vec2(1., 0.)));
}
// p から日へ向かう線が、前の壁から far m の線を越えるまでに、何 m 上がるか。k は、1 m 上がる間に横へ進む長さと向き。
float climb(vec2 p, vec2 k, float far) {
  vec2 q = p - MIDDLE, side = vec2(q.x < 0. ? -1. : 1., q.y < 0. ? -1. : 1.); q *= side; k *= side; bool ends = q.x > (q.y + ${f(side.offset)}) * ${f(Math.tan(half))};
  vec2 c = ends ? q - vec2(${f(end.offset)}, 0.) : q + vec2(0., ${f(side.offset)}); float r = far + (ends ? ${f(end.radius)} : ${f(side.radius)}), a = max(dot(k, k), 1e-6), b = dot(c, k);
  return (sqrt(max(b * b - a * (dot(c, c) - r * r), 0.)) - b) / a;
}
float reach(vec3 p, vec2 k) {
  float here = ringOf(p.xy), wide = max(length(k), 1e-3), lit = 1.;
  if (here > BACK + .2) return max(step(${f(overOfNumber(pane.far))}, p.z + (here - BACK) / wide), step(0., dot(k, p.xy - MIDDLE)));
  if (aloft(p, here)) return 1.;
  if (p.z < LOFT || here < DECK - .05 && p.z < BROW) { float t = (here > DECK - .05 ? LID : BROW) - p.z, soft = .06 + max(t, 0.) * .005 * wide; lit = smoothstep(soft, -soft, ringOf(p.xy + k * t) - DECK); if (lit <= 0.) return 0.; }
  float t = max(${f(lattice.z)} - p.z, .3), soft = .06 + t * .0024 * (1. + wide), off = ringOf(p.xy + k * t); if (off < 5.) return lit;
  float open = pastEdge(p, k, t, off, ringOf(p.xy + k * (t + 1.)) - off, soft);
  if (off < ${f(lattice.far[1])} - soft) return lit * open;
  float rise = (BACK - here) / wide; if (p.z + rise > ${f((shadow.eave.z[0] + shadow.eave.z[1]) / 2)}) return lit * max(open, thinOf(p.xy + k * max(RIM - 3. - p.z, .5)));
  rise = climb(p.xy, k, BACK); float z = p.z + rise; vec2 q = p.xy + k * min(rise, max(RIM - 3. - p.z, .5)), w = p.xy + k * rise;
  float rest = z > ${f((shadow.eave.z[0] + shadow.eave.z[1]) / 2)} ? thinOf(q) : ${f(through.window)} * smoothstep(${f(pane.z[0] - 0.1)}, ${f(pane.z[0] + 0.1)}, z) * smoothstep(${f(pane.z[1] + 0.1)}, ${f(pane.z[1] - 0.1)}, z) * (w.y < 0. && w.x > ${f(wall0)} && w.x < ${f(wall1)} ? 0. : 1.) * (here > CREST.x ? 1. : smoothstep(-.1, .1, p.z + climb(p.xy, k, CREST.x) - CREST.y));
  return lit * max(open, rest);
}
float byBoards(vec3 p, vec2 k) {
  if (abs(k.x) < .3) return 0.; float hit = 0.;
  ${[[north.x, [north.box[0], north.y[1]], north.z], [south.x, south.y, south.z]].map(([x, [y0, y1], [z0, z1]]) => `{ float t = (${f(x)} - p.x) / k.x; vec2 q = vec2(p.y + k.y * t, p.z + t); if (t > 1.) hit = max(hit, smoothstep(.15, -.15, max(max(${f(y0)} - q.x, q.x - ${f(y1)}), max(${f(z0)} - q.y, q.y - ${f(z1)})))); }`).join(' ')}
  return hit;
}
vec3 askedAt = vec3(1e9); float asked = 0.;
float sunlit(vec3 p) {
  if (uSunCol.r <= 0.) return 0.; if (p == askedAt) return asked;
  vec2 k = uSun.xy / max(uSun.z, .02); float lit = reach(p, k); askedAt = p; asked = lit > 0. ? lit * (1. - byBoards(p, k)) : 0.;
  return asked;
}
// 磨いた金物のまわりの明るさ。すぐ後ろの床と席、屋根の裏、足もとの芝と、その金物に日が当たる割合。upper は、上層だけの、映り込みを弱める割合（下層は 0）。
vec3 light(vec3 albedo, vec3 p, vec3 n, float shade);
struct Around { vec3 rows, roof, lawn; float sun, upper; };
Around around(vec3 p) {
  Around a; bool high = p.z > LID; vec3 day = uSunCol * uSun.z; a.sun = sunlit(p); a.upper = 0.;
  a.rows = light(vec3(.07, .06, .046), p - vec3(inward(p.xy) * 1.2, .3), vec3(0., 0., 1.), .6) + day * .0015; float cloth = clothOf(p.xy, 8.); a.roof = roofGlow(p.xy, cloth) * .35;
  a.lawn = day * mix(vec3(.0025, .0036, .0018), vec3(.045, .042, .026), high ? .25 : a.sun);
  if (high) { float main = smoothstep(.4, .9, inward(p.xy).y); a.rows *= mix(1., .5, main); a.roof *= mix(2.5, 1., cloth) * vec3(1.1, .93, .95); a.upper = 1. - cloth * (smoothstep(${f(d.upper_wall_top + 0.25)}, ${f(d.upper_wall_top + 0.12)}, p.z) * (.3 + .25 * main) + smoothstep(${f(d.upper_wall_top)}, ${f(d.upper_wall_top - 0.1)}, p.z) * (.2 - .1 * main)); }
  return a;
}
// 磨いた金物に映る景色。r は映る向き。
vec3 scenery(vec3 p, vec3 r, Around a) {
  float go = dot(r.xy, inward(p.xy)), rise = max(RIM - p.z, 0.) / max(r.z, .05), open = smoothstep(.3, -.2, (ringOf(p.xy + r.xy * rise) - EDGE) / max(rise, 1.)) * smoothstep(0., .3, r.z);
  float toward = .5 + .5 * dot(normalize(r.xy + 1e-4), normalize(uSun.xy + 1e-4)); vec2 dim = a.upper > 0. ? a.upper * vec2(mix(.3, 1., smoothstep(-.55, .65, go)), mix(.65, 1., toward)) : vec2(1.);
  vec3 c = mix(mix(a.rows * (.35 + vec3(.9, .68, .68) * a.sun), a.rows * .7, smoothstep(-.6, -.15, r.z)), a.roof * dim.x, smoothstep(.2, .6, r.z)); c = mix(c, a.lawn, smoothstep(-.3, .3, go) * smoothstep(.2, -.1, r.z));
  float haze = mix(.1, .5, toward);
  return mix(c, .4 * dim.y * mix(mix(uLow, uTop, smoothstep(0., .8, r.z)), uCloud.rgb, haze), open) + a.sun * uSunCol * .34 * pow(max(dot(r, uSun), 0.), 4.);
}
bool darkPaint(vec3 c) { return c.g > .012 && c.g < .05; }
vec3 matte(vec3 c, vec3 p, vec3 n) {
  vec3 paint = light(c * 8.1, p, n, 1.) * mix(vec3(.3, .27, .22), vec3(1.9), smoothstep(-.4, .9, n.z));
  float far = distance(uEye, p);
  if (far > 18. || p.z > LOFT || c.b > 2. * c.g) return paint;
  vec3 r = reflect(normalize(p - uEye), n);
  float rise = (RIM - p.z) / max(.05, r.z);
  float sky = smoothstep(-.12, .23, (EDGE - ringOf(p.xy + rise * r.xy)) / rise) * smoothstep(.03, .35, r.z);
  return paint + (skyAt(clamp(r.z, 0., 1.)) * .051 + uSky * .023) * sky * (1. - smoothstep(6., 18., far));
}
float skyPart(vec3 p, vec3 n, float here, vec2 m) {
  float up = max(RIM - p.z, .5), way = dot(n.xy, m); vec2 a = normalize(vec2(here - EDGE, up)), b = normalize(vec2(here + mix(${f(2 * (side.radius - side.offset))}, ${f(2 * (end.offset + end.radius))}, m.x * m.x) + EDGE, up));
  if (here > DECK && p.z < LOFT) a = normalize(vec2(here - DECK, max(LID - p.z, .2)));
  float open = a.x < b.x ? max(0., .5 * (n.z * (b.x - a.x) + way * (a.y - b.y))) + alongside(n, p.xy) * length(a - b) : 0.;
  if (here > DECK && p.z > LOFT && here < BACK - .3) { vec2 c = normalize(vec2(BACK - here, max(${f(pane.z[0])} - p.z, 0.))), e = normalize(vec2(BACK - here, max(${f(pane.z[1])} - p.z, .1))); open += ${f(through.window)} * max(0., .5 * (n.z * (c.x - e.x) - way * (e.y - c.y))) * (p.y < 0. && p.x > ${f(wall0)} && p.x < ${f(wall1)} ? 0. : 1.); }
  return open;
}
vec2 tuned(vec3 p, float here) {
  bool high = p.z > LOFT; float cloth = clothOf(p.xy, high ? 26. : 14.); vec2 k = uSun.xy / max(uSun.z, .02), tone;
  if (high) { vec3 t = mix(p.x > 0. ? ${vec(roof.shade.upper.north)} : ${vec(roof.shade.upper.south)}, p.y > 0. ? ${vec(roof.shade.upper.back)} : ${vec(roof.shade.upper.main)}, cloth); tone = vec2(mix(t.x, t.y, smoothstep(${roof.shade.upper.at.map(f)}, here)), t.z); }
  else { vec4 t = mix(p.x > 0. ? ${vec(roof.shade.lower.north)} : ${vec(roof.shade.lower.south)}, p.y > 0. ? ${vec(roof.shade.lower.back)} : ${vec(roof.shade.lower.main)}, cloth); tone = t.xy * mix(mix(t.z, 1., smoothstep(1., 12., here)), t.w, smoothstep(15., 25., here) * smoothstep(28.5, 27.7, here) * (p.y < 0. ? smoothstep(22., 26., abs(p.x) + 30. * (1. - cloth)) : 1.)); }
  if (uSunCol.r > 0.) {
    vec2 away = -uSun.xy / max(uSun.z, .35) * 1.63, q = (p.xy - MIDDLE) / 100.; away *= min(1., 1.3 / max(length(away), .01)); vec4 lean = high ? vec4(${roof.shade.lean.upper.map(f)}) : vec4(${roof.shade.lean.lower.map(f)}); float t = dot(q, away);
    tone *= exp(mix((p.x > 0. ? lean.z : lean.w) * (t - sign(q.x) * 1.1 * away.x), (p.y > 0. ? lean.y : lean.x) * (t - sign(q.y) * (high ? .92 : .74) * away.y), cloth));
    if (high && p.y < 0.) tone *= mix(1., mix(.8, 1.1, smoothstep(.2, .45, abs(q.x))), smoothstep(26., 32., here) * cloth);
  }
  return mix(tone, vec2(1.), uSunCol.r > 0. ? .7 * smoothstep(10., 8.5, ringOf(p.xy + k * max(${f(lattice.z)} - p.z, 0.))) : 0.);
}
float cave(vec3 p, float here) { return p.z < LOFT ? mix(1., .3, smoothstep(-1., 7., here - DECK)) : 1.; }
vec2 ambient(vec3 p, vec3 n) {
  float here = ringOf(p.xy); vec2 m = inward(p.xy); float turn = dot(n.xy, m);
  if (here > BACK + .2 || aloft(p, here)) return vec2(.5 + .5 * n.z, .5 - .3 * n.z);
  float back = (.06 + .94 * pow(.5 + .5 * turn, 1.5)) * (1. - .55 * max(n.z, 0.)) + .25 * max(-n.z, 0.);
  return (here > 0. ? tuned(p, here) : vec2(1.)) * vec2(skyPart(p, n, here, m), back * cave(p, here));
}
${list('vec3', 'AIM', groups.map(g => g.aim.toArray()))} ${list('float', 'POWER', groups.map(g => g.power))}
float floodlight(vec3 p, vec3 n) {
  float e = 0., here = ringOf(p.xy), over = here > DECK + .05 && p.z < LOFT ? (LID - p.z) / (here - DECK) : 99.;
  for (int i = 0; i < ${groups.length}; i++) { vec3 v = uLamp[i] - p; float r = length(v); e += POWER[i] * max(dot(n, v) / r, 0.) / max(r * r, 900.) * smoothstep(.25, .85, dot(-v / r, AIM[i])) * smoothstep(over + .05, over - .05, v.z / length(v.xy)); }
  return e * (uFlood > .95 ? 10000. : 7500.) * (p.z > .5 ? uStands : 1.);
}
// 屋根の縁の影の端が、p の後ろへ何 m の所にあるか。負なら、p は日かげで、日なたはその分だけ前にある。
float strip(vec3 p) { return EDGE - ringOf(p.xy + uSun.xy / max(uSun.z, .02) * max(${f(lattice.z)} - p.z, 0.)); }
// 日の当たった床と席から、すぐ前の、後ろか下を向いた面へはね返る暖かい光。
float rebound(vec3 p, vec3 n, float here) {
  vec2 k = uSun.xy / max(uSun.z, .02); float wide = strip(p) + .3; if (p.z < LOFT) wide = min(wide, DECK - ringOf(p.xy + k * max(LID - p.z, 0.)));
  return mix(mix(.4, .2, smoothstep(0., .8, here)), .5, smoothstep(2., 16., here)) * smoothstep(-.4, 2.5, wide) * (.1 + .9 * max(-dot(n.xy, inward(p.xy)), 0.) + .8 * max(-n.z, 0.));
}
vec3 indoor(vec3 p, vec3 n) {
  float here = ringOf(p.xy); if (here > BACK || p.z > RIM) return vec3(0.);
  vec3 spill = .85 * roofGlow(p.xy, clothOf(p.xy, 8.)); spill = mix(spill, vec3(dot(spill, vec3(.333))), .4); vec3 e = spill * roofPart(p, n, here); if (p.z < .3) return e; if (here > 0.) e *= tuned(p, here).y;
  bool high = here > DECK - .1 && p.z > LOFT; vec2 m = inward(p.xy); if (!high) e *= 1. - .5 * max(-dot(n.xy, m), 0.); float cloth = clothOf(p.xy, 8.);
  if (high && uSunCol.r > 0.) return e + uSunCol * uSun.z * (max(-dot(n.xy, m), 0.) * mix(p.x > 0. ? ${f(roof.glow.rows.north)} : ${f(roof.glow.rows.south)}, p.y > 0. ? ${f(roof.glow.rows.back)} : ${f(roof.glow.rows.main)}, cloth) + ${vec(roof.glow.lawn)} * max(dot(n.xy, m), 0.));
  if (uSunCol.r > 0. && here > (n.z > .5 ? ${f(stadium.front_wall.outer - 0.18)} : ${f(stadium.front_wall.outer + 0.02)})) e += uSunCol * uSun.z * vec3(1., .92, .8) * rebound(p, n, here);
  if (here > 0.) { vec3 up = vec3(0., 0., 1.); e += .1 * max(-dot(n.xy, m), 0.) * vec3(1., .95, .88) * (spill * roofPart(p, up, here) + uSky * skyPart(p, up, here, m)); }
  if (p.z < LOFT && here > DECK) e += uIndoor * vec3(1., .94, .82) * .05 * smoothstep(0., 7., here - DECK) * (uFlood > .5 ? 1.6 : 1.);
  return e;
}
vec3 veil(vec3 p) { return uFlood > .5 ? vec3(.0035, .0045, .006) * smoothstep(30., 130., distance(p, uEye)) : vec3(0.); }
vec3 farCrowd(vec3 p) { return vec3(mix(.6, 1.4, hash(floor(p.xy * 2.7) + .5))); }
float opening(vec3 p, vec3 r) { if (r.z < .02) return 0.; vec2 q = p.xy + r.xy * max(RIM - p.z, 0.) / r.z; return smoothstep(1., -1., ringOf(q) - EDGE); }
`
function overOfNumber(far) { return shadow.high + roof.cover.thick - shadow.fall * (far - shadow.from) }

export const hidden = `${places}
float hidden(vec3 lamp, vec3 eye) {
  float here = ringOf(eye.xy), rise = lamp.z - eye.z; if (rise <= .5) return 0.; vec2 k = (lamp.xy - eye.xy) / rise;
  float hood = here > DECK && eye.z < LID ? smoothstep(-.2, .2, ringOf(eye.xy + k * (LID - eye.z)) - DECK) : 0.;
  return max(hood, eye.z < RIM ? smoothstep(-.1, .1, ringOf(eye.xy + k * (RIM - eye.z)) - EDGE) : 0.);
}`

const facing = 343.19 - 360, noon = [250, 58.5]
const suns = { day: noon, cloudy: noon, evening: [280 - facing, 6], dusk: [285 - facing, 1] }
export const shade = () => ({ glsl, lamps: groups.map(g => g.at), suns, uniforms: { uPosts: { value: edgeShadow() } } })
