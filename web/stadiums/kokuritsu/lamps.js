// 照明のにじみ。灯具の板は roof.js が作る。ここでは、灯具1つずつの白い円と、かたまりごとの大きなにじみと、出入口の緑の灯を、こちらを向いた板に描く。共通の lamps.js のにじみは、手前の屋根に隠れた照明まで光って見えるので使わない。
import * as THREE from '../../vendor/three.used.min.js'
import { places } from './shade.js'
import { hash } from '../../src/detail/random.js'

const aims = [[-0.63, 0.5], [-0.95, 1], [-1.03, 0.8], [-0.69, 0.3], [0.1, 0.5], [-0.09, 0.9]]
const LAMP = 0, HALO = 1, EXIT = 2

// lamps は [{ at, group, row }]（row は 'rack'＝四隅のかたまり、'tip'＝先端の列、'inner'＝奥の列）、exits は [場所]。返すのは、共通の組み立て（assemble.js）の layers に渡す1つ分。
export function lampGlow(lamps, exits) {
  const groups = new Map()
  for (const lamp of lamps) groups.set(lamp.group, [...(groups.get(lamp.group) ?? []), lamp])
  const halos = [...groups.values()].flatMap(list => clusters(list.map(lamp => lamp.at)).map((part, i) => [...[0, 1, 2].map(k => part.reduce((sum, at) => sum + at[k], 0) / part.length), HALO, ...{ rack: [0, 1], tip: aims[i], inner: [0, 0.45] }[list[0].row]]))
  const spots = [...lamps.map(({ at, row }) => [...at, LAMP, 0, row === 'inner' ? 0.35 + 0.65 * hash(...at) : 1]), ...exits.map(at => [...at, EXIT, 0, 1]), ...halos], part = (from, size) => new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(spot => spot.slice(from, from + size))), size)
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.setAttribute('at', part(0, 4)); geometry.setAttribute('aim', part(4, 2)); geometry.instanceCount = spots.length
  return { geometry, paint, order: 3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexHead, vertexMain, fragmentHead: 'varying vec2 vQ; varying float vOn, vKind;' }
}
// 長い列は、12 m くらいずつに分ける。
function clusters(list) {
  const long = Math.hypot(...[0, 1].map(k => list.at(-1)[k] - list[0][k])), n = Math.max(1, Math.round(long / 12)), size = Math.ceil(list.length / n)
  return Array.from({ length: n }, (_, i) => list.slice(i * size, (i + 1) * size)).filter(part => part.length)
}

const vertexHead = `attribute vec4 at; attribute vec2 aim; varying vec2 vQ; varying float vOn, vKind; uniform vec3 uEye; uniform float uFlood, uPassage; ${places}`
// 灯具は、グラウンドの方へ、水平から 25 度ほど下を向く。大きなにじみは、カメラの中で広がる光なので、大きさは目から見た角度（片側 12 度）で決まり、灯具より手前の物にもかぶる。灯具が上の階の床に隠れる席では、にじみも出さない。
const vertexMain = `
vec3 way = uEye - at.xyz; float far = length(way); way /= far; vec3 r = normalize(cross(vec3(0., 0., 1.), way)), u = cross(way, r); bool halo = at.w == 1., green = at.w == 2.;
vec2 front = normalize(vec2(clamp(at.x, -42., 42.), 0.) - at.xy); front = front * cos(aim.x) + vec2(abs(front.y) * sin(aim.x), 0.);
float face = dot(way, normalize(vec3(front * .9, green ? 0. : -.42))), over = hood(uEye), hidden = over > 0. ? smoothstep(-.02, .02, (at.z - uEye.z) / length(at.xy - uEye.xy) - (lid(uEye) - uEye.z) / over) : 0.;
float ahead = halo ? far * .5 : min(1.2, far * .2), size = halo ? far * .164 : green ? max(.36, far * .0032) : max(1.35, far * .0105) * (uFlood > .5 ? 1. : .72);
vQ = position.xy; vKind = at.w; vOn = green ? uPassage * step(.5, uFlood) * smoothstep(0., .4, face) : step(.02, uFlood) * (uFlood > .5 ? 1. : halo ? uFlood * 1.53 : .4 + uFlood * .93) * aim.y * (halo ? .89 * pow(max(face, 0.), 3.) : smoothstep(-.05, .75, face)) * (1. - hidden);
gl_Position = vOn > .004 ? place(at.xyz + way * ahead + (r * vQ.x + u * vQ.y) * size * (1. - ahead / far)) : vec4(0., 0., 2., 1.);`
const paint = `
float q = length(vQ), g; vec3 c = vec3(1.); if (abs(vKind - 1.) < .5) { g = .55 * exp(-13.2 * q * q) + .35 * exp(-2.67 * q); g *= smoothstep(1., .5, q); c = dusky() ? vec3(1., .815, .504) : mix(vec3(1., 1., 1.04), vec3(.5, 1., 1.4), smoothstep(.1, .55, q)); }
else if (vKind > 1.5) { g = .8 * exp(-q * q * 7.) * smoothstep(1., .6, q); c = vec3(.72, 1., .84); }
else g = (1.5 * exp(-q * q * 9.) + .12 * exp(-q * 4.)) * smoothstep(1., .35, q);
if(abs(vKind-1.)<.3){
  float night=smoothstep(.18,.85,uFlood);
  float shoulder=(.047+.032*night)*exp(-8.9*q*q);
  g=(g*(1.026+.079*night)+shoulder*(1.-smoothstep(.56,.97,q)));
  c*=mix(vec3(1.02,1.,.964),vec3(.92,.97,1.039),min(q*2.,1.));
} else if(vKind<.5){
  float r=dot(vQ,vQ);
  g+=.203*exp(-r*4.19)*(1.-smoothstep(.45,1.,q));
}
if(dusky()&&vKind<.5)c=vec3(1.,.931,.723);gl_FragColor = vec4(c*g*vOn,1.);`
