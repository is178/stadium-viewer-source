import { portrait } from './portrait.js'
// 観客と椅子。席の並びをスタジアムから受け取って服の色を決め、目の近くは立体、遠くは立体から焼いた絵の板で描く。
import * as THREE from '../../vendor/three.used.min.js'
import { extrasHead } from './extras.js'
import { FACE } from './face.js'
import { fieldShadows } from './field-shadows.js'
import { players } from './people.js'
import { hash, random } from './random.js'
import { leanForCoat, seatFit, sit } from './seat-fit.js'

// 目からこの距離（m）までは近い立体、次までは中くらいの立体。その先は板。頭だけは、すぐ近く（CLOSE まで）を、さらに細かくする。
const CLOSE = 3, NEAR = 7, MID = 26, YAWS = 8, TILTS = [-24,4,30], TILE = [48,80]
export const DISTANCE_HEIGHT = 0.6, CHAIR_RADIUS = 1.12, HEAD_RADIUS = 0.58, MAX_SEAT_DIRECTION = 1.01
export const personRadius = pose => pose === 'sit' ? 1.3 : 1.75
// seat-fit.js の腰の移動と、靴を床に戻す移動を両方含む。人の向きは椅子から最大0.25ラジアン。
export function seatedReach(fit) {
  if (!fit) return 0
  const depth = fit.back === null ? 0 : Math.max(.006, fit.back + .429 * 1.04)
  const lift = Math.max(Math.abs(fit.seat - .4 * .93), Math.abs(fit.seat - .4 * 1.04))
  const lever = Math.max(.365 * 1.04, depth - .055)
  return Math.hypot((depth + .25 * lever) * MAX_SEAT_DIRECTION, lift)
}
const PLANE_EPSILON = 0.01, PAN_MARGIN = .044
function picker(list) {
  const sum = list.reduce((n, [, weight]) => n + weight, 0)
  return r => {
    r *= sum
    for (let i = 0; i < list.length; i++) if ((r -= list[i][1]) <= 0) return list[i][0]
    return list[0][0]
  }
}

// 服の色と割合。応援席と、そのほかの席。暑い時期は半袖で白が増え、寒い時期は黒や紺の上着が多い。先頭の色は、応援する側の色に置き換える。
const CLOTHES = {
  warm: { fan: [[0, 46], [0x14285e, 8], [0xb6b4b1, 9], [0x868789, 8], [0x15161a, 17], [0x4f555c, 8], [0x7fa4c6, 3], [0x8f1f26, 2]],
    plain: [[0, 11], [0x15161a, 29], [0xb6b4b1, 10], [0x8f8f90, 10], [0x1d2437, 16], [0x4b4f54, 13], [0x7d8184, 7], [0x7f725e, 4], [0x5f86ae, 3], [0x7f2024, 2], [0x2f3a29, 2]] },
  cold: { fan: [[0, 36], [0x14285e, 10], [0x17191d, 28], [0x2b2e34, 14], [0x63676c, 6], [0x8d9194, 3], [0x5d5142, 3]],
    plain: [[0, 6], [0x17191d, 34], [0x1c2233, 21], [0x33363c, 17], [0x55595e, 7], [0x5d5142, 6], [0x8d9194, 3], [0x5c1c20, 2], [0x2f3a29, 2]] }
}
const PANTS = [[0x1c1f27, 50], [0x2e3b54, 24], [0x6b6558, 12], [0x55595e, 9], [0xcfcabd, 5]]
const HAIR = [[0x100d0c, 60], [0x181311, 27], [0x261b16, 9], [0x3d2d22, 2], [0x5a5856, 1], [0x6b4f36, 1]]
const SKIN = [[0xc49b81, 40], [0xb5886c, 35], [0xcfa890, 25]]
// 座る人の形の割合。書いていない形は 10。帽子やフードをかぶった人は、写真では少ない。
const RARE = { 'large-cap-folded': 4, 'child-jersey': 4, 'hoodie-beanie-phone': 2, 'hood-folded': 1 }
// グラウンドの選手の、髪とはだの色
const PLAYER_HAIR = [[0x171210, 60], [0x2b1c14, 22], [0x4a3222, 9], [0x9a7a48, 5], [0x0c0a0a, 4]]
const PLAYER_SKIN = [[0xbc8f74, 34], [0xb08163, 30], [0xc69e86, 16], [0x946449, 12], [0x5f3e2c, 8]]
const GEAR = [[0x20242e, 40], [0x2f5fae, 20], [0xb9bab8, 14], [0x9b2a2c, 10], [0x7a7d80, 16]]

function instanceUpdates(data, source) {
  const input = new Uint32Array(source.buffer), output = new Uint32Array(data.array.buffer)
  const unitsPerWord = input.BYTES_PER_ELEMENT / data.array.BYTES_PER_ELEMENT
  const wordsPerInstance = data.stride / unitsPerWord
  let first = output.length, end = 0
  data.onUpload(() => { first = output.length; end = 0 })
  return {
    write(slot) {
      const offset = slot * wordsPerInstance
      for (let i = 0; i < wordsPerInstance; i++) {
        const index = offset + i, word = input[i]
        if (word === output[index]) continue
        output[index] = word
        if (index < first) first = index
        if (index >= end) end = index + 1
      }
    },
    upload() {
      if (first >= end) return
      data.clearUpdateRanges()
      data.addUpdateRange(first * unitsPerWord, (end - first) * unitsPerWord)
      data.needsUpdate = true
    }
  }
}

const attribute = (array, size, normalized = false) => new THREE.InstancedBufferAttribute(array, size, normalized)
const rgb = (out, i, hex) => { out[i] = hex >> 16; out[i + 1] = hex >> 8 & 255; out[i + 2] = hex & 255 }

// 服の背の番号と名前。番号は上に横10升（1升 64 × 96 画素）、名前は下に横4つ・縦2つ（1升 160 × 32 画素）。名前は、よくある名字。
function shirtTexture() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 640, height: 160 }), pen = canvas.getContext('2d', { willReadFrequently: true })
  pen.fillRect(0, 0, 640, 160); pen.fillStyle = '#fff'; pen.textAlign = 'center'; pen.textBaseline = 'middle'
  pen.font = 'bold 116px Arial, Helvetica, sans-serif'; for (let n = 0; n < 10; n++) pen.fillText(n, n * 64 + 32, 55, 56)
  pen.font = 'bold 31px Arial, Helvetica, sans-serif'; ['SATO', 'SUZUKI', 'TANAKA', 'ITO', 'YAMADA', 'KATO', 'YOSHIDA', 'MORI'].forEach((t, k) => pen.fillText(t, k % 4 * 160 + 80, 145 - Math.floor(k / 4) * 32, 150))
  const texture = new THREE.CanvasTexture(canvas); texture.anisotropy = 4
  return texture
}

export function createCrowd({ seats, chair, posts, kit, dyed: share, pitchside, press }, shading, figures, renderer, uPrint) {
  const group = new THREE.Group(), { uniforms } = shading, n = seats.length
  const kinds = { sit: { bare: [], long: [] }, stand: { bare: [], long: [] } }
  figures.people.forEach((p, i) => {
    if (p.name !== 'press-lean') kinds[p.pose][p.arms].push([i, RARE[p.name] ?? 10])
  })
  const standing = figures.people.map((p, i) => [i, { 'stand-hoodie-down': 52, 'stand-phone-down': 16, 'stand-clap-jersey': 20, 'stand-cheer-jersey': 2 }[p.name] ?? 0]).filter(k => k[1])
  const waiting = picker(standing.filter(([i]) => ['stand-hoodie-down', 'stand-phone-down'].includes(figures.people[i].name))), cheering = picker(standing)
  const seated = { bare: picker(kinds.sit.bare), long: picker(kinds.sit.long) }
  const trousers = picker(PANTS), hairColour = picker(HAIR), gearColour = picker(GEAR), skinColour = picker(SKIN), playerSkin = picker(PLAYER_SKIN), playerHair = picker(PLAYER_HAIR)
  const at = new Float32Array(n * 3), turn = new Float32Array(n * 4), top = new Uint8Array(n * 4), low = new Uint8Array(n * 4), hair = new Uint8Array(n * 4), gear = new Uint8Array(n * 4)
  // 人が座っている椅子の表。1つの列に 32 席ぶん、横に8列ずつ並べる。椅子の面（detail.js）が読んで、座られた椅子を暗くする。
  const lines = 1 + seats.reduce((m, s) => Math.max(m, s.line), 0), taken = new THREE.DataTexture(new Uint8Array(256 * Math.ceil(lines / 8) * 4), 256, Math.ceil(lines / 8)), cell = s => ((s.line >> 3) * 256 + (s.line % 8) * 32 + Math.min(s.place, 31)) * 4
  let away = null, now = {}, outfit
  const outfitKeys = new Set(['home', 'away', 'warm', 'stand']), defaultSides = ['home', 0.24]

  const jackets=picker(kinds.sit.long.filter(([i])=>['hood-folded', 'hoodie-back'].includes(figures.people[i].name)).map(([i])=>[i,figures.people[i].name==='hoodie-back'?9:1]))
  const mild=t=>t<.53?seated.bare(t/.53):jackets((t-.53)/.47)
  // A thin base layer under a supporter shirt is the same surface.
  // Keep palms, faces, and the pose. Update the far atlas on a real season change.
  let winter
  function layer(cold){
    if(cold===winter)return
    if(cold||winter)for(const i of [13,14])for(const g of figures.people[i].lods){
      const {position:a,info:u}=g.attributes
      for(let j=0;j<u.count;j++){
        const x=Math.abs(a.getX(j)), y=a.getY(j),z=a.getZ(j)
        if(cold){
          if(!u.getX(j)&&(i===13?x>.069&&z<1.249&&x-.61*(y-.27)-.49*(z-1.16)>.089:x>.20&&z<1.849))u.setX(j,2.30)
        }else if(Math.abs(u.getX(j)-2.30)<.001)u.setX(j,0)
      }
      u.needsUpdate=true
    }
    winter=cold
    if(uWeights.value){
      uWeights.value.dispose()
      const next=bake(0)
      uWeights.value=next.texture;next.done()
    }   // 初めての1回は、setEye で焼く
  }
  function dress(look) {
    layer((look.warm??.6)<=.5)
    // Before the attendance mask is rebuilt we can reuse its storage.
    // Seats are in attendance order. The preceding array index is not a neighbour.
    const rows=taken.image.data
    rows.fill(0)
    // Keep a running spatial index only while outfits are assigned. A
    // hash collision is harmless: test the three-dimensional distance.
    const links=new Uint32Array(65536+n)


    away = look.away ?? kit.away
    const mixed = look.sides ?? defaultSides   // どちらの側でもない席で、どちらの色の服がどれだけ混じるか
    const n0 = look.home ?? kit.shirts ?? kit.home, warm = look.warm ?? 0.6, dyed = ([[, own], ...rest], c, weight = own) => picker([[c, weight], ...rest])
    const [hot, cool] = ['warm', 'cold'].map(k => ({ home: dyed(CLOTHES[k].fan, n0, share), away: dyed(CLOTHES[k].fan, away, share), plain: dyed(CLOTHES[k].plain, n0) }))
    seats.forEach((s, i) => {
      const r = random(i * 13 + 5), bare = r() < warm && warm>.5, wear = bare ? hot : cool
      const team = s.team || mixed[0], fans = s.team ? s.fans : mixed[1]
      const fan = wear[fans === 1 || r() < fans ? team : 'plain']
      s.stand = s.upright || s.cheer && (look.stand ?? 1) > r() || r() < 0.018
      s.gone = !!s.parts && hash(s.row, i, 3) >= s.parts.reduce((share, part) => share * (look[part] ?? 1), 1)   // 区画ごとに人を減らす（写真と比べるときに使う）
      const arms = bare ? 'bare' : 'long', any = r()
      // 立っている人は、手を下ろした人が多く、手をたたく人と、両手を上げる人が混じる。

      const choice=warm<=.5?seated.long:bare?seated.bare:mild
      const slot=cell(s),left=s.place>0?rows[slot-4]-1:-1,right=s.place<31?rows[slot+4]-1:-1
      const px=s.p[0],py=s.p[1],pz=s.p[2]
      const key=Math.floor(px*.85)+Math.floor(py*.85)*256
      let mask=0,nearby=0
      for(let v=key-256;v<=key+256;v+=256)for(let u=v-1;u<=v+1;u++){
        for(let k=links[u&65535];k;k=links[65535+k]){
          const neighbor=seats[k-1],b=neighbor.p
          const d=(b[0]-px)**2+(b[1]-py)**2+(b[2]-pz)**2
          if(d<1.346){
            const bit=1<<neighbor.seated
            mask|=bit
            if(d<.984)nearby|=bit
          }
        }
      }
      links[65536+i]=links[key&65535]
      links[key&65535]=i+1
      let chosen=choice(any),penalty=6
      for(let t=0;t<9;t++){
        const a=t?(any+.38197*t)%1:any
        const k=t?(t>4&&!winter?seated.bare(a):choice(a)):chosen
        const cost=(k===left||k===right)?5:nearby&(1<<k)?2:mask&(1<<k)?1:0
        if(cost<penalty){chosen=k;penalty=cost}
        if(!cost)break
      }
      rows[slot]=chosen+1
      s.seated=chosen;
      s.kind=chosen
      if(s.stand){
        const l=s.place?rows[slot-3]-1:-1,v=s.place<31?rows[slot+5]-1:-1
        let k=s.cheer?cheering(any):waiting(any)
        if(k===16&&!winter)k=s.cheer||any<.83?13:12
        if(k===l||k===v){
          const prefer=any<.5?12:13,other=25-prefer
          k=prefer!==l&&prefer!==v?prefer:other!==l&&other!==v?other:winter?16:s.cheer?14:k
        }
        rows[slot+1]=k+1
        s.kind=k
      }

 s.trim = 0.08 + 0.3 * any * any
      const a = (r() - 0.5) * (s.stand ? 0.5 : 0.36), c = Math.cos(a), d = Math.sin(a), size = (0.93 + 0.11 * r()) * !s.gone, [x, y] = s.f
      const p = i * 3, j = i * 4
      at[p] = s.p[0] + (r() - 0.5) * 0.05
      at[p + 1] = s.p[1] + (r() - 0.5) * 0.05
      at[p + 2] = s.p[2]
      turn[j] = x * c - y * d; turn[j + 1] = x * d + y * c
      turn[j + 2] = size; turn[j + 3] = s.kind
      const shirt = fan(r()); s.club = shirt === n0 || shirt === away; rgb(top, j, shirt); rgb(low, j, trousers(r())); rgb(hair, j, hairColour(r())); rgb(gear, j, gearColour(r()))
      s.skin = skinColour(r()); top[j + 3] = r() * 255
      // 肌の色は、下の服と髪の4つ目の値に分けて持つ（明るさと赤み）。
      low[j + 3] = s.skin >> 16; hair[j + 3] = s.skin & 255; gear[j + 3] = s.skin >> 8 & 255
    })
    for (const a of far.data) a.needsUpdate = true
  }

  const head = `attribute vec3 at; attribute vec4 turn, top, low, hair, gear;
vec3 linear(vec3 c) { return pow(c, vec3(2.2)); }
vec3 body(float part) { vec3 skin = vec3(low.a, gear.a, hair.a);
  return linear(part < .5 ? skin : part < 1.5 ? hair.rgb : part < 2.5 ? top.rgb : part < 3.5 ? low.rgb : part < 4.5 ? vec3(.62) * (.4 + top.a) : part < 5.5 ? gear.rgb : part < 6.5 ? mix(top.rgb, gear.rgb, turn.w) : gear.rgb * .8); }
// 体の向き。front は正面、右は front から時計回り（ピッチ座標は左手系）。
vec3 facing(vec3 p) { vec2 fr = turn.xy; return vec3(vec2(-fr.y, fr.x) * p.x + fr * p.y, p.z); }`

  // 頭は、全員で1つの立体を使い回す。who は、形ごとの頭の位置と大きさ・向き（四元数）・女性か・額に落ちる陰。形の番号は、観客、選手の順。
  const all = [...figures.people, ...figures.players]
  const uWho = { value: all.flatMap(({ head: h }) => [new THREE.Vector4(...h.loc.slice(0,4)),new THREE.Vector4(...h.loc.slice(4,8)), new THREE.Vector4(h.female, h.cover, 0, 0)]) }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const spin = ([x, y, z, w], v) => cross([x, y, z], cross([x, y, z], v).map((e, i) => e + w * v[i])).map((e, i) => v[i] + 2 * e)
  const neckHead = `uniform vec4 uWho[${all.length * 3}]; vec3 spin(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }`

  // ---- 遠くの人: 立体を8方向×2つの高さから見た絵を、1枚に焼いて使う
  const types = figures.people.length, cols = YAWS * TILTS.length, width = cols * TILE[0], height = types * TILE[1]
  const views = new Float32Array(cols * 4)
  for (let t = 0; t < TILTS.length; t++) for (let k = 0; k < YAWS; k++) { const a = k * Math.PI * 2 / YAWS; views.set([Math.sin(a), Math.cos(a), TILTS[t] * Math.PI / 180, t * YAWS + k], (t * YAWS + k) * 4) }
  const uCut={value:new Float32Array([-0.11,0.64,0.885,1.611,-0.08,0.6,0.831,1.518,-0.1,0.62,0.853,1.546,-0.1,0.58,0.802,1.474,-0.11,0.66,0.905,1.659,-0.15,0.59,0.697,1.196,-0.1,0.63,0.854,1.569,-0.11,0.62,0.978,1.607,-0.12,0.62,0.872,1.554,-0.14,0.64,0.946,1.641,-0.08,0.58,0.777,1.47,-0.14,0.64,0.962,1.653,0.06,0.86,0.719,1.899,0.1,0.8,0.612,1.769,0,1,0.973,2.21,-0.09,0.62,0.867,1.56,0.1,0.85,0.794,1.879])}
  // 形ごとの違い（番号・頭かどうか・絵に入れる高さ）は、値で渡す。式に書き込むと、形の数だけ式を組み立てることになり、最初の表示が1秒以上遅れる。
  const stamp = (normal, i, body, onNeck) => {
    const g = new THREE.InstancedBufferGeometry()
    for (const key of ['position', 'normal', 'info']) g.setAttribute(key, body.attributes[key])
    g.setIndex(body.index)
    g.setAttribute('view', attribute(views, 4))
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uWho, uCut, uOne: { value: new THREE.Vector4(i, onNeck, 0, normal) } },
      vertexShader: `${neckHead}
uniform vec4 uCut[17];uniform vec4 uOne; attribute vec4 view; attribute vec2 info; varying vec3 vN; varying vec2 vI;
void main() { int k = int(uOne.x + .5) * 3; vec4 at = uWho[k], q0 = uWho[k + 1]; bool head = uOne.y > .5; vN = head ? spin(q0, normal) : normal; vI = info; float e = view.z; vec3 d = vec3(view.xy * cos(e), sin(e)), right = vec3(-view.y, view.x, 0.), up = cross(d, right); vec4 unitBox=uCut[int(uOne.x+.5)]; vec3 p = (head ? at.xyz + spin(q0, position * at.w) : position) - vec3(0.,unitBox.xy);
  vec2 q = vec2(dot(p,right),dot(p,up))*2./unitBox.zw; gl_Position = vec4((view.w + .5 + q.x * .5) / ${cols}. * 2. - 1., (uOne.x + .5 + q.y * .5) / ${types}. * 2. - 1., -dot(p, d) * .3, 1.); }`,
      fragmentShader: `uniform vec4 uOne; varying vec3 vN; varying vec2 vI; void main() { float p = vI.x;
  gl_FragColor = uOne.w > .5 ? vec4(normalize(vN) * .5 + .5, vI.y) : vec4(p > 1.5 && p < 2.5 ? 1. : p > 5.5 && p < 6.5 ? .6 : 0., p < .5 ? 1. : 0., p > .5 && p < 1.5 ? 1. : p > 4.5 && p < 5.5 ? .8 : 0., 1.); }` }))
    m.frustumCulled = false
    return m
  }
  const bake = normal => {
    const target = new THREE.WebGLRenderTarget(width, height, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, samples: 4, resolveDepthBuffer: false })
    const scene = new THREE.Scene()
    figures.people.forEach((p, i) => [p.lods.at(-1), figures.heads.at(-1)].forEach((body, onNeck) => scene.add(stamp(normal, i, body, onNeck))))
    const before = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha()
    renderer.setRenderTarget(target); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, new THREE.Camera()); renderer.setRenderTarget(null); renderer.setClearColor(before, alpha)
    const texture = target.textures.pop()
    target.dispose()
    return { texture, done() { scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose() }) } }
  }
  const uWeights = {}, uNormals = {}, first = stamp(0, 0, figures.people[0].lods.at(-1), 0)
  function bakeDistantCrowd() {
    const weights = bake(0), normals = bake(1)
    uWeights.value = weights.texture; uNormals.value = normals.texture
    weights.done(); normals.done(); first.material.dispose()   // 2枚とも焼いてから片づける。先に片づけると、同じ式をもう1度組み立てる
  }
  renderer.domElement?.addEventListener('webglcontextrestored', bakeDistantCrowd)

  const quad = new THREE.InstancedBufferGeometry(), far = { data: [] }
  quad.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3))
  quad.setIndex([0, 1, 2, 0, 2, 3])
  for (const [name, array, size, norm] of [['at', at, 3], ['turn', turn, 4], ['top', top, 4, true], ['low', low, 4, true], ['hair', hair, 4, true], ['gear', gear, 4, true]]) { const a = attribute(array, size, norm); quad.setAttribute(name, a); far.data.push(a) }
  const span = "uniform vec4 uCut[17];"
  const boards = new THREE.Mesh(quad, shading.material({ lit: true, alphaToCoverage: true, extra: { uWeights, uNormals,uCut },
    vertexHead: `${head}\n${span}
varying vec2 vUv; varying float vH, vShade; varying vec3 vTop, vSkin, vHair, vLow, vUp, vFront, vBack, vSun; varying vec3 vDir;
vec3 soften(vec3 c, float dull, float flat2) {
  // 赤や黄のシャツは、光の当たる面で灰色を足しすぎると白く抜ける。
  float red = smoothstep(2., 5., c.r / max(max(c.g, c.b), .01));
  float yellow = smoothstep(.22, .42, min(c.r, c.g)) * (1. - smoothstep(.03, .12, c.b));
  dull = mix(mix(dull, .8, red), .95, yellow);
  flat2 *= 1. - .7 * max(red, yellow);
  return mix(mix(vec3(dot(c, vec3(.3, .59, .11))), c, dull), vec3(.135, .12, .135), flat2);
}
vec3 crowdLight(vec3 p, vec3 n) { vec2 k = crowdAmbient(p, n); return farCrowd(p) * (uSky * k.x + uBounce * k.y + (uFlood > 0. ? vec3(.97, 1., .9) * uFlood * floodlight(p, n) + behind(p, n) : vec3(0.)) + indoor(p, n)); }`,
    vertexMain: `vec3 to = uEye - at - vec3(0., 0., .6); float r = length(to); if (r < uNear) { gl_Position = vec4(0., 0., 2., 1.); return; }
vec2 f = turn.xy, side = vec2(-f.y, f.x); float a = atan(dot(to.xy, side), dot(to.xy, f)), e = asin(to.z / r);
float yaw = mod(floor(a * ${(YAWS / 2 / Math.PI).toFixed(6)} + .5) + ${YAWS}., ${YAWS}.), tilt=step(-0.174533,e)+step(0.296706,e);vec4 unitBox=uCut[int(turn.w+.5)]*turn.z;
vec3 d = to / r, right = normalize(vec3(-d.y, d.x, 0.)), up = cross(right, d); if (up.z < 0.) up = -up; right = vec3(side * -dot(d.xy, f) + f * dot(d.xy, side), 0.); right /= max(length(right), 1e-4);
gl_Position = place(at + vec3(f*unitBox.x,unitBox.y)+right*position.x*unitBox.z+up*position.y*unitBox.w);
vUv = vec2((yaw + tilt * ${YAWS}. + position.x + .5) / ${cols}., (turn.w + position.y + .5) / ${types}.);

vec2 extent=vec2(projectionMatrix[0][0],projectionMatrix[1][1])+abs(projectionMatrix[2].xy)+1.;
if(any(greaterThan(abs(gl_Position.xy)-gl_Position.w,2.57*extent)))return;
vH = position.y + .5; vShade = .72 + .28 * fract(top.a * 37.);
float away2 = smoothstep(60., 170., r), dull = mix(.8, .4, away2), flat2 = .3 * away2;
vTop = soften(body(2.), dull, flat2) * mix(1., .9, away2); vSkin = soften(body(0.), dull * 1.1, 0.); vHair = body(1.) * .7; vLow = soften(body(3.), dull, flat2);
vec3 c = at + vec3(0., 0., 1.); vec3 ff = vec3(f, 0.), tint = uFlood > .5 ? vec3(.93, .84, .95) : uSunCol.r > 0. ? vec3(1.05, 1.15, 1.35) : uFlood > .15 ? vec3(1.) : vec3(1.25, 1.3, 1.5); vUp = crowdLight(c, vec3(0., 0., 1.)) * tint; vFront = crowdLight(c, ff) * tint; vBack = crowdLight(c, -ff) * tint; vSun=uSunCol.r>0.?uSunCol*sunlit(c):vec3(0.); vDir = vec3(dot(uSun.xy, side), dot(uSun.xy, f), uSun.z);`,
    fragmentHead: 'uniform sampler2D uWeights, uNormals; varying vec2 vUv; varying float vH, vShade; varying vec3 vTop, vSkin, vHair, vLow, vUp, vFront, vBack, vSun, vDir;',
    fragmentMain: `vec4 w = texture2D(uWeights, vUv, -.35); if (w.a < .16) discard; vec4 m = texture2D(uNormals, vUv, -.35) / w.a; vec3 n = normalize(m.xyz * 2. - 1.);
vec3 c = (vTop * w.r + vSkin * w.g * .65 + vHair * w.b + vLow * max(0., w.a - w.r - w.g - w.b)) / w.a * mix(.4, 1., smoothstep(.1, .55, vH)) * vShade;
vec3 e = vUp * max(n.z, 0.) + vFront * max(n.y, 0.) + vBack * max(-n.y, 0.) + (vFront + vBack) * .4 * abs(n.x); e = e * mix(.45, 1., m.a) + vSun * max(dot(n, vDir), 0.);
vec3 shirt = c * e;
shirt /= 1. + max(max(max(shirt.r, shirt.g), shirt.b) - .36, 0.) * .47;
gl_FragColor = vec4(balanceLight(grade(shirt,vP),uBalance.z), clamp((w.a - .5) * 1.7 + .5, 0., 1.));` }))
  boards.frustumCulled = false
  group.add(boards)

  // ---- 近くの人と椅子: 立体を、席ごとに向きと色を変えて並べる
  // pose は、首の向き・体の傾き・頭の中心の前後の位置・首の高さ。mark は背番号（0 は無地）。頭では、形の番号。
  const bend = `attribute vec2 info; attribute vec4 pose; attribute float mark;
void bend(inout vec3 p, inout vec3 q) { vec2 h = p.xy - vec2(0., pose.z); float k = pose.x * smoothstep(pose.w - .09, pose.w + .02, p.z) * smoothstep(.36, .2, length(h)), c = cos(k), s = sin(k), rise = max(p.z - .45, 0.);
  if(pose.w>.001 && p.z>pose.w-.046){
   float free=1.-smoothstep(.158,.236,length(h));
   float seed=top.a*255.;
   float nod=free*smoothstep(-.046,.033,p.z-pose.w);
   float pitch=(fract(seed*.3451)-.34)*.264;
   float roll=(fract(seed*.7729)-.5)*.248;
   vec2 turn2=vec2(-pitch,roll)*nod;
   vec2 cp=cos(turn2),sp=sin(turn2);
   mat2 nodding=mat2(cp.x,sp.x,-sp.x,cp.x),tilting=mat2(cp.y,sp.y,-sp.y,cp.y);
   vec3 t=vec3(h,p.z-pose.w);
   t.yz=nodding*t.yz;t.xz=tilting*t.xz;
   q.yz=nodding*q.yz;q.xz=tilting*q.xz;
   h=t.xy;p.z=t.z+pose.w;
  }
  p.xy = vec2(0., pose.z) + mat2(c, s, -s, c) * h; q.xy = mat2(c, s, -s, c) * q.xy; if (pose.w > 0.) { p.y += pose.y * rise; p.x += (fract(top.a * 57.3) - .5) * .2 * rise; } }`
  // なめらかにつないだ面の向きは、輪郭や布の折り目の近くで向こうを向くことがあるので、視線に直角まで戻す。人は、表の面だけを描く（side: 0）。裏まで描くと、重なった布の裏側が、破れのように突き出て見える。
  const ahead = 'vec3 ahead(vec3 n, vec3 v) { return normalize(n - v * min(dot(n, v), 0.)); }'
  // 椅子は裏の面も描くので、先に、面そのものの向きと比べて裏返す（縁に、明るい破片を出さない）。
  const toward = ahead + ' vec3 toward(vec3 n, vec3 v) { vec3 g = cross(dFdx(vP), dFdy(vP)); return ahead(dot(n, g) * dot(g, v) < 0. ? -n : n, v); }'
  const lit = skin => `c *= nearCrowd(vP);
vec3 grass = bowl(vP.xy) < -3. ? uBounce * (1. - max(0., dot(n.xy, inward(vP.xy + .01)))) * (1. - .5 * max(n.z, 0.)) : vec3(0.), seen = light(c, vP, n, mix(.3, 1., a)) + c * (behind(vP, n) + grass) * mix(.4, 1., a);
seen *= mix(vec3(1.), vec3(.962,.907,.895+.093*min(seen.r,1.))/(1.+.66*seen.r), ${skin});
float fresnel = 1. - clamp(dot(n, normalize(uEye - vP)), 0., 1.);
vec3 hemilight = mix(vec3(.4, .42, .46), vec3(.62, .72, .88), clamp(n.z * .7 + .4, 0., 1.));
float soft = mix(.4, 1., a) * nearCrowd(vP);
seen += (.003 + .014 * fresnel * fresnel) * hemilight * soft * (.62 + max(0., n.z)) * mix(1., .52, ${skin});
seen /= 1. + max(seen - .58, vec3(0.)) * mix(.43, .1, ${skin});
gl_FragColor = vec4(balanceLight(grade(seen,vP),uBalance.z*mix(.21,.99,smoothstep(3.,15.,distance(vP,uEye)))), 1.);`
  // 頭。あご・鼻・顔の長さを、人ごとに少し変える。変えるのは顔の前だけで、髪に触れる所は動かさない。首の切れ端は、女性では細くする。
  const heads = shading.material({ side: 0, vertexHead: `${head}\n${bend}\n${neckHead}\nvarying vec3 vN, vF, vC, vH; varying vec4 vS; varying float vA;`,
    vertexMain: `int k = int(mark + .5) * 3; vec4 at0 = uWho[k], q0 = uWho[k + 1], who = uWho[k + 2]; vec3 h = position; float seed = top.a * 255., front = smoothstep(.0, .06, h.y), low = smoothstep(.062, .0, h.z);
h.x *= 1. + ((fract(seed * .137) - .5) * .1 - .045 - who.x * .045) * low * smoothstep(-.05, -.02, h.z); h.z -= (fract(seed * .731) - .4) * .009 * low * front; h.y += (fract(seed * .377) - .5) * .006 * exp(-dot((h - vec3(0., .1, .052)) / vec3(.014, .03, .02), (h - vec3(0., .1, .052)) / vec3(.014, .03, .02))) - who.x * .003 * low * front;
h.xy = mix(h.xy, vec2(0., -.017) + (h.xy - vec2(0., -.017)) * .86, who.x * smoothstep(.0, -.035, h.z) * smoothstep(.06, .03, h.y));
vec3 p = at0.xyz + spin(q0, h * at0.w), q = spin(q0, normal); bend(p, q); vN = facing(q); vF = position; vC = body(0.); vH = body(1.); vA = info.y; vS = vec4(fract(seed * .618), 1. - who.x, who.y, seed); gl_Position = place(at + facing(p * turn.z));`,
    fragmentHead: `varying vec3 vN, vF, vC, vH; varying vec4 vS; varying float vA;\n${ahead}\n${FACE}`, extra: { uWho },
    fragmentMain: `vec3 n = ahead(normalize(vN), normalize(uEye - vP)); vec3 c = vC; float a = vA; face(vF, vH, vS.x, vS.y, c, a); if (vS.z > .5) a *= mix(1., .5, smoothstep(.055, .105, vF.z)); // 帽子のつばとフードの陰
${lit('1.')}` })
  // 袖の色を渡されたら（kit.sleeves）、ホームの色の服の、肩から先を塗り分ける。
  const shade3 = hex => `vec3(${[16, 8, 0].map(k => ((hex >> k & 255) / 255) ** 2.2).map(v => v.toFixed(5))})`, mine = hex => `distance(vC, ${shade3(hex)}) < .004`
  const sleeves = kit.sleeves === undefined ? '' : `if (${mine(kit.home)} || ${mine(kit.shirts ?? kit.home)}) c = mix(c, ${shade3(kit.sleeves)}, smoothstep(.158, .172, abs(vL.x)));`
  const solid = shading.material({ side: 0, vertexHead: `${head}\n${bend}\nattribute vec2 feet; attribute vec2 weave; varying vec2 vWeave; varying vec3 vN, vC, vL; varying vec4 vS; varying float vA, vK;`,
    vertexMain: `vec3 p = position, q = normal;
if (info.x==1. && dot(weave,weave)>.000001 && pose.w>.4 && p.z>pose.w+.073) {
 float s=top.a*255.,t=p.z-pose.w;
 float fore=smoothstep(.045,.084,p.y-pose.z)*(1.-smoothstep(.038,.078,abs(p.x)));
 float w=fore*smoothstep(.073,.110,t)*(1.-smoothstep(.158,.225,t));
 float part=fract(s*.121)-.5,drop=smoothstep(.29,.94,fract(s*.835));
 float h=.017*drop*smoothstep(-.053,.049,sign(part)*p.x+.024);
 p.z-=w*h;
 p.y+=w*h*.40;
 p.x+=part*min(1.,w+fore*smoothstep(.164,.245,t))*.012;
 p.z+=smoothstep(.124,.222,t)*(.008*fract(.338*s));
}
bend(p, q); vN = facing(q); vC = body(info.x); vA = info.y; vWeave=weave; vK = info.x; vL = vec3(position.x, position.y - pose.z, position.z); vS = vec4(mark, top.a * 255., info.x==1.?body(0.).r:normal.y, pose.w);
// 腰を座面に合わせてから、すねの傾きを変え、靴底を元の床に戻す。
p *= turn.z; p.yz -= feet * (1. - smoothstep(.09, .4, position.z)); gl_Position = place(at + facing(p));`,
    fragmentHead: `
vec3 tailoring(vec3 c,float k,float id,float player){
 if(k>2.01 && k<2.5){
  float dark=1.-smoothstep(.24,.48,dot(c,vec3(.30,.59,.11)));
  vec3 piping=mix(c*.31,mix(c,vec3(.88,.84,.79),.77),dark);
  c=mix(c,piping,smoothstep(.1,.34,k-2.)*(.34+player*.49));
 }
 if(k>3.5 && k<4.5){
  float d=k-4.,t=fract(id*.326);
  vec3 shoeBase=t<.29?vec3(.052,.061,.082):t<.60?vec3(.47,.448,.422):t<.74?vec3(.09,.118,.16):t<.89?vec3(.21,.17,.153):vec3(.70,.676,.64);
  c=mix(shoeBase,c,player);
  c*=1.-.31*smoothstep(.04,.09,d);
  vec3 gum=t<.27?vec3(.48,.446,.38):vec3(.79,.777,.75);
  c=mix(c,mix(gum,c*.61,.70*player),smoothstep(.19,.278,d));
  c=mix(c,t<.27?vec3(.14,.142,.15):vec3(.84,.81,.78),smoothstep(.33,.35,d));
 }
 return c;
}
// Prop coordinates share the cloth attribute. The separated U ranges
// correspond to a tapered drink cup, a phone and a keeper's glove.
vec3 accessory(vec3 c,vec2 uv){
 float x=uv.x,y=uv.y;
 float w=max(fwidth(y),.0005);
 if(x<-.16){
   float lip=smoothstep(.047-w,.051+w,y);
   float base=1.-smoothstep(-.055-w,-.052+w,y);
   c*=.92+.1*smoothstep(-.04,.038,y)+.032*cos((x+.28)*513.);
   c=mix(c,vec3(.768,.793,.796),.84*lip+.63*base);
   c*=1.-.36*smoothstep(.056,.059,y);
 }else if(x>.53){
   float t=x-.72;
   float band=y+.011*cos(43.*t)-.38*abs(t);
   float pad=1.-smoothstep(.006-w,.009+w,abs(abs(t)-.024));
   c=mix(vec3(.787,.828,.813),vec3(.113,.354,.387),.68*pad*(1.-smoothstep(-.03,.059,y)));
   float tabs=1.-smoothstep(.002-w,.003+w,abs(band+.014));
   c=mix(c,vec3(.05,.086,.127),.71*tabs);
   c=mix(c,mix(vec3(.028,.05,.079),vec3(.185,.529,.46),smoothstep(.013,.02,abs(band+.071))),1.-smoothstep(-.062-w,-.058+w,band));
   c*=.82+.18*smoothstep(.001,.006,abs(y-.048+.12*t));
 }else if(x>.1){
   float t=x-.26,r=max(abs(t)-.032,abs(y)-.071);
   vec2 o=vec2(t-.018,y-.052);
   float cover=length(max(abs(o)-vec2(.007,.009),0.));
   c=vec3(.021,.026,.034)*(.94+.34*y);
   c=mix(c,vec3(.096,.111,.133),smoothstep(-.002-w,.003+w,r));
   c=mix(c,vec3(.063,.072,.09),1.-smoothstep(.004-w,.005+w,cover));
   float radius=length(vec2(o.x-.003,abs(o.y)-.0063));
   c=mix(c,vec3(.193,.208,.242),1.-smoothstep(.0041-w,.0055+w,radius));
   c=mix(c,vec3(.005,.012,.025),1.-smoothstep(.0033-w,.004+w,radius));
   c+=vec3(.59,.53,.42)*(1.-smoothstep(.0012-w,.0025+w,length(o+vec2(.006,0.))));
 }
 return c;
}
// Direction of the lay changes with the pose. Height is in metres below
// the base of the skull. Each ridge has a hollow on the compressed side.
float pleat(float distance,float r){
 float x=distance/r;
 return .60*exp(-x*x)-exp(-1.35*(x-1.22)*(x-1.22));
}
vec3 textile(vec3 c,vec3 p,vec2 weave,float seed,float k,float longSleeve){
 if(k>6.5)return accessory(c,weave);
 if(k<1.999||k>2.01)return c;
 float x=p.x,h=p.z,ax=abs(x);
 float form=fract(seed*.1167);
 float sign2=sign(x),side=sign2*(form-.5);
 float span=smoothstep(.058,.116,h)*(1.-smoothstep(.466,.576,h));
 float front=smoothstep(.008,.076,p.y),upper=1.-smoothstep(.133,.196,ax);
 float run=span*front*upper;
 float fw=max(fwidth(h),fwidth(x));
 if(fw>.022)return c;
 float relax=clamp(abs(weave.y)*15.,0.,1.);
 float fall=h-.236-.064*ax+.025*sin(12.*x+side*3.+7.*form)+.18*weave.y;
 float flare=h-.241-(.134-ax)*.514+.033*side+.016*sin(7.*form+30.*x);
 float pull=ax-.123+(.33+side*.21)*(h-.159)+.009*sin(20.*h+6.*form);
 float bias=.016*sin(5.*form+1.)+.012*sin(4.*form+x*16.);
 float lap=h-.36-(.18+.182*side)*x-bias+.012*sin(24.*x+form)+.20*weave.y;
 float w=.0105+fw*.41;
 float arc=(.127*pleat(fall,w)+.093*pleat(fall-.036-.14*x,1.26*w))*(.36+.64*smoothstep(.034,.119,ax));
 float armpit=(.21*pleat(flare,w*.79)+.156*pleat(flare+.031+.026*side,.86*w))*smoothstep(.028,.116,ax);
 float tuck=(.216*pleat(pull,w)+.102*pleat(pull+.041+.13*(h-.22),1.23*w))*smoothstep(.121,.2,h)*(1.-smoothstep(.244,.398,h));
 float stress=(.23*pleat(lap,w*1.26)+.15*pleat(lap+.051-.23*ax,1.35*w)+.141*pleat(lap-.042+.22*x,1.14*w));
 float dart=ax-.110+.115*side+.021*sin(6.*h+4.*form)+(.36*form-.154)*(h-.23);
 float hang=.138*pleat(dart,w*1.46)*smoothstep(.156,.258,h);
 float crease=run*(hang+(.41+.186*form)*arc+.79*armpit+.74*tuck+(.35+.19*relax)*stress);
 // A looser fold at the crook of the elbow. Sleeves have their own chart.
 if(longSleeve>.5){
   float u=.58*p.y+.49*p.x+.11*weave.x;
   float elbow=pleat(h-.341+.49*u+.02*side,w*1.28)+.74*pleat(h-.294+.64*u+.014*side,w*1.19);
   crease+=.112*elbow*smoothstep(.149,.199,ax);
 }
 return c*(1.+clamp(crease,-.48,.37)*(1.-smoothstep(.006,.022,fw)));
}

float strandRand(float x){return fract(53.59*fract(x*.07113)*fract(x*.06519+1.67));}
float hairLock(float u,float freq,float w){
 float x=u*freq,j=floor(x);
 return (mix(strandRand(j),strandRand(j+1.),smoothstep(.0,1.,fract(x)))-.5)*(1.-smoothstep(.23,.96,w*freq));
}
vec3 combed(vec3 c,vec2 axis,float seed,float skin){
 float a=atan(axis.x,axis.y),r=length(axis),age=fract(fract(seed*.618)*33.87);
 float s=fract(seed*.301),t=fract(seed*.491);
 float u=a*.15915494+.0068*sin(3.*a-3.9*r)+.0031*sin(5.*a+4.*r)+.0019*sin(2.*a+10.*r)+s;
 float fw=max(fwidth(u),.00007);
 float group=hairLock(u,27.,fw),v=u+.0028*group;
 float lock=hairLock(v,123.,fw),fiber=hairLock(v,419.,fw);
 float wave=.021*lock+.037*group+.012*sin(11.*a+seed);
 float q=r+.049*sin(4.*a)+wave;
 float gloss=smoothstep(.113,.348,q)*(1.-smoothstep(.334,.519,q));
 float around=smoothstep(.37,.946,1.-cos(a));
 float clipped=around*smoothstep(.535,.818,r+wave);
 float fine=fiber+.38*lock;
 float mask=smoothstep(.71,.97,age)*(.102+.41*smoothstep(.398,.69,r))*(.78+.65*lock+.55*group+.41*fiber);
 float chestnut=smoothstep(.767,.95,t);
 c+=vec3(.022,.009,.004)*chestnut;
 c=mix(c,vec3(.154,.146,.139),mask);
 float sheen=smoothstep(-.4,.2,group+lock+.4*fiber)*(.25+.75*gloss);
 c=(c*.936+vec3(.0065,.0048,.0044))*(.96+.478*group+.611*lock+.75*fiber);
 c+=vec3(.044,.039,.035)*gloss*(.172+.47*sheen+.29*fine);
 float fringe=(1.-smoothstep(.57,1.19,abs(a)))*smoothstep(.549,.623,r+.018*fine+.012*group);
 float skinMix=clipped*(.21+.126*fine+.06*group+.31*clipped)+fringe*(.057+.13*lock+.109*group);
 return mix(c,skin*vec3(.947,.636,.506),max(0.,skinMix));
}

float stripeEdge(float t){float e=clamp(fwidth(t),.003,.48);return 1.-smoothstep(.25-e*.6,.25+e*.6,abs(fract(t+.25)-.5));}
varying vec3 vN, vC, vL; varying vec2 vWeave; varying vec4 vS; varying float vA, vK;\n${ahead}
// 服の背の番号と名前（shirtTexture の絵）。p は升の中の位置（左下が 0、右上が 1）、cell は絵の中の升の左下と大きさ、size は升の大きさ（m）。
uniform sampler2D uShirt;
float shirt(vec2 p, vec4 cell, vec2 size, vec2 dx, vec2 dy) { return min(p.x, p.y) < 0. || max(p.x, p.y) > 1. ? 0. : textureGrad(uShirt, cell.xy + p * cell.zw, dx / size * cell.zw, dy / size * cell.zw).r; }`, extra: { uShirt: { value: shirtTexture() } },
    fragmentMain: `vec3 n = ahead(normalize(vN), normalize(uEye - vP)), c = vC; float a = vA, far = distance(vP, uEye), seed = vS.y, neck = vS.w; vec2 dx = dFdx(vL.xz), dy = dFdy(vL.xz);
if(abs(vK-1.)<.0001) { // 髪。上からの光を受ける所に、毛の流れに沿った筋のつやが出る
  if(vWeave.x!=0. || vWeave.y!=0.)c=combed(c,vWeave,seed,vS.z);else {float turn2 = atan(vL.x, vL.y), lock = noise(vec2(turn2 * 7. + seed, vL.z * 5.)) * .6 + noise(vec2(turn2 * 24., vL.z * 9. + seed)) * .4, top2 = pow(max(dot(n, normalize(vec3(inward(vP.xy) * .3, 1.))), 0.), 3.);
  c *= .45 + .5 * lock + .75 * top2 * smoothstep(.25, .75, lock); c += vec3(.031, .029, .026) * top2 * smoothstep(.47, .8, lock);
  float sheen = noise(vec2(turn2 * 49. + seed, vL.z * 15.)) * .6 + .4 * lock;
  c += vec3(.015, .012, .011) * smoothstep(.23, .9, sheen) * (1. - smoothstep(2., 8., far)); }
} else if (vK > 6.5 && neck == 0. && vS.x > 0.) { // キーパーのグローブ
  c = mix(vec3(.74, .79, .76), vec3(.028, .039, .048), smoothstep(.36, .57, abs(vL.x)) * .6);
  c += vec3(.06, .015, .003) * (1. - abs(vS.z));
}
else if (vK > 3.5 && vK < 4.5 && neck == 0. && vS.x > 0.) {
  float colour = fract(seed * .713);
  vec3 upper = colour < .33 ? vec3(.031, .044, .064) : colour < .61 ? vec3(.76, .78, .74)
    : colour < .76 ? vec3(.80, .10, .038) : colour < .9 ? vec3(.036, .20, .55) : vec3(.45, .63, .02);
  c = mix(upper, vec3(.029, .033, .05), 1. - smoothstep(-.69, -.35, n.z));
  c *= .84 + .16 * smoothstep(-.3, .7, n.z);
}
else if (vK > 1.5 && vK < 3.5) { // 服。しわと、背番号と、無地でない服の柄
  if (far < 14.) { vec2 w = vec2(vL.x * 8. + seed, vL.z * 4.5 + vL.x * 2.5); float f0 = noise(w) + .5 * noise(w * 2.3 + 5.), fx = noise(w + vec2(.3, 0.)) + .5 * noise((w + vec2(.3, 0.)) * 2.3 + 5.), fz = noise(w + vec2(0., .3)) + .5 * noise((w + vec2(0., .3)) * 2.3 + 5.);
    n = normalize(n + (normalize(cross(n, vec3(0., 0., 1.)) + 1e-4) * (f0 - fx) + vec3(0., 0., 1.) * (f0 - fz)) * .9 * smoothstep(14., 7., far)); a *= .8 + .27 * f0;
    vec2 cloth = vec2(vL.x + .36 * vL.y, vL.z - .28 * vL.x);
    vec2 fold = cloth * vec2(25., 40.) + 2.3 * f0;
    float crease = noise(fold) - .5;
    float stitch = (noise(cloth * vec2(250., 380.) + f0 * 4.) - .5) * (1. - smoothstep(.001, .004, max(length(dx), length(dy))));
    c *= 1. + (.20 * crease + .24 * stitch) * (1. - smoothstep(3., 10., far));
    c += (.006 + .004 * crease) * (.5 + .5 * n.z);
    if (neck > .5) {
      vec2 collar = vec2(vL.x, vL.y) / vec2(.118, .125);
      float underneath = 1. - smoothstep(.06, .26, abs(vL.z - neck));
      a *= 1. - .31 * exp(-dot(collar, collar)) * underneath;
    }
  }
  if (vK < 2.5) { ${sleeves} vec2 clothST=vL.xz+vWeave; clothST.y+=.0024*sin(25.*vL.x+4.*vL.z+seed)+.004*vS.z;float kind2 = fract(seed * .37), low2 = neck > 0. ? neck - 1.12 : .32; float light2 = dot(c, vec3(.3, .59, .11)) > .22 ? .12 : 1.;
    if (vS.x > .5) { vec2 q = vec2(vL.x, vL.z - .83 - low2); int num = int(vS.x + .5); if (vS.z < -.25) { float two = step(9.5, float(num)), left = step(q.x, 0.) * two, n1 = left > .5 ? float(num / 10) : float(num - num / 10 * 10); vec2 size = vec2(.13, .23), p1 = (q + vec2(.065 + two * (left - .5) * .13, .115)) / size;
        float ink = shirt(p1, vec4(n1 * .1, .4, .1, .6), size, dx, dy), who = floor(fract(seed * .618) * 8.); size = vec2(.26, .05);
        ink = max(ink, shirt(vec2(vL.x, vL.z - low2 - .957) / size + vec2(.5, 0.), vec4(mod(who, 4.) * .25, floor(who * .25) * .2, .25, .2), size, dx, dy)); c = mix(c, vec3(.62) * light2 + vec3(.02, .03, .1) * (1. - light2), ink); }
      else if (vS.z > .4) { float two = step(9.5, float(num)), x = .07 - vL.x, left = step(x, 0.) * two; vec2 size = vec2(.052, .092); c = mix(c, vec3(.62) * light2 + vec3(.02, .03, .1) * (1. - light2), shirt(vec2(x + .026 + two * (left - .5) * .052, vL.z - .9 - low2) / size, vec4((left > .5 ? float(num / 10) : float(num - num / 10 * 10)) * .1, .4, .1, .6), size, dx, dy)); } }
    else if (kind2 < .1) c = mix(c, c * .3 + vec3(.16), stripeEdge(clothST.y*9.+.5)); else if (kind2 < .2) c *= mix(1., .38, step(.86 + low2, clothST.y)); else if (kind2 < .27) c *= mix(1.5, .7, stripeEdge(clothST.x*7.+.5) * .5 + stripeEdge(clothST.y*7.+.5) * .5); } }
if(far<16. && vK>6.5)c=accessory(c,vWeave);if(far<7. && neck>.5 || neck==0. && vS.x>0.){c=tailoring(c,vK,seed,1.-step(.5,neck));if(far<12.&&vK<2.01&&vK>1.99){vec3 panel=neck>.5?vec3(vL.xy,neck-vL.z):vec3(vL.x,vL.y-vWeave.x,1.5+vWeave.y-vL.z);c=textile(c,panel,neck>.5?vWeave:vec2(0.),seed,vK,step(.5,neck));}}
if(far < 7. && neck > .5){
 float skyLift=clamp(.5+.5*n.z,0.,1.);
 float wrap=max(0.,dot(n,normalize(vec3(.45,.15,.94))));
 float occl=1.-clamp(vA,0.,1.);
 if(vK<.5){
  c*=mix(vec3(.84,.76,.71),vec3(1.,.97,.94),skyLift)*(1.-.29*occl);
 }else if(vK>1.5 && vK<3.5 || vK>5.5){
  c*=(.73+.26*skyLift+.12*wrap)*(1.-.51*occl);
  c+=vec3(.010,.011,.012)*pow(1.-max(dot(n,normalize(uEye-vP)),0.),3.)*skyLift;
 }
}
${lit('step(vK, .5)')}` })
  // 向きと色は、面の中の点で読む（centroid）。細い縁が、点線にならない。
  // 背もたれに縁のある椅子（chair.lip）では、vQ に、面の種類（座面 1、番号札 2、手すり -1）と、座面の下からの割合か札の中の位置、vW に、両わきの前の面の上の方かどうかを入れる。
  const { lip, numbered, digitSpan = 5.4 } = chair, sticker = numbered ? 'centroid varying vec3 vSticker;' : ''
  const plastic = shading.material({
    extra: numbered ? { uPrint } : {},
    vertexHead: `${head}${numbered ? 'attribute vec2 sticker; attribute float mark;' + sticker : ''}\nattribute vec2 info; centroid varying vec3 vN, vC, vQ; centroid varying float vA, vE, vW;`,
    // turn.w は番号札の位置。1 の札は、背の下の方の中央にある、灰色の小さな板。
    vertexMain: `${numbered ? 'vSticker = vec3(sticker, mark);' : ''}vN = facing(normal); vC = info.x > 3.5 ? linear(low.rgb) : info.x < .5 || info.x > 2.5 ? linear(top.rgb) : info.x < 1.5 ? ${lip ? 'linear(top.rgb) * .5' : 'vec3(.007, .01, .026)'} : turn.w > .5 ? vec3(.12, .14, .19) : vec3(.7, .64, .48); vA = info.y; vE = vW = 0.; vQ = vec3(0., 0., turn.w < 0. ? -1. : 0.);
${lip ? `
if (turn.w > -.5) { float any = fract(sin(dot(at.xy, vec2(12.99, 78.23))) * 437.6), high = (position.z - .402) / .36;
  vC *= mix(.38, 1., smoothstep(.3, .78, position.z)) * mix(1., info.x > 2.5 ? .6 : .2, smoothstep(.6, .95, abs(normal.x))) * (.88 + .24 * any); vE = smoothstep(${(lip - 0.03).toFixed(2)}, ${lip.toFixed(2)}, position.z);
  if (info.x > 2.5) vQ = vec3(high, any, 1.); else if (info.x > 1.5) vQ = vec3((position.x - .012) / .074, (position.z - .7) / .037, turn.w > .5 ? 0. : 2.);
  else if (info.x < .5) vW = smoothstep(.6, .76, position.z) * smoothstep(.09, .18, abs(position.x)) * smoothstep(.3, -.1, normal.x * sign(position.x)); }` : `
vQ = position; vW = info.x;
if (turn.w >= 0.) {
  vC *= (.94 + .11 * fract(dot(at.xy, vec2(17.139, 23.717)))) * (.66 + .34 * smoothstep(.14, .67, position.z));
  vA *= .78 + .22 * smoothstep(.06, .6, position.z);
}`}
gl_Position = place(at + facing(info.x > 1.5 && info.x < 2.5 && turn.w > .5 ? vec3(position.x - .049, -.441 - .17 * (position.z - .72), position.z - .33) : position * turn.z));`,
    fragmentHead: `${numbered ? extrasHead + sticker : ''}centroid varying vec3 vN, vC, vQ; centroid varying float vA, vE, vW;\n${toward}`,
    fragmentMain: `vec3 v = normalize(uEye - vP), n = toward(normalize(vN), v); float s = mix(.3, 1., vA); vec3 c = light(vC, vP, n, s);
// 樹脂のつや
vec3 h = normalize(v + uSun); c += uSunCol * (uSunCol.r > 0. ? sunlit(vP) : 0.) * pow(max(dot(n, h), 0.), 28.) * .16 * s; vec3 lamp = normalize(v + normalize(vec3(inward(vP.xy), .28))); c += vec3(.97, 1., .9) * uFlood * pow(max(dot(n, lamp), 0.), 22.) * .07 * s;
c += gloss(vP, normalize(n - vec3(v.xy * .2, 0.)), v) * smoothstep(.6, .9, n.z) * mix(.35, 1., s) * (uFlood > .5 ? .1 : uSunCol.r > 0. ? ${chair.dayShine ?? '.4'} : ${(chair.shine ?? 2).toFixed(2)}) * (1. - vE);
${lip ? `float sunny2 = step(.01, uSunCol.r), night = step(.5, uFlood), front = dot(n.xy, inward(vP.xy)), airy = min(1., ambient(vP, vec3(0., 0., 1.)).x * 5.);   // airy は、頭の上がどれだけ開けているか。屋根や2階の床の奥の席では小さい
float rim = max(vE * (vQ.z > .5 ? smoothstep(.7, .92, n.z) : smoothstep(.45, .75, n.z)), vW * smoothstep(.1, .5, front) * mix(mix(.9, .4, sunny2), .3, night));
if (rim > 0.) { vec2 k = ambient(vP, vec3(0., 0., 1.)); c += (night > .5 ? vec3(.97, 1., .95) * uFlood * (.11 + .04 * glare(vP)) * smoothstep(-.85, -.35, front) : uSky * k.x * vec3(2.1, 2.6, 3.7) + uBounce * k.y * 2.6) * rim * mix(.35, 1., s); }
if (vQ.z > .5 && vQ.z < 1.5) c += vC * max(-front, 0.) * (uSky * .1 + uBounce * 2.7) * mix(mix(.15, 1., sunny2), .1, night) * (.35 + 1.3 * vQ.y * vQ.y) * mix(1.5, .7, vQ.x) * airy;
else if (sunny2 > .5 && vQ.z < .5) c += (uSky + uBounce) * .008 * max(-front, 0.) * airy;
if (vQ.z < 0.) c += (night > .5 ? vec3(.97, 1., .95) * uFlood * .13 * smoothstep(-.6, .3, front) : (uSky + uBounce) * .12) * pow(1. - clamp(dot(n, v), 0., 1.), 4.);
if (vQ.z > 1.5) c *= mix(mix(1., 3., sunny2), .5, night) * vec3(1.15, 1., .8) * (1. - .7 * smoothstep(.42, .6, noise(vec2(vQ.x * 15., vQ.y * 5. + vP.x * 9.))) * step(.1, vQ.x) * step(vQ.x, .9) * step(.22, vQ.y) * step(vQ.y, .8) * smoothstep(9., 4., distance(vP, uEye)));` : `
float outer = 1. - clamp(dot(n, v), 0., 1.), sky = smoothstep(-.3, .72, n.z);
float roughness = vW > 3.5 ? .35 : .82;
float highlight = (.005 + outer * outer * .037) * (.35 + .65 * sky) * s * roughness;
c += mix(vec3(.73, .8, .96), vec3(.97, .95, .92), step(.3, uFlood)) * highlight * (.46 + .54 * smoothstep(.26, .72, vQ.z));
float prox = 1. - smoothstep(.0015, .006, max(length(dFdx(vQ)), length(dFdy(vQ))));
if (prox > 0.) c *= 1. + prox * (noise((vQ.xy + vQ.z * vec2(.4, 1.)) * 370.) - .5) * .083;`}
${numbered ? `if (vSticker.x >= 0. && vSticker.z > .5) {
  float number = floor(vSticker.z + .5), digits = 1. + step(10., number) + step(100., number);
  vec2 local = (vSticker.xy - .5) * vec2(${digitSpan.toFixed(2)}, 1.08) + vec2(digits * .5, .5);
  float div = pow(10., max(0., digits - 1. - floor(local.x)));
  float digit = mod(floor(number / div), 10.);
  vec2 q = vec2((digit + fract(local.x)) / GLYPHS, local.y), p = local / vec2(GLYPHS, 1.);
  float ink = textureGrad(uPrint, q, dFdx(p), dFdy(p)).r;
  float visible = 1. - smoothstep(.16, .58, fwidth(local.y));
  if (local.x >= 0. && local.x < digits && local.y >= 0. && local.y <= 1.) c *= 1. - .95 * ink * visible;
}` : ''}
// Light wrapping around the rolled top of a plastic shell and its rubbed edge.
float nvSeat=clamp(dot(v,n),0.,1.),grazingSeat=1.-nvSeat;
const vec3 reflectSeat=vec3(.27,.63,.10);
float responseSeat=smoothstep(.018,.49,dot(c,reflectSeat)/max(.055,dot(vC,reflectSeat)));
float highSeat=smoothstep(.33,.84,n.z);
${renderer.venue==='toyota'?`
  float redShell=smoothstep(.046,.22,vC.r-vC.g);
  float bounceSeat=responseSeat*redShell*(1.-highSeat)*clamp(.14+.87*s,0.,1.);
  c+=vC*(vec3(.095,.055,.041)*uSky+vec3(.4,.17,.146)*uBounce+uFlood*.046)*bounceSeat;
  c*=1.-.08726*highSeat*(1.-redShell)*smoothstep(.06,.35,vC.r);
`:''}
float sheenSeat=grazingSeat*grazingSeat*(.36+.6387*grazingSeat);
vec3 seatLight=(uSky*vec3(.62,.7,.82)+uBounce*vec3(.7,.59,.5)+uFlood*vec3(.68,.65,.58));
float litSeat=responseSeat*clamp(.14+.87*s,0.,1.);
c+=seatLight*litSeat*(.007*highSeat+(.008+.045*highSeat)*sheenSeat);
c+=min(vC,vec3(.36))*(uBounce*.36+uSky*.082)*(.34+.6613*nvSeat)*litSeat;
c*=mix(vec3(.93,.95,.984),vec3(1.023,1.013,1.),smoothstep(-.22,.68,n.z));
gl_FragColor = vec4(balanceLight(grade(c, vP),uBalance.y), 1.);` })
  const transform = new Float32Array(14), palette = new Uint8Array(16)
  const place1 = {
    at: transform.subarray(0, 3), turn: transform.subarray(3, 7), mark: transform.subarray(7, 8), pose: transform.subarray(8, 12), feet: transform.subarray(12),
    top: palette.subarray(0, 4), low: palette.subarray(4, 8), hair: palette.subarray(8, 12), gear: palette.subarray(12)
  }
  const set4 = (out, x, y, z, w) => { out[0] = x; out[1] = y; out[2] = z; out[3] = w }
  const copy4 = (out, j, src, i = 0) => { out[j] = src[i]; out[j + 1] = src[i + 1]; out[j + 2] = src[i + 2]; out[j + 3] = src[i + 3] }
  const directions = new WeakMap()
  const pool = (geometry, material, size) => {
    const g = new THREE.InstancedBufferGeometry()
    for (const key of ['position', 'normal', 'info']) g.setAttribute(key, geometry.attributes[key])

    const normal=geometry.attributes.normal
    if(normal.array instanceof Float32Array && normal.itemSize===3){
      let compact=directions.get(normal)
      if(!compact){
        const n=normal.count, arr=new Int16Array(n*3)
        for(let i=0;i<n*3;i++)arr[i]=Math.round(Math.max(-1,Math.min(1,normal.array[i]))*32767)
        compact=new THREE.BufferAttribute(arr,3,true)
        directions.set(normal,compact)
      }
      g.setAttribute('normal',compact)
    }
    if(material===solid){const w=geometry.attributes.weave||new THREE.BufferAttribute(new Int16Array(geometry.attributes.position.count*2),2,true);g.setAttribute('weave',w)}
    if (geometry.attributes.sticker) g.setAttribute('sticker', geometry.attributes.sticker)
    g.setIndex(geometry.index)
    const person = material !== plastic
    const buffer = (Type, stride) => new THREE.InstancedInterleavedBuffer(new Type(size * stride), stride)
    const stride = material === solid ? 14 : person ? 12 : numbered ? 8 : 7
    const motion = buffer(Float32Array, stride), colours = buffer(Uint8Array, person ? 16 : 8)
    const field = (key, data, offset) => g.setAttribute(key, new THREE.InterleavedBufferAttribute(data, place1[key].length, offset, data === colours))
    field('at', motion, 0); field('turn', motion, 3)
    field('top', colours, 0); field('low', colours, 4)
    if (person || numbered) field('mark', motion, 7)
    if (person) {
      field('pose', motion, 8)
      field('hair', colours, 8); field('gear', colours, 12)
    }
    if (material === solid) field('feet', motion, 12)
    g.instanceCount = 0
    const mesh = new THREE.Mesh(g, material)
    mesh.frustumCulled = false
    group.add(mesh)
    const vertices = instanceUpdates(motion, transform), paint = instanceUpdates(colours, palette)
    let reserved = 0
    return {
      size,
      start() { reserved = g.instanceCount = 0 },
      reserveSlot() { reserved++ },
      end() {
        mesh.visible = g.instanceCount > 0
        if (mesh.visible) { vertices.upload(); paint.upload() }
      },
      put(mark = place1.mark[0]) {
        if (reserved++ >= size) return
        const k = g.instanceCount++, saved = place1.mark[0]
        place1.mark[0] = mark
        vertices.write(k); paint.write(k)
        place1.mark[0] = saved
      }
    }
  }
  // 近景と選手は同じ頭部を使う。遠景や部品を持たない制作中のモデルは軽い頭部で描く。
  const closeHeads = figures.dressed ? portrait(shading, figures.dressed, { head, bend, neckHead, ahead, lit }) : heads
  const people = figures.people.map(p => [pool(p.lods[0], solid, 160), pool(p.lods.at(-1), solid, 900)]), faces = [pool(figures.heads[0], closeHeads, 120), pool(figures.heads[1], closeHeads, 500), pool(figures.heads[2], heads, 4200)]   // 頭は、形によらず1つの入れ物なので、全員ぶんの数を取る
  // 頭の中心の前後の位置と、首の高さ
  const lean = figures.people.map(leanForCoat)
  const necks = figures.people.map(({ head: h }) => [h.at[1] + spin(h.turn, [0, -0.012, 0.11 * h.size])[1], h.at[2] - 0.012])
  const rails = posts ? [pool(figures.post[0], plastic, 60), pool(figures.post.at(-1), plastic, 500)] : []
  const models = chair.sets ?? [chair.models ?? figures.seats], fits = models.map(m => seatFit(m.open[0]))
  const chairs = models.map(models => Object.fromEntries(['open', 'folded'].map(state => [state, [pool(models[state][0], plastic, 700), pool(models[state].at(-1), plastic, 4200)]])))
  const near = [...people.flat(), ...faces, ...chairs.flatMap(c => [...c.open, ...c.folded])]
  const named = Object.fromEntries(all.map(p => [p.name, p])), playersOnField = new Set(figures.players), onPitch = new Map()
  const shadows = fieldShadows(renderer,shading,figures,press)
  group.add(shadows.field)
  const stage = [pool(figures.heads[1], closeHeads, 64 + (press?.crew.length ?? 0)), pool(figures.heads[2], heads, 160)], centre = [pool(named.stand.lods[0], solid, 1), pool(figures.heads[0], closeHeads, 1)]
  const shorts = kit.shorts ?? 0xd9dbda, socks = home => kit.socks ?? home
  const lineup = (home, away) => [...players({ home, away, shorts, socks: socks(home) }), ...pitchside?.(home, away) ?? [], ...press?.crew ?? []]
  function actor(g) {
    const person = named[g.kind], close = g.near || playersOnField.has(person), body = close ? person.lods[0] : person.lods.at(-1)
    if (!onPitch.has(body)) {
      const batch = pool(body, solid, 160)
      onPitch.set(body, batch)
      stage.push(batch)
    }
    return { g, body: onPitch.get(body), face: stage[close ? 0 : 1], index: all.indexOf(person) }
  }
  const regular = lineup(kit.home, kit.away), arranged = regular.map(actor)
  let cast=[]
  function dressGround(look) {
    const home = look.home ?? kit.home
    playing = !look.play && (look.crowd ?? 0.6) > 0.02 ? { top: home, low: shorts, gear: socks(home) } : null
    const squad = look.play ?? (!playing ? [] : home === kit.home && away === kit.away ? regular : lineup(home, away))
    shadows.setPlayers(squad)

    cast=squad===regular?arranged:squad.map(actor)
  }
  // Keep independent head and body budgets, and leave the shadow pass untouched.
  function refreshField(eye,view){
    for(const p of stage)p.start()
    for(const {g,body,face,index} of cast){
      if(view){
        const x=g.p[0]-eye.x,y=g.p[1]-eye.y,z=g.p[2]+.93-eye.z
        if(outsideView(x,y,z,1.78+PLANE_EPSILON+normalMargin*Math.sqrt(x*x+y*y+z*z))){
          body.reserveSlot();face.reserveSlot();continue
        }
      }
      put(body,g);face.put(index)
    }
    for (const p of stage) p.end()
  }
  function put(to, g) {
    const [x, y] = g.p, k = Math.round(x * 7), l = Math.round(y * 7), skin = playerSkin(hash(k, l, 51))
    place1.at.set(g.p); set4(place1.turn, g.f[0], g.f[1], 1, 1); rgb(place1.top, 0, g.top); rgb(place1.low, 0, g.low); rgb(place1.gear, 0, g.gear); rgb(place1.hair, 0, playerHair(hash(k, l, 52)))
    // 4つ目の値は、服の種（無地になる数だけを使う。背中の名前も、この数で決まる）と、はだの色。
    let seed = 60 + 90 * hash(k, l, 53) | 0; while (seed * 0.37 % 1 < 0.29) seed++
    place1.pose.fill(0); place1.mark[0] = g.num ?? 0; place1.top[3] = seed; place1.low[3] = skin >> 16; place1.gear[3] = skin >> 8 & 255; place1.hair[3] = skin & 255
    to.put()
  }
  // ピッチの中央の選手。最初に見る先になるので、いつも、こちらを向いて立つ。
  function setCentre(eye) {
    for (const p of centre) p.start()
    const l = Math.hypot(eye.x, eye.y), player = playing && { kind: 'stand', p: [0, 0, 0], f: l ? [eye.x / l, eye.y / l] : [0, 1], num: 10, ...playing }
    if (player) { put(centre[0], player); centre[1].put(all.indexOf(named.stand)) }
    shadows.setCentre(player)
    for (const p of centre) p.end()
  }
  let playing = null, count = 0, front = 1, clear = 0, close = 0, full = false

  // 席を 13 m 四方の升に分けておき、目の近くの升だけを調べる。
  const CELL = 13, cells = new Map(), bin = n => Math.floor(n / CELL), key = (x, y) => x * 1000 + y
  seats.forEach((s, i) => {
    const k = key(bin(s.p[0]), bin(s.p[1]))
    cells.get(k)?.push(i) ?? cells.set(k, [i])
    if (s.parts) for (const part of s.parts) outfitKeys.add(part)
  })
  const gap = (v, k) => Math.max(0, k * CELL - v, v - (k + 1) * CELL)
  const shifts = fits.map(seatedReach)
  const radii = shifts.map(shift => figures.people.map(p => personRadius(p.pose) + (p.pose === 'sit' ? shift : 0)))
  const planes = Array.from({ length: 4 }, () => new THREE.Vector4())
  let normalMargin = null
  function withinCachedPlane(p, i) {
    const q = planes[i]
    return p.w - q.w <= PLANE_EPSILON && Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) <= normalMargin
  }
  function outsideView(x, y, z, radius) {
    for (const p of planes) if (p.x * x + p.y * y + p.z * z + p.w < -radius) return true
    return false
  }
  let nearby
  function findSeats(eye) {
    const reach = [], m = MID + CELL
    // 座っている席を探し、その列を目の位置に合わせてずらす（席と席の間や、背もたれの後ろに座らないように）。
    let mine = null, best = 0.8, slide = [0, 0]
    for (let dx = -m; dx <= m; dx += CELL) for (let dy = -m; dy <= m; dy += CELL) {
      const x = bin(eye.x + dx), y = bin(eye.y + dy), ids = cells.get(key(x, y))
      if (!ids) continue
      const distance = Math.hypot(gap(eye.x, x), gap(eye.y, y))
      if (distance > MID + .001) continue
      reach.push(ids)
      if (distance > best + .001) continue
      for (const i of ids) {
        const s = seats[i], d = Math.hypot(s.p[0] - eye.x, s.p[1] - eye.y)
        if (d < best && Math.abs(s.p[2] + 1.2 - eye.z) < 0.6) { best = d; mine = s }
      }
    }
    if (mine) { const [x, y] = mine.f, dx = eye.x - mine.p[0], dy = eye.y - mine.p[1], t = dx * -y + dy * x, u = dx * x + dy * y - chair.eye; slide = [-y * t + x * u, x * t + y * u] }
    return { reach, mine, slide }
  }
  function occupied(s, i, dx, dy, height) {
    const filled = i < count
    if (s.gone || !filled && close <= 0) return false
    if (clear <= 9 && (Math.abs(dx) > 9 || Math.abs(dy) > 9)) return filled
    const flat = Math.hypot(dx, dy)
    if (!filled && !(flat < 9 && hash(s.row, i, 21) < close)) return false
    // 自分のすぐ前や隣と、前の人の頭で視界をふさぐ席は空ける。
    const ahead = dx * s.f[0] + dy * s.f[1]
    if (flat < 9 && ahead > flat * .3 && hash(s.row, i, 9) >= front) return false
    if (full && flat >= .75) return true
    if (flat < clear && ahead > flat * .2) return false
    const [tall, steep, gentle] = s.upright ? [1.72, .1, .1] : [1.3, .42, .24], over = s.p[2] + tall - height
    if (flat < 1.9 && ahead > -.2 && (ahead < .5 || over > -steep * flat)) return false
    return !(flat < 5 && ahead > flat * .5 && over > -gentle * flat)
  }
// Build a conservative envelope for the animated vertices in each mesh.
const planesFor=(g,neck)=>{
 const a=g.attributes.position,u=g.attributes.info
 let x0=100,x1=-100,y0=100,y1=-100,z0=100,z1=-100
 function span(x,y,z,r){
  x0=Math.min(x0,x-r);x1=Math.max(x1,x+r)
  y0=Math.min(y0,y-r);y1=Math.max(y1,y+r)
  z0=Math.min(z0,z);z1=Math.max(z1,z)
 }
 for(let j=0;j<a.count;j++){
  const x=a.getX(j),y=a.getY(j),z=a.getZ(j)
  span(x,y,z,0)
  if(neck&&z>neck[1]-.091) {
    const r=Math.hypot(x,y-neck[0])
    if(r<.361)span(0,neck[0],z,r)
    if(z>neck[1]-.047&&r<.24){
      const delta=.235*Math.hypot(r,z-neck[1])+(u.getX(j)===1?.046:0)
      span(0,neck[0],z+delta,r+delta)
      span(0,neck[0],z-delta,r+delta)
    }
  }
  if(!neck&&u&&u.getX(j)>1.5&&u.getX(j)<2.5)span(x-.049,-.441-.17*(z-.72),z-.33,0)
 }
 return [x0,x1,y0,y1,z0,z1,Math.max(z1-.45,0)]
}
const envelopes=figures.people.map((p,k)=>p.lods.map(g=>planesFor(g,necks[k])))
const pair=lods=>[planesFor(lods[0]),planesFor(lods.at(-1))]
const seatsBox=models.map(m=>({open:pair(m.open),folded:pair(m.folded)}))
function skipMesh(box,eye,moving){
 const {turn,at,pose,feet}=place1
 const dx=at[0]-eye.x,dy=at[1]-eye.y,dz=at[2]-eye.z
 const margin=PLANE_EPSILON+normalMargin*Math.sqrt(dx*dx+dy*dy+dz*dz)+.002
 const lean=moving?pose[1]:0
 for(const p of planes){
  const d=p.x*dx+p.y*dy+p.z*dz+p.w+margin
  if(d>=0&&box[0]<=0&&box[1]>=0&&box[2]<=0&&box[3]>=0&&box[4]<=0&&box[5]>=0)continue
  const x=-p.x*turn[1]+p.y*turn[0],y=p.x*turn[0]+p.y*turn[1]
  const span=x*box[+(x>=0)]+y*box[2+(y>=0)]+p.z*box[4+(p.z>=0)]
  const extra=moving?Math.max(0,-y*feet[0]-p.z*feet[1]):0
  const swing=moving?Math.max(0,Math.abs(x)*.101+y*lean)*box[6]:0
  if(d+(span+swing)*turn[2]+extra<0)return true
 }
 return false
}

  function setEye(eye, view, same) {
    if (!uWeights.value) bakeDistantCrowd()
    if (view) {
      if (same && normalMargin !== null && view.every(withinCachedPlane)) return
      for (let i = 0; i < planes.length; i++) planes[i].copy(view[i])
      normalMargin = same ? PAN_MARGIN : 0
    } else {
      if (same && normalMargin === null) return
      normalMargin = null
    }
    refreshField(eye,view)
    if (!same) nearby = findSeats(eye)
    const { reach, mine, slide } = nearby
    for (const p of near) p.start()
    const centreMargin = normalMargin ? PLANE_EPSILON + normalMargin * Math.hypot(...slide) : PLANE_EPSILON
    for (const ids of reach) for (const i of ids) {
      const s = seats[i], dx = s.p[0] - eye.x, dy = s.p[1] - eye.y, dz = s.p[2] - eye.z + DISTANCE_HEIGHT, r = Math.sqrt(dx * dx + dy * dy + dz * dz)
      if (r > MID || s === mine) continue
      const shift = mine && s.line === mine.line, shiftX = shift ? slide[0] : 0, shiftY = shift ? slide[1] : 0
      const taken = occupied(s, i, dx, dy, eye.z), kind = s.stand && r < 12 && !s.upright ? s.seated : s.kind
      const level = r < NEAR ? 0 : 1, model = s.chair ?? 0, seat = chairs[model][taken ? 'open' : 'folded'][level]
      const body = taken && people[kind][level], face = taken && faces[r < CLOSE ? 0 : level + 1]
      const radius = taken ? radii[model][kind] : CHAIR_RADIUS
      if (view && outsideView(dx + shiftX, dy + shiftY, dz, radius + centreMargin + normalMargin * r)) {
        if (taken) { body.reserveSlot(); face.reserveSlot() }
        seat.reserveSlot()
        continue
      }
      place1.at[0] = s.p[0] + shiftX; place1.at[1] = s.p[1] + shiftY; place1.at[2] = s.p[2]
      // 椅子の取り付け位置を記録してから、座面に合わせて人だけを動かす。
      set4(place1.turn, s.f[0], s.f[1], 1, s.plate ?? 0); rgb(place1.top, 0, chair.colour(s, (eye.x - s.p[0]) * s.f[0] + (eye.y - s.p[1]) * s.f[1] < 0, now))
      if (chair.second) rgb(place1.low, 0, chair.second(s))
      if (numbered) place1.mark[0] = s.number ?? 0
      if(view && skipMesh(seatsBox[model][taken?"open":"folded"][level],eye,false))seat.reserveSlot();else seat.put()
      if (taken) {
        const j = i * 4, c = turn[j], d = turn[j + 1]
        set4(place1.turn, c, d, turn[j + 2], s.trim)
        copy4(place1.top, 0, top, j); copy4(place1.low, 0, low, j)
        copy4(place1.hair, 0, hair, j); copy4(place1.gear, 0, gear, j)
        // 半分の人は、となりや手元を見る。前かがみの人もいる。
        const q = hash(i, 3, 31), u = hash(i, 5, 37), [neckY, neckZ] = necks[kind]
        let look = q < 0.5 ? (q - 0.25) * .98 : (q < 0.75 ? 1 : -1) * (0.3 + 0.75 * u)
        // 近くの人は、こちらへ振り向かない。
        if (r < 14 && (c * Math.cos(look) + d * Math.sin(look)) * dx + (d * Math.cos(look) - c * Math.sin(look)) * dy < c * dx + d * dy) look = -look
        set4(place1.pose, (kind===3||kind===6||kind===16)?.14*look:look, u < 0.62 ? 0.05 * u : 0.34 * (u - 0.5), neckY, neckZ)
        place1.mark[0] = s.club && hash(i, 7, 41) < 0.72 ? 1 + (hash(i, 9, 43) * 39 | 0) : 0
        const fit = fits[model]
        if (fit && figures.people[kind].pose === 'sit') {
          sit(place1, fit, s.f)
          if (fit.back !== null) place1.pose[1] = Math.max(place1.pose[1], lean[kind])
        }
        if(view && skipMesh(envelopes[kind][level],eye,true))body.reserveSlot();else body.put()
        place1.feet.fill(0)
        const offset = neckY * turn[j + 2], height = neckZ * turn[j + 2]
        const pad = centreMargin + normalMargin * (r + shifts[model] + MAX_SEAT_DIRECTION * Math.abs(offset) + Math.abs(height - DISTANCE_HEIGHT))
        if (view && outsideView(place1.at[0] - eye.x + c * offset, place1.at[1] - eye.y + d * offset, place1.at[2] - eye.z + height, HEAD_RADIUS + pad)) face.reserveSlot()
        else face.put(kind)
      }
    }
    for (const p of near) p.end()
    if (same) return
    for (const p of rails) p.start()
    for (const { p, f } of posts?.at ?? []) {
      const r = Math.hypot(p[0] - eye.x, p[1] - eye.y, p[2] + 0.6 - eye.z)
      if (r > MID || r < 0.5) continue
      place1.at.set(p); set4(place1.turn, f[0], f[1], 1, -1); rgb(place1.top, 0, posts.colour)
      rails[r < NEAR ? 0 : 1].put()
    }
    for (const p of rails) p.end()
    uniforms.uNear.value = MID
    setCentre(eye)
  }
  function setLook(look) {
    now = look
    const sides = look.sides ?? defaultSides, next = [sides[0], sides[1]]
    for (const key of outfitKeys) next.push(look[key])
    const changed = !outfit || next.some((v, i) => !Object.is(v, outfit[i]))
    if (changed) { dress(look); outfit = next }
    dressGround(look)
    const previous = count
    count = Math.round(n * (look.crowd ?? 0.6))
    front = look.front ?? 1   // 目の前の数列に人がいる割合（写真と比べるときに使う）
    quad.instanceCount = count
    full = !!look.full   // 視界をふさぐ所にも人を置く（写真と比べるときに使う）
    close = look.near ?? 0   // 目の近くの席に、人がいる割合（写真と比べるときに使う）
    clear = look.clear ?? 0   // 目の前の何 m に人がいないか（写真と比べるときに使う）
    if (!changed && previous === count) return
    taken.image.data.fill(0)
    for (let i = 0; i < count; i++) if (!seats[i].gone) taken.image.data[cell(seats[i])] = 255
    taken.needsUpdate = true
  }
  // passes は、描く前に焼く絵の式。面の式と一緒に、先に頼んでおける。
  return { group, setEye, setLook, seats, taken, passes: [first, shadows.pass] }
}
