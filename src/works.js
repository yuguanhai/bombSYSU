import * as T from 'three'
import {V,Q,paint,weather,seeded,shapes} from './graphics.js'
import {coord,boundary,turn,beds,holes,corners,bedHeight} from './site-layout.js'

const pi=Math.PI,black=0x242728,steel=0x454749,silver=0xabaea9,dust=0x867662,
  paintYellow=0xf0ad28,orange=0xda5722,white=0xf3efdf,red=0xaf3120
const Y=V(0,1,0)
function finishes(m){
  const r=seeded(8710)
  const tex=(w,h,f)=>new T.MeshStandardMaterial({map:paint(w,h,f),roughness:.82})
  m.fillSoil=tex(1024,1024,(g,w,h)=>{
    g.fillStyle='#ab8560';g.fillRect(0,0,w,h)
    for(let i=0;i<17400;i++){
      const x=r(0,w),y=r(0,h),a=r(1,28)
      g.fillStyle=i%3?'#67432c0c':'#fee0ac17'
      g.beginPath();g.ellipse(x,y,a,a*.46,r(-.65,.65),0,2*pi);g.fill()
    }
    for(let i=0;i<1200;i++){
      g.fillStyle=i%2?'#46362667':'#e2cdbb8f'
      g.fillRect(r(0,w),r(0,h),r(1,5),r(1,3))
    }
    for(let i=0;i<60;i++){
      g.save();g.translate(r(0,w),r(0,h));g.rotate(r(-.52,.66))
      for(let j=0;j<28;j++){
        g.fillStyle='#6443293a';g.fillRect(0,j*7,26,3)
        g.fillStyle='#eed9aa2f';g.fillRect(0,j*7+3,26,2)
      }
      g.restore()
    }
    weather(g,w,h,68000)
  })
  m.fillSoil.map.wrapS=m.fillSoil.map.wrapT=T.RepeatWrapping
  m.fillSoil.map.repeat.set(.43,.43);m.fillSoil.side=T.DoubleSide
  // Wheel lanes and churned mud vary across the site at a different scale
  // to the coarse fill. The substrate stays visible at their ragged edges.
  m.workLane=tex(1536,256,(g,w,h)=>{
    g.fillStyle='#7d664d';g.fillRect(0,0,w,h)
    for(let i=0;i<34000;i++){
      g.fillStyle=i%2?'#58371f35':'#fbd69e31'
      g.fillRect(r(0,w),r(0,h),r(1,16),r(1,6))
    }
    for(let i=0;i<6;i++){
      const y=r(38,159),dy=r(-21,21)
      for(let j=0;j<520;j++){
        const v=y+dy*Math.sin(j*.019+i*.8)
        for(const s of [0,49]){
          g.fillStyle='#52321b89';g.fillRect(j*3,v+s,2,7)
          g.fillStyle='#efe0c04a';g.fillRect(j*3,v+s+7,2,1)
        }
      }
    }
    g.globalCompositeOperation='destination-in'
    const mask=g.createLinearGradient(0,0,0,h)
    for(const [t,c] of [[0,0],[.17,1],[.85,1],[1,0]])mask.addColorStop(t,'rgba(0,0,0,'+c+')')
    g.fillStyle=mask;g.fillRect(0,0,w,h)
  })
  m.workLane.transparent=true;m.workLane.depthWrite=false
  m.workLane.map.anisotropy=4
  m.roadSheet=tex(512,256,(g,w,h)=>{
    g.fillStyle='#897763';g.fillRect(0,0,w,h)
    for(let i=0;i<3300;i++){
      g.fillStyle=i%2?'#bdb29022':'#3d362e21'
      g.fillRect(r(0,w),r(0,h),r(1,14),r(.1,3))
    }
    g.strokeStyle='#363731';g.lineWidth=7;g.strokeRect(1,1,w-2,h-2)
    for(const x of [15,497])for(const y of [14,242]){
      g.beginPath();g.arc(x,y,5,0,2*pi);g.fillStyle='#35251e';g.fill()
    }
  })
  m.roadSheet.map.anisotropy=4
  m.hoard=tex(512,256,(g,w,h)=>{
    g.fillStyle='#547975';g.fillRect(0,0,w,h)
    for(let i=0;i<64;i++){
      g.fillStyle='#213e4066';g.fillRect(i*8,0,3,h)
      g.fillStyle='#c5e0d64a';g.fillRect(i*8+4,0,1,h)
    }
    for(let y of [12,242]){
      for(let x=0;x<w;x+=32){g.fillStyle='#ced1c7';g.fillRect(x,y,3,3)}
    }
    weather(g,w,h,4100)
  })
  m.warningStripe=tex(512,64,(g,w,h)=>{
    g.fillStyle='#efb537';g.fillRect(0,0,w,h)
    g.transform(1,0,-.66,1,0,0);g.fillStyle='#282828'
    for(let i=0;i<9;i++)g.fillRect(i*64,0,32,h)
    weather(g,w,h,1200)
  })
  m.jobPanel=tex(1024,160,(g,w,h)=>{
    g.fillStyle='#09515b';g.fillRect(0,0,w,h)
    g.fillStyle='#f3e5b4';g.fillRect(0,h-8,w,8)
    g.fillStyle='#fff';g.textAlign='center';g.font='bold 77px Microsoft YaHei'
    g.fillText('东校园研究生公寓工程',512,94)
    g.font='bold 24px Arial';g.fillText('G R A D U A T E    R E S I D E N C E S       /       桩 基 施 工',512,134)
  })
  m.caution=tex(512,208,(g,w,h)=>{
    g.fillStyle='#f3ebdb';g.fillRect(0,0,w,h)
    g.fillStyle='#ab2517';g.fillRect(5,6,502,92)
    g.textAlign='center';g.font='bold 63px Microsoft YaHei';g.fillStyle='#ffffff'
    g.fillText('施 工 重 地',256,78);g.fillStyle='#212d31';g.fillText('严 禁 入 内',256,176)
  })
  m.cabGlass=new T.MeshStandardMaterial({color:0x526977,metalness:.44,roughness:.18,envMap:m.clouds,envMapIntensity:1.37})
  shapes.hoop??=new T.TorusGeometry(.466,.029,5,16).rotateX(pi/2)
}
export function works(m,box,ground,solid,items){
  finishes(m)
  const r=seeded(1297)
  ground([[boundary,...holes]],m.fillSoil,.057)
  const bank=m.fillSoil.clone();bank.color.set(0x9d856d)
  const bed=m.fillSoil.clone();bed.color.set(0xd5c1a4)
  for(const b of beds){
    const e=corners(b),p=corners(b,3.2)
    ground([[p]],bed,-b[4]+.057)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      const [x,z]=e[i],[X,Z]=e[j],A=V(x,.057,z),B=V(X,.057,Z)
      const C=V(p[i][0],-b[4]+.057,p[i][1]),D=V(p[j][0],-b[4]+.057,p[j][1])
      const g=new T.BufferGeometry().setFromPoints([A,B,C,D])
      g.setIndex([0,2,1,1,2,3]);g.computeVertexNormals()
      g.setAttribute('uv',new T.Float32BufferAttribute([0,0,A.distanceTo(B)/6,0,.53,.64,(A.distanceTo(B)-3.2)/6,.64],2))
      const mesh=new T.Mesh(g,bank);mesh.receiveShadow=true;solid.excavation.scene.add(mesh)
    }
  }
  function group(kind,u,v,a=0,engine=false){
    const [x,z]=coord(u,v),yaw=turn+a,q=Q(0,yaw),base=V(x,.056+bedHeight(x,z),z)
    const o={x,y:base.y,z,yaw,w:0,d:0,h:0,kind,engine,work:true,fixture:true,parts:[],boxes:[]}
    items.push(o)
    let label='chassis'
    const section=id=>{label=id}
    const at=(u,y,v)=>V(u,y,v).applyQuaternion(q).add(base)
    function part(color,u,y,v,w,h,d,rot=Q(),mat='metal',shape='box'){
      const p=at(u,y,v)
      const mesh=box(mat,color,p.x,p.y,p.z,w,h,d,q.clone().multiply(rot),shape)
      mesh.pool.movable=true;mesh.assembly=label;o.parts.push(mesh)
    }
    const hit=(u,y,v,w,h,d)=>{
      const p=at(u,y,v)
      o.w=Math.max(o.w,Math.abs(u)*2+w);o.d=Math.max(o.d,Math.abs(v)*2+d)
      o.h=Math.max(o.h,y+h/2)
      o.boxes.push([p.x,p.y,p.z,w,h,d,yaw])
      solid.push({x:p.x,y:p.y,z:p.z,w,h,d,yaw,kind:engine?'vehicle':'furniture',item:o})
    }
    const tube=(color,u,y,v,w,h,rot=Q(),mat='metal')=>part(color,u,y,v,w,h,w,rot,mat,'cylinder')
    const beam=(color,A,B,w,d=w,mat='metal')=>{
      const p=V(...A),dir=V(...B).sub(p),mid=p.addScaledVector(dir,.5),len=dir.length()
      part(color,mid.x,mid.y,mid.z,w,len,d,Q().setFromUnitVectors(Y,dir.normalize()),mat)
    }
    return {part,hit,tube,beam,section}
  }
  // The site perimeter and the closed lane are separate breakable sections.
  function fence(u,v,a,w,i,short=false){
    const {part,hit,section}=group('hoarding',u,v,a)
    const h=short?1.22:2.46
    section('sheet')
    part(white,0,h/2+.16,0,w-.07,h-.22,.089,Q(),'hoard')
    part(white,0,.249,0,w-.02,.317,.133,Q(),'warningStripe')
    part(silver,0,h+.046,0,w,.092,.14)
    hit(0,h*.5,0,w-.16,h+.16,.164)
    if(i%6===0)for(const side of [-1,1])part(white,0,h*.64,.052*side,1.55,.68,1,Q(0,side>0?0:pi),'caution','plane')
    section('post')
    part(white,-w*.5,h/2,0,.106,h+.21,.168)
    part(0x847b69,-w*.5,.11,0,.42,.23,.54,Q(),'cast')
  }
  function line(u,v,U,V){
    const length=Math.hypot(U-u,V-v),n=Math.ceil(length/4.6)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n
      fence(u+(U-u)*t,v+(V-v)*t,-Math.atan2(V-v,U-u),length/n,i)
    }
  }
  const edge=(s,v)=>82*s+12*v/89
  for(const e of [-1,1]){
    line(edge(-1,89*e),89*e,edge(1,89*e),89*e)
    if(e<0)line(edge(e,-89),-89,edge(e,89),89)
    else for(const [v,t] of [[-89,-23],[-12,89]])line(edge(e,v),v,edge(e,t),t)
  }
  const gate=group('gate',79.64,-17.5,-Math.atan2(1,12/89))
  for(const side of [-1,1]){
    gate.section('post'+side)
    gate.part(0x16474e,side*5.13,2.47,0,.76,4.94,.83)
    gate.part(white,side*5.13,1.12,0,.81,.48,.86,Q(),'warningStripe')
    gate.hit(side*5.13,2.47,0,.76,4.94,.83)
  }
  gate.section('lintel')
  gate.part(white,0,5.36,0,11.46,1.47,.92,Q(),'jobPanel')
  gate.hit(0,5.36,0,11.46,1.47,.92)
  for(const e of [-1,1]){
    const b=group('gateLeaf',79.64+e*.317,-17.5+e*2.348,-Math.atan2(1,12/89))
    b.section('gate')
    b.part(0x16565b,0,1.28,0,4.746,2.54,.147)
    for(let j=-2;j<=2;j++)b.part(0x55817b,j,.997,0,.056,1.95,.18)
    b.part(white,0,.38,0,4.74,.24,.191,Q(),'warningStripe')
    b.part(white,0,1.63,-.103,2.23,.878,1,Q(0,pi),'caution','plane')
    b.hit(0,1.27,0,4.742,2.54,.156)
  }
  for(const [u,v,l,w,a] of [[-3,-17.5,163,11.8,0],[5,-31.7,125,6,.024],[-2,24.5,139,7,-.008],[5,47.1,127,5,0],[69,27,88,7,-1.43],[-69,-6,104,6,-1.43]]){
    const [x,z]=coord(u,v)
    box('workLane',0xffffff,x,.075,z,l,w,1,Q(0,turn+a).multiply(Q(-pi/2)),'plane')
  }
  for(const t of [-1,1])for(let i=0;i<7;i++){
    const [x,z]=coord(78.1-i*3.94,-17.5+1.12*t)
    box('roadSheet',0xd7ccc0,x,.082,z,3.947,2.23,1,Q(0,turn).multiply(Q(-pi/2)),'plane')
  }
  for(const [u,v,w,d] of beds){
    for(const side of [-1,1]){
      for(let j=0;j<Math.floor(w/2);j++){
        if(j===2||j===7)continue
        const left=u-w+2+4*j
        const {part:P,hit,section}=group('guard',left,v+(d+.26)*side)
        section('rail')
        for(const h of [.15,.65,1.18])P(white,0,h,0,3.97,h===.15?.24:.114,.11,Q(),'warningStripe')
        for(const t of [-1,1])P(paintYellow,t*1.961,.625,0,.068,1.242,.089)
        hit(0,.62,0,3.984,1.245,.129)
      }
    }
  }
  for(const [u,v,a] of [[-76,-31,-1.43],[-75,-12,-1.43],[44,81,0],[58,81,0]]){
    const {part:P,hit,section}=group('container',u,v,a)
    section('frame')
    P(0x346579,0,.168,0,11.93,.25,3.5)
    hit(0,1.55,0,11.88,3.07,3.47)
    for(const s of [-1,1]){
      section('wall'+s)
      P(white,0,1.577,s*1.65,11.8,2.85,.193)
      for(const t of [-4.31,-1.19,4.31]){
        P(steel,t,1.78,s*1.762,1.97,1.48,.135)
        P(white,t,1.78,s*1.842,1.77,1.28,.044,Q(),'cabGlass')
        P(white,t,1.78,s*1.88,.055,1.33,.042)
      }
      P(0x37657a,1.53,1.344,s*1.76,1.294,2.281,.113)
      section('end'+s)
      P(white,5.862*s,1.6,0,.211,2.89,3.43)
      for(const t of [-1,1])P(0x3a6575,5.884*s,1.574,t*1.724,.184,3.138,.153)
    }
    section('roof');P(0x22577a,0,3.088,0,12.079,.257,3.86)
  }
  const rigPaint=[paintYellow,0xe25e26,0xe0aa32,0x327e8d]
  function plant(u,v,a,rig,index){
    const color=rigPaint[index%4],{part:P,tube:C,beam:L,hit,section}=group(rig?'drill':'excavator',u,v,a,true)
    const sideOn=Q(pi/2)
    P(black,0,.674,0,4.23,.58,2.7)
    C(steel,0,1.05,0,2.45,.47)
    hit(-.32,1.04,0,5.8,2.06,3.43)
    for(const s of [-1,1]){
      section('track'+s)
      P(black,0,.53,1.36*s,4.74,.92,.785)
      for(let k=-3;k<=3;k++){
        const w=Math.abs(k)===3?.92:.66
        C(steel,k*.75,.51,s*1.377,w,.825,sideOn)
        C(dust,k*.75,.51,s*1.79,w*.57,.085,sideOn)
      }
      for(let j=-8;j<=8;j++)P(steel,j*.296,1.001,s*1.36,.247,.1,.86)
    }
    section('motor')
    P(color,-1.48,1.94,0,3.57,1.47,3.04)
    P(black,-1.48,1.375,0,3.63,.19,3.09)
    P(steel,-1.96,2.69,.22,1.88,.136,1.965)
    for(let k=-3;k<=3;k++)P(black,-1.96+k*.205,2.776,.22,.089,.052,1.65)
    C(black,-1.49,3.22,-.91,.132,1.22)
    C(silver,-1.49,3.876,-.91,.18,.092)
    P(white,-3.275,1.91,0,2.63,.35,1,Q(0,-pi/2),'warningStripe','plane')
    for(const s of [-1,1]){
      P(black,-2.03,2.02,s*1.535,1.63,.782,.042)
      for(let k=-2;k<=2;k++)P(steel,-2.03,2.02+k*.128,s*1.573,1.57,.039,.04)
      P(white,-.539,1.915,s*1.531,.678,.153,.038)
    }
    section('cab')
    P(color,1.15,1.54,1,2.16,.61,1.37)
    P(white,1.09,3.66,1,2.14,.152,1.55)
    P(white,1.1,2.675,1,1.919,1.71,1.29,Q(),'cabGlass')
    for(const s of [-1,1]){
      for(const t of [-1,1])P(black,1.106+t*.948,2.67,1+s*.65,.104,1.77,.101)
      P(black,.72,2.67,1+s*.659,.058,1.76,.064)
    }
    hit(1.1,2.815,1,2,1.857,1.426)
    C(orange,.45,3.87,.587,.221,.282)
    if(rig){
      section('boom')
      P(color,1.52,1.87,-.483,3.63,1.052,1.43)
      for(const s of [-1,1]){
        L(steel,[-.65,2.295,s*.58-.52],[1.63,5.24,s*.58-.52],.32)
        L(silver,[1.57,5.16,s*.58-.52],[3.32,7.47,s*.58-.52],.172)
        L(color,[.16,2,s*.53-.52],[3.41,5.5,s*.53-.52],.29)
      }
      const h=20+index*1.45,step=(h-1)/4
      for(let j=0;j<4;j++){
        section('mast'+j)
        const y=1+(j+.5)*step
        P(color,3.48,y,-.54,.79,step,1.047)
        for(const s of [-1,1]){
          P(steel,3.874,y,-.54+s*.48,.192,step,.158)
          P(black,3.42,y,-.54+s*.53,.36,step-.59,.047)
          P(silver,3.19,y,-.54+s*.541,.06,step,.07)
        }
        P(white,3.45,y+step*.5-.147,-.54,.96,.295,1.157,Q(),'warningStripe')
        C(steel,4.66,y,-.54,.381,step)
        C(black,2.995,y,-.664,.048,step)
      }
      section('mastHead')
      P(color,3.98,h+.31,-.54,2.37,.74,1.21)
      for(const i of [-1,1])C(black,3.98+i*.784,h+.44,-.54,.955,1.255,sideOn)
      section('head')
      P(red,4.065,4.71,-.54,1.08,1.92,1.214)
      C(color,4.64,4.58,-.54,1.62,1.26)
      C(steel,4.64,3.8,-.54,1.34,.39)
      C(dust,4.64,1.51,-.54,.72,3.04)
      for(let j=0;j<10;j++)C(steel,4.64,j*.277+.25,-.54,1.163,.105,Q(.16,j*.4))
      hit(3.53,h/2+.42,-.54,1.07,h-.86,1.14)
      hit(4.63,h/2,-.54,.596,h,.61)
      hit(3.98,h+.31,-.54,2.36,.75,1.22)
      hit(4.64,2.613,-.54,1.506,5.21,1.52)
    }else{
      section('jib')
      const A=[.842,1.86,-.43],B=[3.42,5.49,-.43],D=[6.39,4.21,-.43],E=[7.18,1.04,-.43]
      L(color,A,B,.78,.76);L(color,B,D,.71,.68)
      L(steel,[2,1.427,-.85],[3.19,3.68,-.85],.189)
      L(silver,[3.19,3.68,-.85],[3.57,4.91,-.85],.094)
      L(black,[3.43,5.88,-.43],[6.22,4.7,-.43],.186)
      for(const [x,y,z] of [A,B,D,E])C(steel,x,y,z,.525,.849,sideOn)
      section('arm');L(color,D,E,.61,.57)
      L(silver,[5.79,4.37,-.43],[6.74,1.12,-.43],.14)
      P(dust,6.78,.205,-.43,1.58,.185,1.84,Q(0,0,.047))
      P(steel,7.41,.674,-.43,.209,1.231,1.833,Q(0,0,-.21))
      for(const s of [-1,1]){
        P(steel,6.99,.688,-.43+s*.86,1.056,1.202,.142,Q(0,0,-.25))
        P(black,6.27,.344,-.43+s*.86,1.02,.267,.137,Q(0,0,.27))
        L(black,[1.48,2.34,s*.26-.43],[3.32,5.94,s*.26-.43],.072)
        L(black,[3.32,5.94,s*.26-.43],[6.42,4.65,s*.26-.43],.064)
        L(steel,[5.86,3.83,s*.29-.43],[6.64,1.45,s*.29-.43],.144)
        P(white,5.08,4.761,-.43+s*.35,1.54,.221,.046,Q(0,0,-.418),'warningStripe')
      }
      for(let i=-2;i<=2;i++)P(dust,5.93,.162,-.43+i*.346,.666,.188,.146)
      for(const [a,b] of [[A,B],[B,D],[D,E]])for(let j=0;j<5;j++){
        const t=(j+.5)/5
        hit(a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t,-.43,.855,.92,.71)
      }
      hit(6.9,.64,-.43,1.68,1.25,1.77)
    }
  }
  function truck(u,v,a,mixer,color){
    const {part:P,hit,tube:C,section,beam:L}=group(mixer?'mixer':'tipper',u,v,a,true)
    const wheelQ=Q(pi/2)
    P(black,0,.938,0,8.63,.412,2.37)
    hit(0,.87,0,8.87,1.65,2.54)
    for(const s of [-1,1])for(const x of [-3.27,-1.89,2.9]){
      section('wheel'+s+x)
      C(black,x,.59,s*1.122,1.176,.519,wheelQ)
      C(steel,x,.59,s*1.391,.747,.086,wheelQ)
      C(silver,x,.59,s*1.44,.43,.066,wheelQ)
    }
    section('cab')
    P(color,3.181,1.542,0,2.362,1.33,2.52)
    P(white,3.18,2.61,0,2.32,1.027,2.453,Q(),'cabGlass')
    P(color,3.18,3.176,0,2.41,.202,2.594)
    P(white,3.08,3.404,0,1.655,.29,2.24)
    for(const s of [-1,1]){
      for(const x of [2.04,2.576,4.261])P(color,x,2.581,s*1.243,.142,1.194,.123)
      P(black,4.19,2.6,s*1.474,.199,.61,.162)
      P(black,3.716,1.096,s*1.288,.421,.536,.113)
      P(black,2.788,1.959,s*1.281,.29,.081,.064)
      P(white,3.43,1.794,s*1.277,1.241,.125,.078,Q(),'warningStripe')
      P(steel,1.034,1.04,s*1.087,1.294,.644,.432)
      P(orange,4.464,1.076,s*1.122,.112,.22,.143)
      P(black,3.691,3.312,s*.657,.435,.099,.138)
      P(black,-4.325,.76,s*.792,.16,.29,.672)
      P(red,-4.416,.76,s*.792,.054,.182,.543)
      P(silver,4.12,2.94,s*1.322,.078,.071,.404)
      P(white,4.442,1.095,s*.871,.138,.232,.575)
      P(white,-.1,.82,s*1.27,2.64,.136,.118)
    }
    P(black,4.37,3.087,0,.264,.101,2.631)
    P(black,4.365,2.601,0,.044,1.041,.061)
    for(const z of [-.911,.187])L(black,[4.371,2.13,z],[4.38,2.414,z+.825],.036)
    P(steel,4.384,1.46,0,.142,.857,1.451)
    for(let j=-2;j<=2;j++)P(silver,4.49,1.467+j*.156,0,.061,.054,1.45)
    P(black,4.463,.769,0,.276,.27,2.601)
    P(0xffc531,4.61,.806,0,.035,.22,.47)
    hit(3.19,2.35,0,2.62,2.334,2.59)
    section('load')
    if(mixer){
      const spin=Q(0,0,pi/2-.187)
      C(white,-1.223,2.63,0,2.617,3.49,spin)
      for(const s of [-1,1]){
        P(white,-1.22+2.36*s,2.63-.435*s,0,2.66,1.46,2.66,Q(0,0,s<0?pi/2-.187:-pi/2-.187),'metal','cone')
        for(let j=1;j<=2;j++)C(0x3b8f90,-1.22+s*j*.768,2.63-s*j*.145,0,2.656,.313,spin)
      }
      for(const s of [-1,1]){
        L(steel,[-3.81,1.09,1.04*s],[-3.41,3.19,.46*s],.152)
        L(steel,[-3.74,3.26,.984*s],[-4.51,3.26,.984*s],.084)
        C(steel,-4.51,2.188,s*.948,.106,2.31)
        C(black,-2.005,2.77,0,2.69,.083,spin)
      }
      for(let j=0;j<7;j++)P(silver,-4.518,1.25+.304*j,.647,.077,.067,.756)
      P(orange,-4.07,3.56,0,.827,.625,1.54)
      C(steel,-3.747,1.63,0,.215,3.26)
      L(silver,[-4.1,3.3,0],[-5.265,1.85,0],.508)
      hit(-1.31,2.629,0,5.63,2.523,2.546)
    }else{
      P(color,-1.292,1.37,0,6,.349,2.65)
      for(const s of [-1,1]){
        P(color,-1.292,2.13,s*1.277,6.12,1.465,.154)
        for(let j=0;j<=7;j++)P(color,-4.22+j*.832,2.125,s*1.399,.145,1.54,.126)
        P(white,-1.292,1.498,s*1.455,6.04,.152,.06,Q(),'warningStripe')
        P(color,-1.292+s*2.988,2.11,0,.152,1.47,2.656)
      }
      for(let j=-2;j<=2;j++)P(steel,-4.398,2.177,j*.514,.093,1.27,.081)
      P(white,-4.453,1.594,0,.083,.254,2.612,Q(),'warningStripe')
      for(let j=0;j<5;j++)P(0x926a47,-3.41+j*1.11,2.611,0,1.96,r(.81,1.19),2.15,Q(.1,j*.12),'cast','rock')
      hit(-1.3,2.137,0,6.092,1.637,2.727)
    }
  }
  function pile(u,v,h,cage){
    const {part:P,tube:C,hit,section}=group('pile',u,v)
    h-=bedHeight(...coord(u,v))
    const n=Math.ceil(h/2.4),step=h/n
    for(let j=0;j<n;j++){
      section('pile'+j)
      C(j%2?0xc4bdb1:0xd4c8b7,0,(j+.5)*step,0,1.49,step,Q(),'cast')
      C(0x887764,0,(j+.01)*step,0,1.519,.051)
      if(!j){C(dust,0,.299,0,1.83,.608);C(steel,0,.61,0,1.937,.105)}
    }
    hit(0,h/2,0,1.378,h,1.378)
    section('pileCap')
    if(cage){
      for(let j=0;j<10;j++){
        const a=j*.628319
        P(0x8b482f,.56*Math.cos(a),h+cage/2,.56*Math.sin(a),.061,cage,.065)
      }
      for(let j=.07;j<cage;j+=.42)P(0x703a26,0,h+j,0,1.298,.981,1.298,Q(),'metal','hoop')
      hit(0,h+cage*.5,0,1.127,cage,1.127)
    }
  }
  // Casting lines and bore heads in the two work areas, leaving a route
  // through the middle for plant. Equipment positions are illustrative.
  const rows=[[-69,-48], [12,36],[60,71]]
  for(const [i,[v,t]] of rows.entries())for(let j=0;j<10;j++){
    const u=-62+j*13.4+v*.115
    const height=r(.46,1.87)
    pile(u,v,i===1&&j%4===2?5.2:height,j%3?r(.94,3.2):.48)
    if(j%3!==1)pile(u,t,j%2?height:3.71,j%2?2.4:.91)
  }
  plant(49,-34,2.54,true,0)
  plant(-31,-53,-.54,true,1)
  plant(13,40,-1.4,true,2)
  plant(-52,22,2.11,true,3)
  plant(40,-4,.38,false,0)
  plant(-44,-32,2.8,false,1)
  plant(-9,.32,-.27,false,2)
  plant(56,51,-1.21,false,0)
  truck(23,-22,pi,true,white)
  truck(-12,-13,.056,false,0x37825e)
  truck(-61,-13,pi,false,orange)
  truck(63,24,-1.51,true,white)
  truck(-35,46,.17,false,0xd6a333)
  truck(11,-79,.03,false,0x468474)
  for(const [u,v] of [[-72,-43],[41,-56],[-8,48],[52,27],[-43,2],[32,77],[26,3]]){
    const {hit,tube:C,section}=group('stock',u,v)
    for(let j=0;j<6;j++){
      section('rod'+j)
      const y=j<4?.408:1.013,z=j<4?(j-1.5)*.78:(j-4.5)*.795
      C(j%2?0x97593f:0x804933,0,y,z,.745,7.518,Q(0,0,pi/2))
      for(const e of [-1,1])C(0x281e19,3.763*e,y,z,.655,.033,Q(0,0,pi/2))
    }
    hit(0,.69,0,7.58,1.388,2.991)
  }
  for(const [u,v] of [[-45,-79],[52,-79],[-67,-62],[-56,52],[24,52],[6,-38],[-24,26],[71,78],[65,43]]){
    const {part:P,hit,section}=group('soil',u,v)
    for(let j=0;j<5;j++){
      section('clod'+j)
      P(j%2?0x996643:0xaf7e55,j*2.095-4.1,.59,r(-.79,.79),r(4.91,6.79),r(2.11,4.41),r(4,6.32),Q(r(-.24,.24),j*.6,r(-.22,.22)),'cast','rock')
    }
    hit(0,.821,0,11.93,1.642,4.06)
  }
  for(let j=0;j<14;j++){
    const {part:P,hit,section}=group('cone',-68+9.5*j,-8.22)
    section('marker')
    P(black,0,.07,0,.584,.121,.584)
    P(orange,0,.46,0,.52,.81,.52,Q(),'metal','cone')
    P(white,0,.493,0,.321,.18,.321,Q(),'metal','cone')
    hit(0,.457,0,.391,.89,.391)
  }
}

export function worksGround(world,R){
  const vertices=[],faces=[]
  for(const b of beds){
    const a=vertices.length/3
    for(const t of [0,3.2])for(const [x,z] of corners(b,t))vertices.push(x,t?-b[4]:0,z)
    for(let j=0;j<4;j++){
      const k=a+j,l=a+(j+1)%4
      faces.push(k,k+4,l,l,k+4,l+4)
    }
    faces.push(a+4,a+6,a+5,a+4,a+7,a+6)
  }
  world.createCollider(R.ColliderDesc.trimesh(new Float32Array(vertices),new Uint32Array(faces),R.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(.92))
}
