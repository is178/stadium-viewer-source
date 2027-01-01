// 顔の塗り（GLSL）。頭の立体は tools/figures/head.mjs が作り、目・まゆ・口の位置はそこと対になっている。
// p は頭の中の位置（m。x が右、y が正面、z が上）、hair は髪の色、seed は人ごとの数（0〜1）、male は 1 が男性。
// c にはだの色、a に暗さを書き込む。1画素より細い線は、画素を覆う割合で薄める（双眼鏡でも肉眼でも、ちらつかない）。
export const FACE = `
float blot(vec2 p, vec2 at, vec2 r) { p = (p - at) / r; return exp(-dot(p, p)); }
void face(vec3 p, vec3 hair, float seed, float male, inout vec3 c, inout float a) {
  float e = max(max(length(dFdx(p)), length(dFdy(p))), 1e-5), front = smoothstep(.030, .052, p.y);
  vec2 q = vec2(abs(p.x), p.z); vec3 skin = c;
  #define UNDER(edge) clamp(((edge) - q.y) / e + .5, 0., 1.)
  #define BAND(mid, h) (UNDER((mid) + (h)) - UNDER((mid) - (h)))
  #define REACH(from, to) (clamp((q.x - (from)) / e + .5, 0., 1.) * clamp(((to) - q.x) / e + .5, 0., 1.))
  // 血色と、ひげのそり跡
  float red = .55 * blot(q, vec2(.043, .050), vec2(.020, .015)) + .5 * blot(q, vec2(0., .049), vec2(.015, .012)) + .5 * smoothstep(.070, .080, q.x) + .25 * blot(q, vec2(0., -.014), vec2(.016, .010));
  c *= mix(vec3(1.), vec3(1.04, .80, .77), red * mix(1.15, .8, male));
  float beard = smoothstep(.040, .024, q.y) * smoothstep(-.040, -.020, q.y) * smoothstep(-.005, .030, p.y) * (1. - blot(q, vec2(0., .0176), vec2(.026, .009))) * smoothstep(.0, .02, q.x + .02 - max(0., q.y - .03) * 2.);
  c *= mix(vec3(1.), vec3(.83, .87, .92), beard * male * (.25 + .5 * fract(seed * 7.3)));
  // 目のくぼみ、目の下、小鼻のわき、下くちびるの下の、やわらかい影
  a *= 1. - front * (.26 * blot(q, vec2(.0275, .0915), vec2(.018, .0065)) + .13 * blot(q, vec2(.031, .0725), vec2(.015, .0045)) + .16 * blot(q, vec2(.0205, .0425), vec2(.0045, .0085)) + .22 * blot(q, vec2(0., .0015), vec2(.015, .0042)));
  // まゆ。内側が太く、外へ細くなる。毛の流れの、かすかなむら
  float t = (q.x - .0130) / .0385, arch = .1012 + .0052 * t * (1.7 - 1.75 * t), thick = mix(.0040, .0011, smoothstep(.25, 1.05, t)) * mix(.62, 1. + .25 * fract(seed * 3.7), male);
  float soft = smoothstep(-.10, .30, t) * smoothstep(1.06, .80, t), hairs = .9 + .1 * sin((q.x * 1.6 + q.y) * 3000.) * smoothstep(.0008, .0003, e);
  float body = clamp((thick - abs(q.y - arch)) / max(e, .0013) + .55, 0., 1.);
  c = mix(c, hair * .8 + skin * .04, front * soft * body * hairs * mix(.66, .9, male));
  // 目。上まぶたの線 up と、下まぶたの線 down の間に、目の玉が見える。黒目は、上まぶたに少し隠れるので、見開いた目にならない
  float u = (q.x - .0315) / .0148, lid = max(0., 1. - u * u), tilt = .0828 + .0009 * u, up = tilt + .0047 * pow(lid, .62) * (1. - .10 * u), down = tilt - .0034 * pow(lid, .85), wide = REACH(.0167, .0463);
  float open = clamp(UNDER(up) - UNDER(down), 0., 1.) * wide * front;
  vec2 gaze = vec2(sign(p.x) * (fract(seed * 5.1) - .5) * .0026, -.0004), iris = q - vec2(.0315, .0831) - gaze;
  float r = length(iris), dark = clamp((.0060 - r) / max(e, .0006) + .5, 0., 1.), pupil = clamp((.0026 - r) / max(e, .0009) + .5, 0., 1.);
  vec3 ball = mix(vec3(.36, .315, .295), skin * vec3(.9, .62, .58), .55 * smoothstep(.55, 1., abs(u)));
  ball = mix(ball, mix(vec3(.050, .028, .017), vec3(.018, .011, .008), smoothstep(.0036, .0060, r)), dark); ball = mix(ball, vec3(.004), pupil);
  ball *= mix(.38, 1., smoothstep(.0002, .0040, up - q.y));
  c = mix(c, ball, open);
  float spark = clamp((.0010 - length(iris - vec2(sign(p.x) * .0019, .0021))) / max(e, .0004) + .5, 0., 1.) * min(1., .0016 / e); c += vec3(.75) * spark * open * dark;
  // まつげの線（上は濃く、目じりへ少し伸びる）、二重の線、下まぶたのふち
  float lash = BAND(up + .0002, mix(.0010, .0006, male)) * REACH(.0172, .0476) * front; c = mix(c, hair * .5 + skin * .03, lash * .88);
  c *= 1. - .34 * front * BAND(up + .0031, .00045) * REACH(.0185, .0465) * smoothstep(-1., -.6, u);
  c *= 1. - .30 * front * BAND(down - .0002, .0004) * REACH(.0200, .0450);
  // 鼻の穴
  a *= 1. - .80 * front * smoothstep(.1085, .1035, p.y) * smoothstep(.086, .092, p.y) * clamp(1.6 - length((q - vec2(.0066, .0382)) / vec2(.0034, .0021)), 0., 1.);
  // くちびると、口の合わせ目。口の端は、ほんの少し上げる
  float m = q.x / .0252, line = .0176 + .0011 * m * m, bow = line + .0070 * sqrt(max(0., 1. - m * m)) - .0013 * exp(-q.x * q.x / 1.0e-5), drop = line - .0086 * pow(max(0., 1. - m * m * 1.12), .62);
  float lips = clamp((min(bow - q.y, q.y - drop)) / max(e, .0011) + .5, 0., 1.) * step(m, 1.) * front;
  c = mix(c, skin * mix(vec3(.84, .43, .43), vec3(.80, .56, .54), male), lips * .85);
  c = mix(c, skin * vec3(.20, .085, .075), front * BAND(line, .00075) * REACH(0., .0258) * smoothstep(1.08, .80, m) * .85);
}`
