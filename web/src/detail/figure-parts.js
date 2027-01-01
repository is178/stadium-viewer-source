// 読み込み時に、21体で使い回す靴と髪、襟や首の境目を組み立てる。
// 髪型の番号と姿勢は figures.bin 内の人物の順序に対応する。
export function outfit(T,g,parts,head,i){
 const {shoe,cut,loc:l}=head
 const hair=cut===-1?null:parts['fall'+i]??groom(T,cut,i===13,i),feet=i<17?parts.shoe:parts.boot
 if(hair&&!hair.stroke){
  const {info,position}=hair.attributes
  if(i===2){
   for(let j=0;j<position.count;j++){
    const x=position.getX(j),y=position.getY(j),z=position.getZ(j)
    const ang=Math.atan2(x,y+.01),t=Math.min(1,Math.max(0,(.073-z)/.063))
    const edge=t*t*(3-2*t)*.72
    const relief=.0049*Math.sin(8*ang+i)+.0028*Math.cos(14*ang)+.0016*Math.sin(23*ang)
    const bend=.065
    position.setXYZ(j,x*(1-bend*edge)+Math.sin(ang)*relief*.49*edge,y+.0037*edge,z+edge*(1.5*relief-.005))
   }

  }
  if(cut===2){
   // Move the weight of the bob to the cheeks. Carry the bend through
   // the hair coordinates and the facial strands at the temple.
   for(let j=0;j<position.count;j++){
    const x=position.getX(j),y=position.getY(j),z=position.getZ(j)
    const crown=Math.exp(-(((z-.148)/.046)**2)),front=Math.max(0,Math.min(1,(y-.034)/.051))
    const sides=Math.max(0,Math.min(1,(.113-z)/.118))
    const part=Math.exp(-(((x-.037)/.024)**2)-(((z-.168)/.022)**2))*front
    const arc=Math.cos(73*x+z*19)*.0011+Math.sin(126*x-27*z)*.00075
    position.setXYZ(j,x+arc*front*crown+(i===10?-.005:.003)*sides,
     y+.0081*part-crown*front*(i===10?.0059:.0043)+front*arc,
     z-.0082*part+front*crown*(i===2?-.003:.001)+sides*(i===10?.0034:0))
   }
   hair.computeVertexNormals()
  }
  const stroke=[]
  for(let j=0;j<position.count;j++){
    const z=position.getZ(j)
    const x=position.getX(j),y=position.getY(j)
    const yoke=Math.min(1,Math.max(0,(y-.018)/.066))
    const sweep=(i===10?.52:.41)*yoke*yoke*(3-2*yoke)*Math.min(.111,.216-z)
    const a=cut===2?Math.atan2(x-.024+sweep,y+.014):Math.atan2(x+.009,y+.029+(z<.025?.24*(.025-z):0))
    const r=Math.min(.55,.105+(.218-z)*1.93)
    stroke.push(Math.sin(a)*r,Math.cos(a)*r)
    info.setY(j,.785+.027*Math.cos(6*a)+.013*Math.sin(21*a))
  }
  hair.stroke=stroke
 }
 const wisps=hair&&(cut===2||cut===3||i===8)?fringe(T,i,cut,hair.attributes.position):null
 const count=(wisps?.attributes.position.count||0)+g.attributes.position.count+(hair?.attributes.position.count||0)+feet.attributes.position.count*2
 const idx=new Uint16Array((wisps?.index.count||0)+g.index.count+2*feet.index.count+(hair?.index.count||0))
 const pos=new Float32Array(count*3),nor=new Float32Array(count*3),info=new Float32Array(count*2)
 const out=new T.BufferGeometry()
 idx.set(g.index.array);pos.set(g.attributes.position.array);nor.set(g.attributes.normal.array);info.set(g.attributes.info.array)
 let id=g.attributes.position.count,off=g.index.count
 function append(m,side,origin,f,quaternion){
  const a=m.attributes,t=m.index.array,flip=side<0,v=new T.Vector3()
  for(let j=0;j<t.length;j+=3){
   idx[off++]=t[j]+id;idx[off++]=t[j+(flip?2:1)]+id;idx[off++]=t[j+(flip?1:2)]+id
  }
  const diff=i>=17||i===5?0:.078*(f-1)
  for(let j=0;j<a.position.count;j++,id++){
    v.fromBufferAttribute(a.position,j)
    v.x*=side;v.multiplyScalar(f)
    if(m===feet){
      v.z+=diff*(1-Math.min(1,Math.max(0,(v.z/f+.068)/.092)))
    }
    v.applyQuaternion(quaternion).add(origin).toArray(pos,3*id)
    v.fromBufferAttribute(a.normal,j);v.x*=side;v.applyQuaternion(quaternion).toArray(nor,3*id)
    info[id*2]=a.info.getX(j);info[id*2+1]=a.info.getY(j)
  }
 }
 for(const h of [hair,wisps])if(h)append(h,i===10?-1:1,new T.Vector3(...l),l[3],new T.Vector4(...l.slice(4,8)))
 for(const k of [1,6]){
   const a=-shoe[k+3]*Math.PI/360,b=-shoe[k+4]*Math.PI/360
   const q=new T.Vector4(Math.cos(b)*Math.sin(a),Math.sin(b)*Math.sin(a),Math.sin(b)*Math.cos(a),Math.cos(b)*Math.cos(a))
   append(feet,k===1?1:-1,new T.Vector3(...shoe.slice(k,k+3)),shoe[0],q)
 }
 for(const [key,a,n] of [['position',pos,3],['normal',nor,3],['info',info,2]])out.setAttribute(key,new T.BufferAttribute(a,n))
 out.setIndex(new T.BufferAttribute(idx,1));out.computeBoundingSphere()
 if(hair?.stroke)out.stroke=[g.attributes.position.count,wisps?hair.stroke.concat(wisps.stroke):hair.stroke]
 return out
}
function fringe(T,i,cut,a){
 const tied=cut===3,bob=cut===2,long=i===8
 const {abs,sin,cos,atan2,min,max,sqrt,PI}=Math
 const pos=[],I=[],uv=[],index=[]
 const ribbon=(width,guide,weight=2.17)=>{
   let last
   for(const t of [0,.32,.59,.81,1]){
     const [x,y,z,az,run]=guide(t)
     const w=width*(1-t**weight)*(.87+.28*sin(PI*t))
     const cur=pos.length/3
     for(const side of t===1?[0]:[-1,1]){
       const k=az+side*.009*width
       pos.push((x+cos(az)*w*side)*.001,(y-sin(az)*w*side)*.001,z*.001)
       I.push(1,.871-.084*t-.049*side)
       uv.push(run*sin(k),run*cos(k))
     }
     if(last!==undefined){
       index.push(last,last+1,cur)
       if(t!==1)index.push(cur,last+1,cur+1)
     }
     last=cur
   }
 }
 if(bob){
  // Sweep from the part across the forehead. Short hairs emerge from
  // the same part, rather than beginning at a height inferred per strand.
  const full=i===2,count=full?26:23
  for(let j=0;j<count;j++){
   const v=j/(count-1),n=sin(16.35*j+1),m=cos(7.11*j+3)
   const clump=cos(v*21+1)+.33*cos(v*51+.4)
   const start=full?22-27*v:25-34*v
   const tip=full?19-76*v+1.25*n:26-85*v+1.55*n
   const fall=(full?146-51*v-5*sin(3.77*v):155-62*v+1.1*sin(4.33*v))+2.7*n+2.32*clump+1.4*m
   const lift=full?9.7:8.6
   const large=j%3!==1
   ribbon((large?(full?3.02:2.35):.96)+.45*m,t=>{
    const z=184-t*(184-fall)+n*1.35
    const x=start+(tip-start)*(t*(.69+.31*t))+n*1.3*sin(5*t)+4.1*sin(t*PI)+1.92*clump*t*t
    const y=95.42-.00695*x*x-.00000097*x**4-.0051*max(0,z-103)**2+
      (lift+.98*m+1.12*clump)*sin(t*2.59)+.64*n+1.36+2.6*t-11*(1-t)**4
    const a=atan2(x-24+.44*min(118,216-z),y+14)
    return [x,y,z,a,.105+(218-z)*.00193]
   },large?3.74:2.2)
  }
 }
 const count=bob?0:tied?14:16
 for(let j=0;j<count;j++){
  const s=31*i+j*13.81,r=sin(s),v=cos(s*1.971),l=sin(s*2.17+2)
  let root=(j/(count-1)-.5)*(bob?76:96)+2*r
  if(tied||long)root=Math.sign(root)*(abs(root)*.7+12)
  let h=158,fit=300
  for(let k=0;k<a.count;k++){
    const x=1000*a.getX(k),y=1000*a.getY(k),z=1000*a.getZ(k)
    const f=z+2.26*abs(x-root)
    if(fit>f&&abs(x-root)<13&&y>85-.007*x*x&&z>104){fit=f;h=z}
  }
  if(fit===300)continue
  const span=min(h-106,(bob?11:15)+5*r+2*l)
  const curl=(bob?-1:Math.sign(root))*(.52+.18*v)
  ribbon(.84*(1+l*.48),t=>{
   const z=h+23*(1-t)**2-span*t
   const x=root+curl*(h-z)+v*2.3*sin(t*4.1)
   const y=96-.0065*x*x-.00000086*x**4-.00573*max(0,z-103)**2+5.4*sin(t*3.22)+1.44*l-17*(1-t)**5
   return [x,y,z,atan2(root+span*curl,110),.37+.17*t]
  })
 }
 if(tied||long){
  for(const side of [-1,1])for(let j=0;j<9;j++){
    const q=i*.771+j*11+side,h=sin(q),l=cos(q*3.27)
    const r=j/8
    ribbon(1.73+1.47*r+1.16*l,t=>{
     const z=138+5*l-t*(57+27*r+11*h+(long?23:0))
     const y=56-29*r+5*h-(13+14*r)*t+9*t*t+5*l*sin(5*t)
     const x=side*(62+12*r+(13+4*h)*sin(t*2.6)-6*(1-t)**3+1.9*l)
     return [x,y,z,side*(.89+.56*r),.38+.16*t]
    })
  }
 }
 if(bob){
  // Follow the edge of the bob, including the exposed ear on the short side.
  const P=[]
  for(let k=0;k<a.count;k++){
   const x=1000*a.getX(k),y=1000*a.getY(k)+9,z=1000*a.getZ(k)
   P.push([atan2(x,y),Math.hypot(x,y),z])
  }
  for(let j=0;j<43;j++){
   const q=j*2.45+i,random=sin(q),wave=cos(3.27*q)
   const side=j<22?1:-1
   const az=side*(.753+(j%22)*.109+random*.033)
   const sector=P.filter(t=>abs(t[0]-az)<.236)
   const low=min(...sector.map(t=>t[2]+77*abs(t[0]-az)))
   if(low>53||i===10&&az<0&&az>-.948)continue
   const fall=86+13*wave,drift=(.072+.024*random)*side
   const shape=t=>{
     const z=low+fall*(1-t)
     const u=az+drift*(t-.79)-.028*sin(t*4+q)
     const candidates=sector.map(([a,r,h])=>r-.47*abs(h-z)-52*abs(a-u))
     return max(...candidates)
   }
   const A=shape(0),B=shape(.53)+4.8,C=shape(.94)+4.4
   const drop=8+4.3*wave+2.6*random
   ribbon(2.36+.79*random+.63*wave,t=>{
     const u=az+drift*(t-.79)-.028*sin(t*4+q)
     const r=A*(1-t)+C*t+(B-(A+C)*.5)*4*t*(1-t)-6*(1-t)**3
     const z=low+fall*(1-t)-drop*t*t
     return [sin(u)*r,cos(u)*r-9,z,u,.339+.186*t]
   })
  }
 }
 const m=new T.BufferGeometry()
 m.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3))
 m.setAttribute('info',new T.BufferAttribute(new Float32Array(I),2))
 m.setIndex(new T.BufferAttribute(new Uint16Array(index),1))
 m.computeVertexNormals()
 m.stroke=uv
 return m
}
function groom(T,id,standing,actor=id){
 const {sin:S,cos:C,abs:A,PI,acos,min,max,sqrt}=Math
 const tied=id===3,N=id===7?38:id===3?44:46
 const tau=PI*2
 const m=new T.BufferGeometry(),pos=[],info=[],tri=[],uv=[]
 const put=(p,a,t,l)=>{
   const j=pos.length/3
   pos.push(...p.map(x=>x*.001));info.push(1,l);uv.push(t*S(a),t*C(a));return j
 }
 const gauss=(x,s)=>Math.exp(-(x*x)/(s*s))
 const step=(a,b,v)=>{let x=min(1,max(0,(v-a)/(b-a)));return x*x*(3-2*x)}
 const buzz=actor===19||actor===7
 const loose=id===1||actor===5||actor===14
 // part, fringe line, opening at part, lift, width over ear, length at nape,
 // separation of locks and root direction. Distances in millimetres.
 const [joint,line,gap,loft,full,nape,rough,sweep]={
   0:[.65,133,23,16,7,27,.60,.671],
   1:[-.19,112,9,24,14,13,1.45,-.28],
   5:[.17,116,10,13,10,23,.83,.39],
   7:[-.48,151,6,7,3,36,.18,-.18],
   11:[.045,103,45,23,14,17,.65,.075],
   12:[-.52,149,11,22,6,32,.72,-.59],
   14:[.35,123,14,22,11,25,1.32,.26],
   15:[-.24,152,7,11,5,43,.55,.38],
   16:[.52,118,23,16,12,19,.51,.64],
   17:[-.56,146,12,14,4,39,.83,-.19],
   18:[-.28,117,34,23,11,22,1.15,-.22],
   19:[.02,151,1,6,3,41,.14,-.02],
   20:[.37,140,16,14,4,32,.96,.44]
 }[actor]||[]
 const clipped=full<6,fluffy=step(3,13,full)
 function tapered(a,t,extra,drop){
  const angle=Math.atan2(S(a),C(a)),w=A(angle),u=angle-joint,f=step(1.33,.72,w),y=C(a)
  const k=min(1,t),behind=step(1.66,2.41,w)
  const split=gauss(u,.18+gap*.002)
  const bangs=(line+gap*split+(7*fluffy-4)*S(5*a+actor)+rough*(3.3*S(9*a+actor)+2.2*C(17*a-actor)+2*C(11*a+8*t)))
  const ear=gauss(w-1.58,.246)
  const crownBack=gauss(w-2.97,.63)
  let low=nape+(50-nape)*step(2.78,1.87,w)+54*ear-15*gauss(w-1.34,.115)+14*gauss(w-1.146,.175)
  low+=4.8*S(5*a+actor)+2.62*S(14*a+2)+2*rough*C(21*a+actor)
  low+=step(1.389,clipped?.86:1.014,w)*(bangs-low)
  low+=behind*(5.1-10.4*crownBack-2.56*clipped)+fluffy*4.28*S(4*a-actor)
  low-=drop+7.86*fluffy*behind*gauss(w-2.27,.275)
  const end=acos(min(.96,(low-101)/105))
  // Keep rows near the top at the same radius to avoid stretching
  // the part into the nape. Length varies towards the ends.
  const theta=1.24*k+(end-1.24)*k**1.48
  const z0=101+105*C(theta)
  const lift=step(.015,.38,k)*(1-step(.76,1,k))
  const front=step(1.46,.55,w)
  const side=gauss(w-1.53,.41),fringe=front*step(.57,.88,k)
  const crown=step(126,207,z0)
  const turn=(sweep*(.22+.78*front)+(.063*S(a*4+actor)-.101*gap/32*Math.tanh(u*4.7))*f)*step(1.59,.05,theta)
  const az=angle+turn
  const pivot=joint*18
  const r=S(theta),X=r*S(az),Y=r*C(az)
  const back=step(-27,-64,Y*106)*step(124,20,z0)
  const root=1-step(0,.52,k)
  const comb=gauss(k-.52,.29)*front
  const drift=rough*step(.05,.28,k)
  const wave=1.37*C(9*a-2*k+actor)+1.41*S(13*a+6*k)+.96*S(20*a+actor*4+k-6*k*k)
  const curl=fluffy*(1.66*S(6*a+5*k+actor)+1.9*C(9*a+9*k+actor))
  let Z=z0+loft*crown*(.65+.47*gauss(k-.34,.28))*(.85+.16*front)
  Z+=drift*(wave+curl)*crown
  const loftWave=(actor===1||actor===14||actor===18)?1.33:fluffy*.6
  const volume=loftWave*(C(8*a+8*k)+1.37*S(4*a+6*k+actor)+1.45*C(15*a-4*k+actor))
  Z+=lift*volume*step(117,172,z0)*step(.12,.32,k)
  Z+=comb*((loft-5)*.38-loft*.49*split)
  Z+=2.7*fluffy*C(3*a+actor)*lift
  let R=6.42+(full-3)*step(96,145,z0)+loft*.25*front
  R+=comb*(loft*.64+(gap>.01?fluffy*4:0))*(1-.83*split)
  R+=(wave+curl)*drift*(.24+.68*step(77,142,z0))
  R+=3.7*fluffy*step(92,139,z0)*side+volume*lift*step(84,130,z0)
  R-=step(.73,.92,k)*step(107,73,z0)*gauss(w-1.192,.217)*3.22
  R+=extra+step(7,3,full)*3.08*step(103,143,z0)
  R-=back*9.3+step(.56,.947,k)*side*3.4
  const tip=step(.82,1,k)
  R-=tip*(.44*full+2.74*front+1.1)
  let x=X*(78+R)+pivot*root,b=Y*(106+R)-6
  b+=back*6.3
  if(behind){
    b+=behind*step(94,22,z0)*9
    x*=1-.153*behind*step(79,27,z0)
  }
  // The fringe leaves the crown in a wave, then curls back above the brow.
  const curtains=step(24,39,gap)
  x+=fringe*(sweep*7+(gap>18?7.1:2.3)*Math.tanh(4*u))*(1-C(k*PI))*.5
  x+=front*step(.25,.78,k)*curtains*Math.tanh(5.75*u)*(5+3.5*S(k*7))
  x-=crown*lift*10*sweep
  Z+=curtains*step(.15,.42,k)*step(.92,.51,k)*(2.6-6.3*gauss(u,.36))*front
  const pushed=actor===17||actor===12||actor===20
  if(pushed){
   Z+=comb*(8.6+2.16*S(a*4+actor))+fringe*(4.2*C(4*a+actor))
   b+=comb*4.22
  }
  const hair=99-.105*(Z-100)-.00375*(Z-100)**2-.0058*x*x
  b+=(.48+.27*tip)*fringe*(hair+3*fluffy-b)*step(.75,1,k)
  const fade=step(2.21,2.84,w)*step(78,29,Z)
  if(fade>0)b+=fade*max(0,-71-.36*Z+.0031*x*x-b)*.82
  if(t>1){x*=.86;b=b*.82-2;Z+=4.8}
  return [x,b,Z]
 }

 function strand(a,t,extra=0,drop=0){
  if(!tied)return tapered(a,t,extra,drop)
  const angle=Math.atan2(S(a),C(a)),w=A(angle),y=C(a)
  let low=46+56*gauss(w-1.57,.25)+3*C(3*a)+109*step(1.50,.48,w)+6*gauss(w-.88,.16)
  const texture=S(8*a+id)+.63*C(13*a+1)+.3*S(21*a)
  low+=1.67*texture+3*S(a*3+id)-drop
  const spring=step(.8,1.1,w)*(1-step(1.37,1.55,w))
  low+=spring*(17+8*S(6*w+2*actor))-7*step(2.06,2.67,w)
  low-=13*gauss(w-1.28,.145)
  low+=5*gauss(w-.81,.19)-8*gauss(w-.44,.19)
  const k=min(t,1),xk=(low-115)/105,end=acos(max(-.98,min(.98,xk)))
  const equator=min(.94,.67*end)
  const phi=k<.42?equator*k/.42:equator+(end-equator)*(k-.42)/.58
  let z=115+105*C(phi)+min(0,xk+.98)*105*k**4
  const f=step(112,18,z),w0=step(.18,1,k)
  const width=S(min(PI*.5,phi))**.71
  const rx=(86+1.1*S(a*3+.6)*k+S(PI*k))*width*(1-.139*f)
  const ry=(111+2*C(a*2-2)*w0)*width*(1-.234*f)
  const u=angle-.13*(1-step(.12,1.52,phi))*(.49+max(0,y)*.73)
  let ridge=(1.15*texture+.61*C(5*a+6*t))*S(k*2.16)+extra
  ridge-=2*step(.77,1,k)*.9+max(t-1,0)*120
  ridge-=gauss(w-1.56,.43)*3.5*step(.45,1,k)
  ridge-=step(.75,1,k)*step(.9,.35,w)*5.5
  let X=6*(1-width*width)**1.45+(rx+ridge)*S(u),Y=-5+(ry+ridge)*C(u)
  z+=(1-w0)*S(k*PI)*(2.8*S(3*a-id)-.68*texture)+max(0,t-1)*50
  z+=step(.03,.45,k)*step(.95,.64,k)*(.88*C(12*a)+1.78*S(5*a+actor))
  const back=step(-20,-67,Y)*step(98,22,z)
  Y+=back*8.3;X*=1-back*.096
  if(t>1){X*=.89;Y=Y*.835-1;z+=4}
  Y*=1-step(32,89,Y)*step(98,153,z)*.014
  return [X,Y,z]
 }
 // The lock coordinate also carries how closely the sides were clipped.
 const tip=a=>{
   const h=A(Math.atan2(S(a),C(a)))
   return tied?.597:.596+(clipped?.29:full>9?.107:.189)*step(.76,1.38,h)
 }
 const crown=put(tied?[6,-8,220]:[joint*18,-6,206+.66*loft],0,0,.82)
 let last
 for(const t of [.12,.222,.34,.47,.61,.74,.862,.94,1,1.08]){
  const row=[]
  for(let j=0;j<N;j++){
   const th=tau*j/N,a=th-(.268+(tied?0:.117)*step(.17,.82,C(th)))*S(th)
   const f=step(.08,.82,C(a))*step(.82,1,t)
   const drape=tied?0:f*((buzz?1.24:1.84)*S(18*a+id)+1.28*S(9*a-actor)+.58*C(13*a+41*actor))
   row.push(put(strand(a,t,0,drape),a,tip(a)*t,t>1?.66:.92-.19*t+.075*C(8*a)))
  }
  for(let j=0;j<N;j++){
    const k=(j+1)%N
    if(last)tri.push(last[j],last[k],row[j],row[j],last[k],row[k])
    else tri.push(crown,row[k],row[j])
  }
  last=row
 }
 // Split the layer at different lengths. The main sheet is closed under
 // the curl. Outer strips start inside the layer and thin towards each end.
 if(!tied){
   const dir0=sweep>0?1:-1
   const groups=buzz?[28,14]:[44,21,16]
   for(const [band,B] of groups.entries())for(let j=0;j<B;j++){
     const key=17.413*j+actor*3.398+4.42*band
     const r=S(key),v=C(7*key),w=S(3.29*key)
     const th=(j+.29*r+band*.49)*tau/B
     const a=th-.46*S(th)
     const front=step(0,.81,C(a))
     const top=band===2
     const end=band===0?1:band===1?.713+.175*r:.493+.117*r
     const len=min(end-.054,(buzz?.178:top?.338:band?.41:.35)+.069*v)
     const fine=band===0&&front>.25&&j%3!==0
     const width=(.61+.24*r)*(band===0?(fine?.045:.098):top?.143:.134)
     const relief=(buzz?1.15:2.29+rough*1.166)*(1+.28*v)*(1-.37*band/2)
     const depth=(buzz?2.4:line>140?4.81:9.32)*(1+.34*w)*(.41+.69*front)*(fine?1.02:.78)
     const dir=gap>16?-Math.sign(S(a-joint)):dir0
     const swing=(buzz?.017:loose?.134:.176)*(dir*(.6+.53*front)+w*.7)
     const hairline=band===0
     const guide=(t,rise)=>{
       const b=a+(1-t)*swing,k=end-(1-t)*len
       const p=new T.Vector3(...strand(b,k))
       const n=p.clone();n.y+=6;n.z-=111;n.x*=1.24;n.normalize()
       p.addScaledVector(n,rise)
       return p
     }
     const from=guide(0,-8.6),to=guide(1,hairline?-.15:relief*.43),edge=to.clone()
     if(hairline){
       to.z-=depth
       // Roll tips towards the skin rather than ending in straight spikes.
       to.x+=swing*(full>6?42:16)*front-dir*(fine?3.15:1.46)*front
       if(front>.23)to.y+=front*(-.09+1.14*w)
       if(!front){to.x*=.961;to.y*=.949;to.z-=fluffy*(3.81+2.23*v)}
       else if(front>.68)to.z-=(loose?1.34:.78)*S(9.7*a+actor)
     }
     else {to.x-=sweep*relief*.57;to.z+=.5*relief}
     const tipShift=to.clone().sub(edge)
     const axis=to.clone().sub(from),normal=guide(.43,1).sub(guide(.43,0))
     const lateral=axis.clone().cross(normal).normalize()
     let prev
     for(const t of [0,.32,.621,.829,1]){
       const c=1-t
       const P=t===0?from:t===1?to:guide(t,relief*S(PI*t)-4.1*c**4-(front<.25?2:1.04-.41*front)).addScaledVector(tipShift,t*t)
       const thick=(.74+.92*t)*(1-t**(front>.34&&hairline?2.05:1.74))
       const index=pos.length/3
       for(const side of t===1?[0]:[-1,1]){
        const d=side*thick*width
        put(P.clone().addScaledVector(lateral,82*d).toArray(),a+.83*d,(end-c*len)*tip(a),.82+.059*side+.06*v)
       }
       if(prev){
         tri.push(prev,prev+1,index)
         if(t!==1)tri.push(index,prev+1,index+1)
       }
       prev=index
     }
   }
 }
 if(tied){
  // Guides are measured from the nape in the vertical plane. Work in the
  // head's coordinates only once the locks have cleared the collar.
  const roots=standing?
   [[0,-70,100,21,21],[0,-102,102,17,16],[0,-113,101,18,14],[2,-127,94,23,17],[4,-134,77,28,20],[9,-137,54,34,21],[15,-133,25,35,20],[18,-124,-8,36,19],[19,-115,-36,39,18],[17,-111,-62,37,17],[11,-113,-80,34,16],[4,-117,-103,29,12],[-3,-120,-121,21,9],[-5,-126,-132,12,6]]:
   [[0,4,109,25,23],[0,-29,106,19,17],[0,-39,105,18,15],[-1,-55,100,25,19],[-7,-70,85,31,23],[-15,-83,67,36,22],[-22,-92,45,36,24],[-25,-105,19,39,20],[-26,-116,-8,39,18],[-22,-125,-34,36,16],[-15,-134,-57,35,16],[-8,-140,-77,30,13],[-2,-148,-99,21,9],[-1,-155,-116,12,6]]
  const turn=standing?.0348:.683,ct=C(turn),st=S(turn)
  const span=16
  let prior
  for(const [j,[x,y,z,rx,dy]] of roots.entries()){
   const v=j/(roots.length-1)
   const row=[]
   const [[,yo,zo],[,yn,zn]]=[roots[max(0,j-1)],roots[min(j+1,roots.length-1)]]
   const f=dy/Math.hypot(yn-yo,zn-zo)
   for(let k=0;k<span;k++){
    const a=tau*k/span,s=S(a),c=C(a),wave=S(4*a+v*5)*S(v*PI)
    const tip=v**5*(5*S(a*5)+3*C(a*3)+s*s*8)
    const rx1=rx*(1+.059*C(5*a+v*3))
    const Y=y-(zn-zo)*f*c+wave*1.7+2*s*s-tip*(yn-yo)*f/dy,Z=z+(yn-yo)*f*c-tip*(zn-zo)*f/dy
    row.push(put([x+rx1*s+wave*1.6,Y*ct-Z*st,Y*st+Z*ct],a+s*.19*v,.24+v*.43,j===1?.45:.68+.13*v+.1*S(a*5)))
   }
   if(prior)for(let k=0;k<span;k++){
     const h=(k+1)%span
     tri.push(prior[k],prior[h],row[k],row[k],prior[h],row[h])
   }
   prior=row
  }
  const [x,y,z]=roots.at(-1),centre=put([x,y*ct-(z-8)*st,y*st+(z-8)*ct],0,.68,.49)
  prior=prior.map((j,k)=>put(pos.slice(3*j,3*j+3).map(v=>v*1000),tau*k/span,.67,.59))
  for(let k=0;k<span;k++)tri.push(centre,prior[k],prior[(k+1)%span])
  // Tapered locks cross in front of the last and shortest tresses.
  for(let g=0;g<6;g++){
   const a=(g+.14)*tau/6,bend=S(g*5+2),length=13+8*C(9*g+8)
   let prev
   for(let j=8;j<16;j++){
    const r=roots[min(j,13)],v=(j-8)/7,m=j<13?1:j===13?.80:j===14?.56:.114
    const k=j>13?(j-13)/2:0,phase=a+.31*S(4*v+g)
    let width=m*(9+3*C(g)),deep=.54*width
    const x=r[0]+S(phase)*(r[3]*.78+5*v)+k*bend*14,y=r[1]+C(phase)*(r[4]*.76+2*v)-k*7,z=r[2]-k*(length+5)+bend*6*v
    const row=[]
    for(let h=0;h<5;h++){
     const theta=h*tau/5,Y=y+deep*C(theta),Z=z+v*m*1.48*S(theta)
     row.push(put([x+width*S(theta),Y*ct-Z*st,Y*st+Z*ct],phase+.35*S(theta),.51+.18*v,.79-.20*v))
    }
    if(prev)for(let h=0;h<5;h++){
     const r=(h+1)%5;tri.push(prev[h],prev[r],row[h],row[h],prev[r],row[r])
    }
    prev=row
   }
   prev=prev.map((j,h)=>put(pos.slice(3*j,3*j+3).map(u=>u*1000),a+.35*S(h*tau/5),.69,.57))
   tri.push(prev[0],prev[1],prev[2],prev[0],prev[2],prev[3],prev[0],prev[3],prev[4])
  }
 }

 m.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3))
 m.setAttribute('info',new T.BufferAttribute(new Float32Array(info),2))
 m.setIndex(new T.BufferAttribute(new Uint16Array(tri),1))
 m.computeVertexNormals()
 m.stroke=uv
 return m
}
export function rounding(T,g,loc){
 const p=g.attributes.position.array,n=g.attributes.normal.array,u=g.attributes.info.array,tri=g.index.array
 const end=p.length/3,mid=new Map(),pp=[],nn=[],uu=[],index=[]
 const freeze=new Uint8Array(end)
 for(let t=0;t<tri.length;t+=3){
  const a=tri[t]*3,b=tri[t+1]*3,c=tri[t+2]*3
  if(u[2*a/3]!==0)continue
  const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],i=p[c]-p[a],j=p[c+1]-p[a+1],k=p[c+2]-p[a+2]
  const X=y*k-z*j,Y=z*i-x*k,Z=x*j-y*i,q=.075*Math.sqrt(X*X+Y*Y+Z*Z)
  for(const e of [a,b,c])if(X*n[e]+Y*n[e+1]+Z*n[e+2]<q){freeze[a/3]=freeze[b/3]=freeze[c/3]=1;break}
 }
 const point=(a,b)=>{
  const key=a<b?a*end+b:b*end+a
  if(mid.has(key))return mid.get(key)
  const i=a*3,j=b*3,dx=p[j]-p[i],dy=p[j+1]-p[i+1],dz=p[j+2]-p[i+2]
  const d=dx*dx+dy*dy+dz*dz
  if(d>.00055||d<.000010)return -1
  const c=n[i]*n[j]+n[i+1]*n[j+1]+n[i+2]*n[j+2]
  if(c<-.44||c>.59)return -1
  const h=Math.min(.00145,Math.max(0,(dx*(n[j]-n[i])+dy*(n[j+1]-n[i+1])+dz*(n[j+2]-n[i+2]))*.106))
  if(h<.00035)return -1
  const inv=1/Math.sqrt(2+2*c),id=end+pp.length/3
  for(let k=0;k<3;k++){
   const v=(n[i+k]+n[j+k])*inv
   pp.push(.5*(p[i+k]+p[j+k])+h*v)
   nn.push(v)
  }
  uu.push(0,.5*(u[a*2+1]+u[b*2+1]));mid.set(key,id)
  return id
 }
 function emit(a,b,c,x,y,z){
  if(x<0&&y<0&&z<0){index.push(a,b,c);return}
  if(x<0||z>=0&&y<0){emit(b,c,a,y,z,x);return}
  index.push(a,x,z>=0?z:c)
  if(y<0)index.push(x,b,c)
  else{
   index.push(x,b,y,x,y,z>=0?z:c)
   if(z>=0)index.push(y,c,z)
  }
 }
 for(let t=0;t<tri.length;t+=3){
  const a=tri[t],b=tri[t+1],c=tri[t+2]
  if(u[a*2]!==0&&u[b*2]!==0&&u[c*2]!==0){index.push(a,b,c);continue}
  const split=(a,b)=>{
    if(freeze[a]||freeze[b]||u[2*a]||u[2*b])return -1
    const x=p[3*a]-loc[0],y=p[3*a+1]-loc[1],z=p[3*a+2]-loc[2]
    if(x*x+y*y+z*z<.010)return -1
    return point(a,b)
  }
  emit(a,b,c,split(Math.min(a,b),Math.max(a,b)),split(Math.min(b,c),Math.max(b,c)),split(Math.min(c,a),Math.max(c,a)))
 }
 if(!pp.length)return
 for(const [key,a,extra,k] of [['position',p,pp,3],['normal',n,nn,3],['info',u,uu,2]]){
  const v=new Float32Array(a.length+extra.length)
  v.set(a);v.set(extra,a.length);g.setAttribute(key,new T.BufferAttribute(v,k))
 }
 g.setIndex(new T.BufferAttribute(new Uint16Array(index),1))
}

export function tailor(THREE,all,heads){
 const edge=g=>{
  const a=g.attributes.position
  return Array.from({length:a.count},(_,j)=>j).filter(j=>a.getZ(j)<-.0384)
 }
 const hi=heads[0].attributes,low=heads[1].attributes,ring=edge(heads[0]),other=edge(heads[1])
 const nearest=(ids,at,x,y,z)=>{
  let best,err=1
  for(const j of ids){
   const e=(at.getX(j)-x)**2+(at.getY(j)-y)**2+(at.getZ(j)-z)**2
   if(e<err){best=j;err=e}
  }
  if(err>4e-6)throw Error('neck seam '+Math.sqrt(err))
  return best
 }
 for(const j of ring){
  const target=nearest(other,low.position,hi.position.getX(j),hi.position.getY(j),hi.position.getZ(j))
  for(const key of ['position','normal','info'])low[key].copyAt(target,hi[key],j)
 }
 return all.map(({head,lods},i)=>{
  const l=head.loc,g=lods[0],a=g.attributes.position,n=g.attributes.normal,u=g.attributes.info
  const [o,q,w]=[new THREE.Vector4(...l.slice(0,4)),new THREE.Vector4(...l.slice(4,8)),new THREE.Vector4(l[8],l[9],...[[7763239,7510662],[4276775,7476002],[5586945,1051608],[13275688,9578651],[4334187,11936292],[3355176,7418452],[2237035,11936290],[12371479,7494586],[13189121,1049516],[14508651,11938269],[10338305,1048885],[7471128,7405913],[12310839,8555180],[13276198,8599707],[5530663,8537462],[11322391,7437499],[5583144,8542051],[11183639,7428267],[10109736,8467300],[12297495,7429034],[10064151,7432601]][i])]
  const Q=q,inverse=new THREE.Vector4(-q.x,-q.y,-q.z,q.w)
  const v=new THREE.Vector3(),s=1-l[8]*.095,b=new THREE.Vector3(...l.slice(0,3))
  const skin=[],uv=new Int16Array(a.count*2)
  const put=(j,x,y)=>{uv[j*2]=Math.round(Math.min(.999,Math.max(-.999,x))*32767);uv[j*2+1]=Math.round(Math.min(.999,Math.max(-.999,y))*32767)}
  for(let j=0;j<a.count;j++){
   const k=u.getX(j),val=[2.38,4.1,4.11,4.30,4.36,2,2,0][k-8]??k
   if(k!==val)u.setX(j,val)
   if(!val){skin.push(j);continue}
   if(k===7){
    const x=a.getX(j),y=a.getY(j),z=a.getZ(j)
    if(i===20){
      const d=Math.abs(x)-.537,e=y-.301,f=z-1.031
      put(j,.72+.604*d+.022*e-.796*f,.548*d+.713*e+.437*f)
    }else if(i===2)put(j,-.28+x-.103,z-.701)
    else if(i===16)put(j,.26+x-.117,.08*(y-.377)+z-1.548)
    else put(j,.26+x,.434*(y-.035)+.9*(z-.733))
   }
   if(k===1&&head.cut>=0){
    const p=v.fromBufferAttribute(a,j).sub(b).applyQuaternion(inverse).multiplyScalar(1/l[3])
    const pull=i===3||i===13
    const root=i===2||i===10?.032:i===8?-.017:i===0||i===17||i===20?.027:0
    put(j,4*(p.x-root+(p.z-.160)*.035),4*(pull?p.z-.07:p.y+(i===2||i===10?-.017:.014)+.14*p.x+.29*(p.z-.13)))
   }
   // Players have no neck entry in the seating pose. Retain the two
   // shirt coordinates in the same signed short attribute as the crowd.
   if(val===2&&i>=17)put(j,l[1],l[2]-1.512)
   if(val===2&&i<17){
    const x=a.getX(j),y=a.getY(j),z=a.getZ(j),h=z-l[2]+.59,t=i*1.73
    if(k===13||k===14){
     const A=head.sleeve[k===13?0:1],d=x-A[0],e=y-A[1],f=z-A[2]
     const distance=d*A[3]+e*A[4]+f*A[5],side=d*A[5]-f*A[3]
     put(j,(k===13?1:-1)*.236+side-x,A[2]+.035-distance-.007*Math.sin(24*distance+42*side)-z)
    }else{
     const bow=Math.min(1,x*x/.032)
     put(j,x*.132*bow+.004*Math.sin(23*h+t),.013*bow+.006*Math.sin(26*x+9*h+t)+.004*Math.sin(54*x+t)-.02*(y-l[1]))
    }
   }
  }
  if(g.stroke){
    const [offset,uvs]=g.stroke
    for(let j=0;j<uvs.length;j+=2)put(offset+j/2,uvs[j],uvs[j+1])
    delete g.stroke
  }
  g.setAttribute('weave',new THREE.BufferAttribute(uv,2,true))
  const used=new Set()
  for(const j of ring){
   v.fromBufferAttribute(hi.position,j)
   v.x*=s;v.y=(v.y+.019)*s-.019
   v.applyQuaternion(Q).multiplyScalar(l[3]).add(b)
   const k=nearest(skin,a,v.x,v.y,v.z)
   if(used.has(k))throw Error('neck duplicate')
   used.add(k)
   a.setXYZ(k,v.x,v.y,v.z)
   v.fromBufferAttribute(hi.normal,j).applyQuaternion(Q)
   n.setXYZ(k,v.x,v.y,v.z);u.setY(k,hi.info.getY(j))
  }
  return {g,loc:[o,q,w]}
 })
}
