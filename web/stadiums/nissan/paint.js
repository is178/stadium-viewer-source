// 日産スタジアムだけにある面の描き方（GLSL）。屋根の骨組み、1階の天井、柵、トラックなど。共通の描き方は web/src/detail/ の surface.js と turf.js。
import { model } from './geometry.js'

const { d, layout } = model, f = x => x.toFixed(3)

// 面の種類は、bowl.js の KIND の番号。
const kinds = `if (kind == 3) {
  float m = fract(u.x * 8.), b = band(m - .5, .045) + clamp((.082 - abs(fract(u.x + .5) - .5)) / max(fwidth(u.x), 1e-4) + .5, 0., 1.); c = vec3(.35, .38, .4); add = (uLow + uGlow * .2) * min(1.2, .12 + 1.5 * uLow.g) * (.8 + .3 * hash(vec2(floor(u.x * 8.), 2.))) * (1. - min(1., b)) * step(.08, u.y); c *= .3;
  if (uFlood > .5) add += vec3(1., .66, .34) * .16 * step(.45, u.y) * step(abs(fract(u.x * 2. + .25) - .5), .07) * step(.35, hash(vec2(floor(u.x * 2. + .25), 6.))); }
else if (kind == 18) {
  // 1階の後ろの壁。通路への口が暗く開き、ところどころ中の明かりが見える。
  float k = u.x / 6.8 + .45 * noise(vec2(u.x * .11, 2.)), i = floor(k), x = fract(k), s = hash(vec2(i, 3.)); c *= .62 + .3 * fbm(vec2(u.x * .5, vP.z));
  float open = smoothstep(0., .05, x - .22 - .3 * s) * smoothstep(0., .05, .96 - .2 * hash(vec2(i, 5.)) - x) * smoothstep(0., .06, .7 + .12 * s - u.y) * step(.3, s);
  c *= 1. - .72 * open; add = vec3(1., .84, .6) * open * .035 * step(.6, hash(vec2(i, 8.))) * smoothstep(.3, .6, u.y); shade = .5;
}
else if (kind == 6) { if (uFlood > .5 && vP.z > 18.) c *= .72; vec2 w = vec2(u.x, vP.z), t = (fract(w / .6 + .5) - .5) * .6; float close = smoothstep(22., 6., far);
  c *= .82 + .24 * fbm(vec2(u.x * .35, vP.z * 1.5)) - (.1 + .22 * close) * band(fract(u.x / 1.8) - .5, .012) - .05 * smoothstep(.5, .9, noise(vec2(u.x * 1.7, 3.)));
  c *= 1. + close * ((noise(w * 5.) - .5) * .16 - .4 * inside(length(t) - .018) - .16 * smoothstep(.76, .9, noise(w * vec2(13., 31.) + 7.)) - .1 * smoothstep(.6, .9, noise(w * vec2(2.3, .7) + 3.))); }
else if (kind == 35) { c *= (.66 + .42 * noise(vec2(u.x * 2.1, vP.z * .4)) + .3 * noise(vec2(u.x * 7.3, vP.z * .3 + 5.))) * (1. - .3 * band(fract(u.x / 2.94) - .5, .012)); if (n.z > .5 || vP.z > ${f(d.tier1_wall_top_height)} - .09) c = vec3(.56, .56, .54); }
// 屋根の骨組み。夜は、下とピッチの側から照り返しを受ける管のほかは、ほとんど影になる。
else if ((kind == 5 || kind == 27) && vP.z > 28.) { float rim = step(eave(vP.xy), 1.2), deep = 1. - smoothstep(45., 90., far);
  if (uFlood > .5) { add = c * uBounce * (kind == 27 ? .07 + .55 * max(-n.z, 0.) : .04 + .4 * max(-n.z, 0.)) * mix(.4, 1., deep); add += c * uBounce * .35 * max(dot(n.xy, inward(vP.xy)), 0.); shade = .5; }
  else { c *= mix(mix(.5, 1., deep), 1.45, rim); sunny = mix(.04, .5, rim); add = (1. - rim) * deep * c * (uBounce + uSky * .04) * (kind == 27 ? .25 + .75 * max(-n.z, 0.) : .3 + .5 * max(-n.z, 0.)); } }
// 照明の奥で上がる、茶色い網のような面。
else if (kind == 36) {
  float t = 0.; for (int k = 0; k < 3; k++) { vec2 g = (u + float(k) * vec2(.7, .35)) / vec2(k == 0 ? 2.6 : k == 1 ? 1.9 : 1.1, k == 0 ? 1.47 : k == 1 ? 1.1 : .73), q = fract(g); float s = hash(floor(g) + float(k) * 7.), way = step(.5, s);
    t = max(t, max(band((abs(q.x - .5) - .5) * 2., .08), max(band(abs(q.y - .5) - .5, .07), band(mix(q.x, 1. - q.x, way) - q.y, .075) * step(.2, s))) * (.35 + .65 * hash(floor(g) + 4.))); }
  n = vec3(0., 0., -1.); c *= mix(.5, 2.5, clamp(t, 0., 1.)) * (.55 + .9 * noise(u * vec2(.35, .9))); shade = uFlood > .5 ? .5 : 1.7; }
else if (kind == 32) {
  // 2階の横通路の後ろの柵。横の溝がある板が2枚。上の端と板の間に、明るい細い縁。柱は席の側に立つ。
  float y = u.y * .76, rim = max(max(band(y - .748, .024), band(y - .385, .018)), band(y - .012, .02)), slot = max(band(y - .57, .012), band(y - .2, .012)), post = band((fract(u.x / .97) - .5) * .97, .05);
  bool rear = dot(inward(vP.xy), uEye.xy - vP.xy) < 0.; c *= (1. - .35 * slot) * (rear ? .5 * (1. - .35 * post) : (1. - .1 * post) * (uFlood > .5 ? .62 : 1.));
  if (rear) add = c * uSunCol * max(dot(-n, uSun), 0.) * sunlit(vP) * .3 * (1. - .6 * post) * (1. - rim); else c *= 1. - .7 * step(y, .04) * (1. - rim);
  if (rear && uFlood < .5) add += c * (uBounce * .3 + uSky * .05);
  c = mix(c, vec3(.66, .67, .66), rim); n = normalize(mix(n, vec3(0., 0., 1.), rim * .8));
}
// 出入口の番号の板。字は白。
else if (kind == 33) { c = mix(c, vec3(.78), texture2D(uDoors, u).r); }
else if (kind == 9) { c *= (.5 + .4 * fbm(vP.xy * .8)) * mix(.45, 1.25, smoothstep(.5, .56, fract(u.y * 18.6))) * (.85 + .3 * hash(floor(vec2(u.x / 2.1, u.y * 18.6)))); shade = .03 + .13 * uIndoor; if (uFlood > .5) add = c * uBounce * .35; }
else if (kind == 31) { c *= .72 + .5 * fbm(vec2(u.x * 1.3, u.y * .8) + vP.xy * .35) - .12 * smoothstep(.45, .8, noise(vec2(u.x * 3., u.y * .5 + vP.x))); shade = .03 + .17 * uIndoor; if (uFlood > .5) add = c * uBounce * .35; }
else if (kind == 21) {
   vec2 floorXY=vP.xy;
   float small=pore(floorXY*95.)-.5;
   float sand=pore(floorXY*9.2)-.5;
   float footTraffic=1.-smoothstep(.043,.37,abs(u.x-.52));
   c*=vec3(1.06,1.06,1.047)*(1.+.31*small+.185*sand+.052*footTraffic);
   add+=c*uFlood*.19*(.66+pore(floorXY*.83))*smoothstep(.25,.84,n.z);
   c *= (.84 + .34 * fbm(vec2(u.x * .7, vP.z * 1.3 + u.x * .1))) * (1. - .35 * smoothstep(.75, 1., u.y)); if (vP.z < 11. && uFlood > .15) c *= mix(1., .68, smoothstep(25., 70., far)); if (vP.z > 11.) c = mix(c, vec3(.5, .46, .36), .75 * step(.02, u.y) * step(u.y, .16)); else { float y = u.y * .45; c *= 1. - .85 * min(1., band(y - .045, .012) + band(y - .085, .012)); } }
else if (kind == 19) { n = vec3(0., 0., -1.); shade = 1.; c *= uFlood > .5 ? .4 : uIndoor > .5 ? 1.3 : .6; if (u.y > 5.) { c *= .1 + .9 * uIndoor; add = vec3(1., .97, .86) * .8 * uIndoor; } }
// メイン1階の後ろの、淡い灰色の壁と机（40）と、1階の天井の縁の光る枠（41）。
else if (kind == 40) { c *= (.82 + .3 * fbm(vec2(u.x * .35, vP.z * 1.2))) * (uFlood > .15 ? .3 : .65); add = c * (uBounce * .5 + uSky * .05); }
else if (kind == 41) { n = vec3(0., 0., -1.); add = c * (uFlood > .5 ? uBounce * .3 : uBounce * .3); }
else if (kind == 20) { float face = abs(dot(n, normalize(uEye - vP))), in2 = step(.03, u.x) * step(u.x, .97) * step(.05, u.y) * step(u.y, .95); add = in2 * (uBanner > .5 ? mix(vec3(.03, .12, .02), vec3(.02, .05, .16), step(.62, u.y)) * (.6 + .5 * noise(u * vec2(9., 5.))) * .8 * face * face : vec3(.01)); }
else if (kind == 10) { c *= (.7 + .5 * band(fract(u.x / 3.35) - .5, .03)) * (uFlood > .5 ? vec3(2.1, 2.2, 2.6) : uFlood > .15 ? vec3(1.5) : vec3(uSunCol.r > 0. ? 1.2 : 1.6)); }
// 屋根の板の裏。板の継ぎ目と、板のすぐ下の材を、線で描く。遠くから浅く見ると、骨組みに隠れて暗い。
else if (kind == 11) { n = vec3(0., 0., -1.); c *= .8 + .4 * fbm(vP.xy * .22); float o = u.y;
  c *= 1. - .3 * band(abs(fract(o / 1.) - .5) - .5, .06); c *= mix(.09, 1., smoothstep(.34, .42, u.x)) * mix(1., .3, smoothstep(45., 100., far)); shade = 1.;
  add = c * (uFlood > .5 ? uBounce * vec3(.92, 1.03, .88) * (.1 + .75 * smoothstep(.3, .75, noise(vP.xy * .11 + 3.))) : uBounce * .95 + uSky * .03); }
else if (kind == 15) {
  // 屋根の前の縁の下。奥に重なる骨組みを、面に描く。
  n = vec3(0., 0., -1.); float t = fract(u.x * 2.), a = abs(t - .5) * 2., v = u.y * 5., w = abs(fract(v) - .5) * 2.;
  float m = max(band(abs(fract(v) - .5) - .5, .05), max(band(abs(t - .5) - .5, .045), max(band(a - fract(v), .07), band(a - 1. + fract(v), .07) * .7)));
  float bar = band(fract(u.x * 4.) - .5, .3) * (.4 + .6 * noise(vec2(floor(u.x * 4.), v * .6)));
  c *= mix(uFlood > .5 ? 1.15 : uFlood > .15 ? .45 : .95, uFlood > .5 ? 4. : 2.4, clamp(m, 0., 1.)) + bar * (uFlood > .5 ? 1.1 : uFlood > .15 ? .12 : .4); shade = uFlood > .15 ? .6 : 1.; if (uSunCol.r > 0.) add = c * uSky * .1;
}
// 2階の後ろの列の頭上の、低い天井。暗い網に、明るい枠が縦横 0.9 m おきに通る。
else if (kind == 45) { n = vec3(0., 0., -1.); vec2 g = vec2(u.x, u.y * 3.4), t = abs(fract(g / .9) - .5) * .9 - .45, w = fract(g / .15) - .5; float bar = max(band(t.x, .045), band(t.y, .045)), wire = max(band(w.x, .035), band(w.y, .035));
  c *= .8 + .4 * noise(g * vec2(.6, 1.7)); c = mix(c, vec3(.05, .052, .047), .5 * wire); c = mix(c, vec3(.1, .105, .095), bar); }
else if (kind == 46) at.z = min(at.z, 27.9);   // 柱は、上から下まで同じ光の当たり方`

// 椅子の色の模様。バックの赤い席（bowl.js の redMap）と、2008年の写真と比べるときだけ使う、色あせた前の椅子の色。
// 赤い模様のある列は、u.y に「地図の段 × 10」を足してある。
const seat = `float map = floor(u.y / 10.); u.y -= map * 10.;
  if (map > .5) c = mix(c, vec3(0.4878, 0.0104, 0.0189), (map > 16.5 ? uLetters : 1.) * step(.5, texture2D(uRed, vec2(.5 - vP.x / 128., (map - .5) / 32.)).r)); if (distance(c, uSeat.rgb) < .004) c = mix(c, vec3(.2, .26, .42) * (.82 + .3 * hash(vec2(floor(vP.z * .3), floor(atan(vP.y, vP.x) * 9.)))), uSeat.a);`

export const surface = { kinds, seat, gaps: ['vec3(.03, .055, .17)', 'vec3(.012, .02, .06)'],
  finish: `under = vP.z > 28. && uFlood < .5 && (kind == 5 || kind == 27 || kind == 11 || kind == 15 || kind == 36) ? uFlood > .15 ? .72 : uSunCol.r > 0. ? .85 : .55 : 1.;` }

// 頭上の骨組みの、細かい部材。線の模様を、覆う割合で描く。遠くでは描かない。
export const lattice = `
int kind = int(vI.x + .5); vec2 u = vI.yz; float far = distance(vP, uEye), a; bool own = kind < 28 || kind > 37; if (kind != 42 && (own ? far > 75. : far < 60.)) discard; if (kind == 42 && uFence < .5) discard;
if (kind == 28) a = max(max(band(abs(u.y - 4.4) - .4, .1), band(abs(u.y - 4.4) - 1.2, .1)), band(abs(abs(u.x) - 2.) - 1.7, .08)) * .8;
else if (kind == 29) a = 1.;
else if (kind == 30) { vec2 q = vec2(u.x, mod(u.y - 1.4, 1.95) - .97); a = max(band(abs(u.x) - .88, .12), band(abs(q.x) - abs(q.y) * .9, .1)); }
else if (kind == 38) a = band((abs(abs(fract(u.x) - .5) * 2. - 1. + u.y) - .0) * .9, .055);
else if (kind == 39) a = 1.;
else if (kind == 42) { float x = fract(u.x / 2.) * 2.; a = max(max(band(u.y - 1.02, .05), band(u.y - .2, .045)), max(band(fract(u.x / .19) * .19 - .095, .018) * step(.2, u.y) * step(u.y, 1.02), max(band(x - .06, .05), band(x - 1.94, .05)))) * .95; }
else if (kind == 26) a = max(band(fract(u.x * 5.) - .5, .16), band(fract(u.y * 5.) - .5, .16)) * .8;
else {
  vec2 cell = kind == 24 ? vec2(1.3, 1.45) : vec2(1.55, 1.6), g = u / cell, f = fract(g), id = floor(g); float s = hash(id + float(kind)), flip = mod(id.x + id.y, 2.);
  a = max(band((f.x - .5) * cell.x, .055), band((f.y - .5) * cell.y, kind == 24 ? .07 : .05));
  a = max(a, band((mix(f.x, 1. - f.x, flip) - f.y) * .97, .05) * step(.25, s)); a = max(a, band((f.y - .2) * cell.y, .035) * step(.5, s));
}
if (own && kind != 42) a *= smoothstep(75., 45., far); if (a < .08) discard;
vec3 n = normalize(vN); if (dot(n, uEye - vP) < 0.) n = -n;
sunny = kind == 42 ? .8 : own ? .06 : .1; vec3 c = vC * (kind == 42 ? 1. : own ? .6 + .7 * hash(floor(u / vec2(1.3, .7)) + 3.) : kind == 29 ? u.y > 4.1 ? 1.7 : .8 : 1.) * (uFlood > .5 ? 1. : 1.25);
gl_FragColor = vec4(grade(light(c, vP, n, .8) + (uFlood > .5 ? c * uBounce * (own ? .1 : .9) : own ? c * (uBounce + uSky * .04) * .45 : c * (uSky * .1 + uBounce * .2) * (kind == 29 ? 1. : .4)), vP), a);`

// 1階の後ろの列の頭上に張った網。細かい目は、遠くで一様な薄い色にする。
export const net = `
vec2 u = vI.yz, px = max(fwidth(u), 1e-4), d = fract(u) - .5, l = clamp(min(d + px * .5, .05) - max(d - px * .5, -.05), 0., 1.) / px;
l = mix(l, vec2(.1), smoothstep(.3, .8, px)); bool up = vP.z > 5.; gl_FragColor = vec4(grade(up ? light(vC, vP, vec3(0., 0., -1.), .15 + .85 * uIndoor) : light(vC, vP, vec3(-inward(vP.xy) * .5, .5), 1.) * (uFlood > .5 ? .4 : .7), vP), min(1., l.x + l.y - l.x * l.y) * .85);`

// 床。陸上トラック、助走路、ベンチの前の人工芝、代表戦のときに床を覆う緑のシート。
function floor() {
  const { main_turf: bench, ground } = layout
  // トラックは、直線の半分 half と、内側・外側の半径 R・out で決まる輪。wide は9レーンの幅の半分、mid はその中央。
  const half = d.track_straight / 2, R = d.track_inner_radius, out = R + d.track_lanes * d.lane_width, wide = (out - R) / 2, mid = (out + R) / 2, end = ground.extension, [tx, ty] = ground.turf
  const stretch = s => `vec2(${f(s * (end + half) / 2)}, ${f(-s * mid)}), vec2(${f((end - half) / 2)}, ${f(wide)})`
  return `
// トラックの外の、濃い緑灰の床
vec3 bare = uFlood > .5 ? vec3(.36, .46, .42) : vec3(1.); c = vec3(.148, .205, .14) * bare * (.86 + .3 * mottle) * grain * (1. - .12 * smoothstep(.55, .75, fbm(p * .37 + 5.)));
c *= 1. - .16 * max(band(abs(fract(p.x / 6.) - .5) * 6. - 3., .05), band(abs(fract(p.y / 6. + .3) - .5) * 6. - 3., .05));
// トラック。直線と半円をつないだ輪で、レーンの白線は1周途切れない。直線の延長、北のカーブの外の張り出し、助走路も赤い。
float r = length(vec2(max(q.x - ${f(half)}, 0.), p.y)), row = (r - ${f(R)}) / ${f(d.lane_width)}, back = step(0., p.y);
vec3 red = (uFlood > .5 ? vec3(.245, .104, .078) : (uSunCol.r > 0. ? vec3(.33, .108, .082) * mix(1.3, 1., sunlit(vP)) : vec3(.35, .15, .112)) * (1. + .3 * smoothstep(36., 37., p.y) * smoothstep(46.5, 45.5, p.y) * smoothstep(56., 48., q.x))) * (.84 + .32 * fbm(p * vec2(.12, .5))) * grain, mark = vec3(.62, .57, .52);
float north = box(p, ${stretch(1)}), south = box(p, ${stretch(-1)}), bulge = max(length(p - vec2(${f(ground.bulge[0])}, ${f(ground.bulge[1])})) - ${f(ground.bulge[2])}, ${f(half)} - p.x);
vec2 a = abs(p - mix(vec2(${ground.main_runway.map(f)}), vec2(${ground.back_runway.map(f)}), back)); float run = box(a, vec2(0.), vec2(${ground.runway.map(f)}));
float ring = inside(r - ${f(out)}), track = max(max(ring, inside(bulge)), inside(min(min(north, south), run)));
c = mix(c, vec3(.3, .33, .29), inside(abs(r - ${f(out + 0.2)}) - .2) * .8);
float worn = noise(p * vec2(.62, .5) + 3.) * .75 + noise(p * 2.7) * .25, dirt = fbm(p * vec2(.09, .4) + 11.);
red = mix(red * mix(1.041,.73,smoothstep(.33,.735,dirt)), vec3(.46, .4, .35) * (uFlood > .5 ? .62 : 1.), .55 * smoothstep(.79, .83, worn) * step(52., q.x) * smoothstep(31., 26., r)) * (1. - .35 * smoothstep(.12, .09, worn));
c = mix(c, red * (uFlood > .5 ? 1. - .3 * inside(run) : 1.), track);
// 芝と、いちばん内側の線の間の、色のあせた帯
c = mix(c, vec3(.22, .25, .19) * (uSunCol.r > 0. ? 1.35 : 1.) * (.6 + .7 * smoothstep(.3, .7, fbm(p * vec2(.35, 1.3)))), inside(r - ${f(R)}) * inside(q.x - 51.5) * step(${f(ty)}, q.y));
// 水濠のふた
c = mix(c, vec3(.27, .165, .17) * (.85 + .3 * mottle) * grain, inside(max(max(${f(tx)} - p.x, p.y + 15.8), ((p.x - 53.7) / 13.3 - (p.y + 15.8) / 13.7 - 1.) * 9.5)));
// レーンの白線。カーブには、レーンごとにずれた出発の線が付く（400 m と、その半分と1.5倍）。
float white = max(band((row - floor(row + .5)) * ${f(d.lane_width)}, .055) * step(.5, row) * step(row, ${f(d.track_lanes + 0.3)}), band(r - ${f(R)}, .05) * .7), lane = floor(row);
if (row > 0. && row < ${f(d.track_lanes)}) {
  if (q.x > ${f(half)}) {
    float turn = atan(q.x - ${f(half)}, sign(p.x) * p.y), own = ${f(R + 0.2)} + max(lane * ${f(d.lane_width)}, .1), late = 6.2832 * (own - ${f(R + 0.3)}), go = turn * own, in2 = sqrt(max(r * r - ${f((R + 0.3) ** 2)}, 0.)) / ${f(R + 0.3)};
    white = max(white, max(band(go - late * .5, .05), step(p.x, 0.) * max(max(band(go - late, .05), band(go - late * 1.5, .05)), band((turn - in2 + atan(in2)) * r, .06))));
  } else { float i = floor(p.x / 9.); white = max(white, max(band(p.x - (i + .2 + .6 * hash(vec2(i, lane))) * 9., .05) * step(.72, hash(vec2(lane + 3., i))) * .8, band(p.x - (back * 2. - 1.) * ${f(half - 0.05)}, .06))); }
}
float ext = (-p.y - ${f(R)}) / ${f(d.lane_width)};
white = max(white, inside(north) * max(band((ext - floor(ext + .5)) * ${f(d.lane_width)}, .055), max(band(p.x - 60., .06), band(p.x - 70., .06))));
white = max(white, max(band(p.y - ${f(out)}, .055) * step(${f(-end)}, p.x) * step(p.x, ${f(-half)}), band(p.x + 60.2, .06) * step(33.6, p.y) * step(p.y, ${f(out)})));
// ゴール裏の、やり投げの助走の線
white = max(white, max(band(p.y - 6.2, .06), band(p.y - 2.2, .06)) * step(r, ${f(R)}));
// 助走路の線と、両端の砂場の白い枠
white = max(white, inside(run) * max(max(band(a.y - .68, .06), band(a.y - ${f(ground.runway[1] - 0.03)}, .06)), band(a.x - ${f(ground.runway[0] - 0.03)}, .06)));
vec2 u = a - vec2(${f(ground.runway[0] + 4.6)}, 0.); float pit = box(u, vec2(0.), vec2(4.55, 3.85));
c = mix(c, vec3(.19, .3, .235) * bare * (.86 + .2 * hash(floor(p / 1.8))) * grain, inside(pit)); c = mix(c, vec3(.36, .44, .39), inside(box(a, vec2(${f(ground.runway[0] - 1.75)}, 3.), vec2(1.02, .55))));
white = max(white, band(box(u, vec2(0.), vec2(4.5, 2.85)), .12));
c = mix(c, mark, white * .92);
vec3 turf = vec3(.146, .266, .091) * (.92 + .16 * mottle);
c = mix(c, turf * vec3(1.13, 1.15, .84), inside(max(box(p, vec2(0.), vec2(${f(ground.margin)}, ${f(ty)})), 46. - q.x)));
float mat = inside(box(p, vec2(${f((bench.x[0] + bench.x[1]) / 2)}, ${f((bench.y - ty) / 2)}), vec2(${f((bench.x[1] - bench.x[0]) / 2)}, ${f((-bench.y - ty) / 2)})));
c = mix(c, turf * mix(vec3(1.), vec3(.75, .67, .86), smoothstep(-46., -47., p.y)) * (1. - .1 * min(band(abs(fract(p.x / 3.6) - .5) * 3.6 - 1.8, .06), 1.)), mat);
float cloth = p.x / .87; c = mix(c, (cloth > .5 ? vec3(.05, .16, .46) : cloth > -.5 ? vec3(.5) : vec3(.42, .035, .045)) * (.9 + .2 * mottle), inside(box(p, vec2(0., -46.8), vec2(1.305, 10.2))));
// 代表戦などで、競技場の床をすべて覆う緑のシート。帯の継ぎ目と、しわが見える。
if (uCover > 0.) {
  float sheet = max(inside(o + 8.7), track) * (1. - inside(max(p.x + 40., 50. - p.y))) * (1. - mat) * uCover, side = step(${f(ty)}, q.y);
  u = mix(p.yx, p, side); float seam = band(abs(fract(u.y / 3.6) - .5) * 3.6 - 1.8, .09) + band(abs(fract(u.x / 25. + .3 * floor(u.y / 3.6)) - .5) * 25. - 12.5, .1);
  float strip2 = floor(u.y / 1.8), piece = hash(vec2(strip2, floor(u.x / 22. + 3. * hash(vec2(strip2, 7.)))));
  vec3 g = mix(vec3(.099, .168, .062), vec3(.103, .182, .067), smoothstep(.62, .7, piece)) * (.94 + .1 * piece + .05 * noise(u * vec2(.35, 2.4)) + .035 * sin(u.y * 1.7)) * (1. - .16 * smoothstep(.4, .75, fbm(p * .09 + 2.))) * mix(1., grain, .25);
  c = mix(c, g * (1. + .5 * smoothstep(.2, 1., uFlood)) * (1. - .11 * min(seam, 1.)), sheet);   // 夜は、頭上の照明が照り返して明るい
}
// 天然芝は、白線の外にも続き、角は斜めに切れている。
lawn = inside(max(box(p, vec2(0.), vec2(${f(tx)}, ${f(ty)})), ((q.x - ${f(tx)}) / 5.1 + (q.y - ${f(ty)}) / 2.2 + 1.) * 2.02));
float across = min(q.y * q.y / 1156., 1.), near = .9 + .27 * min(q.x * q.x / 2116., 1.) * (1. - .7 * across) - .07 * across;
float outer = mix(mix(1., .66, smoothstep(38., 48., q.y)), (1.15 + .2 * smoothstep(58., 70., q.x)) * (1. - .4 * smoothstep(14., 40., q.y) - .15 * smoothstep(10., 30., p.y)), smoothstep(50., 55., q.x));
spread = mix(1., mix(outer, near, lawn), min(uFlood * 2., 1.)) * (1. + .3 * step(.5, uFlood) * smoothstep(80., 220., far));
wet = mix(.35, 1., max(lawn, track));`
}
export const ground = { size: [240, 170], edge: -model.tiers[1].depth / 2 - d.tier1_moat_width, paint: floor(), marks: `
// ベンチの前の区域の破線
vec2 t = vec2(abs(abs(p.x) - 18.4) - 9., -p.y - 35.3); line = max(line, max(band(t.x, .1) * step(0., t.y) * step(t.y, 10.) * step(.5, fract(p.y)), band(t.y, .1) * step(t.x, 0.) * step(.5, fract(p.x))));` }
