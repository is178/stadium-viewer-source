// 描画の要。作り込んだ3D（スタジアムの detail.js）を描く。それが動かない端末では、軽い3D（light.js）に、ピッチと選手を足して描く。
import * as THREE from '../vendor/three.used.min.js'
import { PITCH } from './field.js'
import { createPitch } from './pitch.js'

const radians = Math.PI / 180
const vec = (x, y, z) => new THREE.Vector3(x, y, z)

function footballer(height, jersey) {
  const root = new THREE.Group()
  root.scale.setScalar(height)
  const skin = 0xb56c43, hair = 0x251a1a, white = 0xfffaf3, shoes = 0x142840
  function part(geometry,color,at) {
    const m = new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({color}))
    m.position.copy(at)
    root.add(m)
    return m
  }
  function limb(a,b,r1,r2,color) {
    const axis = b.clone().sub(a)
    const p = part(new THREE.CylinderGeometry(r2,r1,axis.length(),10),color,a.clone().lerp(b,0.5))
    p.quaternion.setFromUnitVectors(vec(0,1,0),axis.normalize())
  }
  function ball(x,y,z,a,b,c,color) {
    part(new THREE.SphereGeometry(1,14,10),color,vec(x,y,z)).scale.set(a,b,c)
  }
  ball(0,0,0.928,0.054,0.06,0.069,skin)
  ball(0,0.009,0.96,0.056,0.06,0.04,hair)
  limb(vec(0,0,0.823),vec(0,0,0.89),0.038,0.033,skin)
  limb(vec(0,0,0.527),vec(0,0,0.84),0.1,0.135,jersey)
  limb(vec(0,0,0.51),vec(0,0,0.58),0.103,0.101,white)
  for (const side of [-1,1]) {
    const s = side
    const shoulder = vec(s*0.109,0,0.811), elbow = vec(s*0.16,0.01,0.66)
    ball(shoulder.x,0,shoulder.z,0.047,0.055,0.046,jersey)
    limb(shoulder,elbow,0.045,0.032,skin)
    limb(shoulder,shoulder.clone().lerp(elbow,0.64),0.049,0.046,jersey)
    limb(elbow,vec(s*0.177,-0.035,0.51+s*0.02),0.032,0.023,skin)
    const hip=vec(s*0.053,0,0.535), knee=vec(s*0.072,-0.025,0.282), foot=vec(s*0.089,0.038*s,0.04)
    limb(hip,knee,0.062,0.044,skin)
    limb(hip,hip.clone().lerp(knee,0.55),0.069,0.062,white)
    limb(knee,foot,0.041,0.026,jersey)
    limb(knee,knee.clone().lerp(foot,0.2),0.043,0.042,skin)
    ball(foot.x,foot.y-0.025,0.027,0.036,0.075,0.027,shoes)
  }
  const shadow=part(new THREE.CircleGeometry(1,24),0x1e502a,vec(0,0,0.005))
  shadow.scale.set(0.19,0.085,1)
  shadow.material.transparent = true
  shadow.material.opacity = 0.45
  return root
}

export function createScene(stadium, createLight) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }), scene = new THREE.Scene(), plain = new THREE.Group()
  scene.background = new THREE.Color(0xbfe3fb)
  const output = renderer.outputColorSpace
  const camera = new THREE.PerspectiveCamera(), near = PITCH.line * 2
  camera.up.set(0, 0, 1)
  camera.near = near
  camera.far = stadium.far ?? 700
  let detail, now, player
  const clip = camera.projectionMatrix.clone(), planes = Array.from({ length: 4 }, () => new THREE.Vector4())
  function eyeRelativePitchPlanes(eye) {
    if (camera.parent === null && camera.matrixWorldAutoUpdate) camera.updateMatrixWorld()
    const m = clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements
    for (let i = 0; i < planes.length; i++) {
      const j = i >> 1, sign = i % 2 ? -1 : 1, p = planes[i]
      p.set(-m[3] - sign * m[j], m[7] + sign * m[j + 4], m[11] + sign * m[j + 8], m[15] + sign * m[j + 12])
      p.multiplyScalar(1 / Math.hypot(p.x, p.y, p.z))
      p.w += p.x * eye.x + p.y * eye.y + p.z * eye.z
    }
    return planes
  }
  const painted = group => { const first = new Map(); group.traverseVisible(o => { if (o.isMesh && !first.has(o.material)) first.set(o.material, o) }); return [...first.values()] }   // 材質ごとに、面を1つずつ
  let lost = false, losses = 0
  renderer.domElement.addEventListener('webglcontextlost', () => { lost = true; losses++ })
  renderer.domElement.addEventListener('webglcontextrestored', () => { lost = false })
  draw.onRestore = fn => renderer.domElement.addEventListener('webglcontextrestored', () => {
    detail?.setLook(now)
    fn()
  })
  // eye は目の位置、fov は横の画角（度）、aim は、ピッチの中央からそらす向き（yaw と pitch。ラジアン）。
  // fast は、動いている間だけ画素を減らして描く。size は、画面に無い canvas へ、決まった大きさ（画素）で描くとき。fov を渡さなければ、draw.camera をそのまま使う。
  // around は、眺めの枠の場所（DOMRect）。枠の中の写り方はそのままで、枠の外まで、画面いっぱいに描くとき（flight.js）。
  function draw(canvas, eye, fov, aim, options = {}) {
    if (lost) return
    if (!detail || !options.look) return render(canvas, eye, fov, aim, options)
    try {
      detail.setLook(options.look)
      render(canvas, eye, fov, aim, options)
    } finally {
      detail.setLook(now)
    }
  }
  function render(canvas, eye, fov, aim, { fast = false, size, around }) {
    const [w, h] = size ?? [canvas.clientWidth, canvas.clientHeight]
    if (!w || !h) return
    const still = size ? 1 : w < 800 ? 2 : Math.min(window.devicePixelRatio || 1, 2), ratio = fast ? 1 : still
    const rw=Math.round(w*ratio),rh=Math.round(h*ratio)
    if(canvas.width!==rw)canvas.width=rw
    if(canvas.height!==rh)canvas.height=rh

    const gl = renderer.domElement
    if (gl.width !== canvas.width || gl.height !== canvas.height) renderer.setSize(canvas.width, canvas.height, false)
    camera.aspect = around ? around.width / around.height : w / h
    if (fov) {
      camera.fov = 2 * Math.atan(Math.tan(fov * radians / 2) / camera.aspect) / radians
      camera.position.set(-eye.x, eye.y, eye.z)
      camera.near = near * (fov < 10 ? 8 : 1)   // 双眼鏡では、すぐ手前を描かないかわりに、遠くの薄い物の前後を見分ける
      // 見る先は、ピッチの中央に立つ人の胸の高さ。
      const to = vec(0, 0, PITCH.player / 2).sub(camera.position), heading = Math.atan2(to.y, to.x) + aim.yaw
      const pitch = Math.max(-1.5706, Math.min(1.5706, Math.atan2(to.z, Math.hypot(to.x, to.y)) + aim.pitch))
      camera.lookAt(camera.position.clone().add(vec(Math.cos(heading), Math.sin(heading), Math.tan(pitch))))
    }
    if (around) camera.setViewOffset(around.width, around.height, -around.left, -around.top, w, h); else camera.clearViewOffset()
    camera.updateProjectionMatrix()
    detail?.setEye(eye, eyeRelativePitchPlanes(eye))
    if (!detail && player) player.rotation.z = Math.atan2(camera.position.x, -camera.position.y)
    if (detail?.render) detail.render(scene,camera,Math.round(w*still)*Math.round(h*still))
    else renderer.render(scene, camera)
    const ctx=canvas.getContext('2d')
    ctx.save();ctx.globalCompositeOperation='copy';ctx.drawImage(renderer.domElement,0,0);ctx.restore()
  }
  draw.camera = camera
  draw.light = createLight => {
    if (!player) {
      const pitch = createPitch(), sun = new THREE.DirectionalLight(0xfff6de, 2.1)
      pitch.traverse(o => { o.renderOrder = 1 })   // 遠くて前後を見分けられないときは、ピッチの白線を上に描く
      sun.position.set(-1, -1, 2)
      player = footballer(PITCH.player, stadium.kit.home)
      plain.add(pitch, new THREE.AmbientLight(0xffffff, 1.7), sun, player)
      scene.add(plain)
    }
    plain.add(createLight())
  }
  if (createLight) draw.light(createLight)
  // 作り込んだ3Dを読み込んで、描く物にする。look は時間帯・観客の量など（detail.js の setLook）。eye は、最初に描く席の目の位置。calm は、GPU を長くふさいでもよくなるまで待つ約束（移動の映像が雲に入るとき）。
  draw.ready = stadium.detail && (async (look, eye, calm) => {
    if (!detail) {
      // 観客の部品が届かなくても、軽い3Dは使えるようにする。
      const [{ createDetail }, { loadFigures }] = await Promise.all([stadium.detail(), import('./detail/figures.js')])
      loadFigures(renderer).catch(() => {})   // 形を作る間に観客を読む。失敗は assemble が同じ読み込みを待つときに受け取る
      renderer.venue=stadium.id;const made = await createDetail(renderer, stadium)
      made.setLook(look)
      if (eye) made.choosePaint(eye)
      // 式の組み立ては、初めて開く端末では何秒もかかる。先にまとめて頼み、ブラウザに同時に進めてもらう。
      // 色の変換は shade.js が済ませる。陰を描くときの描画先と同じ設定にして、同じ式を二度組み立てない。
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace
      const ask = meshes => { for (const o of meshes) renderer.compile(o, camera, scene) }
      // 準備中に WebGL が失われたら、頼んだ式は使えない。待つのも先に描くのもやめ、復旧した後の最初の描画に任せる。
      let failed = false
      const before = losses, kept = () => !failed && losses === before && !renderer.getContext().isContextLost()
      const built = async programs => { while (kept() && !programs.every(p => p.isReady())) await new Promise(next => setTimeout(next, 10)) }
      // 式を初めて描く準備は、1つ約0.1秒、GPU をふさぐ。その間に主処理が GL へ尋ねて待つと、準備がつながって、移動の映像が1秒近く止まる。だから、積んだ仕事が済むまで、尋ねずに待つ。
      const gl = renderer.getContext(), tick = () => new Promise(next => setTimeout(next, 5))
      const drained = async () => {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush()
        while (sync && kept() && gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED) await tick()
        gl.deleteSync(sync)
      }
      const bytes = ({ geometry: { attributes, index } }) => [...Object.values(attributes), index].reduce((sum, a) => sum + ((a?.array ?? a?.data?.array)?.byteLength ?? 0), 0)
      // 組み立ての済んだ式から順に、小さく描いて準備を始めさせる。最後の組を積んだら返る（済むのは待たない）。
      const warm = async meshes => {
        await calm
        let left = meshes.map(mesh => ({ mesh, program: renderer.properties.get(mesh.material).currentProgram }))
        while (left.length) {
          await drained()
          if (!kept()) return
          const now = left.filter(({ program }) => program.isReady())
          for (const { program } of now) program.getUniforms()   // 尋ねることは、描く前に済ませる
          for (const { mesh } of now) {
            if (bytes(mesh) > 5e5) await drained()   // 大きい形は、送る途中で主処理が前の準備を待ち、準備がつながる
            if (kept()) made.render?.warm(mesh, camera)
          }
          left = left.filter(one => !now.includes(one))
          if (left.length) await tick()
        }
      }
      try {
        renderer.capabilities.getMaxAnisotropy()   // 最初のテクスチャを送るときに尋ねる値
        // 主処理が観客を作る間も GPU が休まないように、2組に分ける。面・床・空・陰の式を先に頼み、初めて描く準備まで進めておく。
        const early = [...made.render?.passes ?? [], ...painted(made.group)]
        ask(early)
        const started = warm(early), people = await made.seatCrowd()
        ask([...painted(made.group), ...people])
        await started
        made.setLook(look)
        await built(renderer.info.programs)
        await drained()
        if (kept()) for (const p of renderer.info.programs) p.getUniforms()
        if (eye) made.setEye(eye)
        const rest = painted(made.group).filter(o => !early.includes(o))
        ask(rest)
        await warm(rest)
        await drained()
      }
      catch (error) { failed = true; renderer.outputColorSpace = output; throw error }   // 軽い3Dに替わるので、残りの準備もやめる
      scene.add(made.group)
      plain.visible = false
      detail = made
    } else {
      // 昼と夜では、面を塗る式が違う（shade.js の DARK）。新しい式を先に頼み、組み立てが終わるまでは、前の光のままにしておく。
      const ask = look => { detail.setLook(look); for (const o of painted(detail.group)) renderer.compile(o, camera, scene) }, done = () => renderer.info.programs.every(p => p.isReady())
      ask(look)
      if (!done()) {
        ask(now)
        while (!done()) await new Promise(next => setTimeout(next, 30))
        detail.setLook(look)
      }
    }
    now = look
  })
  return draw
}
