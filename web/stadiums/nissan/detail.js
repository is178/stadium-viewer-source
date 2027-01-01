// 日産スタジアムの作り込み版。形は bowl.js、面と床の描き方は paint.js、光は shade.js、観客は crowd.js。ここで1つにまとめて、共通の組み立て（web/src/detail/assemble.js）へ渡す。
import * as THREE from '../../vendor/three.used.min.js'
import { buildFurniture, buildRoof, buildStands, doorSigns, KIND, redMap, SEAT_TONES } from './bowl.js'
import { crowd } from './crowd.js'
import { model } from './geometry.js'
import { ground, lattice, net as mesh, surface } from './paint.js'
import { shade } from './shade.js'
import { assemble, linear } from '../../src/detail/assemble.js'

function doorTexture() {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d', { willReadFrequently: true }), [w, h] = [64, 48]
  canvas.width = w * 8; canvas.height = h * 6
  pen.fillStyle = '#000'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.fillStyle = '#fff'; pen.textAlign = 'center'; pen.textBaseline = 'middle'
  doorSigns(model).forEach(({ tier, text }, k) => {
    // 板の大きさ（m）。1階は 3.1 × 1.53、2階は 3.4 × 2.16。升に描いてから板に張るので、縦横の比を先に戻しておく。
    // 2階の字は、後ろへ倒れた板の上で縦に長い。
    const [across, tall, size, wide] = tier === 1 ? [3.1, 1.53, 0.98, 1.45] : [3.4, 2.16, 1.3, 1.3]
    pen.setTransform(w / across, 0, 0, h / tall, (k % 8 + 0.5) * w, (Math.floor(k / 8) + (tier === 1 ? 0.45 : 0.42)) * h)
    pen.font = `bold ${size}px Arial, Helvetica, sans-serif`; pen.fillText(text, 0, 0, wide)
  })
  const texture = new THREE.CanvasTexture(canvas); texture.anisotropy = 4
  return texture
}

export function createDetail(renderer, { kit }) {
  const { stand, seats, net } = buildStands(model), { roof, fine, lamps } = buildRoof(model), { furniture, screens, glass, fences, flags } = buildFurniture(model)
  const red = new THREE.DataTexture(redMap(), 256, 32); red.needsUpdate = true
  const uniforms = { uCover: { value: 0 }, uFence: { value: 1 }, uLetters: { value: 1 }, uSeat: { value: new THREE.Vector4(...linear(SEAT_TONES[0]), 0) }, uRed: { value: red }, uDoors: { value: doorTexture() } }
  return assemble(renderer, {
    kit, shade: shade(), crowd: crowd(), surface: { ...surface, split: [[KIND.step, KIND.concrete], [KIND.seat, KIND.bench], [KIND.steel, KIND.loop], [KIND.frame, KIND.tread, KIND.under]] }, ground, lamps, flags, glass, screens, uniforms,
    head: 'uniform float uCover, uFence, uLetters; uniform vec4 uSeat; uniform sampler2D uRed, uDoors;',
    solids: [stand, seats, roof, furniture], floors: [13],   // 13 m は、1階と2階の間
    layers: [{ geometry: fine, paint: lattice, alphaToCoverage: true }, { geometry: fences, paint: lattice, alphaToCoverage: true },
      { geometry: net, paint: mesh, order: 2, transparent: true, depthWrite: false }],
    look(look) {
      // トラックは、ふだんのリーグ戦では見えている。代表戦や海外クラブとの試合では、緑のシートで覆う（1）。
      uniforms.uCover.value = look.cover ?? 0
      uniforms.uLetters.value = look.letters ?? 1
      uniforms.uFence.value = look.fence ?? 1
      uniforms.uSeat.value.w = look.seats === 'old' ? 1 : 0   // 2008年の写真と比べるときだけ使う、色あせた前の椅子の色
    }
  })
}
