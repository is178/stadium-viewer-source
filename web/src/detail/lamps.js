// 夜の照明。灯具を1つずつ、いつもこちらを向く板に描いた球で表す。点いている間は光のにじみと、群れごとの大きなにじみを足す。
import * as THREE from '../../vendor/three.used.min.js'

// 頂点の側で、目の位置と照明の強さを使うときの宣言。
const inputs = 'uniform vec3 uEye; uniform float uFlood, uLit, uExpose;'
// 灯具の向き。グラウンドの方へ、群れの中で左右に振り分ける。こちらを向いた灯具だけが、強くまぶしい。
const aim = `vec3 aim(vec2 p, float turn) { vec2 w = normalize(vec2(clamp(p.x, -42., 42.), 0.) - p); w = normalize(w + vec2(abs(w.y), abs(w.x)) * turn * .24); return normalize(vec3(w * .9, -.42)); }`

// lamps は灯具の並び。at は場所（ピッチ座標、m）、turn は群れの中で左右へ振った向き（まん中が 0、端が ±2.5）、group は群れの番号。
// steady は、一部だけを点ける曇りの日中も、9割が点いている物。upper は、後ろから見上げると、下の段と骨組みに隠れる物。
// 返すのは、[灯具の球と近くのにじみ, 群れごとのにじみ]。この順に描く。
export function createLamps(shading, lamps) {
  const quad = new THREE.InstancedBufferGeometry()
  quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  quad.setIndex([0, 1, 2, 0, 2, 3])
  quad.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(lamps.flatMap(l => [...l.at, l.turn + (l.steady ? 10 : 0) + (l.upper ? 20 : 0)])), 4))
  quad.instanceCount = lamps.length
  const balls = new THREE.Mesh(quad, shading.material({
    transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexHead: 'attribute vec4 at; varying vec2 vQ; varying float vBeam, vOn; varying vec3 vAt, vR, vU, vTo, vAxis;\n' + inputs + aim,
    vertexMain: `vec3 to = normalize(uEye - at.xyz); vR = normalize(cross(vec3(0., 0., 1.), to)); vU = cross(to, vR); vTo = to; vAt = at.xyz; bool upper = at.w > 15.; float w = upper ? at.w - 20. : at.w; bool steady = w > 5.; vAxis = aim(at.xy, steady ? w - 10. : w);
if (upper && dot(to.xy, vAxis.xy) < 0.) { gl_Position = vec4(0., 0., 2., 1.); return; } vBeam = 4.7 * pow(max(dot(vAxis, to), 0.), 23.);
vOn = (uFlood > .5 ? 1.42 : uFlood) * step(fract(sin(dot(at.xy + at.z, vec2(12.9898, 78.233))) * 4375.5453), steady ? max(uLit, .9) : uLit); float far = distance(uEye, at.xyz), size = vOn > 0. ? max(2.6, far * (.016 + .014 * min(vBeam, 1.5))) : .45; vQ = position.xy * size; gl_Position = place(at.xyz + (vR * vQ.x + vU * vQ.y) + to * min(1.5, far * .3));`,
    fragmentHead: 'varying vec2 vQ; varying float vBeam, vOn; varying vec3 vAt, vR, vU, vTo, vAxis;',
    fragmentMain: `float r = length(vQ), R = .345, face = dot(vAxis, vTo);
float ball = clamp((R - r) / max(fwidth(r), 1e-4) + .5, 0., 1.); vec3 c = vec3(0.);
if (ball > 0.) { float z = sqrt(max(0., 1. - r * r / R / R)); vec3 n = normalize(vR * vQ.x + vU * vQ.y + vTo * z * R); float glass = smoothstep(.55, .66, dot(n, vAxis)) * smoothstep(-.05, .2, face), edge = smoothstep(.72, .92, dot(n, vAxis));
  c = vec3(.03) * (uSky * (.15 + .25 * max(n.z, 0.)) + uBounce * (1.1 - n.z)); c += vOn * vec3(.3, .32, .3) * edge * (1. - glass); c = mix(c, vOn > 0. ? vec3(9., 9., 8.6) : vec3(.035, .04, .05), glass); }
if(vOn<=0.){
    vec2 h=vec2(dot(vAxis,vR),dot(vAxis,vU));
    float d=max(.0001,length(h)), e=max(.001,fwidth(r));
    if(d>.0001)h/=d;else h=vec2(1.,0.);
    vec2 p=vec2(dot(vQ,h),dot(vQ,vec2(-h.y,h.x)));
    float a=abs(face), b=d*.162;
    float rim=length(vec2(max(0.,abs(p.x)-b)/max(.02,a),p.y));
    float cap=length(vec2((p.x-sign(face)*b)/max(.02,a),p.y));
    float z=sqrt(max(0.,.088804-p.y*p.y));
    float along=p.x-z*a;
    float side=abs(p.y)/.298;
    ball=smoothstep(-e*.62,e*.62,.298-rim);
    vec3 enamel=(uSky*(.21+.14*vU.z*(p.y/.298))+uBounce*(1.-.32*side))*.047;
    vec3 ring=enamel*(.74+.83*smoothstep(.182,.298,cap));
    float glass=1.-smoothstep(.22-e*.5,.22+e*.5,cap);
    if(face>0.){
      float glint=1.-smoothstep(.01,.03+e,abs(p.y+.065-.22*p.x));
      ring=mix(ring,vec3(.012,.015,.022)+uSky*(.018+.048*glint),glass);
    }else ring*=1.-.37*glass;
    float grooves=cos(117.*along)*.21*(1.-smoothstep(.014,.054,e));
    c=mix(enamel*(1.+grooves-.42*side),ring,1.-smoothstep(.295-e,.295+e,cap));
  }
  float on = vOn > 0. ? smoothstep(0., .62, face) * (.3 + 1.3 * vBeam) : 0.; vec3 halo = vec3(1., .985, .93) * on * .085 / (r * r + .05) * (1.-smoothstep(.15,1.,r/(2.6+2.4*min(vBeam,1.5)))) * min(1., .3 + uFlood * 4.);
gl_FragColor = vec4(grade(c, vAt) * ball + halo * .55 * uExpose, ball);` }))
  // 群れごとの、大きなにじみ。レンズと目の中で広がる光なので、手前の物に隠れても少し残る。4つ目の値は、群れごとの強さと向きの違い。
  const flare = new THREE.InstancedBufferGeometry(), centres = [], groups = new Map()
  for (const l of lamps) groups.set(l.group, [...(groups.get(l.group) ?? []), l.at])
  for (const g of groups.values()) centres.push(...[0, 1, 2].map(k => g.reduce((t, at) => t + at[k], 0) / g.length), centres.length % 7 / 7)
  flare.setAttribute('position', quad.attributes.position); flare.setIndex(quad.index)
  flare.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(centres), 4))
  flare.instanceCount = centres.length / 4
  const glow = new THREE.Mesh(flare, shading.material({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexHead: 'attribute vec4 at; varying vec2 vQ; varying float vOn, vTurn;\n' + inputs,
    vertexMain: `vec3 to = normalize(uEye - at.xyz), r = normalize(cross(vec3(0., 0., 1.), to)), u = cross(to, r); vec2 front = normalize(vec2(clamp(at.x, -42., 42.), 0.) - at.xy);
vec2 h = normalize(to.xy); float far = distance(uEye, at.xyz); vTurn = at.w * 9.; vQ = position.xy;
vOn = (uFlood > .5 ? 1.42 : uFlood) * uExpose * 3.65 * pow(max(dot(normalize(vec3(h * .9, -.42)), to), 0.), 28.) * smoothstep(.4, .72, dot(h, front)) * smoothstep(12., 40., far) * mix(.55, 1., smoothstep(105., 160., far)) * (.35 + .9 * at.w);
float size = 10.5 + far * .094; gl_Position = vOn > .001 ? place(at.xyz + (r * vQ.x + u * vQ.y) * size) : vec4(0., 0., 2., 1.);`,
    fragmentHead: 'varying vec2 vQ; varying float vOn, vTurn;',
    fragmentMain: `float r = length(vQ), a = atan(vQ.y, vQ.x) + vTurn; float ray = pow(abs(cos(a * 5.)), 24.) * .1 + pow(abs(cos(a * 6.5 + 1.9)), 30.) * .08;
float g = exp(-r * 13.) * .78 + .012 / (r * r + .02) * .25 + exp(-r * 4.8) * .198 + ray * exp(-r * 5.) * .41; gl_FragColor = vec4(mix(vec3(1.02,1.,.985),vec3(.84,.89,1.),smoothstep(.03,.48,r)) * g * vOn * smoothstep(1., .5, r), 1.);` }))
  return [balls, glow]
}
