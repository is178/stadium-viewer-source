import * as THREE from '../../vendor/three.used.min.js'
import { ring, stadium } from './geometry.js'
import { CLOTHS, TONES } from './crowd.js'
import { KINDS } from './kinds.js'
import { benches } from './rows.js'
import { Mesher } from '../../src/detail/mesh.js'

const f = x => x.toFixed(3), { ground: floor } = stadium, night = 'uFlood > .5', STEP = f(stadium.roof.step)
const CELLS = 12

const kinds = `if (kind == ${KINDS.aisle}) {
  c *= .86 + .3 * fbm(vec2(u.x * .7, vP.z * 1.3 + u.x * .1)); shade = uFlood > .5 ? .75 : .8; if (n.z > .5) c *= 1. + .12 * band(u.y - .06, .12); else shade *= .8;
}
else if (kind == ${KINDS.wall} || kind == ${KINDS.hung} && (uBanner < .5 || vP.z > 8. || dot(n.xy, inward(vP.xy)) < .7 || visitor(vP) && vP.z > 3.)) {
  c *= (.9 + .22 * fbm(vec2(u.x * .5, vP.z * .8))) * (1. - .3 * band(fract(u.x / 2.4) - .5, .012));
}
else if (kind == ${KINDS.hung}) {
  bool low = vP.z < 3., back = vP.y > .71 * abs(vP.x), away = visitor(vP); vec3 team = away ? uAway : uTeam; c = team;
  if (low == !back) {
    float L = low ? 12.6 : 5.4, g = floor(u.x / L), r = hash(vec2(g, 7.)), q = hash(vec2(g, 8.)), t = u.x - (g + .5) * L, high = low ? 1.7 : 1.77; if (low && r < .45) { L *= .5; g = floor(u.x / L); q = hash(vec2(g, 8.)); t = u.x - (g + .5) * L; }
    float id = L < 7. ? floor(q * 1.99) + 4. * step(.5, fract(q * 7.)) : floor(q * 7.99), pickC = hash(vec2(g, 5.)), pickI = hash(vec2(g, 6.)); if (id == 5.) id = 6.; vec2 k = 1. / vec2(min(L - .5, WIDE[int(id)] * high * .58), .58);
    c = pickC < .55 ? team : pickC < .74 ? vec3(.012) : vec3(.7); vec3 ink = pickC < .55 ? vec3(.75) : pickC < .74 ? pickI < .5 ? team * 1.1 : vec3(.75) : pickI < .6 ? team : vec3(.012);
    c = mix(mix(c, ink, word((vec2(t, u.y - .5)) * k + .5, id, ux * k, uy * k)), vec3(.03), band(abs(t) - L * .5, .08));
  }
  else if (low) {
    float g = floor(u.x / 3.4), t = mod(u.x, 3.4) - 1.7, r = hash(vec2(g, 2.)), id = 8. + floor(7.99 * hash(vec2(g, 4.))); vec2 k = 1. / vec2(1.9, .16);
    float plate = step(abs(t), 1.2) * step(abs(u.y - .7), .22) * step(hash(vec2(floor(g / 5.), 1.)), .75); vec3 a = r < .62 ? vec3(.7) : r < .78 ? vec3(.66, .5, .02) : r < .9 ? vec3(.03, .035, .05) : vec3(.03, .3, .14);
    c = mix(c, mix(a, r < .78 ? vec3(.03, .05, .2) : vec3(.7), word(vec2(t, u.y - .7) * k + .5, id, ux * k, uy * k)), plate);
  }
  c *= .88 + .2 * noise(vec2(u.x * 1.7, 3.)) - .1 * smoothstep(.85, 1., abs(u.y * 2. - 1.));
}
else if (kind == ${KINDS.boardRear}) {
  float part = floor(u.x / 10. + .001), t = u.x - part * 10., mark = part < .5 ? .7 * band(min(t, 1. - t), .025) + .9 * step(.88, u.y) : part < 1.5 ? .6 * inside(max(abs(t - .5) - .05, abs(u.y - .5) - .06)) : part < 2.5 ? .45 * smoothstep(.75, 1., u.y) : 0.;
  sunny = min(1., max(dot(n, uSun), 0.) * 1.5); n = normalize(vec3(n.xy, n.z + .6)); c *= (uSunCol.r > 0. ? vec3(1.05, .95, .72) : vec3(${night} ? .3 : .7)) * (1. - min(mark, .9));
}
else if (kind == ${KINDS.roofBand}) { if (${night}) c *= .35; c *= 1. - .22 * band(fract(u.x / 1.13) - .5, .05) - .05 * step(.66, fract(u.x / 3.39)); sunny = .9; }
else if (kind == ${KINDS.roofPlate}) { c *= (1. - .3 * band(fract(u.x / ${STEP}) - .5, .012)) * (.94 + .12 * noise(vec2(u.x * .4, u.y))); }
else if (kind == ${KINDS.roofBox}) {
  float thin = band(fract(u.x / 1.127) - .5, .075), thick = band(fract(u.x / ${STEP}) - .5, .06), rail = band(u.y - .96, .08) + band(u.y - .04, .08); c = mix(c * .3, c * 2.1, min(1., max(max(thin * .7, thick), rail)));
}
else if (kind == ${KINDS.roofScreen}) {
  float thin = band(fract(u.x / 1.127) - .5, .06), thick = band(fract(u.x / ${STEP}) - .5, .05), tube = band(abs(fract(u.x / (2. * ${STEP})) - .5) * 2.4 - .1 - u.y, .16); c = mix(c * (.55 + .6 * tube), c * 1.7, min(1., max(thin * .6, thick)));
}
else if (kind == ${KINDS.girder}) {
  if (${night}) under = lampside(vP); float close = smoothstep(150., 60., far), lines = max(band(fract(u.x / 1.127) - .5, .06), band(fract(u.y * 4.) - .5, .09)); c *= mix(.75, .5 + 1.9 * lines, close) * (.8 + .4 * band(abs(fract(u.x / (2. * ${STEP})) - .5) * 2. - u.y, .14));
}
else if (kind == ${KINDS.membrane}) {
  if (${night}) { c*=vec3(.974,.952,1.003);under=lampside(vP); } float x = u.x / ${STEP}, beam = band(fract(x) - .5, .035), fold = abs(fract(x * .5 + .25) - .5) * 4. - 1., soft = 1. - .5 * smoothstep(40., 140., far);
  n = vec3(0., 0., -1.); vec3 lit = uSunCol.r > 0. ? vec3(.21, .195, .145) : uFlood > .5 ? vec3(0.) : uSky * vec3(.37, .345, .235) * (dusky() ? .8 : .7); add = lit * (1. + .1 * fold * soft) * (.95 + .1 * fbm(vP.xy * .12)) * (1. - .9 * beam); c *= 1. - .8 * beam; if (uSunCol.r > 0.) shade = .5;
}
else if (kind == ${KINDS.hood}) { n = vec3(0., 0., -1.); c *= .8 + .4 * band(fract(u.x / .3) - .5, .5) * smoothstep(80., 30., far); }
else if (kind == ${KINDS.roofSteel}) { sunny = .6; c *= mix(1.25, .7, smoothstep(-.5, .7, n.z)); if (${night}) { add=c*vec3(.675,.697,.742);under=lampside(vP); } }
else if (kind == ${KINDS.roofTop}) { c *= 1. - .15 * band(fract(u.x / 1.13) - .5, .06); }
else if (kind == ${KINDS.tower}) { sunny = .8; }
else if (kind == ${KINDS.lamp}) { float round2 = smoothstep(.5, .44, length(u - .5)); c = mix(vec3(.05), c, round2); if (uFlood > .05) add = vec3(5., 5., 4.7) * round2 * min(1., uFlood * 3.); }
else if (kind == ${KINDS.ribbon}) {
  float g = floor(u.x / 17.1), r = hash(vec2(g, 3.)), q = hash(vec2(g, 9.)), id = 8. + floor(7.99 * hash(vec2(g, 4.))); vec2 k = 1. / vec2(min(5., WIDE[int(id)] * .55), .56);
  vec3 a = r < .58 ? vec3(.8) : r < .7 ? vec3(.72, .66, .1) : r < .79 ? vec3(.02, .16, .62) : r < .88 ? uTeam : r < .95 ? vec3(.14, .6, .28) : vec3(.015), ink = r < .58 ? q < .4 ? vec3(.03, .035, .06) : q < .65 ? vec3(.5, .03, .06) : q < .85 ? vec3(.03, .14, .5) : vec3(.05, .35, .15) : r < .7 ? vec3(.04) : vec3(.8);
  a = mix(a, ink, .9 * word((vec2(mod(u.x, 5.7) - 2.85, u.y - .5)) * k + .5, id, ux * k, uy * k)); c = vec3(.012, .014, .024); if (uBanner > .5) add = a * (${night} ? .95 : 1.1);
}
else if (kind == ${KINDS.soffit}) {
  float h = hood(vP); n = vec3(0., 0., -1.); c *= (.85 + .25 * fbm(vP.xy * .3)) * (1. - .35 * band(fract(u.x / 3.6 + h * .12) - .5, .012)) * (1. - .55 * band(h - .35, .5));
}
else if (kind == ${KINDS.gateBand}) { if (uBanner > .5 && !visitor(vP)) c = uTeam; c *= (.94 + .1 * fbm(vec2(u.x * .8, vP.z * 2.))) * (1. - .3 * band(u.y - .24, .03)); if (${night}) add = c * .12; }
else if (kind == ${KINDS.gateSide}) { c *= .88 + .24 * fbm(vec2(u.x * .6, vP.z)); }
else if (kind == ${KINDS.mouth}) { float lamp = uIndoor * (${night} || dusky() ? .5 : .12); add = c * vec3(1., .94, .7) * lamp * (.5 + .8 * smoothstep(0., 1., u.y)); c *= .45; }
else if (kind == ${KINDS.window}) {
  float bar = max(band(fract(u.x / 1.6) - .5, .035), band(u.y - .03, .05) + band(u.y - .97, .05)), room = hash(vec2(floor(u.x / 4.8), 3.));
  add = (uFlood > .1 ? vec3(.5, .4, .24) * (.15 + .85 * room) * (.4 + .6 * u.y) * min(1., uFlood) * .7 : uLow * .05 + vec3(.03, .035, .03) * noise(vec2(u.x * .7, u.y * 3.))) * (1. - bar); c = mix(c * .5, vec3(.32, .33, .32), bar);
}
else if (kind == ${KINDS.frosted}) { if (${night}) add = c * .3; }
else if (kind == ${KINDS.land}) { float fine2 = 1. / (1. + far * .03); c *= (.88 + .24 * fbm(vP.xy * .16)) * (1. + (noise(vP.xy * 9.) - .5) * .4 * fine2 + (noise(vP.xy * 31.) - .5) * .4 * fine2 * fine2); }
else if (kind == ${KINDS.far}) { c *= .8 + .4 * fbm(vP.xy * .02); }
else if (kind == ${KINDS.woods}) { float leaf = fbm(vec2(u.x * .35, vP.z * .5)); c *= (.55 + .9 * leaf) * mix(.55, 1.1, u.y); n = normalize(vec3(-normalize(vP.xy) * .5, .8)); }
else if (kind == ${KINDS.lit}) { add = c * u.x * (${night} ? 1. : .8) * uIndoor; }
else if (kind == ${KINDS.desk}) { c *= 1. - .5 * band(fract(u.x / 2.) - .5, .02) - .4 * band(u.y - .03, .06); }
else if (kind == ${KINDS.pennant}) { if (u.x > 1.5) c = uAway; else if (u.x > .5) c = uTeam; add = c * (uBounce * .3 + uSky * .06); }
else if (kind == ${KINDS.print}) {
  float ink = texture2D(uPrint, vec2(u.x / ${f(CELLS)}, u.y)).r; bool exit = u.x > 10. && u.x < 11.; c = mix(vec3(.8), c, ink); if (exit) add = mix(vec3(.75, .8, .74), vec3(.01, .34, .13), ink) * (${night} ? 1. : .45); else if (${night}) add = c * .25;
}`

export function signTexture() {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d', { willReadFrequently: true }), [w, h] = [64, 96], stroke = (wide, ...points) => { pen.lineWidth = wide; pen.beginPath(); points.forEach(([x, y], i) => pen[i ? 'lineTo' : 'moveTo'](x, y)); pen.stroke() }, dot = (x, y, r) => { pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill() }
  canvas.width = w * CELLS; canvas.height = h; pen.fillStyle = '#000'; pen.fillRect(0, 0, canvas.width, h); pen.fillStyle = pen.strokeStyle = '#fff'; pen.lineCap = pen.lineJoin = 'round'
  pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = '700 98px Arial, Helvetica, sans-serif'; for (let i = 0; i < 10; i++) pen.fillText(i, (i + 0.5) * w, h / 2 + 6, w - 8)
  const x = 10 * w; pen.fillRect(x + 36, 14, 18, 70); dot(x + 26, 24, 6); stroke(5, [x + 24, 34], [x + 20, 54], [x + 28, 66], [x + 24, 82]); stroke(5, [x + 20, 54], [x + 12, 66], [x + 6, 66]); stroke(4, [x + 14, 46], [x + 18, 38], [x + 30, 42])
  for (let i = 0; i < 3; i++) pen.fillRect(11 * w + 4 + i * 20, 22, 16, 52)
  const texture = new THREE.CanvasTexture(canvas); texture.anisotropy = 4
  return texture
}

export const surface = { kinds, team: 'uTeam', gaps: ['vec3(.075, .08, .09)', 'vec3(.05, .055, .06)'] }

export function farChairs() {
  const mesh = new Mesher(); mesh.line = []
  for (const { s, z, line, count, kinds: list, edge } of benches) {
    mesh.lineNow = line
    for (let i = 0, j; i < count; i = j) {
      for (j = i + 1; j < count && list[j] === list[i] && j - i < 8; j++);
      const padded = list[i] === 'padded', [[y0, z0], [y1, z1]] = padded ? [[0.02, 0.33], [0.2, 1]] : [[0.02, 0.35], [0.195, 0.825]], at = (b, y, h) => { const p = ring(b, s + y); return [p.x, p.y, z + h] }, [p, q] = [i, j].map(edge)
      mesh.quad(at(p, y0, z0), at(q, y0, z0), at(q, y1, z1), at(p, y1, z1), TONES[list[i]], padded ? 1 : 0, [i, 0, j, 0, j, 1, i, 1])
    }
  }
  return mesh.geometry()
}
export const farChair = `
vec2 u = vI.yz; float e = max(fwidth(u.x), 1e-4), x = abs(fract(u.x) - .5), y = u.y, id = floor(vLine), far = distance(vP, uEye); bool rear = dot(inward(vP.xy), uEye.xy - vP.xy) < 0., cloth = vI.x > .5;
if (far < uNear - .5) discard;
float sat = 0.; for (int i = 0; i < 2; i++) sat += .5 * texture2D(uTaken, vec2((mod(id, 8.) * 32. + clamp(floor(u.x + (float(i) - .5) * min(e, 1.5) * .5), 0., 31.) + .5) / 256., (floor(id / 8.) + .5) / uLines)).r;
float half2 = mix(.4, .43, y) - .05 * smoothstep(.93, 1., y), a = mix(clamp((half2 - x) / e + .5, 0., 1.), half2 * 2.1, smoothstep(.2, .6, e)); a = max(a, .8 * step(.45, x) * step(y, .55)); if (a < .06) discard;
vec3 n = normalize(vN), c = vC; if (dot(n, uEye - vP) < 0.) n = -n; float close = smoothstep(70., 30., far);
if (cloth) c = !rear && y > .5 && x < .4 && y < .96 ? c : vec3(${CLOTHS.frame});
c *= (.93 + .12 * hash(vec2(floor(u.x) + id * 3., 7.))) * (1. - .8 * sat) * (1. - .3 * close * band(y - .86, .05) * (rear ? 0. : 1.));
float s = mix(.6, 1., smoothstep(0., .5, y)); vec3 lit = light(c, vP, normalize(n + vec3(0., 0., .35)), s) + gloss(vP, normalize(n * .4 + vec3(0., 0., 1.)), normalize(uEye - vP)) * smoothstep(.93, .98, y) * (1. - sat) * .6 * smoothstep(120., 30., far);
gl_FragColor = vec4(grade(lit, vP), a);`

export const bars = `
float u = vI.y, v = vI.z, e = max(fwidth(u), 1e-4), far = distance(vP, uEye); vec4 k = vI.x < .5 ? vec4(.235, .0125, .94, .026) : vI.x < 1.5 ? vec4(.3, .012, 9e3, .001) : vec4(.18, .011, 1.8, .025);
float a = max(cover(u, k.x, k.y, e), cover(u, k.z, k.w, e)); if (vI.x < .5 && v < .06) a = cover(u, k.z, k.w, e); if (a < .05 || far < .6) discard;
vec3 c = vC * (${night} ? mix(.55, .34, smoothstep(8., 40., far)) : uSunCol.r > 0. ? .6 : .34); vec3 lit = light(c, vP, normalize(vec3(inward(vP.xy), .5)), .95); if (uFlood < .5) lit += c * (uBounce * 1.1 + uSky * .22);
gl_FragColor = vec4(grade(lit, vP), a);`
export const barsHead = `varying vec3 vN, vC, vI; varying float vLine;
float cover(float x, float p, float h, float e) { float d = abs(mod(x, p) - p * .5); return mix(max(min(d + e * .5, h) - max(d - e * .5, -h), 0.) / e, 2. * h / p, smoothstep(.4, .9, e / p)); }`

const [halfLength, halfWidth, bend] = floor.grass
export const ground = {
  size: [2 * halfLength + 1, 2 * halfWidth + 1], edge: 0,
  paint: `vec2 k = q - vec2(${f(halfLength - bend)}, ${f(halfWidth - bend)}); float off = length(max(k, 0.)) + min(max(k.x, k.y), 0.) - ${f(bend)}; if (off > 0.) discard; lawn = 1.;`,
  tint: 'uSunCol.r > 0. ? vec3(.95, 1., .5) : vec3(1., 1., uFlood < .15 ? .75 : 1.)'
}
