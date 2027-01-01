import { d, edgeOf, ring, stadium } from './geometry.js'
import { landingEdge, landingLeg } from './lower.js'
import { columns, point, shift } from './pen.js'
import { benches, KINDS } from './rows.js'
import { light } from './stands.js'
import { crossBack, crossFloor, crossFront } from './upper.js'
import { gates, wings } from './wings.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'

const ROW = 50, LANE = 51, WALK = 52, WALL = 53, FRONT = 54, CAP = 55, PLATE = 56, INNER = 57, BOARD = 58, DARK = 59, TALL = 60, PAINT = 61, LED = 62, OUTSIDE = 63, JAMB = 64, SIGN = 65, FOOT = 66, FLOOR = 67, NOOK = 68, HOLE = 69
const END = KIND.bench, ENTRY = 111, STAIR = 112, TUNNEL = 113, BEAM = 115, BAY_IN = 116, BAY_CAP = 117

const dull = (kind, names, lit = 1.9) => names.map(name => [name, [albedo(light[name], lit), kind]])
export const looks = Object.fromEntries([
  ...dull(ROW, ['lower_steps']), ...dull(ROW, ['upper_steps'], 1.5),
  ...dull(LANE, ['lower_aisles', 'lower_back_gates'], 1.27), ...dull(LANE, ['upper_aisles'], 0.55),
  ...dull(FLOOR, ['lower_front_walk'], 0.6), ...dull(WALK, ['wheel_deck']), ...dull(WALK, ['main_wheel_stairs'], 0.3), ...dull(PAINT, ['main_wheel_landing'], 0.46), ...dull(WALL, ['main_wheel_landing:edge'], 0.5), ...dull(WALK, ['upper_front_walk'], 3), ...dull(WALK, ['upper_cross_aisle', 'upper_back_walk'], 1.1), ...dull(STAIR, ['upper_mouth_stairs'], 0.55), ...dull(WALK, ['upper_steps:bare'], 0.75), ...dull(WALK, ['upper_steps:dim'], 0.88), ...dull(PAINT, ['main_wheel_floor'], 0.42),
  ...dull(WALL, ['wheel_deck:under']), ...dull(WALL, ['main_centre_mouths', 'main_centre_mouths:back', 'main_centre_mouths:cap'], 0.67), ...dull(WALL, ['main_centre_low_wall'], 0.98), ...dull(WALL, ['main_wheel_tunnel'], 0.55), ...dull(WALL, ['upper_mouths:plate'], 1.5), ...dull(WALL, ['main_wheel_back_wall'], 0.55), ...dull(WALL, ['main_centre_front_wall'], 0.9), ...dull(WALL, ['main_centre_dividers'], 0.95), ...dull(WALL, ['main_centre_dividers:cap'], 0.68), ...dull(BAY_IN, ['main_centre_front_wall:in'], 1.6), ...dull(WALL, ['upper_cross_wall'], 0.8), ...dull(WALL, ['upper_band_wall'], 0.62), ...dull(ENTRY, ['upper_mouths'], 0.63), ...dull(WALL, ['upper_mouths:cap'], 0.72), ...dull(WALL, ['upper_band_lip', 'corner_gates:under'], 1.5), ...dull(WALL, ['corner_pillars', 'gate_wing_undersides'], 1.58),
  ...dull(WALL, ['border_walls', 'border_walls:cap'], 0.74), ...dull(WALL, ['border_walls:upper', 'border_walls:upper:cap'], 0.55),
  ...dull(TALL, ['gate_wings', 'corner_gates', 'gate_wings:in', 'corner_gates:in'], 0.68), ...dull(CAP, ['lower_front_wall:cap', 'gate_wings:cap', 'corner_gates:cap']), ...dull(BAY_CAP, ['main_centre_front_wall:cap'], 1.3),
  ...dull(FRONT, ['lower_front_wall:face'], 0.76), ['lower_front_wall:gap', [albedo(light['lower_front_wall:face'], 0.76), FOOT]],
  ...dull(INNER, ['lower_front_wall:in'], 1.03), ...dull(INNER, ['lower_front_wall'], 1.5), ...dull(INNER, ['upper_front_wall', 'upper_front_wall:in'], 1.5), ...dull(PLATE, ['upper_front_wall:cap']), ...dull(BOARD, ['wheel_deck:board'], 0.7), ...dull(LED, ['ribbon_led']), ...dull(SIGN, ['gate_signs'], 1.4), ...dull(OUTSIDE, ['gate_interiors:light']), ...dull(BEAM, ['corner_gate_beam']), ['corner_pillars:jamb', [albedo(light.corner_gates, 0.68), JAMB]], ...dull(NOOK, ['corner_pillars:side'], 2.85),
  ...dull(DARK, ['main_wheel_tunnel:deep', 'main_centre_mouths:deep', 'gate_wing_undersides:deep']), ...dull(DARK, ['gate_interiors:deep'], 8), ...dull(TUNNEL, ['gate_interiors'], .56), ...dull(HOLE, ['upper_mouths:deep'])
])

const { front_wall: W, bay, upper: { front: UPPER } } = stadium, { end: bend, side: flank } = stadium.ring
export const head = `
#define PITCH .465
const float GATE_DEPTH = ${stadium.shell.rooms.gate.reach.toFixed(2)};
float gateLight(vec3 p, float depth) {
  float lightIn = 1. / (1. + .21 * depth * depth);
  float lightOut = p.x < 0. && p.y < 0. ? smoothstep(.6, 1., depth / GATE_DEPTH) : 0.;
  return .026 + .974 * lightIn + .52 * lightOut;
}
float aggregate(vec3 p, vec3 normal) {
  vec2 q = abs(normal.z) > .7 ? p.xy : abs(normal.x) > abs(normal.y) ? p.yz : p.xz;
  float size = length(fwidth(q));
  float sand = (noise(q * 68.) - .5) * (1. - smoothstep(.005, .022, size));
  float stone = (noise(q * 15.) - .5) * (1. - smoothstep(.026, .083, size));
  return 1. + .22 * sand + .15 * stone;
}
const vec2 JOIN_SPAN = vec2(${[0, 30].map(i => (columns[i + 1] - columns[i]).toFixed(4))}), JOIN_END = vec2(${[bend.offset, bend.radius].map(v => v.toFixed(4))}); const vec3 JOIN_SIDE = vec3(${[flank.offset, Math.tan(flank.half_angle * Math.PI / 180), flank.radius].map(v => v.toFixed(4))});
float drip(float x, float down) { return smoothstep(.45, .95, noise(vec2(x * 5.3, 1.7)) * .6 + noise(vec2(x * 1.7, 4.1)) * .5) * smoothstep(2.4, 0., down) * smoothstep(-.02, .06, down); }
float wallShade(vec3 p, float far) {
  vec2 k = uSun.xy / max(uSun.z, .02);
  bool raised = p.z > ${d.lower_wall_top.toFixed(2)};
  float top = (raised ? ${stadium.shell.rails.bay.top.toFixed(3)} : ${d.lower_wall_top.toFixed(2)}) - p.z;
  float rim = raised ? ${bay.rail.toFixed(3)} : ${W.inner.toFixed(3)};
  float rail = raised ? ${stadium.shell.rails.bay.far.toFixed(3)} : ${stadium.shell.rails.front.far.toFixed(3)};
  float wall = smoothstep(rim - .03, rim + .03, ringOf(p.xy + k * top)), bars = 0.;
  ${stadium.shell.rails.front.bars.map(([up, wide]) => `{ float rise = top + ${up.toFixed(3)}, soft = rise * .006 + far * .0005, off = abs(ringOf(p.xy + k * rise) - rail); bars = max(bars, smoothstep(${(wide / 2).toFixed(4)} + soft, ${(wide / 2).toFixed(4)} - soft, off) * min(1., ${(wide / 2).toFixed(4)} / soft)); }`).join(' ')}
  return wall * (1. - .85 * bars);
}
float joint(vec2 p, float far) {
  float here = ringOf(p); if (far > 60. || here > .1 && !(p.y < 0. && abs(p.x) < 42. && here < 4.3)) return 0.;
  vec2 q = abs(p - MIDDLE); bool end = q.x > (q.y + JOIN_SIDE.x) * JOIN_SIDE.y; float wide = end ? JOIN_SPAN.x : JOIN_SPAN.y, x = end ? atan(q.y, q.x - JOIN_END.x) * JOIN_END.y / wide : atan(q.x, q.y + JOIN_SIDE.x) * JOIN_SIDE.z / wide + .5, off = abs(fract(x + .5) - .5) * wide, soft = max(fwidth(off), .002);
  return smoothstep(.012 + soft, .012 - soft, off) * min(1., .024 / soft);
}
float chairAt(float x, float run, float wide, float soft) { return step(0., x) * step(x, run) * smoothstep(wide + soft, wide - soft, abs(fract(x / PITCH) - .5) * PITCH); }
float seatSun(vec3 p, vec3 w, float run, float far) {
  bool high = vP.z > 13.; float dark = 0., rise = high ? ${d.upper_rise} : .28, lift = high ? .135 : 0., back = w.y < 0. ? -1. : 1.; w.y += 1e-4 * back;
  for (float i = 0.; i < 3.; i++) {
    vec3 o = p - vec3(0., i * back * ${d.row_depth}, i * back * rise + lift);
    float t = (.465 - o.z) / w.z, soft = .004 + max(t, 0.) * .005 + far * .0012; vec2 q = o.xy + w.xy * t;
    dark = max(dark, step(0., t) * chairAt(q.x, run, .195, soft) * smoothstep(.245 - soft, .245 + soft, q.y) * smoothstep(.61 + soft, .61 - soft, q.y));
    t = (.63 - o.y) / w.y; soft = .004 + max(t, 0.) * .005 + far * .0012; float up = o.z + w.z * t;
    dark = max(dark, step(0., t) * chairAt(o.x + w.x * t, run, .205, soft) * smoothstep(.43 - soft, .43 + soft, up) * smoothstep(.815 + soft, .815 - soft, up));
  }
  return 1. - dark;
}
vec3 sunAlong(vec2 way) { return vec3(dot(uSun.xy, vec2(way.y, -way.x)), -dot(uSun.xy, way), uSun.z); }
float seatRun = 0., seatSide = 1., seatAway = 0.; vec3 seatAt = vec3(0.); vec2 seatNear = vec2(0.);
float stroke(vec2 p, vec2 a, vec2 b) { vec2 q = b - a; return length(p - a - q * clamp(dot(p - a, q) / dot(q, q), 0., 1.)); }
vec3 ends(vec2 p) { float cloth = clothOf(p, 8.); return vec3(p.x > 0. ? 1. - cloth : 0., p.x > 0. ? 0. : 1. - cloth, cloth); }
float character(vec2 p) {
  return min(min(min(stroke(p, vec2(.04, .92), vec2(.62, .92)), stroke(p, vec2(.32, .9), vec2(.06, .5))), min(stroke(p, vec2(.24, .68), vec2(.56, .68)), stroke(p, vec2(.56, .68), vec2(.08, .04)))),
    min(min(stroke(p, vec2(.2, .46), vec2(.36, .34)), stroke(p, vec2(.74, .8), vec2(.74, .3))), min(stroke(p, vec2(.95, .98), vec2(.95, .06)), stroke(p, vec2(.95, .06), vec2(.82, .12)))));
}
float chairMark(vec2 p) {
  vec2 q = p - vec2(-.03, .17); float wheel = q.x > 0. && q.y > -.05 ? 9. : abs(length(q) - .175);
  return min(min(min(wheel, max(length(p - vec2(-.06, .56)) - .025, 0.)), min(stroke(p, vec2(-.055, .47), vec2(-.035, .24)), stroke(p, vec2(-.035, .24), vec2(.1, .24)))), min(min(stroke(p, vec2(.1, .24), vec2(.17, .06)), stroke(p, vec2(.17, .06), vec2(.23, .09))), stroke(p, vec2(-.05, .38), vec2(.09, .38))));
}
float rowMark(vec2 p, float row, vec2 e) {
  float digits = row < 10. ? 1. : 2., wide = digits * .05 + .085, x = p.x + wide * .5, y = p.y / .127 + .5, soft = max(e.x, e.y) / .09, place = clamp(floor(x / .05), 0., digits - 1.), digit = mod(floor(row / (digits - place > 1.5 ? 10. : 1.)), 10.);
  float number = textureGrad(uPrint, vec2((digit + clamp(x / .05 - place, .03, .97)) / GLYPHS, clamp(y, .03, .97)), vec2(e.x / .05 / GLYPHS, 0.), vec2(0., e.y / .127)).r * step(0., x) * step(x, digits * .05);
  return max(number, smoothstep(.06 + soft, .06 - soft, character(vec2((x - digits * .05 - .008) / .075, (y - .145) / .71))));
}`
const { wheel_front: front, wheel_back: rear, wheel_chairs: { short: narrow, long: broad, marks, far: chairAt }, chair } = stadium.shell.rails
const seat = [16, 8, 0].map(k => ((albedo(KINDS.lower_seats.colour, 1.4) >> k & 255) / 255) ** 2.2), num = x => x.toFixed(3), { exit: [passage, exit], lid, inner } = stadium.upper.mouth
const dust = albedo(0x6e6250, 1)
const plain = 2.38
const seam = (every, wide) => `band(fract(u.x / ${every.toFixed(2)}) - .5, ${(wide / every).toFixed(5)})`
export const kinds = `if (kind == ${ROW}) {
  float away = smoothstep(14., 45., far), many = floor((u.y + .5) / 2.), deep = u.y - many * 2.; c *= (.8 + .32 * fbm(vec2(u.x * .7, vP.z * 1.3))) * mix(.75, 1., away);
  if (n.z > .5) {
    float under = smoothstep(.4, .62, deep); shade = mix(.8, .3, under); sunny = mix(mix(.6, .14, abs(dot(normalize(uSun.xy), inward(vP.xy)))), .05, under); c *= 1. + .08 * band(deep - .02, .035);
    if (many > .5 && far < 28.) {
      float near = smoothstep(28., 12., far), end = min(u.x, many - u.x) * PITCH; c *= mix(1., ${num(plain)}, near); shade = mix(shade, mix(shade / ${num(plain)}, .6, smoothstep(.7, 0., end)), near);
      if (uSunCol.r > 0.) { seatRun = many * PITCH; seatAt = vec3(u.x * PITCH, deep * ${d.row_depth}, 0.); seatNear = vec2(1.2, near); } else sunny = mix(sunny, 1., near);
    }
  } else { c *= .95 - .2 * drip(u.x, (1. - u.y) * .35); shade = .45; sunny = .3; }
  if (far < 28.) {
    float corner = n.z > .5 ? smoothstep(.75, 1., deep) : 1. - smoothstep(0., .39, u.y);
    c *= mix(aggregate(vP, n) * (1. - .36 * corner), 1., away);
  }
  c = mix(c, vec3(${seat.map(num)}), .45 * away * step(0., dot(inward(vP.xy), uEye.xy - vP.xy))); shade = mix(shade, .6, away); seatAway = away;
}
else if (kind == ${LANE}) {
  float lane = u.x - floor(u.x / 8.) * 8.;
  c *= (.84 + .3 * fbm(vec2(u.x * 1.3, vP.z * 2.7))) * mix(1., 1.3, smoothstep(15., 45., far)); shade = mix(.6, .9, smoothstep(12., 28., far));
  if (uSunCol.r > 0.) { vec3 part = ends(vP.xy); bool high = vP.z > 13.; c *= mix(vec3(1.), mix(dot(high ? vec3(.8, .62, .83) : n.z < .5 ? vec3(1.6, .95, 1.6) : vec3(1.2, .85, 1.3), part) * vec3(1., 1., high ? 1. - .12 * part.x : 1.), vec3(1.02, .9, .78), sunlit(vP)), smoothstep(15., 45., far)); }
  if (vP.z < 10.1) { float here = ringOf(vP.xy), worn = smoothstep(1., 4.2, here) * smoothstep(17., 10.5, here); c *= mix(vec3(1.), mix(vec3(1.45, 1.42, 1.36), vec3(.7, .68, .61), worn) * mix(mix(vec3(.66, .71, .74), vec3(.55, .575, .59), worn), vec3(1.), uSunCol.r > 0. ? sunlit(vP) : 0.), mix(.5, 1., smoothstep(15., 45., far))); }
  if (n.z > .5 && far < 28. && uSunCol.r > 0.) {
    bool wide = lane > 4.; float x = wide ? lane - 6. : (lane - 2.) * ${d.lower_aisle.toFixed(2)}, edge = wide ? 1. : ${(d.lower_aisle / 2).toFixed(2)}, deep = mod(ringOf(vP.xy) - (vP.z > 13. ? ${d.upper_edge} : ${d.lower_edge}), ${d.row_depth}), up = vP.z > 13. ? .154 * clamp(floor((deep - .36) / .245) + 1., 0., 2.) : .14 * step(.57, deep);
    seatSide = sunAlong(inward(vP.xy)).x < 0. ? -1. : 1.; seatRun = 9.3; seatAt = vec3(x * seatSide - edge, deep, up); seatNear = vec2(1.15, smoothstep(28., 12., far));
  }
  float fresh = 1. - smoothstep(12., 38., far);
  if (far < 38.) c *= aggregate(vP, n);
  if (n.z < .5) { c *= .94; shade = .82; }
  else if (u.y < 5.) {
    float row = floor(u.x / 8.), side = u.x - row * 8., x = side < 4. ? (side - 2.) * ${d.lower_aisle.toFixed(2)} : side - 6. - .5 * sign(side - 6.), near = smoothstep(16., 7., far);
    c *= 1. + fresh * (.15 * band(u.y - .011, .018) - .28 * smoothstep(.28, .53, abs(x)) + .09 * noise(vec2(x * 6., row)));
    vec2 on = vec2(abs(fract(x / .07) - .5), abs(fract(x / .07 + .5) - .5)) * .07, off = vec2(u.y - .024, u.y - .052); float studs = max(smoothstep(.013, .009, length(vec2(on.x, off.x))), smoothstep(.013, .009, length(vec2(on.y, off.y))));
    c = mix(c, vec3(.52, .3, .05), band(off.x, .03) * mix(.7, 1., near)); c = mix(c, vec3(.62), studs * near); if (far < 24. && row < 30.) c = mix(c, vec3(.66), .9 * rowMark(vec2(-x, .13 - u.y), row, vec2(length(vec2(ux.x, uy.x)), length(vec2(ux.y, uy.y)))));
  }
}
else if (kind == ${WALK}) {
  c *= .78 + .32 * fbm(vP.xy * .8) + .08 * noise(vP.xy * 3.1);
  if (far < 32.) c *= aggregate(vP, n);
  if (n.z > .5) {
    c *= 1. - .25 * ${seam(3.4, 0.012)}; shade = .9;
    if (abs(vP.z - ${num(crossFloor)}) < .01) {
      float d = ringOf(vP.xy);
      c *= .74 + .26 * smoothstep(0., .4, min(d - ${num(crossFront)}, ${num(crossBack)} - d));
    }
  } else { c *= .92 - .2 * drip(u.x, (1. - u.y) * .5); shade = .82; }
}
else if (kind == ${STAIR}) {
  float nose = n.z > .5 ? band(u.y - .04, .068) : band(u.y - .96, .09);
  float contact = smoothstep(.65, 1., n.z > .5 ? u.y : 1. - u.y);
  c *= (.87 + .23 * noise(vP.xy * 2.)) * (1. + .33 * nose - .45 * contact) * aggregate(vP, n);
  shade = n.z > .5 ? .77 : .65;
}
else if (kind == ${ENTRY}) {
  float depth = smoothstep(${num(crossBack)}, ${num(stadium.upper.mouth.back)}, ringOf(vP.xy));
  float side = n.z > .5 ? .2 : smoothstep(.0, .64, vP.z - ${num(crossFloor)});
  float wall = (.72 + .28 * side) * (1. - .56 * depth);
  float trail = smoothstep(.56, .93, noise(vec2(u.x * 3.1, .2))) * smoothstep(.43, 1., u.y);
  c *= (.92 + .16 * fbm(vP.xy * 1.9 + vP.z)) * aggregate(vP, n) * wall * (1. - .16 * trail);
  shade = .6 + .33 * side;
  add = c * (uSky * .086 + uBounce * .28 + uFlood * vec3(.07, .055, .047)) * (.7 + .3 * depth);
}
else if (kind == ${FLOOR}) {
  if (far < 26.) c *= aggregate(vP, n);
  float here = ringOf(vP.xy); c *= (.78 + .32 * fbm(vP.xy * .8) + .08 * noise(vP.xy * 3.1)) * (.84 + .32 * noise(vec2(u.x * 2.3, here * .4))) * mix(.5, 1., smoothstep(0., .45, here - (here > 3. ? ${bay.rail.toFixed(2)} : ${W.foot.toFixed(2)}))) * (1. - .25 * ${seam(3.4, 0.012)}) * vec3(1.06, .94, .78); shade = .3; sunny = .95;
  if (uSunCol.r > 0.) { float open = wallShade(vP, far), day = sunlit(vP); sunny *= open; float lit = open * day; shade = mix(mix(.4, .1, day), .3, lit); c *= mix(mix(vec3(.9, 1.02, 1.15) * mix(.5, 1., smoothstep(12., 32., far)), vec3(.42, .33, .22), day), vec3(.8), lit); }
}
else if (kind == ${PAINT}) {
  float type = floor(u.x / 20. + .5), m = u.x - type * 20., deep = ringOf(vP.xy);
  c *= vec3(.98, .91, .81) * (.77 + .33 * fbm(vP.xy * .86));
  if (far < 36.) c *= aggregate(vP, n);
  shade = .88;
  if (n.z > .5 && abs(vP.z - ${num(stadium.wheel.floor)}) < .01)
    shade *= .73 + .27 * smoothstep(.03, .48, min(abs(deep - ${num(front.far)}), abs(deep - ${num(edgeOf(1, 15))})));
  if (n.z > .5 && far < 40. && type > .5 && type < 4.5) {
    float line = 9., x = 9., near = smoothstep(40., 20., far);
    if (type > 3.5) {
      float paint = max(band(u.y - abs(m) - .05, .03), band(deep - ${num(landingEdge + .05)}, .03));
      float leg = length(vec2(abs(m) - ${num(landingLeg)}, deep - ${num(rear.landing.far)}));
      c = mix(c, c * vec3(3.2, 2., .4), near * paint);
      shade *= .35 + .65 * smoothstep(.02, .18, leg);
    }
    else {
      if (type > 2.5) { x = mod(m - ${num(broad.first - broad.pitch / 2)}, ${num(broad.pitch)}) - ${num(broad.pitch / 2)}; if (m > ${num(broad.range[0])} && m < ${num(broad.range[1])}) line = abs(abs(x) - ${num(broad.half)}); else x = 9.; x = -x; }
      else { float w = (type > 1.5 ? m : -m) - ${num(narrow.axis)}, e = abs(w); line = ${narrow.lines.map(v => `abs(e - ${num(v)})`).reduce((a, b) => `min(${a}, ${b})`)}; x = (e < ${num((narrow.wheels[0] + narrow.wheels[1]) / 2)} ? ${num(narrow.wheels[0])} - e : ${num(narrow.wheels[1])} - e) * sign(w) * (type > 1.5 ? 1. : -1.); if (e > ${num(narrow.lines.at(-1) + 0.05)}) line = x = 9.; }
      float reach = inside(max(${num(marks.far[0])} - deep, deep - ${num(marks.far[1])})), white = max(band(line, .09), band(deep - ${num(marks.rear)}, .12) * step(abs(m), 3.23)) * reach;
      if (abs(x) < .35) white = max(white, inside(chairMark(vec2(x, ${num(marks.foot)} - deep)) - .024));
      c = mix(c, min(c * 2.6, vec3(.8)), white * near); c = mix(c, vec3(.9, .56, .09) * (.8 + .3 * noise(vP.xy * 40.)), near * inside(max(u.y - ${num(marks.tile[0])} - abs(m), max(${num(marks.tile[1])} - deep, deep - ${num(marks.tile[2])}))));
      if (${stadium.wheel.tunnels.map(([a, b]) => `(vP.x < ${num(ring(a - .4, chairAt).x)} || vP.x > ${num(ring(b + .4, chairAt).x)})`).join(' && ')}) {
        float off = abs((type > 1.5 ? m : -m) - ${num(narrow.axis)});
        float dx = min(abs(off - ${num(narrow.chairs[0])}), abs(off - ${num(narrow.chairs[1])}));
        if (type > 2.5) dx = m > ${num(broad.first - 4 * broad.pitch)} && m < ${num(broad.first + broad.pitch)} ? abs(mod(m - ${num(broad.first)}, ${num(broad.pitch)}) - ${num(broad.pitch / 2)}) : 9.;
        vec2 seat = vec2(dx, abs(deep - ${num(chairAt)})) - vec2(${num(chair.wide / 2)}, ${num(chair.deep / 2)});
        shade *= 1. - .39 * near * (1. - smoothstep(-.09, .21, max(seat.x, seat.y)));
      }
    }
  }
}
else if (kind == ${WALL}) {
  c *= .84 + .28 * fbm(vec2(u.x * .55, vP.z * 1.2)); if (n.z > .5) c *= .96 + .12 * noise(vP.xy * 6.); else c *= (1. - .24 * drip(u.x, (1. - u.y) * 1.2) * smoothstep(110., 50., far)) * (1. - .3 * ${seam(3.4, 0.014)} * smoothstep(120., 40., far));
}
else if (kind == ${TALL}) {
  if (dot(n.xy, inward(vP.xy)) < -.2) c *= vec3(1.35, 1.05, .8) * 1.1;
  float run = drip(u.x * .8, (1. - u.y) * 2.2); c *= .82 + .3 * fbm(vec2(u.x * .4, vP.z * .8)); c *= (1. - .32 * run) * (1. - .25 * ${seam(1.8, 0.012)} * smoothstep(120., 40., far)); shade = .5; sunny = 1.29;
}
else if (kind == ${CAP} || kind == ${BAY_CAP}) {
  if (kind == ${BAY_CAP}) {
    float clear = smoothstep(.0, .25, ${num(bay.rail)} - ringOf(vP.xy));
    c *= (.57 + .29 * clear) * (far < 14. ? aggregate(vP, n) : 1.);
  }
  c *= .92 + .12 * fbm(vec2(u.x * .5, u.y * 2.)); c *= 1. - .85 * joint(vP.xy, far); if (n.z > .5 && uSunCol.r > 0.) c *= mix(vec3(.94, 1.02, 1.2), vec3(1.), sunlit(vP));
  if (n.z > .5 && far < 8. && vP.y < 0.) { vec2 q = vP.xy * 72., cell = floor(q); float many = .07 + .14 * smoothstep(.45, .75, fbm(vP.xy * 1.7)), rare = hash(cell) / many; if (rare < 1.) c *= 1. - (.2 + .5 * hash(cell + 3.7)) * smoothstep(8., 3., far) * smoothstep(1., .5, length(fract(q) - .5 - .3 * (vec2(hash(cell + 5.3), hash(cell + 9.1)) - .5)) / (.42 - .2 * rare)); } }
else if (kind == ${FRONT}) {
  float low = smoothstep(1.02, .98, vP.z); c *= (.9 + .14 * fbm(vec2(u.x * .6, vP.z * 2.))) * (1. - .28 * low * ${seam(1.06, 0.05)}) * (1. - .3 * band(vP.z - 1., .02)) * (1. - .3 * smoothstep(.9, .5, vP.z)); shade = .65; sunny = 1.15;
  if (uSunCol.r > 0.) c *= mix(vec3(.59, .725, .785) + vec3(.64, .55, .345) / length(vec2(1., max(-strip(vP), 0.))), vec3(1.), smoothstep(0., .15, max(dot(n, uSun), 0.) * sunlit(vP)));
}
else if (kind == ${FOOT}) { c *= .85 + .2 * fbm(vec2(u.x * .7, vP.z * 3.)); shade = .25; sunny = .25; }
else if (kind == ${NOOK}) { c *= vec3(1.4, 1.3, 1.) * (.84 + .28 * fbm(vec2(u.x * .55, vP.z * 1.2))); shade = mix(.8, .06, smoothstep(.5, 5., u.x + vP.z - .6)); sunny = 0.; }
else if (kind == ${PLATE}) { c *= mix(vec3(1.), vec3(.95, 1.04, 1.22), smoothstep(.4, .9, inward(vP.xy).y)); float gap = 1. - .8 * ${seam(0.44, 0.009)} * smoothstep(90., 20., far); c *= (.95 + .08 * hash(vec2(floor(u.x / .44 + .5), 5.))) * gap; shade = .8; add = dot(uLow, vec3(.333)) * vec3(.13, .131, .14) * gap * smoothstep(.6, .95, n.z) * (uSunCol.r > 0. ? .65 + .35 * dot(normalize(vP.xy - uEye.xy), normalize(uSun.xy)) : 1.); }
else if (kind == ${BAY_IN}) {
  float under = ${num(bay.top + d.lower_wall_top - W.rim)} - vP.z;
  float lip = 1. - smoothstep(.0, .025, under - ${num(d.lower_wall_top - W.lip)});
  float foot = smoothstep(.0, .23, vP.z - ${num(bay.floor)});
  float worn = .83 + .34 * fbm(vec2(u.x * .86, vP.z * 2.4));
  c *= mix(vec3(.31, .26, .18), vec3(.72, .61, .44), lip) * worn;
  c *= (1. - .35 * drip(u.x * 1.4, under)) * (1. - .4 * ${seam(.83, .012)});
  c *= 1. - .48 * band(under - ${num(d.lower_wall_top - W.lip)}, .019);
  shade = (.47 + .31 * lip) * (.6 + .4 * foot); sunny = .72;
  add = uBounce * vec3(.043, .038, .033) * worn * (.38 + .62 * foot);
}
else if (kind == ${INNER}) {
  bool high = vP.z > 14., outer = high && dot(n.xy, inward(vP.xy)) > .3, slope = high && n.z > .3, wall = high && !outer && !slope; float line = wall ? band(vP.z - ${UPPER.line}, .011) : 0., lean = inward(vP.xy).y;
  bool lip = vP.z > ${(W.lip - 0.005).toFixed(3)} && vP.z < 1.66; c *= (outer ? vec3(1.22, 1.14, 1.08) : slope ? vec3(1.08, .97, .9) : wall ? (vP.z > ${UPPER.line} ? vec3(.3, .24, .17) : vec3(.86, .77, .54)) * (1. - .93 * line) * exp2(lean * (lean < 0. ? 1.5 : .8)) : lip ? vec3(.68, .76, 1.08) : vP.z < ${W.lip.toFixed(2)} ? vec3(.62, .52, .28) * (1. - .8 * band(vP.z - ${(W.lip - 0.025).toFixed(3)}, .035)) : vec3(1.2, .93, .55)) * (.84 + .3 * fbm(vec2(u.x * .9, vP.z * 2.6))) * (1. - .3 * (slope || wall && vP.z > ${UPPER.line} ? 0. : wall ? ${seam(0.95, 0.008)} : ${seam(0.83, 0.012)}) * smoothstep(60., 15., far)); if (n.z < .5) { c *= 1. - .22 * drip(u.x * 1.4, (1. - u.y) * .6); shade = .85; }
  if (vP.z < ${(W.lip - 0.005).toFixed(3)}) c *= smoothstep(.95, 1.5, vP.z); if (vP.z < 1.66) c *= (1. - .85 * joint(vP.xy, far)) * mix(uSunCol.r > 0. ? mix(vec3(1.), lip ? vec3(1.05, .65, .45) : vec3(.6, .42, .25), smoothstep(20., 60., far)) : vec3(1.), lip ? vec3(1.02, .94, .74) : vec3(.85, .8, .85), clamp(rebound(vP, n, 0.) * 2.5, 0., 1.)); if (lip) shade = .65; if (outer) shade = .48; if (slope) { shade = mix(.55, .96, smoothstep(.4, .9, inward(vP.xy).y)); sunny = 1.4; }
}
else if (kind == ${BOARD}) { c *= (.95 + .08 * fbm(vec2(u.x * .4, vP.z * 6.))) * (1. - .35 * ${seam(3.2, 0.008)}); }
else if (kind == ${LED}) { c *= .6 + .2 * hash(floor(vec2(u.x / .96, vP.z / .32))); }
else if (kind == ${OUTSIDE}) {
  bool open = vP.x < 0. && vP.y < 0.;
  float leaf = fbm(vec2(u.x * 1.1, vP.z * 2.3));
  c *= open ? mix(vec3(.35, .72, .31), vec3(2.2, 2., 1.9), smoothstep(.35, .7, leaf)) : vec3(.12, .2, .22);
  shade = open ? .54 : .18; sunny = 0.;
  add = c * (uSky * .5 + uSunCol * .12) * (open ? 1. : .11);
}
else if (kind == ${BEAM}) {
  float through = vP.y > 0. ? .012 : vP.x > 0. ? .36 : .8;
  sunny = 0.; shade = .16 * through;
  add = c * (uSky * .59 + uSunCol * .1) * through * (.68 + .32 * u.y);
}
else if (kind == ${TUNNEL}) {
  bool ceiling = abs(n.z) > .5;
  float depth = ceiling ? mix(.5, GATE_DEPTH, u.y) : mix(.8, GATE_DEPTH, u.x / GATE_DEPTH);
  float rim = ceiling ? 1. : smoothstep(.01, .18, min(u.y, 1. - u.y));
  float bounce = gateLight(vP, depth) * (ceiling ? .48 : .48 + .52 * rim);
  shade = bounce * .75; sunny = 0.;
  c *= .84 + .32 * fbm(vP.xy * .8 + vP.z);
  add = c * bounce * (uSky * .17 + uBounce * .62 + uFlood * .21);
}
else if (kind == ${JAMB}) {
  c *= .86 + .26 * fbm(vec2(u.x * .8, vP.z * 1.2)); sunny = smoothstep(.05, -.05, u.x - mix(.9, .35, vP.z / 3.9)); shade = .5;
}
else if (kind == ${SIGN}) {
  vec2 p = vec2(u.x - ${(gates[0].wide / 2).toFixed(2)}, u.y - .5);
  float rows = max(inside(max(abs(p.x) - 1.48, abs(p.y - .105) - .054)), inside(max(abs(p.x) - 1.18, abs(p.y + .11) - .06)));
  c = mix(c, vec3(.092, .105, .115), rows * step(.5, dot(n.xy, inward(vP.xy)))); sunny = .8;
}
else if (kind == ${END}) { if (far < 25.5) discard; shade = .35; sunny = .3; if (u.x < 1.5) { shade *= mix(vP.z > 13. ? 16. : 12., 1., sunlit(vP)); sunny *= .7075 / (.55 + .45 * shade); } if (uSunCol.r > 0.) add = vec3(${[16, 8, 0].map((k, i) => ((dust >> k & 255) / 255) ** 2.2 / [3.5, 3.27, 2.74][i]).map(v => v.toFixed(4))}) * uSunCol * sunlit(vP); }
else if (kind == ${DARK}) { c *= .5; shade = .07; sunny = 0.; }
else if (kind == ${HOLE}) {
  vec3 look = normalize(vP - uEye);
  vec2 axis = -normalize(n.xy), right = vec2(-axis.y, axis.x);
  vec2 ray = vec2(dot(look.xy, right), look.z) * ${num(passage)} / max(dot(look.xy, axis), .01);
  vec2 start = vec2(u.x, vP.z - ${num(crossFloor)}), end = start + ray;
  const float nearWidth = ${num(inner / 2)}, farWidth = ${num(exit)}, height = ${num(lid - crossFloor)};
  // 手前から奥に向かって広がる両側の壁と、水平な天井・床のうち、先に視線の当たる面を描く。
  float side = (nearWidth - sign(ray.x) * start.x) / max(abs(ray.x) - (farWidth - nearWidth), .0001);
  float level = (ray.y > 0. ? height - start.y : start.y) / max(abs(ray.y), .0001);
  float t = clamp(min(side, level), 0., 1.);
  vec2 hit = start + ray * t;
  float dist = min(farWidth - abs(end.x), min(end.y, height - end.y));
  float seen = inside(-dist);
  float ground = step(level, side) * step(ray.y, 0.), ceiling = step(level, side) * step(0., ray.y);
  float corner = side < level ? min(hit.y, height - hit.y) : mix(nearWidth, farWidth, t) - abs(hit.x);
  float shadeIn = (.39 + .61 * smoothstep(.0, .51, corner)) * (.4 + .6 * abs(2. * t - 1.));
  float rough = .8 + .38 * fbm(vec2(t * ${num(passage)}, side < level ? hit.y : hit.x) * 1.7);
  vec3 stone = mix(vec3(.119, .111, .098), vec3(.195, .18, .147), ground) * (1. - .5 * ceiling);
  vec3 spill = uSky * (.145 + 1.07 * pow(t, 3.)) + uBounce * (.88 - .48 * t) + uIndoor * uFlood * vec3(.7, .59, .43);
  float leaf = fbm(end * 2.1);
  vec3 tree = vec3(.024, .031, .011) * (.35 + 1.3 * smoothstep(.3, .7, leaf)) * (uSky + uSunCol * .35);
  vec3 beyond = mix(tree, skyAt(max(look.z, 0.)), smoothstep(.005, .025, look.z + (leaf - .5) * .03));
  add = mix(stone * spill * shadeIn * rough, beyond, seen);
  c = vec3(0.); sunny = 0.;
}`

export const finish = `if (seatRun > 0.) sunny = mix(sunny, seatNear.x * seatSun(seatAt, sunAlong(inward(vP.xy)) * vec3(seatSide, 1., 1.), seatRun, far), seatNear.y); sunny = mix(sunny, .7, seatAway);`

const ink = { end: albedo(0x3a2f26, 1.4), whole: { 1: albedo(0x4a4030, 0.13), 2: albedo(0x2f2b28, 0.13) }, pipe: albedo(0x8d9a8f, 1.4), lamp: albedo(0xe6e6e2, 1.6), iron: albedo(0x9da1a3, 1.4) }
const long = wings.filter(wing => !wing.ends), onWing = ({ spot, lamp }, out, z) => { const { x, y } = spot(lamp, -out); return [x, y, z] }
export const pieces = {
  row_ends({ mesh }) {
    for (const { tier, ends, gloom, count, kinds, at } of benches) {
      const whole = gloom === 'whole', pan = kinds[0] === 'press_seats' ? 0.62 : tier === 1 ? 0.42 : 0.54, [first, last] = [-0.44, count - 0.56], front = (a, b) => mesh.quad(at(a, -0.12, 0), at(b, -0.12, 0), at(b, -0.12, pan), at(a, -0.12, pan), whole ? ink.whole[tier] : ink.end, END, whole ? [2, 0, 3, 0, 3, 1, 2, 1] : undefined)
      for (const i of ends) { mesh.quad(at(i, -0.18, 0), at(i, 0.22, 0), at(i, 0.18, pan), at(i, -0.18, pan), ink.end, END); if (gloom === 'ends') front(Math.max(first, Math.min(i, i + (i < 0 ? 3 : -3))), Math.min(last, Math.max(i, i + (i < 0 ? 3 : -3)))) }
      if (whole) for (let a = first; a < last - 0.1; a += 6) front(a, Math.min(last, a + 6))
    }
  },
  wing_pipes({ mesh }) { for (const wing of long) mesh.pipes.add(onWing(wing, 0.07, 0.5), onWing(wing, 0.07, wing.top(wing.lamp) - 0.3), 0.05, ink.pipe) },
  wing_lamps({ mesh }) { for (const wing of long) { const high = wing.top(wing.lamp); mesh.beam(onWing(wing, 0.08, high - 0.27), onWing(wing, 0.08, high + 0.02), 0.24, ink.lamp, KIND.concrete, 0.16) } },
  wing_rungs({ mesh }) {
    for (const { corner } of long) {
      const [[before], [tip]] = stadium.corners.lines[corner].slice(-2), way = Math.sign(tip - before), at = (u, out, z) => point(shift(tip, way * u, W.outer), W.outer - out, z)
      for (const z of [0.05, 0.45, 0.9]) [[0.3, 0], [0.3, 0.1], [0.6, 0.1], [0.6, 0]].forEach(([u, out], i, all) => { if (i) mesh.pipes.add(at(...all[i - 1], z), at(u, out, z), 0.012, ink.iron) })
    }
  }
}
