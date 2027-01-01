import * as THREE from '../../vendor/three.used.min.js'
import { d, lap, ring, stadium, upperFront } from './geometry.js'
import { lamps } from './lamps.js'
import { arc, columns, read, ribs, roof, through } from './roof.js'
import { benches } from './rows.js'
import { bunches } from '../../src/detail/glow.js'

const { main, north: goal } = stadium.lower.stands, { straight: [X, Y], radius: R } = stadium.upper.ring, quarter = Math.PI / 2 * R, { upper_wall: brow, parapet, back_wall: rear } = stadium.shell.stands
const f = x => x.toFixed(4), vector = v => new THREE.Vector3(...v), vec3 = v => `vec3(${v.toArray().map(f)})`
const total = lamps.reduce((sum, { power = 1 }) => sum + power, 0), groups = bunches(lamps, 30).map(({ at, aim, power }) => ({ at: vector(at), aim: vector(aim).sub(vector(at)).normalize(), power: power / total }))

// 屋根の表。四半分の対称なので、x と y が正の所だけを持つ。
// ROOF は、上から見た升目。[屋根の高さ, 先の縁から奥へ, 後ろの縁から手前へ, 骨の番号]。弧のふくらみも入っているので、影の縁が波の形になる。
// RIM は、上の層の輪に沿った 1 m ごと。[先の縁の s, その高さ, 後ろの低い壁の s, 屋根の後ろの縁の高さ]。
// 次の2つは一周ぶん。LAST は、上の層の輪に沿って、いちばん後ろの椅子の背の s。POSTS は、骨の番号 −47〜48 が横、次の3段が縦。前の柱の [高さ 0 での x, y, 1 m 上がるごとの x, y]、骨の外の端の [x, y, z, 後ろの柱が 1 m 上がるごとに外へ動く長さ]、骨の [外への向き x, y, 外へ 1 m ごとの上がり, 0]。
const GRID = { step: 0.75, w: 160, h: 140 }, LOW = 32, HIGH = 46, NEAR = 6, RIM = { n: Math.ceil(lap / 4) + 1, from: -14, to: 32 }
const bays = Array.from({ length: 24 }, (_, r) => [ribs.get(r), ribs.get(r + 1)]), off = ({ tip, way }, x, y) => way[0] * (y - tip[1]) - way[1] * (x - tip[0])
export function roofAt(x, y) {
  let best = null
  for (const [i, [p, q]] of bays.entries()) {
    const a = off(p, x, y), b = off(q, x, y); if (a < -1e-6 || b > 1e-6) continue
    const t = a / (a - b), s = p.way[0] * (x - p.tip[0]) + p.way[1] * (y - p.tip[1]), s2 = q.way[0] * (x - q.tip[0]) + q.way[1] * (y - q.tip[1]), at = s + (s2 - s) * t, long = p.long + (q.long - p.long) * t
    const k = Math.max(0, Math.min(1, at / long)), point = arc(i, [k * p.long, k * q.long])(t), chord = [0, 1].map(j => p.at(k * p.long)[j] * (1 - t) + q.at(k * q.long)[j] * t), push = Math.hypot(point[0] - chord[0], point[1] - chord[1])
    if (!best || Math.abs(at) < Math.abs(best.at)) best = { at, z: point[2], front: at + push, back: long - at - push, rib: i + t }
  }
  return best
}
const FLOAT = 1015, RGBA = 1023, SEATS = { n: 1024, to: 32, back: 0.25, high: 0.84 }
function lastSeats() {
  const list = new Uint8Array(SEATS.n * 4), size = lap / SEATS.n
  for (const { deck, s, count, edge } of benches.filter(({ deck }) => deck.name === 'upper')) for (let i = Math.ceil(edge(0) / size - 0.5); i <= edge(count) / size - 0.5; i++) { const at = (i % SEATS.n + SEATS.n) % SEATS.n * 4; list[at] = Math.max(list[at], byte(s + SEATS.back, 0, SEATS.to)) }
  return list
}
const lean = (p, q) => [0, 1].map(i => (q[i] - p[i]) / (q[2] - p[2]))
const posts = () => new Float32Array([
  ({ foot, head }) => { const way = lean(foot, head); return [foot[0] - way[0] * foot[2], foot[1] - way[1] * foot[2], ...way] },
  ({ rear: low, end }) => [...end, Math.hypot(...lean(low, end))],
  ({ way, long, top }) => [...way, (top(long) - top(0)) / long, 0]
].flatMap(row => columns.flatMap(row)))
const byte = (v, a, b) => Math.round(255 * Math.max(0, Math.min(1, (v - a) / (b - a))))
const texture = (data, w, h) => { const map = new THREE.DataTexture(data, w, h); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true; return map }
export function tables() {
  const grid = new Uint8Array(GRID.w * GRID.h * 4), rim = new Uint8Array(RIM.n * 4)
  for (let j = 0; j < GRID.h; j++) for (let i = 0; i < GRID.w; i++) {
    const at = roofAt(i * GRID.step, j * GRID.step)
    grid.set(at ? [byte(at.z, LOW, HIGH), byte(at.front, -NEAR, NEAR), byte(at.back, -NEAR, NEAR), byte(at.rib, 0, 24)] : [byte(40, LOW, HIGH), 0, 255, 0], (j * GRID.w + i) * 4)
  }
  const edge = (u, key) => { const [a, b] = [ring(u, 0), ring(u, 1)].map(p => [Math.abs(p.x), Math.abs(p.y)]), way = [b[0] - a[0], b[1] - a[1]]
    for (const [p, q] of bays) { const [[x0, y0], [x1, y1]] = [p[key], q[key]], [ex, ey] = [x1 - x0, y1 - y0], det = way[0] * -ey + way[1] * ex, [dx, dy] = [x0 - a[0], y0 - a[1]], s = (dx * -ey + dy * ex) / det, t = (way[0] * dy - way[1] * dx) / det; if (t >= -1e-6 && t <= 1 + 1e-6 && s > RIM.from) return { s, z: p[key][2] + (q[key][2] - p[key][2]) * t } }
    throw Error('屋根の縁が見つからない：' + u) }
  for (let u = 0; u < RIM.n; u++) { const v = Math.min(u, lap / 4 - 1e-3), tip = edge(v, 'tip'), end = edge(v, 'end'); rim.set([byte(tip.s, RIM.from, RIM.to), byte(tip.z, LOW, HIGH), byte(read(parapet.line, v), RIM.from, RIM.to), byte(end.z, LOW, HIGH)], u * 4) }
  return { grid, rim, GRID, RIM, LOW, HIGH, NEAR }
}

const rise = d.upper_rise / d.row_depth, wallTop = '(slope(s) + above(p.xy))'
const OUTER = 12, lip = brow.cap.at(-2), under = brow.foot[3], ceiling = brow.back_soffit[1], { lit: { north, south }, signs } = stadium.shell.roof.screens, board = ([{ x, y, z }, sign]) => `byBoard(p, k, uSun.z > .656 ? vec2(${f(x)}, ${f(z[0])}) : vec2(${f(sign.x)}, ${f(sign.z[0])}), vec3(${y.map(f)}, ${f(z[1])}))`
const rearThick = Object.fromEntries(columns.map(({ kind, rearThick }) => [kind, rearThick]))
const [tip8, end8] = [ribs.get(8).tip, ribs.get(8).end], slope8 = (end8[1] - tip8[1]) / (end8[0] - tip8[0])
export const places = `
uniform highp sampler2D uRoof, uRim, uLast, uPosts;
const float DECK = ${f(under[0])}, LID = ${f(under[1])};
float ringOf(vec2 p) { return length(max(abs(p) - vec2(${f(X)}, ${f(Y)}), 0.)) - ${f(R)}; }
float along(vec2 p) { vec2 q = abs(p), c = q - vec2(${f(X)}, ${f(Y)}); return c.x > 0. && c.y > 0. ? ${f(X)} + ${f(R)} * atan(c.x, c.y) : q.y * ${f(X)} > q.x * ${f(Y)} ? min(q.x, ${f(X)}) : ${f(X + quarter + Y)} - min(q.y, ${f(Y)}); }
float slope(float s) { return ${f(d.upper_back_floor)} + (s - ${f(upperFront(4))}) * ${f(rise)}; }
float above(vec2 p) { return mix(p.y > 0. ? ${f(parapet.above.back)} : ${f(parapet.above.main)}, p.x > 0. ? ${f(parapet.above.north)} : ${f(parapet.above.south)}, smoothstep(${f(X)}, ${f(X + quarter)}, along(p))); }
vec4 rimOf(vec2 p) { vec4 v = texture2D(uRim, vec2((along(p) + .5) / ${f(RIM.n)}, .5)); return vec4(${f(RIM.from)}, ${f(LOW)}, ${f(RIM.from)}, ${f(LOW)}) + v * vec4(${f(RIM.to - RIM.from)}, ${f(HIGH - LOW)}, ${f(RIM.to - RIM.from)}, ${f(HIGH - LOW)}); }
vec3 roofOf(vec2 p) { vec3 v = texture2D(uRoof, (abs(p) / ${f(GRID.step)} + .5) / vec2(${f(GRID.w)}, ${f(GRID.h)})).xyz; return vec3(${f(LOW)}, ${f(-NEAR)}, ${f(-NEAR)}) + v * vec3(${f(HIGH - LOW)}, ${f(NEAR * 2)}, ${f(NEAR * 2)}); }
float hood(vec3 p) { float s = ringOf(p.xy); return p.z < LID + .3 && s < ${f(OUTER)} ? s - DECK : -30.; }
bool upperDeck(vec3 p) { return p.z > ${f(ceiling)} && ringOf(p.xy) > -.2; }
bool panelled(vec2 p) { return p.x < 0. && abs(p.y) < ${f(tip8[1])} + (-p.x - ${f(tip8[0])}) * ${f(slope8)}; }
bool aloft(vec3 p) { vec3 r = roofOf(p.xy); return r.y > -1. && p.z > r.x - .45; }
`

const glsl = `
${places}
float bowl(vec2 p) { return max(abs(p.x) - ${f(goal.wall)}, abs(p.y) - ${f(main.wall)}); }
float byRoof(vec3 p, vec2 k) {
  float a = ${f(LOW)} - p.z, b = ${f(HIGH)} - p.z, ha = p.z + a - roofOf(p.xy + k * a).x, hb = p.z + b - roofOf(p.xy + k * b).x, t = b; vec3 r;
  for (int i = 0; i < 6; i++) { t = i == 1 || i == 3 ? (a + b) * .5 : clamp(a - ha * (b - a) / (hb - ha), a, b); r = roofOf(p.xy + k * t); float h = p.z + t - r.x; if (h < 0.) { a = t; ha = h; } else { b = t; hb = h; } }
  if (t < .5) return 1.; float soft = min(t * .0047 * (1. + dot(k, k)), 3.), tube = uSun.z > .656 ? 0. : .11 + .06 * length(k); vec2 q = p.xy + k * t;
  return 1. - (1. - (panelled(q) ? ${f(through.south)} : ${f(through.membrane)})) * smoothstep(-soft, soft, r.y + tube) * smoothstep(-soft, soft, r.z + tube);
}
float byDeck(vec3 p, vec2 k) {
  float hit = 0., t = LID - p.z; if (t > 0.) hit = smoothstep(-.08, .08, ringOf(p.xy + k * t) - DECK);
  t = ${f(lip[1])} - p.z; if (t > 0. && ringOf(p.xy) < .1) hit = max(hit, smoothstep(-.08, .08, ringOf(p.xy + k * t) - ${f(lip[0] - 0.2)})); return hit;
}
float lapOf(vec2 p) { float a = along(p), u = p.y < 0. ? a : ${f(lap / 2)} - a; return p.x < 0. ? ${f(lap)} - u : u; }
float lastOf(vec2 p) { return texture2D(uLast, vec2(lapOf(p) / ${f(lap)}, .5)).x * ${f(SEATS.to)}; }
float ribAt(vec2 p) { float r = texture2D(uRoof, (abs(p) / ${f(GRID.step)} + .5) / vec2(${f(GRID.w)}, ${f(GRID.h)})).w * 24.; if (p.x < 0.) r = 48. - r; return p.y < 0. ? -r : r; }
float cover(float off, float wide, float soft) { return smoothstep(-soft, soft, wide - off) - smoothstep(-soft, soft, -wide - off); }
float cross2(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x; }
vec4 ribTexel(float r, int j) { return texelFetch(uPosts, ivec2(int(mod(r + 47., 96.)), j), 0); }
// 傾いた柱。at は高さ 0 での所、way は 1 m 上がるごとの動き、top は頭の高さ。
float byPost(vec3 p, vec2 k, vec2 at, vec2 way, float top, float wide) { vec2 m = k - way, off = p.xy - at - way * p.z; float t = -dot(off, m) / dot(m, m); return t < .02 || p.z + t > top ? 0. : cover(length(off + m * t), wide, max(t * .0047 * length(vec3(k, 1.)), .04)); }
float byFront(vec3 p, vec2 k, float r, float top, float wide) { vec4 c = ribTexel(r, 0); return byPost(p, k, c.xy, c.zw, top, wide); }
// 骨 r の後ろの柱と、骨。
float byRear(vec3 p, vec2 k, float r, float thick, float wide) {
  vec4 u = ribTexel(r, 1), g = ribTexel(r, 2); float hit = byPost(p, k, u.xy - g.xy * u.w * u.z, g.xy * u.w, u.z, thick), t = cross2(p.xy - u.xy, g.xy) / cross2(g.xy, k), s = dot(p.xy + k * t - u.xy, g.xy), up = p.z + t - u.z - .3 - s * g.z;
  return t > .3 && s < 0. && s > -20. && up < 0. ? max(hit, smoothstep(-1., 1., (up + .9) / max(t * wide, .04))) : hit;
}
// 屋根の後ろの縁を一周する管の、骨 r から次まで。
float byRing(vec3 p, vec2 k, float r, float wide) {
  vec3 u = ribTexel(r, 1).xyz, e = ribTexel(r + 1., 1).xyz - u; u -= p; float det = cross2(k, e.xy), t = cross2(u.xy, e.xy) / det;
  return t < .3 ? 0. : cover(abs(t - u.z - e.z * cross2(u.xy, k) / det), .1 + .1 / length(k), max(t * wide, .04));
}
// 角の丸い四角（真ん中から角の円の中心まで c、円の半径 r）の中から引いた線が、外へ出る所。
float leaving(vec2 p, vec2 k, vec2 c, float r) {
  vec2 a = (c + r - p * sign(k)) / max(abs(k), 1e-4); float t = min(a.x, a.y); vec2 q = p + k * t; if (min(abs(q.x) - c.x, abs(q.y) - c.y) < 0.) return t;
  q = p - sign(q) * c; float z = dot(k, k), b = dot(q, k); return (sqrt(max(b * b - z * (dot(q, q) - r * r), 0.)) - b) / z;
}
float byEdge(vec3 p, vec2 k) {
  float far = length(k); if (far < 1.15) return 0.; float t = max(leaving(p.xy, k, vec2(${f(X)}, ${f(Y)}), ${f(R + Math.max(...parapet.line.map(([, s]) => s)))}), 0.), s, near = 1., hit = 0., wide = .0047 * (1. + far * far) / far, high;
  for (int i = 0; i < 3; i++) { vec2 q = p.xy + k * t, n = max(abs(q) - vec2(${f(X)}, ${f(Y)}), 0.), r = rimOf(q).zw; s = r.x; high = r.y; near = max(dot(sign(q) * normalize(n + 1e-4), k), .15 * far); t = max(t - (length(n) - ${f(R)} - s) / near, 0.); }
  float z = p.z + t, soft = clamp(t * wide, .12, 1.5);
  if (far > 1.4) { hit = smoothstep(soft, -soft, z - slope(s) - above(p.xy + k * t)); if (hit > .99) return hit; }
  if (z > high + 2.) return hit;
  if (far > 1.4 && z - slope(s) < 4.) {
    float a = lastOf(p.xy + k * (t - 1.5 / near)), last = min(a, lastOf(p.xy + k * (t - (s - a) / near))), back = (s - last) / near;
    if (t > back) hit = max(hit, smoothstep(soft, -soft, z - back - slope(last) - ${f(SEATS.high - (d.chair_from_edge + SEATS.back) * rise)})); if (hit > .99) return hit;
  }
  float a = floor(ribAt(p.xy + k * (t - 3. / near)) + .5), b = floor(ribAt(p.xy + k * (t + 1.6 / near))); bool small = abs(abs(b) - 24.) < 10.5;
  float thick = small ? ${f(roof.masts.short.thick * 0.55)} : ${f(roof.masts.front.thick * 0.55)}; hit = max(hit, byFront(p, k, a, high, thick));
  thick = small ? ${f(rearThick.short * 0.55)} : ${f(rearThick.front * 0.55)}; hit = max(hit, max(byRear(p, k, b, thick, wide), byRear(p, k, b + 1., thick, wide))); return max(hit, byRing(p, k, b, wide));
}
// 板 1 枚。foot は板の x と下の縁の z、area は左右の y と上の縁の z。
float byBoard(vec3 p, vec2 k, vec2 foot, vec3 area) { float t = (foot.x - p.x) / k.x; vec2 q = vec2(p.y + k.y * t, p.z + t); return t > 0. ? smoothstep(.15, -.15, max(max(area.x - q.x, q.x - area.y), max(foot.y - q.y, q.y - area.z))) : 0.; }
float byScreens(vec3 p, vec2 k) { if (abs(k.x) < 1e-3) return 0.; return max(${[[north, signs.north], [south, signs.south]].map(board).join(', ')}); }
float reach(vec3 p, vec2 k) { float lit = 1. - byDeck(p, k); if (lit > 0.) lit *= byRoof(p, k); if (lit > 0. && uSun.z < .656) lit *= 1. - byEdge(p, k); if (lit > 0.) lit *= 1. - byScreens(p, k); return lit; }
float sunlit(vec3 p) { return uSunCol.r <= 0. ? 0. : aloft(p) ? 1. : reach(p, uSun.xy / max(uSun.z, .02)); }
float skyPart(vec3 p, vec3 n) {
  vec2 way = inward(p.xy); vec4 r = rimOf(p.xy); float s = ringOf(p.xy), h = hood(p); vec2 own = normalize(vec2(s - r.x, max(r.y - p.z, .4)));
  if (h > 0.) { vec2 c = normalize(vec2(h, max(LID - p.z, .3))); if (c.x > own.x) own = c; }
  float across = min(abs(way.y) > .05 ? (${f(ribs.get(24).tip[1])} - p.y * sign(way.y)) / abs(way.y) : 1e3, abs(way.x) > .05 ? (${f(ribs.get(0).tip[0])} - p.x * sign(way.x)) / abs(way.x) : 1e3); vec2 far = normalize(vec2(max(across, 5.), max(mix(${f(ribs.get(24).tip[2])}, ${f(ribs.get(0).tip[2])}, abs(way.x)) - p.z, 1.)));
  float open = 0.; if (own.x < far.x) open = .5 * max(0., n.z * (far.x - own.x) + dot(n.xy, way) * (own.y - far.y)) + max(0., abs(dot(n.xy, vec2(-way.y, way.x))) * (atan(own.y, own.x) - atan(far.y, far.x)) * .159);
  if (p.z > ${f(ceiling)} && s > 0.) { s = r.z; vec2 low = normalize(vec2(max(r.z - ringOf(p.xy), .3), max(${wallTop} - p.z, 0.))), high = normalize(vec2(max(r.z + 2. - ringOf(p.xy), .5), max(r.w - p.z, .1))); if (high.y > low.y) open += .5 * max(0., n.z * (low.x - high.x) - dot(n.xy, way) * (high.y - low.y)); }
  return open;
}
float cave(vec3 p) { return mix(1., .3, smoothstep(-2., 7., hood(p))); }
float canopy(vec3 p, vec3 n) { vec4 r = rimOf(p.xy); return smoothstep(-5., 9., ringOf(p.xy) - r.x) * (.55 + .45 * n.z) * step(hood(p), 0.) * step(p.z, r.y + 2.); }
vec2 ambient(vec3 p, vec3 n) {
  float face = max(0., dot(n.xy, inward(p.xy))), day = step(1e-4, uSunCol.r), high = smoothstep(15., 20., p.z), stand = step(.4, p.z);
  if (aloft(p)) return vec2(.5 * max(n.z, 0.) + .12 * face + .1, .55 - .35 * n.z + .4 * face) * mix(vec2(1.2, 1.), vec2(1.3, 2.), day);
  float toward = .5 + .5 * dot(inward(p.xy), normalize(uSun.xy + 1e-5));
  vec2 clear = mix(vec2(.85, 1.3), mix(vec2(.92, 1.3) * mix(.69, 1.75, toward), vec2(2. * mix(.85, 1.3, toward), 1.3), high), stand);
  return vec2(skyPart(p, n) + .03 * cave(p), (.5 + .5 * face) * (.9 - .2 * n.z) * cave(p) + (uFlood > .5 ? 0. : canopy(p, n) * mix(.8, .05, day))) * mix(vec2(1.25, 1.), clear, day) * mix(1., mix(1.17, 1., high), stand);
}
const vec3 AIM[${groups.length}] = vec3[${groups.length}](${groups.map(g => vec3(g.aim))}); const float POWER[${groups.length}] = float[${groups.length}](${groups.map(g => f(g.power))});
float floodlight(vec3 p, vec3 n) {
  float e = 0., h = hood(p), over = h > .05 ? (LID - p.z) / h : 99.;
  for (int i = 0; i < ${groups.length}; i++) { vec3 v = uLamp[i] - p; float r = length(v); e += POWER[i] * max(dot(n, v) / r, 0.) / max(r * r, 900.) * smoothstep(.25, .85, dot(-v / r, AIM[i])) * smoothstep(over + .05, over - .05, v.z / length(v.xy)); }
  return e * (uFlood > .95 ? 7600. : 9400.) * (p.z > .5 ? uStands : 1.) * (aloft(p) ? .3 : 1.);
}
vec3 indoor(vec3 p, vec3 n) { float h = hood(p); return h < 0. ? vec3(0.) : uIndoor * vec3(1., .92, .76) * .05 * smoothstep(0., 8., h) * (uFlood > .5 ? 1.6 : 1.); }
vec3 veil(vec3 p) { return uFlood > .5 ? vec3(.0035, .0045, .006) * smoothstep(30., 130., distance(p, uEye)) : vec3(0.); }
vec3 farCrowd(vec3 p) { return vec3(mix(.6, 1.4, hash(floor(p.xy * 2.7) + .5))); }
float opening(vec3 p, vec3 r) { if (r.z < .02) return 0.; vec2 q = p.xy + r.xy * max(39. - p.z, 0.) / r.z; return smoothstep(9., -9., ringOf(q) - rimOf(q).x); }
`

export const hidden = `${places}
float hidden(vec3 lamp, vec3 eye) {
  float h = hood(eye), up = (lamp.z - eye.z) / max(length(lamp.xy - eye.xy), 1.), near = step(0., dot(lamp.xy, eye.xy)) * step(distance(lamp.xy, eye.xy), 45.) * step(${f(ceiling)}, eye.z);
  return max(h > 0. ? smoothstep(-.02, .02, up - (LID - eye.z) / h) : 0., near);
}`

const turn = stadium.place.facing, suns = { day: [232 - turn, 42], cloudy: [232 - turn, 42], evening: [280 - turn, 6], dusk: [285 - turn, 1] }
let uniforms
export function shade() {
  if (!uniforms) { const { grid, rim } = tables(); uniforms = { uRoof: { value: texture(grid, GRID.w, GRID.h) }, uRim: { value: texture(rim, RIM.n, 1) }, uLast: { value: texture(lastSeats(), SEATS.n, 1) }, uPosts: { value: Object.assign(new THREE.DataTexture(posts(), columns.length, 3, RGBA, FLOAT), { needsUpdate: true }) } } }
  return { glsl, lamps: groups.map(g => g.at), suns, uniforms }
}
