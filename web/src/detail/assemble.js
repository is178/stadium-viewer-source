// 作り込んだ3Dを、スタジアムの形・光・観客から組み立てる。最初の表示のあとで読み込み、軽い3Dと入れ替える。
import * as THREE from '../../vendor/three.used.min.js'
import { createCrowd } from './crowd.js'
import { loadFigures } from './figures.js'
import { createLamps } from './lamps.js'
import { chunks, kindsIn } from './mesh.js'
import { occlusion } from './occlusion.js'
import { createShading, TIMES } from './shade.js'
import { screenFragment, wordTexture } from './signs.js'
import { createSky, turbulence } from './sky.js'
import { createSurfaces } from './surface.js'
import { createBall, createGround, createNets } from './turf.js'

export const linear = hex => [16, 8, 0].map(k => ((hex >> k & 255) / 255) ** 2.2)

export async function assemble(renderer, stadium) {
  const figures = loadFigures(renderer)
  const balance={"nissan":[10,-3,1,-11,1,6,26],"mitsuzawa":[-1,1,-2,-3,0,-3,10],"kokuritsu":[44,50,7,13,7,38,49],"saitama":[21,24,-1,0,7,12,35],"todoroki":[21,19,-9,-3,3,-5,17],"ajinomoto":[19,9,3,4,0,13,12],"kashiwa":[3,2,-7,-3,0,3,13],"kashima":[11,6,-4,0,8,26,13],"toyota":[18,0,-14,-10,-6,1,12],"sanga":[6,-12,-3,1,-8,-2,20],"suita":[12,13,-8,1,-2,5,17],"sakura":[24,11,-13,-23,-2,37,14],"kobe":[16,1,3,-5,-3,12,23],"hiroshima":[-3,12,-4,11,-6,-1,10]}[renderer.venue]||[6,6,-3,0,0,2,14]
  const { kit, head, solids, floors, flags, glass, screens, layers = [] } = stadium
  const shading = createShading(stadium.shade), { uniforms } = shading, group = new THREE.Group()
  const add = (mesh, order = 0) => { mesh.frustumCulled = false; mesh.renderOrder = order; group.add(mesh); return mesh }
  const extra = {
    ...stadium.uniforms, uDetail:{value:turbulence()},
    uBanner: { value: 0 }, uBack: { value: 0 }, uSign: { value: 1 }, uWarm: { value: 0.6 }, uStripe: { value: 0 }, uCheck: { value: 0 }, uSkyGain: { value: 1 },
    uVideo: { value: new THREE.Vector4() }, uAway: { value: new THREE.Vector3() }, uTaken: { value: null }, uLines: { value: 1 }, uWords: { value: wordTexture() }, uBall: { value: false }
  }
  const { surface, layer } = createSurfaces(shading, { head, ...stadium.surface, venue:renderer.venue }, extra)
  // 近くの手すりを消すとき以外は、穴の開かない材質で描く。空と床は、手前の物に隠れない所だけを塗るように、最後に描く。
  const parts = solids.flatMap(g => chunks(g, floors, stadium.surface.split)), kinds = new Map(), paints = new Map()
  for (const p of parts) kinds.set(p.group, new Set([...kinds.get(p.group) ?? [], ...p.kinds]))
  for (const [group, set] of kinds) paints.set(group, surface(set))
  const pieces = parts.map(p => { const paint = paints.get(p.group), mesh = add(new THREE.Mesh(p.part, paint.near)); mesh.frustumCulled = true; return { mesh, paint, ...p } })
  const press = stadium.crowd?.press?.equipment
  const cameras = press && add(new THREE.Mesh(press, surface(kindsIn(press)).near))
  const waving = flags && add(new THREE.Mesh(flags, surface(kindsIn(flags)).near))
  for (const { geometry, paint, order, ...options } of layers) add(new THREE.Mesh(geometry, layer(paint, options)), order)
  if (glass) add(new THREE.Mesh(glass, surface(kindsIn(glass), stadium.surface.pane ?? '.3', { transparent: true, depthWrite: false }).near), 2)
  if (screens) add(new THREE.Mesh(screens, layer(screenFragment)), 390)   // すぐ後ろの箱の面とちらつかないように、後から描く
  add(createGround(shading, { head, ...stadium.ground }, extra), 400)
  add(createNets(shading,renderer.venue), 2)
  const ball = add(createBall(shading))
  add(createSky(shading, extra.uSkyGain,extra.uDetail), 1000)
  const [, glow] = createLamps(shading, stadium.lamps).map((mesh, i) => add(mesh, 3 + i))

  const last = new THREE.Vector3(NaN, 0, 0)
  let crowd
  // 観客と選手は、あとから足す。人の形ができるのを待つ間に、面・床・空の式を先に組み立て始められる（scene.js の ready）。足した後に、setLook と setEye を呼び直す。
  async function seatCrowd() {
    crowd = createCrowd({ kit, ...stadium.crowd }, shading, await figures, renderer, extra.uPrint)
    extra.uTaken.value = crowd.taken; extra.uLines.value = crowd.taken.image.height
    group.add(crowd.group)
    shading.settle()
    return crowd.passes
  }
  function setLook(look = {}) {
    const time = look.time ?? 'day', full = look.crowd ?? 0.6
    shading.setTime(time, look.sun, look.light)
    const [base,top,field,edge,atmos,seat,people]=balance, night=time==='night', mist=time==='cloudy'
    uniforms.uDeck.value.set(base+(mist?2:0),top,field*(night?.4:1),edge)
    uniforms.uBalance.value.set(atmos+(night?29:0),seat-(night?2:0),people*(night?.84:1),time==='evening'?1:0)
    const venue=renderer.venue, dark=time==='night'||time==='dusk', over=time==='cloudy',day=time==='day'
    const roofFill=({kokuritsu:1.19,saitama:1.085,todoroki:1.067,suita:1.068,hiroshima:1.028,toyota:.978,kobe:.952,sanga:.975})[venue]??1
    uniforms.uSky.value.multiplyScalar(roofFill)
    uniforms.uBounce.value.multiplyScalar(.94+1.38*(roofFill-1))
    if(time==='evening'&&venue==='kokuritsu'){
     uniforms.uCloud.value.set(.28,.29,.31,.23)
     uniforms.uTop.value.set(.028,.111,.274)
     uniforms.uFade.value.set(5.6,4.5,4.1,.15)
     uniforms.uLow.value.set(.54,.438,.178)
     uniforms.uGlow.value.set(.564,.345,.068)
    }
    if(time==='evening'&&venue==='suita'){
     uniforms.uTop.value.set(.030,.089,.221)
     uniforms.uFade.value.set(3.21,3.2,3.5,.29)
     uniforms.uGlow.value.set(.28,.167,.051)
    }
    if(day&&venue==='hiroshima'){
      uniforms.uCloud.value.w*=.38
      uniforms.uTop.value.set(.058,.165,.366)
      uniforms.uLow.value.set(.462,.501,.568)
    }
    const urban=venue==='kokuritsu'||venue==='saitama'||venue==='todoroki'
    if(urban&&day){
      uniforms.uFade.value.set(4.86,5.14,3.1,.072)
      uniforms.uLow.value.multiplyScalar(1.17)
    }
    if(urban&&time==='night'){
      uniforms.uTop.value.multiplyScalar(1.72)
      uniforms.uLow.value.multiplyScalar(1.81)
    }
    if(over&&venue==='sanga')uniforms.uCloud.value.multiplyScalar(.93)
    if(day)uniforms.uSunCol.value.multiplyScalar(({kokuritsu:1.145,suita:1.142,hiroshima:1.023,kobe:.965})[venue]??1)
    if(dark)uniforms.uFlood.value*=({kokuritsu:1.072,saitama:1.048,todoroki:1.045,suita:1.037})[venue]??1
    uniforms.uExpose.value = look.expose ?? 1
    uniforms.uStands.value = look.stands ?? 1   // 客席に届く照明の量。試合によって違う
    const open = full > 0.02
    ball.visible = extra.uBall.value = open && !look.play
    if (cameras) cameras.visible = ball.visible
    uniforms.uIndoor.value = look.inside ?? (open && ['day', 'cloudy'].includes(time) ? 1 : 0)
    if (!open && time === 'cloudy') uniforms.uFlood.value = 0
    if (look.cloud !== undefined) uniforms.uCloud.value.w = look.cloud
    extra.uBanner.value = look.banner ?? (full > 0.1 ? 1 : 0)
    extra.uBack.value = look.board ?? 0   // 看板の裏は、試合によって黒と白がある
    extra.uSign.value = look.signs ?? 1   // 客席の側を向いた看板。代表の試合では置かれていない
    if (waving) waving.visible = !!(look.flags ?? extra.uBanner.value)
    // 芝の色と縞は、季節と刈り方で変わる。
    extra.uWarm.value = look.turf ?? look.warm ?? 0.6
    extra.uStripe.value=(look.stripe??TIMES[time].stripe)
    if(time==='evening'){
      uniforms.uGlow.value.multiplyScalar(1.16)
      uniforms.uLow.value.multiply(new THREE.Vector3(1.065,1.004,.933))
    }
    if(venue==='hiroshima' && day)uniforms.uDeck.value.y-=9
    if(night&&venue==='todoroki')uniforms.uDeck.value.w-=10
    if(night&&venue==='nissan')uniforms.uDeck.value.w-=11
    if(venue==='nissan'&&day)extra.uStripe.value*=1.14
    if(venue==='sanga')extra.uStripe.value*=.734
    if(venue==='kokuritsu'){
     const d=uniforms.uDeck.value
     if(over){d.z+=15.;extra.uStripe.value*=.91}
     else if(day){d.z-=13.;extra.uStripe.value*=1.16}
     else if(time==='evening'){d.z-=33.;d.w-=11.}
     else if(time==='night')extra.uStripe.value*=.95
    }
    extra.uCheck.value = look.check ?? 0
    extra.uSkyGain.value = (look.sky ?? 1)*(day?urban?1.27:({nissan:.93,mitsuzawa:.89,hiroshima:.95,sanga:.91,kobe:.91,kashima:.79,suita:.96})[venue]??1.035:over?({hiroshima:1.51,kashima:1.68,suita:1.39,sanga:.96})[venue]??1.05:time==="evening"?({kokuritsu:.432,suita:.93,kobe:.8})[venue]??.982:time==="dusk"&&venue==="suita"?1.162:1.)   // 空だけの明るさ（写真と比べるときに使う）
    extra.uAway.value.fromArray(linear(look.away ?? kit.away))
    extra.uVideo.value.set(...linear(look.home ?? kit.home), open ? 1 : 0)
    stadium.look?.(look)
    crowd?.setLook(look)
    glow.visible = uniforms.uFlood.value > 0
    shading.settle()
    last.x = NaN
  }
  function setEye(eye, view) {
    const same = last.x === eye.x && last.y === eye.y && last.z === eye.z
    crowd.setEye(eye, view, same)
    for(const {mesh,lo,hi} of pieces){
      let show=true
      if(view)for(const p of view){
        const d=p.w+p.x*((p.x>0?hi:lo)[0]-eye.x)+p.y*((p.y>0?hi:lo)[1]-eye.y)+p.z*((p.z>0?hi:lo)[2]-eye.z)
        if(d<-.004){show=false;break}
      }
      mesh.visible=show
    }
    if (same) return
    last.copy(eye); uniforms.uEye.value.copy(eye)
    choosePaint(eye)
  }
  function choosePaint(eye) {
    for (const { mesh, paint, centre, radius, holed } of pieces) { const gap = Math.max(0, Math.hypot(centre[0] - eye.x, centre[1] - eye.y, centre[2] - eye.z) - radius); mesh.renderOrder = 1 + gap; mesh.material = holed || gap < 4 ? paint.near : paint.far }
  }
  return { group, setLook, setEye, choosePaint, seatCrowd, shading, render: occlusion(renderer,uniforms.uMoving) }
}
