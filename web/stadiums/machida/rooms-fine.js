import { light } from './rooms.js'
import { letters } from '../../src/detail/extras.js'
import { d, mix, point } from './geometry.js'
import { KIND } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'
import { hash } from '../../src/detail/random.js'

const LEAVES = 70
export const looks = Object.fromEntries(Object.entries(light).map(([name, value]) => [
  name, [albedo(value, 1.25), name === 'pressFrame' ? KIND.steel : name === 'pressGlass' ? 71 : KIND.concrete]
]))
export const kinds = `if (kind == ${LEAVES}) {
  vec2 position = vec2(atan(vP.y,vP.x)*148., vP.z) + length(vP.xy)*.25;
  float branch = fbm(position*.33);
  float leaf = .45*noise(position*1.5+branch) + .55*noise(position*4.75);
  float sun = smoothstep(.3,.72,.52*branch+.48*leaf);
  float fade = smoothstep(115.,160.,length(vP.xy));
  c *= (.13+sun*1.13)*(.45+.6*fade)*mix(vec3(.84,.98,.9),vec3(1.2,1.,.83),branch);
  n = normalize(vec3(.55*inward(vP.xy)+vec2(branch-.5,leaf-.5),.78));
  shade = .4+.5*sun;
  if (uFlood > .5) c *= .042;
} else if (kind == 71) {
  float room = noise(vec2(floor(vP.x / 2.),floor(vP.z / 4.)));
  c *= .5 + room;
  add = mix(vec3(.008,.014,.018),vec3(.10,.09,.07),uFlood * room);
  add *= .5+.5*u.y;
}`

export const floor = {
  size: [242, 216], edge: 50, stripe: 5.25, tint: 'vec3(.37,.37,.41) * (1. + .047*mown.y)',
  paint: `
    float straight = ${(d.track_straight / 2).toFixed(2)}, inner = ${d.track_inner_radius.toFixed(2)}, lane = ${d.lane_width.toFixed(2)};
    float radius = length(vec2(max(q.x - straight, 0.), q.y)), track = radius - inner;
    float border = max(q.x - 55.5, q.y - 36.4);
    lawn = 1. - smoothstep(-.05,.05,border);
    c = mix(vec3(.037,.118,.088),vec3(.048,.157,.115),mottle);
    float finish = min(abs(p.x-35.6),abs(p.x-39.8));
    if (track >= -.055 && track <= lane*8.+.055) {
      c = mix(vec3(.245,.074,.068),vec3(.385,.142,.13),.47*mottle + .1*mod(floor(track/lane),2.));
      float dist = abs(fract(track/lane+.5)-.5)*lane;
      if (p.y < 0.) dist = min(dist,finish);
      float aa = clamp(fwidth(track),.012,.35);
      c = mix(c,vec3(.81,.79,.73),(1.-smoothstep(.016,.035+aa,dist))*.05/(aa+.05));
    } else if (track < 0. && q.x > 55.5) {
      c = vec3(.253,.112,.091)*(.86+.28*mottle);
      if(q.y<5.6) c = vec3(.047,.117,.087);
    }
    if (abs(q.x-34.) < 4.65 && abs(p.y-53.5) < 1.5) c = vec3(.6,.49,.32);
    if (abs(p.y-51.1)<.045 && q.x<39.) c = vec3(.69);
    if (q.x<2.4 && p.y< -36.5 && p.y > -69.) c = vec3(.016,.069,.19);
    c *= grain * vec3(.42,.42,.46);
  `
}

function benches({ mesh, glass }) {
  for (const sign of [-1, 1]) {
    const centre = sign * 16, metal = 0xb4bec4, blue = 0x173a76
    for (let i = -7; i <= 7; i++) {
      const x = centre + i * .85
      mesh.box([x, -39.6, .47], [.34, 0, 0], [0, .29, 0], [0, 0, .06], blue)
      mesh.box([x, -39.91, .9], [.34, 0, 0], [0, .045, 0], [0, 0, .42], blue)
    }
    const profile = [[-40.5, .02], [-40.5, 1.57], [-40.2, 2.06], [-39.7, 2.28], [-38.4, 2.28]]
    for (let i = 1; i < profile.length; i++) {
      const p = (x, j) => [centre + x, ...profile[j]]
      glass.quad(p(-6.6, i - 1), p(6.6, i - 1), p(6.6, i), p(-6.6, i), 0x97afc6)
      for (const x of [-6.6, -3.3, 0, 3.3, 6.6]) mesh.beam(p(x, i - 1), p(x, i), .065, metal, KIND.steel)
    }
    mesh.beam([centre - 6.6, -38.4, 2.28], [centre + 6.6, -38.4, 2.28], .14, blue)
  }
}
function boards({ mesh }) {
  const panel = (x, y, dx, dy, base) => {
    const length = Math.hypot(dx, dy), face = (side, z, d) => [x + dx * side + dy * d, y + dy * side - dx * d, z]
    for (const depth of [-.012, .012]) {
      const front = depth > 0, tone = front ? KIND.board : KIND.boardBack
      mesh.quad(face(-1, 0, depth), face(1, 0, depth), face(1, .88, depth), face(-1, .88, depth),
        front ? 0x2153a4 : 0x30343b, tone, [base, 0, base + length * 2, 0, base + length * 2, 1, base, 1])
    }
  }
  for (let i = -4; i <= 4; i++) {
    if (i !== 0) for (const sign of [-1, 1]) panel(sign * 57.3, i * 7.64, 0, -sign * 3.78, (i + 4) * 5.8)
    panel(i * 11.6, 37.15, 5.76, 0, (i + 4) * 11.6)
  }
}

function pressSigns({ mesh }) {
  const face = (a, b, z, h, d) => [[a,z],[b,z],[b,z+h],[a,z+h]].map(([u, level]) => point('main', u, d, level))
  for (let i = -5; i < 6; i++) {
    const a = 5 + (i - .5) * 7.4, base = (i + 5) * 16
    mesh.quad(...face(a, a + 7.37, 15.85, .94, 80.96), 0x42474c, KIND.sign, [base,0,base+7.4,0,base+7.4,1,base,1])
  }
  const pale = 0xf1f1ee
  mesh.quad(...face(-10.4, 10.4, 17.15, 2.04, 83.8), pale)
  for (const [text, start, end] of [['MACHIDA', -9.8, -2.6], ['GION', -1.9, 2.1], ['STADIUM', 2.8, 9.8]]) {
    letters(mesh, text, face(start, end, 17.47, 1.36, 83.59), pale, { dark: true })
  }
}

// ピッチ中心から約150mの位置に換算した、方角（度）ごとの樹冠の高さ（m）。
const skyline = [
  [0, 26], [18, 22], [27, 35], [42, 46], [62, 40], [82, 43], [110, 38],
  [120, 33], [135, 15], [147, 17], [158, 14], [187, 25], [213, 31],
  [232, 25], [262, 26], [269, 30], [283, 28], [291, 30], [300, 29], [305, 27], [321, 37], [331, 38], [338, 29], [360, 26]
]
function hill(a) {
  const degrees = a * 180 / Math.PI
  const i = skyline.findIndex(([angle]) => angle >= degrees)
  if (i <= 0) return skyline[0][1] - 7
  const [lo, start] = skyline[i - 1], [hi, end] = skyline[i]
  return mix(start, end, (degrees - lo) / (hi - lo)) - 7
}

function woodland({ mesh }) {
  const count = 200
  const rim = (a, radius, z) => [Math.cos(a) * radius, Math.sin(a) * radius, z]
  for (let i = 0; i < count; i++) {
    const a = i * 2 * Math.PI / count, b = (i + 1) * 2 * Math.PI / count
    mesh.quad(rim(a, 118, -.6), rim(b, 118, -.6), rim(b, 158, hill(b)), rim(a, 158, hill(a)), 0x37442c, LEAVES)
  }
  for (let i = 0; i < 480; i++) {
    const a = 2 * Math.PI * i / 480, c = Math.cos(a), s = Math.sin(a), r = 124 + hash(i, 41, 2) * 30
    const ground = hill(a)
    const x = r * c, y = r * s, z = ground * Math.min(1, (r - 118) / 27) + 5 + hash(i, 17, 1) * 4
    const radius = 3 + hash(i, 16, 3) * 5, colour = [0x314326, 0x3f512a, 0x476133, 0x344520][i % 4]
    const at = (j, k) => {
      const angle = j * Math.PI / 4, bump = hash(i, j % 8, k) - .5
      const w = radius * ([.65, 1, .81, .49, 0][k] + .17 * bump)
      const bottom = ground * (r - 118) / 40 - 3
      const h = k ? z + radius * ([0, -1, -.45, -.16, 0][k] + bump * .18) : bottom
      return [x + Math.cos(angle) * w, y + Math.sin(angle) * w, h]
    }
    for (let j = 0; j < 8; j++) for (let k = 0; k < 4; k++) {
      mesh.quad(at(j, k), at(j + 1, k), at(j + 1, k + 1), at(j, k + 1), colour, LEAVES)
    }
  }
}
export const pieces = { benches, boards, pressSigns, woodland }
