// 三ツ沢の、光のさえぎられ方。屋根が無いので、どの席にも日と空が届く。夜は、四隅の照明塔が照らす。共通の式（web/src/detail/shade.js）が、面ごとに呼ぶ。
import * as THREE from '../../vendor/three.used.min.js'
import { blocks, corners, d, data, faces, front, mainEnd, place, slots, spread } from './geometry.js'

const f = x => x.toFixed(3), { at, low, top } = data.layout.towers
const day = [130, 43]

// 影を落とす壁。上から見た両端の点と、上の縁の高さ。太陽の側にある、いちばん後ろの壁と、いちばん前の壁だけを数える。
const walls = [], wall = (f, a, b, s, z) => { const [p, q] = [place(f, a, s), place(f, b, s)]; walls.push([p.x, p.y, q.x, q.y, z]) }
wall(faces.back, -corners.east.x, -corners.west.x, d.bowl_rear_setback, d.bowl_rear_top)
for (let k = 1; k <= 8; k++) { const s = d.corner_rear_setback, w = spread(faces[k], s); wall(faces[k], -w, w, s, d.bowl_rear_top) }
for (const { y: [a, b = corners.west.y], s, top } of data.layout.rear.west) wall(faces.west, -b, -a, s, top)
// メインのいちばん後ろの壁と、放送の建物の後ろの面。午後の低い日は、メインの後ろから来る。
{ const s = d.main_rear_setback; wall(faces.main, mainEnd(-1, s), mainEnd(1, s), s, d.main_rear_top); wall(faces.main, -d.booth_half_width, d.booth_half_width, d.booth_rear_setback, d.booth_rear_top) }
{ const [a, b] = data.layout.screen.at; walls.push([...a, ...b, data.layout.screen.top]) }   // 大きな画面
// メインの前段と後段の、前の壁。前段の壁の影は、写真では A 列の座面に掛からず、足もとの段の手前で終わるので、縁の高さより 0.1 m 低い所から落とす。後段の中央（ロイヤルボックス）の前だけ、壁が高い。
wall(faces.main, mainEnd(-1, 0.2), mainEnd(1, 0.2), 0.2, d.main1_wall_top - 0.1)
{ const s = d.main2_wall_setback + d.main2_wall_thick, royal = slots(blocks.find(b => b.stand === 'main' && b.tier === 2 && b.from === 91), 1), cut = [mainEnd(-1, s), royal.at(-1).u - 0.25, royal[0].u + 0.25, mainEnd(1, s)]; [d.main2_wall_top, d.royal_wall_top, d.main2_wall_top].forEach((z, i) => wall(faces.main, cut[i], cut[i + 1], s, z)) }
wall(faces.back, -d.back_front_half, d.back_front_half, 0, d.bowl_wall_top); wall(faces.west, -d.west_front_far, -d.west_front_end, 0, d.bowl_wall_top)
const list = (type, rows) => `${type}[${rows.length}](${rows.join(', ')})`

const glsl = `
float bowl(vec2 p) { return max(max(${f(front.main)} - p.y, p.y - ${f(front.back)}), max(p.x - ${f(front.east)}, ${f(front.west)} - p.x)); }
// 昼の日かげは、日の当たった芝とコンクリートの照り返しで明るく、青みが少ない。床の白いメインは、もっと少ない。まわりの建物は、もっと明るい（写真の白い壁の日かげから）。曇りと夜は、空の見える割合と、芝の照り返し。
vec2 ambient(vec3 p, vec3 n) {
  // まわりの建物は、曇りと夕方は開けた空を受けて明るく、夜は暗い（夕方・曇り・夜の試合の写真の、病院の壁から）。
  if (uSunCol.r <= 0.) return vec2(.5 + .45 * n.z, .75 - .25 * n.z) * mix(1., uFlood < .2 ? 1.35 : mix(2.2, .4, smoothstep(.4, 1.3, uFlood)), smoothstep(18., 30., bowl(p.xy)));
  float up = max(n.z, 0.), side = 1. - abs(n.z), far = bowl(p.xy), stand = step(.01, far), white = step(p.y, ${f(front.main)}), city = smoothstep(18., 30., far); return vec2(mix(.12, mix(.04, 0., city), white) * side + mix(.85, .5, stand) * up, (mix(mix(1.5, 1.7, city), mix(1.9, 2.3, city), white) * side + mix(.6, .9, stand) * up + 1.5 * max(-n.z, 0.)) * mix(1., 1.5, city * side));
}
// 座面のつやに映る所。低い所には、向かいのスタンドと木、外の側では後ろの列があるので、空は見えない。曇りと夕方の写真では、空はほとんど映らず、座面は青いまま。
float opening(vec3 p, vec3 r) { float back = max(0., -dot(normalize(r.xy + 1e-5), inward(p.xy))); return smoothstep(mix(.02, .4, back), mix(.2, .6, back), r.z) * (uSunCol.r > 0. ? 1. : .3); }
// 夕方は照明がつき始めたばかりで、座面には映らない。
float glare(vec3 p) { return uFlood > .5 ? 1. : 0.; }
const vec4 WALL[${walls.length}] = ${list('vec4', walls.map(w => `vec4(${w.slice(0, 4).map(f)})`))}; const float TOP[${walls.length}] = ${list('float', walls.map(w => f(w[4])))};
// 昼の、遠くの観客。板は、前後左右の人が光をさえぎる分を計算しないので、写真より明るく出る。空と照り返しを減らし、日ざしも、日が横か後ろから来るスタンドだけ減らす。日が正面から当たるスタンドの日ざしは、写真と合っているので減らさない。
// 近くの立体の人は、そのまま。立体から板へ替わる 26 m から 60 m までに、少しずつ効かせて、境目を見せない。
// crowded は、日ざしに掛ける数。共通の式（web/src/detail/crowd.js）が farCrowd の後に sunlit を呼ぶので、ここで決めて渡す。ほかの面は farCrowd を呼ばないので、1 のまま。
float crowded = 1.;
vec3 farCrowd(vec3 p) {
  if (uSunCol.r <= 0.) return vec3(1.);
  float far = smoothstep(26., 60., distance(p, uEye));
  crowded = mix(1., mix(.5, 1., smoothstep(0., .6, dot(inward(p.xy), normalize(uSun.xy)))), far); return vec3(mix(1., .4, far));
}
float sunlit(vec3 p) {
  float lit = 1.; vec2 g = uSun.xy;
  for (int i = 0; i < ${walls.length}; i++) {
    vec2 b = WALL[i].zw - WALL[i].xy, q = WALL[i].xy - p.xy; float det = g.x * b.y - g.y * b.x, t = (q.x * b.y - q.y * b.x) / det, s = (q.x * g.y - q.y * g.x) / det, soft = .01 + .006 * t;
    if (t > .02 && s > 0. && s < 1.) lit = min(lit, smoothstep(-soft, soft, p.z + t * uSun.z - TOP[i]));
  }
  // 青い帯の下のくぼみ。日の来る方へ、帯の面まで進んだ所が、帯の下の端より低いか。
  if (p.y < ${f(front.main - 0.005)} && p.z < ${f(d.main1_wall_bottom)} && abs(p.x) < ${f(d.main_end_wall_from)}) lit *= g.y > 0. ? smoothstep(.02, -.02, p.z + (${f(front.main)} - p.y) / g.y * uSun.z - ${f(d.main1_wall_bottom)}) : 0.;
  // 放送の建物の、前へ出たひさしの影。日の来る方へ、ひさしの高さまで進んだ所が、ひさしの内か。
  float t = (${f(d.booth_eave_bottom)} - p.z) / uSun.z, out2 = p.y - ${f(front.main - d.booth_rear_setback)}; vec2 h = p.xy + g * t;
  if (t > .02 && out2 > -.1 && out2 < 30.) lit *= max(smoothstep(-.03, .03, abs(h.x) - ${f(d.booth_half_width)}), smoothstep(-.03, .03, h.y - ${f(front.main - d.booth_eave_setback)}));
  return lit * crowded;
}
float floodlight(vec3 p, vec3 n) {
  float e = 0.; for (int i = 0; i < 4; i++) { vec3 v = uLamp[i] - p; float r = length(v); e += max(dot(n, v) / r, 0.) / max(r * r, 900.); }
  // 照明塔は、芝がむらなく明るくなるように向けてある。客席に届く光は少なく、スタンドの外には、すぐ後ろの低い建物のほかは、ほとんど届かない。
  e *= 9000.; return (p.z > .5 ? e * uStands * mix(.5, .21, smoothstep(-3., 1., bowl(p.xy))) : 1.1 * pow(e / 1.5, .4)) * mix(1., mix(.16, .02, smoothstep(12., 18., p.z)), smoothstep(20., 32., bowl(p.xy)));
}
`
export const shade = () => ({ glsl, lamps: at.map(([x, y]) => new THREE.Vector3(x, y, (low + top) / 2)), suns: { day, cloudy: day, evening: [229, 6], dusk: [233, 1] } })
