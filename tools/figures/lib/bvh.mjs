// 三角形の箱の木。光線が当たるか、いちばん近い面はどこか、を調べる
export class Bvh {
  constructor(pos,tri) {
    this.pos=pos; this.tri=tri
    const n=tri.length/3,c=new Float64Array(n*3),order=Int32Array.from({length:n},(_,i)=>i)
    for (let t=0;t<n;t++) for (let a=0;a<3;a++) c[t*3+a]=(pos[tri[t*3]*3+a]+pos[tri[t*3+1]*3+a]+pos[tri[t*3+2]*3+a])/3
    this.order=order; this.box=[]; this.node=[]
    const build=(s,e)=>{
      const id=this.node.length/3; this.node.push(0,0,0)
      const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9],cb=[1e9,1e9,1e9,-1e9,-1e9,-1e9]
      for (let i=s;i<e;i++) for (let a=0;a<3;a++) {
        const t=order[i]
        for (let v=0;v<3;v++) { const p=pos[tri[t*3+v]*3+a]; if (p<b[a]) b[a]=p; if (p>b[a+3]) b[a+3]=p }
        const q=c[t*3+a]; if (q<cb[a]) cb[a]=q; if (q>cb[a+3]) cb[a+3]=q
      }
      this.box.push(...b)
      if (e-s<=4) { this.node[id*3]=-1; this.node[id*3+1]=s; this.node[id*3+2]=e; return id }
      let ax=0; for (let a=1;a<3;a++) if (cb[a+3]-cb[a]>cb[ax+3]-cb[ax]) ax=a
      const part=Array.from(order.subarray(s,e)).sort((x,y)=>c[x*3+ax]-c[y*3+ax]||x-y)
      order.set(part,s)
      const m=(s+e)>>1,l=build(s,m),r=build(m,e)
      this.node[id*3]=l; this.node[id*3+1]=r
      return id
    }
    if (n) build(0,n)
    this.box=Float64Array.from(this.box); this.node=Int32Array.from(this.node); this.stack=new Int32Array(128)
  }
  // 当たった距離。無ければ Infinity
  cast(ox,oy,oz,dx,dy,dz,max,any=true) {
    if (!this.node.length) return Infinity
    const {box,node,order,tri,pos,stack}=this,ix=1/dx,iy=1/dy,iz=1/dz
    let sp=0,best=max; stack[sp++]=0
    while (sp) {
      const id=stack[--sp],b=id*6
      let a=(box[b]-ox)*ix,c=(box[b+3]-ox)*ix,t0=Math.min(a,c),t1=Math.max(a,c)
      a=(box[b+1]-oy)*iy; c=(box[b+4]-oy)*iy; t0=Math.max(t0,Math.min(a,c)); t1=Math.min(t1,Math.max(a,c))
      a=(box[b+2]-oz)*iz; c=(box[b+5]-oz)*iz; t0=Math.max(t0,Math.min(a,c)); t1=Math.min(t1,Math.max(a,c))
      if (t1<Math.max(t0,0)||t0>best) continue
      if (node[id*3]>=0) { stack[sp++]=node[id*3]; stack[sp++]=node[id*3+1]; continue }
      for (let i=node[id*3+1];i<node[id*3+2];i++) {
        const t=order[i]*3,A=tri[t]*3,B=tri[t+1]*3,C=tri[t+2]*3
        const e1x=pos[B]-pos[A],e1y=pos[B+1]-pos[A+1],e1z=pos[B+2]-pos[A+2]
        const e2x=pos[C]-pos[A],e2y=pos[C+1]-pos[A+1],e2z=pos[C+2]-pos[A+2]
        const px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz
        if (Math.abs(det)<1e-14) continue
        const inv=1/det,sx=ox-pos[A],sy=oy-pos[A+1],sz=oz-pos[A+2],u=(sx*px+sy*py+sz*pz)*inv
        if (u<0||u>1) continue
        const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=(dx*qx+dy*qy+dz*qz)*inv
        if (v<0||u+v>1) continue
        const d=(e2x*qx+e2y*qy+e2z*qz)*inv
        if (d>1e-6&&d<best) { if (any) return d; best=d }
      }
    }
    return best<max?best:Infinity
  }
  // いちばん近い面。{t,d2,w:[重み3つ]}
  nearest(x,y,z,max,ok) {
    const {box,node,order,tri,pos}=this,stack=[0]
    let best=max*max,hit=null
    const far=id=>{ let s=0; const p=[x,y,z]; for (let a=0;a<3;a++) { const d=Math.max(box[id*6+a]-p[a],0,p[a]-box[id*6+a+3]); s+=d*d } return s }
    while (stack.length) {
      const id=stack.pop(); if (far(id)>=best) continue
      if (node[id*3]>=0) { const l=node[id*3],r=node[id*3+1]; far(l)<far(r)?stack.push(r,l):stack.push(l,r); continue }
      for (let i=node[id*3+1];i<node[id*3+2];i++) {
        const t=order[i]; if (ok&&!ok(t)) continue
        const w=closest(pos,tri[t*3]*3,tri[t*3+1]*3,tri[t*3+2]*3,x,y,z)
        if (w[3]<best) { best=w[3]; hit={t,d2:w[3],w} }
      }
    }
    return hit
  }
}
function closest(P,a,b,c,x,y,z) {
  const ab=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],ac=[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]],ap=[x-P[a],y-P[a+1],z-P[a+2]]
  const D=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2]
  const out=(u,v,w)=>{ const e=[0,1,2].map(i=>P[a+i]*u+P[b+i]*v+P[c+i]*w-[x,y,z][i]); return [u,v,w,D(e,e)] }
  const d1=D(ab,ap),d2=D(ac,ap); if (d1<=0&&d2<=0) return out(1,0,0)
  const bp=[x-P[b],y-P[b+1],z-P[b+2]],d3=D(ab,bp),d4=D(ac,bp); if (d3>=0&&d4<=d3) return out(0,1,0)
  const vc=d1*d4-d3*d2; if (vc<=0&&d1>=0&&d3<=0) { const v=d1/(d1-d3); return out(1-v,v,0) }
  const cp=[x-P[c],y-P[c+1],z-P[c+2]],d5=D(ab,cp),d6=D(ac,cp); if (d6>=0&&d5<=d6) return out(0,0,1)
  const vb=d5*d2-d1*d6; if (vb<=0&&d2>=0&&d6<=0) { const w=d2/(d2-d6); return out(1-w,0,w) }
  const va=d3*d6-d5*d4; if (va<=0&&d4-d3>=0&&d5-d6>=0) { const w=(d4-d3)/((d4-d3)+(d5-d6)); return out(0,1-w,w) }
  const s=1/(va+vb+vc); return out(va*s,vb*s,vc*s)
}
