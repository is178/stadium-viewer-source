import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'
import { stadium } from './geometry.js'
import { backPoint, light } from './roof.js'

const { back: B, towers: T } = stadium.shell.roof
const fabric = 90, frame = 91, fascia = 92, soffit = 93, lamp = 94, mast = 95
const lining = albedo(light.canopySoffit, 0.52)
export const looks = {
  canopyBack: [albedo(light.canopyBack, 1.23), fabric],
  canopyRibs: [albedo(light.canopyRibs, 1.1), frame],
  canopyTruss: [albedo(light.canopyTruss, 0.95), frame],
  canopyPost: [albedo(light.canopyPost, 1.05), frame],
  canopyMain: [albedo(light.canopyMain, 1.1), fascia],
  canopyPiers: [albedo(light.canopyPiers, 0.98), frame],
  canopySoffit: [lining, soffit],
  floodPlinth: [albedo(light.floodPlinth, 0.92), KIND.concrete],
  floodMast: [albedo(light.floodMast, 0.83), mast],
  floodRack: [albedo(light.floodRack, 0.8), KIND.plain],
  floodLamp: [albedo(light.floodLamp, 0.92), lamp]
}

export const pieces = {
  canopyBrace({ mesh }) {
    const colour = looks.canopyTruss[0]
    for (const i of B.braceBays) for (let k = 0; k < B.braceGaps; k++) {
      const at = (x, j) => {
        const [a, y, z] = backPoint(x, j / B.ribGaps)
        return [a, y, z - B.chord[1] / 2]
      }
      mesh.pipes.add(at(i, k), at(i + 1, k + 1), B.braceDiameter / 2, colour)
      mesh.pipes.add(at(i + 1, k), at(i, k + 1), B.braceDiameter / 2, colour)
    }
  },
  floodRod({ mesh }) {
    const [diameter, height] = T.collar
    for (const [x, y] of Object.values(T.feet)) {
      const base = [x, y, T.top], neck = [x, y, T.top + height]
      mesh.pipes.add(base, neck, diameter / 2, looks.floodMast[0])
      mesh.pipes.add(neck, [x, y, T.tip], T.rod / 2, looks.floodRack[0])
    }
  }
}

const silver = [16, 8, 0].map(k => (((lining >> k & 255) / 255) ** 2.2).toFixed(4))
export const kinds = `if (kind == ${fabric}) {
  float valley = min(u.x, 1. - u.x);
  float seam = band(fract(u.x * 4. + .5) - .5, .011);
  float rib = band(fract(u.y * ${B.ribGaps.toFixed(1)} + .5) - .5, .038);
  float cover = (.79 + .21 * smoothstep(.01, .23, valley)) * (1. - .12 * seam - .09 * rib);
  c *= cover * (.94 + .1 * pore(vP.xy * vec2(1.7, .26)));
  if (n.z < 0.) {
    float sun = max(0., dot(-n, uSun));
    c *= mix(.53, 1., smoothstep(.3, .85, uFlood));
    add = c * (uSunCol * (.06 + .09 * sun) + mix(uSky, vec3(uSky.g), .68) * .16 + .08 * uFlood);
  }
}
else if (kind == ${frame}) {
  float rim = 1. - max(0., dot(n, normalize(uEye - vP)));
  c *= .69 + .13 * smoothstep(-.65, .7, n.z);
  add = c * (.29 * uBounce + .055 * uSky + .064 * uFlood) + .045 * uSky * rim * rim;
}
else if (kind == ${fascia} || kind == ${soffit}) {
  if (u.y > 1.5) {
    float seam = band(fract(u.x * 2. + .5) - .5, .019);
    float joint = band(fract(u.y * .5 + .5) - .5, .007);
    c = vec3(${silver}) * (.97 - .21 * seam - .17 * joint + .06 * pore(vP.xy));
    add = c * (uBounce * .42 + .07 * uSky + .08 * uFlood);
  } else {
    float joint = band(fract(u.x) - .5, .009);
    float edge = band(u.y - .03, .033) + band(u.y - .96, .025);
    c *= (1. - .52 * joint - .24 * edge) * (.97 + .06 * pore(vP.xy * .6 + vP.z));
  }
}
else if (kind == ${mast}) {
  float rim = 1. - max(0., dot(n, normalize(uEye - vP)));
  add = uSky * (.004 + .013 * rim * rim);
}
else if (kind == ${lamp}) {
  if (u.y > 3.5) c = vec3(.013, .012, .015);
  else if (u.y > 1.5) c *= .29;
  else {
    float lens = inside(max(abs(u.x - .5) - .44, abs(u.y - .5) - .43));
    float divide = max(band(u.x - .5, .036), band(u.y - .5, .044));
    c *= .63 + .36 * lens - .23 * divide;
    add = lens * (1. - .35 * divide) * (vec3(2.4, 2.39, 2.31) * uFlood + uSky * .24);
  }
}`
