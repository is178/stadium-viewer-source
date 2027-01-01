// 遠い椅子。列ごとの帯に、1脚ずつの形を描く。近くの椅子の立体（crowd.js の chair）へは、目からの距離で入れ替わる。
import { Mesher } from './mesh.js'

const f = x => x.toFixed(4), FEW = 8, WIDEST = 8
const dim = (hex, k) => [16, 8, 0].reduce((out, b) => out << 8 | Math.round(255 * Math.min(1, ((hex >> b & 255) / 255) * k ** (1 / 2.2))), 0)
const ROUND = '(form.z > 0. ? sqrt(max(1. - pow(max(y - 1. + form.z, 0.) / form.z, 2.6), .02)) : 1.)'
const ink = hex => `vec4(${[16, 8, 0].map(k => f(((hex >> k & 255) / 255) ** 2.2))}, 1.)`

// 椅子の種類 1 つは { colour, sheets } で、sheets は、立てる面の並び。椅子が無い種類は、書かない。
//   from・to  面の下（手前）と上（奥）の端の [席の印から後ろへ, 床から上へ]（m）
//   half      下の端と上の端の、半分の幅（m）
//   round     上の角を丸める高さの割合。無ければ角のまま
//   colour    この面だけの色。無ければ、椅子の色
//   tone      色に掛ける明るさ。無ければ 1
//   flat      上を向いた座面なら true（奥ほど、背もたれの陰で暗い）
//   rear      後ろから見たときの色（黒い樹脂の背など）。無ければ同じ色
//   rim       後ろから見たときに、上の縁で光る帯の [面の高さに対する割合, 色]。無ければ描かない
// benches は席の並び（1つは 32 席まで）。{ line 通し番号, count, pitch 席の間隔, kinds 席ごとの種類, edge(i) 席と席の境目の位置, at(u, s, z) 席の印からの場所を [x, y, z] で返す }。i は、座って右から。
// gap を書くと、席のすき間が1画素より細くなる所から、すき間を透かさずに、席の色を gap 倍に暗くして塗る（透かすと、画素の並びと重なって点々に見える）。席の上下の濃淡と、上の角の丸みも、遠くでならす。後ろから見た所は、すき間から明るい前が見えるので、半分だけ透かす。真横から見えて1画素より薄い座は、画素のまん中が座の外（スタンドの裏の日なたなど）に出て白く光るので、描かない。
// 斜めの席でピッチの中心から向きを決められない場合は、面の向きで裏を決める。beforeLight で会場ごとに色を補正できる。
export function farChairs(benches, looks, { gap, backByNormal = false, beforeLight = '' } = {}) {
  const back = backByNormal ? 'dot(vN, uEye - vP) > 0.' : 'dot(inward(vP.xy + .01), uEye.xy - vP.xy) < 0.'
  const mesh = new Mesher(), forms = []; mesh.line = []
  const numbered = Object.fromEntries(Object.entries(looks).map(([kind, { colour, sheets }]) => [kind, { colour, sheets: sheets.map(sheet => ({ ...sheet, code: forms.push(sheet) - 1 })) }]))
  for (const { line, count, pitch, kinds, edge, at } of benches) {
    mesh.lineNow = line
    for (let i = 0, j; i < count; i = j) {
      for (j = i + 1; j < count && kinds[j] === kinds[i] && j - i < FEW; j++);
      const look = numbered[kinds[i]], [a, b] = [edge(i), edge(j)]
      for (const { from, to, tone = 1, colour = look.colour, code } of look?.sheets ?? []) mesh.quad(at(a, ...from), at(b, ...from), at(b, ...to), at(a, ...to), dim(colour, tone), code + pitch / WIDEST, [i, 0, j, 0, j, 1, i, 1])
    }
  }
  const rims = forms.some(({ rim }) => rim)
  const list = (name, code) => `const vec4 ${name}[${forms.length}] = vec4[${forms.length}](${forms.map(code)});`
  return { geometry: mesh.geometry(), order: 1, alphaToCoverage: true, paint: `
if (distance(vP, uEye) < uNear - .5) discard;   // 近い椅子は、席の印から測って uNear まで立つ。面は印から .5 m まで離れるので、そのぶん重ねる
${list('FORM', ({ half: [low, high], round = 0, flat }) => `vec4(${[low, high, round, flat ? 1 : 0].map(f)})`)}
${list('REAR', ({ rear }) => rear === undefined ? 'vec4(0.)' : ink(rear))}${rims ? list('RIM', ({ rim }) => rim ? `vec4(${ink(rim[1])}.rgb, ${f(rim[0])})` : 'vec4(0.)') : ''}
int code = int(floor(vI.x)); float pitch = fract(vI.x) * ${f(WIDEST)}; vec4 form = FORM[code];
vec2 u = vI.yz; float e = max(fwidth(u.x) * pitch, 1e-4), x = abs(fract(u.x) - .5) * pitch, y = u.y, id = floor(vLine), far = distance(vP, uEye); bool rear = ${back}, flat2 = form.w > .5;${gap === undefined ? '' : ' if (flat2 && abs(y - .5) > 1.) discard;'}
float sat = 0.; for (int i = 0; i < 2; i++) sat += .5 * texture2D(uTaken, vec2((mod(id, 8.) * 32. + clamp(floor(u.x + (float(i) - .5) * min(e / pitch, 1.5) * .5), 0., 31.) + .5) / 256., (floor(id / 8.) + .5) / uLines)).r;
${gap === undefined ? '' : 'float whole = smoothstep(.05, .15, e / pitch) * (rear ? .2 : 1.); '}float half2 = mix(form.x, form.y, y) * ${gap === undefined ? ROUND : `mix(${ROUND}, 1., whole)`}, a = mix(clamp((half2 - x) / e + .5, 0., 1.), 2. * half2 / pitch, smoothstep(.2, .6, e / pitch));${gap === undefined ? '' : ' float seat = a; a = mix(a, 1., whole);'} if (a < .06) discard;
vec3 n = normalize(vN), c = vC; if (dot(n, uEye - vP) < 0.) n = -n; if (rear && REAR[code].a > .5) c = REAR[code].rgb;
c *= (.93 + .1193 * hash(vec2(floor(u.x) + id * 3., 7.))) * (1. - .8 * sat);${gap === undefined ? '' : ` c *= mix(1., mix(${f(gap)}, 1., seat), whole);`}
float s = flat2 ? mix(.95, .5, y) : mix(.55, 1., smoothstep(0., .5, y));${gap === undefined ? '' : ' s = mix(s, .8, smoothstep(.12, .4, fwidth(y)));'}
// 背もたれの横の丸み。席の幅が数画素に縮むと平らな面へ戻す。
float side = clamp((fract(u.x) - .5) * pitch / max(.0001, half2), -1., 1.);
float curve = flat2 ? 0. : (1. - smoothstep(.09, .33, e / pitch)) * (1. - .85 * sat);
vec3 right = vec3(-n.y, n.x, 0.);
n = normalize(n + right * side * curve * .45);
c *= 1. - .1607 * side * side * curve;
float height = max(.04, fwidth(y)), lip = clamp((y - .93) / height + .5, 0., 1.);
${beforeLight}vec3 lit = light(c, vP, normalize(n + vec3(0., 0., .35)), s)
  + gloss(vP, normalize(n * .4 + vec3(0., 0., 1.)), normalize(uEye - vP))
  * lip * (1. - sat) * .5 * (1. - smoothstep(30., 120., far)) * (flat2 ? .3 : 1.);${rims ? '\nif (rear && RIM[code].a > 0.) { float tall = max(fwidth(y), 1e-4), top = min(1., y + .5 * tall), foot = min(y - .5 * tall, top - 1e-4); lit = mix(lit, light(RIM[code].rgb, vP, vec3(0., 0., 1.), .9), clamp((top - max(foot, 1. - RIM[code].a)) / (top - foot), 0., 1.) * (1. - sat)); }' : ''}
gl_FragColor = vec4(balanceLight(grade(lit, vP),uBalance.y), a);` }
}
