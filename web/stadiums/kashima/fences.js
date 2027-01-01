import { fence } from '../../src/detail/rails.js'

export const front = `float front(vec3 p, vec3 c) { return mix(1., uFlood > .5 ? 1.5 : uSunCol.r > 0. ? 2.4 : 5., smoothstep(-.1, .5, dot(normalize(uEye - p).xy, inward(p.xy))) * smoothstep(.2, .07, dot(c, vec3(.3, .59, .11)))); }`
export function fences(geometry) { const base = fence(geometry); return { ...base, fragmentHead: base.fragmentHead + front, paint: base.paint.replace('gl_FragColor =', 'lit *= 1. + (front(vP, vC) - 1.) * 1.8; gl_FragColor =') } }
