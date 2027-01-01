import { stadium } from './geometry.js'
import { columns, facets, mix, path, point, shift } from './pen.js'
import { along, arraySpots, lampRim, lamps, plates, quarters, roof, shadow, slimPosts, spans, under } from './roof.js'
import { EXTRA } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { pairs } from '../../src/pen.js'
import { albedo } from '../../src/detail/shade.js'

const { front, lamps: lights, arrays, hung, beams, eave, cover } = roof
export const KINDS = { cream: 90, panel: 91, steel: 92, band: 93, lamp: 94, louver: 95, tiles: 96, gap: 97, array: 98, white: 99, walk: 100, under: 101, flange: 102, web: 103, foot: 104, post: 109, brace: 110 }

const steel = 0x3c3931, black = 0x1c1d1f, grey = 0x6a6f74, white = 0xe2e6e8, S = KINDS.steel, U = KINDS.under
export const looks = {
  roof_cover_side: [0xd9cda9, KINDS.cream], roof_cover_end: [0xdcd8cc, KINDS.panel], 'roof_cover_end:south': [0xdcd8cc, KINDS.panel], roof_joint_strip: [0x57544b, U], 'roof_joint_strip:gap': [0xcfd8d8, KINDS.gap],
  roof_beams: [0x524b3d, KINDS.flange], 'roof_beams:web': [0x34312a, KINDS.web], 'roof_beams:foot': [0x494638, KINDS.foot], 'roof_beams:out': [white, KINDS.white], roof_gussets: [steel, U], roof_braces: [0x5a5044, KINDS.brace], roof_eave_beam: [0x42403a, U], 'roof_eave_beam:soffit': [0x2b2a26, U],
  upwin_posts: [0x474847, KINDS.post], upwin_rails: [0x363934, KINDS.post], 'upwin_rails:sill': [0x60645b, KINDS.post], upwin_mullions: [0x3d3f3c, KINDS.post], upwin_panes: [0xa9c8d6, EXTRA.pane], upwin_louvers: [0xc4cacb, KINDS.louver], upwin_extra_bars: [0x26282a, U], upwin_joint_posts: [0x474847, KINDS.post], 'upwin_joint_posts:side': [0x52534c, KINDS.post], upwin_joint_walls: [albedo(0x565552, 0.5), KIND.concrete], upwin_joint_boxes: [black, U], upwin_hung_box: [black, U],
  outer_ring: [white, KINDS.white], outer_vees: [white, KINDS.white], outer_stubs: [white, KINDS.white], outer_struts: [white, KINDS.white],
  front_band_top: [0x4a4842, KINDS.band], front_band_low: [0x2c2e2a, U], front_arms: [0x343632, U], 'front_arms:thin': [0x3b3d39, U], front_catwalk: [0x8f8f8b, KINDS.walk], light_lamps: [0x54564f, KINDS.lamp], light_slim: [0x2f3336, S], light_ballasts: [grey, S], front_white_cases: [white, S], front_low_decks: [0x73787a, S],
  speaker_line_arrays: [black, KINDS.array], speaker_hung: [black, U], screen_north_speaker: [albedo(0x7b7a6f, 0.5), KINDS.tiles], screen_north_cap: [0x7d8688, S], screen_south_cap: [0x7d8688, S], screen_north_top: [0x8f9496, S], screen_south_top: [0x8f9496, S], screen_backs: [0x34342f, U], 'screen_backs:floor': [albedo(0x8a8478, 1), KIND.concrete]
}

const f = v => v.toFixed(3), night = 'uFlood > .5', day = 'uSunCol.r > 0.', purlins = cover.purlins.map(f)
const { glow } = roof, vec = v => `vec3(${v.map(f)})`, vec2 = v => `vec2(${v.map(f)})`
const { circles, circle, slot: [left, right, bottom, top] } = roof.screens.north
const steelGlow = () => {
  const [a, b, c] = glow.steel.at, area = of => `mix(p.x > 0. ? ${vec(of('north'))} : ${vec(of('south'))}, p.y > 0. ? ${vec(of('back'))} : ${vec(of('main'))}, cloth)`, [near, middle, back] = [0, 1, 2].map(k => area(name => glow.steel[name][k]))
  return `vec3 steelGlow(vec3 p) {
  float cloth = clothOf(p.xy, 8.), deep = bowl(p.xy); vec3 lift = vec3(1.4);
  if (uSunCol.r > 0. && uSun.z > .4) lift = p.z > ${f(front.low[2] - 0.02)} ? ${area(name => glow.edge[name])} : deep > ${f(eave.far[0] - 0.2)} && p.z < ${f(eave.high + 0.1)} ? ${area(name => glow.rear[name])} : mix(mix(${near}, ${middle}, smoothstep(${f(a)}, ${f(b)}, deep)), ${back}, smoothstep(${f(b)}, ${f(c)}, deep));
  return lift * dot(uBounce, vec3(3.33));
}`
}
const { side: sides, end: ends } = stadium.ring, long = found => { const { s, next } = spans.find(found); return f(next - s) }, [thick, deep] = cover.bar, [clipLong, clipWide] = cover.clip
const nearest = (x, list) => list.map(p => `abs(${x} - ${f(p)})`).reduce((a, b) => `min(${a}, ${b})`)
const battens = (kind, strong, rod) => `vec3 v = normalize(uEye - vP); vec2 q = abs(vP.xy - MIDDLE), px = vec2(length(vec2(ux.x, uy.x)), length(vec2(ux.y, uy.y))) * 1.2;
  float wide = q.x > (q.y + ${f(sides.offset)}) * ${f(Math.tan(sides.half_angle * Math.PI / 180))} ? ${long(s => s.end)} * (1. + u.y / ${f(ends.radius)}) : ${long(s => !s.end)} * (1. + u.y / ${f(sides.radius)}), at = fract(u.x), go = dot(v.xy, inward(vP.xy)), push = go * ${f(deep)} / max(${f(cover.fall)} * go - v.z, .05), bold = ${kind === 'side' ? `${f(clipWide)} * smoothstep(.1, -.1, abs(at - .5) * wide - ${f(clipLong / 2)})` : '0.'}, rods = 0., bars = 0.;
  vec2 rod = ${rod}, way = inward(vP.xy); float lean = clamp(rod.y * dot(v.xy, vec2(way.y, -way.x)) / max(${f(cover.fall)} * go - v.z, .05), -.5, .5);
  ${cover.rafters[kind].map(k => `rods += roofLine((at - ${f(k)}) * wide + lean * .5, rod.x + abs(lean), px.x * wide);`).join(' ')}
  ${cover.purlins.map((d, i) => `bars += roofLine(u.y - ${f(d)} - push * .5, ${f(thick)} + abs(push)${i % 2 ? ' + bold' : ''}, px.y);`).join(' ')}
  float beam = min(at, 1. - at) * wide, web = ${nearest('at', cover.rafters[kind])} * wide, rib = ${nearest('u.y', cover.purlins)};
  float press = 1. - smoothstep(${f(beams.wide * .44)}, ${f(beams.wide * 1.1)}, beam);
  float seam = max(1. - smoothstep(rod.x * .46, rod.x * .5 + .29, web), 1. - smoothstep(.04, .29, rib));
  float curve = (1. - .32 * press) * (1. - .16 * seam) * (1. - .15 * smoothstep(${f(eave.far[0] - 2)}, ${f(eave.far[0])}, u.y));
  float panel = .98 + .085 * noise(vec2(floor(u.x * ${kind === 'side' ? '3.' : '4.'}), floor((u.y - ${purlins[0]}) / 5.)));
  float night = smoothstep(.4, .88, uFlood), near = 1. - smoothstep(${f(cover.from)}, ${f(cover.to)}, u.y);
  if (night > 0.) {
    float lamps = drawn(vP.xy, .5, 5. + .28 * (u.y - ${f(cover.from)}), vec2(1., 0.));
    add += night * (vec3(.018, .02, .025) + near * vec3(.051, .05, .046) * (.25 + 2.08 * lamps));
  }
  c *= curve * panel;
  float through = 1.14 - .16 * smoothstep(.07, .2, -v.z);
  if (${day}) through *= ${kind === 'side' ? '.93' : '1. - .18 * smoothstep(.16, .58, abs(dot(v.xy, vec2(way.y, -way.x))))'};
  add *= curve * panel * mix(through, 1., night);
  vec2 strong = ${strong};
  float line = max(min(rods, 1.) * strong.x, min(bars, 1.) * strong.y);
  float edge = max(roofLine(web - rod.x * .5, .033, px.x * wide), roofLine(rib - ${f(thick * .5)}, .027, px.y));
  vec3 bar = vec3(.054, .048, .034) * (.92 + .62 * edge) * (1. - .38 * press) * (1. - .24 * min(rods * bars, 1.));
  bar *= mix(1., .37 + .1 * near, night);
  c = mix(c, bar, line); shade = mix(shade, .3, line); add = mix(add, bar * steelGlow(vP), line);`
export const kinds = `if (kind == ${KINDS.cream}) {
  float stain = fbm(vec2(u.x * 4., u.y * .3)), facing = ${day} ? smoothstep(-.15, .15, dot(uSun.xy, inward(vP.xy))) : .5, front = mix(mix(.4, 1., smoothstep(12.4, 13.7, u.y)), mix(.25, .42, smoothstep(12.4, 14.4, u.y)) + .58 * smoothstep(14.5, 16.7, u.y), facing);
  float weave = noise(vec2(u.x * 28., u.y * .7)), folds = .87 + .18 * stain + .08 * weave;
  c *= front; n = vec3(0., 0., -1.); shade = .25 * front; add = front * roofGlow(vP.xy, 1.) * (vP.y < 0. ? vec3(1.09, 1.17, 1.23) : vec3(.79, .84, .9)) * folds * (1. - mix(.14, .38, facing) * smoothstep(20., 41., u.y));
  ${battens('side', vec2(cover.strong.side), vec2(cover.rafter.side))}
}
else if (kind == ${KINDS.panel}) {
  float slat = abs(fract((u.y - ${purlins[0]}) / ${f(cover.slat)} + .5) - .5) * ${f(cover.slat)}, joint = roofLine(slat, .2, fwidth(u.y));
  n = vec3(0., 0., -1.); shade = .25; add = roofGlow(vP.xy, 0.) * (vP.x > 0. ? vec3(1.12, 1.08, 1.14) : vec3(1.04, 1., .98)) * (.9 + .18 * noise(vec2(u.x * 9., u.y))) * (1. - .4 * joint) * (1. - .3 * smoothstep(14.2, 12.6, u.y));
  ${battens('end', ...[cover.strong, cover.rafter].map(({ north, south }) => `(vP.x > 0. ? ${vec2(north)} : ${vec2(south)})`))}
}
else if (kind == ${KINDS.flange} || kind == ${KINDS.web} || kind == ${KINDS.foot}) {
  float d = ringOf(vP.xy), rim = min(u.y, 1. - u.y), end = smoothstep(.0, 1.1, min(d - ${f(cover.from)}, ${f(eave.far[0])} - d));
  float shine = band(rim - .046, .063), wear = .91 + .15 * noise(vec2(d * .48, u.y * 3.));
  float crease = smoothstep(0., .4, rim);
  float gain = kind == ${KINDS.web} ? (.61 + .6 * crease) : kind == ${KINDS.foot} ? (.74 + .43 * crease + .64 * shine) : (1.19 - .6 * crease + .23 * shine);
  c *= wear * gain * (.76 + .24 * end) * mix(vec3(1.), vec3(.33, .36, .42), smoothstep(.4, .9, uFlood));
  sunny = .1; shade = .3;
  add = c * steelGlow(vP) + uSky * vec3(.021, .019, .015) * (shine + .43 * gain);
}
else if (kind == ${KINDS.post}) {
  float z = vP.z, edge = abs(dot(n.xy, inward(vP.xy)));
  float clear = smoothstep(.0, .65, min(${f(eave.low)} - z, z - ${f(roof.windows.low)}));
  float joint = 1. - smoothstep(.06, .36, abs(z - ${f(beams.brace[3])}));
  float exposed = smoothstep(${f(roof.windows.far - roof.windows.deep)}, ${f(roof.windows.far)}, ringOf(vP.xy));
  c *= (.65 + .35 * clear) * (.77 + .23 * edge + .18 * exposed) * (1. - .28 * joint);
  c *= .96 + .07 * fbm(vec2(u.x, z) * vec2(2.4, .85));
  sunny = .1; shade = .3;
  add = c * steelGlow(vP) * mix(1., .61, smoothstep(.4, .95, uFlood)) + uSky * (.012 + .034 * exposed) * clear;
}
else if (kind == ${KINDS.brace}) {
  float down = max(0., -n.z), end = smoothstep(.0, .78, min(u.x, vP.z - ${f(beams.brace[3])}));
  c *= (.52 + .42 * end) * (.72 + .39 * down) * mix(1., .42, smoothstep(.4, .9, uFlood));
  shade = .26; sunny = .1; add = c * steelGlow(vP) + uSky * .012 * down;
}
else if (kind == ${KINDS.under}) {
  float up = max(n.z, 0.), tall = 1. - abs(n.z);
  c *= (.97 + .32 * up + .06 * tall) * (.93 + .13 * noise(vP.xy + vP.z)) * mix(1., .56, smoothstep(.4, .9, uFlood));
  sunny = .1; shade = .3; add = c * steelGlow(vP) + uSky * .009 * tall;
}
else if (kind == ${KINDS.walk}) {
  float cell = u.x * 4., id = floor(cell), v = u.y, brace = band(fract(cell) - mix(.12, .88, mod(id, 2.) > .5 ? v : 1. - v), .13), open = smoothstep(.44, .37, abs(fract(cell) - .5)) * (1. - .6 * brace), side = smoothstep(.24, .26, abs(fract(u.x) - .5));
  float streak = smoothstep(.35, .7, noise(vec2(u.x * 12., v * 5.))), gap = smoothstep(.62, .74, noise(vec2(u.x * 15. + 9., v * 6.)));
  vec3 air = skyAt(.3) * mix(.4, 1.8, streak); c *= mix(.35, .75, streak) * (1. - .4 * brace) * (1. - .7 * gap); sunny = .1; shade = .3;
  add = (c * dot(uBounce, vec3(3.)) + (1. - .85 * gap) * open * (smoothstep(.04, .1, v) * smoothstep(.36, .28, v) * air * mix(.15, .6, hash(vec2(id, 5.))) + smoothstep(.46, .56, v) * smoothstep(1.32, 1.2, v) * mix(air * .34, vec3(dot(air, vec3(.333))) * vec3(.4, .36, .32) * hash(vec2(id, 9.)), side))) * (uSunCol.r > 0. ? mix(vP.x > 0. ? 1.1 : .85, vP.y > 0. ? .92 : .4, clothOf(vP.xy, 8.)) : 1.);
}
else if (kind == ${KINDS.steel}) { sunny = .6; add = c * uSky; }
else if (kind == ${KINDS.white}) { sunny = .8; }
else if (kind == ${KINDS.band}) {
  float groove = .45 * band(u.y - .3, .12) + .3 * band(u.y - .72, .08);
  float edge = band(u.y - .21, .075) + band(u.y - .66, .05);
  c *= (1. - groove + .36 * edge) * (.9 + .17 * noise(vec2(u.x * .7, 2.)));
  sunny = .7; add = c * (uSky * 1.17 + uFlood * .13 * edge);
}
else if (kind == ${KINDS.lamp}) {
  float id = floor((u.x + .25) * .5);
  vec2 q = u - vec2(id * 2. + .5, .5);
  float r = length(q), glass = inside(r - .383), rim = band(r - .421, .047);
  float shine = inside(length(q - vec2(-.11, .12)) - .082);
  float seen = clamp(dot(n, normalize(uEye - vP)), 0., 1.);
  c *= .58 + .74 * rim;
  add = uSky * vec3(.075, .069, .061) * (.35 + .76 * rim);
  add += glass * (uSky * vec3(.12, .09, .071) * (.79 + .6 * q.y + .42 * seen) + uLow * (.29 * shine + .09 * band(r - .29, .044)));
  if (uFlood > .05) add += vec3(5., 5., 4.7) * glass * min(1., uFlood * 3.) * step(hash(vec2(id, 4.)), uLit);
}
else if (kind == ${KINDS.louver}) { c *= .62 + .5 * smoothstep(.3, .7, abs(fract(u.x / .32) - .5) * 2.); add = c * uSky * .25; }
else if (kind == ${KINDS.tiles}) {
  float grid = band(fract(u.x / .95) - .5, .026) + band(fract(u.y / .95) - .5, .026);
  vec2 gap = abs(vP.yz - ${vec2([(left + right) / 2, (bottom + top) / 2])}) - ${vec2([(right - left) / 2, (top - bottom) / 2])};
  vec2 d = vP.yz - (vP.z > ${f((circles[0][1] + circles[1][1]) / 2)} ? ${vec2(circles[0])} : ${vec2(circles[1])});
  float r = length(d) / ${f(circle / 2)}, rim = band(r - .95, .11);
  c *= (1. - .23 * min(grid, 1.)) * (1. - .18 * inside(r - 1.)) * (1. + .62 * rim + .29 * d.y * rim);
  c *= 1. + .42 * inside(r - .16) - .25 * band(r - .78, .05);
  c = mix(c, vec3(.008) * (.88 + .2 * sin(vP.y * 51.)), inside(max(gap.x, gap.y)));
}
else if (kind == ${KINDS.gap}) { n = vec3(0., 0., -1.); add = ${night} ? vec3(0.) : skyAt(.45) * (.08 + .5 * smoothstep(.35, .7, noise(vec2(u.x * 1.4, vP.x * .15)))); }
else if (kind == ${KINDS.array}) {
  float lip = band(fract(u.x / .32) - .5, .1), edge = band(min(u.y, 1. - u.y), .085);
  c *= (1. - .6 * lip) * (.72 + .53 * edge);
  add = (uSky * .016 + uBounce * .069) * (1. - lip) * (.58 + .74 * edge);
}
else if (kind == ${EXTRA.pane} && vP.z > ${f(shadow.window.z[0] - 1)} && bowl(vP.xy) > ${f(shadow.window.far - 1)}) {
  float up = smoothstep(${f(roof.windows.low)}, ${f(roof.windows.top)}, vP.z);
  float grazed = 1. - clamp(dot(n, normalize(uEye - vP)), 0., 1.);
  float edge = 1. - smoothstep(.1, .25, min(u.y, 1. - u.y));
  vec3 tint = uSunCol.r > 0. || uCloud.a < .5 ? vec3(.137, .25, .43) : vec3(.54);
  add = skyAt(.13 * up) * tint * (.87 + .15 * up - .24 * edge);
  add += (uBounce + uFlood * vec3(.08, .075, .065)) * (.07 + .15 * grazed);
  c = vec3(0.);
}`
export const head = 'uniform float uLit; float roofLine(float d, float w, float px) { px = max(px, 1e-4); return clamp(min(d + px * .5, w * .5) - max(d - px * .5, -w * .5), 0., px) / px; }\n' + steelGlow()

const lay = (pipes, points, r, colour) => { for (const [p, q] of pairs(points)) pipes.add(p, q, r, colour) }
const { rail, pipes: tubes } = front, lean = z => { const [a, b] = z < rail.knee[1] ? [rail.foot, rail.knee] : [rail.knee, rail.top]; return mix(a[0], b[0], (z - a[1]) / (b[1] - a[1])) }, pipe = 0xc3c7c8
const [first] = columns, lap = spans.at(-1).next - first, framed = s => s > arrays.frame[0] - lap * Math.round((arrays.frame[0] - s) / lap) && s < arrays.frame[1] - lap * Math.round((arrays.frame[1] - s) / lap)
const [f0, f1] = arrays.frame, railRuns = [[f1 - lap, f0]]

export const pieces = {
  front_pipes({ mesh }) { for (const [far, z] of tubes) lay(mesh.pipes, path(first, first + lap, far, z), front.pipe, 0xaaaba6) },
  front_railing({ mesh }) {
    for (const span of spans) for (const k of quarters) { const s = along(span, k); if (!framed(s)) lay(mesh.pipes, [rail.foot, rail.knee, rail.top].map(q => point(s, ...q)), rail.post, pipe) }
    for (const [from, to] of railRuns) for (const z of rail.bars) lay(mesh.pipes, path(from, to, lean(z), z), rail.thick, pipe)
    for (const { s, next, end } of spans) if (end) lay(mesh.pipes, path(s, next, lean(rail.ends), rail.ends), rail.thick * 0.8, pipe)
  },
  light_poles({ mesh }) {
    for (const [s] of stadium.lamps.posts) mesh.pipes.add(point(s, ...lights.foot), point(s, ...lights.top), 0.065, pipe, { round: [0, 1] })
    for (const s of slimPosts) mesh.pipes.add(point(s, ...lights.foot), point(s, mix(lights.foot[0], lights.top[0], 0.68), mix(lights.foot[1], lights.top[1], 0.68)), 0.04, 0x6b7072, { round: [0, 1] })
  },
  light_lamp_bodies({ mesh }) {
    const [, , deep] = lights.size, colour = 0x4e4e4b
    for (const lamp of lamps) {
      const rim = lampRim(lamp), rear = lampRim(lamp, 0.62, deep); rim.forEach((p, i) => { const j = (i + 1) % rim.length; mesh.quad(p, rim[j], rear[j], rear[i], colour, S) })
      for (const face of plates) mesh.quad(...face.map(i => rear[i]), colour, S)
    }
  },
  roof_brace_rods({ mesh }) {
    const [from, to, z, aside] = beams.rod; for (const { s } of spans) mesh.pipes.add(point(s, from, under(from) - beams.deep), point(shift(s, (Math.sin(s / lap * 2 * Math.PI) > 0 ? -1 : 1) * aside, to), to, z), 0.045, 0x2b2a26)
  },
  speaker_line_frame({ mesh }) {
    const line = (points, r = 0.05) => lay(mesh.pipes, points, r, 0x9aa3a8), high = arrays.bar, slope = z => lean(z)
    for (const s of arrays.posts) { line([point(s, 9.4, 34), point(s, slope(high), high)]); line([point(s, 9.4, 34), point(s, 10, high)]) }
    for (const far of [slope(high), 10]) line(path(f0, f1, far, high)); for (const s of arrays.posts) line([point(s, slope(high), high), point(s, 10, high)], 0.035)
    for (const s of arraySpots) { const [a, b] = [s - 1.05, s + 1.05], top = arrays.crown; for (const far of [7.7, 9.6]) { line(path(a, b, far, top)); for (const e of [a, b]) line([point(e, far > 9 ? 9.4 : 8.3, 34), point(e, far, top)]) } for (const e of [a, b]) line([point(e, 7.7, top), point(e, 9.6, top)]) }
  },
  speaker_hung_rods({ mesh }) { for (const s of hung.at) for (const [[far, , , high], m] of [[hung.long, 0], [hung.short, hung.beside]]) for (const e of [-0.25, 0.25]) mesh.pipes.add(point(shift(s, m + e, far), far, high), point(shift(s, m + e, far), far, 33.1), 0.03, 0x55595c) }
}

export function outline(add) {
  const spot = p => ({ x: p[0], y: p[1], z: p[2] }), sheet = (name, from, to, [a, low], [b, high]) => { for (const [p, q] of pairs(facets(from, to))) add(name, [point(p, a, low), point(q, a, low), point(q, b, high), point(p, b, high)].map(spot)) }
  sheet('front_railing', f1 - lap, f0, rail.foot, rail.top); sheet('speaker_line_frame', f0, f1, rail.foot, [lean(arrays.bar), arrays.bar])
  for (const s of arraySpots) sheet('speaker_line_frame', s - 1.05, s + 1.05, [8.3, 34], [7.7, arrays.crown])
}
