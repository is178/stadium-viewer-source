import { d, stadium } from './geometry.js'
import { lamps as spots, sides } from './roof.js'

const { rails, stands, roof: { walk, edge } } = stadium.shell
const [long, , short] = sides, f = x => x.toFixed(4)
const strips = rails.lights.flatMap(({ at, aim, axis, length }, i) => {
  const shift = (p, k) => p.map((v, j) => v + k * length * axis[j] / 3)
  return [-1, 0, 1].map(k => ({ at: shift(at, k), aim: shift(aim, k), row: 'aisle' + i, power: .14 }))
})
const glare = { side: 2.6, corner: 1.6 }
export const lamps = [...spots.map(spot => ({ ...spot, row: spot.row.replace(/^(corner_.*)_\d$/, '$1'), power: spot.power * (glare[spot.row.split('_')[0]] ?? 1) })), ...strips]

export const cover = `
float bowl(vec2 p) {
  vec2 q = abs(p);
  return max(max(q.x - ${f(d.front_wall_short)}, q.y - ${f(d.front_wall_long)}), (q.x + q.y - ${f(Math.SQRT2 * d.front_wall_corner)}) * .707107);
}
float tiers(vec2 p) {
  vec2 q = abs(p);
  return max(max(q.x - ${f(d.front_wall_short)}, q.y - ${f(d.front_wall_long)}), (q.x + q.y - ${f(Math.SQRT2 * d.upper_wall_corner)}) * .707107);
}
float aperture(vec2 p) {
  vec2 q = abs(p);
  return max(max(q.x - ${f(short.front)}, q.y - ${f(long.front)}), (q.x + q.y - ${f(short.front + short.span)}) * .707107);
}
bool gallery(vec3 p, vec2 slope, float top) {
  if (p.z > ${f(stands.home.underside[1])}) return false;
  ${stands.balcony.underside.map((z,i)=>`if (p.z < ${f(z)} && top > ${f(z)}) {
    vec2 q = p.xy + slope * (${f(z)} - p.z);
    if ((q.x < ${f(short.front)} || abs(q.y) > ${f(stands.home.half)}) && tiers(q) > ${f(d.balcony_edges[0])}) return true;
  }`).join('\n  ')}
  ${stands.home.underside.map((z,i)=>`if (p.z < ${f(z)} && top > ${f(z)}) {
    vec2 q = p.xy + slope * (${f(z)} - p.z);
    if (q.x > ${f(short.front + (i ? d.north_upper_start : d.north_middle_wall_start))} && abs(q.y) < ${f(stands.home.half)}) return true;
  }`).join('\n  ')}
  return false;
}
bool bridge(vec3 p, vec2 slope) {
  if (p.z >= ${f(walk.z)}) return false;
  vec2 q = abs(p.xy + slope * (${f(walk.z)} - p.z));
  vec2 off = abs(q - vec2(${f(walk.end[1] + walk.width/2)}, ${f(walk.side[1] + walk.width/2)}));
  return (off.x < ${f(walk.width/2)} && q.y < ${f(walk.end[0])}) || (off.y < ${f(walk.width/2)} && q.x < ${f(walk.side[0])});
}`
export const hidden = cover + `
float hidden(vec3 lamp, vec3 eye) {
  vec3 v = lamp - eye;
  if (v.z <= 0.) return 1.;
  vec2 slope = v.xy / v.z;
  if (gallery(eye, slope, lamp.z)) return 1.;
  if (lamp.z < ${f(walk.z)}) return smoothstep(5., 20., length(v));
  if (bridge(eye, slope)) return 1.;
  if (lamp.z > ${f(long.z(0, long.front))}) {
    vec2 q = eye.xy + slope * (${f(edge.short.at(-1)[1] + edge.corner)} - eye.z);
    if (aperture(q) >= 0.) return 1.;
    if (abs(lamp.x) + abs(lamp.y) < dot(eye.xy, sign(lamp.xy))) return 1.;
  }
  return 0.;
}`
