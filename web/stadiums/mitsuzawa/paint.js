// 三ツ沢だけの面の描き方（GLSL）。種類の番号は rows.js、椅子の形は chairs.js、共通の面は web/src/detail/surface.js。
import { ARM, PAN, PIPE } from './chairs.js'
import { colours } from './colours.js'
import { d, front } from './geometry.js'
import { OWN } from './rows.js'
import { linear } from '../../src/detail/assemble.js'
import { albedo } from '../../src/detail/shade.js'

const f = x => x.toFixed(3), rear = f(d.row_depth - d.tread_front), depth = f(d.row_depth), [stone, stoneMain] = [colours.slab, colours.slabMain].map(hex => `vec3(${linear(albedo(hex)).map(f)})`)
// 座面の形ごとの値。GLSL では slab で選ぶ。
const { round, slab } = PAN, pick = get => `(slab ? ${f(get(slab))} : ${f(get(round))})`, half = pan => (pan.front + pan.back) / 2, off = pan => (pan.back - pan.front) / 2

export const head = `
uniform sampler2D uSigns;
// 両サイドと隅の、角ばった平たい座面の席か。
bool slabAt(vec3 p) { return p.y > ${f(front.main)} && (p.y < ${f(front.back)} || abs(p.x) > ${f(front.east)}); }
// 座面を上から見た形の、縁から外へ何 m か。内側が負。v は椅子の中心からの場所（x は横、y は外へ。m）。
float outline(vec2 v, bool slab) {
  if (slab) { vec2 b = vec2(abs(v.x) - ${f(slab.wide)}, max(-${f(slab.front)} - v.y, v.y - ${f(slab.back)} + ${f(slab.bulge / slab.wide ** 2)} * v.x * v.x)) + ${f(slab.corner)}; return length(max(b, 0.)) + min(max(b.x, b.y), 0.) - ${f(slab.corner)}; }
  v.y -= ${f(off(round))}; vec2 r = pow(abs(v) / vec2(${f(round.wide)}, ${f(half(round))}), vec2(4.5)); return length(v) * (1. - 1. / max(pow(r.x + r.y, .2222), .01));
}
// 座面が、点 q（x はかたまりの左の端から数えた席の数、y は椅子の中心から外へ m）の上を覆う割合。n は席の数、w は1席の幅（m）、e はぼかす幅（m）。
// 1席より大きい画素では、席と席のすきまをならした値にする。
float pan(vec2 q, bool slab, float n, float w, float e) {
  float near = outline(vec2((fract(q.x) - .5) * w, q.y), slab), row = smoothstep(e, -e, abs(q.y - ${pick(off)}) - ${pick(half)}) * .92;
  return mix(smoothstep(e, -e, near), row, smoothstep(.05, .2, e)) * step(0., q.x) * step(q.x, n);
}
// 椅子の腕の、横から見た形。u は、椅子の中心から外へ何 m かと、床からの高さ。形の内側が負。前の管から弧を描いて壁の板へ下りる外の腕と、後ろの管へ上がる内の腕があり、間の D の形と、右上の角は抜けている。
float bracket(vec2 u) {
  vec2 q = u - vec2(.1, .2); float arc = length(u - vec2(${f(ARM.y)}, ${f(ARM.z)})) - ${f(ARM.r)}, notch = length(max(vec2(.06) - q, 0.)) - .06, hole = max(max(arc + .035, u.y - .27), max(.035 - notch, u.x - .145));
  return max(max(max(arc, -notch), max(-hole, .052 - u.y)), max(u.y - .345, u.x - ${rear}));
}
// 椅子の影。u は影を受ける場所（pan の q と同じ）、h はその高さ（m）、go は、1 m 上がる間に日の来る方へ進む量。座面と、2本の管と、腕の影を足す。腕の並びは chairs.js の arms と同じ。
float shaded(vec2 u, bool slab, float h, vec2 go, float n, float w, float e) {
  float high = ${pick(p => d.seat_height - (p === slab ? 0.012 : 0.02))}, tube = ${pick(p => d.seat_height - p.pipe)}, dark = pan(u + go * (high - h), slab, n, w, e) * step(h, high); vec2 c = u + go * (tube - h);
  dark = max(dark, smoothstep(e, -e, min(abs(c.y - ${f(PIPE.at[0])}), abs(c.y - ${f(PIPE.at[1])})) - ${f(PIPE.r)}) * step(.5 - ${f(PIPE.end)} / w, c.x) * step(c.x, n - .5 + ${f(PIPE.end)} / w) * step(h, tube));
  float count = max(1., floor(n / 2.6 + .5)), gap = count > 1. ? (n - 1.34) / (count - 1.) : n, first = count > 1. ? .67 : n * .5, k = (u.x - first) / gap, t = (first + gap * clamp(go.x > 0. ? ceil(k) : floor(k), 0., count - 1.) - u.x) / go.x;
  return t > 0. && t < .4 ? max(dark, smoothstep(e, -e, bracket(vec2(u.y + go.y * t, h + t - (slab ? ${f(ARM.lift)} : 0.))) - .006) * min(1., .03 / e)) : dark;
}
// 日の当たった縦の面を、写真と同じ白さにする（日の色が黄色く、縦の面には空の青が少ししか届かないため）。
vec3 plain(vec3 n) { return mix(vec3(1.), vec3(.96, 1., 1.22), step(.01, uSunCol.r) * sunny * smoothstep(.1, .45, dot(n, uSun)) * (1. - abs(n.z))); }
// 1列ごとの段差。
float riser(vec3 p) { return p.y < ${f(front.main)} ? (p.z < ${f(d.main_walk_height)} ? ${f(d.main1_riser)} : ${f(d.main2_riser)}) : p.z < ${f(d.bowl2_height)} ? ${f(d.bowl1_riser)} : ${f(d.bowl2_riser)}; }
// 椅子の影に、となりの列の分を足した物。日が後ろから来るスタンドでは、後ろの段と、その上の列の椅子。前から来るスタンドでは、前の列の椅子。
float covered(vec3 p, vec2 u, float h, vec2 go, float n, float w, float e) {
  bool slab = slabAt(p); float dark = shaded(u, slab, h, go, n, w, e), step1 = riser(p); if (go.y < 0.) return max(dark, shaded(u + vec2(0., ${depth}), slab, h + step1, go, n, w, e));
  return max(dark, max(smoothstep(e, -e, h + (${rear} - u.y) / go.y - step1), shaded(u - vec2(0., ${depth}), slab, h - step1, go, n, w, e)));
}
// すれすれに当たる日は、面の細かいでこぼこの影で弱まる。
float grazing(vec3 n) { return mix(.45, 1., smoothstep(.05, .5, dot(n, uSun))); }
// 樹脂の座面の色。bare は札や穴でない割合、blur は、1画素に入る椅子の多さ（近くでは 0）。
vec3 resin(vec3 c, vec3 p, vec3 n, vec3 v, float shade, float bare, float blur) {
  vec3 lit = light(c, p, n, shade); bool day = uSunCol.r > 0.;
  if (day) {
    // 日の映り。近くでは、面がちょうど日を返す所だけが白く光り、まわりは薄くかすむ。遠くでは、何席分かをならした、弱く広い光になる。
    float nh = max(dot(n, normalize(v + uSun)), 0.); lit += uSunCol * sunlit(p) * bare * shade * (pow(nh, mix(320., 28., blur)) * mix(.4, .13, blur) + pow(nh, 40.) * .02 * (1. - blur));
    // 逆光の列は、浅く見える座面と縁の丸みが、太陽の側の明るい空を映して、白い線になる。
    lit += uSunCol * vec3(.9, .95, 1.4) * smoothstep(.2, .7, n.z) * pow(max(dot(normalize(v.xy), -normalize(uSun.xy)), 0.), 3.) * .22 * bare * mix(mix(.07, .75, smoothstep(.55, .15, v.z)), 1., blur);
  }
  return lit + gloss(p, normalize(n - vec3(v.xy * .1, 0.)), v) * smoothstep(.3, .8, n.z) * shade * bare * (uFlood > .5 ? .1 : day ? mix(.4, .8, blur) : 2.);
}
// 粗いコンクリート。近くでは砂利の粒と小さな穴、離れると、しみと流れた跡が見える。k は粗さ（メインは塗ってあって滑らか）。
float rough(vec3 p, vec3 n, float far, float k) {
  vec2 q = abs(n.z) > .5 ? p.xy : vec2(p.x * -n.y + p.y * n.x, p.z); float near = smoothstep(9., 2., far);
  return mix(1., (.8 + .42 * fbm(q * vec2(1.1, abs(n.z) > .5 ? 1.1 : 1.9))) * (1. + ((fbm(q * 47.) - .5) * .8 - .3 * smoothstep(.78, .95, noise(q * 150. + 5.)) + .3 * smoothstep(.84, .97, noise(q * 120. + 31.))) * near), k);
}
`

// 列の床（tread）と蹴込み（riser）には、椅子の座面の影が落ちる。太陽へ向かう線が、どの座面に当たるかを、座面の高さまで進めて調べる。
//   tread  u.x は席の数、u.y は椅子の中心から外へ何 m か
//   riser  u.x は手前の列の席の数、u.y は手前の床からの高さ（m）
//   slab   ほかのコンクリート。u は使わない
//   coat   塗装した通路。u は使わない
//   pipe   椅子の下の管
//   tube   塗った丸い管
//   panel  後ろの壁。u.x は壁の端からの長さ（m）
//   sign   札。u は字の絵の中の場所（fittings.js の signTexture）。明るい地には橙、暗い地には白の字
//   booth  放送の建物の前の壁。窓と扉の並びは、場所（x と高さ）で決まる
//   pane   まわりの建物の窓。u.x は長さ（m）、u.y は下が 0、上が 1
//   mouth  出入口の奥。u.y は下が 0、上が 1
export const kinds = `if (kind == ${OWN.tread} || kind == ${OWN.riser}) {
  float raw = vLine - .5, n0 = fract(raw + .001) * 64., det = ux.x * uy.y - ux.y * uy.x; vec3 tx = (dFdx(vP) * uy.y - dFdy(vP) * ux.y) / det; float w = clamp(length(tx), .3, .6), e = max(.004, fwidth(u.x) * w * .5);
  vec2 along = normalize(tx.xy), out2 = vec2(-along.y, along.x); if (dot(out2, inward(vP.xy)) > 0.) out2 = -out2;
  vec2 go = vec2(dot(uSun.xy, along) / w, dot(uSun.xy, out2)) / max(uSun.z, .05); float under;
  bool main = vP.y < ${f(front.main)}; float inside = smoothstep(-.5, .2, u.x) * smoothstep(n0 + .5, n0 - .2, u.x), away = smoothstep(12., 45., far); c *= rough(vP, n, far, main ? .12 : 1.);
  if (kind == ${OWN.tread}) {
    under = smoothstep(-.34, -.05, u.y); sunny = 1. - covered(vP, u, 0., go, n0, w, e);
    shade = mix(.95, mix(.5, .34, smoothstep(12., 40., far)), under * inside) * mix(.6, 1., smoothstep(${rear}, ${f(rear - 0.06)}, u.y));
  } else {
    sunny = (1. - shaded(vec2(u.x, ${rear}), slabAt(vP), u.y, go, n0, w, e)) * mix(1., .5, away * inside) * grazing(n);
    shade = mix(.85, mix(.6, .28, smoothstep(12., 40., far)), inside) * mix(.65, 1., smoothstep(0., .1, u.y));
    // バックと両サイドでは、腕と腕の間に、穴を埋めた明るい四角が1つずつある。
    float arms = max(2., floor(n0 / 2.6 + .5)), gap = (n0 - 1.34) / (arms - 1.), k = (u.x - .67) / gap, pick = hash(vec2(floor(k), floor(vLine))); vec2 off = abs(vec2((fract(k) - .5) * gap * w - .1 * (pick - .5), u.y - .17 - .05 * pick)) - .042;
    if (!main && k > 0. && k < arms - 1. && pick > .2) c = mix(c, c * 1.7, (.5 + .7 * noise(vP.xz * 60.)) * smoothstep(e + .006, -e - .006, max(off.x, off.y)));
  }
  // 椅子の下の日かげは、日の当たった床の照り返しで明るむので、空の青が少ない。メインは床が白く、日が正面から入るので、もっと明るい。バックと両サイドの近くの日かげは、暗くて青い。
  if (uSunCol.r > 0.) { c *= mix(main ? mix(n.z > .5 ? vec3(1., 1., .95) : vec3(.8, .92, 1.15), vec3(1.02, 1.02, 1.1), away) : mix(vec3(.6, .65, .57), vec3(1.12, 1.03, .8), away), vec3(1.), sunny); if (main) shade *= mix(mix(1.15, 1.3, away), mix(1.8, 1.2, smoothstep(12., 60., far)), sunny); if (main) c *= mix(1., n.z > .5 ? mix(1., 1.15, away) : mix(.84, 1.4, away), sunny); }
  else shade *= mix(1., .5, away);   // 曇りと夕方と夜の写真では、離れた空席は、昼よりずっと暗く沈む
  c *= plain(n);
}
else if (kind == ${OWN.block}) {
  // 縦の通路の段（rows.js の stair）。1席の幅は、だいたいの値でよい。
  bool main = vP.y < ${f(front.main)}; float raw = vLine - .5, code = floor(raw + .001), n0 = fract(raw + .001) * 64., w = .42, e = max(.004, fwidth(length(vP)) * .5); vec2 out2 = -inward(vP.xy); if (vP.y > ${f(front.back)}) out2 = vec2(0., 1.); else if (main) out2 = vec2(0., -1.); vec2 along = vec2(out2.y, -out2.x), go = vec2(dot(uSun.xy, along) / w, dot(uSun.xy, out2)) / max(uSun.z, .05);
  vec3 q = code < 1.5 ? vec3(u, ${f(d.step_height)}) : code < 2.5 ? vec3(u.x, -.117, u.y) : vec3(code < 3.5 ? -.08 : n0 + .08, u); if (code < 4.5) sunny = 1. - covered(vP, q.xy, q.z, go, n0, w, e); sunny *= grazing(n);
  // 前の面は、踏まれないので床より白く、バックと両サイドでは、日かげでも前の空で明るい。
  bool face = code > 1.5 && code < 2.5; c *= rough(vP, n, far, main ? .12 : 1.) * (main && face ? mix(1.45, 1.7, smoothstep(12., 45., far)) : 1.); shade = n.z > .5 ? (main ? mix(1., 1.8, sunny) : .9) : main ? .9 : face ? 1.5 : .7; if (uSunCol.r > 0. && !main) c *= n.z > .5 ? mix(vec3(.6, .65, .57), vec3(1.), sunny) : face ? vec3(.9, 1.1, 1.2) : vec3(1.); if (main) c *= plain(n);
}
else if (kind == ${OWN.cap}) { shade = .9; c *= plain(n); }
else if (kind == ${OWN.slab}) { bool main = vP.y < ${f(front.main)}; sunny = grazing(n); c *= rough(vP, n, far, main ? .12 : 1.); shade = n.z < .5 && !main ? .6 : .9; if (main) c *= plain(n); }
else if (kind == ${OWN.coat}) { c *= .96 + .08 * fbm(vP.xy * 2. + vP.z); shade = n.z > .5 ? .95 : .55; c *= n.z > .5 ? vec3(1.1, 1.12, 1.2) : vec3(1.); }
else if (kind == ${OWN.pipe}) { sunny = .12; shade = uSunCol.r > 0. && vP.y < ${f(front.main)} ? mix(.2, 1.5, smoothstep(12., 40., far)) : .95; }
else if (kind == ${OWN.tube}) { if (far < .45) discard; vec3 v = normalize(uEye - vP); add=gloss(vP,n,v)*.52;
    if(far<9.){
     vec2 coord=vP.xy+vP.z*.49;
     float dust=pore(coord*6.5);
     float flake=smoothstep(.717,.9,.46*dust+.41*pore(coord*45.)+.13*pore(coord*149.));
     float joint=1.-smoothstep(.033,.066,abs(fract((coord.x+.19*coord.y)*.51)-.5));
     float glint=smoothstep(.128,.39,reflect(-v,n).z);
     float rust=clamp(flake*1.54+joint*max(0.,dust-.58)*1.7,0.,1.);
     float nearPaint=1.-smoothstep(4.,9.,far);
     c*=mix(vec3(1.),mix(vec3(.662+.276*glint),vec3(.325,.091,.058),rust),nearPaint);
     add+=uSky*.027*glint*(1.-rust)*nearPaint;
    } if (uSunCol.r > 0. && dot(n, uSun) > 0.) add += uSunCol * sunlit(vP) * pow(max(dot(n, normalize(v + uSun)), 0.), 40.) * .1; }
else if (kind == ${OWN.panel}) {
  float x = (fract(u.x / 2.05 + .5) - .5) * 2.05, line2 = max(vP.z > 8.66 ? band(x, .03) : .35 * band(x, .03), vP.z > 8.66 ? band(vP.z - 9.14, .035) : 0.);
  c *= (.95 + .1 * hash(vec2(floor(u.x / 2.05), step(9.14, vP.z) + step(8.66, vP.z)))) * (.92 + .16 * fbm(vec2(u.x * .5, vP.z * 1.1))); c = mix(c, c * .28, line2);
}
else if (kind == ${OWN.sign}) { bool main = vP.y < ${f(front.main)}, row = u.y < .75, pale = c.r > .1; vec2 t = texture2D(uSigns, u).rg; float off = row && u.y > .625 ? smoothstep(18., 45., far) : 0.;
  c = mix(mix(mix(c, c * .25, t.g - t.r), pale && main ? vec3(.72, .5, .25) : vec3(pale ? .5 : .72), t.r), main ? ${stoneMain} * 1.45 : ${stone}, off); if (row) { shade = main || !pale ? .8 : 1.5; if (!main && pale && uSunCol.r > 0.) c *= vec3(.9, 1.1, 1.2); } c *= plain(n); }
else if (kind == ${OWN.booth}) {
  float x = vP.x, z = vP.z; bool face = abs(n.y) > .9 && vP.y > ${f(front.main - d.booth_wall_setback - 0.2)}; shade = 1.4; if (uSunCol.r > 0.) c *= sunlit(vP) * dot(n, uSun) > .05 ? plain(n) : vec3(.86, .9, 1.12); else if (uFlood > .5) c *= vec3(.6, .61, .74);
  c *= (.95 + .08 * fbm(vec2(x * .4 + vP.y, z))) * (1. - .18 * band(z - 11.62, .025)) * (1. - .12 * band(fract((x + vP.y) / 1.82) * 1.82 - .91, .02));
  if (face) {
    // 左の3つは日よけの下りた窓、右の4つは室内の見える窓。間は白い柱。中央の下は、少し暗い灰色の板。
    const vec2 BLIND[3] = vec2[3](vec2(-13.8, -11.32), vec2(-10.88, -8.37), vec2(-7.95, -5.51)), GLASS[4] = vec2[4](vec2(-4.18, .94), vec2(1.33, 5.2), vec2(5.64, 9.55), vec2(9.97, 13.87));
    float shut = 0., pane = 0., tall = step(${f(d.booth_window_bottom)}, z) * step(z, ${f(d.booth_eave_bottom - 0.03)});
    for (int i = 0; i < 3; i++) shut = max(shut, step(BLIND[i].x, x) * step(x, BLIND[i].y));
    for (int i = 0; i < 4; i++) pane = max(pane, step(GLASS[i].x, x) * step(x, GLASS[i].y));
    c = mix(c, c * .6, step(z, 11.2) * step(-4.3, x) * step(x, 5.4)); c = mix(c, vec3(.17, .165, .135) * (.92 + .16 * step(.5, fract(z * 12.))), shut * tall);
    pane *= tall; c = mix(c, vec3(.015), pane); add += uLow * vec3(.085, .07, .058) * mix(1.4, .75, smoothstep(12.4, 13.3, z)) * (.85 + .3 * noise(vec2(x * .8, z * .7))) * pane * (uSunCol.r > 0. ? 1. : .55);
    // 夜の試合の写真で、明かりが点いていたのは、右の3つと、左から3つめ。
    if (uFlood > .5) { float open = max(pane * step(1.2, x), shut * tall * step(-8.2, x)); c = mix(c, vec3(.03), max(pane, shut * tall)); add = vec3(.42, .37, .16) * open * (.5 + .7 * noise(vec2(x * .9, z * 1.4))); }
  }
}
else if (kind == ${OWN.pane}) {
  float k = floor(u.x / 1.2), x = (fract(u.x / 1.2) - .5) * 1.2, level = floor(vP.z / 3.66), pick = hash(vec2(k, level)), bar = max(band(abs(x) - .6, .11), max(band(u.y, .09), band(u.y - 1., .09)));
  c = mix(mix(c * .5, vec3(.2, .22, .22), step(.72, pick) * .5), vec3(.02), bar); add = uLow * (uSunCol.r > 0. ? .12 : .09) * (.6 + .6 * pick) * (1. - bar) * step(uFlood, .5);
  if (uFlood > .5) add = vec3(.5, .46, .36) * step(.62, hash(vec2(floor(k / 3.), level + 7.))) * (.35 + .5 * pick) * (1. - bar);
}
else if (kind == ${OWN.mouth}) { c *= mix(1.1, .6, smoothstep(0., 1., u.y)) * (.85 + .3 * noise(vec2(u.x * 1.7, u.y * 3.))); shade = .8; sunny = 0.; }`


// ベンチと白い枠の、透ける屋根。種類 0 はくもった樹脂で、外からは日を受けて白く、中からは向こうが透ける。1 は乳白色で、中からは、屋根を抜けた日の光で明るい。2 はベンチの両わきの、透ける板。
export const covers = `
vec3 v = normalize(uEye - vP), n = normalize(vN); if (n.z < -.02 || abs(n.z) <= .02 && n.y > 0.) n = -n;
bool milk = abs(vI.x - 1.) < .5, outer = dot(n, v) > 0.; vec3 lit = light(vC, vP, n, 1.);
if (!outer) { sunny = 0.; lit = milk ? lit * .5 + light(vC, vP, -n, .8) : lit * .35; }
gl_FragColor = vec4(grade(lit, vP), milk ? .95 : vI.x > 1.5 ? .16 : outer ? .94 : .2);`

// 座面（chairs.js の pans）。近くでは、縁の立体（下の rims）の内側だけを描き、遠くでは、座面の全体と、すきまの影を描く。
// 角の丸い座面は、真ん中が浅くへこみ、前の半分に、ももの当たる2つの溝がある。後ろ寄りに水抜きの穴、後ろの縁のそばに番号札が付く。角ばった座面は平らで、穴が無い。
export const pans = `
int part = int(vI.x + .5); bool slab = part > 3; if (slab) part -= 4; vec2 u = vI.yz; float es = fwidth(u.x), cell = floor(u.x), id = floor(vLine), w = fract(vLine), far = distance(vP, uEye), sat = texture2D(uTaken, vec2((mod(id, 8.) * 32. + min(cell, 31.) + .5) / 256., (floor(id / 8.) + .5) / uLines)).r; bool near = distance(vP.xy, uEye.xy) < uNear, main = vP.y < ${f(front.main)};
if (near && part > 0) discard;
vec3 v = normalize(uEye - vP), n = normalize(vN), c = vC * (.95 + .1 * hash(vec2(cell, id))); if (dot(n, v) < 0.) n = -n;
float gap, slit = 1., shade = 1., matte = 0.; if (part == 0) n = vec3(0., 0., 1.);
if (part > 0) { gap = mix(smoothstep(.46 - es * .5, .46 + es * .5, abs(fract(u.x) - .5)), .08, smoothstep(.3, .9, es)); n = normalize(mix(n, vec3(0., 0., 1.), .7 * smoothstep(.65, 1., u.y))); shade = mix(.45, 1., smoothstep(0., .6, u.y)); }
else {
  vec2 ux = dFdx(u), uy = dFdy(u), side = normalize((dFdx(vP).xy * uy.y - dFdy(vP).xy * ux.y) * sign(ux.x * uy.y - ux.y * uy.x) + 1e-9), go = vec2(-side.y, side.x); if (dot(go, inward(vP.xy)) < 0.) go = -go;
  // 椅子の中心からの場所（at。x は横、y は外へ）と、縁から内へ何 m か（inset）。
  vec2 at = vec2((fract(u.x) - .5) * w, u.y * 2. * ${pick(half)} - ${pick(p => p.front)}); float e = max(es * w, fwidth(at.y)) * .5, inset = -outline(at, slab);
  if (near && (inset < .011 || distance(vP.xy - side * at.x + go * at.y, uEye.xy) < .25)) discard;
  gap = near ? 0. : mix(smoothstep(e, -e, inset - .002), .1, smoothstep(.12, .35, e));
  slit = clamp(1. - 1.3 * abs(dot(v.xy, side)) / max(v.z, .05), 0., 1.);
  // へこみの傾き。1画素に何席も入る遠くでは、ならす。
  float a = at.x / ${pick(p => p.wide)}, b = (${pick(off)} - at.y) / ${pick(half)}, y = -at.y, front = clamp((y + .02) / .18, 0., 1.), fine = smoothstep(.35, .1, es); vec2 dip = slab ? vec2(a, b) * .02 : vec2((.02 * a * (1. - b * b) - .012 * front * sin(a * 7.)) / ${f(round.wide)}, .02 * b * (1. - a * a) / ${f(half(round))} + .01 * cos(a * 7.) * step(-.02, y) * step(y, .16) - ${f(2 * round.rise / (round.front + round.back) ** 2)} * (${f(round.front)} - y) * .77), rim = vec2(0.);
  if (inset < .03 && fine > 0.) rim = normalize(vec2(outline(at + vec2(.002, 0.), slab) - outline(at - vec2(.002, 0.), slab), outline(at - vec2(0., .002), slab) - outline(at + vec2(0., .002), slab)) + 1e-6);
  vec2 tilt = (-dip * 1.3 + rim * .16 * smoothstep(.03, .011, inset)) * fine; n = normalize(n + vec3(side * tilt.x + go * tilt.y, 0.));
  // 穴はへこみの底にあるので、斜めから見ると、縁に対してずれて見える。
  vec2 low = vec2(at.x, y) - vec2(dot(v.xy, side), dot(v.xy, go)) / max(v.z, .15) * ${f(round.dish)}; float hole = slab ? 0. : smoothstep(e, -e, length(low + vec2(0., .075)) - .0115) * min(1., .00013 / (e * e)), plate = (slab ? smoothstep(e, -e, max(abs(at.x) - .035, abs(at.y - ${f(slab.back - 0.015)}) - .011)) : smoothstep(e, -e, max(abs(at.x) - .029, abs(at.y - .155) - .009))) * min(1., .009 / e);
  c = mix(mix(c, main ? vec3(.36, .4, .44) : slab ? vec3(.12, .16, .22) : vec3(.2, .23, .25), plate), main ? vec3(.003) : c * .3, hole); matte = max(hole, plate);
}
if (uSunCol.r <= 0.) shade *= mix(1., .6, smoothstep(12., 45., far));
vec3 lit = resin(c, vP, n, v, shade, 1. - matte, smoothstep(.03, .3, es));
// すきまは、斜めから見ると、となりの縁に隠れる。
lit = mix(lit, mix(vC * .22, vC * .03, slit), gap) * mix(1., near ? .55 : .3, sat);
gl_FragColor = vec4(grade(lit, vP), 1.);`

// 近くの座面の縁の立体（chairs.js の createRims）。輪郭で裏を向いた面は、真横を向いた面として描く。
export const rims = {
  vertexHead: 'attribute vec3 at, tone; attribute vec4 turn; attribute float bright; varying vec3 vN, vC, vI; varying float vLine;\nvec3 facing(vec3 p) { return vec3(vec2(-turn.y, turn.x) * p.x + turn.xy * p.y, p.z); }',
  vertexMain: 'vN = facing(normal); vC = pow(tone, vec3(2.2)); vI = vec3(bright, turn.z, 0.); vLine = turn.w + .5; gl_Position = place(at + facing(position));',
  paint: `vec3 v = normalize(uEye - vP), n = normalize(vN); n = normalize(n - v * min(dot(n, v) - .02, 0.));
gl_FragColor = vec4(grade(resin(vC * (.95 + .1 * hash(vec2(floor(vI.y + .5), floor(vLine)))), vP, n, v, vI.x, 1., smoothstep(3., 20., distance(vP, uEye))), vP), 1.);`
}

// 椅子の腕（chairs.js の arms）。種類 0 は横の面で、bracket の形を残す。1 は、前の弧の縁と、壁に付く板。
export const arms = `
vec2 u = vI.yz; float e = max(length(fwidth(u)), .001), far = distance(vP, uEye), cover = 1.;
if (vI.x < .5) {
  cover = smoothstep(e * .5, -e * .5, bracket(u));
}
// 離れると、画素より細いので、椅子の下の暗がりにまぎれる。
cover *= smoothstep(50., 25., far); if (cover < .02) discard;
vec3 n = normalize(vN); if (dot(n, uEye - vP) < 0.) n = -n;
// 席と席のすきまを抜けた日が、腕に筋になって当たる。通路の側から日が来ると、列の端の腕は、全体が日なたになる。
vec2 out2 = -inward(vP.xy), along = vec2(out2.y, -out2.x); float w = floor(vLine / 10.) * .001; vec2 go = vec2(dot(uSun.xy, along) / w, dot(uSun.xy, out2)) / max(uSun.z, .05);
sunny = 1. - covered(vP, vec2(mod(floor(vLine), 10.) + fract(vLine), u.x), u.y + (slabAt(vP) ? ${f(ARM.lift)} : 0.), go, 5., w, max(.004, e * .5));
bool main = vP.y < ${f(front.main)}; gl_FragColor = vec4(grade(light(vC * plain(n) * mix(vec3(1.), vec3(1.1, 1.1, 1.25), sunny), vP, n, uSunCol.r <= 0. ? (main ? .4 : .95) : main ? .3 : vI.x < .5 ? mix(.4, .95, smoothstep(12., 40., far)) : .95), vP), cover);`
