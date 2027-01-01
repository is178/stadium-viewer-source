// 頭部の形と陰影。GNM の共通形状・変形から変換した係数を含む。
// Copyright 2026 Google LLC. 変更点とライセンスは vendor/GNM-LICENSE.txt を参照。
export function portrait(shading, dressed, { head, bend, neckHead, ahead, lit }) {
  return shading.material({ side: 0, vertexHead: `float templeHeight(vec2 code,float u){
 float v=mod(floor((u<6.?code.x:code.y)*exp2(-4.*mod(u,6.))),16.);
 return .100+.005*v-.024*max(0.,abs(u-5.5)-3.5);
}
float hairline(vec3 p,vec2 code){
 float a=abs(p.y+.006)+abs(p.x)>.0001?atan(p.x,p.y+.006):0.;
 float u=clamp(a*4.081633+5.5,0.,10.999);
 float k=floor(u);
 float end=mix(templeHeight(code,k),templeHeight(code,k+1.),fract(u));
 float margin=p.z-end;
 float dim=smoothstep(-.026,.002,margin)*(.31+.23*smoothstep(-.010,.003,margin));
 return 1.-dim*(1.-smoothstep(1.21,1.63,abs(a)));
}


void bendFace(vec4 site,vec3 form,vec3 r,vec3 h,float weight,inout vec3 delta,inout vec3 n){
 vec2 k=(r.xz-site.xy)/site.zw;
 float blend=weight*exp(-dot(k,k));
 vec3 v=form*h*blend;
 vec2 slope=-2.*k/site.zw;
 float f=dot(n,v);
 n.xz-=f*slope*vec2(sign(h.x),1.);
 delta+=v;
}
vec3 features(vec3 p,vec3 base,float seed,float male,float child,inout vec3 normalP){
 vec3 r=base*1000.;
 r.x=abs(r.x);
 float weight=smoothstep(7.,52.,r.y)*smoothstep(-36.,-9.,r.z)*(1.-smoothstep(96.,133.,r.z));
 vec3 h=vec3(sign(base.x)*smoothstep(1.,21.,r.x),1.,1.);
 vec3 modeA=fract(seed*vec3(8.91,27.74,43.81))-.5;
 vec3 modeB=fract(seed*vec3(36.47,16.106,62.27))-.5;
 float size=.298*(1.-child*.72);
 float age=(1.-child)*smoothstep(.34,.96,fract(33.87*seed));
 float joy=smoothstep(.58,.97,fract(12.54*seed));
 vec3 n=normalP,delta=vec3(0.);
 // Cranial proportions vary separately from the local nose/lid modes.
 // Lateral mandibular width and cheek volume share the jaw hinge.
 float fullness=fract(seed*31.71)-.5;
 float length2=fract(seed*14.14)-.5;
 float soft=(1.-.72*child);
 bendFace(vec4(46.,17.,35.,40.),vec3(11.*fullness+1.52*age-1.56,3.6*fullness-.25,-3.73*length2)*soft,r,h,weight,delta,n);
 bendFace(vec4(11.,-7.,36.,30.),vec3(4.7*length2-.6,3.97*length2+.8,-7.82*length2+1.1)*soft,r,h,weight,delta,n);
 bendFace(vec4(44.,56.,37.,34.),vec3(6.9*(fract(seed*57.76)-.5),6.1*fullness+1.4*joy,1.3*joy)*soft,r,h,weight,delta,n);
 bendFace(vec4(49.,5.,30.,29.),vec3(male*2.2-2.62+child*2.4,.1,child*3.8)+(mat3(-10.,0.,-10.,-9.,22.,25.,-3.,10.,11.)*modeA+mat3(-4.,5.,0.,-7.,6.,-14.,-2.,7.,1.)*modeB)*size,r,h,weight,delta,n);
bendFace(vec4(8.,-10.,39.,24.),vec3(-1.+child,-1.-child*3.,7.8*child-1.3*age)+(mat3(-2.,-11.,8.,6.,-5.,-19.,3.,-10.,12.)*modeA+mat3(-16.,4.,5.,-14.,2.,0.,-15.,-4.,12.)*modeB)*size,r,h,weight,delta,n);
bendFace(vec4(43.,52.,30.,40.),vec3(.12+2.4*child-.95*male,2.+child*3.3-1.6*age,1.2*child+2.3*joy)+(mat3(6.,4.,-29.,5.,-4.,-9.,-15.,5.,-1.)*modeA+mat3(17.,-15.,0.,-5.,4.,6.,2.,1.,4.)*modeB)*size,r,h,weight,delta,n);
bendFace(vec4(12.,22.,28.,18.),vec3(.7*joy,1.08-.67*age,1.7*child+.46*joy)+(mat3(-11.,8.,7.,-9.,1.,13.,-6.,2.,-23.)*modeA+mat3(3.,-1.,-3.,17.,-11.,13.,-2.,-4.,-15.)*modeB)*size,r,h,weight,delta,n);
bendFace(vec4(6.,53.,20.,22.),vec3(0.,-1.35-3.5*child,-1.2*child)+(mat3(1.,-5.,15.,8.,0.,1.,-23.,-2.,7.)*modeA+mat3(-25.,7.,5.,-6.,1.,-4.,10.,-1.,2.)*modeB)*size,r,h,weight,delta,n);
bendFace(vec4(32.,83.,22.,16.),vec3(.88*(fract(23.*seed)-.5),1.-age,-1.8*child+2.1*(fract(24.65*seed)-.5))+(mat3(-6.,-2.,21.,-1.,4.,6.,24.,-11.,7.)*modeA+mat3(-7.,7.,-3.,3.,-5.,-3.,-16.,1.,-3.)*modeB)*size,r,h,weight,delta,n);
 // Slightly rounded malar plane and more space between the folds
 // of the mouth and the nose. Width and height vary independently.
 bendFace(vec4(35.,47.,26.,21.),vec3(.42,1.58+.86*joy,.68*joy),r,h,weight,delta,n);
 bendFace(vec4(15.,19.,22.,12.),vec3(.38,.95-.7*age,.23),r,h,weight,delta,n);
 bendFace(vec4(6.,49.,13.,14.),vec3(-.59,-1.53+.75*male,.43),r,h,weight,delta,n);
 normalP=normalize(mix(normalP,n,.71));
 return p+.001*delta;
}
${head}\n${bend}\n${neckHead}\nvarying vec3 vN, vF, vC, vH; varying vec4 vS; varying float vA;`,
    vertexMain: `int k = int(mark + .5) * 3; vec4 at0 = uWho[k], q0 = uWho[k + 1], who = uWho[k + 2]; vec3 h = position; float seed = top.a * 255., front = smoothstep(.0, .06, h.y), low = smoothstep(.062, .0, h.z);
h.x *= 1. + ((fract(seed * .137) - .5) * .1 - .045 - who.x * .045) * low * smoothstep(-.05, -.02, h.z); h.z -= (fract(seed * .731) - .4) * .009 * low * front; h.y += (fract(seed * .377) - .5) * .006 * exp(-dot((h - vec3(0., .1, .052)) / vec3(.014, .03, .02), (h - vec3(0., .1, .052)) / vec3(.014, .03, .02))) - who.x * .003 * low * front;
h.xy = mix(h.xy, vec2(0., -.017) + (h.xy - vec2(0., -.017)) * .86, who.x * smoothstep(.0, -.035, h.z) * smoothstep(.06, .03, h.y));
float edge=1.-smoothstep(-.038,-.012,position.z);
   h=mix(h,vec3((position.xy+vec2(0.,.019))*(1.-who.x*.095)-vec2(0.,.019),position.z),edge);
   if(at0.w<.83){
    float g=(1.-edge)*(1.-smoothstep(.035,.091,position.z))*smoothstep(.025,.077,position.y);
    h.x*=1.+.018*g;h.z+=(.067-position.z)*.024*g;h.y-=.0019*g;
   }
   vec3 n0=normal;h=features(h,position,fract(seed*.618),1.-who.x,step(at0.w,.83),n0);vec3 p=at0.xyz+spin(q0,h*at0.w),q=spin(q0,n0); bend(p, q); vN = facing(q); vF = position; vC = body(0.); vH = body(1.); vA = info.y*hairline(position,who.zw); vS = vec4(fract(seed * .618), 1. - who.x, k==42?-.44:k==48?-.32:who.y+smoothstep(.086,.33,-q0.x)*.32,step(at0.w,.83)); gl_Position = place(at + facing(p * turn.z));`,
    fragmentHead: `varying vec3 vN, vF, vC, vH; varying vec4 vS; varying float vA;\n${ahead}\n
float blot(vec2 p, vec2 at, vec2 r) { p = (p - at) / r; return exp(-dot(p, p)); }
void face(vec3 p, vec3 hair, float seed, float male, float child, float posture, inout vec3 c, inout float a) {
  float cheer=step(posture,-1.22),camera=step(posture,-.5)-cheer,downcast=max(0.,posture);
  float e = max(max(length(dFdx(p)), length(dFdy(p))), 1e-5), front = smoothstep(.030, .052, p.y);
  vec2 q = vec2(abs(p.x), p.z); vec3 skin = c;float style=fract(seed*19.37),depth=fract(seed*7.45);
 float age=(1.-child)*smoothstep(.34,.96,fract(33.87*seed));
 float ease=fract(12.54*seed);
 float lively=max(cheer,smoothstep(.56,.97,ease));
 float focus=fract(47.21*seed);
 float narrow=smoothstep(.27,.87,age)*.31+.43*lively+.13*cheer;
 // Recess of the ear and the denser area of hair above each sideburn.
 vec2 helix=vec2(p.y-.13*(p.z-.064),p.z);
 float ear=smoothstep(.067,.079,q.x)*(1.-smoothstep(.018,.032,abs(helix.x)));
 float bowl=blot(helix,vec2(.003,.064),vec2(.009,.014));
 float ridgeEar=blot(helix,vec2(-.007,.08),vec2(.007,.013));
 float temple=smoothstep(.055,.067,q.x)*
    (1.-smoothstep(.004,.014,abs(p.y-.018-max(0.,p.z-.082)*.47)));
 float crop=smoothstep(.053+.011*(focus-.44),.102,p.z)*temple;
 c*=1.+ear*(vec3(.056,-.074,-.069)-.33*bowl+.114*ridgeEar);
 c=mix(c,hair*.78+skin*.13,crop*(.17+.43*male)*(1.-child*.45));
 a*=1.-.37*ear*bowl;


 float side=sign(p.x), pair=fract(seed*23.)-.5;
 float split=smoothstep(.047,.074,q.y);
 q.x-=split*(.0068*pair+.00065*(.5-depth)*side);
 q.y-=split*(.0074*(fract(24.65*seed)-.5)-.0005*age);

  #define UNDER(edge) clamp(((edge) - q.y) / e + .5, 0., 1.)
  #define BAND(mid, h) (UNDER((mid) + (h)) - UNDER((mid) - (h)))
  #define REACH(from, to) (clamp((q.x - (from)) / e + .5, 0., 1.) * clamp(((to) - q.x) / e + .5, 0., 1.))
  // 血色と、ひげのそり跡
  float red = .55 * blot(q, vec2(.043, .050), vec2(.020, .015)) + .5 * blot(q, vec2(0., .049), vec2(.015, .012)) + .5 * smoothstep(.070, .080, q.x) + .25 * blot(q, vec2(0., -.014), vec2(.016, .010));
  c *= mix(vec3(1.), vec3(1.085, .808, .765), red * mix(1.15, .8, male));
  float beard = (1.-smoothstep(.024,.040,q.y)) * smoothstep(-.040, -.020, q.y) * smoothstep(-.005, .030, p.y) * (1. - blot(q, vec2(0., .0176), vec2(.026, .009))) * smoothstep(.0, .02, q.x + .02 - max(0., q.y - .03) * 2.);
  c *= mix(vec3(1.), vec3(.756,.808,.889), beard * male*(1.-child) * (.066+.95*age+.60*fract(seed*7.3)));
  // 目のくぼみ、目の下、小鼻のわき、下くちびるの下の、やわらかい影
  a *= 1. - front * (.22 * blot(q, vec2(.0275, .0915), vec2(.018, .0065)) + .13 * blot(q, vec2(.031, .0725), vec2(.015, .0045)) + .12 * blot(q, vec2(.0205, .0425), vec2(.0045, .0085)) + .15 * blot(q, vec2(0., .0015), vec2(.015, .0042)));
  // まゆ。内側が太く、外へ細くなる。毛の流れの、かすかなむら
  // Keep cheek colour and light mostly independent. This also prevents
 // neck vertices from inheriting any of the colour around the eyes.
 float grain=fract(52.982*fract(dot(p*1000.,vec3(.877,1.914,2.671))+.071*seed));
 float poreAmt=(.021+.053*age)*(1.-smoothstep(.00045,.00152,e));
 c*=1.+(grain-.5)*poreAmt;
 float crest=blot(q,vec2(.005,.066),vec2(.009,.025));
 float groove=blot(q,vec2(.014,.061),vec2(.006,.020));
 float ridge=blot(q,vec2(.008,.034),vec2(.005,.004));
 float tear=blot(q,vec2(.018,.083),vec2(.011,.013));
 float fold=blot(vec2(q.x-.022-.45*(.031-q.y),q.y),vec2(0.,.032),vec2(.0043,.015));
 c*=1.+front*(.082*crest-.128*groove-.076*ridge-.119*tear-age*(.087+.049*lively)*fold);
 // A narrow highlight above the cheeks and the soft reflected
 // light beneath the jaw leave the skin clear under roof lighting.
 float plane=blot(q,vec2(.046,.065),vec2(.016,.008));
 float hollowCheek=blot(q,vec2(.052,.035),vec2(.025,.014));
 float softJaw=blot(q,vec2(.018,-.012),vec2(.021,.010));
 c*=1.+front*(.111*plane-(.067+.083*age)*hollowCheek+.077*softJaw);
 float bridge=blot(q,vec2(.045,.066+.003*lively),vec2(.018,.011))*front;
 c*=mix(vec3(1.),vec3(1.096,.981,.949),bridge);
 float stubble=male*(1.-child)*smoothstep(.39,.88,age)*front;
 c*=1.-stubble*(.15+.17*grain)*blot(q,vec2(.011,.029),vec2(.018,.0055));
 float t = (q.x - .01265)/(.0398-.003*child), arch = .1032-.0014*child+.0023*cheer+.0022*(focus-.5)*(2.*t-1.)+.0037*downcast-.0055*downcast*t + .0083*(depth-.5)+.0013*lively+(.0024+.0060*style) * t * (1.7 - 1.8*t)+.0044*(style-.51)*t-.0014*age-.0016*(focus-.5)+.00073*focus*t-.0027*t*t+.00123*side*(ease-.5), thick = mix(.0036, .00095, smoothstep(.25, 1.05, t)) * mix(.72+.43*depth,.72+.54*fract(seed*3.7),male)*(1.-.27*child);
  float soft=smoothstep(-.061,.231,t)*(1.-smoothstep(.72,1.08,t));
 float filament=(q.x*(1.1+.47*t)-q.y*(.34+.72*t))*4200.;
 float hairs=.97+(.082*sin(filament)+.073*sin(filament*1.43)+.28*(grain-.5))*(1.-smoothstep(.00036,.00127,e));
  float body=smoothstep(-1.,1.,(thick-abs(q.y-arch)+.0005*(grain-.5))/max(.00234,e));
 body=mix(body,exp(-pow(abs(q.y-arch)/(thick+.0014),2.)),.55);
 float browArch=front*blot(vec2(t,q.y-arch),vec2(.43,.0008),vec2(.52,.0054));
 c*=1.-browArch*.118;
  c = mix(c, hair * .8 + skin * .04, front * soft * body*hairs*mix(.74,.846,male)*(.914+.26*depth-.076*age));
  // 目。上まぶたの線 up と、下まぶたの線 down の間に、目の玉が見える。黒目は、上まぶたに少し隠れるので、見開いた目にならない
  float spanEye=.01473+.00362*(style-.5)-.00046*age+.00065*child;
  float u=(q.x-.0315)/spanEye, lid = max(0., 1. - u * u), tilt = .0828-.00251*downcast + (.00106+.00362*(style-.5)-.00067*age-.00044*lively)*u + .00065*(depth-.5), up = tilt + (.00518-.00159*downcast-.00041*age-.00047*narrow+.00037*child+.00128*(depth-.5)) * pow(lid, .62) * (1. - .10 * u), down = tilt - (.00349-.00073*downcast-.00092*narrow+.00024*child+.0005*(style-.5)) * pow(lid, .85), wide = 1.-smoothstep(.964,1.047,abs(u));
  float open = clamp(UNDER(up) - UNDER(down), 0., 1.) * wide * front;
  vec2 gaze = vec2(sign(p.x) * (fract(seed * 5.1) - .5) * .00502,.00031-.00076*(focus-.45)+.00020*child-.00087*downcast+.00052*(depth-.5)), iris = q - vec2(.0315,.0831-.00071*downcast+.00025*(depth-.5)) - gaze;
  // Near targets converge. A phone held below the chin falls below
  // the eyelids; a phone held beside the cheek is out toward one hand.
  iris=mix(iris,q-vec2(.03072,.07851+.00038*focus),smoothstep(.43,.95,downcast));
  iris=mix(iris,q-vec2(.03036+side*.00382,.08194),camera);
 iris.y-=.00082*cheer;
  float r = length(iris), dark = clamp((.00604 - r) / max(e, .0006) + .5, 0., 1.), pupil = clamp((.00281 - r) / max(e, .0009) + .5, 0., 1.);
  vec3 ball = mix(vec3(.446,.433,.404), skin * vec3(.9, .62, .58), .55 * smoothstep(.55, 1., abs(u)));
  ball = mix(ball, mix(vec3(.056, .035, .022), vec3(.018, .011, .008), smoothstep(.0036, .0060, r)), dark); ball = mix(ball, vec3(.004), pupil);
  ball *= mix(.239, 1., smoothstep(.00002,.0052,up-q.y));

 float limbus=exp(-pow(abs(r-.00542)/.00091,2.));
 ball*=1.-limbus*.22;
 ball+=.047*skin*dark*(1.-smoothstep(-.0044,.0041,iris.y))*(1.-pupil);

 ball+=vec3(.018,.012,.009)*dark*smoothstep(.001,.004,r)*(1.-pupil);
 ball=mix(ball,skin*.36,.031);
 float crescent=smoothstep(.0017,.0041,iris.y+.08*iris.x)*(1.-pupil*.5);
 ball+=vec3(.076,.089,.114)*crescent*dark;
 ball+=vec3(.047,.036,.021)*exp(-pow(abs(r-.0046)/.00112,2.))*dark*(1.-smoothstep(-.0015,.001,iris.y));
 ball*=1.-.12*abs(u);
 float outerBrow=blot(q,vec2(.039,.089),vec2(.028,.010));
 c*=1.-.053*outerBrow*front;
 float sac=front*blot(q,vec2(.030,.0805),vec2(.021,.010));
 c*=1.-sac*.147;
 c=mix(c,ball,open);
 float canthus=front*blot(q,vec2(.0168,.0825),vec2(.0022,.0014));
 c*=1.-canthus*vec3(.059,.21,.145);
  float lineShade=front*REACH(.0161,.0489);
 c*=1.-lineShade*.16*exp(-pow(abs(q.y-up-.0026)/.0035,2.));
 c+=skin*lineShade*.065*exp(-pow(abs(q.y-down+.0021)/.0018,2.));
 float spark = clamp((.00089 - length(iris - vec2(sign(p.x) * .00172, .00142))) / max(e, .0004) + .5, 0., 1.) * min(1., .0016 / e); c += vec3(.53,.559,.606)*spark*open*dark;
  // まつげの線（上は濃く、目じりへ少し伸びる）、二重の線、下まぶたのふち
  float lash = BAND(up + .0002, mix(.00096,.00063,male)) * smoothstep(-1.12,-.58,u)*(1.-smoothstep(.8,1.12,u)) * front; c = mix(c, hair * .5 + skin * .03, lash*(.71+.13*(1.-male)));
  c *= 1. - (.104+.21*depth)*front*BAND(up+.0020+.0018*style,.00055) * REACH(.0185, .0465) * smoothstep(-1., -.6, u);
  c *= 1. - .20 * front * BAND(down - .0002, .0004) * REACH(.0200, .0450);
  // 鼻の穴
  a *= 1. - .18 * front * (1.-smoothstep(.1035,.1085,p.y)) * smoothstep(.086, .092, p.y) * clamp(1.6 - length((q - vec2(.0066, .0382)) / vec2(.0034, .0021)), 0., 1.);
  // くちびると、口の合わせ目。口の端は、ほんの少し上げる
  float lidLine=down-.005-.00074*style-.0016*u;
 float bag=front*BAND(lidLine,.0011)*REACH(.019,.043);
 c*=1.-age*.083*bag;
 c*=1.+.083*front*BAND(lidLine+.0028,.00175)*REACH(.022,.044);
 float rimEye=blot(q, vec2(.033,.066), vec2(.025,.006))*front;
 c*=mix(vec3(1.), vec3(1.047,1.021,1.026),rimEye);
 float hollow=blot(q,vec2(.032,.071),vec2(.014,.0038));
 c*=1.-age*front*(.192*hollow+.155*blot(q,vec2(.053,.078),vec2(.008,.009)));
 float baseNose=front*blot(q,vec2(.005,.041),vec2(.017,.009)); a=mix(a,1.,.52*baseNose);c+=skin*vec3(.108,.088,.074)*baseNose;float m = q.x / (.02595-.0027*child+.0059*(style-.5)+.0011*age+.0017*lively+.0034*cheer+.00076*male), line = .0175+.00287*(depth-.5)+.00053*cheer+(.0011+.00298*(ease-.44)+.00143*side*pair+.00122*lively+.00265*cheer)*m*m+.00054*exp(-m*m*24.)-.00043*exp(-pow(abs(m-.271)*5.61,2.)), bow = line + (.00567+.00176*pair-.00056*age+.00081*cheer) * sqrt(max(0., 1. - m * m)) - .0013 * exp(-q.x * q.x / 1.0e-5), drop = line - (.0076+.0015*pair-.0018*age-.00039*lively+.00054*cheer) * pow(max(0., 1. - m * m * 1.12), .62);
  float lips = clamp((min(bow - q.y, q.y - drop)) / max(e, .0037) + .5, 0., 1.) * step(m, 1.) * front;

 float angleM=blot(q,vec2(.025+.0018*lively+.003*cheer,.019+.002*lively+.0024*cheer),vec2(.0049,.0034));
 c*=1.-front*angleM*(.08+.10*lively+.04*cheer);
 float edge=1.-smoothstep(.66,1.06,m),topLip=smoothstep(line-.001,line+.001,q.y);
 vec3 tint=skin*mix(vec3(.862,.397,.393),vec3(.841,.49,.47),male);
 tint*=mix(1.06,.87,topLip);
 tint+=vec3(.027,.016,.014)*blot(q,vec2(.006,.014),vec2(.012,.0021));
 c=mix(c,tint,lips*(.842-.07*child)*(.67+.33*edge));
 c*=1.-.065*front*blot(q,vec2(.023,.018),vec2(.004,.0033));
  float smile=front*blot(q,vec2(.021,.017+.001*lively),vec2(.006,.0046));
  a*=1.-.098*smile;
  c = mix(c, skin*vec3(.27,.14,.135), front * BAND(line,.00072+.00021*cheer-.00012*m) * REACH(0., .0316) * (1.-smoothstep(.78,1.014,m))*.71);
 // The philtrum continues the light from the nose down to the lip.
 float philtrum=blot(q,vec2(.000,.030),vec2(.0035,.005));
 float philEdge=blot(q,vec2(.0045,.028),vec2(.0018,.0058));
 float wing=blot(q,vec2(.011,.046),vec2(.0048,.0059));
 float notch=blot(q,vec2(.0158,.0445),vec2(.0027,.0062));
 float chinPlane=blot(q,vec2(.007,-.009),vec2(.013,.008));
 c*=1.+front*(.085*philEdge-.104*philtrum+.083*wing-.104*notch+.092*chinPlane);
 float lipLine=blot(q,vec2(.007,.0135),vec2(.010,.00154))*front;
 c=mix(c,skin,lipLine*.143);
}

vec3 softSkin(vec3 c,vec3 n,vec3 p,float ao){
 float jaw=smoothstep(-.040,.039,p.z);
 vec3 neckColour=mix(vec3(.84,.76,.71),vec3(1.,.97,.94),clamp(.5+.5*n.z,0.,1.))*(1.-.29*(1.-ao));
 vec3 calc=mix(vec3(.77,.64,.60),vec3(.99,.98,.97),clamp(.55+.58*n.z,0.,1.));
 calc*=.96+.155*dot(n,normalize(vec3(.28,.29,.83)));
 float b=.84+.16*smoothstep(-.032,.040,p.z);
 c*=mix(neckColour,calc*b,jaw);
 c*=1.-.23*smoothstep(.104,.157,p.z);
 return c;
}`, extra: { uWho: { value: dressed.flatMap(x => x.loc) } },
    fragmentMain: `vec3 n = ahead(normalize(vN), normalize(uEye - vP)); vec3 c = vC; float a = vA; c=softSkin(c,n,vF,vA); face(vF,vH,vS.x,vS.y,vS.w,clamp((vS.z-floor(vS.z+.46))/.32,-1.4,1.),c,a); if (vS.z > .5) a *= mix(1., .5, smoothstep(.055, .105, vF.z)); // 帽子のつばとフードの陰
${lit('1.')}` })
}
