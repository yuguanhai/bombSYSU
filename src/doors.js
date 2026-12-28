import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {V,Q,paint,shapes,clamp,seeded} from './graphics.js'

// Survey cells describe tributary slabs. Align the few columns centred on a
// doorway with its jamb, retaining the same corner key on every storey.
const jambs={
  14:[59.79,-231.67,0,-1.32],16:[59.79,-145.49,0,-1.29],17:[59.785,-102.514,0,-1.34],
  22:[170.154,-185.171,-.89,0],23:[161.976,-127.194,-.96,0],32:[115.687,-174.158,1.06,0],
  34:[353.608,-349.667,-.911,-.524],54:[-219.414,27.493,1.002,-.801],
  55:[-264.169,62.765,1.003,-.801],68:[-322.826,-157.964,-.807,.002],
  100:[-9.096,-11.712,1.67,-.005],101:[201.98,-106.264,-.499,1.59]
}
export function entrancePier(id,x,z){
  const a=jambs[id]
  return a&&Math.abs(a[0]-x)<.18&&Math.abs(a[1]-z)<.18?[x+a[2],z+a[3]]:[x,z]
}
const pi=Math.PI,steel=0xb9c6c3,brass=0xc7a473,seal=0x253636,white=0xeef6ef
const palette={
  public:[0x3d5659,steel,0xb6d8df],dorm:[0x36574f,0xa7b1a5,0xc5dbc6],
  canteen:[0x6e4537,brass,0xe9d4b4],college:[0x504a42,brass,0xcee1de],
  library:[0x274547,steel,0xa8d9dd],office:[0x324041,brass,0xc4d9d6]
}
export function doorMaterials(m){
  // Isolate the matrices updated while swinging from the city-wide metal
  // and concrete pools, which can each have tens of thousands of slots.
  m.doorHardware=m.metal
  const glass=paint(256,512,(g,w,h)=>{
    const tint=g.createLinearGradient(0,0,0,h)
    for(const [k,c] of [[0,'#617787'],[.32,'#95b3bf'],[.59,'#a1bec1'],[.92,'#40636c'],[1,'#34545e']])tint.addColorStop(k,c)
    g.fillStyle=tint;g.fillRect(0,0,w,h)
    const R=seeded(241)
    for(let i=0;i<60;i++){
      g.fillStyle='rgba(235,250,255,'+R(.025,.079)+')'
      g.fillRect(R(0,w),R(0,80),R(1,4),R(60,420))
    }
    g.fillStyle='#f1fcff21'
    for(const x of [20,63]){
      g.beginPath();g.moveTo(x,0);g.lineTo(x+20,0);g.lineTo(x-168,h);g.lineTo(x-188,h);g.fill()
    }
    for(let k=0;k<460;k++){
      const x=R(0,w),y=h-140*R()**3
      g.fillStyle='#e8e4dd3a';g.fillRect(x,y,R(.8,2.8),R(.4,1.4))
    }
  })
  m.doorPane=new T.MeshStandardMaterial({map:glass,roughness:.136,metalness:.18,envMap:m.clouds,
    envMapIntensity:.83,transparent:true,opacity:.56,side:T.DoubleSide,depthWrite:false,forceSinglePass:true})
  for(const [key,name] of [['sensor','自动门'],['push','推'],['pull','拉']]){
    m['door'+key]=new T.MeshLambertMaterial({map:paint(384,128,(g,w,h)=>{
      g.fillStyle='#e6ede4';g.fillRect(0,0,w,h)
      g.fillStyle=key==='sensor'?'#2d6054':'#226860';g.fillRect(3,3,w-6,h-6)
      g.fillStyle='#f6f6ee';g.font='bold 76px Microsoft YaHei';g.textAlign='center'
      g.fillText(name,w/2,86)
      g.font='700 24px Arial';g.fillText(key==='sensor'?'AUTOMATIC':key==='push'?'PUSH':'PULL',w/2,115)
      for(const s of [-1,1])for(let j=0;j<2;j++){
        const x=w/2+s*(132+j*19)
        g.beginPath();g.lineWidth=6;g.strokeStyle='#e2e6d6'
        g.moveTo(x,42);g.lineTo(x+s*12,64);g.lineTo(x,86);g.stroke()
      }
    })})
    m['door'+key].map.anisotropy=4
  }
  // Thin, irregular laminated splinters retain a light-catching bevel.
  if(!shapes.doorShard){
    const path=new T.Shape()
    path.moveTo(-.42,-.49);path.lineTo(-.45,.18);path.lineTo(.36,.48)
    path.lineTo(.47,.22);path.lineTo(.09,-.29);path.closePath()
    const g=new T.ExtrudeGeometry(path,{depth:.81,bevelSize:.015,bevelThickness:.08,bevelSegments:1})
    shapes.doorShard=g.translate(0,0,-.405)
  }
}

// Lintels own all of the existing thresholds, signage and masonry. Only
// insert a moving leaf in a *clear* opening. Never cover an arcade, window,
// folded glass panel, or a doorway that has already been demolished.
const has=(o,key)=>o.parts.some(a=>a.pool.mat===key)
const eq=(a,b)=>Math.abs(a-b)<.001
function readPortal(b,o){
  const {id,H}=b,f=o.floor,w=o.s.x,sy=o.s.y
  if(o.kind!=='wall'||!o.overhead||o.state!=='fixed'||w<1.59)return
  const floor=b.ground+f*H
  const design=(style,auto,width,height,clear,depth=0,shift=0,lift=0,trim=false)=>({
    style,auto,width,height,clear,depth,shift,floor:floor+lift,trim
  })
  if(id===100){
    // The northern opening is one storey above the south portico.
    if(f===1&&eq(o.p.y,8.23)&&Math.abs(o.p.x-b.cx)<1)return design('library',true,w,1.94,2.27,.095)
    if(has(o,'libLetter'))return design('library',true,w-(f?.45:.01),3.18,2.51,.084)
    return
  }
  if(id===41||id===72){
    if(eq(sy,.897))return design('office',true,Math.min((w+.32)*.561,2.998)-.026,f?2.88:3,Math.min((w+.32)*.561,2.998)-.046,.063,0,f?0:.135,true)
    if(!f&&eq(sy,.72)&&(has(o,'lakesideDining')||has(o,'plaque'+id)))return design('office',false,w-.24,3.16,2.17)
    return
  }
  if(f)return
  if(id===102){
    if(has(o,'cseName'))return design('office',true,3.29,2.74,3.24,.148,0,.45,true)
    return
  }
  if(id===103){
    if(eq(sy,.96))return design('college',true,w-.32,2.62,w-.36,.254,0,o.p.z> -510?.35:.025,true)
    return
  }
  if(id===101&&eq(sy,.83))return design('college',true,w-.09,3.11,1.93,.053)
  if(id===38&&eq(sy,.29)&&Math.abs(o.p.x-231.64)<.6&&Math.abs(o.p.z+358.75)<.6)
    return design('office',true,w-.16,3.42,2.68,.054)
  if(id===3||id===4||id===8){
    if(eq(sy,.96)&&has(o,id===3?'lifeCanteen':id===4?'lifeNorth':'lifeCentre'))return design(id===3?'canteen':'office',true,w-.72,2.89,2.48,.185,0,.129)
    return
  }
  if(!has(o,'plaque'+id))return
  if(b.kind==='dormitory'&&eq(sy,.84))return design('dorm',false,w-.56,H-.949,2.1,.096)
  if(id>=13&&eq(sy,.83)){
    const gap=Math.min(1.02,(w+.04)*.26)*2-.098
    return design(id<=33?'public':'college',false,w-.34,(H-.835)*.88-.065,gap,.146,0,0,true)
  }
  if(eq(sy,.96))return design('office',true,w-.51,H-1.09,2.22,.096)
}

// Move the opening within the frontage of the asymmetrical dormitory bays.
// The opaque jamb covers the column, leaving a direct one-metre route.
function avoidPost(b,o,d){
  let left=-d.width*.5,right=-left
  const inv=o.q.clone().invert()
  for(const post of b.pieces){
    if(post.kind!=='post'||post.floor!==o.floor||Math.abs(post.home.x-o.home.x)>4||Math.abs(post.home.z-o.home.z)>4)continue
    const p=post.home.clone().sub(o.home).applyQuaternion(inv)
    if(Math.abs(p.z)>.98||Math.abs(p.x)>d.width*.5)continue
    if(p.x>=0)right=Math.min(right,p.x-.27)
    else left=Math.max(left,p.x+.27)
  }
  if(right-left>=1.14){
    d.clear=Math.min(d.clear,right-left)
    d.shift=clamp(0,left+d.clear*.5,right-d.clear*.5)
  }
}

function attached(d){
  const {head,other}=d
  return head.state==='fixed'&&(!head.top||head.top.state==='fixed')&&(!head.base||head.base.state==='fixed')
    &&(!other||other.state==='fixed')
}
const each=[-1,1]
const pos=(d,x,y,z)=>V(x,y,z).applyQuaternion(d.q).add(d.p)
const yaw=V(0,1,0)
function buildLeaf(s,d,x,w,h,bit,side=0){
  const [paint,metal,tint]=palette[d.style]
  const dorm=d.style==='dorm',push=d.style==='public'||d.style==='canteen',sliding=d.auto
  const q=d.q.clone(),z=side&&sliding?.107:0
  const o={p:pos(d,x,h*.5+.027,z),s:V(w,h,.073),q,x,z,bit,side,parts:[],door:d,block:d.block}
  const part=(mat,c,x,y,z,w,h,D,r,shape)=>s.batch.add(o,mat==='metal'||mat==='solid'?'doorHardware':mat,c,V(w,h,D),V(x,y,z),r,shape)
  const bar=(color,u,v,z,W,H,D)=>part('metal',color,u,v,z,W,H,D)
  const rail=side?(dorm?.083:sliding?.034:.047):.054
  const foot=side?(dorm?.43:push?.228:.128):.16
  const doorGlass=part('doorPane',tint,0,(foot-.067)/2,0,w-rail*1.1,h-foot-.049,1,Q(),'plane')
  doorGlass.pool.mesh.castShadow=false
  for(const i of each)bar(paint,i*(w-rail)*.5,0,0,rail,h,.075)
  bar(paint,0,(h-.069)/2,0,w,.069,.081)
  bar(paint,0,(foot-h)/2,0,w,foot,.077)
  bar(metal,0,foot-h*.5+.009,.004,w,.026,.087)
  const band=Math.min(h*.593,1.27)-h*.5
  for(const v of [-.041,.041])part('solid',0xdfe6db,0,band,v*.21,w-2*rail,.071,.012)
  if(!side){
    bar(paint,0,band-.083,0,w,.05,.077)
  }else if(sliding){
    for(const sign of each){
      part('doorsensor',white,0,band+.185,sign*.019,Math.min(.424,w*.76),.148,1,Q(0,sign<0?pi:0),'plane')
      bar(metal,-side*(w*.5-.058),0,sign*.033,.023,h-.106,.016)
    }
  }else{
    const u=-side*(w*.5-.118)
    for(const sign of each){
      // Pull on the street side, panic bar or matching pull on the inside.
      if(push&&sign<0){
        bar(metal,0,1.04-h*.5,-.116,w*.862,.066,.053)
        for(const i of each)bar(paint,i*w*.36,1.04-h*.5,-.076,.084,.092,.093)
      }else{
        const length=dorm?.37:.622
        part('metal',metal,u,1.032-h*.5,sign*.117,.044,length,.044,Q(),'cylinder')
        for(const i of each)bar(metal,u,1.032-h*.5+i*length*.423,sign*.062,.034,.036,.113)
      }
      part(sign>0?'doorpush':'doorpull',white,0,band+.153,sign*.019,.29,.104,1,Q(0,sign<0?pi:0),'plane')
    }
    for(const v of [-.38,.38])part('metal',metal,side*w*.5,h*v,0,.04,.156,.04,Q(),'cylinder')
    bar(metal,side*w*.26,h*.5-.116,.051,.267,.091,.106)
    if(dorm){
      bar(paint,0,.068-h*.5,.01,w-.053,.069,.09)
      for(let i=0;i<5;i++)bar(metal,0,.179+i*.035-h*.5,.044,w-.22,.018,.028)
    }
  }
  if(side)bar(seal,-side*w*.5,0,0,.021,h,.062)
  return o
}

const sc=V(),local=V(),tmp=V()
export class Doors{
  constructor(s){
    this.s=s
    this.cache=new WeakMap()
    this.active=new Map();this.colliders=new Map()
    this.last=V(Infinity,0,Infinity);this.random=seeded(9137)
    this.debris=0;this.broken=0
  }
  portals(b){
    let entries=this.cache.get(b.pieces)
    if(entries)return entries
    entries=[]
    for(let k=0;k<b.pieces.length;k++){
      const head=b.pieces[k],design=readPortal(b,head)
      if(!design)continue
      if(!design.trim&&b.id!==100)avoidPost(b,head,design)
      const {floor,shift,depth}=design
      const p=V(shift,0,depth).applyQuaternion(head.q).add(head.home).setY(floor)
      let other
      if(b.id===100&&eq(head.p.y,8.23))other=b.pieces.find(o=>o.stair&&eq(o.s.z,6.34)&&Math.abs(o.home.x-p.x)<1)
      entries.push({...design,p,q:head.q.clone(),inv:head.q.clone().invert(),head,other,b,key:k,block:b.id})
    }
    this.cache.set(b.pieces,entries)
    return entries
  }
  // Keep a landing on both sides of each physical doorway. Project the
  // actual desk or room wall onto the local axes, even in angled wings.
  blocksDoor(b,key,p,q,w,h,d){
    if(b.landings?.has(key))return true
    for(const entry of this.portals(b)){
      if(Math.abs(p.y-h*.5-entry.p.y)>.52||p.distanceToSquared(entry.p)>104)continue
      const a=local.copy(p).sub(entry.p).applyQuaternion(entry.inv)
      const axis=tmp.set(1,0,0).applyQuaternion(q).applyQuaternion(entry.inv)
      const u=Math.abs(axis.x),v=Math.abs(axis.z)
      // Wide college lobbies continue one bay into the building. The
      // facade and structural grid need not be perpendicular here.
      const vestibule=entry.clear>=2.9?5.85:1.93
      if(Math.abs(a.x)>.5*(entry.clear+u*w+v*d)+.2||Math.abs(a.z)>vestibule+.5*(v*w+u*d))continue
      ;(b.landings??=new Set()).add(key)
      return true
    }
    return false
  }
  install(entry){
    const s=this.s,d={...entry,parts:[],panels:[],progress:0,hold:0,direction:1}
    const mask=d.b.doorLoss?.get(d.key)||0
    const [paint,metal]=palette[d.style],w=d.width,gap=d.clear
    const h=d.auto?Math.min(d.height-.036,d.style==='office'?2.73:2.59):d.height-(d.trim?.035:.109)
    const frame=(color,x,y,z,a,H,D,m='metal')=>s.batch.add(d,m,color,V(a,H,D),V(x,y,z))
    if(!(mask&16)){
      if(d.auto){
        const trackH=h+.082
        frame(paint,0,trackH,.077,w,.116,.242)
        frame(metal,0,trackH+.036,.207,w,.027,.034)
        for(const sign of each){
          frame(seal,0,trackH,.09+sign*.141,.268,.092,.067)
          frame(0x6eeeb2,0,trackH-.022,.09+sign*.18,.044,.017,.012,'solid')
        }
      }else if(!d.trim)frame(paint,0,h+.059,0,w,.109,.147)
      const over=d.height-h-.139
      if(over>.055){
        frame(0xa4bac4,0,d.height-over*.5,-.034,w-.047,over,.02,'doorPane')
        frame(paint,0,d.height-.01,0,w,.05,.059)
        const n=Math.ceil(w/1.65)
        for(let i=1;i<n;i++)frame(paint,w*(i/n-.5),d.height-over/2,0,.05,over,.084)
      }
      if(!d.trim)for(const k of each)frame(paint,k*gap*.5,1e-3+h*.5,0,.061,h,.106)
    }
    const panel=(x,width,bit,side)=>{
      if((mask&bit)||width<.135)return
      const o=buildLeaf(s,d,x,width,h,bit,side)
      // Keep moving leaves outside the structural graph. Their Rapier
      // shapes are ray targets, but bicycles use the existing bypass group.
      // Include the rubber meeting stile so a centre shot hits the shut door.
      const c=R.ColliderDesc.cuboid(side?gap*.25:width*.498,h*.498,.035)
        .setTranslation(o.p.x,o.p.y,o.p.z).setRotation(o.q)
        .setCollisionGroups(0x0002ffff).setFriction(.38)
      o.collider=s.world.createCollider(c)
      this.colliders.set(o.collider.handle,o)
      d.panels.push(o)
    }
    for(const k of each){
      const width=w*.5-k*d.shift-gap*.5
      if(!d.trim||!d.auto)panel(k*(gap+width)*.5,width-(d.trim?.083:.046),k<0?4:8,0)
      panel(k*gap*.25,gap*.5-.021,k<0?1:2,k)
    }
    this.active.set(d.head,d)
    return d
  }
  remove(o){
    if(o.gone)return
    this.s.batch.erase(o);o.gone=true
    this.colliders.delete(o.collider.handle)
    this.s.world.removeCollider(o.collider,false)
    o.collider=null
  }
  remember(d,bit){
    const saved=d.b.doorLoss??=new Map()
    saved.set(d.key,(saved.get(d.key)||0)|bit)
  }
  debrisPiece(o,p,dim,v,glass,color){
    const s=this.s,r=this.random
    const part={p,q:o.q.clone(),s:dim,kind:'chunk',block:o.block,parts:[],doorDebris:true}
    s.batch.add(part,glass?'edgeGlass':'metal',color,dim,V(),Q(),glass&&shapes.doorShard?'doorShard':'box')
    s.rubble.throw(part,v,V(r(-6,6),r(-7,7),r(-4,4)))
  }
  smash(o,from,energy){
    if(o.gone)return
    this.remember(o.door,o.bit)
    this.remove(o)
    this.broken++
    const s=this.s
    if(o.p.distanceToSquared(s.player.translation())>130**2||this.debris>=42)return
    const r=this.random,w=o.s.x,h=o.s.y
    const kick=V().subVectors(o.p,from)
    if(kick.lengthSq()<.022)kick.set(0,0,-1).applyQuaternion(o.q)
    kick.normalize().multiplyScalar(clamp(energy*4.5,1.1,13))
    s.fx.glass(o.p,o.q)
    s.fx.bitsAt(o.p,energy>.9?21:11,.75,.56*energy,true)
    if(energy>.85)s.fx.bitsAt(o.p,8,.53,.5*energy,false,true)
    const [paint,metal]=palette[o.door.style]
    // Jambs come off in half lengths. The push bar and kick strip carry
    // their own angular momentum and bounce on the actual landing.
    const n=s.rubble.moving.size>300?4:energy>1.1?13:10
    for(let i=0;i<n&&this.debris<42;i++,this.debris++){
      const stem=i<2,glass=i>3,side=i%2?1:-1
      const u=stem?side*(w*.5-.026):glass?r(-.39,.39)*w:0
      const y=stem?side*h*.22:glass?r(-.4,.39)*h:i===2?-h*.5+.083:-.16
      const p=pos(o,u,y,0)
      const dim=glass?V(r(.064,.24),r(.14,.42),.012):stem?V(.048,h*r(.36,.54),.071):
        i===2?V(w*.81,.119,.068):V(w*.54,.035,.041)
      const v=kick.clone().multiplyScalar(r(.54,1.19)).add(V(r(-1.58,1.58),r(.28,2.34),r(-1.58,1.58)))
      if(glass)v.multiplyScalar(1.34)
      this.debrisPiece(o,p,dim,v,glass,glass?(i%2?0xdef9ff:0x9fe6ef):i===3?metal:paint)
    }
  }
  peel(d,origin,power){
    if(!d.parts.length)return
    this.remember(d,16);this.s.batch.erase(d)
    if(this.debris>40||d.p.distanceToSquared(this.s.player.translation())>100**2)return
    const p=pos(d,0,d.height-.13,.08)
    for(const k of each){
      const v=pos(d,k*.5,0,0).sub(d.p)
      this.debrisPiece(d,p.clone().addScaledVector(v,d.width*.42),V(Math.min(1.42,d.width*.39),.11,.056),
        p.clone().sub(origin).normalize().multiplyScalar(power*2).addScaledVector(v,2),false,palette[d.style][0])
      this.debris++
    }
  }
  direct(c,eye,strong){
    const hit=this.colliders.get((c.collider||c).handle)
    if(!hit)return false
    this.smash(hit,eye,strong?1.4:.76)
    if(strong){
      for(const o of hit.door.panels)if(o!==hit&&o.p.distanceToSquared(hit.p)<2.64)this.smash(o,eye,.98)
    }
    return true
  }
  blast(p,r,power=1){
    // Remote strikes may precede the player's first approach to a plot.
    // Store the broken mask by member order, matching sleepSite/wakeSite.
    for(const b of this.s.plots){
      if(!b.pieces.length||Math.abs(b.cx-p.x)>b.w*.5+r+3||Math.abs(b.cz-p.z)>b.d*.5+r+3)continue
      for(const a of this.portals(b)){
        if(!attached(a)||a.p.distanceToSquared(p)>(r+5)**2)continue
        const d=this.active.get(a.head)||this.install(a)
        for(const o of d.panels){
          if(o.gone)continue
          const v=sc.copy(p).sub(o.p).applyQuaternion(o.q.clone().invert())
          const dist=Math.hypot(Math.max(0,Math.abs(v.x)-o.s.x*.5),Math.max(0,Math.abs(v.y)-o.s.y*.5),v.z)
          if(dist<r*.96)this.smash(o,p,power*(1-.72*dist/r))
        }
        if(pos(d,0,d.height,0).distanceTo(p)<r*.62)this.peel(d,p,power)
      }
    }
  }
  impacts(d){
    const s=this.s
    // Intact glass also yields to free-falling beams. Only probe real
    // contacts and defer collider removal until Rapier releases the pair.
    for(const o of d.panels){
      if(o.gone)continue
      let hit
      s.world.contactPairsWith(o.collider,c=>{
        const a=s.actors.get(c.handle),v=a?.pre
        if(!v||a.state!=='free')return
        const speed=Math.hypot(v.x,v.y,v.z)
        if(speed>2.5&&speed*speed*a.weight>48)hit=a.p
      })
      if(hit)this.smash(o,hit,.81)
    }
  }
  move(d,p){
    const s=this.s
    const v=local.copy(p).sub(d.p).applyQuaternion(d.inv)
    const speed=Math.abs(tmp.copy(s.vel).applyQuaternion(d.inv).z)
    const near=Math.abs(v.z)
    const threshold=s.riding?5+speed*.41:2.04+Math.max(0,speed-4)*.255
    if(v.y>-.09&&v.y<d.height+.37&&Math.abs(v.x)<d.clear*.5+.51&&near<threshold){
      if(!d.progress)d.direction=v.z<0?-1:1
      d.hold=s.time+(s.riding?.9:1.11)
    }
    const opening=s.time<d.hold
    const t=clamp(d.progress+(opening?(s.riding?.122:d.auto?.051:.062):-.031))
    // Spawn close to a threshold or reach it at a sprint without trapping
    // the controller between the two edges of a closing door.
    const next=opening&&near<.73?1:t
    if(d.progress===next)return
    d.progress=next
    const eased=next*next*(3-2*next)
    for(const o of d.panels){
      if(!o.side||o.gone)continue
      const k=o.side
      if(d.auto){
        o.p.set(o.x+k*(d.clear*.5-.031)*eased,o.s.y*.5+.027,o.z).applyQuaternion(d.q).add(d.p)
      }else{
        const angle=-k*d.direction*eased*1.537
        o.q.copy(d.q).multiply(Q().setFromAxisAngle(yaw,angle))
        o.p.set(k*d.clear*.5,o.s.y*.5+.027,o.z).applyQuaternion(d.q).add(d.p)
          .add(tmp.set(-o.x,0,0).applyQuaternion(o.q))
      }
      o.collider.setTranslation(o.p);o.collider.setRotation(o.q)
      s.batch.update(o)
    }
  }
  tick(){
    const s=this.s,p=s.player.translation()
    this.debris=0
    const refresh=this.last.distanceToSquared(p)>25||this.revision!==s.revision||s.rockets.length>0&&s.round%6===0
    if(refresh){
      this.last.copy(p);this.revision=s.revision
      for(const b of s.plots){
        if(!b.pieces.length)continue
        for(const a of this.portals(b)){
          if(!attached(a)||this.active.has(a.head))continue
          if(a.p.distanceToSquared(p)<76**2||s.rockets.some(r=>r.p.distanceToSquared(a.p)<36**2))this.install(a)
        }
      }
    }
    for(const d of this.active.values()){
      const dist=d.p.distanceToSquared(p),present=d.b.pieces[d.key]===d.head
      const broken=present&&!attached(d)
      if(!present||broken||refresh&&dist>90**2&&!s.rockets.some(r=>r.p.distanceToSquared(d.p)<50**2)){
        for(const o of d.panels)if(!o.gone){
          if(broken)this.smash(o,d.head.home,.42)
          else this.remove(o)
        }
        if(broken)this.peel(d,d.head.home,.5)
        s.batch.erase(d);this.active.delete(d.head)
      }else{
        if(dist<28**2||d.progress)this.move(d,p)
        if(dist<48**2&&s.dynamic.size&&!(s.round%2))this.impacts(d)
      }
    }
  }
}
