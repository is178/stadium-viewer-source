import { light } from './park.js'
import { albedo } from '../../src/detail/shade.js'

export const looks = Object.fromEntries(Object.entries(light).map(([name, hex]) => [name, [albedo(hex, name === 'grove' ? 1.32 : 1.83), name === 'slope' || name === 'southBank' ? 76 : 75]]))
export const kinds = `
if (kind == 75) {
  vec2 xy = vec2(dot(vP.xy, vec2(.38, 1.)), vP.z + .39 * vP.x);
  float hue = hash(vec2(u.x, 7.));
  float clumps = fbm(xy * .78);
  float leaves = noise(xy * 6.9);
  float edge = clamp(dot(n, normalize(uEye - vP)), 0., 1.);
  if (leaves + .66 * clumps < .71 - .62 * edge && u.y < 3.2) discard;
  c *= mix(vec3(.91, .86, .85), vec3(1.45, 1.03, .71), hue);
  c *= (.17 + pow(clumps, 1.52) * 1.13 + leaves * .61) * mix(1.21, .34, smoothstep(.1, 3.83, u.y));
  c *= .79 + .33 * smoothstep(.2, .72, fbm(vP.xy * .58 + vP.z * 1.31));
  vec2 surface = vP.xy * .83 + vP.z * .15;
  float highlight = fbm(surface) * noise(surface * 5.);
  c += vec3(.045, .039, .02) * highlight * (1. - smoothstep(.4, .9, uFlood));
  float distant = smoothstep(96., 162., distance(uEye.xy, vP.xy));
  float haze = distant * (1. - smoothstep(.2, .86, uFlood)) * (1. - .93 * smoothstep(.1, 1., uSunCol.r));
  c += vec3(.023, .019, .021) * haze;
  c *= .58 + .88 * clumps;
  n = normalize(n * .4 + vec3(.06, .03, .54 + .64 * clumps));
  under = 1. - .85 * smoothstep(.18, 1., uFlood);
}
else if (kind == 76) {
  c *= .73 + .35 * fbm(vP.xy * .63);
  if (abs(u.x - 1.) < .1) c = vec3(.17, .163, .139);
  if (vP.x > 103. && u.x > 1.5) {
    float shadeTree = fbm(vP.xy * .73) * (.49 + .78 * noise(vP.xy * 4.2));
    c = mix(vec3(.011, .021, .016), vec3(.07, .109, .03), shadeTree);
  }
  if (vP.x < -103. && u.x == 2.) {
    c *= .82 + .42 * noise(vP.yz * 7.5);
    if (abs(vP.y - 17.) < .43) c = vec3(.061, .050, .03);
  }
  under = 1. - .86 * smoothstep(.18, 1., uFlood);
}`
