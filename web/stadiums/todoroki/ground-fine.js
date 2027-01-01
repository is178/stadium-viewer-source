import { stadium } from './geometry.js'
import { goalBoards } from './ground.js'
import { K } from './kinds.js'
import { foldingChair, GLYPHS } from './rails.js'
import { hash } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'

const { track, lawn, mats, numbers, finish_x: finish, pits, runways, strips, boards, benches, net_poles: poles, speakers, carpet, technical_area: area, sector, javelin, covers, folding_chairs: folding } = stadium.shell.ground
const LED = 110, PLATE = 111, f = x => x.toFixed(4), ink = (hex, sun = 1.9) => { const c = albedo(hex, sun); return `vec3(${[16, 8, 0].map(k => (((c >> k & 255) / 255) ** 2.2).toFixed(4))})` }
export const looks = { boardback: [0x0c1016, LED], boardmain: [0x0c1016, LED], boardled: [0x0c1016, LED], boardgoal: [0x0c1016, PLATE], boardgoal2: [0x0c1016, PLATE] }

export const pieces = {
  bench({ mesh, glass }) {
    const blue = albedo(0x3f7cc0), shell = 0x9fb6d2, navy = albedo(0x263c66), pad = albedo(0x93cbf4), steps = 6
    const { depth, top, floor, front_y: front, items } = benches, arc = k => [depth * Math.sin(k * Math.PI / 2), floor + 0.35 + (top - floor - 0.35) * Math.cos(k * Math.PI / 2)], block = (x, y, [z0, z1], wide, deep, colour) => mesh.box([x, y, floor + (z0 + z1) / 2], [wide / 2, 0, 0], [0, deep / 2, 0], [0, 0, (z1 - z0) / 2], colour)
    for (const { x: [x0, x1], bays, seats } of items) {
      const at = (x, [back, z]) => [x, front - back, z], uv = [x0, 0, x1, 0, x1, 1, x0, 1]
      for (let i = 0; i <= bays; i++) {
        const x = x0 + (x1 - x0) * i / bays, stout = i % 4 === 0
        for (let k = 0; k < steps; k++) mesh.beam(at(x, arc(k / steps)), at(x, arc((k + 1) / steps)), stout ? 0.06 : 0.035, blue)
        if (stout) { mesh.beam([x, front, floor], [x, front, top], 0.07, blue); mesh.beam([x, front, floor], [x, front - depth, floor], 0.06, blue); glass.quad([x, front, floor], [x, front, top], at(x, arc(0.5)), [x, front - depth, floor + 0.35], shell, K.pane, [0, 0, 0, 1, 1, 1, 1, 0]) }
      }
      for (let k = 0; k < steps; k++) glass.quad(at(x0, arc(k / steps)), at(x1, arc(k / steps)), at(x1, arc((k + 1) / steps)), at(x0, arc((k + 1) / steps)), shell, K.pane, uv)
      mesh.beam([x0, front, top], [x1, front, top], 0.06, blue, 0, 0.13)
      for (const [back, z, tall] of [[depth, floor + 0.35, 0.05], [0, floor, 0.08], [depth, floor, 0.1]]) mesh.beam([x0, front - back, z], [x1, front - back, z], 0.06, blue, 0, tall)
      for (let i = 0; i < seats; i++) {
        const x = x0 + (x1 - x0) * (i + 0.5) / seats, y = front - depth * 0.5, face = (z0, z1, wide, colour, deep) => mesh.quad([x - wide / 2, y - deep, floor + z0], [x + wide / 2, y - deep, floor + z0], [x + wide / 2, y - deep, floor + z1], [x - wide / 2, y - deep, floor + z1], colour)
        block(x, y, [0, 0.3], 0.3, 0.34, blue); block(x, y, [0.3, 0.42], 0.5, 0.5, navy); block(x, y - 0.27, [0.36, 0.95], 0.5, 0.13, navy); block(x, y - 0.29, [0.95, 1.2], 0.32, 0.1, navy)
        mesh.quad([x - 0.14, y - 0.19, floor + 0.425], [x + 0.14, y - 0.19, floor + 0.425], [x + 0.14, y + 0.24, floor + 0.425], [x - 0.14, y + 0.24, floor + 0.425], pad); face(0.44, 0.93, 0.28, pad, 0.2); face(1.04, 1.18, 0.24, pad, 0.235)
      }
    }
  },
  boardgoal_legs({ mesh }) { const { wide, top } = boards.goal; for (const s of [-1, 1]) goalBoards((name, id, y, foot, head) => { if (name === 'boardgoal2') for (const k of [0.04, 0.5, 0.96]) { const at = y + wide * k; mesh.beam([s * head, at, top], [s * (head + 0.45), at, 0], 0.04, 0xb4b9bc, 0); mesh.beam([s * (head + 0.45), at, 0.02], [s * foot, at, 0.02], 0.04, 0xb4b9bc, 0) } }) },
  led_strut({ mesh }) { ledRuns(({ at, from, to }) => { for (let w = from + 0.5; w < to; w += 1.92) { mesh.beam(at(w, 0.13, 0.62), at(w - 0.12, 0.62, 0.03), 0.028, 0x101216); mesh.beam(at(w - 0.12, 0.7, 0.02), at(w - 0.1, 0.13, 0.02), 0.04, 0x101216) } }) },
  led_cable({ mesh }) { ledRuns(({ at, from, to }) => { const n = Math.ceil((to - from) / 0.6), way = i => at(from + (to - from) * i / n, 0.34 + 0.3 * hash(i >> 1, from | 0, 5) + 0.1 * (i % 2), 0.02); for (let i = 0; i < n; i++) mesh.beam(way(i), way(i + 1), 0.035, 0x14171c) }) },
  goalnetpole({ mesh }) { for (const s of [-1, 1]) for (const e of [-1, 1]) mesh.beam([s * poles.x, e * poles.y, 0], [s * poles.x, e * poles.y, poles.top], poles.width, 0x1c1c1c) },
  pitch_chair({ mesh }) { for (const x of folding.x) foldingChair(mesh, (dx, back, z) => [x + dx, folding.y - back, z], 0x17191b, 0x4a4f52) },
  tvcamera({ mesh }) {
    const [x, y] = folding.camera, black = 0x15171a, top = [x, y, 1.35]
    for (const a of [0.4, 2.5, 4.6]) mesh.beam(top, [x + 0.55 * Math.cos(a), y + 0.55 * Math.sin(a), 0], 0.05, black); mesh.box([x, y, 1.55], [0.3, 0, 0], [0, 0.14, 0], [0, 0, 0.17], black); mesh.box([x - 0.42, y, 1.57], [0.16, 0, 0], [0, 0.09, 0], [0, 0, 0.1], 0x3a3d42)
  },
  speaker({ mesh }) { const [w, d, h] = speakers.size; for (const [x, y] of speakers.at) mesh.box([x, y, h / 2], [w / 2, 0, 0], [0, d / 2, 0], [0, 0, h / 2], 0x141414) }
}

function ledRuns(draw) {
  const { back, main, led } = boards
  for (const [from, to] of [[back.x[0], back.gap[0]], [back.gap[1], back.x[1]]]) draw({ from, to, at: (w, out, z) => [w, back.y + out, z] })
  for (const { x: [from, to], y } of main) draw({ from, to, at: (w, out, z) => [w, y - out, z] })
  draw({ from: led.y[0], to: led.y[1], at: (w, out, z) => [led.x + out, w, z] })
}

export const kinds = `if (kind == ${LED} || kind == ${PLATE}) {
  bool led = kind == ${LED}, along = abs(vP.x) < 55.; float s = along ? sign(vP.y) : sign(vP.x), x, id; bool front = (along ? n.y : n.x) * s < -.2, print = led ? front : front || u.x < 20.;
  if (led) { float at = (along ? vP.x : vP.y) / ${f(boards.back.each)}; id = floor(at) + (along ? s * 40. : 90.); x = at - floor(at); } else { id = floor(u.x) + s * 100.; x = u.x - floor(u.x); }
  float r = hash(vec2(id, 3.)); vec3 a = r < .3 ? vec3(.72) : r < .42 ? vec3(.04, .22, .12) : r < .54 ? vec3(.55, .03, .05) : r < .64 ? vec3(.03, .07, .32) : r < .74 ? vec3(.1, .42, .68) : r < .82 ? vec3(.5, .04, .22) : r < .9 ? vec3(.02, .022, .03) : vec3(.16, .06, .4);
  if (print) {
    vec3 ink = a.r < .7 ? vec3(.78) : hash(vec2(id, 7.)) < .5 ? vec3(.03, .06, .3) : vec3(.55, .03, .05); float w = 8. + floor(7.99 * hash(vec2(id, 1.))); vec2 k = 1. / vec2(min(.84, WIDE[int(w)] * .5 / ${f(boards.goal.wide)}), .56), dx = vec2(led ? dFdx(along ? vP.x : vP.y) / ${f(boards.back.each)} : ux.x, ux.y), dy = vec2(led ? dFdy(along ? vP.x : vP.y) / ${f(boards.back.each)} : uy.x, uy.y);
    a = mix(a, ink, .92 * word((vec2(x, u.y) - .5) * k + .5, w, dx * k, dy * k)); if (led) { add = a * (uFlood > .5 ? .8 : .62) * step(u.y, .97); c = vec3(.012); } else c = mix(vec3(.6), a, step(.05, u.y) * step(u.y, .95));
  }
  else if (led) {
    float at = (along ? vP.x : vP.y) / .64, box2 = floor(at), a2 = fract(at) - .5; vec2 k = vec2(a2 * .64, vP.z); float r2 = hash(vec2(box2, s)), px = max(length(vec2(dFdx(k.y), dFdy(k.y))), length(vec2(dFdx(at), dFdy(at))) * .64), dot2 = 0.;
    for (int i = 0; i < 2; i++) dot2 = max(dot2, smoothstep(.022 + px, .022 - px * .3, length(k - vec2(.02, .6 + .13 * float(i)))) * min(1., .03 / px));
    dot2 = max(dot2, .5 * step(.45, r2) * smoothstep(.012 + px, .012, abs(k.x + .17)) * step(abs(k.y - .52), .09) * min(1., .02 / px));
    c = vec3(.013, .015, .02) * (.75 + .7 * r2) * (1. - .55 * band(a2, .035)) * (.65 + .5 * smoothstep(.1, .8, vP.z)) + vec3(.05) * step(.95, u.y); c = mix(c, vec3(.5), dot2 * .8);
  }
  else c = mix(vec3(.42, .47, .52), vec3(.6), min(1., step(.93, u.y) + band(fract(x * 3. + .5) - .5, .04)));
}`
export const head = `float open = 1.;
float sinking() { return smoothstep(.25, .775, uSky.r / uSky.b); }
float mow(vec2 p, vec2 to) { return (smoothstep(-.1, .1, sin(p.x * ${f(Math.PI / lawn.stripe)})) * 2. - 1.) * to.y; }
float steep(vec3 p) { float z = normalize(uEye - p).z; return uSunCol.r > 0. ? 1.03 - .24 * smoothstep(.07, .16, z) : uFlood > .5 ? 1.08 - .42 * smoothstep(.07, .19, z) : 1.02 - .17 * smoothstep(.1, .2, z); }
// fract の微分で太さを決めると、遠くで線が弧の形に切れるので、内側の線からの距離 d の微分で決める。
float laneLine(float d, float lane) { float e = max(length(vec2(dFdx(d), dFdy(d))), 1e-4), gap = abs(fract(lane + .5) - .5) * ${f(track.lane)}; return mix(clamp((.025 + e * .5 - gap) / e, 0., min(1., .05 / e)), ${f(0.05 / track.lane)}, smoothstep(.3, .9, e / ${f(track.lane)})); }`

const { inner, lane: wide, lanes, half_straight: half0, chute, crescent, water_jump: pool, start_arc: bend, group_arc: group } = track, outer = inner + wide * lanes, half = ([a, b]) => f(Math.abs(b - a) / 2), mid = ([a, b]) => f((a + b) / 2), rect = ({ x, y }) => `box(p, vec2(${mid(x)}, ${mid(y)}), vec2(${half(x)}, ${half(y)}))`
const line = (test, over = '1.') => `white = max(white, band(${test}, .05) * ${over});`, within = (v, [a, b]) => `step(${f(a)}, ${v}) * step(${v}, ${f(b)})`
const numerals = ([x0, x1]) => `{ vec2 t = vec2((${f(x1)} - p.x) / ${f(x1 - x0)}, (fract(side) - .5) * ${f(-wide / numbers.height)} + .5); float drawn = textureGrad(uPrint, vec2((floor(clamp(side, 0., 7.99)) + 1. + clamp(t.x, .02, .98)) / ${f(GLYPHS.length)}, clamp(t.y, 0., 1.)), vec2(dFdx(p.x) / ${f(GLYPHS.length / 2)}, dFdx(p.y)), vec2(dFdy(p.x) / ${f(GLYPHS.length / 2)}, dFdy(p.y))).r; white = max(white, drawn * rows * step(p.y, 0.) * ${within('t.x', [0, 1])} * ${within('t.y', [0, 1])}); }`
export const floor = {
  size: [200, 130], edge: 3, stripe: 1e6, tint: 'steep(vP) * mix(uSunCol.r > 0. ? mix(vec3(.52, .62, .5), vec3(.6, .65, .6), sinking()) : uFlood > .5 ? vec3(1.7, 1.5, 1.3) : uFlood > .2 ? vec3(1.12, 1.02, .85) : vec3(1.1, .99, .39), vec3(.52, .53, .55), uSunCol.r > 0. ? open : 0.) * (1. + uStripe * 1.1 * mow(p, normalize(p - uEye.xy)) * vec3(1.3, 1., 2.1)) / (1. + uStripe * 1.1 * way.y * vec3(1.3, 1., 2.1))',
  paint: `open = uSunCol.r > 0. ? sunlit(vP) : 1.;
vec3 blue = ${ink(0x6ba0c4)}; vec2 turn = p.y < 0. ? p : -p; float white = 0., over = max(q.x - ${f(half0)}, 0.), r = length(vec2(over, p.y)), deep = q.y - ${f(inner)}, lane = (r - ${f(inner)}) / ${f(wide)}, side = deep / ${f(wide)};
float curve = inside(abs(lane - ${f(lanes / 2)}) * ${f(wide)} - ${f(wide * lanes / 2)}), rows = inside(abs(side - ${f(lanes / 2)}) * ${f(wide)} - ${f(wide * lanes / 2)}), spare = 0.;
if (p.x > ${f(half0)} && r > ${f(outer - 0.2)}) { spare = inside(length(p - vec2(${f(crescent.x)}, 0.)) - ${f(crescent.r)}); if (p.y < 0. && p.x > 66. && q.y < ${f(inner + 0.2)}) spare = max(spare, inside(p.x - ${f(chute.to)}) * inside(33. - q.y)); }
float on = max(max(curve, rows * step(${f(half0)}, turn.x) * inside(turn.x - ${f(chute.to)})), spare), at = curve > .5 ? lane : side, l = floor(clamp(at, 0., 7.99));
c = blue * mix(vec3(.8, 1.08, 1.02), mix(vec3(2., 1.82, 1.35), vec3(1.42, 1.46, 1.18), smoothstep(52., 58., q.x)), inside(r - ${f(inner)}));
c = mix(c, blue * (1. + .11 * cos(6.28318 * at) * smoothstep(.9, .3, wide(r)) * (1. - spare)) * (.95 + .1 * hash(vec2(l, p.y > 0. ? 3. : 8.))), on);
c *= 1. + (noise(vec2(p.x * .13 + l * 7., r * .9)) - .5) * .3 + (noise(p * .55 + 11.) - .5) * .28 + (noise(p * 1.7) - .5) * .16;
c = mix(c, blue * vec3(2.3, 2., 1.45), .5 * smoothstep(.6, .85, noise(p * .17 + 3.) * .65 + noise(p * .7) * .35));
{ float rim = box(p, vec2(0.), vec2(${f(lawn.x)}, ${f(lawn.y)})), south = step(p.x, ${f(-lawn.x)}); c = mix(c, vec3(.62, .6, .5), (smoothstep(.5, .1, rim) * mix(.25, .7, south) + smoothstep(3.2, .4, rim) * south * smoothstep(.5, .8, noise(p * 1.6 + 5.)) * .3) * (.5 + .7 * noise(p * 4.3))); }
${covers.at.map(([x, y]) => `c *= 1. - .28 * inside(box(p, vec2(${f(x)}, ${f(y)}), vec2(${f(covers.size / 2)})));`).join(' ')}
white = max(white, laneLine(r - ${f(inner)}, lane) * step(-.1, lane) * step(lane, ${f(lanes + 0.1)}));
if (over > 0.) white = max(white, laneLine(deep, side) * step(-.1, side) * step(side, ${f(lanes + 0.1)}) * ${within('turn.x', [half0, chute.start[1]])} * max(step(${f(outer)}, r), inside(abs(fract(turn.x / 1.17 + .66) - .5) - .19)));
${line('deep', `${within('p.x', [chute.start[1], chute.numbers[1]])} * step(p.y, 0.)`)}
${line(`turn.x - ${f(finish)}`, 'rows')} ${line(`turn.x - ${f(chute.start[0])}`, `step(${f(inner)}, p.y < 0. ? q.y : r) * step(q.y, ${f(outer)})`)} ${line(`turn.x - ${f(chute.start[1])}`, 'rows')}
${line('p.x - 12.95 + .012 * deep * deep', 'rows * step(p.y, 0.)')}
if (turn.x < ${f(finish)}) {
  ${line(`(turn.x - ${f(finish)} + ${f(bend.bend)} * deep * deep) / sqrt(1. + ${f(4 * bend.bend ** 2)} * deep * deep)`, 'curve * step(-.1, deep)')}
  float d = r - ${f(inner + group.from_lane * wide)}; ${line(`(r * (atan(over, -turn.y) - ${f(group.angle)}) - ${f(group.bend)} * d * d) / sqrt(1. + ${f(4 * group.bend ** 2)} * d * d)`, 'curve * step(0., d)')}
}
if (over > 0. && l > .5) { float s = sign(p.x), way = r * atan(over, s * p.y), full = ${f(2 * Math.PI * wide)} * l, mark = band(way - full * .5, .05); if (s < 0.) mark = max(mark, max(band(way - full, .05), band(way - full * 1.5, .05))); white = max(white, mark * curve); }
{ float bow = p.x + ${f(half0)} + 3. * pow(clamp(deep / ${f(outer - inner)}, 0., 1.), 2.); ${line('bow', 'rows * step(0., p.y)')} }
${[numbers.x, chute.numbers].map(numerals).join('\n')}
${[javelin.north, javelin.south].flatMap(({ x, y }) => y.map(v => line(`p.y - ${f(v)}`, within('p.x', x)))).join(' ')}
c = mix(c, blue * .84, inside(${rect(pool)})); ${line(`p.y - ${f(pool.y[1])}`, within('p.x', pool.x))} ${line(`p.x - ${f(pool.x[1])}`, within('p.y', pool.y))}
{ vec2 a = p - vec2(${sector.apex.map(f)}); float far = length(a), turned = atan(-a.y, -a.x), e = max(max(${f(sector.r[0])} - far, far - ${f(sector.r[1])}), max(${f(sector.from_deg * Math.PI / 180)} - turned, turned - ${f(sector.to_deg * Math.PI / 180)}) * far), grey = inside(e); c = mix(c, ${ink(0xc3ccd6)} * (.9 + .14 * noise(p * .9)), grey); white *= 1. - grey; }
${strips.map(a => `c = mix(c, blue * vec3(${a.shade.map(f)}), inside(${rect(a)}));`).join(' ')} ${runways.map(a => line(rect(a))).join(' ')}
${pits.map(a => `{ float e = ${rect(a)}, g = ${rect(a.frame)}; white = max(white, band(g, .06)); vec3 sheet = ${ink(0x66b4e4)} * (.82 + .3 * noise(p * vec2(1.7, .6)) + .16 * noise(p * 5.)); sheet = mix(sheet, vec3(.36, .27, .15), .8 * band(fract(p.x / 1.35) - .5, .045) * step(e, -.15)); c = mix(c, sheet, inside(e)); }`).join('\n')}
{ float rug = max(max(inside(box(q, vec2(${mid(mats.side.x)}, ${mid(mats.side.y)}), vec2(${half(mats.side.x)}, ${half(mats.side.y)}))), inside(box(q, vec2(${mid(mats.goal.x)}, ${mid(mats.goal.y)}), vec2(${half(mats.goal.x)}, ${half(mats.goal.y)})))), max(inside(box(q, vec2(${mid(mats.net.x)}, 0.), vec2(${half(mats.net.x)}, ${f(mats.net.y)}))), inside(${rect(mats.camera)}))); c = mix(c, ${ink(0x6c9a52)} * (uFlood > .5 ? 1.6 : 1.) * (.9 + .2 * noise(p * 14.)), rug); white *= 1. - rug; }
if (uFlood > .5) c *= mix(vec3(1.17, 1.16, 1.68), vec3(2.7, 1.36, 1.), pow(1. - normalize(uEye - vP).z, 4.));
{ float e = box(p, vec2(0., ${f((carpet.y[0] + carpet.y[1]) / 2)}), vec2(${f(carpet.half)}, ${f((carpet.y[1] - carpet.y[0]) / 2)})), near = inside(${f(carpet.sheet)} - p.y); vec2 t = p * vec2(1., .82) + vec2(3.7, 1.9); float mark = smoothstep(.5, .56, noise(floor(t * 3.) * .7)) * step(.12, fract(t.y)) * step(fract(t.y), .62); vec3 sheet = mix(vec3(.6, .6, .5), vec3(.24, .22, .14), .75 * mark); sheet = mix(sheet, ${ink(0xd2774c)}, inside(${f(carpet.y[1] - 0.35)} - p.y)); c = mix(c, mix(${ink(0x2f7fc9)}, sheet, near), inside(e)); white *= 1. - inside(e); }
white = max(white, max(band(q.x - ${f(area.x[0])}, .12), band(q.x - ${f(area.x[1])}, .12)) * step(abs(fract((p.y + ${f(-area.ticks[0])}) / ${f(area.step)} + .5) - .5) * ${f(area.step)}, .45) * step(p.y, ${f(area.ticks[0] + 0.5)}) * step(${f(area.ticks[1] - 0.5)}, p.y));
c = mix(c, vec3(.62), white * .85); c *= (.95 + .1 * mottle) * mix(1., grain, .22);
c *= mix(mix(vec3(2.1, 1.7, 1.05), vec3(.85, .96, 1.15), sinking()), vec3(1.), open);
lawn = inside(box(p, vec2(0.), vec2(${f(lawn.x)}, ${f(lawn.y)}))); wet = .55;`,
  marks: `float side = step(p.y, 0.); line = max(line, side * max(band(p.y - ${f(area.y)}, .12) * step(${f(area.x[0])}, q.x) * step(q.x, ${f(area.x[1])}) * step(fract((${f(area.x[1])} - q.x) / ${f(area.dash[1])}), ${f(area.dash[0] / area.dash[1])}), (band(q.x - ${f(area.x[0])}, .12) + band(q.x - ${f(area.x[1])}, .12)) * step(p.y, ${f(area.y)}) * lawn));`
}
