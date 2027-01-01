import * as THREE from '../../vendor/three.used.min.js'
import { stadium } from './geometry.js'
import { lampGroups, lamps } from './roof.js'
import { places } from './shade.js'

const LAMP = 0, HALO = 1, { bowl, main } = stadium.shell, under = { main: main.main2_front.value.bottom_z.toFixed(2), bowl: bowl.front2.beam.bottom.toFixed(2) }

export function lampGlow() {
  const halos = lampGroups(14).map(({ at, aim, row, count }) => ({ at, aim, power: row.startsWith('tower') ? 3 : Math.min(1.4, count / 14), kind: HALO }))
  const spots = [...lamps.map(({ at, aim }) => ({ at, aim, power: 1, kind: LAMP })), ...halos], part = (pick, size) => new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(pick)), size)
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.setAttribute('at', part(s => [...s.at, s.kind], 4)); geometry.setAttribute('aim', part(s => [...s.aim, s.power], 4)); geometry.instanceCount = spots.length
  return { geometry, paint, order: 1000, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexHead, vertexMain, fragmentHead: 'varying vec2 vQ; varying float vOn, vKind;' }
}

const vertexHead = `attribute vec4 at, aim; varying vec2 vQ; varying float vOn, vKind; uniform vec3 uEye; uniform float uFlood; uniform vec3 uSunCol; ${places}`
const vertexMain = `
vec3 way = uEye - at.xyz; float far = length(way); way /= far; vec3 r = normalize(cross(vec3(0., 0., 1.), way)), u = cross(way, r); bool halo = at.w > .5, sunny = uSunCol.r > 0.;
vec3 to = normalize(aim.xyz - at.xyz); float face = dot(way, to), over = hood(uEye), hidden = over > 0. ? smoothstep(-.02, .02, (at.z - uEye.z) / length(at.xy - uEye.xy) - ((mains(uEye.xy) ? ${under.main} : ${under.bowl}) - uEye.z) / over) : 0.;
float glare = exp((face - 1.) * (halo ? 8.35 : 15.1)), ahead = halo ? min(far * .3, 12.) : min(1.2, far * .2), size = halo ? far * (aim.w > 2. ? .2 : .13) : uFlood > .5 ? max(.55, far * .0052) * (.9 + 1.1 * glare) : max(.42, far * .0022) * (.8 + .7 * glare);
vQ = position.xy; vKind = at.w; vOn = step(.05, uFlood) * (uFlood > .5 ? halo ? .6 : 1. : halo ? .05 : .85) * (sunny ? halo ? .35 : .8 : 1.) * aim.w * (halo ? glare : smoothstep(-.1, .5, face) * (.6 + .9 * glare)) * (1. - hidden);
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
