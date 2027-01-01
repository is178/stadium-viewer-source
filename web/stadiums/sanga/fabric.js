import { KIND } from '../../src/detail/mesh.js'
export { hang } from '../../src/detail/flags.js'

export const home = 0x00ff00, away = 0xff0000

export const fabric = `if (kind == ${KIND.cloth}) {
  if (uBanner < .5) discard;
  if (c.r > .99 && c.g < .01) c = uAway;
  else if (c.g > .99 && c.r < .01) c = uTeam;
  float wordId = floor(u.x * .5);
  u.x -= 2. * wordId;
  vec2 border = min(u, 1. - u);
  float seam = (1. - smoothstep(.006, .014 + fwidth(u.y), min(border.x * 2., border.y))) * (1. - smoothstep(.02, .17, fwidth(u.y)));
  float along = vP.x + vP.y;
  float fold = along * 13. + 4. * noise(vec2(along * 1.8, u.y * 2.)) + 3. * u.y * sin(along);
  float wrinkle = (.19 * sin(fold) + .09 * sin(2.3 * fold)) * (1. - smoothstep(.9, 2.7, fwidth(fold)));
  c *= (1. - .23 * seam) * (1. + wrinkle) * (.92 + .16 * noise(u * 26.));
  if (vP.z > 19.) { add = c * (uBounce * .4 + uSky * .09); shade = .68; }
  else {
    if (dot(inward(vP.xy), uEye.xy - vP.xy) > 0.) {
      vec2 size = vec2(.84, .53);
      float print = word((u - .5) / size + .5, wordId, ux / size, uy / size);
      vec3 ink = dot(c, vec3(.3, .59, .11)) > .25 ? vec3(.05, .025, .09) : vec3(.72, .68, .64);
      c = mix(c, ink, print * (.8 + wrinkle));
    }
    float end = min(border.x * 2., border.y);
    float hem = smoothstep(.0, .019, end) * (1. - smoothstep(.027, .051, end));
    c = mix(c, vec3(.44, .4, .46), .35 * hem * (1. - smoothstep(.023, .07, fwidth(u.y))));
    shade = mix(.58, .9, u.y); add = c * uBounce * .16;
  }
}`
