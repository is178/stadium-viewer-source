import { KIND } from '../../src/detail/mesh.js'

// 部品のファイルのほかに、このスタジアムが足す面の種類の描き方。番号の範囲は、stands が 50〜69、rooms が 70〜89、roof が 90〜109、rails が 130〜139、まとめ役（ここ）が 110〜119。共通の 120〜129 は extras.js にある。
const step = `if (kind == ${KIND.step}) {
  bool tread = n.z > .5, night = uFlood > .5; float away = smoothstep(14., 45., far); c *= .8 + .3 * fbm(vec2(u.x * .7, vP.z * 1.3));
  shade = tread ? mix(night ? .62 : .8, night ? .4 : .5, smoothstep(.1, .8, u.y)) : .5; sunny = tread ? mix(.6, .3, smoothstep(.45, .8, u.y)) : .3; if (uSunCol.r > 0.) { shade *= .42; sunny *= 1.12; }
  c = mix(c, night ? vec3(.05, .055, .06) : vec3(.24, .245, .25), away * (tread ? .55 : .9)); shade = night ? shade * mix(1., .6, away) : mix(shade, .65, away);
}`
export const kinds = [step]
