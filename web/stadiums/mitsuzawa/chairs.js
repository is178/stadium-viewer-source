// 椅子。背もたれは無く、蹴込みから伸びる腕と2本の管が、座面を支える。どの席にも置く座面・管・腕と、目の近くの席だけに置く座面の縁の立体がある。描き方は paint.js、席の並びは rows.js。
import * as THREE from '../../vendor/three.used.min.js'
import { d, faceOf, faces, place } from './geometry.js'
import { benches, flat, OWN, rear } from './rows.js'
import { Mesher } from '../../src/detail/mesh.js'

export const PAN = {
  round: { wide: 0.193, front: 0.194, back: 0.194, thick: 0.065, low: 0.008, rise: 0.03, dish: 0.013, pipe: 0.098 },
  slab: { wide: 0.198, front: 0.085, back: 0.188, thick: 0.035, low: 0, rise: 0, dish: 0.004, pipe: 0.06, corner: 0.03, bulge: 0.017 }
}
export const panOf = block => [faces.main, faces.back].includes(faceOf(block)) ? PAN.round : PAN.slab
// 縁の高さ（座面の高さから。y は中心から前へ何 m か）。後ろほど、丸みを付けて高い。
const lip = (pan, y) => pan.rise * ((pan.front - y) / (pan.front + pan.back)) ** 2 - pan.low
// 前の縁の波。ももの当たる2か所（中心から横へ、幅の半分の半分）が低い。
const wave = ({ wide, front, rise }, x, y) => rise && 0.011 * Math.max(0, y / front) ** 2 * Math.cos(Math.PI * Math.min(1, Math.abs(x) / wide)) ** 2
// 椅子の下の2本の管の、椅子の中心から外へ何 m かと、太さの半分、列の端の椅子の中心から管の端まで。端は、座面の縁より 4 cm 内にある（通路から写した近くの写真で、3列の管の端の場所から）。
export const PIPE = { at: [-0.025, 0.072], r: 0.018, end: 0.15 }
// 腕の前の弧の、中心と半径と幅（m。y は椅子の中心から外へ、z は床から）。平たい座面の下では、管が高い分だけ、腕も高い。
export const ARM = { y: 0.205, z: 0.35, r: 0.285, wide: 0.026, lift: PAN.round.pipe - PAN.slab.pipe }

// 座面と、前と後ろの縁。種類は、0 が座面、1 が前の縁、2 が後ろの縁で、平たい座面では 4 を足す。横の数は席の数、縦は 0〜1。line の小数は、1席の幅（m）。
export function pans(tone) {
  const mesh = new Mesher(); mesh.line = []
  for (const { block, f, s, z, line, pitch, list: { length: n }, left, right } of benches) {
    const pan = panOf(block), code = pan === PAN.slab ? 4 : 0, top = z + d.seat_height, q = (u, y, h) => flat(place(f, u, s + y, h)), uv = [0, 0, n, 0, n, 1, 0, 1], colour = tone(block)
    mesh.lineNow = line + pitch - 0.5
    for (let i = 0; i < 3; i++) { const [a, b] = [i / 3, (i + 1) / 3], [y0, y1] = [a, b].map(v => v * (pan.front + pan.back) - pan.front), [z0, z1] = [y0, y1].map(y => top + lip(pan, -y)); mesh.quad(q(left, y0, z0), q(right, y0, z0), q(right, y1, z1), q(left, y1, z1), colour, code, [0, a, n, a, n, b, 0, b]) }
    for (const [k, y] of [[1, -pan.front], [2, pan.back]]) { const h = top + lip(pan, -y); mesh.quad(q(left, y, top - pan.thick), q(right, y, top - pan.thick), q(right, y, h), q(left, y, h), colour, code + k, uv) }
  }
  return mesh.geometry()
}

// 椅子の下を横に通る2本の管。両端には、白い蓋がある。
export function pipes(mesh, colour, caps) {
  for (const { block, f, s, z, left, right, pitch } of benches) for (const y of PIPE.at) {
    const h = z + d.seat_height - panOf(block).pipe, q = (u, a, b) => flat(place(f, u, s + y + a, h + b)), e = PIPE.r + 0.0015, end = pitch / 2 - PIPE.end
    mesh.tube(q(left - end, 0, 0), q(right + end, 0, 0), PIPE.r, colour, OWN.pipe, 5)
    for (const u of [left - end + 0.002, right + end - 0.002]) for (const k of [-1, 1]) for (const way of [-1, 1]) mesh.quad(q(u, 0, 0), q(u, way * e * 0.924, 0), q(u, way * e * 0.707, k * e * 0.707), q(u, 0, k * e), caps(block), OWN.cap)
  }
}

// 蹴込みから伸びる腕。種類 0 は横の面で、形は paint.js が抜く。1 は、前の弧の縁と、内の腕の上の縁の、細い面。横の数は、椅子の中心から外へ何 m か、縦は床からの高さ（腕を上げた分は足さない）。line は、となりの席との境から数えた席の数の小数に、かたまりの端からの席の数（0 と 1 は左の端から、4 と 3 は右の端から、2 はあいだ）と、1席の幅（mm）の 10 倍を足した物。
export function arms(tone) {
  const mesh = new Mesher(), [y0, y1, z0, z1] = [-0.09, rear, 0.05, d.seat_height - PAN.round.thick]; mesh.line = []
  for (const { block, f, s, z, left, right, pitch, list: { length: n } } of benches) {
    const colour = tone(block), count = Math.max(1, Math.round(n / 2.6)), foot = z + (panOf(block) === PAN.slab ? ARM.lift : 0), q = (u, y, h) => flat(place(f, u, s + y, foot + h))
    for (let i = 0; i < count; i++) {
      const u = right + (count === 1 ? n / 2 : 0.67 + (n - 1.34) * i / (count - 1)) * pitch, w = ARM.wide / 2, from = Math.floor((left - u) / pitch), to = Math.floor((u - right) / pitch); mesh.lineNow = (left - u) / pitch % 1 + Math.round(pitch * 1000) * 10 + (from < 2 ? from : to < 2 ? 4 - to : 2) - 0.5
      mesh.quad(q(u, y0, z0), q(u, y1, z0), q(u, y1, z1), q(u, y0, z1), colour, 0, [y0, z0, y1, z0, y1, z1, y0, z1])
      const edge = [186, 204, 222, 240, 258].map(a => [ARM.y + ARM.r * Math.cos(a * Math.PI / 180), ARM.z + ARM.r * Math.sin(a * Math.PI / 180)])
      for (const line of [edge, [[0.1, 0.33], [0.103, 0.255], [0.118, 0.222], [0.16, 0.2], [y1, 0.2]]]) line.slice(1).forEach(([y, h], k) => { const [a, b] = line[k]; mesh.quad(q(u - w, a, b), q(u + w, a, b), q(u + w, y, h), q(u - w, y, h), colour, 1, [a, b, a, b, y, h, y, h]) })
      // 壁に付く板。
      mesh.quad(q(u - 0.035, y1 - 0.008, 0.06), q(u + 0.035, y1 - 0.008, 0.06), q(u + 0.035, y1 - 0.008, 0.2), q(u - 0.035, y1 - 0.008, 0.2), colour, 1, [y1, 0.06, y1, 0.06, y1, 0.2, y1, 0.2])
    }
  }
  return mesh.geometry()
}

// 座面の縁を上から見た点の並び。out は外への向き、at は、縁から内へ inset（m）だけ入った場所。x は座って右、y はピッチの方。式は paint.js の outline と同じ。fine は、角の点の細かさ。
const ring = {
  round: (pan, fine) => [...Array(fine * 8).keys()].map(k => {
    const { wide, front, back } = pan, a = (k + 0.5) / fine / 4 * Math.PI, p = 4.5, bend = (v, e) => Math.sign(v) * Math.abs(v) ** e, [half, off] = [(front + back) / 2, (front - back) / 2], [x, y] = [Math.cos(a), Math.sin(a)].map(v => bend(v, 2 / p)), [i, j] = [bend(x, p - 1) / wide, bend(y, p - 1) / half], l = Math.hypot(i, j), r = Math.hypot(x * wide, y * half)
    return { out: [i / l, j / l], at: inset => [x * wide * (1 - inset / r), y * half * (1 - inset / r) + off] }
  }),
  slab({ wide, front, back, corner: r, bulge }, fine) {
    const point = (x, y, a) => { const [i, j] = [Math.cos(a), Math.sin(a)]; return { out: [i, j], at: inset => [x - i * inset, y - j * inset] } }, lean = 2 * bulge / wide, turns = [...Array(fine).keys()].map(k => k / (fine - 1))
    const arc = (sx, sy, from, to) => turns.map(t => { const a = from + (to - from) * t; return point(sx * (wide - r) + r * Math.cos(a), sy + r * Math.sin(a), a) }), up = Math.PI / 2, y = r + bulge - back
    return [...arc(1, front - r, 0, up), ...arc(-1, front - r, up, 2 * up), ...arc(-1, y, 2 * up, 3 * up - lean), ...[-0.5, 0, 0.5].map(x => point(x * wide, bulge * x * x - back, 3 * up + lean * x)), ...arc(1, y, 3 * up + lean, 4 * up)]
  }
}
// 縁の立体。座面の内側は、paint.js の pans が描く。原点は椅子の中心の床。
// edge は、外の下から内へ向かう輪の [内へ入る量, 高さ, 明るさ, 面の向き（度。0 が真横、90 が真上）]。
function rim(kind, fine, edge) {
  const pan = PAN[kind], pos = [], nor = [], info = [], idx = [], points = ring[kind](pan, fine), n = points.length
  for (const [inset, z, bright, tilt] of [...edge, [Math.min(0.035, pan.corner ?? 1), -0.02, 0.3, 90]]) for (const { out: [i, j], at } of points) {
    const t = tilt * Math.PI / 180, [x, y] = at(inset)
    pos.push(x, y, d.seat_height + z + lip(pan, y) + wave(pan, x, y)); nor.push(i * Math.cos(t), j * Math.cos(t), Math.sin(t)); info.push(bright)
  }
  for (let k = 0; k < edge.length; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; idx.push(a, b, b + n, a, b + n, a + n) }
  const g = new THREE.InstancedBufferGeometry()
  for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['bright', info, 1]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), size))
  g.setIndex(idx)
  return g
}

// 目の近くの席の、座面の縁。座面の形ごとに、すぐ近く（CLOSE まで）の細かい立体と、その先の立体があり、目が動くたびに並べ直す。layers は、共通の組み立て（assemble.js）の layers に渡す物。
const CLOSE = 7
const EDGES = {
  round: [[[0.026, -0.065, 0.44, -45], [0.004, -0.045, 0.58, -5], [0.002, -0.02, 0.61, 20], [0.012, 0.001, 0.66, 52]], [[0.018, -0.065, 0.44, -25], [0.002, -0.032, 0.58, 5], [0.012, 0.001, 0.66, 50]]],
  slab: [[[0.022, -0.036, 0.3, -60], [0.003, -0.031, 0.5, -15], [0, -0.018, 0.7, 5], [0.003, -0.006, 0.85, 35], [0.012, 0, 1, 72]], [[0.004, -0.035, 0.45, -20], [0, -0.014, 0.7, 10], [0.012, 0, 1, 60]]]
}
export function createRims(tone, paint) {
  const seats = benches.flatMap(({ block, f, s, z, line, list }) => list.map(({ u }, i) => { const { x, y, z: h } = place(f, u, s, z); return { at: [x, y, h], turn: [-f.out[0], -f.out[1], i, line], tone: [16, 8, 0].map(k => tone(block) >> k & 255), kind: panOf(block) === PAN.slab ? 'slab' : 'round' } }))
  const pool = (geometry, size) => { for (const [name, Type, w] of [['at', Float32Array, 3], ['turn', Float32Array, 4], ['tone', Uint8Array, 3]]) geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Type(size * w), w, Type === Uint8Array)); geometry.instanceCount = 0; return geometry }
  let last = null
  const pools = Object.fromEntries(Object.entries(EDGES).map(([kind, [fine, plain]]) => [kind, [pool(rim(kind, 5, fine), 700), pool(rim(kind, 3, plain), 4200)]])), all = Object.values(pools).flat()
  return {
    layers: all.map(geometry => ({ geometry, ...paint })),
    // reach は、椅子を立体で描く距離（m）。
    setEye({ x, y }, reach) {
      if (last?.x === x && last.y === y) return
      last = { x, y }
      for (const g of all) g.instanceCount = 0
      for (const seat of seats) {
        const far = Math.hypot(seat.at[0] - x, seat.at[1] - y)
        if (far > reach || far < 0.25) continue   // 自分が座っている椅子は描かない
        const g = pools[seat.kind][+(far > CLOSE)], k = g.instanceCount
        if (k === g.attributes.at.count) continue
        for (const name of ['at', 'turn', 'tone']) g.attributes[name].array.set(seat[name], k * seat[name].length)
        g.instanceCount++
      }
      for (const g of all) for (const name of ['at', 'turn', 'tone']) { const a = g.attributes[name]; a.clearUpdateRanges(); a.addUpdateRange(0, g.instanceCount * a.itemSize); a.needsUpdate = true }
    }
  }
}
