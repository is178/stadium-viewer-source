// 国立だけにある面の描き方（GLSL）。木の梁、屋根の裏、帯の画面、通路、遠くの椅子、床のトラックなど。共通の描き方は web/src/detail/ の surface.js と turf.js。
import * as THREE from '../../vendor/three.used.min.js'
import { benches, TONES } from './crowd.js'
import { d, rowFloor, rowRadius, stadium } from './geometry.js'
import { KINDS } from './kinds.js'
import { at, moat, moatGaps, rowInnerEdge } from './shape.js'
import { Mesher } from '../../src/detail/mesh.js'

const f = x => x.toFixed(3), { ground: floor, openings } = stadium

// 「GATE 1」などの入場口の字と、時計の「45」。横に1つずつ並べ、黒地に白で描く（gateTexture）。
const signs = [...openings.gates.map(g => g.sign).filter(Boolean), '45']

// GLSL の min は2つずつしか受けないので、重ねて書く。
const least = list => list.reduce((a, b) => `min(${a}, ${b})`)
const night = 'uFlood > .5'
const kinds = `if (kind == ${KINDS.timber}) {
  // 木の梁。下の面は橙に近い木の色、横の面は濃い茶。
  float fine2 = smoothstep(60., 12., far), grain2 = noise(vec2(u.x * .5, floor(u.y * 6.) + floor(vP.x + vP.y))) * .5 + noise(vec2(u.x * 5., u.y * 40.)) * .5 * fine2 + .25 * (1. - fine2);
  c = mix(c, vec3(dot(c, vec3(.3, .59, .11))), ${night} || dusky() ? .355 : .205) * mix(dusky() ? .18 : .24, dusky() ? .66 : ${night} ? .88 : 1.17, smoothstep(.71, .976, -n.z)) * (.774 + .418 * grain2); sunny = .5; add = c * roofWash(vP);
}
else if (kind == ${KINDS.roofDeck}) {
  // 屋根の板の裏。波板の山が細い筋に見え、輪の向きに材が通る。後ろの開口の外側では、外の光が細かい点でもれる。
  n = vec3(0., 0., -1.); float thin = fwidth(u.x) / .32, ribs = mix(band(fract(u.x / .32) - .5, .3), .3, smoothstep(.35, .9, thin)), bars = band(fract(u.y / 1.18) - .5, .09);
  c *= (.62 + .9 * ribs) * (.8 + .4 * fbm(vP.xy * .25)); c = mix(c, vec3(.05), .7 * bars) * .2; add = c * roofWash(vP) * .5; if (${night}) c *= .3;
  if (u.y > 92.) { vec2 g = u / .5; float foot = max(fwidth(g.x), fwidth(g.y)); add += uLow * (1. - step(.5, uFlood)) * .7 * step(.5, noise(u * vec2(.13, .7))) * mix(step(.94, hash(floor(g))) * smoothstep(.13 + foot * .5, .13 - foot * .5, length(fract(g) - .5)), .004, smoothstep(.5, 1.1, foot)); }
}
else if (kind == ${KINDS.louvre}) {
  float x = fract(u.x) - .5, at2 = x * 13., slot = mix(step(.24, fract(at2)), .7, smoothstep(.4, 1., fwidth(u.x) * 13.)); c *= .6;
  float own = hash(vec2(floor(at2) + floor(u.x) * 17., u.y < 0. ? 1. : u.y < .95 ? 2. : 3.)), rows2 = u.y < 0. ? .8 * step(abs(x), .25) * step(.12, own) : band(u.y - .58, .5) * step(abs(x), .41) * step(.048, abs(x + .05)) * step(.17, own) + .5 * band(u.y - 1.25, .28) * step(abs(x), .4) * step(.4, own);
  add = uLow * vec3(.962, 1., .913) * slot * rows2 * (.55+.77*own) * (dusky() ? 2.4 : vP.y > 0. ? .4 : .75) * (1. - step(.5, uFlood));
}
else if (kind == ${KINDS.roofSteel}) { sunny = .55; if (vP.z > 37.2) { c *= mix(.4, 1.15, smoothstep(-.7, .4, n.z)) * (dusky() ? 1.7 : uSunCol.r > 0. ? .75 : 1.); add = c * roofWash(vP) * .8; } else if (${night}) c *= .45; }
else if (kind == ${KINDS.roofGlass}) { float edge=1.-clamp(abs(dot(n,normalize(uEye-vP))),0.,1.);
   float film=(.957+.104*pore(vP.xy*vec2(.144,.07)));
   c=vec3(.256,.348,.332)*film;add=(uLow*.61+uTop*.39)*vec3(.79,1.,.949)*(uFlood>.5?.28:.22+.125*edge*edge); }
else if (kind == ${KINDS.lamp}) {
  // 照明の板。小さな灯具が縦横2つずつ。白は、点く物。
  bool lit = c.r > .9; vec2 lampCell=u*2.,g=abs(fract(lampCell)-.5);
   float soft=max(.015,fwidth(lampCell.x)+fwidth(lampCell.y));
   float edge=max(g.x,g.y)+dot(g,g)*.087;
   float lens=1.-smoothstep(.367-.16*soft,.415+.16*soft,edge);
   float glass=mix(lens,lit&&uFlood>.05?.84:.58,smoothstep(.6,2.0,soft));
   c=mix(vec3(.107,.116,.121),vec3(.57,.617,.639),glass); shade=.86;   // 点いている灯具は、離れると、1枚の白い板に写る
  if (lit && uFlood > .05) add = vec3(4.18,4.08,3.88)*glass*min(1.,uFlood*4.35);
}
else if (kind == ${KINDS.ribbon}) {
  // 2層の前の帯の画面。色の帯、字の入った暗い帯、白い帯が、くり返し1周する。境目は斜めの筋。
  float x = u.x + (u.y - .5) * 1.1, t = mod(x, 50.), cell2 = floor(x / 50.); vec3 a = t < 14. ? uTeam : t < 28. ? vec3(.012, .014, .02) : vec3(.55, .57, .6);
  float id = 8. + mod(cell2 * 3. + 2., 8.); vec2 k = 1. / vec2(min(9., WIDE[int(id)] * .72), .62);
  a = mix(a, vec3(.7), word((vec2(mod(u.x, 50.) - 21., u.y - .5)) * k + .5, id, ux * k, uy * k)); a = mix(a, uTeam, .9 * word((vec2(mod(u.x, 50.) - 39., u.y - .5)) * k + .5, 8. + mod(id + 3., 8.), ux * k, uy * k));
  float edge = min(abs(t - 14.), min(abs(t - 28.), min(t, 50. - t))); a = mix(a, vec3(.6), step(.35, edge) * step(edge, .6) + step(.85, edge) * step(edge, 1.1));
  if (uBanner > .5) { add = a * 1.8; c = vec3(.008); } else c = vec3(.008, .0076, .007);
}
else if (kind == ${KINDS.passage}) {
  // 1層と2層の後ろの通路の、奥の壁。売店や出入口の口が、ところどころ明るく開く。北西の2層の後ろは、外の緑が見える。
  float cell2 = floor(u.x / 5.2), x = fract(u.x / 5.2), s = hash(vec2(cell2, floor(vP.z / 14.))), door = step(.38, s) * step(.12, x) * step(x, .5 + .4 * s) * step(u.y, .62), board2 = step(s, .5) * step(.3, x) * step(x, .75) * step(.66, u.y) * step(u.y, .86);
  bool upper2 = vP.z > 14.; float who = floor(u.x / .85), body = uPassage * step(.02, uPassage) * step(hash(vec2(who, 3.)), .34) * step(abs(fract(u.x / .85) - .5) * .85, mix(.24, .11, step(upper2 ? .5 : .56, u.y))) * step(u.y, (upper2 ? .56 : .64) + .08 * hash(vec2(who, 6.))); c *= .8 + .25 * noise(vec2(u.x * .4, vP.z)); c = mix(c, vec3(.06, .055, .05), door * (s > .7 ? .85 : .5)); c = mix(c, vec3(.05, .07, .16), board2 * .8);
  add = uPassage * (vec3(.5, .42, .28) * door * step(.72, hash(vec2(cell2, 5.))) * .5 + vec3(.9, .85, .7) * band(u.y - .93, .045) * step(.35, hash(vec2(cell2, 9.))) * .5) * (upper2 ? 1. : .4) * (${night} ? 1. : .6);
  float late = ${night} ? 1.35 : dusky() ? .16 : 0.;
  if (upper2) add += uPassage * late * vec3(.33, .282, .193) * (.55 + .7 * smoothstep(.1, .9, u.y)) * (1. - .75 * door) * (.75 + .4 * noise(vec2(u.x * .12, 4.)));
  else add += uPassage * late * vec3(.5, .36, .24) * .21 * step(.4, hash(vec2(cell2, 8.))) * (.4 + .8 * smoothstep(.2, 1., u.y));
  c *= 1. - .85 * body; add *= 1. - .9 * body;
  float round2 = atan(vP.y, vP.x) * 57.3; if (vP.z > 14. && abs(u.x - ${f(greenWindow().middle)}) < ${f(greenWindow().half)} && uFlood < .5) { float bar = band(fract(u.x / 1.5) - .5, .06); c = mix(vec3(.02), vec3(.3), bar); add = mix((vec3(.2, .3, .12) * noise(vec2(u.x * .9, vP.z * 2.)) + uLow * smoothstep(.45, .9, u.y)) * .7, vec3(0.), bar) * step(.12, u.y); }
}
else if (kind == ${KINDS.ceiling}) {
  // 通路の天井。暗い天井に、配管と細長い明かりが並ぶ。
  n = vec3(0., 0., -1.); float o = ringOf(vP.xy), pipes = band(fract(o / 1.9) - .5, .12) * .8 + band(fract(o / .83 + .2) - .5, .08) * .4; c *= (.75 + .4 * noise(vec2(u.x * .3, o))) * (1. + .7 * pipes); if (${night}) c *= mix(.12, 1., smoothstep(-5., 1., o - (vP.z > 14. ? 93. : 82.5)));   // 夜は、通路の明かりから離れた手前が黒く沈む
  if (o > ${f(d.tier2_radius)}) { float t = vP.z > 14. ? u.x / 6.4 : u.x / 7.9, lamp = step(abs(fract(t) - .5), .1) * (1. - smoothstep(.09, .13, abs(o - (vP.z > 14. ? 94.6 : 86.5)))) * step(.3, hash(vec2(floor(t), vP.z > 14. ? 2. : 3.))); add = vec3(1., .94, .8) * 1.6 * lamp * uPassage; }
}
else if (kind == ${KINDS.slats}) { float thin = fwidth(u.x) / .3; c = vec3(.11, .115, .12) * (.86 + .34 * mix(band(fract(u.x / .3) - .5, .42), .42, smoothstep(.4, 1., thin))); shade = .6; }
// 縦の通路。両わきの椅子と人に、空と照明をさえぎられる。
else if (kind == ${KINDS.aisle}) { c *= .84 + .34 * fbm(vec2(u.x * .7, vP.z * 1.3 + u.x * .1)); shade = uFlood > .5 ? .5 : .58; }
// 1層の後ろの壁。上から 0.35 m の所に、細い継ぎ目がある。
else if (kind == ${KINDS.rearWall}) { c *= (.84 + .34 * fbm(vec2(u.x * .7, vP.z * 1.3))) * (1. - .6 * band(u.y - .805, .025)); }
else if (kind == ${KINDS.clock}) {
  // 上は時刻の時計、下は試合の時計（45分の所で輪が途切れる）。
  vec2 a = u - vec2(0., 7.55), b = u - vec2(0., 3.78), k = (b - vec2(-1.36, .2)) / vec2(.98, .66); float la = length(a), lb = length(b), quarter = step(b.x, 0.) * step(0., b.y);
  float ink = band(la - 1.3, .38) * band((fract(atan(a.x, a.y) * 1.9099 + .5) - .5) * la / 1.9099, .13);
  ink = max(ink, max(${hand('a', 55, 0.8)}, ${hand('a', 300, 1.15)}));
  ink = max(ink, (1. - quarter) * max(band(lb - 1.2, .11), band(lb - 1.38, .22) * band((fract(atan(b.x, b.y) * 1.9099 + .5) - .5) * lb / 1.9099, .13)));
  ink = max(ink, max(${hand('b', 0, 1.5)}, ${hand('b', 270, 1.5)})); if (min(k.x, k.y) > 0. && max(k.x, k.y) < 1.) ink = max(ink, ${sign(f(signs.length - 1), 'k')});
  c = mix(c, vec3(.34), ink);
}
// 出入口の奥、入場口の奥と柱、出入口のわきの壁。中の明かりが当たる。
else if (kind == ${KINDS.doorway}) { add = uPassage * c * vec3(1., .9, .75) * (${night} ? .22 : .35) * (.1 + 1.2 * smoothstep(.2, 1., u.y)) * (.6 + .6 * noise(vec2(u.x * 1.7, 3.))); c *= .1; }
else if (kind == ${KINDS.gateBack}) { c *= (.8 + .3 * band(fract(u.x / .45) - .5, .1)) * (1. - .5 * smoothstep(.5, 1., u.y)); c = mix(c, vec3(.4), band(u.y - .03, .035)); add = uPassage * c * vec3(1., .93, .8) * (${night} ? .35 : dusky() ? .3 : .06); }
else if (kind == ${KINDS.mouth}) { c *= .9 + .2 * fbm(vec2(u.x * .7, vP.z * 1.3)); add = uPassage * c * vec3(1., .95, .86) * (${night} ? .3 : dusky() ? .12 : 0.); }
else if (kind == ${KINDS.glowing}) { if (dot(inward(vP.xy), uEye.xy - vP.xy) > 0.) add = c * u.x * (${night} ? .9 : .7) * uPassage; else c *= .2; }
else if (kind == ${KINDS.gateSign}) { c = mix(c * (.84 + .34 * fbm(vP.xy)), vec3(.035), ${sign('floor(u.x)', 'fract(u)')}); }
else if (kind == ${KINDS.boardRear}) { c *= 1. - .35 * band(fract(u.x) - .5, .05) + .5 * band(u.y - .96, .06) - .25 * band(u.y - .5, .04); }`

function greenWindow() { const [a, b] = [43, 57].map(v => v * Math.PI / 180 * 80); return { middle: (a + b) / 2, half: (b - a) / 2 } }

// 時計の針。at は文字盤の中の場所、angle は12時から右回りの角、long は長さ（m）。
function hand(at, angle, long) {
  const [s, c] = [Math.sin, Math.cos].map(turn => f(turn(angle * Math.PI / 180))), along = `(${at}.x * ${s} + ${at}.y * ${c})`
  return `band(${at}.x * ${c} - ${at}.y * ${s}, .12) * step(0., ${along}) * step(${along}, ${f(long)})`
}
function sign(number, place) { return `texture2D(uGates, vec2((${number} + ${place}.x) / ${f(signs.length)}, ${place}.y)).r` }

export function gateTexture() {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d', { willReadFrequently: true }), [w, h] = [160, 48]
  canvas.width = w * signs.length; canvas.height = h
  pen.fillStyle = '#000'; pen.fillRect(0, 0, canvas.width, h); pen.fillStyle = '#fff'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = '600 40px Arial, Helvetica, sans-serif'
  signs.forEach((name, i) => pen.fillText(name, (i + 0.5) * w, h / 2 + 2, w - 8))
  const texture = new THREE.CanvasTexture(canvas); texture.anisotropy = 4
  return texture
}

export const surface = { kinds, gaps: ['vec3(.05, .052, .05)', 'vec3(.028, .031, .032)'],
  finish: `under = vP.z > 38. && uFlood < .5 && kind == ${KINDS.timber} ? 1.1 : 1.;` }

// 遠くの椅子。1つのかたまりを縦の面にして、席ごとの色の表 uTone から塗り、上の角を丸く抜く。
export function farChairs() {
  const mesh = new Mesher(); mesh.line = []
  const flat = p => [p.x, p.y, p.z], foot = 0.105, head = 0.222, low = 0.3, high = 0.846
  for (const { b, row, line, from, to, count } of benches) {
    const r = rowRadius(b, row), z = rowFloor(b, row), parts = Math.ceil(count / 8); mesh.lineNow = line
    for (let i = 0; i < parts; i++) {
      const [s, e] = [i * 8, Math.min(count, i * 8 + 8)], [p, q] = [s, e].map(v => from + (to - from) * v / count)
      mesh.quad(flat(at(p, r + foot, z + low)), flat(at(q, r + foot, z + low)), flat(at(q, r + head, z + high)), flat(at(p, r + head, z + high)), 0xffffff, 0, [s, 0, e, 0, e, 1, s, 1])
    }
  }
  return mesh.geometry()
}
export function toneTexture() {
  const height = Math.ceil(benches.length / 8), data = new Uint8Array(256 * height * 4)
  for (const { line, count, tones } of benches) for (let i = 0; i < 32; i++) { const hex = TONES[tones[Math.min(i, count - 1)]]; data.set([hex >> 16, hex >> 8 & 255, hex & 255, 255], ((line >> 3) * 256 + (line % 8) * 32 + i) * 4) }
  const texture = new THREE.DataTexture(data, 256, height); texture.needsUpdate = true
  return texture
}
export const farChair = `
vec2 u = vI.yz; float e = max(fwidth(u.x), 1e-4), x = abs(fract(u.x) - .5), y = u.y, id = floor(vLine), far = distance(vP, uEye);
if (far < uNear - .5) discard;
vec2 first = vec2(mod(id, 8.) * 32. + .5, (floor(id / 8.) + .5) / uLines); vec3 c = vec3(0.); float sat = 0.;
for (int i = 0; i < 2; i++) { vec2 q = vec2((first.x + clamp(floor(u.x + (float(i) - .5) * min(e, 1.5) * .5), 0., 31.)) / 256., first.y); c += .5 * pow(texture2D(uTone, q).rgb, vec3(2.2)); sat += .5 * texture2D(uTaken, q).r; }
float top = smoothstep(.7, 1., y), half2 = .468 - .07 * top * top, a = mix(clamp((half2 - x) / e + .5, 0., 1.), half2 * 2.08, smoothstep(.2, .6, e)); if (a < .06) discard;
vec3 n = normalize(vN); if (dot(n, uEye - vP) < 0.) n = -n; bool rear = dot(inward(vP.xy), uEye.xy - vP.xy) < 0.;
// 座面の裏の上の端で少し明るく、背もたれとの境で暗い。下は少し陰になる。
float close = smoothstep(70., 30., far); c *= (.93 + .12 * hash(vec2(floor(u.x) + id * 3., 7.))) * (1. - .8 * sat) * (rear ? 1. : 1. - .35 * close * band(y - .8, .07)); if (!rear) c = mix(c, vec3(.6), .7 * close * step(abs(y - .66), .022) * step(x, .07));
float s = mix(.7, 1., smoothstep(.0, .4, y)); vec3 lit = light(c, vP, normalize(n + vec3(0., 0., .35)), s); if (uSunCol.r <= 0. || sunlit(vP) < .5) lit *= mix(1., .93, smoothstep(60., 160., far));
gl_FragColor = vec4(grade(lit, vP), a);`

// 輪の上の角 bearing が、どれかの範囲に入るか。
const between = ranges => ranges.map(([from, to]) => `step(${f(from)}, bearing) * step(bearing, ${f(to)})`).reduce((a, b) => `max(${a}, ${b})`)
// 白いテープの破線。横の2本はベンチの両わき、前の1本はタッチラインの手前。
function technical({ x, y: [back, front] }) {
  const dash = (along, from, period, on) => `mix(step(fract((${along} - ${f(from)}) / ${f(period)}), ${f(on)}), ${f(on)}, smoothstep(.4, 1., fwidth(${along}) / ${f(period)}))`
  return x.flatMap(([a, b]) => [a, b].map(v => `band(p.x - ${f(v)}, .11) * step(${f(back)}, p.y) * step(p.y, ${f(front)}) * ${dash('p.y', back, 2.42, 0.42)}`).concat(`band(p.y - ${f(front)}, .11) * step(${f(a)}, p.x) * step(p.x, ${f(b)}) * ${dash('p.x', a, 2.04, 0.5)}`)).reduce((a, b) => `max(${a}, ${b})`)
}

// 床。陸上トラックと、ピッチのまわりの人工芝。
function track() {
  const half = d.track_straight / 2, R = d.track_inner_radius, [inner, outer] = floor.band, mid = (inner + outer) / 2, meets = x => -Math.sqrt(mid ** 2 - (Math.abs(x) - 0.5 - half) ** 2), box = (x0, y0, x1, y1, grow = 0) => `box(p, vec2(${f((x0 + x1) / 2)}, ${f((y0 + y1) / 2)}), vec2(${f(Math.abs(x1 - x0) / 2 + grow)}, ${f(Math.abs(y1 - y0) / 2 + grow)}))`
  const { x: [x0, x1], y, path, wall } = floor.main_turf, { at: [cx, cy], along: [side, end] } = floor.corner, [behind, halfGoal] = floor.goal, [gx, gy] = [d.turf_length / 2, d.turf_width / 2], start = floor.finish + 100
  const mats = [box(x0, y, x1, -gy), box(-path, wall, path, y)], corner = `min(box(q, vec2(${f(cx - side / 2)}, ${f((gy + cy) / 2)}), vec2(${f(side / 2)}, ${f((cy - gy) / 2)})), min(box(q, vec2(${f((gx + cx) / 2)}, ${f(cy - end / 2)}), vec2(${f((cx - gx) / 2)}, ${f(end / 2)})), box(q, vec2(${f((gx + behind) / 2)}, 0.), vec2(${f((behind - gx) / 2)}, ${f(halfGoal)}))))`
  return `
float r = length(vec2(max(q.x - ${f(half)}, 0.), p.y)), lane = (r - ${f(R)}) / ${f(d.lane_width)}, worn = fbm(p * vec2(.1, .42) + 3.), rough = mix(1., grain, .35);
float lamplit = smoothstep(.1, .4, uFlood);
vec3 red = mix(vec3(.154,.042,.033), (dusky()?vec3(.292,.109,.084):vec3(.328,.127,.121)),lamplit) * (.768+.402*worn+.053*pore(p*vec2(1.23,2.1))) * rough; c = red * mix(1., .93, inside(r - ${f(R)}));
// 使い込んだレーンは、少し淡い
c *= 1. + .07 * inside(abs(r - ${f(R + d.track_lanes * d.lane_width / 2)}) - ${f(d.track_lanes * d.lane_width / 2)});
vec3 black = vec3(.034, .038, .044) * mix(1., 2.2, lamplit) * (.85 + .3 * worn) * rough;
float ring = inside(abs(r - ${f(mid)}) - ${f((outer - inner) / 2)}) * step(p.x > 0. ? ${f(meets(floor.north))} : ${f(meets(floor.south))}, p.y);
ring = max(ring, inside(min(${box(floor.south, -outer, floor.north, -inner)}, min(${box(floor.north - 1, -outer, floor.north, meets(floor.north))}, ${box(floor.south, -outer, floor.south + 1, meets(floor.south))}))));
c = mix(c, black, ring);
vec3 carpet = vec3(.158, .186, .078) * (.9 + .2 * mottle) * mix(1., grain, .5) * mix(.66, 1., lamplit);
c = mix(c, carpet, inside(min(${mats.join(', ')}))); c = mix(c, carpet * vec3(1.2, 1.25, 1.1), inside(${corner}));
c = mix(c, vec3(.34, .345, .345) * (.7 + .5 * fbm(p * 1.3)), inside(${least(floor.covers.map(b => box(...b)))}));
// レーンの白線、出発と決勝の線
float white = band((lane - floor(lane + .5)) * ${f(d.lane_width)}, .055) * step(-.4, lane) * step(lane, ${f(d.track_lanes + 0.4)}), ext = (-p.y - ${f(R)}) / ${f(d.lane_width)};
white = max(white, inside(${box(half, -R - d.track_lanes * d.lane_width, floor.lines_to, -R, 0.03)}) * band((ext - floor(ext + .5)) * ${f(d.lane_width)}, .055));
white = max(white, step(${f(R)}, -p.y) * step(-p.y, ${f(R + d.track_lanes * d.lane_width)}) * max(band(p.x - ${f(start)}, .06), max(band(p.x - ${f(floor.lines_to)}, .06), band(p.x - ${f(floor.finish)}, .06))));
white = max(white, inside(${least(floor.marks.map(m => box(...m, 0.035)))}));
// 曲がり角の、レーンごとにずれた出発の線
if (lane > 0. && lane < ${f(d.track_lanes)} && q.x > ${f(half)}) { float turn2 = atan(q.x - ${f(half)}, sign(p.x) * p.y), n2 = floor(lane), late = 6.2832 * n2 * ${f(d.lane_width)}; white = max(white, max(band(turn2 * r - late * .5, .05), step(p.x, 0.) * band(turn2 * r - late, .05))); }
c = mix(c, vec3(.72, .67, .65), white * .9 * mix(1., .45, smoothstep(70., 200., far)) * (1. - inside(min(${mats.join(', ')}))));
// 1層の前の壁の手前の堀。輪と直角の細い棒の格子でふさいである。入場口の前には無く、白い板が渡してある。
float bearing = bearingOf(p), across = o + ${f(rowInnerEdge(1, 1) - moat.from)}, along = radians(bearing) * (ringOf(p) + (abs(mod(bearing, 180.) - 90.) < SIDE ? APART : 0.)) / .5, gate = ${between(openings.gates.filter(g => g.piers).map(g => g.at))};
vec3 bars = vec3(.105) * mix(1., 2., lamplit) * mix(.45 + 1.8 * band(fract(along) - .5, .3), 1., smoothstep(.4, 1., fwidth(along))); bars = mix(bars, vec3(.3), .7 * band(across - .05, .09));
c = mix(c, bars, inside(-across) * (1. - max(gate, ${between([openings.no_grating])}))); c = mix(c, vec3(.42), inside(abs(across - .2) - .25) * gate);
// 監督が出られる範囲の破線（白いテープ）
float tape = ${technical(floor.technical)};
c = mix(c, vec3(.6, .6, .57), tape * .9); lawn = inside(${box(-gx, -gy, gx, gy)}) * (1. - tape);
spread = 1. + .25 * step(.5, uFlood) * smoothstep(80., 220., far); wet = mix(.2, 1., lawn);`
}
export const ground = { size: [2 * (d.ring_end_centre + 82), 2 * 78], edge: 22, paint: track(), marks: `if(dusky())c*=mix(vec3(1.),vec3(.95,1.,.784),lawn);c.b = ${night} ? c.b + .012 * lawn : uSunCol.r > 0. || dusky() ? c.b : c.b * mix(1., .45, lawn);` }
