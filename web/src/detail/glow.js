// 点いている照明の、1つずつの光と、群れごとの大きなにじみ。狙う先に近い席ほど、まぶしく見える。
import * as THREE from '../../vendor/three.used.min.js'

const LAMP = 0, HALO = 1, BUNCH = 14
// 並んだ順に、wide（m）くらいずつへ分ける。lamps は、同じ row の中では、並んでいる順に書く。
export function bunches(lamps, wide) {
  const rows = Map.groupBy ? Map.groupBy(lamps, lamp => lamp.row) : lamps.reduce((map, lamp) => map.set(lamp.row, [...map.get(lamp.row) ?? [], lamp]), new Map())
  return [...rows.values()].flatMap(list => {
    const long = Math.hypot(...list[0].at.map((v, k) => v - list.at(-1).at[k])), n = Math.max(1, Math.round(long / wide)), size = Math.ceil(list.length / n)
    return Array.from({ length: n }, (_, i) => list.slice(i * size, (i + 1) * size)).filter(part => part.length)
  }).map(list => { const mean = key => [0, 1, 2].map(k => list.reduce((sum, lamp) => sum + lamp[key][k], 0) / list.length); return { at: mean('at'), aim: mean('aim'), count: list.length, power: list.reduce((sum, { power = 1 }) => sum + power, 0) } })
}

// lamps は { at 場所, aim 照らす先, row 並びの名前, power 強さ（1 がふつう） } の並び。
// hidden は、灯が屋根や上の層の陰に入る割合（0〜1）を返す GLSL の関数 float hidden(vec3 lamp, vec3 eye)。使う関数も一緒に書く。何にも隠れないなら、渡さない。
// glare は、夜に光の広がる角度の倍率。灯の個数と位置、地面やスタンドに届く光は変えない。
export function lampGlow(lamps, hidden = 'float hidden(vec3 lamp, vec3 eye) { return 0.; }', glare = 1) {
  const halos = bunches(lamps, BUNCH).map(({ at, aim, count }) => ({ at, aim, power: Math.min(1.4, count / 14), kind: HALO }))
  const spots = [...lamps.map(({ at, aim, power = 1 }) => ({ at, aim, power, kind: LAMP })), ...halos], part = (pick, size) => new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(pick)), size)
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.setAttribute('at', part(s => [...s.at, s.kind], 4)); geometry.setAttribute('aim', part(s => [...s.aim, s.power], 4)); geometry.instanceCount = spots.length
  return { geometry, paint, order: 1000, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexHead: vertexHead + hidden, vertexMain: vertexMain(glare), fragmentHead: 'varying vec2 vQ; varying float vOn, vKind;' }
}

const vertexHead = 'attribute vec4 at, aim; varying vec2 vQ; varying float vOn, vKind; uniform vec3 uEye, uSunCol; uniform float uFlood;\n'
const vertexMain = factor => `
vec3 way = uEye - at.xyz; float far = length(way); way /= far; vec3 r = normalize(cross(vec3(0., 0., 1.), way)), u = cross(way, r), to = normalize(aim.xyz - at.xyz); bool halo = at.w > .5, sunny = uSunCol.r > 0.; float face = dot(way, to);
float spread = uFlood > .5 ? ${factor.toFixed(3)} : 1.;
float glare = exp((face - 1.) * (halo ? 8.35 : 15.1) / spread), ahead = halo ? min(far * .3, 12.) : min(1.2, far * .2), size = halo ? far * .135 : uFlood > .5 ? max(.55, far * .0052) * (.9 + 1.1 * glare) : max(.42, far * .0022) * (.8 + .7 * glare);
size *= halo ? sqrt(spread) : spread;
vQ = position.xy; vKind = at.w; vOn = step(.05, uFlood) * (uFlood > .5 ? halo ? .6 * spread : 1. : halo ? .05 : .85) * (sunny ? halo ? .35 : .8 : 1.) * aim.w * (halo ? glare : smoothstep(-.1, .5, face) * (.6 + .9 * glare)) * (1. - hidden(at.xyz, uEye));
gl_Position = vOn > .004 ? place(at.xyz + way * ahead + (r * vQ.x + u * vQ.y) * size * (1. - ahead / far)) : vec4(0., 0., 2., 1.);`
const paint = `
float q = length(vQ), g; vec3 c = vec3(1.);
if (vKind > .5) { g = (.6 * exp(-30. * q * q) + .3 * exp(-4. * q)) * smoothstep(1., .5, q); c = mix(vec3(1., 1., 1.02), vec3(.75, .95, 1.15), smoothstep(.1, .55, q)); }
else g = (2.4 * exp(-q * q * 9.) + .3 * exp(-q * 4.)) * smoothstep(1., .35, q);
if(abs(vKind-1.)<.3){
  float night=smoothstep(.18,.85,uFlood);
  float shoulder=(.047+.032*night)*exp(-8.9*q*q);
  g=(g*(1.026+.079*night)+shoulder*(1.-smoothstep(.56,.97,q)));
  c*=mix(vec3(1.02,1.,.964),vec3(.92,.97,1.039),min(q*2.,1.));
} else if(vKind<.5){
  float r=dot(vQ,vQ);
  g+=.203*exp(-r*4.19)*(1.-smoothstep(.45,1.,q));
}
gl_FragColor = vec4(c * g * vOn, 1.);`
