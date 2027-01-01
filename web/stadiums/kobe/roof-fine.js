import { letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { hang } from '../../src/detail/flags.js'
import { along } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'
import { mix, pairs } from './pen.js'
import { beamRail, crown, follow, lamps, mouth, ribJoint, ribLow, roof, screenAt, screenKeys, spread } from './roof.js'

const { axis, arc, tube, band, sheaves, fin, cables, keel, ribs, front, panels, short, short_rear: hind, lamps: lights, extras, screens } = roof
const OWN = { ceiling: 90, bone: 91, white: 92, band: 93, panel: 94, north: 95, south: 96, glow: 97, fin: 98, eave: 99, lamp: 100, clock: 101, board: 102, wave: 103, dark: 104, sky: 105, rib: 106, joint: 107, walk: 108, front: 109, sheave: 110, pennant: 111, plate: 112 }
const bone = (hex, light = 0.9) => [albedo(hex, light), OWN.bone], white = (hex, light = 1.25) => [albedo(hex, light), OWN.white], dark = hex => [albedo(hex, 0.8), OWN.dark], lamp = hex => [albedo(hex, 1), OWN.lamp], plain = (hex, light = 1.2) => [albedo(hex, light), KIND.plain]
export const looks = {
  roof_tube: white(0xe6e9ea), roof_ledge: bone(0xa2abae), roof_band: [albedo(0xdcdee0, 1.6), OWN.band], roof_band_edge: white(0xeceff0), roof_band_back: dark(0x62635e), roof_trough: white(0x5e5f5e), roof_track: white(0x9c8468), roof_sheave: [albedo(0xeef0ee, 1.25), OWN.sheave], roof_fin: [albedo(0xd6dadc, 1.1), OWN.fin],
  roof_keel: bone(0x787b75), roof_rib: [albedo(0xa3a69f, 0.9), OWN.rib], roof_skylight: [albedo(0xc6cdd2, 0.9), OWN.sky], roof_walk: [albedo(0x91938c, 0.9), OWN.walk], roof_ceiling: [albedo(0xc6cbc2, 1), OWN.ceiling], roof_rear_truss: bone(0x9a9c95), roof_rear_cladding: [albedo(0x7d8b8e, 1.3), OWN.wave],
  mast_column: [albedo(0xa3a5a2, 0.42), OWN.bone], mast_foot: [albedo(0x9c2836, 1.2), OWN.bone], mast_arm: bone(0xa3a69f), mast_leg: bone(0xa3a69f), roof_corner_gap: dark(0x6c695b), roof_corner_brace: bone(0x8b8d86),
  roof_front_truss: [albedo(0xeceeea, 1.25), OWN.front], roof_front_walk: bone(0x5e6b78), roof_front_deck: [albedo(0xd6d7cf, 1.43), OWN.panel], roof_panel_mid: [albedo(0xe0e1e0, 1.75), OWN.panel], roof_panel_top: [albedo(0xe0e1e0, 1.75), OWN.panel], roof_panel_post: white(0xe8eae6), roof_panel_eave: white(0xe4e7e6), roof_panel_shadow: dark(0x666663), roof_panel_brace: white(0xe2e4e0), roof_panel_gutter: white(0xdfe4e6), roof_panel_carriage: bone(0x9a9c98),
  roof_ns_rib: bone(0xd0cec2), roof_north_ceiling: [albedo(0xd0c4ac, 0.59), OWN.north], roof_south_deck: [albedo(0x3a3b38, 0.22), OWN.south], roof_south_glow: [albedo(0xd2d0c8, 1.23), OWN.glow], roof_south_purlin: bone(0xaeaca2), roof_south_brace: bone(0xd7d5c9), roof_ns_rear_truss: bone(0xc5c2b7), roof_ns_glow: [albedo(0xdfe6e6, 1), OWN.glow], roof_ns_back: [albedo(0x55554f, 0.8), OWN.wave], roof_ns_eave: [albedo(0xa8a090, 0.4), OWN.eave],
  lamp_beam: lamp(0xd6d8d2), lamp_rib: lamp(0x2c3440), lamp_corner_leg: bone(0x8a887c), lamp_corner_rear: lamp(0xcfd1cc), roof_speaker_leg: bone(0x8f928f), roof_speaker_front: dark(0x232425), roof_speaker_white: white(0xe0e2e0),
  screen_box: plain(0x101214), screen_clock: [albedo(0x14181f, 1.2), OWN.clock], screen_ad: [albedo(0xe4e7e6, 1.3), OWN.board], screen_name: [albedo(0xe9ecea, 1.3), OWN.board], screen_support: plain(0x7c7f7c)
}

const f = v => v.toFixed(3), [mid, top] = [panels.mid, panels.top], half = short.half
const slots = ribs.faces.map(([a, b]) => {
  const x = (a + b) / 2, [, y, z] = ribJoint(x, 1, 1)
  return `vec3(${f(x)}, ${f((b - a) / 2)}, ${f((z - crown(x) - keel.high) / (y - keel.y))})`
})
export const head = `
float roofCrown(float x) { return ${f(arc.top - arc.radius)} + sqrt(max(${f(arc.radius ** 2)} - x * x, 0.)); }
float roofBow(vec2 z, float y) { return mix(z.x, z.y, min(y * y / ${f(half * half)}, 1.3)); }
float roofSun(vec3 p) {
  if (uSunCol.r <= 0.) return 0.; vec2 q = vec2(p.x, p.y - ${f(axis)}), way = max(-uSun.xy, vec2(.05)); float rise = uSun.z, lit = 1., high = roofCrown(min(abs(q.x), ${f(front.x)}));
  bool over = abs(q.y) > ${f(tube.y - 0.6)} && abs(q.x) < ${f(front.x)} && p.z > high + ${f(band.low - 0.5)};
  float t = (q.x + ${f(mouth)}) / way.x, y = abs(q.y - way.y * t), z = p.z + rise * t; if (t < 0.) { if (!over) return 0.; } else lit *= max(smoothstep(-.2, .2, z - roofBow(${`vec2(${top.high.map(f)})`}, y) - .3), smoothstep(${f(top.end)}, ${f(top.end + 1)}, y));
  if (over) return q.y > 0. || p.z > high + ${f(band.high)} ? lit : 0.;
  t = (q.y + ${f(fin.y)}) / way.y; if (t < 0.) return 0.; lit *= smoothstep(-.2, .2, p.z + rise * t - roofCrown(min(abs(q.x - way.x * t), 90.)) - ${f(fin.high)});
  if (q.y > ${f(tube.y)}) { t = (q.y - ${f(tube.y)}) / way.y; lit *= smoothstep(.2, -.2, p.z + rise * t - roofCrown(min(abs(q.x - way.x * t), 90.))); }
  if (q.x > ${f(mouth)}) {
    t = (q.x - ${f(mouth)}) / way.x; y = abs(q.y - way.y * t); z = p.z + rise * t; if (p.z < ${f(top.low[0])}) lit *= smoothstep(.2, -.2, z - roofBow(${`vec2(${top.low.map(f)})`}, y));
    if (q.x > ${f(mid.x)} && p.z < ${f(mid.low[0])}) { t = (q.x - ${f(mid.x)}) / way.x; y = abs(q.y - way.y * t); z = p.z + rise * t; lit *= smoothstep(.2, -.2, z - roofBow(${`vec2(${mid.low.map(f)})`}, y)); }
    if (q.x > ${f(front.x + 0.4)}) { t = (q.x - ${f(front.x)}) / way.x; lit *= smoothstep(.2, -.2, p.z + rise * t - ${f(front.low)}); }
  }
  return lit;
}
vec3 roofPitch(vec3 p) { return uBounce * vec3(6., 5.8, 5.2) * mix(1., .16, smoothstep(.6, 1., uFlood)) * (uSunCol.r > 0. ? mix(.78, 1.05, smoothstep(-30., 30., p.y * .6 + p.x)) : 1.); }
vec3 roofLit(vec3 p, vec3 n, float open_) {
  float out_ = max(max(abs(p.y - ${f(axis)}) - ${f(tube.y)}, abs(p.x) - ${f(mouth)}), 0.), deep = clamp(out_ / 50., 0., 1.), low = .5 - .5 * n.z, face = max(dot(n.xy, inward(p.xy)), 0.), rim = smoothstep(9., 0., out_);
  return roofPitch(p) * (.05 + .2 * low + .36 * face) * mix(1., .42, sqrt(deep)) + mix(uSky, vec3(uSky.g), mix(.9, .55, open_)) * rim * open_ * (.09 + .34 * face + .7 * max(n.z, 0.)) + vec3(1., 1., .94) * uFlood * mix(1., .6, smoothstep(.9, 1.4, uFlood)) * (.022 + .05 * low + .12 * face) * mix(1., .55, deep);
}
vec3 roofHour(vec3 noon, vec3 grey, vec3 evening, float night) { return uSunCol.r > 0. ? noon : uFlood > .6 ? vec3(night) : uFlood > .3 ? evening : grey; }
vec3 roofThrough(vec3 p) { return vec3(1.04, 1., .92) * uSky.g * smoothstep(64., 80., -p.x) * step(abs(p.y), 42.) * .3; }
vec3 steelNormal(vec3 p, vec3 n, float v, vec2 dx, vec2 dy) {
  vec3 across = dFdx(p) * dy.x - dFdy(p) * dx.x;
  float scale = sign(dx.y * dy.x - dy.y * dx.x) * inversesqrt(max(1.e-20, dot(across, across)));
  return v > 1.25 ? normalize(n + across * ((v - 2.) * scale)) : n;
}
float steelShadow(float v) { return v < 0. ? .48 + .39 * smoothstep(0., .37, min(-v, v + 1.)) : 1.; }
vec3 ribSlot(float x) {
  vec3 a = ${slots[0]}, b = ${slots[1]}, d = ${slots[2]};
  vec3 slot = abs(x) < .5 * (a.x + b.x) ? a : abs(x) < .5 * (b.x + d.x) ? b : d;
  slot.x = sign(x) * slot.x - x;
  return slot;
}
float ribSun(vec3 p, vec3 slot) {
  if (uSunCol.r <= 0.) return 0.;
  float y = p.y - ${f(axis)}, gap = roofCrown(p.x) + ${f(keel.high)} + (abs(y) - ${f(keel.y)}) * slot.z - p.z;
  float slope = uSun.z - sign(y) * uSun.y * slot.z + uSun.x * p.x / ${f(arc.radius)};
  float hit = abs(uSun.x * max(0., gap) / max(.1, slope) - slot.x);
  return (1. - smoothstep(slot.y - .25, slot.y + .25, hit)) * ${f(roof.through.roof_skylight)} * .24;
}
vec3 ribLight(vec3 slot, vec3 n, vec3 v) {
  vec2 opening = normalize(vec2(slot.x, 1.75)); vec3 ray = reflect(-v, n);
  float facing = max(0., dot(n.xz, opening));
  float glint = max(0., dot(ray.xz, opening)) / max(.01, length(ray.xz));
  vec3 sky = mix(uSky, vec3(uSky.g), .8) * (uSunCol.r > 0. ? 1. : .18);
  return sky * (.08 + .76 * facing + 2.1 * pow(glint, 18.) * smoothstep(.02, .36, ray.z));
}
float roofShelter(vec3 p) {
  float outer = smoothstep(${f(ribs.faces[1][0])}, ${f(ribs.faces[2][1])}, abs(p.x));
  return (1. - .25 * outer) * (uSunCol.r <= 0. && uFlood < .3 ? .76 : 1.);
}`

const hung = 'add = c * roofLit(vP, n, .3); shade = 0.;', bright = 'add = c * roofLit(vP, n, 1.); shade = 0.;', own = 'add = c * lit_; shade = 0.;', line = (at, thick) => `band(fract(${at}) - .5, ${thick})`
export const kinds = `if (kind == ${OWN.pennant}) {
  if (uBanner < .5) discard;
  vec2 edge = min(u, 1. - u);
  float seam = band(min(edge.x * .6, edge.y) - .026, .009);
  float ridge = sin(u.x * 19. + noise(vec2(u.x * 7., 1. + u.y)) * 1.3);
  vec2 center = (u - .5) * vec2(1., 1.67);
  float face = 1. - smoothstep(.231, .248, length(center));
  float stripes = .6 + .4 * smoothstep(.16, .4, abs(fract(center.y * 8. + .5) - .5));
  c = mix(c, c.r > c.g * 1.5 ? vec3(.61, .58, .52) : vec3(.078, .093, .15), face * stripes * .7);
  c *= (.92 + .12 * ridge) * (1. - .22 * seam);
  sunny = .38; shade = .87; add = c * (uSky * .17 + uBounce * .4 + .11 * uFlood);
} else if (kind == ${OWN.ceiling} || kind == ${OWN.north}) {
  bool north = kind == ${OWN.north}; vec3 lit_ = roofLit(vP, n, .3) * mix(.55, 1., smoothstep(-.5, 5., u.y)); vec2 cell = vec2(u.x + .5, u.y / .83 + .5), px = fwidth(cell), blur = 1. - smoothstep(vec2(.3), vec2(.8), px);
  float front_ = smoothstep(-.1, .5, dot(normalize(uEye.xy - vP.xy), inward(vP.xy))), seam = mix(.03, band(fract(cell.x) - .5, north ? .035 : .024), blur.x), step_ = mix(.14, band(fract(cell.y) - .5, .1), blur.y) * mix(.08, .9, front_);
  float dash_ = north ? 1. : mix(mix(.85, .35 + .65 * step(.22, fract(cell.y)), blur.y), 1., front_); c *= (.74 + .14 * fbm(vP.xy * .45)) * mix(1., .95 + .1 * hash(floor(cell + .5)), blur.y);
  c *= mix(1., north ? .12 : .18, max(seam * dash_, step_)) * mix(1., .86 + .28 * fract(cell.y + .5), front_ * blur.y);
  if (!north) {
    vec3 slot = ribSlot(vP.x);
    float gap = abs(slot.x) - slot.y;
    c *= (.76 + .24 * smoothstep(0., .73, gap)) * roofShelter(vP);
    lit_ *= mix(vec3(.96), vec3(1.32, 1.23, 1.18), smoothstep(-.45, .35, -dot(normalize(uEye.xy - vP.xy), inward(vP.xy))));
  }
  if (uFlood > .6) lit_ *= vec3(.46, .41, .48);
  else if(!north)lit_*=mix(vec3(.79,.823,.861),vec3(.49,.476,.497),front_)*(.985+.05*pore(vP.xy*.24));
  ${own}
}
else if (kind == ${OWN.rib} || kind == ${OWN.joint}) {
  n = steelNormal(vP, n, u.y, ux, uy);
  vec3 slot = ribSlot(vP.x);
  c *= steelShadow(u.y) * (1.075 + .065 * fbm(vP.xy * .6 + vP.z));
  if (kind == ${OWN.joint}) {
    vec2 grid = u * vec2(4., 3.), local = fract(grid) - .5;
    float clear = 1. - smoothstep(.35, 1., max(fwidth(grid.x), fwidth(grid.y)));
    c *= .88 - .6 * clear * (1. - smoothstep(.1, .24, length(local)));
  }
  if (uFlood > .6) c *= vec3(.6, .57, .64);
  add = c * (roofLit(vP, n, .3) + ribLight(slot, n, normalize(uEye - vP))) * roofShelter(vP);
  shade = 0.; sunny = ribSun(vP, slot);
}
else if (kind == ${OWN.walk}) {
  vec2 g = u / vec2(.08, .14), fine = 1. - smoothstep(vec2(.25), vec2(.8), fwidth(g));
  vec2 bar = mix(vec2(.22, .16), vec2(${line('g.x', '.22')}, ${line('g.y', '.16')}), fine);
  float rim = smoothstep(.27, .37, abs(u.x)), hole = (1. - bar.x) * (1. - bar.y);
  float view = abs(dot(n, normalize(uEye - vP)));
  vec3 through = mix(uSky, vec3(uSky.g), .8) * ${f(roof.through.roof_skylight)} * (.18 + .36 * view);
  vec3 steel = roofLit(vP, n, .3);
  add = c * mix(mix(steel * 1.82, steel * .56 + through, hole), steel * 1.25, rim);
  shade = 0.; sunny = 0.;
}
else if (kind == ${OWN.plate}) {
  vec2 q = u * vec2(6., 3.), local = fract(q) - .5;
  float bolt = (1. - smoothstep(.085, .215, length(local))) * (1. - smoothstep(.29, .94, max(fwidth(q.x), fwidth(q.y))));
  c *= 1. - .52 * bolt * abs(n.y) + .08 * u.y;
  add = c * (roofLit(vP, n, .32) + roofThrough(vP));
  shade = 0.; sunny = roofSun(vP);
}
else if (kind == ${OWN.bone}) {
  n = steelNormal(vP, n, u.y, ux, uy);
  c *= steelShadow(u.y) * (1.2 + .15 * fbm(vP.xy * .8 + vP.z));
  add = c * (roofLit(vP, n, .3) + roofThrough(vP)); shade = 0.; sunny = roofSun(vP);
}
else if (kind == ${OWN.white} || kind == ${OWN.front}) {
  n = steelNormal(vP, n, u.y, ux, uy);
  c *= steelShadow(u.y) * (uFlood > .95 ? .5 : .88);
  ${bright} sunny = roofSun(vP);
  if (kind == ${OWN.front}) {
    float back = smoothstep(${f(front.x)}, ${f(front.back)}, abs(vP.x));
    add *= vec3(1., 1.03, 1.11) * (1. - .32 * back);
    vec3 sky = mix(uSky, vec3(uSky.g), .81);
    float up = max(0., n.z), open = 1. - back;
    add += c * sky * open * (.08 + .14 * up + .3 * abs(n.x)) * (uSunCol.r > 0. ? 1. : .16);
  }
}
else if (kind == ${OWN.dark}) { c *= .8 + .4 * noise(vP.xy * .9); ${hung} sunny = roofSun(vP); }
else if (kind == ${OWN.sky}) {
  c *= steelShadow(u.y); ${hung}
  add += c * mix(uSky, vec3(uSky.g), .8) * (.11 + .67 * abs(n.x)) * (uSunCol.r > 0. ? 1. : .15); sunny = 0.;
}
else if (kind == ${OWN.sheave}) {
  vec3 x = vec3(${sheaves.list.map(([x]) => f(x))});
  float p = abs(vP.x), mid = p < .5 * (x.y + x.z) ? x.z : p < .5 * (x.x + x.y) ? x.y : x.x;
  vec2 q = vec2(p - mid, vP.z - roofCrown(mid) - ${f(sheaves.foot + 0.8)});
  float r = length(q), edge = max(.012, fwidth(r));
  float hub = 1. - smoothstep(.16 - edge, .16 + edge, r);
  float ring = 1. - smoothstep(.035 - edge, .035 + edge, abs(r - .16));
  c *= (.79 + .18 * smoothstep(-.22, .44, q.y)) * (1. - (.41 * hub + .48 * ring) * abs(n.y) * step(x.y, mid));
  ${bright} sunny = roofSun(vP);
}
else if (kind == ${OWN.band}) {
  float id = floor(u.x), clear = 1. - smoothstep(.23, .8, fwidth(u.x));
  float seam = ${line('u.x + .5', '.022')}, lip = ${line('u.x + .47', '.028')};
  c *= (.97 + .06 * hash(vec2(id, sign(vP.y)))) * (1. + clear * (.14 * lip - .4 * seam));
  c *= (.975 + .05 * fbm(vec2(u.x * .7, u.y * 3.))) * (.93 + .16 * u.y) * (1. - .18 * smoothstep(.959, 1., u.y));
  c *= roofHour(vec3(1.06, 1.13, 1.31), vec3(1.4, 1.36, 1.34), vec3(1.6, 1.54, 1.4), .14);
  ${bright} sunny = roofSun(vP);
}
else if (kind == ${OWN.fin}) { float fine = 1. - smoothstep(.15, .5, fwidth(u.x) / .3); c *= (1. - .3 * fine * ${line('u.x / .3', '.4')}) * roofHour(vec3(1.), vec3(1.8), vec3(1.4), .2); ${bright} if (vP.y < 0.) add *= 1.6; sunny = roofSun(vP); }
else if (kind == ${OWN.panel}) {
  float px = fwidth(u.x) / .25, wave = sin(u.x / .25 * 6.2832), fine = 1. - smoothstep(.25, .7, px); bool under_ = abs(n.z) > .5; c *= (.96 + .08 * fbm(vec2(u.x * .4, vP.z))) * (1. - .16 * fine * (.5 + .5 * wave));
  if (under_) c *= mix(.5, 1., u.y); else { c *= 1. - .25 * band(u.y - .97, .05); n = normalize(n + vec3(0., .35 * fine * cos(u.x / .25 * 6.2832), 0.)); } c *= roofHour(vec3(1.), vec3(1.7, 1.55, 1.35), vec3(1.4, 1.34, 1.2), .2); ${bright} sunny = under_ ? 0. : roofSun(vP);
}
else if (kind == ${OWN.south} || kind == ${OWN.glow}) {
  bool deck = abs(n.z) > .4;
  vec2 g = deck ? vec2(u.x / ${f(short.bay / 6)}, vP.x / .6) : vec2(u.x / 1.1, vP.z / .62);
  vec2 lines = vec2(${line('g.x + .5', '.078')}, ${line('g.y + .5', '.105')});
  lines = mix(lines, vec2(.078, .105), smoothstep(vec2(.33), vec2(.96), fwidth(g)));
  float grid = max(lines.x, lines.y), fine = 1. - smoothstep(.28, .8, fwidth(u.x) / .12);
  float folds = .96 + .11 * fine * cos(6.2832 * u.x / .12);
  if (kind == ${OWN.south}) {
    c *= (.77 + .4 * noise(u * .6)) * mix(folds, 2.6, grid);
    ${hung} sunny = 0.;
  } else {
    float opening = smoothstep(73., 77., abs(vP.x));
    vec3 through = mix(uSky, vec3(uSky.g), .85) * mix(.6, 2.6, opening) * (uSunCol.r > 0. ? 1.6 : .12);
    if (deck) through *= vec3(.91, .86, .74) * (.78 + .44 * opening);
    add = c * (through * folds * (.8 + .3 * fbm(vP.xy * .35)) + roofLit(vP, n, 1.) * (uFlood > .5 ? .12 : .4)) * mix(1., .14, grid);
    shade = 0.; sunny = 0.;
  }
}
else if (kind == ${OWN.wave}) { float fine = 1. - smoothstep(.25, .7, fwidth(u.x) / .3); c *= (.9 + .2 * noise(vec2(u.x * .5, 3.))) * (1. - .35 * fine * ${line('u.x / .3', '.45')}); ${hung} sunny = 0.; }
else if (kind == ${OWN.eave}) { c *= (.94 + .12 * fbm(vP.xy * .4)) * (1. - .18 * ${line('vP.y / 3.4', '.012')}); ${hung} add *= .8; sunny = roofSun(vP); }
else if (kind == ${OWN.lamp}) {
  vec2 e = abs(u - .5); float edge = max(e.x, e.y), px = max(.015, fwidth(edge));
  float glass = 1. - smoothstep(.44 - px * .5, .44 + px * .5, edge);
  float rim = 1. - smoothstep(.018 - px * .5, .018 + px * .5, abs(edge - .464));
  vec3 body = u.x > 1.5 ? vec3(.09, .092, .09) * (.78 + .33 * u.y) : c * (.28 + glass * (.54 + .3 * u.y) + .85 * rim);
  add = body * (roofLit(vP, n, 1.) + mix(uSky, vec3(uSky.g), .3) * .12);
  if (uFlood > .3 && u.x < 1.5) add += glass * vec3(2.3, 2.35, 2.25) * min(1., uFlood * 1.4) * mix(1.15, .75, smoothstep(.1, .45, length(e)));
  c = vec3(0.);
}
else if (kind == ${OWN.clock}) {
  bool on = uFlood > .3 || uSunCol.r > 0.; vec3 ink = vec3(.62, .64, .62), glow_ = vec3(0.); float e = fwidth(u.x);
  for (int i = 0; i < 2; i++) {
    vec2 q = (u - vec2(${f(screens.dial_at)}, i < 1 ? ${f(screens.dials[0][0])} : ${f(screens.dials[1][0])})) / (i < 1 ? ${f(screens.dials[0][1] / 2)} : ${f(screens.dials[1][1] / 2)}); q.y = -q.y; float r = length(q), a = atan(q.x, q.y); if (r > 1.1) continue;
    float tick = band(fract(a * 6. / 3.1416 + .5) - .5, .13) * step(.74, r) * step(r, .97), five = band(fract(a * 30. / 3.1416 + .5) - .5, .16) * step(.9, r) * step(r, .97), hand;
    if (i < 1) { vec2 h = vec2(sin(5.2), cos(5.2)), m = vec2(sin(1.), cos(1.)); hand = max(band(dot(q, vec2(h.y, -h.x)), .1) * step(0., dot(q, h)) * step(dot(q, h), .5), band(dot(q, vec2(m.y, -m.x)), .07) * step(0., dot(q, m)) * step(dot(q, m), .78)); tick = max(tick, five * .5); }
    else { float open_ = 1. - step(-1.5708, a) * step(a, 0.); hand = band(r - .8, .05) * open_; tick *= open_; hand = max(hand, band(q.x, .06) * step(0., q.y) * step(q.y, .75)); }
    glow_ = max(glow_, ink * max(tick, hand));
  }
  vec2 d = (u - vec2(${f(screens.digits[0])}, ${f(6.8 - screens.digits[3])})) / vec2(${f(screens.digits[1] - screens.digits[0])}, ${f(screens.digits[3] - screens.digits[2])}); if (uFlood > .3 && max(abs(d.x - .5), abs(d.y - .5)) < .5) { float s = floor(d.x * 4.), x = fract(d.x * 4.), seg = s > .5 && s < 1.5 ? band(x - .5, .16) * max(band(d.y - .32, .14), band(d.y - .68, .14)) : max(max(band(x - .2, .15), band(x - .8, .15)), max(band(d.y - .08, .13), band(d.y - .92, .13))) * step(.12, x) * step(x, .88); glow_ = max(glow_, vec3(1.1, .3, .12) * seg); }
  add = glow_ * (on ? (uSunCol.r > 0. ? .55 : .8) : .3); c *= .9;
}
else if (kind == ${OWN.board}) { c *= .96 + .06 * fbm(vP.xy + vP.z); add = c * (uBounce * .5 + vec3(.97, 1., .9) * uFlood * .16); shade = .8; }`

const steel = (hex, light = 0.9) => albedo(hex, light), grey = steel(0xa3a69f), pale = albedo(0xeceeea, 1.25), black = steel(0x2b2d2c), blue = steel(0x6d7a86), sides = [-1, 1], four = sides.flatMap(sx => sides.map(sy => [sx, sy])), up = ([x, y, z], h) => [x, y, z + h]
const at = ([sx, sy]) => ([x, Y, z]) => [sx * x, axis + sy * Y, z], line3 = (mesh, points, thick, colour, kind = OWN.bone, high = thick) => { for (const [p, q] of pairs(points)) mesh.beam(p, q, thick, colour, kind, high) }
const railing = (mesh, points, heights, gap, thick, colour, kind = OWN.bone) => { for (const h of heights) line3(mesh, points.map(p => up(p, h)), thick, colour, kind); for (const p of along(points, gap)) mesh.beam(p, up(p, Math.max(...heights)), thick, colour, kind) }
const plate = (mesh, [x, y, z], [w, d, h], colour, kind) => mesh.box([x, y, z], [w / 2, 0, 0], [0, d / 2, 0], [0, 0, h / 2], colour, kind)
const lattice = (mesh, p, q, n, high, thick, colour) => { const on = (k, h) => up(p.map((v, i) => mix(v, q[i], k)), h); for (const h of [0, high]) mesh.beam(on(0, h), on(1, h), thick, colour, OWN.bone); for (let i = 0; i < n; i++) { mesh.beam(on(i / n, i % 2 ? high : 0), on((i + 1) / n, i % 2 ? 0 : high), thick * 0.7, colour, OWN.bone); mesh.beam(on(i / n, 0), on(i / n, high), thick * 0.7, colour, OWN.bone) } }

export const pieces = {
  roof_flag({ mesh }) {
    const y = axis + keel.y, half = .825
    for (const [i, colour] of [0x971531, 0xe4e5df, 0xf5c923, 0xe9e5e1].entries()) {
      const x = (i - 1.5) * 3.6, z = crown(x) + keel.low - keel.low_size[1] / 2 - .18
      for (const sign of [-1, 1]) {
        const px = x + sign * .64
        mesh.pipes.add([px, y, z], [px, y, z + .28], .017, 0x747579)
      }
      mesh.pipes.add([x - half - .06, y, z], [x + half + .06, y, z], .038, 0xaeafaf)
      hang(mesh, [x - half, y, z], [x + half, y, z], 2.75, colour, { kind: OWN.pennant })
    }
  },
  lamp_beam_stay({ mesh }) {
    const base = x => crown(x) + tube.wide, y = lights.beam.y
    for (const sy of sides) {
      const put = (x, z) => [x, axis + sy * y, z]; mesh.beam(put(0, base(0)), put(0, crown(0) + band.low + 0.1), 0.28, pale, OWN.white)
      for (const sx of sides) for (const x of [5.13, 10.2, 13.25, 18.38, 23.5, 28.62, 33.7, 36.8]) for (const dx of [-0.6, 0.6]) mesh.beam(put(sx * x, base(x)), put(sx * (x + dx), crown(x + dx) + band.low + 0.1), 0.15, pale, OWN.white)
      for (const sx of sides) for (const list of lights.beam.x) {
        const pos = at([sx, sy])
        line3(mesh, [list[0] - 0.4, list.at(-1) + 0.4].map(x => pos(beamRail(x))), 0.1, pale, OWN.white)
        for (const x of new Set([list[0], list.at(-1)])) {
          const [dx, Y, z] = beamRail(x)
          mesh.beam(pos([dx, Y, base(x) - 0.03]), pos([dx, Y, z]), 0.09, grey, OWN.bone)
        }
      }
    }
  },
  roof_cable({ mesh }) {
    for (const where of four) for (const k of [0, 1, 2]) for (const [a, b] of pairs(spread(sheaves.list[2 - k]?.[0] ?? 2.55, cables.to, 8))) mesh.tube(...[a, b].map(x => at(where)([x, cables.y + k * 0.3, crown(x) + cables.up + 0.1 * k])), 0.03, black, OWN.white, 4)
    for (const where of four) for (const x of cables.clamps) plate(mesh, at(where)([x, cables.y + 0.2, crown(x) + cables.up - 0.35]), [0.7, 0.9, 0.7], pale, OWN.white)
  },
  roof_keel_walk({ mesh }) {
    const [Y, rise] = keel.walk
    for (const where of four) { const put = (x, y, h) => at(where)([x, y, crown(x) + h]), xs = spread(0, 56, 14); for (const [a, b] of pairs(xs)) mesh.quad(put(a, Y, rise), put(b, Y, rise), put(b, Y + 0.8, rise), put(a, Y + 0.8, rise), steel(0x6a6b66), OWN.bone); railing(mesh, xs.map(x => put(x, Y + 0.8, rise)), [0.55, 1.1], 2, 0.05, grey) }
  },
  roof_walk_rail({ mesh }) {
    const { wide, up: rise, rail, gap } = ribs.walk
    for (const where of four) for (const [a, b, n] of ribs.faces) {
      const place = at(where), span = spread(0, 1, n + 1)
      const edge = (k, side) => {
        const [x, Y, z] = ribLow((a + b) / 2, k)
        return place([x + side * wide / 2, Y, z + rise])
      }
      for (const side of sides) {
        const points = span.map(k => edge(k, side))
        railing(mesh, points, rail, gap, 0.05, blue)
        line3(mesh, points, 0.06, grey, OWN.bone, 0.14)
      }
      for (const k of span) {
        const ends = [a, b].map(x => place(ribLow(x, k)))
        line3(mesh, [ends[0], ...sides.map(side => up(edge(k, side), -0.07)), ends[1]], 0.09, grey, OWN.rib, 0.14)
      }
    }
  },
  roof_front_rail({ mesh }) { for (const [sx, sy] of four) for (const x of front.walk.x) railing(mesh, [0, front.end].map(Y => at([sx, sy])([x, Y, front.walk.z])), [0.55, 1.1], 1.7, 0.05, blue) },
  roof_plate({ mesh }) {
    const step = front.bay / 2, rise = Y => front.top[0] - (front.top[0] - front.top[1]) * (Y / half) ** 2, drop = Y => hind.top[1] - (hind.top[1] - hind.top[2]) * (Y / half) ** 2
    for (const where of four) for (let k = 0; k < 12; k++) {
      const Y = k * step, low = k % 2 === 0; if (!k && where[1] < 0) continue; plate(mesh, at(where)([front.x - 0.03, Y, low ? front.low + 0.25 : rise(Y) - 0.4]), [0.45, front.plate, 0.75], pale, OWN.white)
      if (low) plate(mesh, at(where)([hind.low[0], Y, hind.low[1]]), [0.44, 1.1, 0.8], grey, OWN.bone); else plate(mesh, at(where)([hind.top[0], Y, drop(Y) - 0.2]), [0.4, 1, 0.7], grey, OWN.bone)
    }
    // 弓なりの桁。下弦材の両側で斜材を挟む。接合板は斜材に沿って上にすぼまる。
    const [wide, deep] = keel.low_size, iron = steel(0x818781)
    for (const where of four) {
      const to = at(where)
      for (const x of roof.nodes.slice(1)) {
        const z = crown(x) + keel.low
        for (const d of sides) {
          const y = keel.y + d * wide / 2
          const face = h => [[-.69, -.27], [.69, -.27], [.38, .57], [-.38, .57]].map(([dx, dz]) => to([x + dx, y + d * h, z + dz]))
          const a = face(-.015), b = face(.043)
          mesh.quad(...b, iron, OWN.plate)
          mesh.quad(...a.toReversed(), iron, OWN.plate)
          for (let i = 0; i < 4; i++) {
            const j = (i + 1) % 4
            mesh.quad(a[i], a[j], b[j], b[i], iron, OWN.bone)
          }
        }
      }
      for (const [a, b] of pairs(roof.nodes)) {
        const atChord = x => to([x, keel.y, crown(x) + keel.low - deep / 2])
        mesh.beam(atChord(a), atChord(b), wide + .082, grey, OWN.bone, .052)
      }
    }
    for (const where of four) for (const [a, b, n] of ribs.faces) for (const x of [a, b]) {
      const joints = Array.from({ length: n + 1 }, (_, i) => at(where)(ribJoint(x, i, n)))
      const r = ribs.diagonal / 2
      for (const [p, q] of pairs(joints)) for (const [from, to] of [[p, q], [q, p]]) {
        const dy = to[1] - from[1], dz = to[2] - from[2], length = Math.hypot(dy, dz), y = dy / length, z = dz / length
        const mid = [from[0], from[1] + y * 0.51, from[2] + z * 0.51]
        mesh.box(mid, [r + 0.02, 0, 0], [0, -z * r, y * r], [0, y * 0.16, z * 0.16], grey, OWN.joint)
      }
    }
  },
  roof_ns_web({ mesh }) {
    const zs = short.line, r = short.rib / 2
    const height = (X, Y) => follow(zs, X) - short.fall * (Y / half) ** 2
    for (const sx of sides) for (let k = -5; k <= 5; k++) {
      const points = spread(zs[0][0], zs.at(-1)[0], 16).map((X, i) => {
        const Y = k * short.bay + (i % 2 ? r : -r)
        return [sx * X, axis + Y, height(X, Y)]
      })
      line3(mesh, points, 0.1, steel(0x8f8c80))
    }
    for (let k = -5; k < 5; k++) {
      const Y = (k + 0.5) * short.bay
      const points = zs.slice(1).map(([X]) => [-X, axis + Y, height(X, Y) + short.deck - 0.07])
      line3(mesh, points, 0.11, grey, OWN.bone, 0.15)
    }
  },
  lamp_rib_spot({ mesh }) {
    for (const [x, Y] of lights.rib.spots) { const k = (Y - keel.y) / 45, [, , z] = ribLow(x, k), put = at([-1, -1]); plate(mesh, put([x - 0.6, Y, z + 1.1]), [0.8, 1.1, 0.8], black, OWN.dark); mesh.tube(put([x - 0.9, Y + 0.8, z + 1]), put([x - 0.7, Y + 1.1, z + 1.2]), 0.2, pale, OWN.white, 8) }
  },
  lamp_frame({ mesh }) {
    const { gap, frames } = lights.leg, edge = gap / 2 + 0.1
    for (const where of four) for (const [x, Y, z, n] of frames) { const w = n * gap / 2 + 0.1, put = (dx, dz) => at(where)([x + dx, Y + 0.35, z + dz]); for (const h of [-edge - 0.35, 0, edge + 0.35]) mesh.beam(put(-w, h), put(w, h), 0.09, grey, OWN.bone); for (const dx of [-w, w]) mesh.beam(put(dx, -edge - 0.35), put(dx, 2.6), 0.09, grey, OWN.bone) }
  },
  lamp_corner_shelf({ mesh }) { const [p, q] = lights.back.spots; for (const where of four) for (const dy of [0, 0.7]) lattice(mesh, ...[p, q].map(([x, Y, z]) => at(where)([x, Y - dy, z - lights.back.spot / 2 - lights.back.shelf])), 12, lights.back.shelf, 0.1, grey) },
  lamp_corner_spot({ mesh }) {
    const [p, q] = lights.back.spots
    for (const where of four) for (const k of spread(0, 1, lights.back.groups)) {
      const [x, Y, z] = at(where)(p.map((v, i) => mix(v, q[i], k))), w = 0.28, low = z - 0.6; plate(mesh, [x, Y, low + 0.1], [0.6, 0.5, 0.2], black, OWN.bone)
      for (const d of [-w, w]) mesh.beam([x + d, Y, low + 0.2], [x + d, Y, z + 0.35], 0.07, pale, OWN.white); mesh.tube([x, Y, z - 0.25], [x - where[0] * 0.12, Y - where[1] * 0.18, z + 0.6], 0.2, black, OWN.bone, 8)
    }
  },
  roof_equipment_truss({ mesh }) { const [p, q] = extras.truss; for (const dx of [0, 0.6]) lattice(mesh, ...[p, q].map(([x, y, z]) => [-x - dx, y, z]), 14, 0.6, 0.09, black) },
  roof_nozzle({ mesh }) {
    const [x, y, z, wide, long] = extras.nozzle, r = wide / 2, white_ = pale
    mesh.tube([-x, y, z], [-x + long, y, z - 0.25], r, white_, OWN.white, 14); const [mx, mz] = [-x + long + 0.01, z - 0.25]; for (let i = 0; i < 12; i++) { const [a, b] = [i, i + 1].map(v => v / 12 * Math.PI * 2), rim = (t, s) => [mx, y + Math.cos(t) * s, mz + Math.sin(t) * s]; mesh.quad(rim(a, 0.275), rim(b, 0.275), rim(b, r), rim(a, r), white_, OWN.white); mesh.quad([mx, y, mz], rim(a, 0.275), rim(b, 0.275), [mx, y, mz], black, OWN.dark) }
    plate(mesh, [-x + 0.6, y, z - 0.65], [1.6, 1.6, 0.1], grey, OWN.bone); for (const d of sides) railing(mesh, [[-x - 0.2, y + d * 0.8, z - 0.6], [-x + 1.4, y + d * 0.8, z - 0.6]], [0.5, 1], 0.8, 0.05, grey)
  },
  roof_nozzle_lamp({ mesh }) { const [x, y, z] = extras.nozzle_lamp; for (const d of [-0.25, 0.25]) mesh.tube([-x, y + d, z], [-x + 0.35, y + d, z - 0.1], 0.18, pale, OWN.white, 8); mesh.beam([-x - 0.05, y - 0.5, z - 0.25], [-x - 0.05, y + 0.5, z - 0.25], 0.08, grey, OWN.bone) },
  roof_speaker_hanger({ mesh }) { const { leg, leg_size: [w, , h] } = roof.speakers; for (const where of four) for (const [x, Y, z] of leg) for (const d of sides) mesh.beam(at(where)([x + d * w * 0.4, Y, z + h / 2]), at(where)([x + d * w * 0.4, Y, crown(x) + 0.4]), 0.07, grey, OWN.bone) },
  screen_word({ mesh }) {
    const tall = 0.62, dial = 0.36
    for (const key of screenKeys) {
      const { z: [, high], at: on } = screenAt(key), [m0, m1] = screens[key].name, mid_ = (m0 + m1) / 2, base = high + (screens.name_z[0] + screens.name_z[1] - tall) / 2
      letters(mesh, 'STADIUM', [[mid_ - 1.7, base], [mid_ + 1.7, base], [mid_ + 1.7, base + tall], [mid_ - 1.7, base + tall]].map(([s, z]) => on(s, z, 0.03)), albedo(0xe9ecea, 1.3), { dark: true })
      const s = screens.dial_at - 0.3, z = high - screens.dials[1][0] + 0.2; letters(mesh, '45', [[s - dial / 2, z], [s + dial / 2, z], [s + dial / 2, z + dial * 0.8], [s - dial / 2, z + dial * 0.8]].map(([a, b]) => on(a, b, 0.03)), albedo(0x14181f, 1.2), { glow: true })
    }
  }
}
