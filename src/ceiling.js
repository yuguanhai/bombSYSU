import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {V,Q,paint,seeded,shapes} from './graphics.js'
import {grade} from './rubble.js'

const pi=Math.PI,white=0xf5f3e7,steel=0x818f90,iron=0x465355,wire=0x343737,
  charcoal=0x354044,red=0xa5442a,pale=0xe8e6de,wood=0x845430,warm=0xffdda8,cool=0xdaf4ff
const identity=Q(),down=Q(pi/2),tube=Q(0,0,pi/2)
const a=V(),u=V(),up=V(0,1,0),orient=Q()
const ground=V(0,-1,0)

// Low polygon fan and thin, torn sheets. Each mesh is shared by all floors.
function compile(){
  if(shapes.ceilingChip0)return
  function geometry(key,build){
    const p=[],t=[]
    const tri=(a,b,c)=>{p.push(...a,...b,...c);t.push(a[0]+.5,a[2]+.5,b[0]+.5,b[2]+.5,c[0]+.5,c[2]+.5)}
    const shell=(ring,h,swivel=false)=>{
      const top=ring.map(([x,z],i)=>[x,h+(swivel?z*.36:i%3===0?-.103:0),z])
      const low=top.map(([x,y,z])=>[x*.981,y-2*h,z*.981])
      for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length
        if(i&&j){tri(top[0],top[j],top[i]);tri(low[0],low[i],low[j])}
        tri(top[i],top[j],low[j]);tri(top[i],low[j],low[i])
      }
    }
    build(shell)
    const g=shapes[key]=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(t,2))
    g.computeVertexNormals()
  }
  const r=seeded(8603)
  for(let k=0;k<3;k++)geometry('ceilingChip'+k,shell=>{
    const ring=[[-.5,-.43],[r(-.23,.14),-.5],[.413,-.36],[.5,r(-.24,.11)],[.209,.209],[r(-.14,.163),.5],[-.391,.286]]
    shell(ring,.46)
  })
  geometry('ceilingFan',shell=>{
    for(let j=0;j<3;j++){
      const a=j*2*pi/3,c=Math.cos(a),s=Math.sin(a)
      const blade=[[.037,-.019],[.374,-.035],[.479,-.02],[.49,.043],[.451,.065],[.255,.049],[.037,.019]]
      shell(blade.map(([x,z])=>[c*x-s*z,s*x+c*z]),.027,true)
    }
  })
  geometry('ceilingFlap',shell=>{
    const shape=[[-.5,-.5],[.5,-.5],[.482,-.212],[.196,.413],[.116,.233],[-.096,.48],[-.285,.016],[-.476,.092]]
    shell(shape,.4)
  })
}
compile()

export function ceilingMaterials(m){
  const r=seeded(94475)
  const base=(map,color=0xffffff,emissive=0x252522)=>new T.MeshLambertMaterial({map,color,emissive})
  m.ceilingCase=base(null,0xffffff,0x080908)
  m.ceilingPaint=base(paint(256,256,(c,w,h)=>{
    c.fillStyle='#f6f6ee';c.fillRect(0,0,w,h)
    for(let i=0;i<5304;i++){
      c.fillStyle='rgba(87,87,78,'+r(.02,.131)+')';c.fillRect(r(0,w),r(0,h),r(.3,2.1),r(.5,1.79))
    }
  }))
  m.ceilingBoard=base(paint(512,512,(c,w,h)=>{
    c.fillStyle='#7e8887';c.fillRect(0,0,w,h)
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const x=i*w/4,z=j*h/4
      c.fillStyle='#ced2cd';c.fillRect(x+1,z+1,126,126)
      c.fillStyle='#fcfcf6';c.fillRect(x+2,z+2,123,123)
      c.fillStyle=i%2&&j%2?'#dddeda':'#ecece8';c.fillRect(x+4,z+4,120,119)
      c.fillStyle='#5d6c73'
      for(const u of [6,121])for(const v of [6,121])c.fillRect(x+u,z+v,1.33,1.33)
      c.fillStyle='#717a7739'
      for(let a=10;a<119;a+=5)for(let b=10;b<119;b+=5)c.fillRect(x+a,z+b,1.74,1.74)
    }
  }))
  m.ceilingOak=base(paint(512,512,(c,w,h)=>{
    c.fillStyle='#4d392b';c.fillRect(0,0,w,h)
    for(let j=0;j<22;j++){
      const y=j*h/22
      c.fillStyle=['#cd9d6c','#d1a472','#d1a775','#c89867'][Math.floor(r(0,4))]
      c.fillRect(0,y+4,512,19)
      c.fillStyle='#edbe89';c.fillRect(0,y+4,w,1)
      for(let k=0;k<67;k++){
        c.fillStyle='rgba(80,47,16,'+r(.017,.146)+')'
        c.fillRect(r(-92,w),y+r(4,22),r(35,211),r(.43,1.14))
      }
    }
  }),0xffffff,0x21150a)
  m.ceilingVent=base(paint(384,256,(c,w,h)=>{
    c.fillStyle='#343e42';c.fillRect(0,0,w,h)
    for(let i=0;i<13;i++){
      const y=4+i*19
      c.fillStyle='#83918f';c.fillRect(3,y,w-6,9)
      c.fillStyle='#d0d5d0';c.fillRect(3,y+7,w-6,4)
    }
    c.fillStyle='#cdd2ca'
    for(const x of [1,128,252,378])c.fillRect(x,0,6,h)
  }),0xffffff,0x080909)
  m.ceilingEmit=new T.MeshBasicMaterial({toneMapped:false})
  m.ceilingAura=new T.MeshBasicMaterial({map:paint(192,192,(c,w,h)=>{
    const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2)
    g.addColorStop(0,'rgba(255,255,255,.59)');g.addColorStop(.43,'rgba(255,255,255,.267)')
    g.addColorStop(1,'rgba(255,255,255,0)')
    c.fillStyle=g;c.fillRect(0,0,w,h)
  }),transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
}

function node(p,q,parts=[]){return {p,q,parts}}
function add(s,o,mat,col,x,y,z,w,h,d,q=identity,shape='box'){
  const rec=s.batch.add(o,mat,col,V(w,h,d),V(x,y,z),q,shape)
  // Only decorative batches are shadowless. The actual slab still casts.
  if(rec)rec.pool.mesh.castShadow=false
  return rec
}
function body(s,o,col,x,y,z,w,h,d,q=identity,shape='box'){
  return add(s,o,'ceilingCase',col,x,y,z,w,h,d,q,shape)
}
function chord(s,o,col,start,end,r){
  a.copy(end).sub(start);const len=a.length()
  orient.setFromUnitVectors(up,a.normalize())
  body(s,o,col,(start.x+end.x)/2,(start.y+end.y)/2,(start.z+end.z)/2,r,len,r,orient)
}
const skins={
  teaching:{mat:'ceilingPaint',base:0xf2efe3,drop:.139,rail:0xd8d9cb,kind:'strip',hang:.185,fan:true,color:0xfffbed},
  office:{mat:'ceilingBoard',base:0xf4f5ef,drop:.258,rail:0xc9cec5,kind:'panel',hang:.012,color:0xfffceb},
  dorm:{mat:'ceilingPaint',base:0xfff9ea,drop:.053,rail:0xe3dccb,kind:'flush',hang:.031,fan:true,color:0xffedcc},
  lab:{mat:'ceilingBoard',base:0xe5f4f6,drop:.307,rail:0xb8cdce,kind:'clean',hang:.022,color:cool},
  stacks:{mat:'ceilingOak',base:0xffefe2,drop:.32,rail:0x71533c,kind:'linear',hang:.472,color:0xffedce},
  dining:{mat:'ceilingOak',base:0x806c5c,drop:.179,rail:0x383e3f,kind:'shade',hang:.576,color:warm}
}
function purpose(b,tile){
  const {id,kind,name=''}=b
  if(kind==='dormitory'||id>=75&&id<=99)return tile.floor?'dorm':'teaching'
  if(id===100)return 'stacks'
  if(id===3||id===4)return 'dining'
  if(id===9||id===38||/实验|化学|环科|工学院|药学/.test(name)||[48,49,50,61,62,64,66,73,74,101,102,103].includes(id))return 'lab'
  if(id>=13&&id<=35||id===51||name.includes('教学'))return 'teaching'
  return 'office'
}

const dimensions={
  strip:[1.67,.123,.271],panel:[1.21,.083,.635],clean:[1.59,.089,.437],
  linear:[2.17,.114,.19],flush:[.545,.139,.545],shade:[.697,.353,.697],fan:[1.178,.165,1.178]
}
const point=(rig,x,y,z)=>V(x,y,z).applyQuaternion(rig.q).add(rig.p)
const alive=o=>o?.state==='fixed'
function verticalHalf(q,d){
  const {x,y,z,w}=q
  return .5*(Math.abs(2*(x*y+w*z))*d.x+Math.abs(1-2*(x*x+z*z))*d.y+Math.abs(2*(y*z-w*x))*d.z)
}
function rails(s,g){
  const {w,d,nx,nz,style:c,role}=g
  const shallow=role==='dorm',beam=role==='teaching',slat=role==='dining'
  const edge=beam?.198:shallow?.071:.048,h=beam?.134:shallow?.037:.037
  for(let i=0;i<=nx;i++){
    const x=w*(i/nx-.5)
    if(shallow&&i&&i<nx)continue
    body(s,g,c.rail,x,.003,0,edge,h,d)
    if(c.drop>.11&&i&&i<nx){
      body(s,g,iron,x,.061,0,.029,.093,d)
      for(const t of [-1,1])body(s,g,steel,x,c.drop*.5,d*t*.326,.018,c.drop,.021)
    }
  }
  for(let i=0;i<=nz;i++){
    const z=d*(i/nz-.5)
    if(shallow&&i&&i<nz)continue
    body(s,g,c.rail,0,.003,z,w,h*.96,edge)
    if(slat)body(s,g,charcoal,0,-.076,z,w,.131,.126)
  }
  if(slat||role==='lab'){
    const x=w*.362
    body(s,g,slat?0x923f2c:0x416f7a,x,-.126,0,.073,d,.073,down,'cylinder')
    body(s,g,slat?steel:0xa1acac,x+.136,-.091,0,.059,d,.059,down,'cylinder')
    for(const k of [-1,0,1])body(s,g,iron,x+.054,-.087,k*d*.386,.283,.165,.043)
  }
}
function utility(s,p,g){
  const {role}=g
  if(role==='dorm')return
  if(p.index===0&&role!=='dining'){
    const z=-p.d*.181,x=-p.w*.163
    body(s,p,0xa2aaa8,x,-.037,z,.83,.048,.522)
    add(s,p,'ceilingVent',white,x,-.064,z,.78,.478,1,down,'plane')
  }
  if(p.index===g.nx*g.nz-1){
    body(s,p,pale,p.w*.19,-.04,p.d*.22,.196,.057,.196,identity,'cylinder')
    body(s,p,0x888779,p.w*.19,-.074,p.d*.22,.162,.027,.162,identity,'cylinder')
    body(s,p,white,p.w*.19,-.101,p.d*.22,.15,.042,.15,identity,'cylinder')
    body(s,p,red,p.w*.19,-.12,p.d*.22,.042,.014,.042)
  }
}
function layout(g){
  const {w,d,role,style}=g
  const list=[]
  if(role==='office'||role==='dining'){
    for(const i of [-1,1])for(const k of [-1,1]){
      if(role==='office'&&w*d<39&&i===k)continue
      list.push([w*i*.228,d*k*.234,style.kind])
    }
  }else{
    for(const k of [-1,1])list.push([0,d*k*.248,style.kind])
  }
  if(style.fan&&g.b.H>3.11&&w>4.61&&d>4.81)list.push([0,0,'fan'])
  return list
}
function fixture(s,g,index,x,z,kind){
  const {style}=g,fan=kind==='fan',wid=dimensions[kind],size=V(...wid)
  const hang=fan?(g.role==='dorm'?.238:.433):style.hang
  const depth=.032+hang+size.y*.5,front=point(g,x,-depth,z),cap=point(g,x,0,z)
  const mount=node(cap,g.q),lit=node(front,g.q),o=node(front,g.q.clone())
  const w=size.x,d=size.z
  Object.assign(o,{home:front.clone(),s:size,kind,rig:g,index,lit,mount,hang,depth,fan,status:'lit',angle:index*.79})
  // Each fixture is suspended from the slab independently of removable boards.
  body(s,mount,steel,0,style.drop*.5,0,.032,style.drop,.032)
  if(fan||kind==='shade'){
    body(s,mount,fan?white:charcoal,0,-.056,0,.151,.089,.151,identity,'cylinder')
    body(s,mount,fan?steel:wire,0,-.035-hang/2,0,fan?.033:.016,hang+.044,fan?.033:.016)
  }else if(hang>.045){
    for(const i of [-1,1]){
      body(s,mount,iron,w*i*.351,-hang*.5-.02,0,.025,hang+.061,.025)
      body(s,mount,steel,w*i*.351,-.041,0,.131,.041,.072)
    }
  }
  if(!fan)add(s,lit,'ceilingAura',style.color,0,depth-.032,0,
    Math.min(g.w*.95,w+2.31),Math.min(g.d*.574,2.61),1,down,'plane')
  const emit=(x,y,z,w,h,d,q=identity,shape='box')=>add(s,lit,'ceilingEmit',style.color,x,y,z,w,h,d,q,shape)
  switch(kind){
    case 'fan':
      body(s,o,0xa4aeac,0,.024,0,.186,.101,.186,identity,'cylinder')
      body(s,o,0xdde2d7,0,-.023,0,.208,.077,.208,identity,'cylinder')
      body(s,o,0xf1eee2,0,-.054,0,.147,.054,.147,identity,'cylinder')
      body(s,o,0xe8e6dc,0,.012,0,w,.067,d,identity,'ceilingFan')
      break
    case 'shade':
      body(s,o,0x292e2b,0,.135,0,.127,.101,.127,identity,'cylinder')
      body(s,o,0x2b3838,0,.008,0,w,.28,d,identity,'cone')
      body(s,o,0x9f7c49,0,-.134,0,w,.041,d,identity,'cylinder')
      emit(0,-.157,0,w-.054,.038,d-.054,identity,'cylinder')
      break
    case 'flush':
      body(s,o,0xb0ae9c,0,.031,0,w,.074,d,identity,'cylinder')
      emit(0,-.026,0,w-.037,.092,d-.037,identity,'cylinder')
      break
    case 'strip':
      body(s,o,0xc3c9c4,0,.029,0,w,.056,d)
      for(const k of [-1,1]){
        body(s,o,0x989c98,k*(w/2-.021),-.012,0,.052,.102,d)
        emit(0,-.037,k*.067,.044,w-.091,.044,tube,'cylinder')
      }
      body(s,o,0xefefe9,0,-.019,0,w-.084,.063,.051)
      break
    case 'linear':
      body(s,o,0x5f4836,0,.019,0,w,.088,d)
      emit(0,-.037,0,w-.063,.044,d-.062)
      for(const k of [-1,1])body(s,o,wood,k*(w/2-.023),-.014,0,.043,.102,d)
      break
    default:
      body(s,o,kind==='clean'?0xd5e1e2:0x9aabae,0,.012,0,w,.064,d)
      body(s,o,pale,0,-.017,0,w-.049,.039,d-.051)
      emit(0,-.037,0,w-.11,.019,d-.104)
      if(kind==='panel'){
        for(const t of [-1,0,1])body(s,o,0xcdd3d0,t*w*.223,-.048,0,.014,.008,d-.096)
      }else body(s,o,0xc2cdcf,0,-.047,0,w-.104,.008,.022)
      break
  }
  return o
}

export class Ceilings{
  constructor(sim){
    this.s=sim;this.live=new Set();this.lamps=new Set();this.colliders=new Map()
    this.animated=new Set();this.flying=new Set();this.landed=new Set();this.random=seeded(729104)
    this.ray=new R.Ray(V(),ground);this.off=0;this.loss=0;this.falls=0
    this.sparksLeft=4;this.smokeLeft=3
    this.surface=c=>{
      const o=sim.actors.get(c.handle)
      return alive(o)&&(o.kind==='slab'||o.stair===true)||!!sim.rooms?.colliders?.has(c.handle)
    }
  }
  mount(cell,b){
    const {tile}=cell,s=this.s
    if(cell.ceiling||!alive(tile))return
    const role=purpose(b,tile),style=skins[role],w=tile.s.x-.03,d=tile.s.z-.03
    const p=tile.home.clone().setY(tile.home.y-tile.s.y*.5-style.drop)
    const g=cell.ceiling=node(p,tile.q.clone(),cell.lamps)
    const nx=w>=5.55?3:2,nz=d>7.41?3:2
    const saved=b.ceilingDamage?.get(tile.bay)
    Object.assign(g,{role,style,w,d,nx,nz,cell,b,panels:[],lamps:[],high:p.y+style.drop,
      memo:saved||{broken:0,dark:0,gone:0,seen:0},inv:g.q.clone().invert()})
    this.live.add(g)
    rails(s,g)
    const dx=w/nx,dz=d/nz
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const x=(i+.5)*dx-w/2,z=(j+.5)*dz-d/2
      const panel=node(point(g,x,0,z),g.q)
      Object.assign(panel,{w:dx,d:dz,x,z,index:j*nx+i,rig:g})
      g.panels.push(panel)
      if(g.memo.broken&(1<<panel.index)){
        panel.gone=true;this.scar(panel)
      }else{
        add(s,panel,style.mat,style.base,0,0,0,dx-.008,.043,dz-.008)
        utility(s,panel,g)
      }
    }
    for(const [index,[x,z,kind]] of layout(g).entries()){
      if(g.memo.gone&(1<<index)){
        this.wire(g,point(g,x,0,z),index)
        continue
      }
      const o=fixture(s,g,index,x,z,kind)
      g.lamps.push(o);this.lamps.add(o)
      if(g.memo.dark&(1<<index))this.dark(o)
    }
    const blasts=b.blasts||[]
    for(let i=g.memo.seen;i<blasts.length;i++){
      const hit=blasts[i],radius=Math.sqrt(hit.rr/.82)
      this.hit(g,hit.p,radius,radius>9?1.65:1,false)
    }
    g.memo.seen=blasts.length
    this.scan=true
  }
  bind(o){
    if(o.collider)return
    const {x,y,z}=o.p,m=o.s
    o.collider=this.s.world.createCollider(R.ColliderDesc.cuboid(m.x*.483,m.y*.516,m.z*.48).setTranslation(x,y,z).setRotation(o.rig.q))
    this.colliders.set(o.collider.handle,o)
  }
  unbind(o){
    if(!o.collider)return
    this.colliders.delete(o.collider.handle);this.s.world.removeCollider(o.collider,false)
    o.collider=null
  }
  save(g,field,i){
    const map=g.b.ceilingDamage??=new Map()
    g.memo[field]|=1<<i
    map.set(g.cell.tile.bay,g.memo)
  }
  nearby(p,range=23){return p.distanceToSquared(this.s.player.translation())<range*range}
  dark(o){
    if(o.status!=='lit')return
    this.s.batch.erase(o.lit);o.status='dark';this.off++
    this.save(o.rig,'dark',o.index)
    if(!o.fan&&o.kind!=='shade'){
      const {x:w,y:h,z:d}=o.s
      body(this.s,o,0x525c59,0,-h*.38,0,w*.881,.022,d*.788,identity,o.kind==='flush'?'cylinder':'box')
    }
  }
  scar(panel){
    const g=panel.rig,{s}=this
    const r=seeded(1021*g.cell.tile.bay+panel.index)
    // The grid stays anchored to the concrete above the missing board.
    const h=g.style.drop*.58
    body(s,g,iron,panel.x,h,panel.z,panel.w,.037,.047)
    for(const sign of [-1,1]){
      const x=panel.x+sign*panel.w*.278,z=panel.z+sign*panel.d*.188
      body(s,g,steel,x,g.style.drop*.5,z,.02,g.style.drop,.019)
      body(s,g,0x888c88,x,h,z,.053,.041,panel.d*.41)
      const angle=r(.261,.892),depth=r(.244,.495)
      const flap=Q(0,sign>0?0:pi).multiply(Q(angle))
      const arm=V(0,0,depth*.5).applyQuaternion(flap)
      add(s,g,g.style.mat,g.style.base,x,-.017+arm.y,panel.z-sign*panel.d*.494+arm.z,
        panel.w*r(.275,.557),.039,depth,flap,'ceilingFlap')
    }
  }
  wire(g,cap,index){
    const s=this.s,p=cap.clone().sub(g.p).applyQuaternion(g.inv),sign=index%2?1:-1
    const rand=seeded(74+119*g.cell.tile.bay+index*4169),len=rand(.34,.612)
    const mid=p.clone().add(V(.08*sign,-len*.42,rand(-.093,.107))),end=p.clone().add(V(rand(.03,.185)*sign,-len,rand(-.105,.125)))
    body(s,g,steel,p.x,g.style.drop*.5,p.z,.028,g.style.drop,.028)
    body(s,g,iron,p.x,-.013,p.z,.193,.087,.137)
    chord(s,g,wire,p,mid,.027)
    chord(s,g,wire,mid,end,.023)
    for(const k of [-1,1]){
      const tip=end.clone().add(V(k*.072,-.115+k*.018,k*.043))
      chord(s,g,k<0?red:0x268287,end,tip,.015)
      chord(s,g,0xc79456,tip,tip.clone().add(V(.01*k,-.048,0)),.011)
    }
    return end.applyQuaternion(g.q).add(g.p)
  }
  // The shared effect emitter normally scatters in all directions. Limit its
  // ceiling spray to the occupied storey and stop it at the local floor.
  spray(p,n,scale,speed,floor,glass=false,spark=false){
    const fx=this.s.fx
    fx.bitsAt(p,n,scale,speed,glass,spark)
    if(!Array.isArray(fx.bits))return
    for(let i=Math.max(0,fx.bits.length-n);i<fx.bits.length;i++){
      const fragment=fx.bits[i],vy=fragment.v.y=-Math.abs(fragment.v.y)
      const h=Math.max(.01,p.y-floor-.074)
      fragment.life=Math.min(fragment.life,(vy+Math.sqrt(vy*vy+19.62*h))/9.81)
    }
  }
  sparks(p,n,floor){
    if(!this.nearby(p,18)||this.sparksLeft<=0)return
    this.sparksLeft--
    this.spray(p,n,.46,.442,floor,false,true)
    if(this.s.time>(this.clickAt||0)){
      this.clickAt=this.s.time+.099
      this.s.fx.sound?.play?.(2860,319,.126,.074)
    }
  }
  piece(o,where,power,roof,solid){
    if(this.flying.size>=48||!this.nearby(o.p)||!o.parts.length){
      this.s.batch.erase(o);return
    }
    const r=this.random
    const move=o.p.clone().sub(where).setY(0)
    if(move.lengthSq()>.0001)move.normalize()
    move.multiplyScalar(power*r(.48,1.786)).add(V(r(-.56,.56),-r(.51,1.688),r(-.56,.56)))
    const k=solid?2.63:6.29
    const detached=node(o.p.clone(),o.q.clone(),o.parts)
    o.parts=[]
    const cell=o.rig.cell
    Object.assign(detached,{move,spin:V(r(-k,k),r(-k,k),r(-k,k)),s:o.s,source:cell.tile,
      birth:this.s.time,roof,block:o.rig.b.id,sheet:!!o.sheet,check:0,
      floor:cell.origin.y-.015,bounced:false,support:null})
    this.flying.add(detached);this.falls++
  }
  chip(panel,where,power,count){
    const s=this.s,r=this.random,g=panel.rig
    if(this.flying.size>=48||!this.nearby(panel.p))return
    for(let j=0;j<count&&this.flying.size<48;j++){
      const x=panel.x+r(-.31,.31)*panel.w,z=panel.z+r(-.34,.34)*panel.d
      const side=r(.21,.83),dim=V(side,.023+r(.002,.018),side*r(.371,1.21))
      const bit=node(point(g,x,-r(.078,.169),z),g.q.clone().multiply(Q(.033,r(-pi,pi),.045)))
      bit.rig=g;bit.s=dim;bit.sheet=true
      const c=g.role==='stacks'||g.role==='dining'?j%2?wood:0xae7f55:j%3?pale:0xb2b7af
      add(s,bit,'ceilingCase',c,0,0,0,dim.x,dim.y,dim.z,identity,'ceilingChip'+j%3)
      this.piece(bit,where,power,g.high,false)
    }
  }
  breakPanel(panel,where,power,active){
    if(panel.gone)return
    panel.gone=true
    const g=panel.rig,s=this.s
    s.batch.erase(panel);this.save(g,'broken',panel.index);this.loss++
    this.scar(panel)
    if(active&&this.nearby(panel.p)){
      this.chip(panel,where,power,power>1?6:4)
      if(this.smokeLeft>0){
        this.smokeLeft--;s.fx.dust(panel.p,3,1.94,.43)
        this.spray(panel.p,9,.51,.426,g.cell.origin.y)
      }
    }
  }
  fall(o,active){
    if(o.status==='gone')return
    this.unbind(o);this.lamps.delete(o);this.animated.delete(o)
    this.s.batch.erase(o.mount);this.s.batch.erase(o.lit)
    o.status='gone'
    if(active){this.piece(o,o.where||o.home,o.force||.4,o.rig.high,true)}
    else this.s.batch.erase(o)
  }
  disconnect(o,where,power,active,hinge=true){
    const g=o.rig,s=this.s
    if(o.status==='gone')return
    if(o.status==='hanging'){this.fall(o,active);return}
    this.dark(o);this.unbind(o);this.save(g,'gone',o.index)
    o.where=where.clone();o.force=power
    s.batch.erase(o.mount)
    const end=this.wire(g,o.mount.p,o.index)
    if(!active||!this.nearby(o.p)){this.fall(o,false);return}
    this.sparks(o.p,17,g.cell.origin.y)
    if(!o.fan)this.spray(o.p,12,.629,.379,g.cell.origin.y,true)
    if(!hinge||this.animated.size>=9||o.fan||o.kind==='shade'){
      this.fall(o,true);return
    }
    // Torsion about the last clip. Keep the lamp's end pinned until the
    // connector snaps, then transfer its pose to the ballistic part.
    o.status='hanging';o.start=s.time;o.lifetime=this.random(.581,.852)
    const sign=o.index%2?-1:1
    o.sign=sign;o.arc=V(sign*o.s.x*.496,o.s.y*.477,0)
    o.pin=o.arc.clone().applyQuaternion(g.q).add(o.home);o.end=end
    if(o.hang>.05)body(s,o.mount,wire,o.arc.x,-o.hang*.5-.013,0,.023,o.hang+.052,.024)
    this.animated.add(o)
  }
  hit(g,p,r,power,active){
    const deltaY=g.p.y-p.y
    // One slab insulates the next room. Above-floor blasts only reach
    // through once the main structure itself is gone.
    if(p.y>g.high+.18||p.y<g.cell.origin.y-.77||deltaY>r+1.1)return
    if(Math.abs(p.x-g.p.x)>r+g.w+g.d||Math.abs(p.z-g.p.z)>r+g.w+g.d)return
    const radius=r*(power>1.61?.641:.536)
    for(const panel of g.panels){
      if(panel.gone)continue
      a.copy(p).sub(panel.p).applyQuaternion(g.inv)
      const x=Math.max(0,Math.abs(a.x)-panel.w*.393)
      const z=Math.max(0,Math.abs(a.z)-panel.d*.393)
      const limit=radius*(.947+.123*Math.sin(panel.index*13+g.cell.tile.bay))
      if(x*x+z*z+deltaY*deltaY<limit*limit)this.breakPanel(panel,p,power,active)
    }
    for(const o of g.lamps){
      if(o.status==='gone')continue
      const d=o.home.distanceTo(p)
      if(d<r*.741)this.disconnect(o,p,power,active,d>radius*.517)
      else if(d<r*.947)this.dark(o)
    }
  }
  direct(c,p,strong){
    const o=this.colliders.get(c.handle)
    if(!o)return false
    this.disconnect(o,p,strong?1.5:.63,true,!strong)
    if(strong)this.hit(o.rig,o.home,2.41,1.3,true)
    return true
  }
  tick(){
    this.sparksLeft=4;this.smokeLeft=3
    const s=this.s,pos=s.player.translation()
    if(this.scan||s.round%6===0){
      this.scan=false
      const close=[]
      for(const o of this.lamps){
        if(o.status==='hanging')continue
        const dist=o.p.distanceToSquared(pos),dy=o.p.y-pos.y
        if(dy>.07&&dy<5.3&&dist<56.25){o.range=dist;close.push(o)}
      }
      const best=new Set(close.sort((a,b)=>a.range-b.range).slice(0,12))
      for(const o of this.colliders.values())if(!best.has(o))this.unbind(o)
      for(const o of best)this.bind(o)
    }
    for(const o of this.colliders.values())if(o.fan&&o.status==='lit'){
      o.q.copy(o.rig.q).multiply(orient.setFromAxisAngle(up,s.time*5.4+o.angle))
      s.batch.update(o)
    }
    for(const o of this.animated){
      const t=s.time-o.start
      if(t>o.lifetime){this.fall(o,true);continue}
      if(t>.19&&!o.arcFlash){this.sparks(o.end,9,o.rig.cell.origin.y);o.arcFlash=true}
      const angle=o.sign*Math.min(1.356,(1-Math.cos(t*4.91))*.703)
      o.q.copy(o.rig.q).multiply(orient.setFromAxisAngle(a.set(0,0,1),angle))
      o.p.copy(o.arc).applyQuaternion(o.q).negate().add(o.pin)
      s.batch.update(o)
    }
    this.debris()
  }
  // Just the nearest lightweight panels fly. Sweep against the real lower
  // slab or furnishings and cap the rotating part at the supporting soffit.
  // Ceiling decor never becomes a rigid body in the building graph.
  probe(o){
    const s=this.s,y=grade(s,o.p,o.block)
    this.ray.origin=o.p
    const hit=s.world.castRay(this.ray,Math.max(.03,o.p.y-y+.1),true,R.QueryFilterFlags.ONLY_FIXED,undefined,undefined,undefined,this.surface)
    o.check=4;o.support=null;o.floor=y
    if(hit&&hit.timeOfImpact>.005){
      o.floor=Math.max(y,o.p.y-hit.timeOfImpact)
      o.support=s.actors.get(hit.collider.handle)||s.rooms?.colliders?.get(hit.collider.handle)
    }
  }
  discard(set,o){set.delete(o);this.s.batch.erase(o)}
  debris(){
    const s=this.s,dt=1/60
    let chips=2
    for(const o of this.landed){
      if(s.time-o.birth>9.5||!this.nearby(o.p,25)||o.support&&(o.support.gone||o.support.state&&o.support.state!=='fixed')){
        this.discard(this.landed,o)
      }
    }
    for(const o of this.flying){
      const {p,q,move,spin}=o
      if(s.time-o.birth>3.4||!this.nearby(p,29)){this.discard(this.flying,o);continue}
      if(--o.check<0||o.support?.gone||o.support?.state&&o.support.state!=='fixed')this.probe(o)
      move.y-=9.81*dt
      if(o.sheet){
        const flutter=Math.cos(s.time*10.3+p.z*7.4)*.031
        move.x=move.x*.987+flutter;move.z=move.z*.987-flutter*.849
        move.y*=.993
      }
      p.addScaledVector(move,dt)
      const speed=spin.length()
      if(speed>.015)q.premultiply(orient.setFromAxisAngle(u.copy(spin).multiplyScalar(1/speed),speed*dt))
      let h=verticalHalf(q,o.s)
      if(p.y+h>o.roof-.02){p.y=o.roof-h-.02;move.y=Math.min(-.31,move.y)}
      if(move.y<0&&p.y-h<=o.floor+.019){
        if(o.check<4)this.probe(o)
        if(p.y-h>o.floor+.025){s.batch.update(o);continue}
        if(!o.bounced){
          o.bounced=true
          if(chips>0&&move.y< -3){
            chips--;s.fx.bitsAt(p,o.sheet?3:6,.359,.216,!o.sheet)
            if(!o.sheet)s.fx.sound?.play?.(853,128,.087,.117)
          }
          move.y=-move.y*(o.sheet?.092:.174)
          move.x*=.327;move.z*=.327;spin.multiplyScalar(.44)
        }else{
          o.contact=(o.contact||0)+dt
          u.copy(up).applyQuaternion(q)
          if(u.y<0)u.negate()
          orient.setFromUnitVectors(u,up).multiply(q)
          q.slerp(orient,.39)
          move.multiplyScalar(.592);spin.multiplyScalar(.562)
          h=verticalHalf(q,o.s)
          if(o.contact>.138||u.y>.999){
            this.flying.delete(o);this.landed.add(o)
            if(this.landed.size>36)this.discard(this.landed,this.landed.values().next().value)
          }
        }
        p.y=o.floor+h+.005
      }
      s.batch.update(o)
    }
  }
  blast(p,r,power){
    for(const o of this.landed)if(o.p.distanceToSquared(p)<r*r*.598)this.discard(this.landed,o)
    for(const g of this.live)this.hit(g,p,r,power,true)
  }
  release(cell,fallen){
    const g=cell.ceiling
    if(!g)return
    this.live.delete(g)
    if(!fallen){
      for(const set of [this.flying,this.landed])for(const o of set)if(o.source===cell.tile)this.discard(set,o)
    }
    const show=fallen&&this.nearby(g.p,21)&&this.flying.size<45
    for(const o of g.lamps){
      if(o.status==='gone')continue
      if(show){this.sparks(o.p,7,g.cell.origin.y);this.dark(o)}
      this.fall(o,show)
    }
    for(const panel of g.panels){
      if(show&&!panel.gone)this.chip(panel,cell.origin,.49,2)
      this.s.batch.erase(panel)
    }
    this.s.batch.erase(g);cell.ceiling=null
  }
}
