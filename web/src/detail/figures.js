import { layout } from './figure-layout.js'
import { outfit, rounding, tailor } from './figure-parts.js'
import * as THREE from '../../vendor/three.used.min.js'

// 基本の符号は tools/figures/lib/pack.mjs と共通。中距離で共有する頂点は末尾の transfer で読む。
export const NEW=0, NEXT=1, PREV=2, FAR=3, NONE=4

const sign = v => v<0 ? -1 : 1
// 向き(長さ1)を 0〜255 の2つの数にする／戻す
export function toOct(x,y,z) {
  const s = Math.abs(x)+Math.abs(y)+Math.abs(z) || 1
  let u = x/s, v = y/s
  if (z<0) [u,v] = [(1-Math.abs(v))*sign(u),(1-Math.abs(u))*sign(v)]
  return [Math.round(u*127)+128,Math.round(v*127)+128]
}
export function fromOct(a,b) {
  let x = (a-128)/127, y = (b-128)/127
  const z = 1-Math.abs(x)-Math.abs(y)
  if (z<0) [x,y] = [(1-Math.abs(y))*sign(x),(1-Math.abs(x))*sign(y)]
  const l = Math.sqrt(x*x+y*y+z*z) || 1
  return [x/l,y/l,z/l]
}

// 面から求めた頂点の向き。保存してある向きは、これとの差だけ
export function faceNormals(position,index) {
  const n = new Float64Array(position.length)
  for (let i=0;i<index.length;i+=3) {
    const a = index[i]*3, b = index[i+1]*3, c = index[i+2]*3, p = position
    const ux = p[b]-p[a], uy = p[b+1]-p[a+1], uz = p[b+2]-p[a+2]
    const vx = p[c]-p[a], vy = p[c+1]-p[a+1], vz = p[c+2]-p[a+2]
    const x = uy*vz-uz*vy, y = uz*vx-ux*vz, z = ux*vy-uy*vx
    for (const v of [a,b,c]) { n[v]+=x; n[v+1]+=y; n[v+2]+=z }
  }
  return n
}

// 三角形を1枚ずつ、となりの辺に継ぎ足していく。書く側と読む側が同じ順にたどる
export class Rim {
  constructor() { this.stack = [] }
  link(a,b) { if (a) a.next = b; if (b) b.prev = a }
  add(a,b,far) { const e = {a,b,far,live:true,prev:null,next:null}; this.stack.push(e); return e }
  seed(a,b,c) {
    const e = [this.add(a,b,c),this.add(b,c,a),this.add(c,a,b)]
    this.link(e[0],e[1]); this.link(e[1],e[2]); this.link(e[2],e[0])
  }
  pop() {
    while (this.stack.length) { const e = this.stack.pop(); if (e.live) { e.live = false; return e } }
    return null
  }
  // 辺 e の外側に三角形 (b,a,c) を足した後の縁
  grow(e,op,c) {
    const {a,b,prev,next} = e
    if (op===NEXT) { next.live = false; const k = this.add(a,c,b); this.link(prev,k); this.link(k,next.next) }
    else if (op===PREV) { prev.live = false; const k = this.add(c,b,a); this.link(prev.prev,k); this.link(k,next) }
    else { const k = this.add(a,c,b), l = this.add(c,b,a); this.link(prev,k); this.link(k,l); this.link(l,next) }
  }
}

class Reader {
  constructor(bytes,sizes) { this.bytes = bytes; this.at = []; let o = 0; for (const s of sizes) { this.at.push(o); o += s } }
  take(s) { return this.bytes[this.at[s]++] }
  signed(s) { const v = this.take(s)|this.take(s+1)<<8; return v&1 ? -(v+1>>1) : v>>1 }
}
// 流れの番号
export const S = {op:0,ref:1,x:3,y:5,z:7,nu:9,nv:10,dark:11,part:12,count:13}

function readMesh(r,{vertices,triangles,step}) {
  const grid = new Int32Array(vertices*3), dark = new Uint8Array(vertices), part = new Uint8Array(vertices), index = new Uint16Array(triangles*3)
  let nv = 0, nt = 0, kind = 0
  const fresh = (a,b,d) => {
    const v = nv++
    if(step<0)return v
    for (let i=0;i<3;i++) {
      const guess = d>=0 ? grid[a*3+i]+grid[b*3+i]-grid[d*3+i] : a>=0 ? grid[a*3+i] : 0
      grid[v*3+i] = guess+r.signed(S.x+i*2)
    }
    const near = b>=0 ? dark[a]+dark[b]>>1 : a>=0 ? dark[a] : 32
    dark[v] = near+r.take(S.dark)&63
    part[v] = kind
    return v
  }
  const old = () => nv-1-(r.take(S.ref)|r.take(S.ref+1)<<8)
  const put = (a,b,c) => { index[nt++] = a; index[nt++] = b; index[nt++] = c }
  while (nt<triangles*3) {
    kind = r.take(S.part)
    const rim = new Rim(), last = nv-1, v = []
    for (let i=0;i<3;i++) v.push(r.take(S.op)===NEW ? fresh(i ? v[i-1] : last,-1,-1) : old())
    put(...v); rim.seed(...v)
    for (let e;(e=rim.pop());) {
      const op = r.take(S.op)
      if (op===NONE) continue
      const c = op===NEW ? fresh(e.a,e.b,e.far) : op===NEXT ? e.next.b : op===PREV ? e.prev.a : old()
      put(e.b,e.a,c); rim.grow(e,op,c)
    }
  }
  if(step<0)return {index,vertices,step}
  const position = new Float32Array(vertices*3), normal = new Float32Array(vertices*3), info = new Float32Array(vertices*2)
  const face = faceNormals(grid,index)
  for (let v=0;v<vertices;v++) {
    const i = v*3, [a,b] = toOct(face[i],face[i+1],face[i+2])
    normal.set(fromOct(a+r.take(S.nu)&255,b+r.take(S.nv)&255),i)
    for (let k=0;k<3;k++) position[i+k] = grid[i+k]*step
    info[v*2] = part[v]; info[v*2+1] = dark[v]/63
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.BufferAttribute(position,3))
  g.setAttribute('normal',new THREE.BufferAttribute(normal,3))
  g.setAttribute('info',new THREE.BufferAttribute(info,2))
  g.setIndex(new THREE.BufferAttribute(index,1))
  g.computeBoundingSphere()
  return g
}

export async function decodeFigures(buffer) {
  const plain = new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('deflate-raw')))
  const bytes = new Uint8Array(await plain.arrayBuffer())
  const head = new DataView(bytes.buffer).getUint32(0,true)
  const {sizes,items} = layout(JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+head))))
  const r = new Reader(bytes.subarray(4+head),sizes)
  const out = {people:[],players:[],heads:null,seats:{},post:null}
  for (const {group,name,pose,arms,head,lods} of items) {
    const made=lods.map(m=>readMesh(r,m))
    const tags=head?.fix
    if(tags){
      let j=0
      for(const t of tags){j+=t>>4;made[0].attributes.info.setX(j,t&15)}
    }
    if (group==='people') out.people.push({name,pose,arms,head,lods:made})
    else if (group==='players') out.players.push({name,head,lods:made})
    else if (group==='head') out.heads = made   // 全員で使い回す頭。細かい順に3つ
    else if(group==='component')(out.parts??={})[name]=made[0]
    else if (group==='seats') out.seats[name] = made
    else out.post = made
  }
  if(out.parts){
    const all=[...out.people,...out.players]
    for (const [i, person] of all.entries()) {
      rounding(THREE, person.lods[0], person.head.loc)
      person.lods[0] = outfit(THREE, person.lods[0], out.parts, person.head, i)
    }
    delete out.parts
    out.dressed=tailor(THREE,all,out.heads)
    for(const p of out.people)p.lods[1]=transfer(THREE,r,...p.lods)
  }
  return out
}

// 前の列の観客・選手・椅子・手すりの立体を読み込む
const requests = new WeakMap()
export function loadFigures(renderer) {
  if (!renderer) return readFigures()
  if (!requests.has(renderer)) requests.set(renderer, readFigures())
  return requests.get(renderer)
}
async function readFigures() {
  const res = await fetch(new URL('../../assets/figures.bin',import.meta.url))
  if (!res.ok) throw Error('figures.bin '+res.status)
  return decodeFigures(await res.arrayBuffer())
}

// 中距離用の形は、近景の頂点番号と3軸の差分で格納する。
// 近景の服・靴・頭の処理を終えた後で、同じ位置・色・向きを参照する。
function transfer(THREE,r,high,{index,vertices,step}){
 const low=new THREE.BufferGeometry()
 const a=high.attributes
 for(const [name,k]of [['position',3],['normal',3],['info',2]])low.setAttribute(name,new THREE.BufferAttribute(new Float32Array(vertices*k),k))
 low.setAttribute('weave',new THREE.BufferAttribute(new Int16Array(vertices*2),2,true))
 const b=low.attributes
 for(let j=0;j<vertices;j++){
  const v=r.take(13)+256*r.take(14)
  b.normal.copyAt(j,a.normal,v)
  b.info.copyAt(j,a.info,v)
  if(a.info.getX(v)>1.5)b.weave.copyAt(j,a.weave,v)
  for(let k=0;k<3;k++){
   const q=r.take(15+k)
   b.position.array[j*3+k]=a.position.array[v*3+k]-step*(q>127?q-256:q)
  }
 }
 low.setIndex(new THREE.BufferAttribute(index,1))
 low.computeBoundingSphere()
 return low
}
