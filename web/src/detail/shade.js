// 作り込み版の光と色。どの面も同じ式で、日なたと日陰、空の見え方、夜の照明を決める。
import * as THREE from '../../vendor/three.used.min.js'

export const TIMES = {
  day: { sun: [262, 40], sunCol: [3.3, 2.95, 1.95], sky: [0.3, 0.52, 1.2], bounce: [0.21, 0.225, 0.25], flood: 0, haze: [0.24, 0.4, 0.66, 0.000195],
    top: [0.06, 0.16, 0.7], low: [0.62, 0.9, 1], fade: [8, 8, 3, 0], cloud: [0.78, 0.84, 0.94, 0.4], glow: [0.5, 0.5, 0.42], stripe: 0.05 },
  cloudy: { sun: [262, 40], sunCol: [0, 0, 0], sky: [0.86, 0.9, 0.98], bounce: [0.17, 0.18, 0.19], flood: 0.09, lit: 0.17, haze: [0.4, 0.46, 0.55, 0.000112],
    top: [0.08, 0.2, 0.62], low: [0.48, 0.68, 0.98], fade: [2.4, 2.4, 2, 0], cloud: [0.68, 0.71, 0.76, 0.66], glow: [0.75, 0.68, 0.48], stripe: 0.13 },
  evening: { sun: [305, 6], sunCol: [0, 0, 0], sky: [0.29, 0.31, 0.37], bounce: [0.03, 0.033, 0.036], flood: 0.4, lit: 0.17, haze: [0.12, 0.14, 0.17, 0.0001],
    top: [0.075, 0.12, 0.23], low: [0.14, 0.18, 0.225], fade: [3, 3, 3, 0.2], cloud: [0.13, 0.145, 0.165, 1.02], glow: [0.34, 0.25, 0.09], stripe: 0.08 },
  dusk: { sun: [285, 1], sunCol: [0, 0, 0], sky: [0.02, 0.035, 0.09], bounce: [0.06, 0.07, 0.065], flood: 0.88, haze: [0.045, 0.06, 0.085, 0.0003],
    top: [0.0002, 0.0012, 0.003], low: [0.129, 0.104, 0.115], fade: [13.5, 7.3, 3.4, 1.2], cloud: [0.02, 0.04, 0.085, 0.15], glow: [0.022, 0.012, 0.005], stripe: 0.012 },
  night: { sun: [300, -20], sunCol: [0, 0, 0], sky: [0.004, 0.006, 0.01], bounce: [0.09, 0.1, 0.08], flood: 1.42, haze: [0.06, 0.07, 0.065, 0.0009],
    top: [0.0016, 0.002, 0.0021], low: [0.0034, 0.0043, 0.0048], fade: [4, 4, 4, 0], cloud: [0.008, 0.011, 0.015, 0], glow: [0, 0, 0], stripe: 0.012 }
}

// 晴れた昼の写真で読んだ色を、光を掛ける前の面の色に直す（下の tone の逆）。light は面に届く光の強さで、1.9 は日なたの水平な面。
export function albedo(hex, light = 1.9) {
  return [16, 8, 0].reduce((out, k) => {
    const y = ((hex >> k & 255) / 255) ** 2.2, a = 2.3 - 2.05 * y, b = 0.12 - 0.72 * y, c = (Math.sqrt(b * b + 0.4 * y * a) - b) / (2 * a) / light
    return out << 8 | Math.round(255 * Math.min(1, c) ** (1 / 2.2))
  }, 0)
}

// 光が何にさえぎられるかは、スタジアムの形で決まるので、次の関数を GLSL で受け取る（web/stadiums/nissan/shade.js が例）。
// p は場所（ピッチ座標、m）、n は面の向き。右の中身がある物は、書かなければそのまま使う。
const HOOKS = {
  'float bowl(vec2 p)': null,                  // 客席の最前列から外へ何 m か。ピッチの側は負
  'float sunlit(vec3 p)': 'return 1.;',        // 日が当たるか（0〜1）
  'vec2 ambient(vec3 p, vec3 n)': null,        // まわりから届く光の割合。x は空、y はピッチと向かいのスタンドの照り返し
  'vec2 crowdAmbient(vec3 p, vec3 n)': 'return ambient(p, n);',   // 同じ物を、遠くの観客の板に使うとき
  'float floodlight(vec3 p, vec3 n)': null,    // 夜の照明が届く強さ
  'vec3 indoor(vec3 p, vec3 n)': 'return vec3(0.);',   // 屋根の下の、通路と天井の明かり
  'vec3 behind(vec3 p, vec3 n)': 'return vec3(0.);',   // 自分の側の照明が、前の列の人の頭と背中に、後ろの頭上から当たる分
  'vec3 veil(vec3 p)': 'return vec3(0.);',     // 夜、照明の光が空気の中で広がり、遠くの物の手前に薄くかぶる白さ
  'float opening(vec3 p, vec3 r)': 'return smoothstep(0., .04, r.z);',   // 向き r の先に空が見えるか（0〜1）
  'float glare(vec3 p)': 'return 3.;',         // 椅子の縁に映る、夜の照明の強さ
  'vec3 farCrowd(vec3 p)': 'return vec3(1.);', // 遠くの観客の明るさと色に掛ける数
  'float nearCrowd(vec3 p)': 'return 1.;'      // 近くの観客の服と肌の色に掛ける数
}

// lamps は照明の位置（THREE.Vector3 の並び）。GLSL の中では uLamp。suns は、時間帯ごとの太陽の向きと高さ（スタジアムの向きに合わせて変える物だけ）。uniforms は、スタジアムの GLSL だけが使う値。
export function createShading({ glsl, lamps, suns = {}, uniforms: own = {}, setSun }) {
  const uniforms = {uDeck:{value:new THREE.Vector4()},uBalance:{value:new THREE.Vector4()},uMoving:{value:0},
    ...own, uLamp: { value: lamps },
    uSun: { value: new THREE.Vector3(0, 0, 1) }, uSunCol: { value: new THREE.Vector3() }, uSky: { value: new THREE.Vector3() },
    uBounce: { value: new THREE.Vector3() }, uHaze: { value: new THREE.Vector4() }, uFlood: { value: 0 },
    uTop: { value: new THREE.Vector3() }, uLow: { value: new THREE.Vector3() }, uFade: { value: new THREE.Vector4() }, uCloud: { value: new THREE.Vector4() }, uGlow: { value: new THREE.Vector3() },
    uEye: { value: new THREE.Vector3() }, uNear: { value: 0 }, uExpose: { value: 1 }, uIndoor: { value: 1 }, uLit: { value: 1 }, uStands: { value: 1 }
  }
  for (const [name, body] of Object.entries(HOOKS)) if (!glsl.includes(name)) { if (!body) throw Error('光の式に、' + name + ' が無い'); glsl += `\n${name} { ${body} }` }
  const common = `
precision highp float;
uniform vec4 uDeck,uBalance;
uniform vec3 uSun, uSunCol, uSky, uBounce, uEye, uTop, uLow, uGlow; uniform vec4 uHaze, uCloud, uFade;
#ifdef DARK
const float uFlood = 0.;
#else
uniform float uFlood;
#endif
uniform float uNear, uIndoor, uExpose, uStands; uniform vec3 uLamp[${lamps.length}];
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.03 + 7.) * .27 + noise(p * 4.1 + 3.) * .15 + noise(p * 8.3) * .08; }
// ピッチの方への向き。
vec2 inward(vec2 p) { return normalize(vec2(clamp(p.x, -42., 42.), 0.) - p); }
${glsl}
// 日なたの強さ。細い鉄骨のように、日を受ける面が小さい物で下げる。
float sunny = 1.;
// 空と照り返しだけに掛ける。日時で動く直射光と投光器には掛けない。
float indirect = 1.;
// 面の色に光を掛ける。shade は、近くの物にふさがれる暗さ（1 が明るい）。
vec3 light(vec3 albedo, vec3 p, vec3 n, float shade) {
  vec2 k = ambient(p, n); vec3 e = (uSky * k.x + uBounce * k.y) * (shade * indirect);
  float s = dot(n, uSun); if (s>0.&&uSunCol.r>0.)e+=uSunCol * s * sunlit(p) * mix(shade, 1., .55) * sunny;
  if (uFlood > 0.) e += vec3(.983, 1., .937) * uFlood * floodlight(p, n) * mix(shade, 1., .3);
  e += indoor(p, n) * mix(shade, 1., .3);
  return albedo * e;
}
vec3 gloss(vec3 p, vec3 n, vec3 v) {
  vec3 r = reflect(-v, n); float f = .035 + .965 * pow(1. - clamp(dot(n, v), 0., 1.), 5.), open = opening(p, r);
  vec3 e = mix(uBounce * .5, mix(mix(uLow, uTop, smoothstep(0., .8, r.z)), uCloud.rgb * 2., min(uCloud.a, 1.) * .7), open);
  if (uFlood > .15) e += vec3(.97, 1., .9) * uFlood * glare(p) * smoothstep(-.05, .12, r.z) * smoothstep(.7, .25, r.z) * max(dot(r.xy, inward(p.xy)), 0.);
  return e * f;
}
// 明るさを、写真と同じように画面の明るさへ直す。
vec3 tone(vec3 c) {
  c *= uExpose; c = c * (c * 2.355 + .121) / (c * (c * 2.061 + .705) + .1);
  float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, mix(1.045, 1.11, smoothstep(1., 1.4, uFlood)));
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}
vec3 balanceLight(vec3 value,float amount) {
   return value+value*(1.-value)*(.001*amount*9.);
 }
 vec3 grade(vec3 c, vec3 p) {
  vec3 delta=p-uEye;
  float metres=length(delta);
  vec3 direction=delta/max(.01,metres);
  float horizontal=1.-abs(direction.z);
  float run=max(metres-16.,0.);
  float sunward=max(dot(direction,uSun),0.);
  float column=run*uHaze.a*(.66+.45*horizontal);
  float mist=1.-exp(-column);
  // Forward scattering is strongest in the direction of the open end of the roof.
  vec3 ray=uHaze.rgb*(.78+.35*horizontal);
  ray+=uGlow*sunward*sunward*sunward*sunward*.87;
  float backlit=smoothstep(.06,.48,uFlood)*smoothstep(2.,27.,p.z);
  ray+=vec3(.082,.092,.106)*backlit;
  vec3 scattered=mix(c,ray,mist)+veil(p);
  return tone(scattered);
}`
  // 座標はピッチ座標（北・バック・上）で書き、描くときに x を反転する。
  const vertex = `
varying vec3 vP;
vec4 place(vec3 p) { vP = p; return projectionMatrix * viewMatrix * vec4(-p.x, p.y, p.z, 1.); }`
  // lit を渡すと、頂点の側でも light() などの式を使える。
  const made = []
  function material({ lit = false, vertexHead = '', vertexMain, fragmentHead = '', fragmentMain, extra = {}, ...options }) {
    const one = new THREE.ShaderMaterial({
      uniforms: { ...uniforms, ...extra }, side: THREE.DoubleSide, ...options,
      vertexShader: `${lit ? common : ''}${vertex}\n${vertexHead}\nvoid main() {\n${vertexMain}\n}`,
      fragmentShader: `${common}\nuniform float uMoving;\nvarying vec3 vP;\n${fragmentHead}\nvoid main() {\n${fragmentMain}\n${options.alphaToCoverage?"if(uMoving>.5&&gl_FragColor.a<.47)discard;":""}\n}`
    })
    made.push(one)
    return one
  }
  // 照明が消えている間は、照明の計算を式ごと外す（DARK）。入れたままだと、使わなくても、どの面も倍ほど遅くなる。uFlood を決めた後に呼ぶ。
  function settle() {
    const dark = uniforms.uFlood.value <= 0
    for (const m of made) if ('DARK' in m.defines !== dark) { m.defines = dark ? { DARK: '' } : {}; m.needsUpdate = true }
  }
  // change は、写真と比べるときに、その日の光だけを変える値（照明が消えている日の { flood: 0 } など）。
  function setTime(name, sun, change) {
    const t = { ...TIMES[name], ...change }, [az, alt] = (sun ?? suns[name] ?? t.sun).map(v => v * Math.PI / 180)
    uniforms.uSun.value.set(Math.cos(az) * Math.cos(alt), Math.sin(az) * Math.cos(alt), Math.sin(alt))
    const eased = t.sunCol[0] ? (0.492 / Math.max(0.3, Math.sin(alt))) ** 0.9 : 1
    for (const [key, value] of [['uSunCol', t.sunCol], ['uSky', t.sky], ['uBounce', t.bounce]]) uniforms[key].value.fromArray(value).multiplyScalar(eased)
    setSun?.(uniforms.uSun.value, t)
    uniforms.uHaze.value.fromArray(t.haze)
    for (const [key, value] of [['uTop', t.top], ['uLow', t.low], ['uFade', t.fade], ['uCloud', t.cloud], ['uGlow', t.glow]]) uniforms[key].value.fromArray(value)
    uniforms.uFlood.value = t.flood; uniforms.uLit.value = t.lit ?? 1
  }
  return { uniforms, material, setTime, settle, common }
}
