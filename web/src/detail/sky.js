// 空。どの向きも、太陽の向きと、時間帯ごとの色・雲の量（shade.js の TIMES）から決まる。
import * as THREE from '../../vendor/three.used.min.js'
import { hash } from './random.js'

// 雲の密度。奥へ一つ進むと横に37、縦に17ずらす。前後の層を赤と緑に並べ、1回の読み取りで補間する。
export function turbulence() {
  const d = new Uint8Array(256 * 256 * 4)
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const k = (x + y * 256) * 4
    d[k] = hash(x, y, 391) * 256
    d[k + 1] = hash((x + 37) % 256, (y + 17) % 256, 391) * 256
  }
  const tex = new THREE.DataTexture(d, 256, 256)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.generateMipmaps=true;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter
  tex.needsUpdate = true
  return tex
}

const skyHead = `
uniform sampler2D uAir;
float cloudCell(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f *= f * (3. - 2. * f);
  vec2 n = textureLod(uAir,(i.xy+f.xy+vec2(37.,17.)*i.z+.5)/256.,0.).rg;
  return mix(n.r, n.g, f.z);
}
float volume(vec3 p) {
  float t = .508 * cloudCell(p);
  p = p.yzx * 2.14 + 7.;
  t += .26 * cloudCell(p);
  p = p.zxy * 2.04 + 13.;
  t += .14 * cloudCell(p);
  p = p.yzx * 2.03 + 31.;
  return t+.092*cloudCell(p);
}`
const skyFragment = `
vec3 v = normalize(vP); float h = max(v.z, 0.), s = max(dot(v, uSun), 0.), around = dot(normalize(v.xy + 1e-5), normalize(uSun.xy)), level = max(around, 0.);
vec3 c = (uTop + (uLow - uTop) * exp(-h * uFade.rgb)) * exp((around - .17) * uFade.a); c += uGlow * (pow(s, 7.) * .22 + pow(s, 40.) * .8 + pow(level, 4.) * exp(-h * 10.) * .3);
if (uCloud.a > .01 && v.z > -.02) {
  float amount = uCloud.a, full = smoothstep(.8, 1.1, amount);
  float back = smoothstep(-.4, .95, dot(v, uSun)), high = smoothstep(.01, .38, h);
  float altitude = sqrt(h*h+.025);
  vec3 plane = vec3(v.xy * (2.56 / altitude), 23.93);
  vec3 u = plane + vec3(.14, .51, .05);
  float haze = smoothstep(.49, .9, volume(vec3(u.x * .32, u.y * 1.86 + u.x * .5, 4.)));
  c = mix(c, uCloud.rgb, .23 * haze * smoothstep(.08, .38, amount) * (1. - full));
  float threshold=.878-.576*amount;
  float shadowing = cloudCell(plane * .63) * .15 - .078;
  // 空の同じ方向へ、下の層から上の層へ順に透かす。太陽側に雲が続く部分は暗くする。
  float weight = 0., energy = 0.;
  vec3 step1 = vec3(plane.xy * .023, .17);
  for (int i = 0; i < 5; i++) {
    float t = float(i) / 4.;
    vec3 p = plane + step1 * (float(i)*1.48);
    float density = volume(p) + shadowing - threshold - .09 * t * t;
    float f = smoothstep(-.045, .20, density);
    float next = .65 * cloudCell(p + uSun * .34) + .35 * cloudCell((p + uSun * .34).yzx * 2.14 + 7.) - threshold;
    float glow = mix(.52, 1.24, t) + clamp((density - next) * 1.4528, -.24, .43);
    energy += (1. - weight) * f * glow;
    weight += (1. - weight) * f;
  }
  float light = mix(energy / max(weight, .001), .84, full * .8713);
  vec3 grey = uCloud.rgb * light * mix(1.65, 2.36, smoothstep(1.05, 1.25, amount)) * (1. - weight * mix(.12, .4, back * (1. - full)));
  grey += uGlow * (pow(s, 10.) * 1.6 + pow(level, 4.) * exp(-h * 5.) * 1.2) * (1.15 - weight);
  c = mix(c, grey, weight * mix(.268 + .4873 * high, .97, full) * smoothstep(-.025, .04, v.z));
}
float highThin=pow(1.-h,5.)*smoothstep(.025,.29,uCloud.a)*(1.-smoothstep(.76,1.05,uCloud.a)); c=mix(c,uLow*.88+uGlow*.32,.22*highThin);
// Apparent size of the solar disc, then a soft scatter towards the sun.
vec3 deltaSun=v-uSun;
float r2Sun=dot(deltaSun,deltaSun);
float pixelSun=length(fwidth(v));
float disk=1.-smoothstep(.00466-.36*pixelSun,.00466+.68*pixelSun,sqrt(r2Sun));
float clearSun=1.-smoothstep(.49,1.08,uCloud.a);
float late=uBalance.w;
float halo=exp(-r2Sun*53.)*.26+min(1.12,.0014/(.0008+r2Sun));
if(uSunCol.r>.01){
 vec3 warmth=vec3(1.,.926,.768);
 c+=warmth*clearSun*(disk*9.+halo*2.0137);
}
if(late>.01){
 float sunset=pow(level,4.)*exp(-h*4.);
 c*=mix(vec3(.929,.944,.955),vec3(1.18,.986,.803),sunset);
 c+=vec3(1.,.49,.117)*(.288*sunset+halo*.833+disk*5.)*clearSun;
}
gl_FragColor = vec4(tone(c * (uFlood > 1. ? mix(sqrt(uSkyGain), uSkyGain * 1.25, exp(-h * 5.)) : uSkyGain)), 1.);
gl_FragColor.rgb=balanceLight(gl_FragColor.rgb,uBalance.x);`

// 目を包む球。何よりも後に、何も描かれなかった所だけを塗る。gain は空だけの明るさ。
export function createSky(shading, gain,air) {
  return new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), shading.material({ depthWrite: false,
    vertexMain: 'vP = position; vec4 q = projectionMatrix * vec4(mat3(viewMatrix) * vec3(-position.x, position.yz), 1.); gl_Position = q.xyww;', fragmentHead: 'uniform float uSkyGain;' + skyHead, fragmentMain: skyFragment, extra: { uSkyGain: gain, uAir:air } }))
}
