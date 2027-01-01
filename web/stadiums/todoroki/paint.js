import * as THREE from '../../vendor/three.used.min.js'
import { CHAIRS } from './crowd.js'
import { place } from './geometry.js'
import { K } from './kinds.js'
import { fine } from './pieces.js'
import { GLYPHS } from './rails.js'
import { benches } from './rows.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'

const night = 'uFlood > .5', gaps = ['vec3(.075, .08, .09)', 'vec3(.05, .055, .06)']
const own = `if (kind == ${K.aisle}) {
  c *= .86 + .3 * fbm(vec2(u.x * .7, vP.z * 1.3 + u.x * .1)); shade = ${night} ? .75 : .8; if (n.z > .5) c *= 1. + .12 * band(u.y - .06, .12); else shade *= .8;
}
else if (kind == ${KIND.step}) {
  c *= .8 + .3 * fbm(vec2(u.x * .7, vP.z * 1.3)); float away = smoothstep(14., 45., far);
  if (n.z > .5) { shade = mix(.62, .4, smoothstep(.1, .8, u.y)); sunny = mix(.6, .3, smoothstep(.45, .8, u.y)); } else { shade = .5; sunny = .3; }
  c = mix(c, uSunCol.r > 0. ? ${gaps[0]} : ${gaps[1]}, away * (n.z > .5 ? .55 : .9)); if (uSunCol.r > 0.) shade = mix(shade, .6, away); else shade *= mix(1., .6, away);
}
else if (kind == ${K.print}) {
  float ink = texture2D(uPrint, vec2(u.x / ${GLYPHS.length}., u.y)).r; bool lamp = c.g > 1.6 * c.r && c.g > 1.3 * c.b; vec3 ground = c; c = mix(c, vec3(.78), ink); if (lamp) add = mix(ground * 1.8, vec3(.78, .84, .78), ink) * (${night} ? 1. : .45); else if (${night}) add = c * .12;
}
else if (kind == ${K.lit}) { add = c * u.x * (${night} ? 1. : .8); }
else if (kind == ${K.board}) { c *= (.8 + .34 * fbm(vec2(u.x * 1.1, vP.z * 3. + u.y))) * (1. - .25 * smoothstep(.55, .8, noise(vec2(u.x * 6., vP.z * 40.)))); if (n.z < .5) shade = .85; }
else if (kind == ${K.pane}) { float edge = band(fract(u.x / 1.5) - .5, .02) + band(u.y - .98, .04); vec3 v = normalize(uEye - vP); add = mix(uLow * .10, uBounce * .3, ${night} ? 1. : 0.) * (.4 + 2.2 * pow(1. - abs(dot(n, v)), 3.)) + vec3(.2) * edge * uSky; }`

export const surface = { kinds: [own, ...fine.map(part => part.kinds)].filter(Boolean).join('\nelse '), team: 'uTeam', gaps }
export const head = `uniform vec3 uTeam; uniform sampler2D uPrint;\n${fine.map(part => part.head).filter(Boolean).join('\n')}`

export function printTexture() {
  const [w, h] = [48, 72], canvas = Object.assign(document.createElement('canvas'), { width: w * GLYPHS.length, height: h }), pen = canvas.getContext('2d', { willReadFrequently: true })
  const stroke = (wide, ...points) => { pen.lineWidth = wide; pen.beginPath(); points.forEach(([x, y], i) => pen[i ? 'lineTo' : 'moveTo'](x, y)); pen.stroke() }
  pen.fillStyle = '#000'; pen.fillRect(0, 0, canvas.width, h); pen.fillStyle = pen.strokeStyle = '#fff'; pen.lineCap = pen.lineJoin = 'round'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = '700 72px Arial, Helvetica, sans-serif'
  ;[...GLYPHS].forEach((glyph, i) => {
    const x = i * w
    if (glyph === '>') { pen.fillRect(x + 28, 10, 13, 52); pen.beginPath(); pen.arc(x + 20, 18, 4.5, 0, 7); pen.fill(); stroke(4, [x + 18, 25], [x + 15, 40], [x + 21, 50], [x + 18, 61]); stroke(4, [x + 15, 40], [x + 9, 50], [x + 4, 50]); stroke(3, [x + 10, 34], [x + 13, 28], [x + 23, 31]) }
    else pen.fillText(glyph, x + w / 2, h / 2 + 5, w - 5)
  })
  const texture = new THREE.CanvasTexture(canvas); texture.anisotropy = 4
  return texture
}

export const bars = {
  vertexHead: 'attribute vec3 color, info; varying vec3 vN, vC; varying vec2 vU; varying vec4 vBar; varying float vNet;',
  vertexMain: `vN = normal; vC = pow(color, vec3(2.2)); vU = info.yz; float code = floor(abs(info.x) + .5); vNet = step(info.x, -.5);
vBar = vNet > .5 ? vec4(mod(code, 1000.) / 1000., floor(code / 1000.) / 1000., 0., 0.) : vec4(mod(code, 100.) / 100., mod(floor(code / 100.), 100.) / 1000., mod(floor(code / 1e4), 100.) / 10., floor(code / 1e6) / 100.); gl_Position = place(position);`,
  fragmentHead: `varying vec3 vN, vC; varying vec2 vU; varying vec4 vBar; varying float vNet;
float cover(float x, float p, float h, float e) { float d = abs(mod(x, p) - p * .5); return mix(max(min(d + e * .5, h) - max(d - e * .5, -h), 0.) / e, 2. * h / p, smoothstep(.4, .9, e / p)); }`,
  paint: `
float e = max(length(vec2(dFdx(vU.x), dFdy(vU.x))), 1e-4), t = max(length(vec2(dFdx(vU.y), dFdy(vU.y))), 1e-4), far = distance(vP, uEye), a = cover(vU.x, vBar.x, vBar.y * .5, e);
if (vNet > .5) a = max(a, cover(vU.y, vBar.x, vBar.y * .5, t)); else if (vBar.z > .05) a = max(a, cover(vU.x + vBar.z * .5, vBar.z, vBar.w * .5, e));
if (a < .05 || far < .6) discard;
vec3 c = vC * (${night} ? mix(.55, .4, smoothstep(8., 40., far)) : uSunCol.r > 0. ? .7 : .5); vec3 lit = light(c, vP, normalize(vec3(inward(vP.xy + .01), .5)), .95); if (uFlood < .5) lit += c * (uBounce * .8 + uSky * .2);
gl_FragColor = vec4(grade(lit, vP), a);`
}

const BACK = 0, PAN = 1, TALL = 2, LIP = 3, DEEP = 4
const dimmed = ([, colour, night]) => `vec3(${[16, 8, 0].map(k => ((((night >> k) & 255) / ((colour >> k) & 255)) ** 2.2).toFixed(3))})`
const sheets = { 1: [[BACK, [0.115, 0.41], [0.2, 0.78], 1], [PAN, [-0.3, 0.39], [0.11, 0.4], 0.8]], 2: [[PAN, [-0.36, 0.39], [0.03, 0.4], 1], [LIP, [0.045, 0.28], [0.04, 0.4], 0.35]], 3: [[TALL, [0.125, 0.4], [0.208, 0.85], 1]] }
export function farChairs() {
  const mesh = new Mesher(); mesh.line = []
  const dim = (hex, k) => [16, 8, 0].reduce((out, b) => out << 8 | Math.round(255 * ((hex >> b & 255) / 255) * k ** (1 / 2.2)), 0)
  for (const { block, s, z, line, count, kinds, edge } of benches) {
    mesh.lineNow = line
    for (let i = 0, j; i < count; i = j) {
      for (j = i + 1; j < count && kinds[j] === kinds[i] && j - i < 8; j++);
      const [shape, colour] = CHAIRS[kinds[i]], [a, b] = [i, j].map(edge), at = (w, [out, high]) => { const p = place(block.deck.line, w, s + out, z + high); return [p.x, p.y, p.z] }
      for (const [code, low, top, k] of sheets[shape] ?? []) mesh.quad(at(a, low), at(b, low), at(b, top), at(a, top), dim(colour, k), kinds[i] === 'main_chair_deep' ? code + DEEP : code, [i, 0, j, 0, j, 1, i, 1])
    }
  }
  return mesh.geometry()
}
export const farChair = `
if (distance(vP, uEye) < uNear - .5) discard;
vec2 u = vI.yz; float e = max(fwidth(u.x), 1e-4), x = abs(fract(u.x) - .5), y = u.y, id = floor(vLine), far = distance(vP, uEye); bool rear = dot(inward(vP.xy + .01), uEye.xy - vP.xy) < 0.; int code = int(vI.x + .5); bool deep = code >= ${DEEP}; if (deep) code -= ${DEEP};
float sat = 0.; for (int i = 0; i < 2; i++) sat += .5 * texture2D(uTaken, vec2((mod(id, 8.) * 32. + clamp(floor(u.x + (float(i) - .5) * min(e, 1.5) * .5), 0., 31.) + .5) / 256., (floor(id / 8.) + .5) / uLines)).r;
float half2 = code == ${TALL} ? .455 * sqrt(max(1. - pow(max(y - .6, 0.) / .44, 2.6), 0.)) : code == ${BACK} ? .445 - .09 * smoothstep(.86, 1., y) : .455, a = mix(clamp((half2 - x) / e + .5, 0., 1.), half2 * 2.1, smoothstep(.2, .6, e)); if (a < .06) discard;
vec3 n = normalize(vN), c = vC; if (dot(n, uEye - vP) < 0.) n = -n; if (code == ${TALL}) { c *= rear ? .5 : 1.; if (${night}) c *= deep ? ${dimmed(CHAIRS.main_chair_deep)} : ${dimmed(CHAIRS.main_chair)}; }
c *= (.93 + .12 * hash(vec2(floor(u.x) + id * 3., 7.))) * (1. - .8 * sat);
float s = code == ${PAN} ? mix(.95, .5, y) : mix(.55, 1., smoothstep(0., .5, y)); vec3 lit = light(c, vP, normalize(n + vec3(0., 0., .35)), s) + gloss(vP, normalize(n * .4 + vec3(0., 0., 1.)), normalize(uEye - vP)) * smoothstep(.9, .98, y) * (1. - sat) * .5 * smoothstep(120., 30., far) * (code == ${PAN} ? .3 : 1.);
gl_FragColor = vec4(grade(lit, vP), a);`
