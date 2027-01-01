import { blocks, decks, stadium } from './geometry.js'
import { frontOf, mix, pairs, tread } from './pen.js'
import { backBays, backBoards, benchArc, boardDepth, colours, flatBay, flatStorey, GROVE_STEP, groves, hex, light, odd, panel, pressRows, radio, red, roundTrees, STYLE_STEP, styles } from './rooms.js'
import { head as railHead, ssFront } from './rails-fine.js'
import { linear } from '../../src/detail/assemble.js'
import { EXTRA, GLYPHS } from '../../src/detail/extras.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { grille, net, posts, rail } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const { building: B, ground_floor: G, bench: N, press: P, gaps: C, balcony: E, boards: A, ground: F, far: O } = stadium.shell.rooms, paints = stadium.shell.stands.colours.items
const FAR = 70, BOARD = 72, BACK = 73, CHECKS = 74, NAMES = 75, INNER = 76, SIDING = 77, WAVE = 78, OUTSIDE = 79, SHOPFRONT = 80, CAST = 81, CLOTH = 82, MATTE = 83, HOLE = 84, SMOKED = 85, TIMBER = 86, STAKE = 87, METAL = 88, OPEN_PANE = 89
const f = v => v.toFixed(3), vec = (colour, shine) => `vec3(${linear(albedo(colour, shine)).map(f)})`
const seen = (colour, kind = MATTE) => [albedo(colour, 1), kind], open = (colour, kind = KIND.plain, shine = 1.35) => [albedo(colour, shine), kind], of = (name, kind, shine) => open(light[name], kind, shine)
const glazing = { sash: 1.94, rail: .45 }
const sheet = open(hex(paints.yellow_wall), CAST)

export const looks = {
  ...Object.fromEntries(colours.map(colour => [panel(colour), open(hex(colour), BOARD, 1.45)])), ...Object.fromEntries(Object.keys(light).filter(name => name.startsWith('far_') && !O.belts[name]).map(name => [name, [0xffffff, FAR]])), far_ground: seen(light.far_ground, OUTSIDE),
  ss_rear_wall: seen(0xa9aca5, SIDING), side_ss_building: of('side_ss_building', SIDING), side_ss_landing: of('side_ss_landing'), room_ss_glass: [0x55686c, EXTRA.pane], room_ss_open: seen(0x9fafb2, OPEN_PANE), room_ss_inner: seen(0x363f41, INNER), room_ss_ceiling: seen(0x4b514e, INNER), room_ss_broadcast: seen(0x30312e, INNER), room_ss_dark_slot: seen(0x1c1f20, HOLE), room_ss_blank: seen(0xc4c4bb), room_ss_low_door: seen(0x747d7e), room_ss_low_windows: seen(0x33393a, SHOPFRONT), room_ss_low_recess: seen(0x83827a, INNER), room_ss_wheelchair: seen(0x4a4a44, INNER), room_ss_post: seen(0x57534a), room_ss_sill: seen(0xc4c2b8),
  press_floor: open(hex(paints.ss), CAST, 1.2), press_riser: open(hex(paints.ss), CAST, 1.5), press_boards: seen(0xf0f0ea), press_desks: seen(0xe0e0db), press_camera_deck: seen(0x6f7374),
  ss_front_fascia: open(0xdcdcd6, CAST), ss_front_signs: open(0xbcbcb6, METAL), room_ss_ground: seen(0x8a8a83, SIDING), room_ss_ground_soffit: seen(0x40433f), room_ss_ground_glass: seen(0x39403f, SHOPFRONT), room_ss_ground_door: seen(0x2b3032), gate_players: seen(0x17191a, HOLE), gate_players_canopy: open(0xd9951a), gate_ss_side_left: seen(0x151615, HOLE), gate_ss_side_right: seen(0x151615, HOLE),
  bench_home: open(0x7f8b97, SMOKED), bench_away: open(0x7f8b97, SMOKED), bench_fourth: open(0x868d90),
  side_ss_left: seen(0x63645f), side_ss_right: of('side_ss_right', CAST), side_ss_stair: of('side_ss_stair', CAST), side_mr_corner: of('side_mr_corner', CAST), side_mr_ss_high: seen(0x73746f), side_mr_corner_low: sheet, side_mr_ss_low: sheet, under_mr_front: sheet, gap_mr_ss: seen(0x1f2123, HOLE), gap_ss_vd: seen(0x1a1b1a, HOLE), gap_vd_goal: seen(0x1a1b1a, HOLE), side_vd_ss: sheet, side_vd_goal: sheet, side_back_home: sheet, side_back_away: sheet,
  side_ss_scaffold: open(0x8f9395, WAVE), gap_vd_away_floor: open(hex(paints.yellow_wall), WAVE), gate_away_v2: sheet, gate_away_v2_panel: of('gate_away_v2_panel'), gap_vd_away_back: of('gap_vd_away_back'), away_camera_deck: open(0x9a9488, WAVE), away_yellow_box: sheet, away_steps_back: sheet, terrace_scaffold: open(0x2a2a2a, WAVE), corner_bridge_board: of('corner_bridge_board'), terrace_side_cloth: of('terrace_side_cloth', NAMES),
  side_sun_back: of('side_sun_back', CAST, 1.6), side_sun_main: of('side_sun_main', CAST, 1.6), side_sun_pier: of('side_sun_pier'), side_sun_low: of('side_sun_low', CAST), side_sun_eaves: of('side_sun_eaves', CAST), side_sun_sign: of('side_sun_sign'),
  sun_balcony_edge: open(0xa9a8a3, CAST), sun_balcony_drape: open(0xe6d43c, NAMES, 1.6), sun_balcony_checks: open(0xd8c63a, CHECKS, 1.4), gate_sun_cloths: open(0xd6c24a, CHECKS, 1.5), stair_sun_center: open(0xc9c8c3, CAST),
  ad_back: open(0xb9b9b4), ad_back_backs: open(0xdadddc, BACK, 1.5), ad_goal_home: open(0xb9b9b4, METAL), ad_goal_away: open(0xb9b9b4, METAL), ad_goal_cloth_home: of('ad_goal_cloth_home', CLOTH), ad_goal_cloth_away: of('ad_goal_cloth_away', CLOTH), ad_goal_white_home: of('ad_goal_white_home', CAST), ad_main: open(0xb9b9b4, METAL)
}

const cheer = [...'LETSGOKASHIWA'].map((glyph, i) => [[38.2, 32.4, 26.2, 20.7, 14.2, 8.3, -0.4, -5.9, -11.5, -17.3, -22.4, -27.8, -34][i], GLYPHS.indexOf(glyph)])
const patterns = ['blank', 'flats', 'office', 'shop', 'hall', 'windows'], is = name => `abs(tint.a - ${patterns.indexOf(name)}.) < .5`, night = 'uFlood > .5'
export const head = `
const vec4 ROOMS_TINT[${styles.length}] = vec4[${styles.length}](${styles.map(([colour, look]) => `vec4(${linear(albedo(hex(colour), 1)).map(f)}, ${patterns.indexOf(look)}.)`)});
const vec2 ROOMS_CHEER[${cheer.length}] = vec2[${cheer.length}](${cheer.map(([y, glyph]) => `vec2(${f(y)}, ${glyph}.)`)});
vec3 roomsDay() { return (uSunCol * .67 + uSky) * .526; }
float roomsFace(vec3 n) { return .84 + .12 * max(n.z, 0.) + .14 * max(n.y, 0.) - .14 * max(-n.z, 0.); }
float roomsSlot(float x, float wide, float from, float to) { float t = fract(x / wide), e = max(fwidth(x / wide), 1e-4); return mix(smoothstep(from - e, from + e, t) * smoothstep(to + e, to - e, t), to - from, smoothstep(.4, 1.2, e)); }
float roomsPen(vec2 q, float far) { float s = max(fwidth(q.x), fwidth(q.y)), a = noise(q * vec2(5.2, 3.1)), b = noise(q * vec2(2.1, 6.3) + 9.), ink = max(smoothstep(.06, .03, abs(a - .5)), smoothstep(.07, .035, abs(b - .48))); return mix(ink, .32, smoothstep(.12, .4, s)); }
vec4 roomsGrove(vec2 q, float top, float seed, float spray) {
  float ragged = (noise(q * .83 + seed) - .5) * .65 + (spray - .5) * .93;
  for (int i = 0; i < 4; i++) {
    float row = float(i), wide = 4.6 + .9 * row, cell = floor(q.x / wide + .37 * row);
    vec4 best = vec4(9., 0., 0., 0.);
    for (int j = -1; j < 2; j++) {
      float k = cell + float(j), a = hash(vec2(k, seed + row * 7.)), b = hash(vec2(k + 31., seed + row * 5.));
      float r = wide * (.5 + .22 * a), crest = top * (.42 + .19 * row + .13 * b), spire = step(.74, b);
      vec2 d = vec2(q.x - (k - .37 * row + .5 + .5 * (a - .5)) * wide, q.y - crest + r) / r;
      d.x *= mix(1., 1.5 + .7 * max(d.y, -1.), spire);
      d.y *= d.y < 0. ? .22 : mix(1., .62, spire);
      float e = dot(d, d) + ragged * (.45 + 1.15 * a);
      if (e < best.x) best = vec4(e, d, fract(a * 7.3 + b * .4) * (1. - .85 * spire));
    }
    if (best.x < 1. || i == 3) return best;
  }
  return vec4(0.);
}`
const settle = `if (${night}) add = c * .1; else { add = c * roomsDay() * roomsFace(n) * (uSunCol.r > 0. ? 1. : .52); c = vec3(0.); }`

const smoked = `else if (kind == ${SMOKED}) {
  vec3 v = normalize(uEye - vP), up0 = normalize(vec3(0., vP.y - ${f(N.arc.y + N.arc.r)}, vP.z - ${f(N.arc.z)}));
  float bay = u.x < 0. ? (u.x - ${f(N.home[0])}) * ${f(N.bays / (N.home[1] - N.home[0]))} : (u.x - ${f(N.away[0])}) * ${f(N.bays / (N.away[1] - N.away[0]))};
  float rib = abs(fract(bay + .5) - .5), crossbar = abs(fract(u.y * 2. + .5) - .5);
  float gasket = min(rib, crossbar * 1.8);
  float clear = smoothstep(.018, .091, gasket);
  if (dot(v, up0) > 0.) {
    n = up0;
    c *= (.81 + .13 * noise(vec2(bay * 1.3, u.y * 2.6))) * (.83 + .17 * clear);
    shade = mix(.46, 1., smoothstep(.04, .57, u.y));
    vec3 r = reflect(-v, n);
    vec3 sky = mix(uLow, uSky, smoothstep(.03, .86, r.z));
    float horizon = smoothstep(-.025, .14, r.z);
    add = mix(uBounce * .055, sky * .115, horizon) * (.45 + .55 * clear) + gloss(vP, n, v) * .27;
  } else {
    float slat = u.x < 0. ? step(.6, u.y) * step(u.y, .84) * step(fract(bay), .5) : 0.;
    vec3 inner = mix(vec3(.026, .028, .03) + .03 * smoothstep(.5, .2, u.y), vec3(.17), slat);
    add = inner * (roomsDay() + (${night} ? vec3(.65) : vec3(0.))) * (.69 + .31 * clear);
    c = vec3(0.);
  }
}`

export const kinds = `if (kind == ${MATTE}) { c *= .95 + .1 * fbm(vP.xy * .8 + vP.z * 1.3); ${settle} }
else if (kind == ${SIDING}) {
  float near = smoothstep(90., 20., far), joint = band(fract(u.x / ${f(B.joint)}) * ${f(B.joint)} - .5, .022), across = band(vP.z - ${f(B.bands[0])}, .03) + band(vP.z - ${f(B.bands[1])}, .03);
  c *= (.9 + .2 * fbm(vec2(u.x * .5, vP.z * .9))) * (1. - .3 * near * joint) * (1. - .3 * near * min(across, 1.)) * (1. - .13 * smoothstep(.55, .9, noise(vec2(u.x * 3.1, vP.z * .3))));
  if (vP.y > ${f(B.y[0] - 0.2)}) {
    bool floor0 = vP.y > ${f(G.y[1] - .15)};
    float depth = floor0 ? smoothstep(.2, ${f(G.edge[0])}, vP.z) : smoothstep(${f(B.floor)}, ${f(B.bands[1])}, vP.z);
    float cornice = smoothstep(${f(B.bands[2] - .55)}, ${f(B.front_top)}, vP.z);
    float beam0 = uSunCol.r > 0. ? 1. : 0.;
    float bounce = floor0 ? mix(.68, .28, depth) : mix(1.07, .91, depth) * (1. - .54 * cornice);
    if (${night}) {
      c *= floor0 ? vec3(1.32, 1.24, 1.12) : vec3(1., .92, .81);
      if (floor0) bounce = mix(.92, .71, depth);
      else bounce *= 1.4;
      shade = 1. - .33 * depth - .42 * cornice;
    } else {
      bounce *= mix(1., floor0 ? .76 : mix(.88, .4, depth), beam0);
      c *= mix(vec3(1.), vec3(.87, .99, 1.12), beam0);
    }
    c *= bounce;
    ${settle}
  }
}
else if (kind == ${EXTRA.pane} && vP.y < ${f(B.y[0])} && vP.z > ${f(B.glass[0][2] - .1)}) {
  vec3 eye = normalize(uEye - vP);
  float pane = (u.x - ${f(B.glass[0][0])}) / ${f(glazing.sash)};
  float slant = hash(vec2(floor(pane), 3.8)) - .5;
  float horizon = smoothstep(-.02, .18, -eye.z + slant * .04);
  float rim0 = abs(fract(pane + .5) - .5);
  float bead = 1. - smoothstep(.005, .038 + fwidth(pane), rim0);
  float sill = 1. - smoothstep(.0, .06, min(u.y, 1. - u.y));
  vec3 reflection = mix(uBounce * .085, uLow * .21, horizon);
  add = reflection * (.55 + .42 * slant + .4 * u.y) + gloss(vP, n, eye) * .28;
  shade = .72 - .18 * sill;
  under = 1. - .25 * max(bead, sill);
}
else if (kind == ${OPEN_PANE}) {
  float side = abs(fract(u.x / .84 + .5) - .5);
  float edge = min(min(.5 - side, u.y), 1. - u.y);
  c *= (.77 + .31 * u.y) * (.5 + .5 * smoothstep(.0, .05, edge));
  ${settle}
}
else if (kind == ${INNER}) {
  float lamp = abs(n.z) > .5 ? .8 : smoothstep(.1, 1., u.y), folk = smoothstep(.58, .72, noise(vec2(u.x * 1.9, 3.))) * step(u.y, .5) * step(abs(n.z), .5);
  add = c * (.55 + .55 * fbm(vec2(u.x * .9, u.y * 2.))) * (1. - .5 * folk) * roomsDay() + (${night} ? vec3(.13, .122, .1) * (.25 + .75 * lamp) * (1. - .7 * folk) : c * .12 * lamp); c = vec3(0.);
}
${smoked}
else if (kind == ${HOLE}) { add = c * roomsDay() * (.7 + .5 * fbm(vP.xz * .9)) + (${night} ? c * .5 : vec3(0.)); c = vec3(0.); }
else if (kind == ${SHOPFRONT}) {
  bool ground = vP.z < ${f(G.edge[0] + .2)};
  vec3 eye = normalize(uEye - vP);
  float x = u.x / ${f(G.pane)}, pane = hash(vec2(floor(x), 5.));
  float frame = min(1., band(abs(fract(x + .5) - .5), .027) + band(u.y - .97, .05) + band(u.y - .03, .05));
  float sky = smoothstep(-.015, .18, -eye.z + .06 * (pane - .5));
  float blind = smoothstep(.38, .72, pane);
  vec3 inside0 = c * (.24 + .26 * u.y + .4 * blind);
  vec3 reflection = mix(uBounce * .038, uLow * .031, sky) + gloss(vP, n, eye) * .09;
  float light0 = ground ? .76 - .36 * smoothstep(.12, 1., u.y) : .84;
  vec3 ambientWindow = ground ? mix(roomsDay(), vec3(dot(uSky, vec3(.31, .51, .18))), .77) : roomsDay();
  add = mix(inside0 + reflection, vec3(.078, .081, .079), frame) * ambientWindow * light0;
  if (${night}) add += vec3(.29, .255, .195) * (.23 + .6 * pane) * (.67 + .33 * u.y) * (1. - .83 * frame);
  c = vec3(0.);
}
else if (kind == ${CAST}) {
  vec2 q = abs(n.z) > .5 ? vP.xy : vec2(u.x, vP.z); float close = smoothstep(60., 14., far), plate = c.r > c.b * 2.5 ? 1. : 0.;
  c *= .84 + .3 * fbm(q * vec2(.6, .8)); c *= 1. - .18 * smoothstep(.55, .9, noise(vec2(q.x * 2.7, q.y * .35))) * step(abs(n.z), .5); c *= 1. - .35 * close * band(fract(q.x / 1.82) * 1.82 - .9, .018);
  if (plate < .5) c *= 1. - .25 * close * band(fract(q.y / .9) * .9 - .45, .015); shade = .85;
}
else if (kind == ${WAVE}) { c *= .62 + .55 * roomsSlot(u.x, .18, .2, .8); c *= .85 + .3 * fbm(vP.xy * .7); shade = .85; }
else if (kind == ${CLOTH}) { c *= .82 + .36 * noise(vec2(u.x * 2.6, u.y * 2.2 + u.x * .4)); }
else if (kind == ${BOARD}) {
  float id = floor(u.x / 20.), x = (u.x - id * 20.) / 10., w = 8. + floor(7.99 * hash(vec2(id, 3.))); bool pale = dot(c, vec3(.33)) > .2; vec2 k = 1. / vec2(min(.84, WIDE[int(w)] * .085), .46); float rim = band(x - .004, .008) + band(x - .996, .008);
  vec3 ink = pale ? (hash(vec2(id, 7.)) > .6 ? vec3(.24, .02, .03) : vec3(.02, .05, .2)) : vec3(.7); c = mix(c, ink, .92 * word((vec2(x, u.y) - .5) * k + .5, w, ux * vec2(.1, 1.) * k, uy * vec2(.1, 1.) * k)); c *= 1. - .4 * min(rim, 1.);
}
else if (kind == ${BACK}) {
  float gap = .6 * abs(fract(u.x + .5) - .5), foot = vP.z - .02, lip = ${f(A.back.top)} - vP.z;
  float edge = min(gap - .018, min(lip, foot) - .04);
  float close = 1. - smoothstep(.06, .25, fwidth(u.x));
  c *= (.92 + .14 * noise(vP.xz * vec2(1.8, 2.3))) * mix(.73, 1., smoothstep(.035, .31, foot));
  shade = mix(.96, .52 + .48 * smoothstep(0., .075, edge), close);
  railLight(vP, far, shade);
  if (uSun.y > .01) {
    vec2 shift = uSun.xz * (.04 / uSun.y);
    vec2 slat = vec2(.6 * abs(fract(u.x - shift.x / .6 + .5) - .5) - .019, lip - shift.y - .04);
    sunny *= mix(.92, smoothstep(-.006, .006, min(slat.x, slat.y)), close);
  }
}
else if (kind == ${METAL}) {
  if (abs(n.z) < .5) {
    float t = abs(n.x) > .5 ? vP.y : vP.x, rim = min(u.y, 1. - u.y);
    c *= (.89 + .18 * noise(vec2(t * 1.5, vP.z * 1.1))) * (.94 + .09 * noise(vec2(15. * t, vP.z * 1.75)));
    c *= .73 + .31 * smoothstep(.025, .34, u.y);
    shade = .68 + .3 * smoothstep(.0, .08, rim);
    vec3 eye = normalize(uEye - vP);
    add = mix(uBounce * .034, uSky * .067, smoothstep(.05, .98, u.y)) + gloss(vP, n, eye) * .21;
    if (vP.z > ${f(G.signs_z[0])}) {
      float pitch = ${f(ssFront.pitch)};
      float d = railGap(t - ${f(ssFront.points[0][0])}, pitch);
      float post = 1. - smoothstep(.015, .112, d);
      float rods = 1. - smoothstep(.0, .032, railGap(d, pitch / ${ssFront.count + 1}.));
      // SS最前列の看板の裏は手すりと客席の陰になる。
      under *= .4;
      under *= 1. - smoothstep(.19, .46, u.y) * (.31 * post + .12 * rods) * (1. - smoothstep(5., 16., far));
    }
  }
}
else if (kind == ${TIMBER}) {
  bool crossbar = vP.z < .061 || vP.z > ${f(A.back.top - .041)};
  vec2 along = crossbar ? vec2(vP.x, vP.z + vP.y) : vec2(vP.z, vP.x + vP.y);
  float grain = noise(along * vec2(4., 94.)) - .5, age = noise(along * vec2(1., 9.));
  c *= .86 + .25 * age + .13 * grain * (1. - smoothstep(4., 14., far));
  shade = .71 + .28 * smoothstep(.01, .24, vP.z);
}
else if (kind == ${STAKE}) {
  float rust = noise(vP.xz * vec2(96., 18.)) * .42 + noise(vP.xz * vec2(23., 5.)) * .58;
  c = mix(c * vec3(1.22, .83, .64), vec3(.13, .137, .129), smoothstep(.49, .87, rust));
  shade = .67 + .31 * smoothstep(0., .28, vP.z);
  add = gloss(vP, n, normalize(uEye - vP)) * (.035 + .105 * rust);
}
else if (kind == ${CHECKS}) {
  vec2 g = vec2(u.x, u.y) / ${f(E.square)}, cell = floor(g); float s = max(fwidth(g.x), fwidth(g.y)), black = mix(mod(cell.x + cell.y, 2.), .5, smoothstep(.5, 1.1, s)); c = mix(c, vec3(.012), .95 * black);
  if (u.y < ${f(E.checks.z[1] + 0.05)}) for (int i = 0; i < ${cheer.length}; i++) {
    vec2 q = vec2((ROOMS_CHEER[i].x - u.x) / 1.15 + .5, (u.y - ${f(E.letters.z[0])}) / ${f(E.letters.z[1] - E.letters.z[0])}); if (abs(q.x - .5) > .5 || abs(q.y - .5) > .5) continue;
    c = mix(c, vec3(.62), textureGrad(uPrint, vec2((ROOMS_CHEER[i].y + mix(.04, .96, q.x)) / GLYPHS, q.y), vec2(ux.x / GLYPHS, ux.y) * .8, vec2(uy.x / GLYPHS, uy.y) * .8).r);
  }
  c *= .84 + .3 * noise(vec2(u.x * 2.3, u.y * 1.7));
}
else if (kind == ${NAMES}) {
  float each = 4.6, word0 = floor(u.x / each), t = fract(u.x / each), long0 = .66 + .24 * hash(vec2(word0, 2.)); float in0 = smoothstep(.02, .05, t) * smoothstep(long0, long0 - .03, t) * smoothstep(.12, .2, u.y) * smoothstep(.9, .82, u.y);
  c = mix(c, vec3(.018), .9 * in0 * roomsPen(vec2(u.x * 1.15, u.y * 1.05) + word0 * 3., far)); c *= .86 + .26 * noise(vec2(u.x * 1.9, u.y * 1.6 + u.x * .3));
}
else if (kind == ${OUTSIDE}) {
  float patchy = fbm(vP.xy * .028), lot = noise(vP.xy * .09), road = roomsSlot(vP.x + vP.y * .2, 74., .1, .19); vec3 land = mix(c * (.8 + .35 * lot), vec3(.07, .1, .035), smoothstep(.47, .6, patchy) * .85); land = mix(land, vec3(.12), road);
  add = land * roomsDay() + (${night} ? land * .03 : vec3(0.)); c = vec3(0.);
}
else if (kind == ${FAR}) {
  float id = floor(u.x / ${STYLE_STEP}.); vec4 tint = ROOMS_TINT[int(id)]; vec2 w = vec2(u.x - id * ${STYLE_STEP}., u.y); float hole = 0., pane = 0.; bool wall0 = abs(n.z) < .5;
  float recess = 1., curtain = .5, lightScale = 1.;
  vec2 room = floor(w / vec2(2.8, 2.9));
  if (wall0) {
    if (${is('flats')}) {
      bool east = id < .5;
      float top = east ? ${f(O.boxes.far_danchi_east.top + .1)} : ${f(O.boxes.far_danchi_west.top + .1)};
      float bay = ${f(flatBay)}, storey = ${f(flatStorey)};
      float across = vP.x - (east ? ${f(O.boxes.far_danchi_east.x[0])} : .7), below = top - vP.z;
      float depth = fract(below / storey);
      float cap = roomsSlot(below + .12, storey, .04, east ? .15 : .21);
      recess = .095 + .79 * smoothstep(.12, .54, depth);
      lightScale = uSunCol.r > 0. ? (east ? .79 : .65) : (east ? .47 : .83);
      if (abs(n.y) > .5) {
        room = floor(vec2(across / bay, below / storey));
        curtain = hash(vec2(floor(2. * across / bay), room.y) + 8.1);
        float glass = roomsSlot(across, bay, .22, .78) * roomsSlot(below, storey, .47, .957);
        pane = glass * roomsSlot(across + .04, bay * .5, .035, .965);
        hole = glass;
        float pier = roomsSlot(across + .34, 2. * bay, .004, .081);
        recess *= 1. - .22 * roomsSlot(across + .53, 2. * bay, .02, .133);
        recess = mix(recess, .94, pier);
      }
      recess = mix(recess * (east ? .75 : .62), .91, cap);
    }
    else if (${is('office')}) { hole = roomsSlot(w.y, 3.1, .35, .8); pane = hole * roomsSlot(w.x, 1.6, .08, .92); }
    else if (${is('shop')}) { hole = roomsSlot(w.y, 4., .2, .72) * roomsSlot(w.x, 6., .15, .8); pane = hole; }
    else if (${is('hall')}) { hole = roomsSlot(w.x, 6.4, .3, .62) * smoothstep(3., 3.3, w.y) * smoothstep(11.8, 11.5, w.y); pane = hole * roomsSlot(w.x, 1.05, .2, .8); }
    else if (${is('windows')}) { pane = roomsSlot(w.x, 3.2, .24, .74) * roomsSlot(w.y, 3., .34, .82); hole = pane; }
  }
  float side = wall0 ? mix(.72, 1.05, smoothstep(-.6, .7, dot(n.xy, normalize(uSun.xy + 1e-4)))) : 1.;
  float lamp = step(.6, hash(room + vec2(id * 7., 0.))), soot = .93 + .12 * noise(w * vec2(.35, .12) + id);
  vec3 wall = tint.rgb * side * soot * recess;
  vec3 glass = ${is('flats')} ? mix(vec3(.012, .016, .022), vec3(.31, .33, .36), pow(curtain, 3.2)) : mix(vec3(.07, .082, .095), wall * .4, .3);
  vec3 facade = mix(wall, glass, hole * .94) * (1. - .34 * (hole - pane));
  add = facade * roomsDay() * lightScale + (${night} ? facade * .02 + vec3(.5, .42, .28) * pane * lamp * .16 : vec3(0.));
  add = mix(add * .9, vec3(.5, .56, .62) * roomsDay(), .2 * smoothstep(200., 900., far)); c = vec3(0.);
}`

export function trees() {
  const foliage = new Mesher(), tones = { far_trees_field: 0xa1a7b0, far_cherry: 0xd0c8bb, far_trees_home: 0x9ea59a }
  groves((name, corners, uv) => {
    const colour = tones[name] ?? 0xbabcb8
    foliage.quad(...corners.map(({ x, y, z }) => [x, y, z]), colour, 0, uv)
  }, true)
  return { geometry: foliage.geometry(), order: 391, alphaToCoverage: true, paint: `
  vec2 u = vI.yz;
  vec3 n = normalize(vN);
  if (dot(n, uEye - vP) < 0.) n = -n;
  float id = floor(u.x / ${GROVE_STEP}.), x = u.x - id * ${GROVE_STEP}.;
  bool belt = u.y < 1.5, cedar = u.y > 3.5;
  float up = u.y - (belt ? 0. : cedar ? 4. : 2.);
  vec2 q = belt ? vec2(x, vP.z) : vP.xz + vP.y * vec2(-.76, .34);
  float width = max(length(dFdx(q)), length(dFdy(q)));
  float spray = fbm(q * vec2(1.7, 2.1) + id), tuft = noise(q * vec2(.56, .72) + id * 3.);
  float leaves = (noise(q * 6.3) - .5) * (1. - smoothstep(.08, .45, width));
  float occlusion, hue;
  vec3 normal;
  if (belt) {
    float shift = 2.1 * (tuft - .5) + 2.2 * (spray - .5) + .66 * leaves;
    vec4 tree = roomsGrove(q + vec2(shift, .42 * shift), vP.z / max(up, .02), id, spray);
    vec2 tangent = vec2(n.y, -n.x);
    normal = normalize(vec3(n.xy * sqrt(max(.11, 1. - tree.x)) + tangent * tree.y, tree.z + .18));
    hue = tree.w;
    occlusion = (.48 + .52 * up) * (1. - .26 * smoothstep(.6, 1.35, tree.x));
  } else {
    float angle = (up - .5) * 3.14159;
    normal = normalize(vec3(vec2(cos(x), sin(x)) * (cedar ? 1. : cos(angle)), cedar ? .25 : sin(angle)));
    hue = cedar ? .07 : hash(vec2(id, 3.));
    occlusion = mix(.36, 1., up);
  }
  vec3 leaf = mix(vec3(.024, .044, .026), vec3(.062, .078, .033), smoothstep(.13, .8, hue));
  leaf = mix(leaf, vec3(.097, .083, .045), smoothstep(.85, .98, hue));
  float bright = max(.18, .72 + (spray - .5) * 1.09 + (tuft - .5) * .4 + .74 * leaves);
  float sun = max(0., dot(normal, uSun) + .39 * (spray - .5));
  vec3 sky = uSky * (.51 + .24 * normal.z) + uSunCol * (.052 + .22 * sun);
  vec3 lit = leaf * (sky + .051 * uFlood) * occlusion * bright * vC * 2.21;
  float coverage = 1.;
  if (belt && up > .9) {
    float below = vP.z * (1. - up) / up;
    float tips = noise(vec2(x * 2.3, id)) + .42 * (noise(vec2(x * 6.1, id + 7.)) - .5);
    float gap = .46 * smoothstep(.08, .92, tips);
    coverage = smoothstep(-.9 * width, .9 * width, below - gap);
  } else if (cedar) {
    float side = abs(dot(normal, normalize(uEye - vP)));
    float sprayEdge = .37 + .61 * (spray - .5) + .39 * (tuft - .5);
    coverage = smoothstep(sprayEdge - .14, sprayEdge + .14, side);
  }
  if (coverage < .24) discard;
  gl_FragColor = vec4(grade(lit, vP), coverage);` }
}

const [[lx0, ly0], [lx1, ly1]] = F.lawn, on = (colour, shine = F.light) => vec(hex(colour), shine), within = ([x0, y0], [x1, y1]) => `box(p, vec2(${f((x0 + x1) / 2)}, ${f((y0 + y1) / 2)}), vec2(${f((x1 - x0) / 2)}, ${f((y1 - y0) / 2)}))`
const boards = (runs, y, shift) => runs.map(([a, b, at = y]) => `vergePanel(p, vec3(${f(a)}, ${f(b)}, ${f(at)}), ${shift}, blur, spread);`).join('\n')
const fence = frontOf('back_fence'), benchEnd = benchArc(1)[1]
const verge = `
void vergePanel(vec2 p, vec3 run, vec2 shift, float blur, inout float light0) {
  float y = p.y - run.z, x = abs(p.x - .5 * (run.x + run.y)) - .5 * (run.y - run.x);
  float foot = max(x, abs(y) - .025);
  light0 *= .56 + .44 * smoothstep(-blur, .19 + blur, foot);
  if (abs(shift.y) < .001) return;
  float t = clamp(y / shift.y, 0., 1.);
  float side = abs(p.x - t * shift.x - .5 * (run.x + run.y)) - .5 * (run.y - run.x);
  float across = abs(y - .5 * shift.y) - .5 * abs(shift.y);
  sunny *= smoothstep(-blur, blur, max(across, side));
}
float benchGap(float x) {
  return min(${[N.home, N.away].map(([a, b]) => `max(${f(a)} - x, x - ${f(b)})`).join(', ')});
}
float benchEdge(float x, vec2 yz, float t) {
  vec2 hit = yz + t * uSun.yz;
  return max(benchGap(x + t * uSun.x), max(-hit.y, hit.x - ${f(benchEnd[0] - N.arc.y - N.arc.r)}));
}
void vergeBench(vec2 p, inout float light0) {
  float y = p.y - ${f(N.arc.y)}, lip = ${f(benchEnd[0] - N.arc.y)};
  float foot = max(benchGap(p.x), abs(y - .5 * lip) - .5 * lip);
  light0 *= .62 + .38 * smoothstep(-.4, .5, foot);
  if (uSunCol.r <= 0.) return;
  float r = ${f(N.arc.r)};
  vec2 yz = vec2(y - r, -${f(N.arc.z)});
  float scale = 1. / max(.00001, dot(uSun.yz, uSun.yz));
  float t = -dot(yz, uSun.yz) * scale;
  vec2 near = yz + t * uSun.yz;
  float chord = r * r - dot(near, near);
  if (chord < -.16 * r) return;
  float dt = sqrt(max(0., chord * scale));
  float edge = min(benchEdge(p.x, yz, t - dt), benchEdge(p.x, yz, t + dt));
  sunny *= .32 + .68 * smoothstep(-.07, .07, max(edge, -.5 * chord / r));
}`
const vergeLight = `
float blur = .012 + .4 * length(fwidth(p));
railLight(vP, far, spread);
vec2 shift = -uSun.xy / max(.04, uSun.z);
if (p.y > 35.) {
  ${boards(A.back.blocks, A.back.y, 'shift * ' + f(A.back.top))}
  ${boards([A.back.middle], A.back.y, 'shift * ' + f(A.back.top))}
  if (abs(p.x) < ${f(fence.left)}) {
    float gap = abs(p.y - ${f(fence.s)});
    spread *= .76 + .24 * smoothstep(.0, .18 + blur, gap);
  }
}
if (p.y < -34. && q.x < 34.) {
  vec2 slant = shift * ${f(A.main.tall)} - vec2(0., ${f(A.main.lean)});
  ${boards(A.main.x, 0, 'slant')}
  vergeBench(p, spread);
}
if (q.x > 52.5) {
  ${[A.home, A.away].map(side => `vergePanel(p.yx, vec3(${f(side.y[1])}, ${f(side.y[0])}, ${f(side.x)}), shift.yx * ${f(side.top)}, blur, spread);`).join('\n')}
}`
export const floor = {
  size: F.size, edge: 20, stripe: 5.25, head: verge + railHead,
  paint: `
float crumb = mix(1., grain, .8), close = smoothstep(40., 8., far), tar = fbm(p * .7);
c = ${on(F.surround, 1.8)} * (.86 + .26 * tar) * (1. - .18 * smoothstep(.6, .85, fbm(p * .23 + 4.)));
${F.zones.map(({ name, from, to, colour }) => `c = mix(c, ${on(colour)}${/turf|green/.test(name) ? ' * (.9 + .2 * fbm(p * 2.1))' : ` * (.9 + .16 * tar) * (1. - .35 * close * band(fract(p.x / 1.8) * 1.8 - .9, .02))`}, inside(${within(from, to)}));`).join('\n')}
c *= (.94 + .12 * mottle) * crumb;
float laid = inside(${within(F.zones[0].from, F.zones[0].to)}); c = mix(c, vec3(.42), .9 * laid * band(p.y - ${f(F.main_line)}, .1)); c *= 1. - .3 * laid * close * band(fract(p.x / 4.) * 4. - 2., .015);
lawn = inside(${within(...F.lawn)});
lawn *= 1. - .25 * smoothstep(.62, .8, fbm(p * .8)) * smoothstep(${f(ly1 - 2.2)}, ${f(ly1 - 0.4)}, p.y);
sunny *= mix(.64, 1., lawn);
${vergeLight}`
}

const zinc = albedo(0xa9adad), dark = albedo(0x2c2e30), black = albedo(0x191a1c), white = albedo(0xe9eaea), grey = albedo(0x8a8d8e), yellow = albedo(0xe2b71e), bright = albedo(0xf0f0ec, 1), board = albedo(0xb9bec0), orange = albedo(0xd98a4a, 1), blue = albedo(0x2a55b8), UP = [0, 0, 1]
const cube = (mesh, [x0, x1], [y0, y1], [z0, z1], colour, kind = KIND.plain) => mesh.box([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, (z1 - z0) / 2], colour, kind)
const guard = (mesh, line, high, colour, { gap = 1.2, thick = 0.045, bars = [0.5] } = {}) => { rail(mesh, line, high, thick, colour); for (const part of bars) rail(mesh, line, high * part, thick * 0.8, colour); posts(mesh, line, gap, [0, high], thick, colour) }
const flights = (x, [y0, y1], [z0, z1]) => [[x, y0, z0], [x, y1, z1]]
const filmer = (mesh, [x, y, z], towards, size = 1, tall = 1.35 * size) => {
  const [dx, dy] = [towards[0] - x, towards[1] - y], l = Math.hypot(dx, dy), front = [dx / l, dy / l, 0], side = [-front[1], front[0], 0], by = (v, k) => v.map(c => c * k), top = z + tall
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; mesh.beam([x + 0.45 * Math.cos(a), y + 0.45 * Math.sin(a), z], [x, y, top], 0.04, black) }
  mesh.box([x, y, top + 0.16], by(front, 0.34 * size), by(side, 0.11), by(UP, 0.14), black); mesh.box([x + front[0] * 0.55 * size, y + front[1] * 0.55 * size, top + 0.17], by(front, 0.24 * size), by(side, 0.13), by(UP, 0.13), dark)
}

export const pieces = {
  bench_frames({ mesh, glass }) {
    const line = benchArc(8), [[back, foot]] = line, end = back + 1.35, steel = albedo(0x2b2f33, 1)
    for (const [a, b] of [N.home, N.away]) {
      for (let i = 0; i <= N.bays; i++) for (const [p, q] of pairs(line)) mesh.beam([mix(a, b, i / N.bays), ...p], [mix(a, b, i / N.bays), ...q], i % N.bays ? 0.03 : 0.07, steel)
      for (const [y, z] of [line[0], line[4], line[8]]) mesh.beam([a, y, z], [b, y, z], 0.05, steel)
      for (const x of [a, b]) {
        mesh.beam([x, back, foot], [x, end, foot], .05, steel)
        for (const [[y0, z0], [y1, z1]] of pairs(line)) {
          const y = Math.min(y1, end), z = mix(z0, z1, (y - y0) / (y1 - y0))
          glass.quad([x, y0, foot], [x, y, foot], [x, y, z], [x, y0, z0], 0x9fb0b4, EXTRA.pane, [y0, 0, y, 0, y, 1, y0, 1])
          if (y === end) { mesh.beam([x, end, 0], [x, end, z], .05, steel); break }
        }
      }
    }
    const { x: [a, b], y: [y0, y1], z: [z0, z1] } = N.fourth
    for (const x of [a, b]) { mesh.beam([x, y0, 0.02], [x, y0, z0], 0.05, steel); mesh.beam([x, y1, 0.02], [x, y1, z1], 0.05, steel); mesh.beam([x, y0, z0], [x, y1, z1], 0.06, steel); glass.quad([x, y0, 0.3], [x, y1, 0.3], [x, y1, z1], [x, y0, z0], 0x9fb0b4, EXTRA.pane, [0, 0, 1.2, 0, 1.2, 1, 0, 1]) }
    for (const [y, z] of [[y0, z0], [y1, z1], [y0, 0.3]]) mesh.beam([a, y, z], [b, y, z], 0.06, steel)
  },
  bench_seats({ mesh }) {
    for (const [a, b] of [N.home, N.away]) for (let i = 0; i < N.seats; i++) {
      const x = mix(a + 0.35, b - 0.35, i / (N.seats - 1)), y = N.seat_y - 0.35
      cube(mesh, [x - 0.25, x + 0.25], [y - 0.22, y + 0.24], [0.36, 0.48], black); cube(mesh, [x - 0.25, x + 0.25], [y + 0.24, y + 0.29], [0.37, 0.49], grey)
      mesh.box([x, y - 0.27, 0.78], [0.25, 0, 0], [0, 0.05, 0], [0, -0.06, 0.32], black); mesh.box([x, y - 0.33, 1.2], [0.17, 0, 0], [0, 0.05, 0], [0, -0.02, 0.12], dark); cube(mesh, [x - 0.05, x + 0.05], [y - 0.05, y + 0.05], [0.02, 0.36], dark)
    }
    const { x: [a, b], y: [back] } = N.fourth; for (const t of [0.2, 0.5, 0.8]) { const x = mix(a, b, t); cube(mesh, [x - 0.22, x + 0.22], [back + 0.15, back + 0.6], [0.4, 0.45], blue); cube(mesh, [x - 0.22, x + 0.22], [back + 0.1, back + 0.15], [0.45, 0.85], blue); cube(mesh, [x - 0.03, x + 0.03], [back + 0.3, back + 0.36], [0.02, 0.4], dark) }
  },
  bench_stuff({ mesh }) { const [x, y, z] = N.box; cube(mesh, [x - 0.3, x + 0.3], [y - 0.2, y + 0.2], [0.02, z - 0.08], blue); cube(mesh, [x - 0.32, x + 0.32], [y - 0.22, y + 0.22], [z - 0.08, z], white) },
  ss_front_round({ mesh }) { const [x, z, r] = G.round, y = G.y[0] + 0.16; mesh.tube([x, y - 0.08, z], [x, y, z], r, white, KIND.plain, 14); for (let i = 0; i < 7; i++) { const at = k => [x + r * Math.cos(k * 0.449), y, z + r * Math.sin(k * 0.449)]; mesh.quad([x, y, z], at(i * 2), at(i * 2 + 1), at(i * 2 + 2), white) } },
  room_ss_lamps({ mesh }) { for (const x of G.lamps) { const y = G.y[0] - 0.12; cube(mesh, [x - 0.24, x + 0.24], [y - 0.16, y + 0.02], [1.34, 1.52], orange, MATTE); cube(mesh, [x - 0.24, x + 0.24], [y - 0.16, y + 0.02], [1.24, 1.34], bright, MATTE); mesh.beam([x, y - 0.07, 1.52], [x, y - 0.07, G.edge[0]], 0.03, zinc) } },
  room_ss_ground_frames({ mesh }) {
    const y = G.y[1] + 0.03, [z0, z1] = G.glass_z, tone = albedo(0x747b78, 1.3)
    for (const [a, b] of [...G.glass, ...G.doors]) { const n = Math.round((b - a) / G.pane); for (let i = 0; i <= n; i++) mesh.beam([mix(a, b, i / n), y, z0], [mix(a, b, i / n), y, z1], 0.05, tone, MATTE); for (const z of [z0, z1]) mesh.beam([a, y, z], [b, y, z], 0.06, tone, MATTE) }
  },
  room_ss_glass_frames({ mesh }) {
    const [[a, b, z0, z1]] = B.glass, y = B.y[0] - .03, tone = albedo(0x384446, 1)
    for (let x = a; x < b; x += glazing.sash) mesh.beam([x, y, z0], [x, y, z1], .034, tone, MATTE)
    mesh.beam([a, y, z0 + glazing.rail], [b, y, z0 + glazing.rail], .024, tone, MATTE)
    cube(mesh, [a, a + .09], [y - .03, y + .06], [z0, z1], tone, MATTE)
  },
  room_ss_lights({ mesh }) { const [[a, b, , z]] = B.glass, y = B.y[0] - 1.3; for (let x = a + 1; x < b - 1; x += 2.6) mesh.quad([x, y - 0.16, z - 0.03], [x + 1.25, y - 0.16, z - 0.03], [x + 1.25, y + 0.16, z - 0.03], [x, y + 0.16, z - 0.03], 0xe8ead8, EXTRA.lit, [0.75, 0, 0.75, 0, 0.75, 0, 0.75, 0]) },
  room_ss_gear({ mesh }) {
    for (const [a, b, z0] of B.broadcast) for (let x = a + 0.5; x < b - 0.3; x += 0.95) { cube(mesh, [x - 0.2, x + 0.2], [B.y[0] - 0.8, B.y[0] - 0.72], [z0 + 0.05, z0 + 0.34], black, MATTE); cube(mesh, [x - 0.32, x + 0.32], [B.y[0] - 0.95, B.y[0] - 0.25], [z0 - 0.02, z0 + 0.03], albedo(0x8d8b82, 1), MATTE) }
  },
  seat_press_chair({ mesh }) {
    for (const { front, floor } of pressRows) for (const [a, b] of P.boards) { const n = Math.max(2, Math.round((b - a) / (P.seat_step * 1.7))); for (let i = 0; i < n; i++) { const x = mix(a, b, (i + 0.5) / n), y = -front - 0.62; cube(mesh, [x - 0.2, x + 0.2], [y - 0.17, y + 0.12], [floor + 0.38, floor + 0.42], dark, MATTE); mesh.box([x, y - 0.17, floor + 0.66], [0.2, 0, 0], [0, 0.015, 0], [0, -0.03, 0.14], dark, MATTE); mesh.beam([x, y, floor], [x, y, floor + 0.38], 0.04, grey, MATTE) } }
  },
  press_camera_stand({ mesh }) { const { x: [a, b], y: [y0, y1], z } = P.deck; guard(mesh, [[a, y1, z], [a, y0, z], [b, y0, z], [b, y1, z]], 1, albedo(0x9a9d9e, 1)); filmer(mesh, [0.3, y0 - 0.9, z], [0, 0]); for (const x of [-0.8, 0.95, 2.7]) for (const y of [y0 - 1.3, y0 - 0.55]) mesh.beam([x, y, z], [x, y, z + 1.08], 0.04, dark, MATTE); cube(mesh, [-0.85, 2.75], [y0 - 1.35, y0 - 0.5], [z + 1.08, z + 1.13], dark, MATTE); cube(mesh, [-0.8, 2.7], [y0 - 1.2, y0 - 0.7], [z + 0.6, z + 0.66], dark, MATTE); for (const x of [-0.3, 1.1, 1.9]) cube(mesh, [x - 0.24, x + 0.24], [y0 - 0.9, y0 - 0.84], [z + 0.68, z + 0.98], black, MATTE) },
  side_ss_stair_rail({ mesh }) { const { x: [x0, x1], y: [y0, y1, y2], z, high } = C.ss_stair, foot = pressRows[1].floor; guard(mesh, [[x1, y0, foot], [x1, y1, z], [x1, y2, z], [x0, y2, z]], high, zinc, { gap: 0.9 }); guard(mesh, [[x0, y0, foot], [x0, y1, z]], high, zinc, { gap: 1.4, bars: [] }) },
  side_ss_scaffold_rail({ mesh }) {
    const { x: [x0, x1], y: [y0, y1], z, top } = C.scaffold, back = [[x0, y1, z], [x1, y1, z], [x1, y0, z]]; guard(mesh, back, top - z, zinc, { gap: 1.8, bars: [0.5, 0.05] }); rail(mesh, [[x0, y0, z], [x1, y0, z]], top - z, 0.045, zinc)
    for (let i = 0; i <= 3; i++) for (const y of [y0, y1]) mesh.beam([mix(x0, x1, i / 3), y, 0], [mix(x0, x1, i / 3), y, z], 0.05, zinc); for (let i = 0; i < 3; i++) mesh.beam([mix(x0, x1, i / 3), y0, 0.2], [mix(x0, x1, (i + 1) / 3), y0, z], 0.035, zinc)
  },
  side_ss_landing_rail({ mesh, bars }) { const { x: [x0, x1], y: [y0, y1], z, top } = B.landing, line = [[x1, y0, z], [x0, y0, z], [x0, y1, z]]; guard(mesh, line, top - z, zinc, { gap: 0.8, bars: [] }); grille(bars, line, [0.08, top - z], { gap: 0.13, bar: 0.016 }, zinc) },
  corner_bridge({ mesh, bars }) {
    const { x: [x0, x1], y: [y0, y1], z } = C.bridge, tone = albedo(0x9fa2a2); for (const line of [[[x1, y0, z], [x1, y1, z]], [[x0, y0, z], [x0, y1, z]], [[x0, y1, z], [x1, y1, z]]]) { guard(mesh, line, 1.05, tone, { gap: 1.3, bars: [0.08] }); grille(bars, line, [0.1, 1.03], { gap: 0.12, bar: 0.014 }, tone) }
  },
  terrace_scaffold_pipes({ mesh }) {
    const { x: [x0, x1], y: [y0, y1], z, top } = C.scaffold_home, corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
    for (const [x, y] of corners) mesh.beam([x, y, 0], [x, y, top], 0.05, black); const loop = [...corners, corners[0]].map(p => [...p, 0]); for (const h of [1.7, 3.4, z, z + 0.6, z + 1.1, top - 0.05]) rail(mesh, loop, h, 0.05, black)
    for (const [p, q] of pairs(loop)) mesh.beam([p[0], p[1], 0.1], [q[0], q[1], z], 0.035, black)
  },
  away_camera_stand({ mesh }) {
    const { x: [x0, x1], y: [y0, y1], z, rail: top } = C.camera, corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], loop = [...corners, corners[0]].map(p => [...p, 0]), tone = albedo(0x2f3a36)
    corners.forEach(([x, y], i) => mesh.beam([x, y, 0], [x, y, i === 2 ? top : z], 0.05, tone)); for (const h of [0.4, 1.7, z - 0.08]) rail(mesh, loop, h, 0.05, tone); for (const [p, q] of pairs(loop)) { mesh.beam([p[0], p[1], 0.4], [q[0], q[1], z], 0.035, tone); mesh.beam([q[0], q[1], 0.4], [p[0], p[1], z], 0.035, tone) }
    filmer(mesh, [(x0 + x1) / 2 - 0.2, y0 + 0.7, z], [20, 0], 1.25, 1.1); cube(mesh, [x1 - 1, x1 - 0.2], [y1 - 0.75, y1 - 0.3], [z, z + 0.4], black); cube(mesh, [x1 - 1.02, x1 - 0.18], [y1 - 0.77, y1 - 0.28], [z + 0.26, z + 0.29], zinc)
  },
  away_steps_rail({ mesh, bars }) {
    const { x: [x0, x1], y, z, landing: [l0, l1], far } = C.steps_back, top = z[0]
    for (const line of [flights(x0, y, z), flights(x1, y, z), [[x1, l1, top], [far, l1, top], [far, l0, top]]]) { guard(mesh, line, 0.98, yellow, { gap: 1.05, thick: 0.06, bars: [0.1] }); grille(bars, line, [0.1, 0.96], { gap: 0.13, bar: 0.016 }, yellow) }
    for (const at of [0.3, 0.75]) for (const x of [x0, x1]) mesh.beam([x, mix(...y, at), 0], [x, mix(...y, at), mix(...z, at)], 0.1, yellow); for (const x of [x0, far]) for (const e of [l0, l1]) mesh.beam([x, e, 0], [x, e, top], 0.12, yellow)
  },
  away_end_door({ mesh }) { const { x, y: [y0, y1], z: [z0, z1] } = C.door, tone = albedo(0xe4b322); for (let i = 0; i <= 8; i++) mesh.beam([x, mix(y0, y1, i / 8), z0], [x + (i % 2 ? 0.12 : 0), mix(y0, y1, i / 8), z1], 0.045, tone); for (const z of [z0 + 0.1, mix(z0, z1, 0.33), mix(z0, z1, 0.66), z1 - 0.05]) mesh.beam([x + 0.06, y0, z], [x + 0.06, y1, z], 0.05, tone); for (let i = 0; i < 8; i++) for (const k of [0, 1, 2]) { const [a, b] = [mix(z0, z1, k / 3), mix(z0, z1, (k + 1) / 3)]; mesh.beam([x + 0.03, mix(y0, y1, i / 8), a], [x + 0.03, mix(y0, y1, (i + 1) / 8), b], 0.022, tone) } },
  gate_away_v2_rail({ mesh, bars }) {
    const { foot, flights: both, last, panel } = C.steps, rails = (line, high = 1) => { guard(mesh, line, high, yellow, { gap: 1.1, thick: 0.05, bars: [0.1] }); grille(bars, line, [0.1, high - 0.02], { gap: 0.13, bar: 0.016 }, yellow) }
    for (const { x, head, top, reach } of both) for (const e of x) rails([[e, foot, 0], [e, head, top], [e, reach, top], ...(e === last.x[0] ? [[e, last.y[1], last.z[1]]] : [])])
    const { x, line, foot: low, gap, frame } = panel, at = x - 0.02
    for (const [[a, za, la], [b, zb, lb]] of pairs(line.map((p, i) => [...p, low[i]]))) { for (let z = 0; z <= 1; z += 1 / Math.round((za - la) / gap)) mesh.beam([at, a, mix(la, za, z)], [at, b, mix(lb, zb, z)], frame, yellow); for (const k of [0, 1]) mesh.beam([at, mix(a, b, k), 0], [at, mix(a, b, k), mix(za, zb, k)], frame * 1.4, yellow) }
  },
  gap_back_home_gate({ mesh, bars }) {
    const { x: [x0, x1], y: [y0, y1], top } = C.fence, line = [[x1, y0, 0], [mix(x0, x1, 0.55), mix(y0, y1, 0.35), 0], [x0, y1, 0]]; guard(mesh, line, top, yellow, { gap: 1.05, thick: 0.07, bars: [0.08] }); grille(bars, line, [0.12, top - 0.04], { gap: 0.13, bar: 0.02 }, yellow)
    for (const k of [0.3, 0.42]) { const x = mix(x1, mix(x0, x1, 0.55), k), y = mix(y0, mix(y0, y1, 0.35), k); mesh.beam([x, y, 0], [x, y, top + 0.5], 0.1, yellow) }
  },
  mast_antennas({ mesh }) { const [x, y] = C.antennas.at, [z0, z1] = C.antennas.z; mesh.tube([x, y, 0], [x, y, z1 + 0.6], 0.07, zinc, KIND.plain, 6); for (const [z, a] of [[z0 + 0.1, 0.2], [z1 - 0.35, 0.5], [(z0 + z1) / 2, 2.4]]) { const [c, s] = [Math.cos(a), Math.sin(a)]; mesh.box([x - 0.45 * s, y + 0.45 * c, z], [0.4 * c, 0.4 * s, 0], [-0.07 * s, 0.07 * c, 0.02], [0, -0.08, 0.32], white); mesh.beam([x, y, z], [x - 0.4 * s, y + 0.4 * c, z], 0.05, zinc) } },
  ad_supports({ mesh }) {
    const { y, top, post, pair } = A.back, face = y + boardDepth, edge = face + .04
    const wood = albedo(0xc2a57f, 1.55), iron = albedo(0x644632, 1.55)
    for (const [b, a] of backBoards) {
      const bays = backBays(b - a), count = Math.max(2, Math.round((b - a) / post))
      for (const z of [.02, top - .04]) cube(mesh, [a, b], [face, edge], [z, z + .04], wood, TIMBER)
      for (let i = 0; i <= bays; i++) {
        const x = mix(a, b, i / bays)
        cube(mesh, [Math.max(x - .019, a), Math.min(x + .019, b)], [face, edge], [.06, top - .04], wood, TIMBER)
      }
      for (let i = 0; i < count; i++) {
        const x = mix(a + pair / 2, b - pair / 2, i / (count - 1))
        cube(mesh, [x - .028, x + .028], [edge, edge + .035], [0, top], iron, STAKE)
      }
    }
    for (const side of [A.home, A.away]) {
      const s = Math.sign(side.x), x = side.x + s * .055
      for (let y = side.y[0] - 1; y > side.y[1]; y -= 2.2) {
        const foot = [side.x + s * .5, y, .0175]
        mesh.beam([x, y, side.top * .8], foot, .035, zinc)
        mesh.beam([x, y, .035], foot, .035, zinc)
      }
    }
    for (const [a, b, y] of A.main.x) for (const k of [.15, .5, .85]) {
      const x = mix(a, b, k)
      mesh.beam([x, y - A.main.lean * .85 - boardDepth + .008, A.main.tall * .85], [x, y - .75, .01], .035, zinc)
    }
  },
  far_radio_tower({ mesh }) {
    const { top, wide } = O.radio, { at: [x, y] } = radio, n = 11, corner = (k, i) => { const h = mix(0, 1, k / n), w = mix(wide[0], wide[1], h) / 2; return [x + [-w, w, w, -w][i % 4], y + [-w, -w, w, w][i % 4], top * h] }
    const tone = albedo(0xe6e8ea); for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) { mesh.beam(corner(k, i), corner(k + 1, i), 0.26, tone); mesh.beam(corner(k, i), corner(k + 1, i + 1), 0.14, tone); mesh.beam(corner(k, i + 1), corner(k + 1, i), 0.14, tone); mesh.beam(corner(k + 1, i), corner(k + 1, i + 1), 0.16, tone) }
    mesh.beam([x, y, top], [x, y, top + 1.5], 0.15, tone)
  },
  far_tower_red({ mesh }) {
    const { top, wide } = O.red_tower, { at: [x, y] } = red, n = 7, at = (k, i) => { const w = mix(wide[0], wide[1], k / n) / 2; return [x + [-w, w, w, -w][i % 4], y + [-w, -w, w, w][i % 4], top * k / n] }
    for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) mesh.quad(at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i), albedo(k % 2 ? 0xe2dcd8 : 0xc4603f, 1), MATTE)
  },
  far_trunks({ mesh }) {
    const bark = albedo(0x4a4038, 1); for (const { name, at: [x, y], top, r, id } of roundTrees) { const cherry = name === 'far_cherry', fork = top * (cherry ? 0.3 : 0.24); mesh.tube([x, y, 0], [x, y, fork], cherry ? 0.3 : 0.24, bark, MATTE, 6); for (let k = 0; k < 4; k++) { const a = 1.57 * k + odd(id + k) * 1.2; mesh.beam([x, y, fork - 0.1], [x + 0.55 * r * Math.cos(a), y + 0.55 * r * Math.sin(a), top * 0.62], 0.16, bark, MATTE) } }
  },
  far_cherry_net({ mesh, bars }) {
    const tone = albedo(0x2f6a55); for (const line of C.nets.map(line => line.map(p => [...p, 0]))) { net(bars, line, [0.05, 1.75], { gap: 0.06, bar: 0.006 }, tone); rail(mesh, line, 1.78, 0.05, tone); posts(mesh, line, 2, [0, 1.8], 0.05, tone) }
  }
}
