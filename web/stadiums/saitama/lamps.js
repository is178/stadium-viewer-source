import * as THREE from '../../vendor/three.used.min.js'
import { places } from './shade.js'

const LAMP = 0, HALO = 1, EXIT = 2

export function lampGlow(lamps, exits) {
  const groups = new Map()
  for (const lamp of lamps) { const key = `${lamp.at[1] < 0} ${lamp.row} ${lamp.group}`; groups.set(key, [...(groups.get(key) ?? []), lamp]) }
  const halos = [...groups.values()].flatMap(list => clusters(list).map(part => [...[0, 1, 2].map(k => part.reduce((sum, { at }) => sum + at[k], 0) / part.length), HALO, part.length / 12 * (part[0].row === 'inner' ? 0.6 : 1)]))
  const spots = [...lamps.map(({ at, row }) => [...at, LAMP, row === 'inner' ? 0.7 : 1]), ...exits.map(at => [...at, EXIT, 1]), ...halos], part = (from, size) => new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(spot => spot.slice(from, from + size))), size)
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.setAttribute('at', part(0, 4)); geometry.setAttribute('power', part(4, 1)); geometry.instanceCount = spots.length
  return { geometry, paint, order: 1000, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexHead, vertexMain, fragmentHead: 'varying vec2 vQ; varying float vOn, vKind;' }
}
function clusters(list) {
  const sorted = [...list].sort((a, b) => a.at[0] - b.at[0]), n = Math.max(1, Math.round((sorted.at(-1).at[0] - sorted[0].at[0]) / 16)), size = Math.ceil(sorted.length / n)
  return Array.from({ length: n }, (_, i) => sorted.slice(i * size, (i + 1) * size)).filter(part => part.length)
}

const vertexHead = `attribute vec4 at; attribute float power; varying vec2 vQ; varying float vOn, vKind; uniform vec3 uEye; uniform float uFlood; uniform vec3 uSunCol; ${places}
float chance(float k) { return fract(sin(dot(at.xyz, vec3(12.99, 78.23, 37.72)) + k * 9.7) * 43758.5); }`
const vertexMain = `
vec3 way = uEye - at.xyz; float far = length(way); way /= far; vec3 r = normalize(cross(vec3(0., 0., 1.), way)), u = cross(way, r); bool halo = at.w == 1., green = at.w == 2., inner = at.w == 0. && power < .8, sunny = uSunCol.r > 0.;
float face = green ? dot(way.xy, -normalize(at.xy)) : dot(way, vec3(0., -sign(at.y) * .866, -.5)), over = hood(uEye), hidden = over > 0. ? smoothstep(-.02, .02, (at.z - uEye.z) / length(at.xy - uEye.xy) - (LID - uEye.z) / over) : 0.;
vec3 aim = normalize(vec3(at.x * .45 + (chance(0.) - .5) * 50., -sign(at.y) * (chance(1.) * 36. - 6.), 0.) - at.xyz); float glare = exp((dot(way, aim) - 1.) * (halo ? 12. : 26.));
float ahead = halo ? far * .5 : min(inner ? 6. : 1.2, far * .2), size = halo ? far * .158 : green ? max(.5, far * .0034) : max(1., far*.0128)*(.924+1.25*glare) * (sunny ? .75 : 1.);
vQ = position.xy; vKind = at.w; vOn = green ? step(.15, uFlood) * smoothstep(0., .4, face) : step(.05, uFlood) * (uFlood > .5 ? 1. : halo ? .7 : .85) * (sunny ? halo ? .4 : inner ? 1. : .85 : 1.) * power * (halo ? 1.1 * glare : smoothstep(-.4, .5, face) * (.6 + .9 * glare)) * (1. - hidden);
gl_Position = vOn > .004 ? place(at.xyz + way * ahead + (r * vQ.x + u * vQ.y) * size * (1. - ahead / far)) : vec4(0., 0., 2., 1.);`
const paint = `
float q = length(vQ), g; vec3 c = vec3(1.); if (abs(vKind - 1.) < .5) { g = (.85*exp(-27.*q*q)+.36*exp(-4.6*q)) * smoothstep(1., .5, q); c = dusky() ? vec3(1., .96, .88) : mix(vec3(1., 1., 1.02), vec3(.6, .95, 1.25), smoothstep(.1, .55, q)); }
else if (vKind > 1.5) { g = .5 * exp(-q * q * 7.) * smoothstep(1., .6, q); c = vec3(.72, 1., .84); }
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
