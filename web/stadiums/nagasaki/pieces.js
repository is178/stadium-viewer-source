import { shapes } from './build.js'
import { EXTRA, GLYPHS } from '../../src/detail/extras.js'
import { collect } from '../../src/detail/pieces.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const kinds = {
  perimeter: KIND.board, panelBack: KIND.boardBack, dugout: KIND.steel,
  bowlSteps: EXTRA.aisle, bowlTread: KIND.step, bowlRiser: KIND.step, bowlRear: KIND.concrete, bowlWall: KIND.concrete,
  hotelRibbon: 70, ribbon: 70, hotelGlass: 71, hotelWindow: 71, hotelDoor: 71, pressWindow: 73, cityHills: 74, cityRidge: 74, terraceBand: 72,
  rail: KIND.steel, roofChord: KIND.steel, roofWeb: KIND.steel, roofUpper: KIND.steel, roofV: KIND.steel,
  canopyTop: EXTRA.pane, roofLamp: 90
}
const ribbon = [...'PEACE STADIUM '].map((letter, i) => `digit < ${i + 1}. ? ${GLYPHS.indexOf(letter)}. : `).join('') + '-1.'
const finishes = `if (kind == 70) {
  float k = abs(n.y) > .5 ? -vP.x * sign(vP.y) : vP.y * sign(vP.x);
  float part = mod(k, 19.), a = part * (14. / 19.);
  vec3 blue = mix(vec3(.003, .058, .26), vec3(.005, .31, .78), smoothstep(.1, .75, fract(k / 19.)));
  float digit = floor(a), code = ${ribbon};
  float h = (u.y - .5) * 1.45 + .5;
  float ink = step(0., code) * texture2D(uPrint, vec2((code + fract(a)) / GLYPHS, clamp(h, 0., 1.))).r * step(0., h) * step(h, 1.);
  c = mix(blue, vec3(.95), ink * .87);
  add = c * (uFlood > .5 ? .78 : .25);
}
else if (kind == 71 || kind == 73) {
  vec2 cell = kind == 73 ? vec2(vP.x / 2.5, step(22.5, vP.z)) : vec2(vP.x * .28, vP.z * .24);
  float room = hash(floor(cell));
  vec3 reflected = reflect(normalize(vP - uEye), n);
  float sky = smoothstep(-.04, .32, reflected.z);
  c *= .29 + .18 * room;
  add = mix(uLow, uTop, sky) * (.029 + .095 * sky);
  if (uFlood > .55 && room > .49) add += vec3(.51, .29, .12) * room;
}
else if (kind == 72) {
  c *= .65;
  add = vec3(.48) * band(mod(u.x, 3.1) - 1.55, .48) * band(u.y - .5, .14);
}
else if (kind == 74) { c *= mix(1., .055, smoothstep(.4, 1.4, uFlood)); }
else if (kind == 90) { add = vec3(.93, .97, 1.) * smoothstep(.1, .8, uFlood) * uFlood * 2.4; }`
const looks = Object.fromEntries(Object.entries(shapes.light).map(([key, colour]) => [key, [albedo(colour, 0.89), kinds[key] ?? KIND.plain]]))

// ベンチ前の破線は芝に描く印なので、視線を遮る面から分ける。
function technical({ mesh }) {
  const z = 0.008, colour = albedo(0xe6e8e1, 0.89)
  const dash = (a, b, c, d) => mesh.quad([a, b, z], [c, b, z], [c, d, z], [a, d, z], colour)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 14; i++) dash(s * (3 + i), -35.1, s * (3.5 + i), -35.04)
    for (const x of [3 * s, 17 * s]) for (let i = 0; i < 4; i++) dash(x, -35.1 - i, x + 0.06, -35.6 - i)
  }
}

export const pieces = collect({ shell: { looks, kinds: finishes }, field: { pieces: { technical } } })
