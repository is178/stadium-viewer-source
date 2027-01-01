import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'
import { EXTRA } from '../../src/detail/extras.js'
import { stadium } from './geometry.js'
import { light } from './stands.js'

const { steps, players, gate, front } = stadium.shell.stands
const [span, headroom, canopy] = players.inner, frame = players.thick
const lintel = (players.soffit + headroom + frame) / 2
const PORTAL = 60, JAMB = 61, ENTRY = 62
const groups = [
  [KIND.step, 1.3, 'step_lower step_vip step_upper_front step_upper_back step_home_mid step_home_front step_home_back'],
  [EXTRA.aisle, 1.15, 'step_lower_aisle step_upper_aisle step_corner gate_lower gate_home_lower step_home_link gate_aisle'],
  [50, .95, 'wall_front wall_stair wall_vip wall_upper wall_home_top wall_home_mid wall_boxes gate_cuts gate_lintel gate_frame'],
  [PORTAL, .95, 'gate_inner'],
  [ENTRY, .95, 'gate_players'],
  [51, 1.05, 'wall_cross wall_low_back'],
  [52, .85, 'step_nosing'],
  [53, .9, 'gate_steps'],
  [54, .8, 'gate_gutter gate_other_grates'],
  [55, 1, 'gate_a gate_b gate_c gate_d gate_corner gate_shade wall_feet'],
  [56, .85, 'exit_door gate_doors'],
  [57, 1, 'exit_light'],
  [58, 1, 'wall_walk step_rear_platform step_cross step_exit step_home_cross'],
  [59, 1.1, 'wall_rear wall_rear_brace wall_home_return step_last']
]

export const looks = Object.fromEntries(Object.entries(light).map(([name,colour]) => [name,[albedo(colour),KIND.concrete]]))
for (const [kind,brightness,names] of groups) {
  for (const name of names.split(' ')) looks[name] = [albedo(light[name],brightness),kind]
}
export const pieces = {
  // 選手口。奥の両開きの戸の手前に、白い門形の内枠と短いひさしが重なる。
  gate_inner_frame({ mesh }) {
    const y = -players.end, limit = span/2, h = headroom, rim = albedo(0xd5d9dc, .72)
    for (const k of [-1,1]) {
      const x = k * (limit + frame/2)
      mesh.beam([x,y+canopy/2,0],[x,y+canopy/2,h],frame,rim,JAMB,canopy)
    }
    const lip = y + canopy, back = y + frame/2
    mesh.box([0,lip,h+frame/2],[limit+frame,0,0],[0,frame/2,0],[0,0,frame/2],rim,JAMB)
    mesh.beam([-limit,back,h-frame/4],[limit,back,h-frame/4],frame/2,rim,JAMB)
    mesh.beam([-players.half,back,lintel],[players.half,back,lintel],frame,rim,JAMB)
    for (const x of [-limit,0,limit]) {
      mesh.beam([x,back,h],[x,back,lintel-frame/2],frame/2,rim,JAMB)
    }
  }
}
// 写真と合わせるときの、時間帯の分け方（0〜1）。lowSun は日が低い昼、highSun は日が高い昼、overcast は曇り、twilight は照明が点き始めた夕方。
export const head = `
float lowSun() { return uSunCol.r > 0. ? 1. - smoothstep(.5, .64, uSun.z) : 0.; }
float highSun() { return uSunCol.r > 0. ? smoothstep(.5, .64, uSun.z) : 0.; }
float overcast() { return uSunCol.r > 0. ? 0. : 1. - smoothstep(.12, .3, uFlood); }
float twilight() { return uSunCol.r > 0. ? 0. : smoothstep(.3, .5, uFlood) * (1. - smoothstep(.62, .82, uFlood)); }`
export const kinds = `if (kind == 50 || kind == 51 || kind == 59) {
  float x = u.x / ${steps.joints}, joint = band(fract(x + .5) - .5, .007);
  float mottle = fbm(vec2(u.x * 1.4, vP.z * 2.6));
  float stains = smoothstep(.52, .8, noise(vec2(u.x * 17., vP.z * .45)));
  float grain = noise(vec2(u.x * 53., vP.z * 62.));
  c *= .83 + .21 * mottle + .09 * grain + .065 * hash(vec2(floor(x), floor(vP.z * .1)));
  if (abs(n.z) < .5) {
    c *= 1. - .43 * joint - .09 * (1. - smoothstep(0., .19, u.y)) - .13 * stains * smoothstep(.18, 1., u.y);
    float bolt = length(vec2((fract(x * 2.) - .5) * 1.075, fract(u.y * 2.) * .44 - .22));
    c *= 1. - .25 * band(bolt, .034) * (1. - smoothstep(5., 22., far));
    if (kind == 51) {
      float panel = step(.7, u.y);
      c *= mix(vec3(.91,.93,.96),vec3(.77,.72,.66),panel);
      c *= 1. - .35 * max(band(u.y - .7,.014), band(fract(u.x / .54 + .5) - .5,.026) * (1. - panel));
    }
  } else if (n.z < 0.) { shade = .39; sunny = .12; }
  // 姿が低い前壁は、夜は手前の看板の陰になり、昼はピッチからの照り返しを受ける。
  if (kind == 50 && vP.z < ${front.top} && abs(n.z) < .5) {
    c *= 1. - .6 * smoothstep(.23,.56,uFlood);
    if (uSunCol.r > 0.) add += c * uBounce * (.31 + .6 * smoothstep(.04,.9,vP.z));
  }
  if (kind == 59) { shade = .63; sunny = .18; }
  if (kind == 51 || (kind == 50 && vP.z > 9.)) {
    float close = 1. - smoothstep(12., 30., far), across = smoothstep(50., 90., far);
    under *= 1. - (kind == 51 ? .65 : .5) * close * max(highSun(), overcast());
    if (kind == 50) {
      under *= 1. + .5 * across * twilight();
      // VIP 席の前の壁は、上の階のひさしの陰に入る。
      if (vP.z < 15.) under *= 1. - .5 * highSun() * (1. - across) - .2 * overcast() * (1. - close);
    } else if (vP.z > 12.) under *= 1. + across * .6 * (overcast() + twilight()) + (1. - close) * .5 * highSun();
  }
}
else if (kind == 52) {
  float groove = band(fract(u.y * 4.) - .5, .36);
  c *= .71 + .46 * groove + .64 * band(u.y - .07,.105);
}
else if (kind == 53) {
  vec2 tile = vec2(u.x * 18., vP.x * 15. + vP.y * 15.);
  vec2 p = fract(tile) - .5;
  float rib = band((mod(floor(tile.x) + floor(tile.y),2.) > .5 ? p.x : -p.x) + p.y,.19);
  c *= n.z > .5 ? .91 + .42 * rib * (1. - smoothstep(3.,14.,far)) : .55;
}
else if (kind == 54) {
  float slat = band(fract(u.x / ${steps.gratePitch}) - .5,.22);
  c *= .4 + 2.6 * max(slat, band(u.y - .5,.06));
}
else if ((kind == 55 || kind == 56 || kind == 57) && vP.y < -${(players.end+gate.recess/2).toFixed(3)} && abs(vP.x) < ${span/2} && vP.z < ${headroom}) {
  // 通路の突き当たり。室内の明かりが戸の中ほどに細く見える。
  float x = abs(vP.x), gap = x - ${span/4};
  float pane = smoothstep(.18,.38,x) * (1. - smoothstep(${(span/2-3*frame).toFixed(3)},${(span/2-frame).toFixed(3)},x));
  float slot = band(vP.z - ${(headroom/2-frame).toFixed(3)}, ${(frame*.56).toFixed(3)}) * pane * (1. - band(gap, ${frame}));
  c = vec3(.028,.032,.047); shade = .27; sunny = 0.;
  add = vec3(.55,.64,.68) * slot * (.5 + .5 * uIndoor) + vec3(.008,.012,.019) * pane * smoothstep(.1,1.3,vP.z);
  add += vec3(.024,.031,.04) * band(gap, ${(frame/2).toFixed(3)}) * smoothstep(.12,1.,vP.z);
}
else if (kind == 55) {
  shade = .42; sunny = .08;
  c *= .74 + .38 * fbm(vec2(u.x, vP.z));
}
else if (kind == 56) {
  shade = .36; sunny = .1;
  c *= .76 + .28 * smoothstep(.02,.5,u.y) - .25 * band(fract(u.x / 1.05) - .5,.015);
  if (vP.z < ${gate.soffit}) {
    float door = band(fract(u.x / ${gate.wicket[0]}) - .5,.025);
    c *= 1. - .46 * door;
    add = c * vec3(.1,.12,.16) * (1. - smoothstep(.32,.95,u.y)) * (1. - .6 * min(1.,uFlood));
    under *= 1. + 2.2 * overcast();
  }
}
else if (kind == 57) {
  sunny = 0.; shade = .08;
  add = mix(.85 * uLow, vec3(.22,.2,.16), smoothstep(.4,1.,uFlood)) * (.72 + .45 * u.y);
}
else if (kind == 58) {
  vec2 grid = fract(vP.xy / ${steps.joints} + .5) - .5;
  c *= .83 + .26 * fbm(vP.xy * 2.) - .24 * max(band(grid.x,.008), band(grid.y,.008));
  shade = .8;
}
else if (kind == ${PORTAL}) {
  sunny = 0.; shade = .25;
  if (vP.y < -${(players.end+gate.recess/2).toFixed(3)}) add = vec3(.06,.065,.07);
  else if (vP.z > ${headroom}) {
    float top = smoothstep(${(lintel-frame).toFixed(3)},${(lintel+frame).toFixed(3)},vP.z);
    c *= mix(.17,.86,top); shade += .32 * top;
    add = c * vec3(.14,.15,.17) * (1. - .68 * smoothstep(${lintel.toFixed(3)},${players.soffit},vP.z));
    c *= 1. - .47 * band(vP.z - ${(lintel-frame*1.5).toFixed(3)}, ${frame});
  } else {
    float side = smoothstep(${span/2},${players.half},abs(vP.x));
    c *= .3; add = c * vec3(.035,.055,.07) * (.28 + .72 * side);
  }
}
else if (kind == ${JAMB}) {
  sunny = .15; shade = .54;
  if (abs(n.y) > .9) add = c * (.15 + .04 * uIndoor) * (.65 + .35 * smoothstep(.1,1.3,vP.z));
  else if (abs(n.x) > .9) shade *= mix(.5,1.,smoothstep(-${players.end},-${(players.end-canopy).toFixed(3)},vP.y));
}
else if (kind == ${ENTRY}) {
  float depth = smoothstep(${players.start},${players.end},-vP.y);
  float stain = .87 + .22 * fbm(vec2(u.x*.95,vP.z*2.6)) - .07 * noise(vec2(u.x*15.,vP.z*.58));
  c *= stain * (.72 + .28 * smoothstep(.02,.5,vP.z));
  if (abs(n.x) > .9) { shade = mix(.98,.28,depth); sunny = .35; }
  else if (n.z < -.5) { shade = .21; sunny = 0.; }
  else add = c * (.08 + .21 * max(n.z,0.));
}`
