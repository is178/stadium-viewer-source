// 作り込んだ3Dの、動かない形を貯める道具。座標はピッチ座標（m）。
import * as THREE from '../../vendor/three.used.min.js'

// 面の種類のうち、どのスタジアムでも使う物。描き方と、面ごとに持つ2つの数（uv）の意味は surface.js にある。スタジアムだけの種類は、ぶつからないように 50 から番号を付ける（日産だけは、先に作ったので 50 より小さい番号も使っている。ここに足すときは、日産の paint.js に無い番号にする）。
export const KIND = { plain: 0, concrete: 1, seat: 2, steel: 5, board: 7, glass: 8, boardBack: 12, bench: 13, step: 14, cloth: 16, sign: 17, stand: 22, loop: 23, glow: 34, prop: 37, mat: 43, flag: 44 }

// 面を貯める。info は [種類, 横, 縦]。line に並びを入れておくと、面ごとに lineNow（座席の列の通し番号）も持つ。
export class Mesher {
  constructor(PositionArray = Float32Array) {
    this.PositionArray = PositionArray
    this.capacity = 0
    this.vertices = 0; this.elements = 0; this.line = null
    this.indices = new Uint32Array(96)
    this.reserveVertices(64)
  }
  reserveVertices(extra) {
    const need = this.vertices + extra
    if (need <= this.capacity) return
    this.capacity = Math.max(need, this.capacity * 2)
    const larger = (array, Type, width) => {
      const value = new Type(this.capacity * width)
      if (array) value.set(array)
      return value
    }
    this.positions = larger(this.positions, this.PositionArray, 3)
    this.normals = larger(this.normals, Int8Array, 4)
    this.colours = larger(this.colours, Uint8Array, 4)
    this.details = larger(this.details, Float32Array, 3)
  }
  reserveIndices(extra) {
    const need = this.elements + extra
    if (need <= this.indices.length) return
    const old = this.indices
    this.indices = new Uint32Array(Math.max(need, old.length * 2))
    this.indices.set(old)
  }
  get pos() { return this.positions.subarray(0, this.vertices * 3) }
  get nor() { return this.normals.subarray(0, this.vertices * 4) }
  get col() { return this.colours.subarray(0, this.vertices * 4) }
  get info() { return this.details.subarray(0, this.vertices * 3) }
  get idx() { return this.indices.subarray(0, this.elements) }
  append(mesh) {
    this.reserveVertices(mesh.vertices); this.reserveIndices(mesh.elements)
    this.positions.set(mesh.pos, this.vertices * 3); this.normals.set(mesh.nor, this.vertices * 4)
    this.colours.set(mesh.col, this.vertices * 4); this.details.set(mesh.info, this.vertices * 3)
    for (const i of mesh.idx) this.indices[this.elements++] = this.vertices + i
    this.vertices += mesh.vertices
  }
  vertex(x, y, z, nx, ny, nz, color, kind, u, v) {
    if (this.vertices === this.capacity) this.reserveVertices(1)
    const slot = this.vertices++, i = slot * 3, j = slot * 4
    this.positions[i] = x; this.positions[i + 1] = y; this.positions[i + 2] = z
    this.normals[j] = nx; this.normals[j + 1] = ny; this.normals[j + 2] = nz
    this.colours[j] = color >> 16; this.colours[j + 1] = color >> 8 & 255; this.colours[j + 2] = color & 255; this.colours[j + 3] = 255
    this.details[i] = kind; this.details[i + 1] = u; this.details[i + 2] = v
  }
  face(a, b, c, d) {
    this.reserveIndices(6)
    const i = this.elements
    this.indices[i] = a; this.indices[i + 1] = b; this.indices[i + 2] = c
    this.indices[i + 3] = a; this.indices[i + 4] = c; this.indices[i + 5] = d
    this.elements += 6
  }
  quad(a, b, c, d, color, kind = 0, uv = [0, 0, 1, 0, 1, 1, 0, 1]) {
    let ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2]
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    const l = Math.hypot(nx, ny, nz)
    if (l < 1e-6) return
    const k = this.vertices, corners = [a, b, c, d]
    nx = nx / l * 127; ny = ny / l * 127; nz = nz / l * 127
    for (let j = 0; j < 4; j++) {
      this.vertex(corners[j][0], corners[j][1], corners[j][2], nx, ny, nz, color, kind, uv[j * 2], uv[j * 2 + 1])
      this.line?.push(this.lineNow)
    }
    this.face(k, k + 1, k + 2, k + 3)
  }
  // 中心 o から、3つの軸の向きと半分の長さで作る箱。
  box(o, ax, ay, az, color, kind = 0) {
    const p = (i, j, k) => [0, 1, 2].map(n => o[n] + i * ax[n] + j * ay[n] + k * az[n])
    const face = (a, b, c, d) => this.quad(a, b, c, d, color, kind)
    const a = p(1, -1, -1), b = p(1, 1, -1), c = p(1, 1, 1), d = p(1, -1, 1)
    const e = p(-1, -1, -1), f = p(-1, 1, -1), g = p(-1, 1, 1), h = p(-1, -1, 1)
    face(a, b, c, d); face(f, e, h, g)
    face(b, f, g, c); face(e, a, d, h)
    face(h, d, c, g); face(f, b, a, e)
  }
  // p から q への角棒。
  beam(p, q, w, color, kind = 0, h = w) {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d)
    if (l < 1e-6) return
    let s = [-d[1], d[0], 0], n = Math.hypot(...s)
    s = n < l * 1e-3 ? [1, 0, 0] : s.map(v => v / n)
    const t = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]].map(v => v / l * h / 2)
    s = s.map(v => v * w / 2)
    const at = (e, i, j) => [0, 1, 2].map(k => e[k] + i * s[k] + j * t[k])
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    const start = corners.map(([i, j]) => at(p, i, j)), end = corners.map(([i, j]) => at(q, i, j))
    for (let side = 0; side < 4; side++) {
      const next = (side + 1) % 4, k = this.vertices * 4
      this.quad(start[side], start[next], end[next], end[side], color, kind)
      // 手すりは、角の向きを外へ振って、丸い管に見せる。
      if ((kind === KIND.steel || kind === KIND.loop) && this.vertices * 4 > k) [corners[side], corners[next], corners[next], corners[side]].forEach(([a, b], c) => { for (let e = 0; e < 3; e++) this.normals[k + c * 4 + e] = (a * s[e] * 2 / w + b * t[e] * 2 / h) * 89 })
    }
  }
  // p から q への丸い管。r は半径。
  tube(p, q, r, color, kind = 0, n = 8) {
    const d = [0, 1, 2].map(k => q[k] - p[k]), l = Math.hypot(...d), flat = Math.hypot(d[0], d[1])
    if (l < 1e-6) return
    const s = flat < l * 1e-3 ? [1, 0, 0] : [-d[1] / flat, d[0] / flat, 0], t = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]].map(v => v / l), k0 = this.vertices
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2, cos = Math.cos(a), sin = Math.sin(a), v = [0, 1, 2].map(k => s[k] * cos + t[k] * sin)
      for (const e of [p, q]) this.vertex(e[0] + v[0] * r, e[1] + v[1] * r, e[2] + v[2] * r, v[0] * 127, v[1] * 127, v[2] * 127, color, kind, 0, 0)
      if (i < n) this.face(k0 + i * 2, k0 + i * 2 + 2, k0 + i * 2 + 3, k0 + i * 2 + 1)
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3))
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.nor), 4, true))
    g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.col), 4, true))
    g.setAttribute('info', new THREE.BufferAttribute(new Float32Array(this.info), 3))
    if (this.line) g.setAttribute('line', new THREE.BufferAttribute(new Float32Array(this.line), 1))
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.idx), 1))
    return g
  }
}

// 形の中にある、面の種類。
export const kindsIn = g => new Set(g.attributes.info.array.filter((_, i) => i % 3 === 0))

// 目の近くに並べる椅子の立体を、箱から作る（crowd.js の chair.models に渡す）。原点は人の足もとで、x は右、y はピッチの方、z は上。
// 箱は [中心, 半分の大きさ, 部品（0 は椅子の色、1 は黒い樹脂）, 明るさ（1 が明るい）]。
export function boxes(list) {
  const pos = [], nor = [], info = [], idx = []
  for (const [o, h, part, bright] of list) for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
    const [i, j] = [(k + 1) % 3, (k + 2) % 3], at = pos.length / 3
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [...o]; p[k] += s * h[k]; p[i] += a * h[i]; p[j] += b * h[j]; pos.push(...p); nor.push(...[0, 1, 2].map(v => v === k ? s : 0)); info.push(part, bright) }
    idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
  }
  const g = new THREE.BufferGeometry()
  for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['info', info, 2]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), size))
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1))
  return g
}

// 動かない形を、方角と高さで小分けにする。画面の外の区画は描かずに済み、手前の区画から順に描ける。floors は、分け目の高さ（m）。
// 穴を開けて描く種類（HOLED）は、奥の面の計算を省けないので、ほかの面と分ける。split は、画面を広く占めるので、描く式も分ける種類の組の並び。
// 返す物の group は、同じ式で描く区画の番号、kinds は、中にある種類。
const SECTORS = 20, HOLED = new Set([KIND.seat, KIND.bench, KIND.cloth, KIND.stand, KIND.mat, KIND.flag])
export function chunks(g, floors, split = []) {
  const { position: { array: P }, info: { array: I } } = g.attributes, X = g.index.array
  const parts = [], list = [], order = P.length<65535*3?new Uint16Array(X.length):new Uint32Array(X.length), chunkKeys = new Uint32Array(X.length / 3)
  const heights = floors.map(h => h * 3), groups = [], bins = []
  const groupOf = kind => (HOLED.has(kind) ? 8 : 0) + split.findIndex(kinds => kinds.includes(kind)) + 1
  for (let t = 0; t < X.length; t += 3) {
    const a = X[t] * 3, b = X[t + 1] * 3, c = X[t + 2] * 3
    const ax = P[a], bx = P[b], cx = P[c], ay = P[a + 1], by = P[b + 1], cy = P[c + 1], az = P[a + 2], bz = P[b + 2], cz = P[c + 2]
    const x = ax + bx + cx, y = ay + by + cy, z = az + bz + cz
    const sector = Math.floor((Math.atan2(y, x) / Math.PI / 2 + 0.5) * SECTORS) % SECTORS
    let floor = 0
    for (let i = 0; i < heights.length; i++) if (z > heights[i]) floor++
    const kind = I[a], group = groups[kind] ??= groupOf(kind), key = (sector * 4 + floor) * 16 + group
    let chunk = bins[key]
    if (!chunk) {
      chunk = { key, count: 0, kinds: new Set(), lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }
      parts.push(chunk); bins[key] = chunk
    }
    chunkKeys[t / 3] = key; chunk.count += 3; chunk.kinds.add(kind)
    const { lo, hi } = chunk
    lo[0] = Math.min(lo[0], ax, bx, cx); hi[0] = Math.max(hi[0], ax, bx, cx)
    lo[1] = Math.min(lo[1], ay, by, cy); hi[1] = Math.max(hi[1], ay, by, cy)
    lo[2] = Math.min(lo[2], az, bz, cz); hi[2] = Math.max(hi[2], az, bz, cz)
  }

  const color=g.attributes.color, rows=g.attributes.line
  if(color?.itemSize===4 && color.normalized && color.array instanceof Uint8Array
    && parts.every(bin=>[...bin.kinds].every(k=>Number.isInteger(k)&&k>=0&&k<255))){
    const f=new Float32Array(2*color.count), c=color.array
    for(let j=0;j<color.count;j++){
      c[4*j+3]=I[3*j]
      f[2*j]=I[3*j+1]; f[2*j+1]=I[3*j+2]
    }
    g.setAttribute('info',new THREE.BufferAttribute(f,2))
  }
  if(rows&&rows.array.every(n=>n>=0&&n<65536&&(n|0)===n))g.setAttribute('line',new THREE.BufferAttribute(new Uint16Array(rows.array),1))
  const index = new THREE.BufferAttribute(order,1); let at=0
  for (const chunk of parts) {
    const { key, count, kinds, lo, hi } = chunk
    chunk.next = at
    const part = new THREE.BufferGeometry(), centre = lo.map((v, k) => (v + hi[k]) / 2), radius = Math.hypot(...hi.map((v, k) => v - centre[k]))
    for (const name in g.attributes) part.setAttribute(name, g.attributes[name])
    part.setIndex(index); part.setDrawRange(at, count); at += count
    part.boundingSphere = { center: new THREE.Vector3(-centre[0], centre[1], centre[2]), radius }   // 描くときの座標は、x が逆
    list.push({ part, centre, radius, lo, hi, holed: (key >> 3) % 2 === 1, group: key % 16, kinds })
  }
  for (let t = 0; t < X.length; t += 3) {
    const chunk = bins[chunkKeys[t / 3]], j = chunk.next
    order[j] = X[t]; order[j + 1] = X[t + 1]; order[j + 2] = X[t + 2]
    chunk.next += 3
  }
  return list
}
