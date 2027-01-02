import { stadium } from './geometry.js'
import { light, eastFace, westFace, westBase, panels, skyline } from './rooms.js'
import { flat, mix, pairs } from '../../src/pen.js'
import { PITCH } from '../../src/field.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const { apron, east, west, truss, goals, signs, bench, horizon, tunnel } = stadium.shell.rooms
const f = value => value.toFixed(4)
const material = {
  eastScreen: 70, eastTruss: 71, eastCase: KIND.concrete, westPlinth: KIND.concrete,
  eastFoot: KIND.concrete, fieldOutside: KIND.concrete, eastBracing: KIND.steel,
  mainAds: 72, cornerAds: 72, eastRearAds: 73, westRearAds: 74, backAds: 75, eastAds: 76, westAds: 77,
  panelShell: 78, adRunner: 79, goalMats: 80, lowSigns: 81, fieldWoods: 82,
  fieldRidge: 83, horizonBelt: 84, fujiPeak: 85, summitSnow: 85, entryCover: 86, entryLining: 87
}
export const looks = Object.fromEntries(Object.entries(light).map(([name, colour]) =>
  [name, [albedo(colour, 1.05), material[name] ?? KIND.plain]]))

const [x0, x1, y0, y1] = apron.limits
const benchShadows = bench.groups.map(({ x: [a, b] }) =>
  `box(p, vec2(${f((a + b) / 2)}, ${f(bench.seatY)}), vec2(${f((b - a) / 2)}, .67))`
).reduce((a, b) => `min(${a}, ${b})`)
export const floor = {
  size: [200, 150], edge: 0.02, stripe: apron.stripe, tint: 'mix(vec3(.29, .38, .34), vec3(.65, .72, .77), smoothstep(.2, .9, uFlood))',
  paint: `
    vec2 rim = max(p - vec2(${f(x1)}, ${f(y1)}), vec2(${f(x0)}, ${f(y0)}) - p);
    float path = max(max(rim.x, rim.y), (rim.x + rim.y + ${f(apron.bevel)}) * .707);
    lawn = inside(path + (mottled(p * 4.) - .5) * .08);
    c = vec3(.188, .045, .034) * grain * (.82 + .35 * mottle) * (.93 + .14 * pore(p * 1.7));
    c *= .9 + .1 * smoothstep(.0, .15, abs(path));
    wet = .19;
    float seatShadow = ${benchShadows};
    float cover = box(p, vec2(${f(tunnel.mouth + tunnel.depth / 2)}, ${f(tunnel.centre)}), vec2(${f(tunnel.depth / 2)}, ${f(tunnel.width / 2)}));
    spread *= mix(.48, 1., smoothstep(-.32, .16, min(seatShadow, cover)));
  `
}

const summit = (horizon.peak[4][0] + horizon.peak[5][0]) / 2
const distancePaint = `
  float daylight = smoothstep(.015, .6, dot(uSky, vec3(.32, .52, .16)));
  vec3 air = mix(vec3(.17, .21, .26), vec3(.48, .53, .59), smoothstep(.38, .97, uCloud.a));
  vec3 base = vec3(.09, .13, .205);
  if (kind == 85) {
    float x = u.x - ${f(summit)}, t = u.y;
    float fan = x / max(1.1, 5.6 - t);
    float fine = 1. - smoothstep(.026, .13, fwidth(fan));
    float furrow = mottled(vec2(fan * 27., t * 1.6));
    float flank = mottled(vec2(fan * 8., t));
    float line = t - 3.09 - .2 * abs(fan) + (flank - .5) * 1.23 + (furrow - .5) * .93 * fine;
    float snow = smoothstep(-.09, .05, line);
    base = mix(vec3(.128, .19, .295), vec3(.56, .62, .71), snow);
    base *= (.73 + .41 * flank + .3 * (furrow - .5) * fine) * (1. - .09 * fan);
    base = mix(air, base, smoothstep(.23, 2.9, t) * .86 + .14);
  } else if (kind == 83) {
    base *= .87 + .25 * mottled(u * vec2(2., 3.));
    base = mix(air, base, .63 + .37 * smoothstep(.0, 1.4, u.y));
  } else {
    float cell = floor(u.x * 9.), roof = .15 + .35 * hash(vec2(cell, 6.));
    float built = 1. - smoothstep(roof - .03, roof + .03, u.y);
    vec3 city = vec3(.37, .39, .413) * (.58 + .72 * hash(vec2(cell, 18.)));
    vec3 water = vec3(.082, .164, .27) * (.86 + .22 * mottled(u * vec2(4., 25.)));
    base = mix(mix(vec3(.1, .16, .225), city, built), water, 1. - smoothstep(-.01, .05, u.y));
  }
  add = mix(vec3(.0008, .0013, .0022), mix(base, air, smoothstep(.24, 1., uCloud.a) * .66), daylight);
  c = vec3(0.);
`

export function distantView(shapes) {
  const mesh = new Mesher(), distant = new Set()
  skyline((name, points, uv) => {
    distant.add(name)
    mesh.quad(...points.map(flat), ...looks[name], uv)
  }, true, [0, 0, 0])
  return {
    shapes: { ...shapes, build(add, fine) { shapes.build((name, points, uv) => { if (!distant.has(name)) add(name, points, uv) }, fine) } },
    layers: [{
      geometry: mesh.geometry(), order: 391,
      vertexHead: 'uniform vec3 uEye; attribute vec3 info; varying vec3 vI;',
      vertexMain: 'vI = info; gl_Position = place(position + uEye);',
      paint: `vec2 u = vI.yz; int kind = int(vI.x + .5); vec3 c, add;
        ${distancePaint}
        gl_FragColor = vec4(tone(add), 1.);`
    }]
  }
}

export const kinds = `
if (kind == 70) {
  vec2 panel = vec2(u.x / ${f(east.seams[0])}, (vP.z - ${f(east.video[2])}) / ${f(east.seams[1])});
  if (vP.z < ${f(east.video[2])}) c = vec3(.47, .46, .45);
  c *= .96 + .08 * hash(floor(panel));
  c *= 1. - .38 * (band(fract(panel.x + .5) - .5, .019) + band(fract(panel.y + .5) - .5, .016));
} else if (kind == 71) {
  if (vP.z < ${f(truss.plinth[3])} && abs(n.z) < .5) c = vec3(.55, .51, .115);
} else if (kind == 72 || kind == 73 || kind == 74 || kind == 75 || kind == 76 || kind == 77) {
  float i = floor(u.x), t = mod(i, 2.);
  vec3 white = vec3(.68, .69, .67), blue = vec3(.017, .082, .34), ink = vec3(.013, .018, .03);
  vec3 red = vec3(.53, .025, .019), yellow = vec3(.83, .61, .036);
  c = white;
  if (kind == 73 && abs(i - 1.) < .5) c = ink;
  if (kind == 74 && i > 3.5) c = yellow;
  if (kind == 75) {
    float k = mod(i, 8.);
    c = k < .5 ? blue : k < 1.5 ? white : k < 2.5 ? vec3(.016, .23, .19) : k < 3.5 ? red :
        k < 4.5 ? white : k < 5.5 ? ink : k < 6.5 ? white : vec3(.84, .17, .033);
  }
  if (kind == 76 || kind == 77) {
    if (i < 2.5) c = t > .5 ? ink : white;
    else if (kind == 76) c = mix(white, blue, t);
    else c = abs(i - 9.) < 2.5 ? yellow : t < .5 ? white : blue;
  }
  float id = 8. + floor(7.99 * hash(vec2(i, 2.5)));
  vec2 dims = wordSize(id, signAspect(vP, ux, uy), vec2(.81, .58));
  float letters = signInk(u, id, dims);
  vec3 inkColour = c.r > .6 ? (mod(i, 3.) < .5 ? red : ink) : white;
  c = mix(c, inkColour, letters);
  float border = min(min(fract(u.x), 1. - fract(u.x)), min(u.y, 1. - u.y) * .26);
  c *= .65 + .35 * smoothstep(.0, .007, border);
  if ((kind == 76 || kind == 77) && i > 2.5) { add = c * (.18 + .55 * uFlood); c *= .65; }
} else if (kind == 78 || kind == 79) {
  float width = ${f(signs.legs[0] / 2)};
  c *= 1. - .35 * band((fract(u.x / width + .5) - .5) * width, .018);
  if (kind == 78) c += .018 * band(u.y - .49, .05);
} else if (kind == 80) {
  vec2 edge = min(u, 1. - u);
  c = mix(vec3(.64), c, smoothstep(.016, .029, min(edge.x, edge.y)));
  c *= .93 + .13 * mottled(vP.xy * 1.8);
} else if (kind == 81) {
  c = vP.y > 0. ? vec3(.7) : vec3(.83, .59, .035);
  c = mix(c, vec3(.47, .024, .023), signInk(u, 14., vec2(.83, .47)));
} else if (kind == 82) {
  vec2 p = vec2(u.x, vP.z);
  float leaf = mottled(p * vec2(2.7, 3.5)), clump = mottled(p * vec2(.37, .54));
  float bamboo = smoothstep(.36, .78, mottled(p * vec2(.046, .07)) + .21 * (clump - .5));
  vec3 foliage = mix(vec3(.009, .018, .014), vec3(.045, .061, .025), bamboo);
  float lit = .38 + .66 * smoothstep(.24, 1., u.y);
  lit *= .89 + .95 * (clump - .5) + .86 * (leaf - .5) + .3 * (pore(p * 7.1) - .5);
  add = foliage * max(.12, lit) * (.04 + .9 * smoothstep(.02, .59, uSky.g + .08 * uSunCol.g));
  c = foliage * .18;
} else if (kind == 83 || kind == 84 || kind == 85) {
  ${distancePaint}
} else if (kind == 86) {
  c *= .71 + .29 * abs(n.x); add = gloss(vP, n, normalize(uEye - vP)) * .09;
} else if (kind == 87) {
  shade = .6; sunny = .09;
  c *= .12 + .88 * (1. - smoothstep(${f(tunnel.mouth)}, ${f(tunnel.mouth + tunnel.depth)}, vP.x));
}`

const silver = albedo(0xc7c7c3, 1.2), iron = albedo(0x555055, 0.8), black = albedo(0x1c1c1e, 0.8)
const orange = albedo(0xd66a2d, 1.1), plastic = albedo(0xb4c0c5, 1.1)
const point = axis => (u, s, z) => flat(axis.at(u, s, z))

function clocks(mesh, axis, [offset, top, bottom, diameter]) {
  const at = point(axis), centre = axis.width - offset, r = diameter / 2
  for (const z of [top, bottom]) {
    const dial = (angle, radius, s) => at(centre - Math.sin(angle) * radius * r, s, z + Math.cos(angle) * radius * r)
    const tick = (a, b, w) => mesh.beam(a, b, w, 0xf5f5ed, KIND.plain)
    for (let i = 0; i < 60; i++) {
      const a = Math.PI * i / 30, b = Math.PI * (i + 1) / 30
      mesh.quad(at(centre, -0.021, z), dial(a, 1.02, -0.021), dial(b, 1.02, -0.021), at(centre, -0.021, z), 0x17191d)
      if (z === top || i < 45) mesh.quad(dial(a, .93, -.04), dial(a, 1, -.04), dial(b, 1, -.04), dial(b, .93, -.04), 0xf2f3ea)
      if (i % 5 === 0) tick(dial(a, .72, -.05), dial(a, .9, -.05), .077)
    }
    tick(dial(0, 0, -.07), dial(z === top ? 2.1 : 0, .76, -.07), .074)
    if (z === top) tick(dial(0, 0, -.08), dial(-.89, .53, -.08), .097)
  }
}

function frontFrame(mesh, { x: [a, b], top, chairs }) {
  const y = bench.y
  const tube = (p, q) => mesh.tube(p, q, bench.rim / 2, silver, KIND.plain, 6)
  tube([a, y, top], [b, y, top])
  for (let i = 0; i <= chairs.length; i++) {
    const x = mix(a, b, i / chairs.length)
    tube([x, y, 0], [x, y, top])
  }
}
function hood({ top }) {
  const { y, depth } = bench
  const arc = Array.from({ length: 9 }, (_, i) => {
    const a = i * Math.PI / 16
    return [y - depth * (.18 + .82 * Math.sin(a)), top * (.4 + .6 * Math.cos(a))]
  })
  return [[y, top], ...arc, [y - depth, 0]]
}

export const pieces = {
  eastDials({ mesh }) { clocks(mesh, eastFace, east.dials) },
  westDials({ mesh }) { clocks(mesh, westFace, west.dials) },
  screenTrim({ mesh }) {
    for (const [axis, x0, x1, z0, z1] of [
      [eastFace, ...east.video],
      [westFace, west.video[1], westFace.width - west.video[0], westBase + west.video[2], westBase + west.height - west.video[3]]
    ]) {
      const at = point(axis)
      for (const z of [z0, z1]) mesh.beam(at(x0, -.044, z), at(x1, -.044, z), .09, black)
      for (const x of [x0, x1]) mesh.beam(at(x, -.044, z0), at(x, -.044, z1), .09, black)
    }
  },
  westLadder({ mesh }) {
    const at = point(westFace), p = (u, t) => at(u, -.21, westBase + t)
    for (const u of [-west.ladder, 0]) mesh.beam(p(u, 0), p(u, west.height), .07, silver, KIND.steel)
    for (let i = 0; i <= 24; i++) {
      const t = west.height * i / 24
      mesh.beam(p(-west.ladder, t), p(0, t), .045, silver, KIND.steel)
      if (i % 6 === 0) mesh.beam(p(0, t), at(0, 0, westBase + t), .06, silver)
    }
  },
  teamShelters({ mesh }) { for (const group of bench.groups) if (group.chairs.length > 1) frontFrame(mesh, group) },
  refShelter({ mesh }) { for (const group of bench.groups) if (group.chairs.length === 1) frontFrame(mesh, group) },
  shelterGlass({ glass }) {
    for (const group of bench.groups) {
      const [a, b] = group.x, profile = hood(group)
      for (const [p, q] of pairs(profile)) {
        glass.quad([a, ...p], [b, ...p], [b, ...q], [a, ...q], plastic, 0, [0, p[1] / group.top, b - a, p[1] / group.top, b - a, q[1] / group.top, 0, q[1] / group.top])
        if (q[1] > 0) for (const x of [a, b]) glass.quad([x, p[0], 0], [x, q[0], 0], [x, ...q], [x, ...p], plastic)
      }
    }
  },
  shelterRibs({ mesh }) {
    for (const group of bench.groups) {
      const [a, b] = group.x, profile = hood(group)
      for (let i = 0; i < group.ribs; i++) {
        const x = mix(a, b, i / (group.ribs - 1)), end = i === 0 || i === group.ribs - 1
        for (const [p, q] of pairs(profile)) mesh.beam([x, ...p], [x, ...q], bench.rib, end ? silver : iron)
        if (end) mesh.beam([x, bench.y, .025], [x, bench.y - bench.depth, .025], .05, silver)
      }
      mesh.beam([a, ...profile.at(-2)], [b, ...profile.at(-2)], bench.rib, silver)
    }
  },
  fieldChairs({ mesh }) {
    const { seatY: y, seatZ: z, seatSize: [width, depth, thick] } = bench
    for (const group of bench.groups) for (const [l, r, top, count] of group.chairs) {
      const w = width / 2, back = y - .08, h = top - z - thick
      mesh.beam([l, y, z - .04], [r, y, z - .04], .075, silver)
      for (let i = 0; i < count; i++) {
        const x = mix(l + w, r - w, i / (count - 1))
        mesh.box([x, back + depth / 2, z + thick / 2], [w, 0, 0], [0, depth / 2, 0], [0, 0, thick / 2], orange)
        mesh.box([x, back - .027, top - h / 2], [w - .014, 0, 0], [0, .026, 0], [0, -.027, h / 2], orange)
        mesh.beam([x - w + .045, back - .055, top], [x + w - .045, back - .055, top], .037, orange)
        if (i % 3 === 0 || i === count - 1) {
          mesh.beam([x, y, 0], [x, y, z], .054, black)
          mesh.beam([x, y - .12, .02], [x, y + .32, .02], .044, iron)
        }
      }
    }
  },
  panelLegs({ mesh }) {
    for (const { axis, depth, high, led, name } of panels) {
      const at = point(axis), { width } = axis, [gap, foot] = signs.legs
      const n = led || name === 'backAds' ? Math.round(width / gap) : 2
      for (let i = 0; i < n; i++) {
        const u = width * (i + .5) / n, heel = led ? foot : name === 'cornerAds' ? .29 : .43
        const z = led ? signs.runner[2] : 0
        mesh.beam(at(u, depth, high * .92), at(u, depth, z), .046, black)
        mesh.beam(at(u, depth, high * .73), at(u, depth + heel, z), .041, iron)
        mesh.beam(at(u, depth, z + .021), at(u, depth + heel, z + .021), .042, black)
      }
    }
  },
  netStays({ mesh }) {
    for (const [x, y, h] of goals.posts) {
      mesh.tube([x, y, 0], [x, y, h], goals.diameter / 2, black)
      mesh.tube([x, y, h - .02], [x, y, h + .05], goals.diameter * .27, silver)
    }
  },
  netTies({ mesh }) {
    for (const [x, y, h] of goals.posts) {
      const end = [Math.sign(x) * (PITCH.length / 2 + PITCH.goal.depth - .1), Math.sign(y) * (PITCH.goal.width + PITCH.line) / 2, PITCH.goal.height - .12]
      mesh.beam([x, y, h + .02], end, .015, silver)
    }
  }
}
