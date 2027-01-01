// 横断幕・看板・大型ビジョンの字。
import * as THREE from '../../vendor/three.used.min.js'

// 横断幕（前の8つ）と看板（英語・日本語が各8つ）の言葉と、字の並びの、高さに対する幅。どこでも使う言い方だけで、クラブや企業の名前は使わない。
export const WORDS = [['共に闘おう', 5.6], ['誇りを胸に', 5.6], ['声をひとつに', 6.6], ['勝利をこの手に', 7.6], ['VAMOS', 4.8], ['ALLEZ ALLEZ', 9.4], ['FORZA', 4.6], ['NEVER GIVE UP', 11.6],
  ['FAIR PLAY', 7.6], ['RESPECT', 6.4], ['FOOTBALL', 7.6], ['MATCH DAY', 8.4], ['STADIUM', 6.4], ['WELCOME', 7.4], ['SPORTS', 5.6], ['THANK YOU', 8.4],
  ['ようこそ', 4.5], ['応援ありがとう', 7.6], ['フェアプレー', 6.6], ['地域とともに', 6.6], ['ホームゲーム', 6.6], ['スポーツ', 4.5], ['サッカーのある街', 8.6], ['スタジアム', 5.6]]

const rowHeight = 48, scoreHeight = 320, offset = Math.ceil(WORDS.length / 2) * rowHeight, height = offset + scoreHeight

// 横断幕と看板の言葉を、横2つずつの升に白い字で描く。字は升いっぱいに伸ばし、張る面の側で元の縦横の比に戻す。下の段は、大型ビジョンの得点の表示。
export function wordTexture() {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d', { willReadFrequently: true }), [w, h] = [512, rowHeight]
  canvas.width = w * 2; canvas.height = height
  pen.fillStyle = '#000'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.fillStyle = '#fff'
  const put = (text, x, y, wide, tall) => {   // x と y は、字の枠の左上
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.font = '900 100px "Hiragino Sans", "Noto Sans JP", "Yu Gothic", Arial, sans-serif'
    const m = pen.measureText(text), sx = wide / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), sy = tall / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)
    pen.setTransform(sx, 0, 0, sy, x + m.actualBoundingBoxLeft * sx, y + m.actualBoundingBoxAscent * sy); pen.fillText(text, 0, 0)
  }
  WORDS.forEach(([text], i) => put(text, i % 2 * w + 5, Math.floor(i / 2) * h + 3, w - 10, h - 6))
  const y = offset
  put('MATCH DAY', 335, y + 23, 354, 22)
  put('0', 313, y + 103, 146, 114); put('0', 565, y + 103, 146, 114)
  put('HOME', 56, y + 205, 164, 23); put('AWAY', 804, y + 205, 164, 23)
  put('1ST HALF', 398, y + 278, 228, 17)
  pen.resetTransform()
  pen.fillRect(482, y + 151, 60, 18)
  for (const x of [138, 886]) {
    pen.beginPath()
    for (const [i, j] of [[-24, 94], [0, 106], [24, 94], [56, 101], [85, 126], [62, 135], [47, 125], [47, 180], [-47, 180], [-47, 125], [-62, 135], [-85, 126], [-56, 101]]) pen.lineTo(x + i, y + j)
    pen.closePath(); pen.strokeStyle = '#fff'; pen.lineWidth = 6; pen.stroke()
  }
  const texture = new THREE.CanvasTexture(canvas); texture.anisotropy = 4
  return texture
}

// 横断幕と看板の字。words は、言葉を横2つずつの升に並べた絵（wordTexture）。q は字の枠の中の位置（左下が 0、右上が 1）、id は言葉の番号、dx と dy は q の、画面の横と縦の1画素ぶんの変わり方。
// 面の向きによらず、字はいつも画面の左から右へ並べる。
export const wording = `
uniform sampler2D uWords;
const float WIDE[${WORDS.length}] = float[${WORDS.length}](${WORDS.map(w => w[1].toFixed(3))});
float word(vec2 q, float id, vec2 dx, vec2 dy) {
  if (dx.x < 0.) { q.x = 1. - q.x; dx.x = -dx.x; dy.x = -dy.x; }
  if (min(q.x, q.y) < 0. || max(q.x, q.y) > 1.) return 0.; vec2 s = vec2(.5, ${rowHeight}. / ${height}.);
  return textureGrad(uWords, vec2((mod(id, 2.) + q.x) * .5, 1. - (floor(id * .5) + 1. - q.y) * s.y), dx * s, dy * s).r;
}
// 板が斜めに見えても、板の上での縦横比を保つ。dx, dy は板の中の割合の変化。
float signAspect(vec3 p, vec2 dx, vec2 dy) {
  vec3 a = dFdx(p), b = dFdy(p);
  return clamp(length(a * dy.y - b * dx.y) / max(.000001, length(b * dx.x - a * dy.x)), .1, 64.);
}
vec2 wordSize(float id, float aspect, vec2 room) {
  float w = WIDE[int(id)] / aspect;
  return vec2(w, 1.) * min(room.x / w, room.y);
}
float signInk(vec2 q, float id, vec2 size) {
  vec2 uv = (vec2(fract(q.x), q.y) - .5) / size + .5;
  return word(uv, id, dFdx(q) / size, dFdy(q) / size);
}
// その位置にある看板の地色を残す。q.x は板ごとに1増える長さ、q.y は下からの割合。
// 文字は実在の広告を使わず、WORDS の掲示や声援にする。aspect は板の幅÷高さ。
vec3 lettering(vec3 base, vec2 q, float aspect, float id) {
  vec2 size = wordSize(id, aspect, vec2(.83, .61));
  float ink = signInk(q, id, size);
  vec3 dye = mix(vec3(.76, .76, .72), vec3(.016, .036, .12), smoothstep(.12, .34, dot(base, vec3(.3, .59, .11))));
  return mix(base, dye, .95 * ink);
}`

// 大型ビジョン。左の2割が時計、残りが得点の表示。
const clock = 0.2
export const scoreOnly = [clock, 0, 1, 0, 1, 1, clock, 1]
export const screenFragment = `
vec2 u = vI.yz, v = vec2((u.x - ${clock}) / ${1 - clock}, u.y);
vec2 dx = dFdx(v), dy = dFdy(v);
float aspect = signAspect(vP, dx, dy);
vec2 q = vec2(u.x * 19.5, u.y * 9.); vec3 c = vec3(.006, .007, .012);
if (u.x < ${clock}) {
  vec2 a = q - vec2(1.95, 6.7), b = q - vec2(1.95, 3.4); float ang = atan(a.x, a.y);
  c += vec3(.8) * (band(length(a) - 1.25, .14) * step(.55, abs(fract(ang * 1.9099) - .5) * 2.) + band(a.x * .5 - a.y * .866, .16) * step(0., a.x) * step(length(a), 1.05) + band(a.x * .966 + a.y * .26, .2) * step(0., -a.x * .26 + a.y * .966) * step(length(a), .7));
  c += vec3(.75, .7, .2) * band(length(b) - 1.15, .16) * step(-.4, b.x + b.y * .3);
} else {
  if (dx.x < 0.) { v.x = 1. - v.x; dx.x = -dx.x; dy.x = -dy.x; }
  vec2 edge = min(v, 1. - v), r = vec2(1., ${scoreHeight}. / ${height}.);
  // 細長い画面にも、得点と上下の文字をそれぞれ同じ比率で収める。
  float h = clamp(aspect / 1.92, .53, 1.14);
  float row = edge.y < .2 ? (v.y < .5 ? .1 : .9) : .5;
  vec2 title = vec2(v.x, (v.y - row) / h + row);
  vec2 rate = r / vec2(1., h);
  float ink = textureGrad(uWords, title * r, dx * rate, dy * rate).r;
  ink *= 1. - step(edge.y < .2 ? .07 : .268, abs(title.y - row));
  vec3 strip = v.x < .5 ? uVideo.rgb : uAway;
  strip /= max(.28, max(strip.r, max(strip.g, strip.b)));
  // 白や黄色のユニフォームでも文字を読めるよう、背景の輝度に上限を置く。
  strip *= min(1., .24 / max(.01, dot(strip, vec3(.21, .72, .07))));
  float stripe = edge.x - .043 * (v.y - .5) * sign(.5 - v.x);
  vec3 home = uVideo.rgb / max(1., dot(uVideo.rgb, vec3(.9, 3., .3)));
  vec3 base = vec3(.008, .012, .024) + home * (.2 + .15 * v.y);
  c = mix(base, vec3(.008, .012, .024) + strip * (.14 + .15 * v.y), 1. - step(.27, stripe));
  c += strip * band(stripe - .262, .009) * .6;
  c *= .52 + .48 * step(.2, edge.y);
  c += vec3(.22) * band(edge.y - .198, .005);
  c = mix(c, vec3(1.35, 1.4, 1.45), ink);
  if (uVideo.w < .5) c = vec3(.005, .006, .009) + .012 * uSky * v.y;
  vec2 grid = v * vec2(32., 18.), seams = abs(fract(grid + .5) - .5);
  c *= 1. - .19 * max(band(seams.x, .046), band(seams.y, .046)) * (1. - smoothstep(.15, .6, max(fwidth(grid.x), fwidth(grid.y))));
  c *= .14 + .86 * smoothstep(0., .009, min(edge.x, edge.y));
}
gl_FragColor = vec4(tone(c * (uFlood > .8 ? .75 : uFlood > 0. ? .7 : .9)), 1.);`
