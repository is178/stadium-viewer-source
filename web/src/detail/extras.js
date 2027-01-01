// どのスタジアムでも使う、面の種類の足し分と、字の札。surface.js の共通の種類より先に見る。
import * as THREE from '../../vendor/three.used.min.js'
import { KIND } from './mesh.js'
import { mix, pairs } from '../pen.js'

// 番号は 120〜129（130〜139 は、手すりの部品 rails-fine.js の分）。面が持つ2つの数 u（uv）の意味：
//   aisle  縦の通路の踏み段。KIND.step と同じ（u.x は横の長さ（m）、u.y は床の前の端が 0、後ろの端が 1）
//   print  字か記号が1つの面。letters() で張る。letters() の glow を真にすると、暗い所でも光る（誘導灯）
//   lit    いつも点いている灯り。u.x が明るさ（1 が誘導灯くらい、3 が天井の灯りくらい）
//   plank  長い板の腰掛け。u.x は長さ（m）、u.y は使わない。planks() で張る
//   pane   透ける板。looks でこれを選んだ面と、小物の glass に足した面を描く（glass に足した面は、種類に何を書いても、これになる）。u.x は長さ（m）、u.y は下が 0、上が 1
export const EXTRA = { aisle: 120, print: 121, lit: 122, plank: 123, pane: 124 }

const night = 'uFlood > .5', DARK = 100, GLOW = 200
export const extras = `if (kind == ${EXTRA.aisle}) {
  c *= .86 + .3 * fbm(vec2(u.x * .7, vP.z * 1.3 + u.x * .1)); shade = ${night} ? .75 : .8; if (n.z > .5) c *= 1. + .12 * band(u.y - .06, .12); else shade *= .8;
}
else if (kind == ${EXTRA.print}) {
  float sheet = floor(u.x / 100. + .001); float ink = texture2D(uPrint, vec2((u.x - sheet * 100.) / GLYPHS, u.y)).r; bool lamp = sheet > 1.5, dark = sheet > .5 && !lamp; vec3 ground = c;
  c = mix(c, dark ? vec3(.02) : vec3(.78), ink); if (lamp) add = mix(ground * 1.8, vec3(.78, .84, .78), ink) * (${night} ? 1. : .45); else if (${night}) add = c * .12;
}
else if (kind == ${EXTRA.lit}) { add = c * u.x * (${night} ? 1. : .8); }
else if (kind == ${EXTRA.plank}) { c *= .8 + .34 * fbm(vec2(u.x * 1.1, vP.z * 3.)); if (n.z < .5) shade = .85; }
else if (kind == ${EXTRA.pane}) { float edge = band(fract(u.x / 1.5) - .5, .02) + band(u.y - .98, .04); vec3 v = normalize(uEye - vP); add = mix(uLow * .10, uBounce * .3, ${night} ? 1. : 0.) * (.4 + 2.2 * pow(1. - abs(dot(n, v)), 3.)) + vec3(.2) * edge * uSky; }`
// 椅子が床から浮いているスタジアムの、段の描き方。共通の KIND.step より、椅子の後ろの床が明るい。使うスタジアムだけが、自分の kinds に足す。
export const floating = `if (kind == ${KIND.step}) {
  c *= .8 + .3 * fbm(vec2(u.x * .7, vP.z * 1.3)); float away = smoothstep(14., 45., far);
  if (n.z > .5) { shade = mix(.62, .4, smoothstep(.1, .8, u.y)); sunny = mix(.6, .3, smoothstep(.45, .8, u.y)); } else { shade = .5; sunny = .3; }
  c = mix(c, uSunCol.r > 0. ? vec3(.075, .08, .09) : vec3(.05, .055, .06), away * (n.z > .5 ? .55 : .9)); if (uSunCol.r > 0.) shade = mix(shade, .6, away); else shade *= mix(1., .6, away);
}`

// 札に書ける字。> は走る人（誘導灯）、< は階段。
export const GLYPHS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ><-'
export const extrasHead = `uniform sampler2D uPrint; const float GLYPHS = ${GLYPHS.length}.;`
// 札。corners は、字の並び全体の四隅（見る人から見て、左下、右下、右上、左上）。colour は地の色で、字は白。dark なら黒い字、glow なら光る札。
export function letters(mesh, text, [a, b, c, e], colour, { dark = false, glow = false } = {}) {
  const at = (p, q, k) => p.map((v, i) => mix(v, q[i], k)), inset = 0.002
  for (const [i, glyph] of [...text].entries()) {
    const cell = GLYPHS.indexOf(glyph); if (cell < 0) throw Error('札に書けない字：' + glyph)
    const [k0, k1] = [i, i + 1].map(v => v / text.length), from = cell + (glow ? GLOW : dark ? DARK : 0) + inset, to = from + 1 - 2 * inset
    mesh.quad(at(a, b, k0), at(a, b, k1), at(e, c, k1), at(e, c, k0), colour, EXTRA.print, [from, 0, to, 0, to, 1, from, 1])
  }
}
// 字の絵。横1列の升に、白で描く。
export function printTexture() {
  const [w, h] = [48, 72], canvas = Object.assign(document.createElement('canvas'), { width: w * GLYPHS.length, height: h }), pen = canvas.getContext('2d', { willReadFrequently: true })
  const stroke = (wide, ...points) => { pen.lineWidth = wide; pen.beginPath(); points.forEach(([x, y], i) => pen[i ? 'lineTo' : 'moveTo'](x, y)); pen.stroke() }
  pen.fillStyle = '#000'; pen.fillRect(0, 0, canvas.width, h); pen.fillStyle = pen.strokeStyle = '#fff'; pen.lineCap = pen.lineJoin = 'round'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = '700 72px Arial, Helvetica, sans-serif'
  ;[...GLYPHS].forEach((glyph, i) => {
    const x = i * w
    if (glyph === '>') { pen.fillRect(x + 28, 10, 13, 52); pen.beginPath(); pen.arc(x + 20, 18, 4.5, 0, 7); pen.fill(); stroke(4, [x + 18, 25], [x + 15, 40], [x + 21, 50], [x + 18, 61]); stroke(4, [x + 15, 40], [x + 9, 50], [x + 4, 50]); stroke(3, [x + 10, 34], [x + 13, 28], [x + 23, 31]) }
    else if (glyph === '<') stroke(5, [x + 5, 60], [x + 5, 48], [x + 16, 48], [x + 16, 36], [x + 27, 36], [x + 27, 24], [x + 38, 24], [x + 38, 12], [x + 44, 12])
    else if (glyph === '-') stroke(7, [x + 12, h / 2], [x + 36, h / 2])
    else pen.fillText(glyph, x + w / 2, h / 2 + 5, w - 5)
  })
  const texture = new THREE.CanvasTexture(canvas); texture.anisotropy = 4
  return texture
}

// 1脚ずつに分かれない、長い腰掛け。at(u, 後ろへの長さ, 高さ) は場所を [x, y, z] で返す関数、profile は断面の折れ線 [[後ろへ, 高さ], …]。
export function planks(mesh, at, [from, to], profile, colour) {
  for (const [[s0, z0], [s1, z1]] of pairs(profile)) mesh.quad(at(from, s0, z0), at(to, s0, z0), at(to, s1, z1), at(from, s1, z1), colour, EXTRA.plank, [from, 0, to, 0, to, 1, from, 1])
}
