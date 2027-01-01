// 動かない面の描き方。mesh.js の KIND の番号ごとに、模様と、光の当たり方の癖を決める。
import { wording } from './signs.js'
import { strokes } from './turf.js'

// 面が持つ2つの数 u の意味（Mesher の uv）。書いていない種類は使わない。
//   concrete  u.x は横の長さ（m）
//   step      1列ごとの床と蹴込み。u.x は横の長さ（m）、u.y は床の前の端が 0、後ろの端が 1（後ろほど、椅子の下で暗い）
//   seat      椅子の列。u.x は席の数（1席で 1）、u.y は背もたれの下が 0、上が 1、座面は 2〜2.5。line に、列のかたまりの通し番号を入れる
//   bench     背もたれの無い椅子の座面。u.x と line は seat と同じ。u.y は使わない
//   board・boardBack  ピッチのまわりの看板の表と裏。u.x は横の長さ（m。表は 5.8 m ごとに1枚）、u.y は下が 0、上が 1
//   stand     客席の側を向いた看板。u.x は「板の番号 × 10 ＋ 0〜9」（番号 0 と 1 は、言葉が3つ並ぶ長い板）、u.y は下が 0、上が 1
//   sign      壁の看板。u.x は「板の番号 × 16 ＋ 板の端からの長さ（m）」で、字のまん中は 3.7 m、u.y は下が 0、上が 1
//   cloth     横断幕。u.x は「言葉の番号 × 2 ＋ 0〜1」、u.y は下が 0、上が 1。言葉が負なら無地。色が赤一色（0xff0000）なら、相手のクラブの色になる
//   flag      応援席の旗。竿は u.x が 0〜1、布は「旗の番号 × 10 ＋ 0〜1」。赤一色は相手の色
//   mat       床に敷いた看板。u は両方とも 0〜1
//   glass     個室の窓。u.x は横の長さ（m）、u.y は下が 0、上が 1
const inputs = {
  vertexHead: 'attribute vec4 color; attribute vec3 info; attribute float line; varying vec3 vN, vC, vI; varying float vLine;',
  vertexMain: 'vN = normal; vC = pow(color.rgb,vec3(2.2)); vI=color.a<.999?vec3(floor(255.*color.a+.5),info.xy):info; vLine = line + .5; gl_Position = place(position);',
  fragmentHead: 'varying vec3 vN, vC, vI; varying float vLine; uniform float uBanner, uBack, uSign, uLines; uniform vec3 uAway; uniform vec4 uVideo; uniform sampler2D uTaken;'
}

// 「if (条件) { … } else if (条件) { … }」の並びから、wanted（種類の番号の Set）に要る枝だけを残す。
function only(chain, wanted) {
  const code = chain.replace(/\/\/.*$/gm, ''), kept = []
  const close = (i, [open, shut]) => { for (let depth = 0; ; i++) { if (code[i] === open) depth++; else if (code[i] === shut && !--depth) return i } }
  for (let i = code.indexOf('if ('); i >= 0;) {
    const a = close(i, '()'), b = close(a, '{}')
    if ([...code.slice(i, a).matchAll(/kind == (\d+)/g)].some(([, k]) => wanted.has(+k))) kept.push(code.slice(i, b + 1))
    i = code.indexOf('if (', b)
  }
  return kept.join('\nelse ')
}

// 共通の種類。
const common = (seat, gaps, team, clothFront, near, seatDay, seatShine) => `if (kind == 1) { c *= .84 + .34 * fbm(vec2(u.x * .7, vP.z * 1.3 + u.x * .1)); }
else if (kind == 14) { c *= .8 + .3 * fbm(vec2(u.x * .7, vP.z * 1.3)); if (n.z > .5) { shade = mix(.5, .1, smoothstep(.1, .7, u.y)) * (uFlood > .5 ? 1. : mix(.5, 1., smoothstep(12., 30., far))); sunny = u.y > .72 ? .04 : mix(.42, .08, abs(dot(normalize(uSun.xy), inward(vP.xy)))); } else { shade = .4; sunny = .25; } c = mix(c, uSunCol.r > 0. ? ${gaps[0]} : ${gaps[1]}, smoothstep(14., 45., far) * (n.z > .5 ? .55 : .9)); if (uSunCol.r > 0.) shade = mix(shade, .6, smoothstep(14., 45., far)); }
else if (kind == 2 || kind == 13) {
  if (far < uNear - .5) discard; ${seat}
  bool bare = kind == 13; float y = bare ? 2. : u.y;
  float e = fwidth(u.x), x = abs(fract(u.x) - .5), wide = y > 1.5 ? .43 : .465 - .1 * smoothstep(.72, 1., y);
  if (e < .12 && x > wide) discard;
  c *= (.95 + .1 * hash(vec2(floor(u.x), floor(vP.z * 2.3)))) * (1. - .8 * band(.5 - x, 1. - 2. * wide));
  bool rear = dot(inward(vP.xy), uEye.xy - vP.xy) < 0.; float tall = bare ? 1. : y > 1.5 ? 0. : smoothstep(.25, .6, y); shade = y > 1.5 && !bare && rear ? .7 : mix(.35, 1., tall);
  // 縁のつや。両わきほど広い。
  vec3 v = normalize(uEye - vP), up = vec3(0., 0., 1.); float rim = bare ? .6 : y > 1.5 ? 0. : (rear && uFlood < .5 && uSunCol.r <= 0. ? 1.3 : .6) * max(smoothstep(.93, .97, y), smoothstep(.3, .4, x) * smoothstep(.8, .9, y));
  add = gloss(vP, normalize(n * .4 + up), v) * rim; c *= 1.35; if (y <= 1.5 && !rear) add += gloss(vP, normalize(n + vec3(0., 0., .15)), v) * (uFlood > .5 ? .05 : .3); if (uFlood > .5) add *= mix(1., .5, smoothstep(20., 60., far));${seatShine ? ` if (uSunCol.r > 0.) add *= ${seatShine};` : ''}
  float id = floor(vLine), sat = texture2D(uTaken, vec2((mod(id, 8.) * 32. + min(floor(u.x), 31.) + .5) / 256., (floor(id / 8.) + .5) / uLines)).r; c *= mix(1., .3, sat); add *= 1. - sat;
  { float away = smoothstep(35., 110., far); c = mix(c, vec3(dot(c, vec3(.3, .59, .11))), .12 * away) * (uSunCol.r > 0. ? ${seatDay ?? 'vec3(1.5, 1.6, 1.6) * (1.25 + .85 * away)'} : uFlood > 1. ? vec3(1., .92, 1.08) * (1.05 + .95 * smoothstep(90., 180., far)) : uFlood > .15 ? vec3(1., 1.15, 1.25) * (1.25 + .2 * away) : vec3(.9, 1., 1.4) * (1.25 + .2 * away)); }
  // 日なたの椅子は、逆光で白く光る。
  if (uSunCol.r > 0. && !rear) add += (1. - .8 * sat) * uSunCol * vec3(.8, .82, 1.35) * sunlit(vP) * (.012 + .3 * pow(max(dot(normalize(vec3(inward(vP.xy) * .3, 1.)), normalize(normalize(uEye - vP) + uSun)), 0.), 5.)) * mix(.45, 1., tall);
}
// 目のすぐ前の手すりは描かない（通路ぎわの席で、細い棒が画面をふさぐため）。
else if (kind == 5 || kind == 23) { ${near ? 'if (far < (kind == 5 ? .45 : 3.4)) discard;' : ''} n = normalize(vN); n = normalize(n * .7 + vec3(inward(vP.xy) * .4, .6)); shade = .95; if (uFlood > .5) c *= mix(.55, .34, smoothstep(8., 40., far)); else { c *= uSunCol.r > 0. ? .6 : .34; add = c * (uBounce * 1.1 + uSky * .22); } }
// 出入口の中と、その明かり。昼も夜も点いている。
else if (kind == 34) { float lamp = step(.95, c.r); if (uFlood > .5 && lamp < .5) c *= .6; add = lamp > .5 ? vec3(1.6, 1.5, 1.3) : c * vec3(.2, .17, .13) * (.7 + .5 * fbm(vP.xy * .7)); }
else if (kind == 7) { float t = floor(u.x / 5.8), x = u.x - t * 5.8, s = hash(vec2(t, 4.)); bool pale = mod(t, 2.) < .5; vec3 a = pale ? vec3(.66, .68, .72) : s > .78 ? vec3(.03, .3, .2) : s < .14 ? vec3(.62, .4, .03) : vec3(.025, .045, .3);
  float id = 8. + floor(7.99 * hash(vec2(t, 1.))); vec2 k = 1. / vec2(min(4.9, WIDE[int(id)] * .56), .6); a = mix(a, pale ? vec3(.03, .05, .22) : vec3(.72), word((vec2(x, u.y) - vec2(2.9, .5)) * k + .5, id, ux * k, uy * k)); add = a * .62; c = vec3(.03); }
else if (kind == 22) {
  if (uSign < .5) discard; float id = floor(u.x / 10.), t = fract(u.x / 10.) / .9, many = id < 1.5 ? 3. : 1.; vec2 k = vec2(1. / .7, 1. / .46);
  c = mix(c, dot(c, vec3(.33)) > .3 ? vec3(.02, .05, .22) : vec3(.72), .85 * word(vec2(fract(t * many) - .15, u.y - .27) * k, 8. + mod(id * 3. + floor(t * many) * 5., 8.), ux * vec2(many / 9., 1.) * k, uy * vec2(many / 9., 1.) * k));
}
else if (kind == 16) {
  // 両ゴール裏とバックの横断幕。無地の布に、言葉が1つ。横は「言葉の番号 × 2 ＋ 幕の中の位置（0〜1）」。裏からは字が見えない。
  if (uBanner < .5) discard; if (c.r > .9 && c.g < .1) c = uAway; float id = floor(u.x * .5), x = u.x - id * 2.; vec2 k = 1. / vec2(.86, .58);
  vec2 front = ${clothFront};
  if (dot(front, uEye.xy - vP.xy) < 0.) { if (far < 30.) discard; c = mix(c, vec3(.7, .68, .6), .5) * .8; n = vec3(front, 0.); }
  else if (id >= 0.) c = mix(c, dot(c, vec3(.33)) > .3 ? vec3(.02, .05, .25) : vec3(.72), word((vec2(x, u.y) - .5) * k + .5, id, ux * k, uy * k));
  c *= .86 + .2 * noise(vec2(x * 9., id)) - .12 * smoothstep(.8, 1., abs(u.y * 2. - 1.));
}
else if (kind == 17) {
  // 2階の後ろの白い壁に付く看板。
  float id = floor(u.x / 16.), w = 8. + mod(id * 5., 8.); vec2 k = 1. / vec2(min(6., WIDE[int(w)] * .8), .5);
  c = mix(c, dot(c, vec3(.33)) > .3 ? vec3(.02, .05, .25) : vec3(.72), .9 * word((vec2(u.x - id * 16., u.y) - vec2(3.7, .5)) * k + .5, w, ux * k, uy * k));
}
else if (kind == 8) {
  // 個室の階の窓。夜は中の明かりと人影、昼は芝と空の映り込み。縦の桟と、前の細い手すり。
  float room = hash(vec2(floor(u.x / 3.35), 3.)), folk = smoothstep(.5, .62, noise(vec2(u.x * 2.1, 4.))) * step(u.y, .4 + .25 * noise(vec2(u.x * 4.7, 1.))), bar = min(1., band(fract(u.x / 1.675) - .5, .035) + band(u.y - .45, .025) + band(u.y - .97, .06));
  vec3 lit = mix(vec3(.3, .36, .3), vec3(.42, .34, .22), step(.55, room)) * (.2 + .8 * room * room) * (.35 + .65 * smoothstep(.1, .95, u.y));
  add = (uFlood > .1 ? lit * uFlood * (1. - .8 * folk) : mix(vec3(.08, .12, .05), uLow * .24, smoothstep(.3, .9, u.y)) * (.7 + .5 * noise(vec2(u.x * .8, u.y * 3.)))) * (1. - bar); c = mix(c * .35, vec3(.5), bar);
}
else if (kind == 44) {
  // 応援席の旗。無地のほか、縁取りや縞、市松。布は薄く、裏からの光が透ける。近くの席では目の前をふさぐので、竿ごと描かない。
  if (far < 40.) discard; float id = floor(u.x / 10.), x = u.x - id * 10., kind2 = hash(vec2(id, 5.)); bool away = c.r > .9 && c.g < .1; if (away) c = uAway;
  if (id > .5) { vec2 e = min(vec2(x, u.y), 1. - vec2(x, u.y)); bool white = dot(c, vec3(.33)) > .4; vec3 other = white ? away || bowl(vP.xy) > 0. && vP.x < 0. ? uAway : ${team} : vec3(.72);
    if (distance(other, c) < .29) other = vec3(.017, .027, .048);
    float pattern = floor(kind2 * 6.);
    float weave = max(.00001, max(fwidth(x), fwidth(u.y)));
    if (pattern == 1.) c = mix(c, other, 1. - smoothstep(.13 - weave, .13 + weave, abs(u.y - .5)));
    else if (pattern == 2.) c = mix(c, other, .5 + .5 * cos(x * 25.13) * (1. - smoothstep(.06, .2, weave)));
    else if (pattern == 3.) c = mix(c, other, 1. - smoothstep(.11 - weave, .11 + weave, min(e.x * 1.4, e.y)));
    else if (pattern == 4.) c = mix(c, other, 1. - smoothstep(.14 - weave, .14 + weave, abs(x + .77 * u.y - .89)));
    else if (pattern == 5.) c = mix(c, other, smoothstep(-weave, weave, (.5 - x) * (.5 - u.y)));
    c *= .92 + .13 * sin(9. * x + 2. * u.y + id) + .09 * noise(vec2(x, u.y) * 20.);
    add = c * (uBounce * .3 + uSky * .06); }
}
else if (kind == 43) { if (uSign < .5) discard; float frame = step(.06, u.x) * step(u.x, .94) * step(.05, u.y) * step(u.y, .95), id = c.r > .5 ? 13. : 10.; vec3 ink = c.r > .5 ? vec3(.02, .05, .25) : vec3(.72); vec2 k = 1. / vec2(.74, .36);
  c = mix(vec3(.66), mix(c, ink, .85 * word((u - .5) * k + .5, id, ux * k, uy * k)), frame); }
else if (kind == 37) { c *= mix(.12, .6, uBack); }
else if (kind == 12) { c = mix(vec3(.055), vec3(.34), uBack) + mix(.14, -.16, uBack) * (band(fract(u.x / 1.6) - .5, .03) + band(u.y - .5, .03) + band(u.y - .94, .05)); }`

// kinds は、スタジアムだけの種類。if で始まる GLSL で、共通の種類より先に見る。seat は椅子の色の模様。seatDay は、昼の遠い椅子に掛ける明るさ（GLSL の vec3。away は遠さ 0〜1。書かなければ空の青を映して明るくする共通の値）、seatShine は、昼の椅子のつやに掛ける割合（GLSL。書かなければそのまま）。gaps は、遠くで椅子のすきまに見える色（日なたと、そのほか）。finish は、最後に全体へ掛ける明るさ under を決める。team は、応援席の白い旗の縁の色。clothFront は、幕を取り付けた壁の正面を向く XY 単位ベクトル。
//   使える値：c 面の色、n 向き、u 上の2つの数（ux と uy は、となりの画素との差。字の絵を読むのに使う）、at 光を計算する場所、add 自分で光る分と映り込み、shade 近くの物にふさがれる暗さ（1 が明るい）、sunny 日なたの強さ、far 目からの距離。
const roofTable={"nissan":[[6,31,45],[19,24,25,27,28,38,46]],"mitsuzawa":[[52,55,60],[53,54]],"kokuritsu":[[51,57],[50,52]],"saitama":[[53,57,58,59,64],[56,60]],"ajinomoto":[[90,91,99,101],[92,102,103,110]],"todoroki":[[90,93,97],[92,95,98,99,104]],"kashiwa":[[90,96,97],[91,92,98]],"kashima":[[90,91],[92,93,94]],"toyota":[[90,93,94,95,97],[91,92,99]],"sanga":[[90,92,93,94],[91,102,103,104]],"suita":[[90,91,93,97],[92,94]],"sakura":[[90,94,95,97,101],[91,103]],"kobe":[[90,92,94,99],[91,98,106,107]],"hiroshima":[[90,91,92,93],[94,96,99,100]]}
function shadeRoof(venue,wanted){const spill=({suita:.68,sanga:.81,sakura:.77,kobe:.59,todoroki:.961,hiroshima:.88})[venue]||1;const [skin,bars]=roofTable[venue]||[[],[]];return [...skin,...bars].some(k=>wanted.has(k))?"if (SHELL) {DAMP_S;\n vec3 axis=abs(n);\n vec2 uv2=axis.z>.6?vP.xy:vec2(axis.x>axis.y?vP.y:vP.x,vP.z);\n vec3 obs=normalize(uEye-vP);\n float sidelight=clamp(.43+.42*n.z+.14*dot(n,obs),0.,1.);\n float clouded=pore(uv2*.19+.506*floor(vP.z*.23))-.5;\n float zinc=pore(uv2*vec2(5.7,.41))-.5;\n float soot=1.-smoothstep(.1,.85,abs(n.z));\n c*=(.915+clouded*.1563+zinc*.056+.13*sidelight);\n c*=mix(vec3(1.022,1.,.964),vec3(.934,.975,1.09),clamp(.64-.4*n.z+.34*clouded,0.,1.));\n add+=c*max(n.z,0.)*(.033*uSky+.026*uBounce);\n}\nif (FRAME) {DAMP_B;\n vec3 axis=abs(n);\n float skyedge=smoothstep(-.4,.82,n.z);\n float side2=1.-max(0.,dot(n,normalize(uEye-vP)));\n float banding=.78+.2813*skyedge+.115*abs(dot(n,uSun));\n c*=banding;\n add+=vec3(.94,.98,1.)*(uSky*.052+uBounce*.031+vec3(uFlood*.026))*skyedge*(.21+.79*side2*side2);\n}".replace("DAMP_S;",spill===1?"":"under*=mix(1.,"+spill+",smoothstep(.35,.94,uFlood));").replace("DAMP_B;",spill===1?"":"under*=mix(1.,"+Math.sqrt(spill).toFixed(3)+",smoothstep(.32,.93,uFlood));").replace("SHELL",skin.map(k=>"kind=="+k).join(" || ")).replace("FRAME",bars.map(k=>"kind=="+k).join(" || ")):""}
const fragment = ({ venue, kinds = '', seat = '', gaps, finish = '', team = 'vec3(.011, .05, .34)', clothFront = 'inward(vP.xy)', seatDay, seatShine }, wanted, alpha, near) => `
vec3 n = normalize(vN); if (dot(n, uEye - vP) < 0.) n = -n;
int kind = int(vI.x + .5); vec3 c = vC, add = vec3(0.), at = vP; float shade = 1., under = 1.; vec2 u = vI.yz, ux = dFdx(u), uy = dFdy(u); float far = distance(vP, uEye);
${only(kinds + '\nelse ' + common(seat, gaps, team, clothFront, near, seatDay, seatShine), wanted)}

${[1, 14, 120].some(k => wanted.has(k)) ? `
// 打ち放しと段床。粒が画素より小さくなったところで、細かい模様から順に平均に戻す。
if (kind == 1 || kind == 14 || kind == 120) {
vec2 plane=abs(n.z)>.5?vP.xy:vec2(abs(n.x)>abs(n.y)?vP.y:vP.x,vP.z);
  vec2 footprint=fwidth(plane);
  float size=max(footprint.x,footprint.y);
  if(size<.35){
    float rinse=pore(plane*vec2(.92,.45))-.5, stone=pore(plane*8.3)-.5;
    float sand=pore(plane*61.)-.5,grit=pore(plane*329.)-.5;
    float dust=1.-smoothstep(.005,.025,size);
    c*=1.+.13*rinse+.133*stone+.2417*sand+.35*grit;
    c*=1.-.145*dust*smoothstep(.25,.47,grit+stone*.2);
    c*=mix(vec3(1.),vec3(1.041,1.,.94),smoothstep(.05,.43,rinse));
    if(kind!=1&&n.z>.5)c*=1.+.22*band(u.y-.023,.041)-.33*smoothstep(.82,1.,u.y);
    if(n.z<-.15)c*=.90+.075*stone;
  }
}` : ''}
${[5, 23].some(k => wanted.has(k)) ? `
// 塗装鋼材の反射は管の実際の向きで、色は従来どおり柔らかい光で出す。
if ((kind == 5 || kind == 23) && far < 22.) {
  vec3 v = normalize(uEye - vP), tube = normalize(vN);
  if (dot(tube, v) < 0.) tube = -tube;
  float weight = 1. - smoothstep(4., 22., far);
  c *= mix(1., .74 + .43 * smoothstep(-.6, .64, tube.z), weight);
  add += gloss(vP, tube, v)*.4291*weight;
   float polished=pow(max(dot(reflect(-v,tube),uSun),0.),45.);
   if(uSunCol.r>0.)add+=uSunCol*polished*.043*weight*sunlit(vP);
   vec3 refl=reflect(-v,tube);
   float stripe=smoothstep(.14,.38,refl.z);
   float graze=1.-clamp(dot(tube,v),0.,1.);
   vec2 q=(vP.xy+vP.z*.39)*21.;
   c*=1.+weight*((pore(q)-.5)*.095-.27*(1.-stripe));
   add+=mix(uBounce*.09,uSky*.041,stripe)*(.38+graze*graze)*weight;
}` : ''}
${finish}
${shadeRoof(venue,wanted)}
vec3 exposed=grade((light(c, at, n, shade)+add)*under,vP);
 float deckLevel=smoothstep(12.,25.,vP.z);
 float exposure=kind==2?uBalance.y:mix(uDeck.x,uDeck.y,deckLevel);
 float reflectance=dot(exposed,vec3(.244,.648,.108));
 float shadeReturn=(.51-reflectance)*(1.-.81*deckLevel);
 gl_FragColor=vec4(balanceLight(exposed,exposure+shadeReturn*15.), ${alpha});`

// surface(種類の Set) は、その種類の面だけを描く材質を作る。1つの式に全部の種類を入れると、使わない枝の分も、描くのも最初の組み立ても何倍も遅い。
// 4m以上離れた面では、目の直前の手すりを省く判定だけを外す。木の葉や幕の穴は遠くでも必要。
// head は、スタジアムの GLSL だけが使う値の宣言。extra は、材質に渡す値。
export function createSurfaces(shading, { head = '', ...look }, extra) {
  const layer = (fragmentMain, options) => shading.material({ ...inputs, fragmentHead: inputs.fragmentHead + head + strokes + wording + "\nuniform sampler2D uDetail;\n// The two layers already serve as the sky noise. Interpolation in the mipmap\n// chain integrates unresolved fibres and aggregate instead of aliasing them.\nfloat pore(vec2 p){\n vec2 f=fract(p);\n return texture2D(uDetail,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;\n}\nfloat mottled(vec2 p){\n return pore(p)*.53+pore(p*2.03+7.)*.294+pore(p*4.1+3.)*.176;\n}\n", fragmentMain, extra, ...options })
  function surface(wanted, alpha = '1.', options) {
    const near = layer(fragment(look, wanted, alpha, true), options)
    const rails = wanted.has(5) || wanted.has(23)
    const far = rails ? layer(fragment(look, wanted, alpha, false), options) : near
    return { near, far }
  }
  return { layer, surface }
}
