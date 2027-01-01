// ピッチ。天然芝と白線の描き方と、ゴール・コーナーの旗の形。寸法は web/src/field.js。
import * as THREE from '../../vendor/three.used.min.js'
import { PITCH } from '../field.js'
import { ball } from './people.js'

const f = x => x.toFixed(3), { length, width, line, circle, spot, corner, area, small, goal } = PITCH, x = length / 2, y = width / 2, w = f(line)

// ゴールの枠の寸法。符号は南北。front は枠、deep は奥の棒、top は網の上の奥の縁。
const [post, high] = [(goal.width + line) / 2, goal.height], depth = { front: x + line / 2, deep: x + goal.depth, top: x + goal.depth - 0.1 }

// 線を描く式。d は線の中心からの距離。画素より細い線も、覆う割合で薄く描く。
export const strokes = `
float wide(float d) { return max(length(vec2(dFdx(d), dFdy(d))), 1e-4); }
float band(float d, float w) { float f = wide(d); return clamp(min(d + f * .5, w * .5) - max(d - f * .5, -w * .5), 0., f) / f; }
float inside(float d) { return clamp(.5 - d / wide(d), 0., 1.); }
float box(vec2 p, vec2 c, vec2 h) { vec2 q = abs(p - c) - h; return max(q.x, q.y); }`

const centre = `vec3(${ball.map(f).join(', ')})`
export function createBall(shading) {
  return new THREE.Mesh(new THREE.SphereGeometry(ball[2], 20, 12), shading.material({
    vertexHead: 'varying vec3 vN;', vertexMain: `vN = normal; gl_Position = place(position + ${centre});`,
    fragmentHead: 'varying vec3 vN;',
    fragmentMain: `vec3 n = normalize(vN), p = abs(n), a = .526 * p + .851 * p.yzx;
float top = max(a.x, max(a.y, a.z)), edge = max(max(min(a.x, a.y), min(a.y, a.z)), min(a.z, a.x));
edge = max(edge, max(max(abs(.526 * p.x - .851 * p.y), abs(.526 * p.y - .851 * p.z)), abs(.526 * p.z - .851 * p.x)));
float d = top - edge * 1.292, blur = max(fwidth(d), .009), panel = mix(smoothstep(-blur, blur, d), .22, smoothstep(.08, .55, blur));
float join = min(abs(d), top - edge);
float seam = (1. - smoothstep(.002, .014 + blur * .42, join)) * (1. - smoothstep(.038, .165, blur));
vec3 c = mix(vec3(.82, .84, .86), vec3(.012, .021, .042), panel) * (1. - seam * .41);
gl_FragColor = vec4(grade(light(c, vP, n, .45 + .55 * smoothstep(-1., .1, n.z)) + gloss(vP, n, normalize(uEye - vP)) * .13, vP), 1.);`
  }))
}

// 旗の先と付け根の高さから、同じ風向きで布と影を描く。
const pennant = { top: 1.52, height: .31, dx: -.33, dy: .067, drop: .115 }
const shadows = `
uniform bool uBall;
float alongBar(vec2 p, vec2 length2) {
  vec2 d = p - length2 * clamp(dot(p, length2) / max(dot(length2, length2), 1e-6), 0., 1.);
  return length(d);
}
float flagShade(vec2 relative, vec2 fall) {
  vec2 origin = fall * ${f(pennant.top - pennant.height)};
  vec2 u = vec2(${f(pennant.dx)}, ${f(pennant.dy)}) - fall * ${f(pennant.drop)}, v = fall * ${f(pennant.height)};
  vec2 centre = relative - origin - .5 * (u + v);
  vec2 d = vec2(dot(centre, vec2(v.y, -v.x)), dot(centre, vec2(u.y, -u.x)));
  vec2 edge = (.5 * abs(u.x * v.y - u.y * v.x) - abs(d)) / max(vec2(length(v), length(u)), vec2(.001));
  float soft = max(.014, .55 * max(fwidth(relative.x), fwidth(relative.y)));
  return smoothstep(-soft, soft, min(edge.x, edge.y)) * smoothstep(.0, .035, abs(u.x * v.y - u.y * v.x));
}
float fieldShade(vec2 p) {
  vec2 fall = -uSun.xy / max(.08, uSun.z);
  float shade = 1.;
  if (uBall && distance(p, ${centre}.xy) < 2.) {
    vec2 foot = p - ${centre}.xy;
    shade *= 1. - .57 * exp(-dot(foot, foot) * 115.);
    vec2 to = foot - fall * ${centre}.z;
    float length2 = 1. + dot(fall, fall);
    float edge = length(to - fall * dot(to, fall) / (length2 + sqrt(length2))) - ${centre}.z;
    float soft = max(.012, wide(edge) * .57);
    sunny *= mix(1., smoothstep(-soft, soft, edge), smoothstep(.08, .18, uSun.z));
  }
  vec2 q = abs(p);
  if (q.x > ${f(x - 32)} && q.y < ${f(y + 20)}) {
    vec2 net = q - vec2(${f(depth.front)}, ${f(post)}), dir = fall * sign(p);
    shade *= 1. - .46 * exp(-dot(net, net) * 29.);
    if (uSunCol.r > 0. && uSun.z > .08) {
      vec2 v = p - vec2(sign(p.x) * ${f(depth.front)}, 0.), bar = fall * ${f(high + line / 2)};
      // Integrate the shadows of the taut portions of the net. Below a pixel,
// use only the covered fraction. At grazing incidence use the same ray
// intersections for both signs of the pitch and for the two side panels.
vec2 local=vec2(sign(p.x),1.);
vec2 fromPost=v*local, slope=fall*local;
if(max(abs(fromPost.x)-2.,abs(fromPost.y)-4.)<2.55*length(slope)+.35){
 float width=3.72, deep=1.89;
 vec2 cover=fromPost-slope*2.34;
 vec2 gap=abs(cover-vec2(deep*.5,0.))-vec2(deep*.5,width);
 float blur=max(max(fwidth(p.x),fwidth(p.y))*.54,.034);
 float amount=(1.-smoothstep(-blur,blur,max(gap.x,gap.y)))*.058;
 vec2 safeRay=mix(vec2(-1.),vec2(1.),step(vec2(.0),slope))*max(vec2(.015),abs(slope));
 float zRear=(fromPost.x-deep)/safeRay.x;
 float dr=max(abs(fromPost.y-slope.y*zRear)-width,abs(zRear-1.135)-1.135);
 vec2 zSide=(fromPost.y+vec2(-width,width))/safeRay.y;
 vec2 ds=max(abs(fromPost.x-slope.x*zSide-deep*.5)-deep*.5,abs(zSide-1.172)-1.172);
 amount+=dot(1.-smoothstep(vec3(-blur),vec3(blur),vec3(dr,ds)),vec3(.067));
 sunny*=1.-amount*min(1.,uSun.z*4.);
}

float goal = min(alongBar(v - vec2(0., ${f(post)}), bar), alongBar(v + vec2(0., ${f(post)}), bar));
      goal = min(goal, alongBar(v - bar + vec2(0., ${f(post)}), vec2(0., ${f(post * 2)})));
      vec2 pole = q - vec2(${f(x)}, ${f(y)});
      float poleShade = alongBar(pole, dir * ${f(pennant.top)});
      float cloth = dot(pole, pole) < 400. ? flagShade(pole * sign(p), fall) : 0.;
      sunny *= 1. - min(1., band(goal * 2., ${f(line * 2)}) + band(poleShade * 2., .043) + .89 * cloth) * smoothstep(.08, .18, uSun.z);
    }
  }
  return shade;
}`

// 芝の外の床は、トラックや敷物の有無で違うので、スタジアムの GLSL が塗る。
//   使える値：p 場所（ピッチ座標、m）、q その絶対値、o 客席の最前列から外へ何 m か（床では負）、far 目からの距離、fine 近さ（遠いほど 0 に近い）、mottle ゆるいむら、grain 近くで見える、ざらつき。
//   paint が決める値：c 床の色、lawn 天然芝の範囲（0〜1）、spread 夜の照明の届き方の、場所による違い、wet 曇りの日に空を映す強さ。
//   marks は、芝の上に足す白い線（line を大きくする）。edge は床を描く外の端（o の値）、stripe は刈り目の縞の幅（m）、tint は芝の色に掛ける色。
const fragment = ({ edge, paint, marks = '', stripe = 5.5, tint = 'vec3(1.)' }) => `
vec2 p = vP.xy, q = abs(p); float o = bowl(p); if (o > ${f(edge)}) discard;
float far = distance(vP, uEye), fine = 1. / (1. + far * .03), mottle = fbm(p * .16);
float grain = 1. + ((noise(p * 7.) - .5) * .3 + (noise(vec2(dot(p, vec2(.8, .6)) * 11., dot(p, vec2(-.6, .8)) * .9)) - .5) * .14) * min(1., fine * 1.8) + (noise(p * 29.) - .5) * .4 * fine * fine;
vec3 c = vec3(.1); float lawn = 0., spread = 1., wet = .35;
{
${paint}
}
// 天然芝。刈り目の縞（ピッチの中央の線が、縞の真ん中）と、踏まれた所のむらがある。
vec2 way = abs(normalize(p - uEye.xy)), mown = smoothstep(-.06, .06, cos(min(q, vec2(${f(x - stripe / 4)}, ${f(y - stripe / 4)})) * 6.28318 / ${f(stripe * 2)})) * 2. - 1.;
vec3 g = mix(mix(mix(vec3(.122, .177, .052), vec3(.158, .188, .045), clamp(-uWarm, 0., 1.)), vec3(.109, .169, .03), clamp(uWarm, 0., 1.)), vec3(.04, .083, .021), clamp(uWarm - 1., 0., 1.)) * (1. + uStripe * 1.1 * (mown.x * way.y + uCheck * mown.y * way.x) * vec3(1.3, 1., 2.1)) * (.86 + .2 * mottle + .14 * fbm(p * vec2(.5, 1.7))) * (${tint});
// Footprint is measured on the actual plane, so binoculars retain the blades.
vec2 spanUV = fwidth(p);
float grainSize=sqrt(max(spanUV.x*spanUV.y,.0000001));
float closeGrass=1.-smoothstep(.016,.093,grainSize);
vec2 flow=p+vec2(.007,-.011)*(pore(p*vec2(1.4,.48))-.5);
vec2 reel=vec2(pore(flow*vec2(2.25,.121)+mottle),pore(flow.yx*vec2(2.39,.137)+8.))-.5;
vec2 blades=vec2(pore(flow*vec2(9.3,.56)),pore(flow.yx*vec2(8.,.57)+1.))-.5;
float rake=dot(reel*.196+blades*.14,way.yx)*(.47+mottle);
// Grass is shorter and warmer in the goalmouth and near the penalty spot.
vec2 cleats=max(abs(vec2(q.x-52.4,q.y)) - vec2(.13,1.14),0.)*vec2(.53,.293);
float goalmouth=1.-smoothstep(.07,1.49,dot(cleats,cleats));
vec2 spotMark=vec2(q.x-41.5,q.y);
float traffic=goalmouth*.88+.33*(1.-smoothstep(.04,1.02,dot(spotMark,spotMark)));
float wear=smoothstep(.495,.88,mottled(p*vec2(.66,.78)+23.));
float cut=pore(flow*8.34)-.5;
float tuft=pore(flow*32.)-.5;
g*=vec3(.975,1.,.963);g*=1.+cut*.4213*fine+tuft*(.46*fine*fine+.14*closeGrass);
g*=(1.+rake*(1.-.79*wear))*mix(vec3(.979,1.,1.02),vec3(1.173,1.0583,.93),wear);
g*=mix(vec3(1.),vec3(1.36,.936,.87),traffic*clamp(.5+cut+wear*.45,0.,1.));
float leaf=0.;
if(closeGrass>0. && lawn>0.){
 vec2 patchUV=mat2(.87,.49,-.49,.87)*flow;
 leaf=(pore(patchUV*vec2(118.,55.))-.5)*closeGrass;
 g*=1.+leaf*vec3(.43,.3792,.35);
}
c = mix(c, g, lawn);
// 白線
float in1 = step(q.x, ${f(x + line / 2)}) * step(q.y, ${f(y + line / 2)});
float line = max(band(q.x - ${f(x)}, ${w}) * step(q.y, ${f(y + line / 2)}), band(q.y - ${f(y)}, ${w}) * step(q.x, ${f(x + line / 2)}));
line = max(line, band(p.x, ${w}) * step(q.y, ${f(y)})); line = max(line, band(length(p) - ${f(circle)}, ${w})); line = max(line, inside(length(p) - ${w}));
line = max(line, band(q.x - ${f(x - area.depth)}, ${w}) * step(q.y, ${f(area.width / 2)})); line = max(line, band(q.y - ${f(area.width / 2)}, ${w}) * step(${f(x - area.depth)}, q.x) * step(q.x, ${f(x)}));
line = max(line, band(q.x - ${f(x - small.depth)}, ${w}) * step(q.y, ${f(small.width / 2)})); line = max(line, band(q.y - ${f(small.width / 2)}, ${w}) * step(${f(x - small.depth)}, q.x) * step(q.x, ${f(x)}));
float spot = length(p - vec2(sign(p.x) * ${f(x - spot)}, 0.)); line = max(line, band(spot - ${f(circle)}, ${w}) * step(q.x, ${f(x - area.depth)})); line = max(line, inside(spot - ${w}));
line = max(line, band(length(q - vec2(${f(x)}, ${f(y)})) - ${f(corner)}, ${w}) * in1);
{ ${marks} }
// 芝の奥の線は手前の葉に隠れる。真上や双眼鏡からは白の粒まで見える。
float angle = abs(uEye.z) / max(.01, far);
float chalk = mix(.5, .9117, smoothstep(.032, .36, angle));
chalk = mix(chalk, .94, 1. - smoothstep(.017, .065, grainSize));
float paint = mix(.93, chalk * (1. - .13 * wear) + .1 * tuft * closeGrass, lawn);
c = mix(c, vec3(.49 + .14 * leaf + .026*cut), line * paint);
float contact = fieldShade(p);
gl_FragColor = vec4(grade(light(c, vP, vec3(0., 0., 1.), contact) * spread + (uSunCol.r > 0. || uFlood > .15 ? vec3(0.) : uLow * .02 * (.35 + 3.2 * pow(1. - normalize(uEye - vP).z, 5.)) * wet * (1. - .8 * clamp(uWarm - 1., 0., 1.))), vP), 1.);
gl_FragColor.rgb=balanceLight(gl_FragColor.rgb,mix(uDeck.w,uDeck.z,lawn));`

// size は、床の板の横と縦（m）。extra は、材質に渡す値。
export function createGround(shading, { size, head = '', ...look }, extra) {
  return new THREE.Mesh(new THREE.PlaneGeometry(...size), shading.material({ vertexMain: 'gl_Position = place(position);', fragmentHead: 'uniform float uWarm, uStripe, uCheck;' + head + strokes + shadows + "\nuniform sampler2D uDetail;\n// The two layers already serve as the sky noise. Interpolation in the mipmap\n// chain integrates unresolved fibres and aggregate instead of aliasing them.\nfloat pore(vec2 p){\n vec2 f=fract(p);\n return texture2D(uDetail,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;\n}\nfloat mottled(vec2 p){\n return pore(p)*.53+pore(p*2.03+7.)*.294+pore(p*4.1+3.)*.176;\n}\n", fragmentMain: fragment(look).replace(/\bnoise\(/g,'pore(').replace(/\bfbm\(/g,'mottled('), extra }))
}

function cornerFlag(mesh, x, y, colour = () => 0xf2d93a) {
  const { top, height, dx, dy, drop } = pennant
  const pole = (z1, z2, radius, tint) => mesh.tube([x, y, z1], [x, y, z2], radius, tint)
  pole(0, top, .021, 0xf2e24a)
  pole(0, .072, .028, 0x405541)
  pole(top, top + .025, .023, 0xf6f7de)
  const cloth = (u, v) => {
    const curl = Math.sin(8.8 * u + 1.7 * v + x * .3 + y) * u
    return [x + dx * u, y + dy * u + .036 * curl, top - height * v - drop * u - .035 * Math.sin(Math.PI * u) + .022 * curl]
  }
  for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) {
    const a = i / 10, b = (i + 1) / 10, c = j / 6, d = (j + 1) / 6
    mesh.quad(cloth(a, c), cloth(b, c), cloth(b, d), cloth(a, d), colour((a + b) / 2, (c + d) / 2))
  }
}

// ゴールの枠と、網を張る柱、コーナーの旗を、Mesher に足す。pole は柱の、ゴールラインからの距離、左右の位置、高さ、ひもを結ぶ高さ、色。柱を自分で作るスタジアムは null を渡す。
export function goals(mesh, pole = { back: 3.7, y: 7.3, top: 3.4, tie: 2.6, colour: 0x2c62b8 }, cornerCloth) {
  for (const s of [-1, 1]) {
    const front = s * depth.front, deep = s * depth.deep
    for (const y of [-post, post]) { mesh.tube([front, y, 0], [front, y, high + line / 2], line / 2, 0xffffff, 0, 12); mesh.tube([deep, y, 0.03], [front, y, 0.03], 0.025, 0xe4e6e6) }
    mesh.tube([front, -post - line / 2, high + line / 2], [front, post + line / 2, high + line / 2], line / 2, 0xffffff, 0, 12); mesh.tube([deep, -post, 0.04], [deep, post, 0.04], 0.025, 0xe4e6e6)
    if (pole) for (const y of [-1, 1]) { if(!pole.drawn)mesh.beam([s * (x + pole.back), y * pole.y, 0], [s * (x + pole.back), y * pole.y, pole.top], 0.07, pole.colour); mesh.beam([s * (x + pole.back), y * pole.y, pole.tie], [s * depth.top, y * post, high - 0.12], 0.015, 0xd8dada) }
    for (const e of [-1, 1]) cornerFlag(mesh, s * x, e * y, cornerCloth)
  }
}

export function createNets(shading,venue) {
  const at = [], uv = [], index = []
  const panel=(cols,rows,fn)=>{
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const [x,y,z,u,v]=fn(i/cols,j/rows)
      const k=at.length/3,l=k-cols-1
      at.push(x,y,z);uv.push(u,v)
      if(i&&j)index.push(l-1,l,k,k,k-1,l-1)
    }
  }
  for(const s of [-1,1]){
    const tight=venue==='sanga'||venue==='kashima'
    const lattice=(w,d,t)=>{
      const k=4*t*(1-t),bow=4*d*(1-d),span=1-w*w
      const size=high-.12*d
      const height=size*t-d*t*(.1073*span+(tight?.047:.0813)*bow)-.037*bow*t
      const x=depth.front+d*(depth.deep-depth.front-.1*t)+k*d*(tight?-.026:-.054)
      const y=w*(post-.066*k*d-.048*bow*t)
      return [s*x,y,height]
    }
    panel(10,4,(u,v)=>[...lattice(2*u-1,1,v),2*post*u,(high-.12)*v])
    panel(10,3,(u,v)=>[...lattice(2*u-1,1-v,1),2*post*u,high-.12+v*(depth.top-depth.front)])
    for(const e of [-1,1])panel(3,4,(u,v)=>[...lattice(e,u,v),post*(1+e)+e*(1-u)*(depth.top-depth.front),(high-.12)*v])
  }
  const pattern=venue==='saitama'?1:venue==='sanga'?2:0
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geometry.setIndex(index)
  return new THREE.Mesh(geometry, shading.material({ transparent: true, depthWrite: false, vertexHead: 'varying vec2 vU;', vertexMain: 'vU = uv; gl_Position = place(position);', fragmentHead: 'varying vec2 vU;',
    fragmentMain: `const int stripes=${pattern};vec2 p=vU/(stripes==1?.121:.145), r = vec2(1., 1.732), a = mod(p, r) - r * .5, b = mod(p - r * .5, r) - r * .5, g = abs(dot(a, a) < dot(b, b) ? a : b), w = fwidth(p); float px = max(max(w.x, w.y), 1e-4);
float d=.5-max(dot(g,vec2(.5,.866)),g.x);
 if(stripes==1) d=.5-max(abs(fract(p.x)-.5),abs(fract(p.y)-.5));
 float twine=.0196;
 float line=mix(clamp((twine-d)/px+.5,0.,1.),.078,smoothstep(.19,.53,px));
 float frame=min(abs(vU.y-${f(high-.12)}),min(abs(vU.x),abs(vU.x-${f(2*post)})));
 float edge=1.-smoothstep(.004,.010+px*.087,frame);
 line=max(line,edge*min(.69,.092/px));
 vec3 reflectance=vec3(.81,.841,.865);
 if(stripes!=0){
   float phase=stripes==1?((vU.x-${f(post)})-vU.y*.957)/1.799+.007:((vU.x-${f(post)})/2.10+.5);
   float fw=min(.25,.54*fwidth(phase));
   float dye=1.-smoothstep(.244-fw,.258+fw,abs(fract(phase+.5)-.5));
   reflectance=mix(reflectance,stripes==1?vec3(.293,.034,.028):vec3(.072,.037,.129),dye);
   line*=stripes==1?1.102:1.125;
 } vec3 n = normalize(normalize(uEye - vP) + vec3(0., 0., 1.));
gl_FragColor = vec4(grade(light(reflectance,vP,n,.96),vP),line);` }))
}
