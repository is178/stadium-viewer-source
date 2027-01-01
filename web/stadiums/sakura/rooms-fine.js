import { d, decks, stadium } from './geometry.js'
import { club, desks, even, ground0, press, span, styles, terrace, top } from './rooms.js'
import { mix, pairs, tread } from './pen.js'
import { EXTRA } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { along, net, posts, rail } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'
import { PITCH } from '../../src/field.js'

const S = stadium.shell.rooms, { club: C, press: P, players: G, bench: W, foot_box: X, back_ground: B, family: A, back_top: R, ground: F, net: N, boards: D, corners: Q } = S
const hex = v => parseInt(v.slice(1), 16), f = v => v.toFixed(3), both = [-1, 1]
const linear = (colour, light) => [16, 8, 0].map(k => ((albedo(colour, light) >> k & 255) / 255) ** 2.2), vec3 = (colour, light) => `vec3(${linear(colour, light).map(f)})`
const FAR = 70, LEAF = 71, HILL = 72, LED = 73, BACK = 74, OUTSIDE = 75, SHOWN = 76, CURTAIN = 77, CLUB = 78, SHUTTER = 79, STONE = 80, PANEL = 81, SOFFIT = 82, LOUNGE = 83, HEDGE = 84, TUNNEL = 85, STUDIO = 86, MATTE = 87, GALLERY = 88, FAMILY = 89, SHELTER = 105, ENTRY = 106, DUGOUT = 107
const SIGN = KIND.stand
const touchline = D.back, wall = stadium.shell.stands.back
const braceInset = (D.south[2] - D.south[1]) % D.brace_step / 2
const braceStart = D.south[1] + braceInset, braceEnd = D.south[2] - braceInset
const timber = .055, foot = .68, ledFoot = .8
const windowCount = Math.round((R.glass[1] - R.glass[0]) / 0.86)
const seen = (colour, kind = MATTE) => [albedo(colour, 1), kind], sun = (colour, kind = KIND.plain) => [albedo(colour), kind], glass = [0x526578, EXTRA.pane], dim = [0x4a5256, EXTRA.pane], shade = [0x14191b, EXTRA.pane], far = [0xffffff, FAR], leaf = [0xffffff, LEAF]

export const looks = {
  wall_main_club_edge: seen(0xd9d8d2, STONE), room_main_club_floor: seen(0x5f5a53), wall_main_club_column: seen(0x7f7f78, STONE), wall_main_club_glass: seen(0x292c28, CLUB), wall_main_club_end: seen(0x9a9891, STONE), wall_main_club_soffit: seen(0x5c5a56, SOFFIT), room_main_club_counter: seen(0xb9b7b0), desk_platinum: seen(0x8fa8b2),
  room_press: seen(hex(P.colour), PANEL), room_press_window: dim, room_press_inner: seen(0x1f2325, STUDIO), room_press_shutter: seen(0x84888a, SHUTTER), room_press_board: seen(0xe9eae8, KIND.board), room_press_board_blue: seen(hex(P.boards[2][2]), KIND.board), room_press_under: seen(0x33363a, SHOWN), room_press_ledge: seen(0xa9aba8, STONE), room_press_terrace: seen(0x9d9e9c), room_press_desk: seen(hex(P.desks.colour)), room_press_penthouse: seen(hex(P.hut.colour), PANEL), wall_press_recess: seen(hex(P.recess.colour), SHOWN), wall_press_box: seen(hex(P.box.colour), STONE),
  gate_players: seen(hex(G.colour), ENTRY), gate_players_inner: seen(0x2b2220, TUNNEL), room_bench: seen(0xb4b3ae, DUGOUT), room_bench_panel: seen(0xd8d8d2, DUGOUT), room_bench_roof: seen(0xb6c9d0, SHELTER),
  room_back_ground: shade, room_back_ground_inner: seen(0x3a3a38, CURTAIN), gate_back_center: seen(0x141512, SHOWN), gate_back_board_under: seen(0x181a19, SHOWN), wall_back_board: seen(0xe8e8e6, KIND.board), wall_back_se_fence: seen(hex(B.fence.colour), PANEL), gate_back_board: seen(0xe0e0e0),
  room_family: sun(hex(A.blue), FAMILY), room_family_window: dim, room_family_inner: seen(0x4a4640, CURTAIN), room_family_roof: sun(0xe9ebea, FAMILY), room_family_canopy: sun(0xd6dfe8, FAMILY), side_family_terrace: sun(hex(A.floor_colour), FAMILY), side_family_step: sun(0xa39f97, KIND.concrete), wall_family_terrace_front: sun(0x1c4fd0, FAMILY), wall_family_foot: sun(0xb49f80, KIND.concrete), wall_family_side: sun(0x0f2f9e, FAMILY),
  room_back_top: seen(0x2d353b, GALLERY), room_back_top_glass: glass, room_back_top_inner: seen(0x334354, LOUNGE), room_back_top_board: seen(0xd2d9de, GALLERY), room_back_top_board_navy: seen(0x23338c, GALLERY), room_back_top_frame: seen(0x776949, GALLERY), room_back_top_column: seen(0xa9a8a3, GALLERY), wall_back_top_recess: seen(0x7d7564, GALLERY), wall_back_top_foot: seen(0x6d6e6c, GALLERY),
  side_led_north: seen(hex(D.colour), LED), side_led_south: seen(hex(D.colour), LED), side_led_back: seen(0x16181b, BACK), gate_nw_red: sun(hex(Q.nw_gate.colour)), wall_nw_blue: seen(hex(Q.nw_wall.colour), PANEL), side_nw_canopy: sun(hex(Q.nw_canopy.colour)), side_nw_low_buildings: seen(0xb9babb, PANEL), gate_ne_panel: seen(hex(Q.ne_gate.colour), PANEL), wall_ne_retaining: seen(hex(Q.ne_wall.colour), STONE), side_se_hedge: [0xffffff, HEDGE], side_sw_shed: seen(hex(Q.sw_shed.colour), PANEL), side_ground: seen(hex(S.around.ground_colour), OUTSIDE),
  far_apartment_nw: far, far_apartment_n_beige: far, far_tower_n: far, far_block_w_brown: far, far_block_w_white: far, far_block_w_orange: far, far_blocks_nne: far, far_apartment_e: far, far_blocks_s: far, far_block_nw_tall: far, far_block_nw_yellow: far, far_block_nw_station: far, far_block_sw_grey: far, far_block_sw_white: far, far_block_w_beige: far, far_viaduct: far, far_town: far, far_athletic_roof: far, far_athletic_wall: far,
  far_viaduct_gantry: seen(0xdedfde), far_trees_ne: leaf, far_trees_se: leaf, far_trees_s: leaf, far_mountains: seen(hex(S.around.mountains.colour), HILL), far_lamp_rack: seen(0x8b9094)
}

const patterns = ['blank', 'windows', 'bands', 'bays', 'shop', 'slits', 'slats', 'shops', 'portholes', 'seams', 'ribs'], is = (...names) => names.map(name => `abs(tint.a - ${patterns.indexOf(name)}.) < .5`).join(' || ')
export const head = `
const vec4 ROOMS_TINT[${styles.length}] = vec4[${styles.length}](${styles.map(([colour, look]) => `vec4(${linear(hex(colour), 1).map(f)}, ${patterns.indexOf(look)}.)`)});
vec3 roomsDay() { return (uSunCol * .67 + uSky) * .526; }
vec3 roomsDeep(vec3 p) { return mix(roomsDay(), dot(uSky, vec3(.24, .67, .09)) * vec3(.153, .15, .141), sheltered(p) ? smoothstep(.5, 3., -p.y - ${f(stadium.shell.stands.main_upper.front[0][0])}) : 0.); }
float roomsFace(vec3 n) { return .84 + .12 * max(n.z, 0.) + .16 * max(dot(n, normalize(vec3(-.35, .35, .5))), 0.) - .12 * max(-n.z, 0.); }
float roomsShown(float wide) { return clamp(1.6 - fwidth(vP.z) / wide, 0., 1.); }
float roomsSlot(float x, float wide, float from, float to) { float t = fract(x / wide), e = max(fwidth(x / wide), 1e-4); return mix(smoothstep(from - e, from + e, t) * smoothstep(to + e, to - e, t), to - from, smoothstep(.4, 1.2, e)); }`
const night = 'uFlood > .5', settle = 'if (uFlood > .5) add = c * .1; else { add = c * roomsDay() * roomsFace(n); c = vec3(0.); }', deep = settle.replace('roomsDay()', 'roomsDeep(vP)')
export const kinds = `if (kind == ${SHOWN}) { add = c * roomsDay() * (.94 + .12 * fbm(vP.xy * vec2(.9, 1.3) + vP.z)) + (${night} ? c * .3 : vec3(0.)); c *= ${night} ? .6 : 0.; }
else if (kind == ${SIGN}) {
  if (uSign < .5) discard;
  if (vP.y > ${f(wall.beam.s[0])}) {
    float fold = fbm(vec2(vP.x * 3.4 + .21 * sin(vP.z * 4.), vP.z * .6));
    float hem = min(min(u.y, 1. - u.y), min(u.x, 1. - u.x) * ${f(2 * wall.black / D.drapes)});
    float panel = floor((vP.x + ${f(wall.black)}) / ${f(2 * wall.black / D.drapes)});
    c = lettering(c, u, ${f(2 * wall.black / D.drapes / (wall.front_z[1] - wall.front_z[0]))}, mod(panel * 3. + 2., 8.));
    c *= (.82 + .32 * fold) * (.66 + .34 * smoothstep(.0, .13, hem));
    c *= 1. + .35 * band(hem - .047, .021) - .24 * band(hem - .07, .013);
    shade = .83; sunny = .8;
  } else if (vP.y < ${f(touchline.y + .004)} && abs(n.y) > .8) {
    float h = vP.z / ${f(touchline.high)}, x = mod(vP.x - (${f(touchline.x)}), ${f(touchline.wide)});
    float end = min(x, ${f(touchline.wide - .04)} - x);
    float edge = min(min(h, 1. - h), end), face = .67 + .43 * h;
    float corner = smoothstep(0., .14, edge), shine = band(h - .956, .024);
    float grain = fbm(vec2(vP.x * 2.4, vP.z * 1.6));
    float panel = (vP.x - (${f(touchline.x)})) / ${f(touchline.wide)};
    c = lettering(c, vec2(panel, h), ${f(touchline.wide / touchline.high)}, 8. + mod(floor(panel) * 5. + 1., 8.));
    c *= face * (.7 + .3 * corner) * (.9 + .18 * grain);
    c += vec3(.074, .079, .085) * (.73 * shine + .12 * smoothstep(.45, .9, h));
    add = c * (roomsDay() * .93 + (${night} ? vec3(.76) : vec3(0.))); c = vec3(0.);
  } else {
    if (vP.y < ${f(touchline.y + touchline.thick + .003)} && n.y > .8) {
      float x = mod(vP.x - (${f(touchline.x)}), ${f(touchline.wide)});
      float bay = ${f((touchline.wide - .04 - timber) / touchline.bays)};
      float gap = abs(mod(x - ${f(timber / 2)} + .5 * bay, bay) - .5 * bay);
      c = mix(c, vec3(.34, .32, .28), .45) * (.52 + .48 * smoothstep(.04, .13, gap));
    }
    float foot = smoothstep(.0, .25, vP.z);
    c *= (.56 + .44 * foot) * (.82 + .18 * noise(vec2(vP.x * 3., vP.z * 7.)));
    shade = .6 + .35 * max(n.z, 0.);
  }
}
else if (kind == ${KIND.board}) {
  if (abs(n.y) > .9 && uSign > .5) {
    if (vP.y < 0.) {
      ${P.boards.map(([a,b],i) => `if (vP.x < ${f(b + .1)}) c = lettering(c, vec2((vP.x - (${f(a)})) / ${f(b-a)}, u.y), ${f((b-a)/(press.board[1]-press.board[0]))}, ${[10,13,12,9][i]}.);`).join(' else ')}
    } else {
      float x = abs(vP.x) - ${f(B.board.x[0])};
      c = lettering(c, vec2(x / ${f(B.board.x[1]-B.board.x[0])}, u.y), ${f((B.board.x[1]-B.board.x[0])/(B.board.z[1]-B.board.z[0]))}, vP.x < 0. ? 11. : 13.);
    }
  }
  ${settle}
}
else if (kind == ${MATTE}) { c *= .95 + .1 * fbm(vP.xy * .8 + vP.z * 1.3); ${deep} }
else if (kind == ${CLUB}) {
  float pane = band(fract(u.x / 1.07) * 1.07 - .535, .05), bay = floor((u.x + ${f(C.column_step / 2)}) / ${f(C.column_step)}), warm = step(${f(C.warm_from)}, u.x), folk = noise(vec2(u.x * 1.7, 3.)), depth = fbm(vec2(u.x * .8, u.y * 2.));
  vec3 room = mix(c * (.6 + .9 * depth), vec3(.24, .15, .07) * (.25 + .75 * smoothstep(.35, .95, u.y)) * (.5 + .7 * hash(vec2(bay, 4.))), warm * .55), lit = vec3(.42, .3, .17) * (.2 + .8 * smoothstep(.2, 1., u.y)) * (.45 + .6 * hash(vec2(bay, 9.))) * (1. - .6 * smoothstep(.5, .7, folk) * step(u.y, .6));
  add = mix(${night} ? lit : room * .6 * roomsDeep(vP), c * 1.2 * (${night} ? vec3(.15) : roomsDeep(vP)), pane); c = vec3(0.);
}
else if (kind == ${SOFFIT}) { c *= .72 + .4 * roomsSlot(vP.x, .3, .2, .8); add = c * roomsDeep(vP) * (.8 + .3 * fbm(vP.xy * .4)) + (${night} ? c * .5 : vec3(0.)); c = vec3(0.); }
else if (kind == ${STUDIO}) { float lamp = smoothstep(.75, 1., u.y); add = c * (.6 + .8 * fbm(vec2(u.x * 1.1, u.y * 2.))) * roomsDay() + (${night} ? vec3(.34, .33, .29) * (.25 + .75 * lamp) : vec3(.03, .03, .025) * lamp); c = vec3(0.); }
else if (kind == ${GALLERY}) {
  float depth = vP.y - ${f(top.front)}, gap = ${f(top.low)} - vP.z;
  float light = .79 + .28 * abs(n.y) + .12 * (fbm(vP.xz * vec2(.81, 2.)) - .5);
  if (gap > -.02) {
    light *= (.29 + .61 * smoothstep(0., 1.45, gap)) * (1. - .36 * smoothstep(0., ${f(top.wall - top.front)}, depth));
    light *= 1. - .35 * smoothstep(.45, .9, abs(n.x));
  } else if (vP.z >= ${f(top.sill)}) {
    light *= (.38 + .48 * smoothstep(0., .6, ${f(R.top)} - vP.z)) * (1. - .5 * smoothstep(.0, .2, depth));
  } else {
    if (uSign > .5 && depth < ${f(-R.boards.thick + .002)} && abs(n.y) > .9) {
      float panel = (${f(R.boards.first)} - vP.x) / ${f(R.boards.step)} + .5;
      c = lettering(c, vec2(panel, -gap / ${f(top.sill - top.low)}), ${f(R.boards.step/(top.sill - top.low))}, 8. + mod(3. * floor(panel) + 2., 8.));
    }
    light *= .48 + .34 * smoothstep(0., ${f(R.boards.thick)}, -depth);
    light *= 1. - .3 * band(vP.z - ${f(top.sill - .1)}, .065);
  }
  add = c * light * (roomsDay() + (${night} ? vec3(.36, .35, .34) : vec3(0.))); c = vec3(0.);
}
else if (kind == ${LOUNGE}) {
  vec3 view = normalize(uEye - vP);
  vec2 hit = vP.xz + view.xz * (vP.y - ${f(top.front)}) / max(.05, -view.y);
  float h = clamp((hit.y - ${f(top.sill)}) / ${f(top.window[1] - top.sill)}, 0., 1.);
  float pane = floor((hit.x - ${f(R.glass[0])}) / ${f((R.glass[1] - R.glass[0]) / windowCount)}), tint = hash(vec2(pane, 3.));
  float sky = smoothstep(-.1, .19, -view.z + .13 * h + .05 * (tint - .5));
  float interior = .65 + .35 * fbm(vec2(vP.x * 1.4, vP.z * 1.2));
  float trim = .58 + .42 * smoothstep(0., .26, min(h, 1. - h));
  vec3 reflected = mix(c * .38, vec3(.045, .079, .14), sky) * (.51 + .5 * tint);
  vec3 light = vec3(.42, .33, .23) * interior * (.42 + .58 * h) * (.54 + .7 * hash(vec2(floor(pane / 4.), 7.)));
  add = trim * (${night} ? light : (reflected + c * interior * .3) * roomsDay()); c = vec3(0.);
}
else if (kind == ${FAMILY}) {
  float x = abs(vP.x), deep = vP.y - ${f(A.front)}, inside = smoothstep(.05, .78, deep);
  float soffit = ${f(A.band[0])} - vP.z, canopy = 1. - smoothstep(${f(A.canopy.x - .15)}, ${f(A.canopy.x + .2)}, x);
  if (vP.z > ${f(A.band[0] - .2)} && (deep < -.03 || vP.z > ${f(A.band[1])})) {
    float gap = ${f(2 * A.canopy.x / A.canopy.panels)};
    float seam = band(mod(vP.x + .5 * gap, gap) - .5 * gap, .038) * step(vP.y, ${f(A.front - .06)});
    c *= (.87 + .08 * noise(vP.xy * 2.)) * (1. - .36 * seam * canopy);
    c *= .44 + .56 * smoothstep(-.12, .56, n.z);
    sunny = .8;
  } else if (abs(vP.z - ${f(A.floor)}) < .01 && n.z > .5) {
    float side = min(vP.x - (${f(A.x[0])}), ${f(A.x[1])} - vP.x);
    c *= (.75 + .35 * fbm(vP.xy * 3.)) * (.44 + .56 * smoothstep(0., .53, side));
    shade = .42 + .58 * smoothstep(.0, 1.15, ${f(A.wall)} - vP.y);
    vec2 sun = vP.xy + uSun.xy * (${f(A.canopy.tip[1] - A.floor)} / max(uSun.z, .05));
    sunny = 1. - smoothstep(${f(A.canopy.tip[0] - .06)}, ${f(A.canopy.tip[0] + .06)}, sun.y) * (1. - smoothstep(${f(A.canopy.x - .08)}, ${f(A.canopy.x + .08)}, abs(sun.x)));
  } else {
    float shadow = inside * (1. - smoothstep(.03, .96 + 1.7 * canopy, soffit));
    shade = (1. - .59 * shadow) * (1. - .52 * smoothstep(.7, 1.8, deep));
    sunny = shade * (1. - .77 * shadow);
    c *= (.91 + .15 * fbm(vP.xz * 1.5)) * (1. - .32 * band(vP.z - ${f(A.band[1] - .04)}, .05));
    c *= .55 + .45 * smoothstep(-.65, .35, n.z + abs(n.y));
  }
}
else if (kind == ${CURTAIN}) {
  bool family = vP.z > ${f(A.floor - .3)}, open = family && vP.y > ${f(A.wall + 1.)};
  float h = clamp(u.y, 0., 1.), x = vP.x, bay = floor((abs(x) - ${f(B.x[0])}) / ${f((B.x[1] - B.x[0]) / (B.posts - 1))});
  float side = smoothstep(${f(A.canopy.x)}, ${f(A.canopy.x + 1)}, abs(x));
  float cloth = family ? side : step(.52, hash(vec2(bay, 6.)));
  float fold = .68 + .37 * roomsSlot(x + .045 * sin(x * 8.), .16, .15, .7) + .24 * noise(vec2(x * 5., 3.));
  float light = (.42 + .58 * smoothstep(.0, .45, 1. - h)) * (.69 + .31 * smoothstep(.01, .2, h));
  vec3 drape = (family ? vec3(.066, .055, .052) : vec3(.097, .09, .082)) * fold;
  vec3 dim = c * vec3(.56, .74, .92) * (.38 + .88 * fbm(vec2(x * 1.7, h * 3.)));
  vec3 room = open ? dim * .23 : mix(dim, drape, cloth * .72);
  float angle = 1. - abs(dot(n, normalize(uEye - vP)));
  if (!open) room += vec3(.012, .024, .046) * (.25 + .65 * h + angle);
  float daylight = family ? .84 - .25 * (1. - side) : .18 + .07 * smoothstep(.0, .4, 1. - h);
  add = room * light * (roomsDay() * daylight + (${night} ? vec3(1.2, .88, .56) : vec3(0.))); c = vec3(0.);
}
else if (kind == ${SHELTER}) {
  vec3 view = normalize(uEye - vP);
  float edge = min(u.x, 1. - u.x), end = min(u.y, 1. - u.y);
  float rim = max(1. - smoothstep(.005, .045, edge), 1. - smoothstep(.0, .032, end));
  float joints = band(u.y - .5, .043) + band(u.y - ${f((W.wall - .05 - W.roof[1][0]) / (W.roof[0][0] - W.roof[1][0]))}, .038);
  float grazing = pow(1. - clamp(dot(n, view), .0, 1.), 2.);
  float tint = noise(vec2(vP.x - (u.x - .5), 5.));
  float cover = .73 + .12 * tint + .11 * fbm(vP.xy * vec2(3.1, .8)) + .1 * u.y;
  float underside = step(0., n.z);
  vec3 sheet = c * cover * (.4 + .6 * underside) * (1. - .17 * joints - .37 * rim);
  vec3 sky = (uSky * .45 + uLow * .22) * (.16 + .92 * grazing) * underside;
  add = (${night} ? sheet * .7 + vec3(.12, .14, .15) * joints : sheet * roomsDay() + sky);
  c *= .18; shade = .4;
}
else if (kind == ${DUGOUT}) {
  float rear = smoothstep(${f(W.roof[1][0])}, ${f(W.wall)}, -vP.y);
  float foot = smoothstep(.0, .4, vP.z), upper = smoothstep(.9, 1.86, vP.z);
  float side = abs(n.x) + max(0., n.z);
  float occluded = 1. - (.73 * rear + .23 * upper) * (1. - .68 * side);
  float seam = band(mod(vP.x, 1.1) - .55, .015) * (1. - side);
  c *= (.86 + .23 * fbm(vP.xz * vec2(2., 3.))) * (.59 + .41 * foot) * (1. - .28 * seam);
  shade = .12 + .65 * occluded; sunny = .25 + .56 * side;
  if (${night}) add = c * (.08 + .23 * upper) * vec3(1., .98, .94);
}
else if (kind == ${ENTRY}) {
  bool end = abs(n.y) > .5; float s = end ? vP.x : -vP.y, z = vP.z;
  float joint = band(mod(s, 1.8) - .9, .014);
  vec2 pin = vec2(mod(s, .9) - .45, mod(z, .6) - .3);
  float hole = 1. - smoothstep(.009, .021 + min(.026, fwidth(s)), length(pin));
  float lid = mix(${f(G.front[1])}, ${f(G.rear[1])}, clamp((-vP.y - ${f(G.front[0])}) / ${f(G.rear[0] - G.front[0])}, 0., 1.));
  float face = (.72 + .38 * fbm(vec2(s, z) * 3.)) * (.82 + .29 * noise(vec2(s * 12., z * 8.)));
  c = mix(c, vec3(dot(c, vec3(.34, .52, .14))) * vec3(.98, 1., 1.12), .11);
  c *= (n.z > .5 ? 1.05 : end ? .6 : .55) * face * (1. - .24 * joint - .52 * hole * (1. - smoothstep(14., 32., far)));
  c *= (.51 + .49 * smoothstep(.0, .83, z)) * (1. + .27 * band(z - lid + .022, .047));
  if (${night}) add = c * .1; else { add = c * (uSunCol * .67 * mix(.3, 1., sunlit(vP)) + uSky) * .526 * roomsFace(n); c = vec3(0.); }
}
else if (kind == ${TUNNEL}) { float deep = smoothstep(${f(G.rear[0])}, ${f(G.deep)}, -vP.y), line = abs(n.y) > .5 ? band(vP.z - .75, .05) : 0.; add = c * roomsDay() * mix(1., .5, deep) + vec3(.42, .2, .07) * deep * (.25 + .75 * smoothstep(.3, 1.4, vP.z)) * (.5 + .5 * step(.5, fract(vP.x / 1.4))) * .24 + vec3(.35, .03, .03) * line; c = vec3(0.); }
else if (kind == ${SHUTTER}) { c *= .62 + .55 * roomsSlot(u.y * 1.5, .1, .25, .95); c *= 1. - .4 * band(fract(u.x / 1.1) * 1.1 - .55, .04); add = c * roomsDay() + (${night} ? c * .3 : vec3(0.)); c *= ${night} ? .5 : 0.; }
else if (kind == ${STONE}) {
  float x = mod(u.x, 1.8), z = mod(vP.z, .9), near = smoothstep(45., 12., far), joint = max(band(x - .9, .02), band(z - .45, .02)), hole = 1. - smoothstep(.02, .035, length(vec2(abs(mod(u.x, .9) - .45), abs(mod(vP.z, .6) - .3))));
  c *= (.86 + .28 * fbm(vec2(u.x * .6, vP.z * 1.1 + u.x * .1))) * (1. - .32 * joint * near) * (1. - .45 * hole * near * step(abs(n.z), .5)) * (1. - .16 * smoothstep(.55, .9, noise(vec2(u.x * 2.2, vP.z * .25))));
  ${deep}
}
else if (kind == ${PANEL}) { float joint = n.z > .5 ? 0. : band(fract(u.x / .9) * .9 - .45, .02) * smoothstep(90., 25., far); c *= (.93 + .14 * fbm(vec2(u.x * .5, vP.z * 1.6))) * (1. - .35 * joint); ${settle} }
else if (kind == ${LED}) {
  float scale = ${f(D.brace_step / 2)}, h = vP.z / ${f(D.high)}, t = (vP.y - (${f(braceStart)})) / scale;
  float joint = band(fract(t + .5) - .5, .018), edge = min(h, 1. - h), front = step(.8, abs(n.x));
  float cover = smoothstep(.02, .075, edge) * front;
  float pixels = roomsSlot(vP.z, .019, .13, .85) - .72;
  c *= (.82 + .3 * h) * (1. - .35 * joint);
  if (uSign > .5) {
    float x = t / 12., tile = floor(x), light = step(.53, hash(vec2(tile, 11.)));
    float flare = smoothstep(.12, .52, fract(x)) * (1. - smoothstep(.53, .91, fract(x)));
    vec3 panel = mix(uTeam * .76, vec3(.54, .58, .64), .14 * flare + .68 * light);
    panel = lettering(panel, vec2(x, h), ${f(D.brace_step * 6 / D.high)}, 8. + mod(3. * tile + 1., 8.));
    add = panel * cover * (.68 + .28 * h + .24 * pixels) * (1. - .55 * joint) * (${night} ? .9 : .71);
  }
  shade = .75;
}
else if (kind == ${BACK}) {
  float t = (vP.y - (${f(braceStart)})) / ${f(D.brace_step / 2)}, h = vP.z / ${f(D.high)};
  float x = abs(fract(t + .5) - .5), slot = band(x - .23, .26) * band(h - .52, .63);
  float cap = band(h - .94, .045), joint = band(x - .045, .033), edge = band(h - .56, .024);
  float catchLight = band(x - .15, .05) * (band(h - .68, .031) + band(h - .8, .034));
  float glint = hash(vec2(floor(t * 2.), floor(h * 4.)));
  float slack = hash(vec2(floor(t * 2.), 4.));
  vec2 lead = vec2(x - .25 + (slack - .5) * (h - .25) * .34, min(0., h - .34) * (.65 + .53 * slack));
  float wire = band(length(lead) - .156, .024) * (1. - smoothstep(.42, .58, h));
  c *= 1. + (.62 + .57 * slack) * wire;
  c *= (.57 + .5 * h) * (1. - .55 * slot) * (.75 + .45 * hash(vec2(floor(t), 2.)));
  c += vec3(.028, .034, .041) * (.43 * cap + .57 * joint + edge * slot);
  c += vec3(.19) * catchLight * (.26 + .92 * glint);
  shade = .72;
}
else if (kind == ${EXTRA.pane} && vP.y > 0. && vP.z < ${f(B.z[1] + 0.1)} && uFlood < .5) {
  float edge = band(fract(u.x / 1.5) - .5, .02) + band(u.y - .98, .04); vec3 v = normalize(uEye - vP);
  add = uLow * .045 * (.4 + 2.2 * pow(1. - abs(dot(n, v)), 3.)) + vec3(.2) * edge * uSky;
}
else if (kind == ${OUTSIDE}) { float patchy = fbm(vP.xy * .03), lot = noise(vP.xy * .09); vec3 land = mix(c * (.8 + .35 * lot), vec3(.07, .1, .035), smoothstep(.47, .6, patchy) * .85); add = land * roomsDay() + (${night} ? land * .03 : vec3(0.)); c = vec3(0.); }
else if (kind == ${FAR}) {
  float id = floor(u.x / 400.); vec4 tint = ROOMS_TINT[int(id)]; vec2 w = vec2(u.x - id * 400., u.y); float flat0 = abs(n.z), hole = 0., pane = 0., line = 0.; vec3 dark = vec3(.075, .09, .105); bool wall0 = flat0 < .5;
  if (wall0) {
    if (${is('windows')}) { pane = roomsSlot(w.x, 3.2, .26, .72) * roomsSlot(w.y, 3., .34, .8); hole = pane; }
    else if (${is('bands')}) { hole = roomsSlot(w.y, 3., .4, .82) * mix(1., .72, roomsSlot(w.x, 3.4, 0., .1)); pane = roomsSlot(w.x, 3.4, .15, .8) * hole; }
    else if (${is('bays')}) { hole = roomsSlot(w.y, 2.95, .42, .92) * roomsSlot(w.x, 6.4, .08, .95); pane = hole * roomsSlot(w.x, 6.4, .2, .5); line = roomsSlot(w.x, 6.4, 0., .08); }
    else if (${is('shop')}) { hole = roomsSlot(w.y, 5.2, .1, .5) * roomsSlot(w.x, 7., .1, .9); pane = hole; }
    else if (${is('slits')}) { hole = roomsSlot(w.x, 5., .4, .58) * roomsSlot(w.y, 3., .25, .85); pane = hole; }
    else if (${is('slats')}) { hole = .35 * roomsSlot(w.x, 1.1, .3, .75) + .25 * roomsSlot(w.x, 12.4, 0., .06); }
    else if (${is('shops')}) { hole = .7 * roomsSlot(w.x, 6.2, .1, .86) * smoothstep(5.2, 3.6, w.y); tint.rgb *= .6 + .9 * hash(vec2(floor(w.x / 6.2), 3.)); pane = hole; }
    else if (${is('portholes')}) { vec2 q = vec2(fract(w.x / 2.4) * 2.4 - 1.2, w.y - 29.4); float r = length(q), e = max(fwidth(w.x), .02); line = .85 * smoothstep(.42 + e, .42 - e, r) * clamp(1.3 - e / 1.2, 0., 1.); }
    else if (${is('ribs')}) { hole = .55 * roomsSlot(w.x, 3.7, .12, .95); }
  }
  if (${is('seams')}) { hole = .28 * max(roomsSlot(w.x + w.y * .55, 3.7, 0., .07), roomsSlot(w.y, 1.7, 0., .08)); }
  float incidence = max(dot(n, uSun), 0.);
  vec2 flatId = floor(w / vec2(3.2, 3.)) + vec2(id * 7., id);
  float lamp = hash(flatId), curtain = hash(flatId + 8.);
  float tone0 = .92 + .16 * noise(w * vec2(.35, .12) + id);
  vec3 wall = mix(tint.rgb, vec3(.8), line) * tone0;
  vec3 daylight = uSky * .48 + roomsDay() * .14 + incidence * uSunCol * .46;
  vec3 glass0 = mix(dark * .4, wall * .54, curtain * curtain);
  if (wall0) {
    float sash = roomsSlot(w.x, 3.2, .47, .51);
    glass0 = mix(glass0, wall, .29 * sash);
  }
  float shadeBelow = 1. - .46 * (1. - smoothstep(2., 16., vP.z));
  add = mix(wall, glass0, hole * .93) * daylight * shadeBelow;
  if (${night}) {
    vec3 light0 = mix(vec3(.63, .38, .17), vec3(.6, .68, .75), curtain * curtain);
    float shade0 = 1. - .42 * roomsSlot(w.y, 3., .56, .82);
    add += wall * .002 + pane * light0 * step(.66, lamp) * (.11 + .48 * curtain) * shade0;
  }
  add = mix(add * .84, vec3(.5, .56, .62) * roomsDay(), .16 * smoothstep(140., 520., far)); c = vec3(0.);
}
else if (kind == ${LEAF}) {
  float id = floor(u.x / 10.), group = mod(id, 3.);
  vec2 branches = vec2(vP.x + vP.y * .78, vP.z * 1.18 - vP.y * .36) + id;
  float clump = fbm(branches * 1.3), fine = fbm(branches * 5.7 + 5.);
  float edge = abs(dot(n, normalize(uEye - vP)));
  float reach = smoothstep(.08, .75, edge) * (1. - smoothstep(.54, .96, u.y));
  float canopy = noise(branches * 2.14 + clump * .95);
  if (id > 0. && fine * .52 + clump * .21 + canopy * .27 < .57 - .32 * reach) discard;
  float lift = smoothstep(.13, .95, u.y + .42 * (clump - .5));
  vec3 leaf = group < .5 ? vec3(.048, .084, .016) : group < 1.5 ? vec3(.076, .094, .025) : vec3(.135, .165, .036);
  vec3 twig = normalize(vec3(1.12 * (canopy - .5), 1.27 * (fine - .5), lift - .24) + n * .51);
  vec3 light0 = uSky * (.25 + .68 * lift) + uSunCol * (.046 + .52 * lift * max(dot(twig, uSun), 0.));
  light0 += uSunCol * .28 * smoothstep(.67, 1., u.y) * smoothstep(.43, .69, fine);
  add = leaf * (.07 + 1.62 * clump) * (.1 + 1.7 * fine) * (light0 + vec3(${night} ? .008 : .05));
  if (id < 1.) add = vec3(.085, .047, .03) * (roomsDay() * .65 + .02);
  add = mix(add, vec3(.42, .48, .5) * roomsDay(), .07 * smoothstep(120., 360., far)); c = vec3(0.);
}
else if (kind == ${HEDGE}) {
  vec2 uv = vec2(vP.y + vP.x * .6, vP.z + vP.x * .35);
  float shrub = fbm(uv * 1.1), twig = noise(uv * 4.7), tip = noise(uv * 13.6);
  float top = ${f(Q.se_hedge.top)} - vP.z;
  if (top < .35 * (1. - shrub) - .16 * tip && n.z < .5) discard;
  float lift = .58 + .42 * smoothstep(.25, 3.9, vP.z);
  lift += .41 * (1. - smoothstep(.02, .6, top));
  vec3 leaf = mix(vec3(.026,.055,.012), vec3(.115,.16,.032), shrub);
  add = leaf * (.26 + .85 * twig + .46 * tip) * lift * (uSky + .42 * uSunCol + vec3(.015));
  c = vec3(0.);
}
else if (kind == ${HILL}) { float fold = fbm(vec2(u.x * .012, vP.z * .02 + u.x * .006)), wood = fbm(vec2(u.x * .06, vP.z * .09)), low = 1. - smoothstep(12., 26., vP.z); add = mix(c * (.86 + .2 * fold + .12 * wood), vec3(.5, .56, .6), .4 * low) * roomsDay(); c = vec3(0.); }`

const [[lx0, ly0], [lx1, ly1]] = F.lawn, on = (colour, light = F.light) => vec3(hex(colour), light), within = ([[x0, y0], [x1, y1]]) => `box(p, vec2(${f((x0 + x1) / 2)}, ${f((y0 + y1) / 2)}), vec2(${f((x1 - x0) / 2)}, ${f((y1 - y0) / 2)}))`
const [m0, m1] = F.mat_x, [n0, n1] = F.mat_y, pit = [[-12.4, -G.deep], [12.4, F.mat_y[1]]], under = [[-48, 44], [48, 47.4]], middle = [[-B.x[0], 44], [B.x[0], d.front_wall_back + B.centre_deep]]
export const floor = {
  head: `
uniform float uSign;
float boardShade(vec2 p, vec2 ray, vec2 ends, float width, float aa) {
  float edge = max(ends.x - p.x, p.x - ends.y);
  float contact = max(edge, abs(p.y) - .5 * width);
  if (abs(ray.y) > .01) {
    float t = clamp(-p.y / ray.y, 0., 1.), x = p.x + t * ray.x;
    float reach = abs(p.y + .5 * ray.y) - .5 * (width + abs(ray.y));
    float gap = max(reach, max(ends.x - x, x - ends.y));
    sunny *= smoothstep(-aa, aa, gap);
  }
  return .31 + .69 * smoothstep(-.04, .24 + aa, contact);
}
float supportShade(vec2 p, float spacing, float size, float aa) {
  float leg = abs(mod(p.x + .5 * spacing, spacing) - .5 * spacing);
  return .42 + .58 * smoothstep(-.02, .14 + aa, max(leg - size, abs(p.y) - size));
}`,
  size: [160, 110], edge: 12, stripe: 5.25, tint: 'vec3(.64, .74, .46)',
  paint: `
float pitD = ${within(pit)}, ne = ${within(F.ne_corner)}, nw = ${within(F.nw_corner)}, sw = ${within(F.sw_corner)};
float below = min(${within(under)}, ${within(middle)});
if (o > .6 && min(min(pitD, below), min(ne, min(nw, sw))) > 0.) discard;
lawn = inside(${within(F.lawn)});
float speck = mix(1., grain, .7), close = smoothstep(26., 6., far), mid = smoothstep(70., 25., far);
vec3 fake = ${on(F.turf)} * (.9 + .16 * mottle) * speck; c = fake;
vec3 pale = ${on(F.paving)} * (.93 + .16 * fbm(p * 1.3)), old = ${on(F.pale)} * (.88 + .24 * fbm(p * .9));
float paved = inside(${within(F.main_paving)}), rim = p.y - ${f(-d.front_wall_main)}, cell = mod(p.x, 1.5) - .75, slab = band(abs(cell) - .75, .02), lid = max(band(rim - .3, .03), band(rim - .92, .035)) * step(abs(cell), .5) + band(abs(cell) - .5, .012) * step(.3, rim) * step(rim, .92);
vec3 strip = pale * (1. - .22 * slab * mid) * (1. - .45 * min(lid, 1.) * mid) * (1. - .1 * smoothstep(.2, 0., rim));
vec3 weave = ${on(F.main_turf_colour)} * (.8 + .4 * noise(p * vec2(23., 31.)) * close + .2 * (1. - close)) * (.92 + .16 * mottle);
c = mix(c, weave, inside(${within(F.main_turf)}));
c = mix(c, strip, paved);
c = mix(c, old, max(inside(${within(F.back_pale)}), max(inside(nw), inside(sw))));
vec2 brick = vec2(p.x / .2 + .5 * floor(p.y / .1), p.y / .1); float grout = max(band(fract(brick.x) - .5, .08), band(fract(brick.y) - .5, .12)) * close;
vec3 red = ${on(F.red)} * (.86 + .26 * fbm(p * vec2(.6, 1.2))) * (1. + .16 * (hash(floor(brick)) - .5) * close) * (1. - .25 * grout); c = mix(c, red, inside(${within(F.back_red)}));
float drain = band(p.y - 43.6, .3) * step(q.x, 41.); c = mix(c, ${on('#8f908c')} * mix(.8, .5 + .5 * step(.4, fract(p.x * 18.)), close), drain);
c = mix(c, ${on(F.teal)} * (.92 + .16 * mottle) * speck, inside(${within(F.teal_strip)}));
c = mix(c, ${on(F.corner)} * (.9 + .2 * mottle) * speck, inside(ne));
c = mix(c, ${on(F.bench)} * (.9 + .2 * mottle) * speck, inside(pitD));
float along0 = clamp((p.y - ${f(n0)}) / ${f(n1 - n0)}, 0., 1.), half0 = mix(${f(m0)}, ${f(m1)}, along0), mat = max(q.x - half0, max(${f(n0 - 3)} - p.y, p.y - ${f(n1)}));
c = mix(c, mix(${on(F.mat)}, ${on(F.mat_light)}, step(.5, fract(p.x / ${f(2 * F.mat_stripe)}))) * (.92 + .16 * mottle) * speck, inside(mat));
c = mix(c, ${on('#e4e5e0')}, inside(abs(q.x - half0 - ${f(F.mat_edge / 2)}) - ${f(F.mat_edge / 2)}) * step(${f(n0)}, p.y) * step(p.y, ${f(n1)}));
float board = ${within([[-F.mat_x[0] - 0.9, F.strip_y[0]], [F.mat_x[0] + 0.9, F.strip_y[1]]])}; float groove = band(fract(p.x / .68) - .5, .03), slot = band(abs(mod(p.x + .68, 1.36) - .68) - .17, .035) * band(p.y - ${f((F.strip_y[0] + F.strip_y[1]) / 2)}, .16);
c = mix(c, ${on('#dfe0dc')} * (.93 + .09 * mottle - (.27 * groove + .71 * slot) * mid) * (.75 + .25 * smoothstep(.0, .05, -board)), inside(board));
float ruled = max(${F.lines.y.map(y => `band(p.y - ${f(y)}, ${f(F.lines.wide)})`).join(', ')}) * step(${f(F.lines.x[1][0])}, q.x) * step(q.x, ${f(F.lines.x[1][1])}); c = mix(c, ${on('#e6e6e2')}, ruled);
if (below < 0. && o > -.2) c = ${on('#77736b')} * mix(.75, .3, smoothstep(0., 2.6, o)) * (.94 + .12 * mottle);
if (pitD < 0.) {
  c *= mix(1., .3, smoothstep(43.5, 48., q.y));
  float wall = smoothstep(${f(G.half - .25)}, ${f(G.half)}, q.x);
  float rear = smoothstep(${f(W.roof[1][0] - .55)}, ${f(W.wall)}, q.y);
  spread *= 1. - .69 * wall * rear;
  spread *= 1. - .43 * (1. - smoothstep(.0, .54, abs(q.x - ${f(G.half)}))) * smoothstep(${f(G.front[0] - .18)}, ${f(G.front[0])}, q.y);
}
vec2 ray = uSun.xy / max(.075, uSun.z);
float aa = clamp(.45 * length(fwidth(p)), .025, .2);
if (p.y > ${f(touchline.y - touchline.high / .075 - .5)} && uSign > .5) {
  vec2 b = p - vec2(${f(touchline.x)}, ${f(touchline.y + touchline.thick / 2)});
  float length0 = ${f(touchline.wide * touchline.colours.length)}, gap = ${f(touchline.wide / touchline.supports)};
  spread *= boardShade(b, ray * ${f(touchline.high)}, vec2(0., length0), ${f(touchline.thick)}, aa);
  if (b.x > 0. && b.x < length0) spread *= supportShade(b - vec2(.5 * gap, ${f(foot - touchline.thick / 2)}), gap, .045, aa);
}
if (q.x > ${f(Math.min(-D.south[0], D.north[0]) - D.high / .075 - .5)}) {
  bool south = p.x < 0.;
  vec2 limit = south ? vec2(${D.south.slice(1).map(f)}) : vec2(${D.north.slice(1).map(f)});
  float x = south ? ${f(D.south[0] - D.thick / 2)} : ${f(D.north[0] + D.thick / 2)};
  spread *= boardShade(vec2(p.y, p.x - x), ray.yx * ${f(D.high)}, limit, ${f(D.thick)}, aa);
  if (south && p.y > limit.x && p.y < limit.y) spread *= supportShade(vec2(p.y - (${f(braceStart)}), p.x - x + .62), ${f(D.brace_step)}, .17, aa);
}`
}

const silver = albedo(0xb6babc, 1), zinc = albedo(0x9ea2a2, 1), white = albedo(0xeceded, 1), black = albedo(0x1f2023, 1), grey = albedo(0x6b6e70, 1), blue = albedo(hex(A.blue), 1), red = albedo(hex(W.red), 1), pale = albedo(hex(W.white), 1), beige = albedo(0x8d7a58, 1)
const cube = (mesh, [x0, x1], [y0, y1], [z0, z1], colour, kind = 0) => mesh.box([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [Math.abs(x1 - x0) / 2, 0, 0], [0, Math.abs(y1 - y0) / 2, 0], [0, 0, Math.abs(z1 - z0) / 2], colour, kind)
const lit = (mesh, [x0, x1], [y0, y1], z, bright, colour = 0xfff4e0) => mesh.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], colour, EXTRA.lit, [bright, 0, bright, 0, bright, 1, bright, 1])
const frame = (mesh, y, xs, zs, thick, colour, deep = thick) => { for (const x of xs) mesh.beam([x, y, zs[0]], [x, y, zs.at(-1)], thick, colour, 0, deep); for (const z of zs) mesh.beam([xs[0], y, z], [xs.at(-1), y, z], deep, colour, 0, thick) }
const disc = (mesh, at, r, bright, colour = 0xfff4e0) => { const p = i => at(r * Math.cos((i + 0.5) * Math.PI / 4), r * Math.sin((i + 0.5) * Math.PI / 4)); for (const q of [[0, 1, 2, 3], [3, 4, 7, 0], [4, 5, 6, 7]]) mesh.quad(...q.map(p), colour, EXTRA.lit, [bright, 0, bright, 0, bright, 1, bright, 1]) }
const chair = (mesh, x, y, z, { half = 0.23, seat = 0.44, high = 0.86, arms = false, kind = 0 }, colour) => {
  cube(mesh, [x - half, x + half], [y - 0.22, y + 0.22], [z + seat - 0.07, z + seat], colour, kind); mesh.box([x, y - 0.25, z + (seat + high) / 2 + 0.02], [half, 0, 0], [0, 0.03, 0.008], [0, -0.04, (high - seat) / 2], colour, kind)
  if (arms) for (const e of both) cube(mesh, [x + e * half - 0.03, x + e * half + 0.03], [y - 0.24, y + 0.2], [z + 0.06, z + seat + 0.2], colour)
}
const benches = W.x.map(([a, b]) => { const s = Math.sign(a + b); return { a, b, s, near: s > 0 ? a : b, far: s > 0 ? b : a } }), [[r0, k0], [r1, k1]] = W.roof, roofAt = y => mix(k1, k0, (y - r1) / (r0 - r1))
const seats3 = [1, 2, 3].map(row => tread(decks.main_club, row))

const drawn = {
  gate_main_club_door({ mesh }) {
    const wood = albedo(0xb3aea2, 1), y = -club.glass + 0.05, z = club.floor, h = C.door_wide / 2
    for (const x of club.doors) if (Math.abs(x) < C.x) { frame(mesh, y, [x - h, x - 0.045, x + 0.045, x + h], [z + 0.06, z + C.door_high], 0.075, wood, 0.08); for (const e of both) mesh.beam([x + e * 0.13, y + 0.07, z + 0.75], [x + e * 0.13, y + 0.07, z + 1.35], 0.025, silver) }
  },
  room_main_club_lamp({ mesh }) { for (const at of C.lamp_at) for (let x = -C.x + 1.4; x < C.x; x += C.lamp_step) disc(mesh, (i, j) => [x + i, -at + j, club.ceiling - 0.015], 0.075, 2.6) },
  seat_main_club_chair({ mesh }) {
    const dark = albedo(0x26262a, 1), [c0, c1] = C.centre, rests = club.doors.filter(x => x > c0 - 1 && x < c1)
    for (const { at, floor } of seats3) for (const door of rests) for (const from of [door + 1.25, door + 5.28]) for (let i = 0; i < 5; i++) { const x = from + i * 0.61; if (x < c1 - 0.3) chair(mesh, x, -at + 0.12, floor, { half: 0.27, high: 0.82, arms: true }, dark) }
  },

  seat_press({ mesh }) { for (const { x: [a, b], y, z } of desks) { const n = Math.round((b - a) / P.desks.seat_step), step = (b - a) / n; for (let i = 0; i < n; i++) chair(mesh, a + (i + 0.5) * step, -y - P.desks.thick - 0.2, z, { half: 0.21, high: 0.82 }, black) } },
  desk_press_cover({ mesh }) { for (const { x: [a, b], y, z } of desks) for (const x of even(a + 0.31, b - 0.31, Math.round((b - a) / P.desks.seat_step) - 1)) mesh.box([x, -y - 0.22, z + P.desks.high + 0.08], [0.25, 0, 0], [0, 0.13, 0.02], [0, -0.03, 0.08], white) },
  side_boards_back({ mesh }) {
    const { y, x, wide, high, thick, colours, bays, supports } = touchline
    const rail = albedo(0xddd5bf), rear = y + thick, frame = rear + timber
    for (const [i, colour] of colours.entries()) {
      const a = x + i * wide, b = a + wide - .04
      cube(mesh, [a, b], [y, rear], [.02, high], albedo(hex(colour), 1), SIGN)
      for (const z of [0, high - timber]) cube(mesh, [a, b], [rear, frame], [z, z + timber], rail, SIGN)
      for (const p of even(a + timber / 2, b - timber / 2, bays)) cube(mesh, [p - timber / 2, p + timber / 2], [rear, frame], [timber, high - timber], rail, SIGN)
      for (let j = 0; j < supports; j++) {
        const p = mix(a, b, (j + .5) / supports)
        mesh.beam([p, frame, high - timber / 2], [p, y + foot, timber / 2], timber, rail, SIGN)
        mesh.beam([p, rear, timber / 2], [p, y + foot, timber / 2], timber, rail, SIGN)
      }
    }
  },
  day_ad_cloth({ mesh }) {
    const { black, front: [y], front_z: [low, high] } = wall
    for (const [i, [a, b]] of pairs(even(-black, black, D.drapes)).entries()) {
      const colour = albedo(i % 2 ? 0xb02872 : 0xe2e0ee)
      const at = (t, h) => {
        const sag = 4 * t * (1 - t)
        return [mix(a + .02, b - .02, t), y - .04 - .045 * sag - .03 * (1 - h), mix(low + .07, high, h) - .055 * sag]
      }
      for (const [p, q] of pairs(even(0, 1, 6))) mesh.quad(at(p, 0), at(q, 0), at(q, 1), at(p, 1), colour, SIGN, [p, 0, q, 0, q, 1, p, 1])
    }
  },
  rail_press({ mesh }) {
    const line = Array.from({ length: P.desks.sides + 1 }, (_, i) => press.step(i)), high = [0.45, 0.92]
    for (const [a, b] of P.aisles) for (const x of [a + 0.03, b - 0.03]) { const points = [line[0], line.at(-1)].map(({ y, z }) => [x, -y, z]); for (const h of high) rail(mesh, points, h, 0.045, silver); for (const { y, z } of line.filter((_, i) => i % 2 === 0 || i === line.length - 1)) mesh.beam([x, -y, z], [x, -y, z + 0.92], 0.045, silver, KIND.steel) }
  },
  rail_press_deck({ mesh }) {
    const { deck: { y, z }, deckFront } = press, [[a], [b1]] = [P.aisles[0], [P.aisles[1][1]]], m = [P.aisles[0][1], P.aisles[1][0]]
    const lines = [[[-P.x, -y - 0.06, z], [a, -y - 0.06, z]], [[m[0], -y, z], [m[0], -deckFront - 0.06, z], [m[1], -deckFront - 0.06, z], [m[1], -y, z]], [[b1, -y - 0.06, z], [P.x, -y - 0.06, z]]]
    for (const points of lines) { for (const h of [0.4, 0.72, 1.05]) rail(mesh, points, h, 0.045, silver); posts(mesh, points, 1.5, [0, 1.05], 0.05, silver) }
  },
  room_press_frame({ mesh }) {
    const y = -press.front - P.sill + 0.03, [z0, z1] = press.window, metal = albedo(0xa4a7a6, 1)
    for (const [a, b] of [...P.windows, ...P.shutters]) frame(mesh, y, [a + 0.04, b - 0.04], [z0 + 0.04, z1 - 0.04], 0.07, metal, 0.09); for (const [a, b] of P.windows) mesh.beam([(a + b) / 2, y, z0], [(a + b) / 2, y, z1], 0.05, metal)
    const [k0, k1] = press.z, front = -press.front + 0.03; for (const z of [k0 + 0.06, press.board[1] + 0.12, k1 - 0.06]) mesh.beam([-P.x, front, z], [P.x, front, z], 0.06, metal, 0, 0.1); for (const x of [-P.x + 0.05, P.x - 0.05]) mesh.beam([x, front, k0], [x, front, k1], 0.1, metal, 0, 0.06)
  },
  room_press_camera({ mesh }) {
    const [x, wide, deep] = P.camera, y = -press.front, z = press.ledge[1]
    cube(mesh, [x - wide / 2, x + wide / 2], [y, y + deep], [z - 0.1, z - 0.02], zinc); const points = [[x - wide / 2, y, z], [x - wide / 2, y + deep, z], [x + wide / 2, y + deep, z], [x + wide / 2, y, z]]; rail(mesh, points, 0.42, 0.04, zinc); posts(mesh, points, 0.7, [0, 0.42], 0.04, zinc)
    for (const [i, j] of [[-0.2, 0.15], [0.2, 0.15], [0, 0.5]]) mesh.beam([x + i, y + j, z], [x, y + 0.3, z + 0.42], 0.03, black); cube(mesh, [x - 0.11, x + 0.11], [y + 0.08, y + 0.5], [z + 0.42, z + 0.66], black); mesh.tube([x, y + 0.5, z + 0.54], [x, y + 0.68, z + 0.54], 0.07, black, 0, 6)
  },
  room_press_roof_gear({ mesh }) {
    for (const [x, y] of P.gear.at) { const z = press.z[1], high = P.gear.high; mesh.beam([x, y, z], [x, y, z + high], 0.09, grey); for (const e of both) mesh.beam([x + e * 0.5, y, z], [x, y, z + 0.7], 0.05, grey); for (const e of both) for (const h of [high - 0.35, high - 1]) cube(mesh, [x + e * 0.3 - 0.17, x + e * 0.3 + 0.17], [y - 0.14, y + 0.16], [z + h - 0.24, z + h + 0.24], black) }
  },

  gate_players_lamp({ mesh }) { for (const y of [46.2, 48.6, 51]) for (const x of [-1.9, 1.9]) lit(mesh, [x - 0.55, x + 0.55], [-y - 0.06, -y + 0.06], G.lintel - 0.02, 1.6, 0xffc27a) },
side_main_foot_box({ mesh }) { const { long, deep, high } = X, y = -d.front_wall_main, stone = albedo(0xc6c7c6, 1); for (const x of X.x) { cube(mesh, [x - long / 2, x + long / 2], [y, y + deep], [0, high], stone); for (const k of [0.06, 0.1]) mesh.beam([x - long / 2 + 0.02, y + deep - k, high], [x + long / 2 - 0.02, y + deep - k, high], 0.014, grey) } },

  room_bench_frame({ mesh }) {
    for (const { a, b, s, far } of benches) {
      for (const x of even(a, b, W.panels)) {
        mesh.beam([x, -W.wall + .05, W.wall_top], [x, -W.wall + .05, roofAt(W.wall) - .05], .06, zinc, KIND.steel)
        mesh.beam([x, -r0, k0 - .043], [x, -r1, k1 - .043], .052, zinc, KIND.steel, .11)
      }
      for (const y of [r1 + .03, mix(r1, r0, .5), W.wall - .05, r0 - .03]) mesh.beam([a, -y, roofAt(y) - .065], [b, -y, roofAt(y) - .065], .068, zinc, KIND.steel, y < 41 ? .14 : .09)
      mesh.tube([far - s * 0.12, -r1 - 0.05, 0], [far - s * 0.12, -r1 - 0.05, k1 - 0.05], 0.04, silver, KIND.steel, 8)
      for (const k of [0.25, 0.5, 0.75]) { const x = mix(a, b, k); for (const e of both) mesh.beam([x + e * 0.12, -W.wall + 0.04, 0.95], [x + e * 0.12, -W.wall + 0.75, roofAt(W.wall - 0.75) - 0.08], 0.05, zinc, KIND.steel, 0.08) }
    }
  },
  room_bench_lamp({ mesh }) { for (const { a, b } of benches) for (const y of [41.5, 42.4]) for (const [p, q] of pairs(even(a + 0.4, b - 0.4, 4))) { const z = roofAt(y) - 0.13; cube(mesh, [p + 0.2, q - 0.2], [-y - 0.03, -y + 0.03], [z, z + 0.05], white); lit(mesh, [p + 0.22, q - 0.22], [-y - 0.025, -y + 0.025], z - 0.004, 2) } },
  room_bench_louver({ mesh }) { for (const { s, far } of benches) { const x = far - s * 0.75, y = -W.wall + 0.035; frame(mesh, y, [x - 0.36, x + 0.36], [0.45, 1.25], 0.05, zinc); for (let z = 0.55; z < 1.2; z += 0.1) mesh.box([x, y, z], [0.33, 0, 0], [0, 0.02, -0.03], [0, 0.004, 0.006], grey) } },
  side_bench_seat({ mesh }) {
    for (const { a, b, s, near, far } of benches) { const n = W.seats, from = near + s * 0.55, to = far - s * 0.75; for (let i = 0; i < n; i++) { const x = mix(from, to, i / (n - 1)), colour = s < 0 ? black : i % 2 ? pale : red; chair(mesh, x, -W.seat_y, 0, { half: 0.24, seat: 0.42, high: s < 0 ? 0.98 : 0.92, kind: DUGOUT }, colour); mesh.beam([x, -W.seat_y, 0], [x, -W.seat_y, 0.36], 0.09, black) } }
  },
  side_bench_stair({ mesh }) {
    const [a, b] = W.stair, n = 3, high = d.front_wall_main_top, y = -d.front_wall_main, tread0 = 0.28
    for (let i = 0; i < n; i++) cube(mesh, [a, b], [y, y + (n - i) * tread0], [i * high / n, (i + 1) * high / n], zinc)
    for (const x of [a + 0.03, b - 0.03]) { const points = [[x, y + n * tread0, 0], [x, y, high]]; for (const h of [0.5, 0.9]) rail(mesh, points, h, 0.04, silver); posts(mesh, points, 0.9, [0, 0.9], 0.04, silver) }
  },

  room_back_ground_frame({ mesh }) {
    const { posts: y, x: xs } = ground0, [z0, z1] = B.z, metal = albedo(0xc4c9cb, 1)
    for (const x of xs) mesh.beam([x, y, z0], [x, y, z1], 0.1, metal, 0, 0.12); for (const s of both) { const [a, b] = B.x.map(x => s * x); mesh.beam([a, y, z0 + 0.08], [b, y, z0 + 0.08], 0.12, metal, 0, 0.1); mesh.beam([a, y + 0.3, 0.98], [b, y + 0.3, 0.98], 0.04, metal) }
  },
  gate_back_center_frame({ mesh }) { const y = d.front_wall_back + 2.4, dark = albedo(0x7d2230, 1); frame(mesh, y, [-3, -1.6, 0, 1.6, 3], [0, B.centre_z - 0.04], 0.07, dark) },
  side_back_net({ mesh, bars }) {
    const { y, step, count, high, foot } = N, thread = albedo(0xdfe3e2, 1)
    for (const s of both) {
      const line = [[s * step, y, 0], [s * step * count, y, 0]]
      for (const x of span(1, count, 1).map(k => s * k * step)) { mesh.beam([x, y, 0], [x, y, high], 0.05, white, KIND.steel); mesh.beam([x, y, 0.03], [x, y + foot, 0.03], 0.05, white, KIND.steel) }
      rail(mesh, line, 0.04, 0.04, white); rail(mesh, line, high - 0.02, 0.012, white); net(bars, line, [0.05, high], { gap: 0.12, bar: 0.003 }, thread)
    }
  },

  room_family_lamp({ mesh }) { const [z0, z1] = A.band; for (const x of A.lamps) { const y = A.front - 0.02; disc(mesh, (i, j) => [x + i, y - 0.02, (z0 + z1) / 2 + j], 0.13, 1.5, 0xf4f4ee); mesh.tube([x, y - 0.015, (z0 + z1) / 2], [x, A.front, (z0 + z1) / 2], 0.17, white, 0, 10) } },
  room_family_frame({ mesh }) {
    const y = A.wall + 0.1, high = A.band[0] - 0.06, metal = albedo(0x8895a2, 1)
    for (const [a, b, z] of A.windows) frame(mesh, y, even(a + 0.03, b - 0.03, Math.round((b - a) / 1.25)), [z + 0.03, high - 0.03], 0.06, metal)
    for (const [a, b, z] of A.windows) cube(mesh, [a, b], [A.wall - .08, y], [z - .045, z + .02], white, KIND.steel)
    for (const [a, b] of A.openings) for (const h of [0.55, 1.05]) mesh.beam([a, A.wall + 0.05, A.floor + h], [b, A.wall + 0.05, A.floor + h], 0.05, blue, KIND.steel)
    const { x, tip: [ty, tz], panels } = A.canopy
    mesh.beam([-x, ty, tz - .08], [x, ty, tz - .08], .08, metal, KIND.steel, .16)
    for (const p of even(-x, x, panels)) mesh.beam([p, ty, tz], [p, A.front - .06, A.band[1] + .09], .052, metal, KIND.steel, .06)
    for (const s of both) { cube(mesh, [s * x - 0.06, s * x + 0.06], [ty - 0.05, ty + 0.3], [tz - 0.24, tz + 0.05], metal); mesh.beam([s * (x - 0.05), ty + 0.1, tz - 0.16], [s * (x - 0.05), A.front, A.band[1] - 0.08], 0.09, metal, 0, 0.14) }
  },
  rail_family_terrace({ mesh }) { const points = A.x.map((x, i) => [x + (i ? -0.1 : 0.1), terrace + 0.06, A.curb[1]]); for (const h of [0.25, 0.5]) rail(mesh, points, h, 0.045, blue); posts(mesh, points, 1.5, [0, 0.5], 0.045, blue) },

  room_back_top_mullion({ mesh }) {
    const { front: y, sill, window: [h0, high] } = top, [g0, g1] = R.glass, dark = albedo(0x3b444a, 1)
    for (const z of [top.low, sill]) mesh.beam([-R.x, y - R.boards.thick, z], [R.x, y - R.boards.thick, z], R.boards.thick, dark, KIND.steel, .08)
    even(g0, g1, windowCount).forEach((x, i) => { const main = i % 4 === 0; mesh.beam([x, y + 0.02, sill], [x, y + 0.02, high], main ? 0.13 : 0.05, main ? beige : dark, 0, main ? 0.12 : 0.07) }); for (const z of [sill + 0.05, mix(sill, high, 0.36), high - 0.04]) mesh.beam([g0, y + 0.02, z], [g1, y + 0.02, z], 0.08, dark, 0, 0.06)
    for (const [a, b] of R.windows) frame(mesh, y + 0.1, [a + 0.03, mix(a, b, 0.5), b - 0.03], [h0 + 0.03, high - 0.03], 0.06, dark)
  },

  side_led_south_brace({ mesh }) {
    const [x, y0, y1] = D.south, back = x - D.thick, steel = albedo(0x9ea6ab), dark = albedo(0x212528), weight = albedo(0x8eaa8b)
    for (const [, y] of along([[back, braceStart, 0], [back, braceEnd, 0]], D.brace_step)) {
      const joint = [back - .055, y, D.high * .7], end = [back - ledFoot + .08, y, .04]
      mesh.beam([back - .035, y, .02], [back - .035, y, D.high], .065, dark)
      mesh.beam(joint, end, .035, steel, KIND.steel)
      mesh.beam([back, y, .025], [back - ledFoot, y, .025], .055, dark)
      const turn = .06 * Math.sin(y * 3), centre = back - .56
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
      const bottom = corners.map(([i, j]) => [centre + i * .18, y + j * .23 + turn * i, .006])
      const crest = corners.map(([i, j]) => [centre + i * .105 + turn, y + j * .12 + turn * i, .109 + j * turn * .42])
      mesh.quad(...crest, weight)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        mesh.quad(bottom[i], bottom[j], crest[j], crest[i], weight)
      }
    }
    for (const z of [.055, D.high - .06]) mesh.beam([back - .026, y0, z], [back - .026, y1, z], .052, dark)
  },
  side_goal_net_post({ mesh }) {
    const { x, y, high } = D.pole, dark = albedo(0x17181b, 1), { length, goal } = PITCH, net0 = length / 2 + goal.depth - 0.1
    for (const s of both) for (const e of both) { mesh.beam([s * x, e * y, 0], [s * x, e * y, high], 0.07, dark, KIND.steel); cube(mesh, [s * x - 0.2, s * x + 0.2], [e * y - 0.2, e * y + 0.2], [0, 0.05], dark); mesh.beam([s * x, e * y, high - 0.15], [s * net0, e * goal.width / 2, goal.height - 0.12], 0.012, 0xd8dada) }
  },

  gate_nw_red_bar({ mesh }) { const { x, y: [a, b], z: [z0, z1] } = Q.nw_gate, m = (a + b) / 2, edge = albedo(0xa8485a, 1); for (const [p, q] of [[a, m - 0.02], [m + 0.02, b]]) { for (const y of [p + 0.05, q - 0.05]) mesh.beam([x - 0.02, y, z0], [x - 0.02, y, z1], 0.08, edge, 0, 0.05); for (const z of [z0 + 0.06, mix(z0, z1, 0.5), z1 - 0.05]) mesh.beam([x - 0.02, p, z], [x - 0.02, q, z], 0.05, edge, 0, 0.08) } for (const y of [a - 0.09, b + 0.09]) mesh.beam([x, y, z0 - 0.4], [x, y, z1 + 0.15], 0.14, grey) },
  wall_ne_fence({ mesh, bars }) { const { line, post, net: tall, step } = Q.ne_fence, points = line.map(([x, y]) => [x, y, -0.5]); posts(mesh, points, step, [0, post + 0.5], 0.09, white); rail(mesh, points, post + 0.45, 0.06, white); rail(mesh, points, tall + 0.5, 0.05, white); net(bars, points, [0, tall + 0.5], { gap: 0.05, bar: 0.04 }, albedo(0x3d6b4c, 1)) },
  side_se_lamp({ mesh }) { const [x, y, z] = Q.se_lamp; mesh.tube([x, y, -0.5], [x, y, z], 0.09, grey, 0, 8); mesh.beam([x, y, z], [x + 1.5, y, z + 0.25], 0.07, grey); cube(mesh, [x + 1.3, x + 2], [y - 0.13, y + 0.13], [z + 0.16, z + 0.3], silver) }
}

const matte = mesh => ({ quad: (a, b, c, e, colour, kind, uv) => mesh.quad(a, b, c, e, colour, kind || MATTE, uv), box: (o, x, y, z, colour, kind) => mesh.box(o, x, y, z, colour, kind || MATTE), beam: (p, q, thick, colour, kind, high) => mesh.beam(p, q, thick, colour, kind || MATTE, high), tube: (p, q, r, colour, kind, n) => mesh.tube(p, q, r, colour, kind || MATTE, n) })
export const pieces = Object.fromEntries(Object.entries(drawn).map(([name, draw]) => [name, ({ mesh, bars, glass }) => draw({ mesh: matte(mesh), bars, glass })]))
