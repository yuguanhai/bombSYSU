import {detailHit} from './projections.js'
import {brokenWindow,surfaceDamage} from './remnants.js'
import {Spoil,raggedEdge,scorch} from './wreckage.js'
import {Collapse,detached} from './collapse.js'
import {splitSurface} from './rupture.js'
import {Rooms} from './rooms.js'
import {Rubble} from './rubble.js'
import {parcels,stream} from './campus.js'
import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import {supported,gravityLoads} from './building.js'
import {levels,sandbox} from './levels.js'
import {V,Q,seeded,clamp,Batch} from './graphics.js'

export const STEP=1/60
const impactLimits={slab:49800,post:54500,wall:8400,window:1980,jamb:4000}
const strengths={post:1.23,slab:1.34,wall:.8,jamb:.61,window:.29}
const densities={post:2360,slab:2280,wall:1540,jamb:1640,chunk:1900,window:320}
const temp=V(),inv=Q(),half=V(),up=V(0,1,0)
const measure=(p,o)=>{
  temp.copy(p).sub(o.p).applyQuaternion(inv.copy(o.q).invert())
  half.copy(o.s).multiplyScalar(.5)
  return Math.hypot(Math.max(Math.abs(temp.x)-half.x,0),Math.max(Math.abs(temp.y)-half.y,0),Math.max(Math.abs(temp.z)-half.z,0))
}
const breakSpan=o=>o.kind==='slab'||(o.kind==='wall'||o.kind==='post'||o.kind==='jamb')&&Math.max(o.s.x,o.s.y,o.s.z)>1.23
const capacity=p=>p.rating*(.52+.48*clamp(p.hp/strengths.post))
function blast(pos,normal,heavy){
  return {radius:heavy?10.2:6.05,origin:pos.clone().addScaledVector(normal,-.34),heavy}
}
function damage(o,{origin,radius,heavy}){
  if(Math.abs(origin.x-o.p.x)>radius+o.extent||Math.abs(origin.z-o.p.z)>radius+o.extent||Math.abs(origin.y-o.p.y)>radius+o.extent)return 0
  const d=measure(origin,o)
  const factor=o.kind==='post'?.55:o.kind==='slab'?.62:1
  return d<radius?factor*(heavy?1.64:1.18)*(1-d/radius)**(factor<1?2.76:1.83):0
}
export class Simulation{
  constructor(scene,mats,site,fx,id=sandbox){
    this.batch=new Batch(scene,mats);this.concrete=new T.Color(0xf8f8fa)
    this.site=site;this.fx=fx
    fx.groundAt=(x,z)=>(site.spawnY?.(x,z)??.9)-.9
    this.reset(id)
  }
  reset(id=this.level.id){
    this.level=levels[id];this.plots=parcels(this.level);this.site.restore?.()
    if(this.world){this.world.free();this.events.free();this.batch.clear()}
    const world=this.world=new R.World({x:0,y:-9.81,z:0})
    world.timestep=STEP;world.numSolverIterations=6;world.maxCcdSubsteps=2
    world.integrationParameters.normalizedAllowedLinearError=.0016
    // Resolve compression before piles settle to sleep, especially on thin masonry.
    world.integrationParameters.contact_natural_frequency=52
    this.random=seeded(27183);this.detailRandom=seeded(79311)
    this.events=new R.EventQueue(true)
    this.time=0;this.total=0;this.lost=0;this.slabs=0;this.dirty=false;this.nextCheck=Infinity
    this.hits=0;this.lastFall=-5;this.lastImpact=-5;this.rockets=[];this.strikes=[];this.waves=[];this.overloads=0
    this.spalled=0;this.splits=0;this.structure=[];this.dynamic=new Set();this.actors=new Map()
    this.skinRandom=seeded(83290);this.ripCount=0;this.rimRandom=seeded(8328);this.spoil=new Spoil(this);this.rubble=new Rubble(this);this.collapse=new Collapse(this);this.round=0;this.impactTimes=new Map()
    this.lastThud=-1;this.nextLoads=0;this.budget=115;this.impacts=new Map();this.scars=0
    this.rooms=this.site.interior?new Rooms(this):null
    this.scenery=this.site.scenery;this.scenery?.reset(this)
    if(this.site.groundPhysics)this.site.groundPhysics(world,R)
    else world.createCollider(R.ColliderDesc.cuboid(1550,.5,1550).setTranslation(0,-.5,0).setFriction(.86))
    this.excavation=this.site.excavation;this.excavation?.reset(this,R)
    for(let {x,y,z,w,h,d,yaw,kind,item} of this.site){
      const prop=R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setFriction(.86).setRotation(Q(0,yaw))
      if(kind==='bank'||kind==='rail')prop.setCollisionGroups(0x0002ffff)
      const shape=world.createCollider(prop)
      if(item)this.scenery.bind(item,shape)
    }
    this.posts=[];this.plates=[];this.revision=0;this.lastBreak=-10;this.lastImpactTime=-10;this.crushed=0;this.chains=0;this.shots=0
    this.fuse=null;this.pairNext=false;this.wideReach=false
    this.model=null;this.vehicle='';this.pilot=null;this.riding=false;this.drive=0;this.steer=0
    const [x,z]=this.level.spawn
    this.lastZone=V(x,0,z)
    stream(this,x,z)
    this.player=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(x,this.site.spawnY?.(x,z)??.9,z))
    this.capsule=world.createCollider(R.ColliderDesc.capsule(.56,.315).setFriction(0),this.player)
    this.controller=world.createCharacterController(.023)
    this.controller.enableAutostep(.34,.25,false);this.controller.enableSnapToGround(.26)
    this.controller.setMaxSlopeClimbAngle(.77);this.controller.setMinSlopeSlideAngle(.86)
    this.vel=V();this.grounded=true
    world.step()
  }
  addBody(o,loose=false,hull=null){
    const {x,y,z}=o.p,s=o.s
    const desc=loose?R.RigidBodyDesc.dynamic():R.RigidBodyDesc.fixed()
    o.body=this.world.createRigidBody(desc.setTranslation(x,y,z).setRotation(o.q).setLinearDamping(loose?.19:.081).setAngularDamping(loose?1.14:.68))
    // Keep a small gap at the joints so newly detached pieces don't start penetrated.
    const margin=loose?.459:.489
    const shell=(o.kind==='wall'||o.kind==='window')&&s.z<.55
    const halfX=shell?Math.min(s.x*margin,Math.max(.32*s.x,s.x*.5-s.z*.54)):s.x*margin
    const collider=(hull&&R.ColliderDesc.convexHull(hull)||R.ColliderDesc.cuboid(halfX,s.y*margin,s.z*margin))
      .setDensity(densities[o.kind]).setFriction(loose?.67:.57).setRestitution(.013)
    collider.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(94000)
    o.collider=this.world.createCollider(collider,o.body)
    this.actors.set(o.collider.handle,o)
    if(loose)o.weight=o.body.mass()
  }
  fixed(kind,floor,p,s,q){
    if(kind==='slab')this.slabs++
    const weight=s.x*s.y*s.z*densities[kind]
    p=p.clone();q=q.clone()
    const o={kind,floor,p,s,q,extent:.51*Math.hypot(s.x,s.y,s.z),weight,block:this.block,home:p.clone(),parts:[],state:'fixed',hp:strengths[kind],maxHp:strengths[kind],releaseAt:0}
    this.total+=weight;this.structure.push(o);this.addBody(o)
    return o
  }
  remove(o){
    this.actors.delete(o.collider.handle);this.dynamic.delete(o)
    this.world.removeRigidBody(o.body);this.batch.erase(o);o.state='gone';o.body=null
  }
  roomForDebris(major=false){
    return this.dynamic.size<(major?this.budget:this.budget*.68)
  }
  retire(o){
    const {p,q,s,parts,block,plate}=o
    const shell={p:p.clone(),q:q.clone(),s,parts,block,plate,sounded:o.sounded,bulk:o.bulk,kind:'chunk',breakable:o.breakable,masonry:o.masonry}
    const v=V().copy(o.body.linvel()),spin=V().copy(o.body.angvel())
    o.parts=[];this.remove(o)
    if(shell.p.y<this.fx.groundAt(shell.p.x,shell.p.z)+.87&&v.lengthSq()<1.3)this.rubble.keep(shell)
    else this.rubble.throw(shell,v,spin)
  }
  thud(o,p,speed){
    if(speed<3.6||this.time-this.lastThud<.17||o.noiseUntil>this.time)return
    const cell=Math.floor(p.x/6)*8192+Math.floor(p.z/6)
    if(this.time<(this.impactTimes.get(cell)||0))return
    this.impactTimes.set(cell,this.time+.72)
    this.lastThud=this.time;o.noiseUntil=this.time+1.1
    this.fx.impact(p,Math.min(1,speed/10))
  }
  push(o,origin,power){
    const dir=o.p.clone().sub(origin),dist=dir.length()
    if(dist<.04)dir.set(this.random(-1,1),this.random(-.3,1),this.random(-1,1))
    dir.normalize();dir.y+=.19
    const mass=o.body.mass()
    const speed=clamp(power*12.8/(.85+dist*.45)*Math.pow(410/mass,.29),0,24)
    const point=o.p.clone().lerp(origin,.17).add(V(this.random(-.2,.2),this.random(-.16,.16),this.random(-.2,.2)))
    o.body.applyImpulseAtPoint(dir.multiplyScalar(speed*mass),point,true)
    const spin=V(this.random(-1,1),this.random(-1,1),this.random(-1,1)).multiplyScalar(speed*.47)
    o.body.setAngvel(spin,true)
  }
  fracture(o,origin,power){
    const {s,kind,p,q}=o,vel=V().copy(o.body.linvel())
    if(breakSpan(o)){
      this.fx.sound?.structure?.('crack',p,o.weight)
      this.remove(o)
      splitSurface(this,o,origin,power,o.tug||vel)
      if(this.time-this.lastFall>.135){
        this.fx.collapse(p);this.lastFall=this.time
      }
      return
    }
    // Split on the long axes, including the local Z of transverse partitions and stairs.
    const cols=s.x>2.05&&s.y<1.45?3:s.x>1.42?2:1,rows=s.y>2.5&&s.x<1?3:s.y>1.42?2:1,depth=s.z>3.9?3:s.z>1.4?2:1
    const dim=V(s.x/cols,s.y/rows,s.z/depth)
    this.remove(o)
    for(let i=0;i<cols;i++)for(let k=0;k<depth;k++)for(let j=0;j<rows;j++){
      const pos=V(i+.5-cols/2,j+.5-rows/2,k+.5-depth/2).multiply(dim).applyQuaternion(q).add(p)
      const piece={p:pos,s:dim.clone(),q:q.clone(),kind:'chunk',block:o.block,parts:[],state:'free',born:this.time}
      const masonry=o.finish==='brick'||o.finish==='lime'&&kind==='wall'&&!o.stair
      const variant=Math.floor(this.detailRandom(0,5))
      this.batch.add(piece,masonry?'brick':'cast',this.concrete.clone().multiplyScalar(this.random(.59,.99)),dim.clone().multiplyScalar(.992),V(),Q(),'fracture'+variant)
      if(masonry){
        for(let j=0;j<4;j++){
          const p=V(this.random(-.51,.51)*dim.x,this.random(-.47,.47)*dim.y,this.random(-.47,.47)*dim.z)
          this.batch.add(piece,'cast',j%2?0xbd7653:0x99442d,V(.228,.087,.124),p,Q(this.random(-.18,.18),this.random(-.14,.14),this.random(-.3,.3)))
        }
      }
      if(kind==='post'||kind==='slab'){
        const post=kind==='post',sign=this.random()<.5?1:-1
        for(let bar of [-1,1]){
          const p=post?V(.122*bar,sign*dim.y*.48,.084):V(.37*bar,.043,sign*dim.z*.475)
          this.batch.add(piece,'iron',0x523a2b,V(.033,this.random(.3,.58),.033),p,Q((post?0:Math.PI/2)+this.random(-.3,.3),0,this.random(-.34,.34)),'cylinder')
        }
      }
      if(!this.roomForDebris()){
        const dir=pos.clone().sub(origin).normalize().multiplyScalar(power*6.2).add(vel)
        this.rubble.throw(piece,dir,V(1.61,.78,-2.43))
        continue
      }
      this.addBody(piece,true);this.dynamic.add(piece)
      piece.body.setLinvel(vel,true)
      if(power>.84)piece.body.enableCcd(true)
      this.push(piece,origin,power*this.random(.68,1.23))
    }
  }
  crumble(o,rigid){
    if(this.splits>=4)return false
    this.spalled++;this.splits++
    const p=o.p,rand=this.detailRandom
    const vel=rigid?V().copy(o.body.linvel()):o.velocity.clone()
    const spin=rigid?V().copy(o.body.angvel()):o.spin.clone()
    if(rigid)this.remove(o)
    else{this.rubble.moving.delete(o);this.batch.erase(o)}
    // The second break happens at contact. Do not add collision pairs within
    // the pile. Retain coarse jagged fragments and a short-lived dust puff.
    const dense=this.rubble.moving.size>305
    if(!dense||this.splits===1){
      this.fx.bitsAt(p,dense?6:16,.92,.57)
      this.fx.dust(p,dense?1:3,4.2,.74)
    }
    const n=dense?2:4
    const bulk=o.bulk??o.s.x*o.s.y*o.s.z*.62
    const face=o.plate&&!o.masonry
    for(let i=0;i<n;i++){
      const r=face&&i===0?rand(.57,.77):rand(.28,.57),u=i%2?1:-1
      const d=V(Math.min(1.74,r*o.s.x),Math.min(r*1.4,o.s.y),Math.min(1.44,rand(.33,.69)*o.s.z))
      const delta=V(u*o.s.x*rand(.06,.27),.02,(i<n*.5?1:-1)*o.s.z*rand(.03,.26)).applyQuaternion(o.q)
      const piece={p:p.clone().add(delta),q:o.q.clone().multiply(Q(rand(-.5,.5),rand(-1,1),rand(-.34,.34))),s:d,kind:'chunk',state:'free',block:o.block,parts:[]}
      piece.p.y=Math.max(p.y-.061,piece.p.y,.18)
      piece.masonry=o.masonry;piece.plate=o.plate;piece.bulk=bulk/n
      this.batch.add(piece,o.masonry?'brick':'cast',o.masonry?0xdb966a:rand()<.5?0xded6c7:0xb5aa9a,d,V(),Q(),'splits'+i%3)
      if(face&&i===0&&d.x>.56){
        const a=V(.13*d.x,.04,.26*d.z),length=rand(.54,.86)
        this.batch.add(piece,'iron',0x654633,V(.034,length,.034),a,Q(1.32,.16,-.18),'cylinder')
        this.batch.add(piece,'iron',0x745140,V(.03,.39,.03),a.clone().add(V(.05,.165,length*.49+.115)),Q(.74,.24,.17),'cylinder')
      }
      const v=vel.clone().multiplyScalar(.21).addScaledVector(delta,rand(.61,1.54))
      v.y=rand(.29,face?1.37:2.19)
      this.rubble.throw(piece,v,spin.clone().multiplyScalar(.49).add(V(rand(-4,4),rand(-3,3),rand(-3,3))))
    }
    return true
  }
  spall(o){
    raggedEdge(this,o)
    // Leave ragged reveals on the surviving side of each torn joint.
    const R=this.detailRandom
    if(!o.corners&&o.kind!=='slab'||this.scars>=36)return
    const boundary=o.kind==='slab'?o.joints:[...o.corners,o.top,o.base]
    for(const anchor of boundary){
      if(!anchor||anchor.state!=='fixed'||(anchor.scars||0)>=3)continue
      const local=o.p.clone().sub(anchor.p).applyQuaternion(anchor.q.clone().invert())
      const s=anchor.s.clone().multiplyScalar(.5)
      const axis=anchor.kind==='post'?(Math.abs(local.x)>Math.abs(local.z)?'x':'z'):
        o.kind==='slab'?(Math.abs(local.x)>Math.abs(local.z)?'x':'z'):'y'
      const along=anchor.kind==='post'?'y':axis==='x'?'z':axis==='z'?'x':o.s.x>o.s.z?'x':'z'
      const side=Math.sign(local[axis])||1
      const point=local.clone().clamp(s.clone().negate(),s)
      point[axis]=s[axis]*side
      if(local.distanceTo(point)>Math.max(o.s.x,o.s.y,o.s.z)*.67+.16)continue
      anchor.scars=(anchor.scars||0)+1
      const extent=Math.min(s[along],o.kind==='slab'?2:Math.max(o.s.x,o.s.y,o.s.z)*.42)
      for(let j=0;j<5&&this.scars<36;j++){
        this.scars++
        const p=point.clone()
        p[along]=clamp(point[along]+R(-extent,extent),-s[along],s[along])
        p[axis]+=side*R(-.036,.093)
        const dim=V(R(.139,.256),R(.086,.21),R(.13,.24))
        dim[along]=R(.14,.53)
        const rock=anchor.kind==='slab'&&o.kind==='slab'||j%3===1
        this.batch.add(anchor,rock?'cast':'brick',rock?0x948f87:0xc9977a,dim,p,Q(R(-.4,.4),R(-.38,.38),R(-.29,.29)),'fracture'+Math.floor(R(0,5)))
        if(rock&&j%2){
          p[axis]+=.16*side
          this.batch.add(anchor,'iron',0x674536,V(.023,R(.43,.93),.023),p,Q((axis==='z'?Math.PI/2:0)+R(-.21,.21),0,(axis==='x'?Math.PI/2:0)+R(-.25,.25)),'cylinder')
        }
      }
    }
  }
  release(o,origin=null,power=0,reason='support'){
    if(o.state!=='fixed')return
    this.mark(o)
    o.state='free';o.born=this.time;this.lost+=o.weight;this.dirty=true
    const {kind,p}=o
    o.reason=reason;this.revision++;this.lastBreak=this.time
    if(kind==='slab'){this.slabs--;if(reason!=='blast')this.chains++}
    if(origin)this.plots[o.block].hitAt=origin
    if(kind==='window'){
      brokenWindow(this,o);this.fx.glass(p,o.q);this.remove(o);return
    }
    if(kind==='wall'||kind==='slab')this.spall(o)
    if(breakSpan(o)||origin&&power>.57&&kind!=='jamb'||!this.roomForDebris(true)){
      this.fracture(o,origin||p,power)
      return
    }
    o.body.setBodyType(R.RigidBodyType.Dynamic,true)
    // Broken edges lose the small shoulders that used to wedge in the opening.
    const edge=n=>n*.5-Math.min(.069,n*.026)
    o.collider.setHalfExtents(V(Math.min(edge(o.s.x),o.collider.halfExtents().x),edge(o.s.y),edge(o.s.z)))
    o.collider.setFriction(.405)
    if(origin&&power>.7)o.body.enableCcd(true)
    this.dynamic.add(o)
    if(origin)this.push(o,origin,power)
    else{
      // Rotate towards the missing contact, leaving Rapier to resolve the remaining edge.
      const tumble=V(this.random(-.42,.42),this.random(-.17,.17),this.random(-.42,.42))
      o.body.setAngvel(tumble,true)
      o.body.setLinvel(V(this.random(-.13,.13),-.17,this.random(-.13,.13)),true)
      if(this.time-this.lastFall>.09){
        this.fx.collapse(p);this.lastFall=this.time
      }
    }
  }
  mark(o){
    const b=this.plots[o.block]
    b.damaged=b.needsSolve=this.dirty=true
    b.epoch=(b.epoch||0)+1
  }
  propagate(){
    if(!this.dirty&&this.time<this.nextCheck||this.time<this.nextLoads)return
    this.nextLoads=this.time+STEP*2.8
    this.nextCheck=Infinity;this.dirty=false
    let work=0
    for(const b of this.plots){
      if(!b.damaged||b.snapshot)continue
      if(!b.needsSolve&&this.time<b.recheck){
        this.nextCheck=Math.min(this.nextCheck,b.recheck)
        continue
      }
      b.needsSolve=false;b.recheck=Infinity
      for(const members of detached(b))this.collapse.begin(b,members)
      for(const post of gravityLoads(b.pieces)){
        const ratio=post.stress=post.load/capacity(post)
        if(ratio<1||post.releaseAt){post.strainUntil=0;continue}
        if(!post.strainUntil){
          post.strainUntil=this.time+clamp(2.35/ratio,.85,1.94)
          this.fx.sound?.structure?.('strain',post.p,post.weight,ratio)
        }
        if(this.time>=post.strainUntil&&work<24){
          this.overloads++;work++
          this.thud(post,post.p,5.5)
          this.release(post,post.p.clone().add(V(.08,-.14,0)),.62,'strain')
        }else b.recheck=Math.min(b.recheck,post.strainUntil)
      }
      this.nextCheck=Math.min(this.nextCheck,b.recheck)
    }
  }
  // Dry run over a separate graph. No Rapier bodies, damage, RNG or timers
  // are changed by the scan. Secondary impacts are deliberately not predicted.
  forecast(pos,normal,heavy){
    if(!this.model){
      const twins=new Map(this.structure.map(o=>[o,{kind:o.kind,floor:o.floor,weight:o.weight,
        rating:o.rating,hall:o.hall,stair:o.stair,overhead:o.overhead,source:o}]))
      for(const [o,m] of twins){
        for(const k of ['lower','edge','base','top','sill','lintel'])m[k]=twins.get(o[k])
        for(const k of ['corners','pillars','bases','joints','caps'])if(o[k])m[k]=o[k].map(v=>twins.get(v))
      }
      this.model=[...twins.values()]
    }
    const charges=[blast(pos,normal,heavy)],pin=this.fuse
    if(pin)charges.push(blast(pin.p,pin.normal,pin.heavy))
    const direct=[],indirect=[],strained=[]
    for(const m of this.model){
      const o=m.source
      m.state=o.state
      if(o.state!=='fixed')continue
      m.hp=o.hp
      for(const charge of charges)m.hp-=damage(o,charge)*2.65
      if(m.hp<=0){m.state='free';if(m.kind==='slab')direct.push(o)}
    }
    for(let i=0;i<20;i++){
      let change=false
      for(const m of this.model)if(m.state==='fixed'&&!supported(m)){
        m.state='free';change=true
        if(m.kind==='slab')indirect.push(m.source)
      }
      if(change)continue
      for(const m of gravityLoads(this.model))if(m.load>=capacity(m)){
        strained.push(m.source);m.state='free';change=true
      }
      if(!change)break
    }
    return {direct,indirect,strained}
  }
  permitted(p){return !this.site.canAttack||this.site.canAttack(p.x,p.z)}
  sight(eye,dir,range,heavy=false){
    const hit=this.aim(eye,dir,range,heavy)
    const span=hit?.timeOfImpact??range
    return (span>12&&this.site.distantHit?.(eye,dir,span))||hit
  }
  callStrike(eye,dir){
    if(!this.level.free)return '仅限自由模式'
    if(this.strikes.length>=3)return '等待导弹落下'
    const hit=this.sight(eye,dir,220)
    if(!hit)return '请标记可见的楼体或地面'
    const p=eye.clone().addScaledVector(dir,hit.timeOfImpact)
    const n=V().copy(hit.normal).normalize()
    if(n.lengthSq()<.1)n.set(0,1,0)
    if(!this.permitted(p))return '边界外无法标记'
    const call={p,n,left:1.36,mesh:this.fx.sky?.summon(),approach:null}
    this.fx.sky?.route?.(call,eye,dir,this.shots)
    this.strikes.push(call);this.shots++
    return ''
  }
  strikesStep(){
    if(!this.level.free)return
    for(let i=this.strikes.length-1;i>=0;i--){
      const c=this.strikes[i]
      c.left-=STEP
      if(c.left>0){this.fx.sky?.fly(c);continue}
      this.strikes.splice(i,1)
      this.fx.sky?.hit(c)
      stream(this,c.p.x,c.p.z,31,false)
      const origin=c.p.clone().addScaledVector(c.n,-.38)
      const charge={origin,radius:26,heavy:true},queue=[]
      this.hits++;this.lastImpactTime=this.time
      for(const o of this.structure)if(o.state==='fixed'){
        const impulse=damage(o,charge)*2.16
        if(impulse<=.002)continue
        // Spatially correlated variation avoids a rectangular outline when
        // neighbouring panels share the same distance to the shock front.
        const {x,y,z}=o.home
        const seam=Math.sin(x*1.21+z*.93+y*.54)*Math.cos(z*.86-y*1.21+x*.51)
        const power=impulse*(1+seam*(o.kind==='window'?.31:.215))
        const d=measure(origin,o)
        queue.push({o,power,d:d*(1+seam*.18)})
      }
      queue.sort((a,b)=>a.d-b.d)
      this.waves.push({queue,origin,next:0,age:0})
      this.fx.ignite?.(this,c.p,c.n,3,queue.length>0)
      this.excavation?.hit(c.p,3)
      this.collapse.blast(origin,26);this.rubble.scatter(origin,26,23)
      for(const o of this.dynamic){
        const d=measure(origin,o)
        if(d<26)this.push(o,origin,2.7*(1-d/26))
      }
      this.scenery?.blast(origin,26,2.9)
      this.rooms?.blast(origin,26,2.9)
    }
    // Advance a visible wave instead of rebuilding a whole impact site in
    // one frame. Multiple calls draw from the same per-step budget.
    let budget=20
    for(let i=this.waves.length-1;i>=0;i--){
      const w=this.waves[i]
      w.age+=STEP
      while(w.next<w.queue.length&&budget>0){
        const {o,power,d}=w.queue[w.next]
        if(d>w.age*63+.9)break
        w.next++
        if(o.state!=='fixed')continue
        this.mark(o);this.revision++;o.hp-=power*2.65
        if(o.hp>0){scorch(o);surfaceDamage(this,o,w.origin)}
        if(o.hp<=0){
          this.release(o,w.origin,Math.min(2.4,power*1.36),'blast');budget--
        }
      }
      if(w.next===w.queue.length)this.waves.splice(i,1)
    }
  }
  detonate(pos,normal,heavy=false){
    if(!this.permitted(pos))return
    const charge=blast(pos,normal,heavy),{radius,origin}=charge
    // Pull neighbouring plots into reach even for a hit on the ground.
    if(this.level.free)stream(this,origin.x,origin.z,radius+3.5,false,origin.y-radius)
    this.lastImpactTime=this.time
    const prior=this.lost
    this.excavation?.hit(pos,heavy?2:1)
    this.collapse.blast(origin,radius);this.rubble.scatter(origin,radius,heavy?15:9)
    this.scenery?.blast(origin,radius,heavy?1.65:1)
    const roomFloor=this.rooms?.blast(origin,radius,heavy?1.65:1)
    for(const o of [...this.dynamic]){
      const d=measure(origin,o)
      if(d>radius)continue
      if(d<radius*.26&&o.kind!=='jamb'&&o.kind!=='chunk')this.fracture(o,origin,1)
      else this.push(o,origin,(1-d/radius)*(heavy?1.58:.86))
    }
    for(const o of this.structure)if(o.state==='fixed'){
      const power=damage(o,charge)
      if(!power)continue
      this.mark(o);o.hp-=power*2.65;this.revision++
      if(o.hp>0)scorch(o)
      this.dirty=true
      if(o.hp<=0)this.release(o,origin,power*(heavy?1.52:.92),'blast')
      else surfaceDamage(this,o,origin)
    }
    this.hits++
    this.fx.ignite?.(this,pos,normal,heavy?2:1,this.lost>prior||roomFloor!=null)
    this.fx.blast(pos,normal,this.lost-prior,heavy,false,roomFloor)
  }
  distance(p,o){return measure(p,o)}
  atRisk(point,heavy){
    const radius=heavy?10.65:6.5
    for(const b of this.plots){
      if(!b.protected||!b.pieces.length||Math.abs(b.cx-point.x)>radius+b.w/2||Math.abs(b.cz-point.z)>radius+b.d/2)continue
      for(const o of b.pieces)if(o.state==='fixed'&&measure(point,o)<radius)return b.name
    }
  }
  aim(origin,dir,range=160,heavy=false){
    const hit=this.world.castRayAndGetNormal(new R.Ray(origin,dir),range,true,undefined,undefined,this.capsule)
    return detailHit(this.plots,origin,dir,range,hit)
  }
  launch(eye,dir,muzzle,heavy=false){
    const hit=this.sight(eye,dir,this.vehicle?212:180,heavy)
    this.shots++
    const range=hit?.timeOfImpact??120
    const offset=muzzle.clone().sub(eye)
    const obstructed=this.aim(eye,offset.clone().normalize(),offset.length(),heavy)
    const p=obstructed||range<1.45?eye.clone():muzzle.clone()
    const point=eye.clone().addScaledVector(dir,range)
    const target=hit?.collider&&this.actors.get(hit.collider.handle)
    const v=point.clone().sub(p)
    // When leaning past a doorway a clear crosshair can still leave the
    // offset barrel embedded in the jamb. Bring the launcher inboard.
    if(!this.vehicle&&target?.state==='fixed'&&!p.equals(eye)&&range>2){
      const near=this.aim(p,temp.copy(v).normalize(),Math.min(6,v.length()-.17))
      if(near&&near.collider.handle!==hit.collider.handle){
        p.copy(eye);v.subVectors(point,p)
      }
    }
    // Compensate for the drop to the actual range under the reticle.
    const speed=this.vehicle==='heli'?112:62
    const flight=v.length()/speed
    v.normalize().multiplyScalar(speed);v.y+=.8*(flight+STEP)
    const delay=this.pairNext&&!this.fuse
    this.pairNext=false
    const mesh=this.fx.launch(p,v)
    const edge=target?.state==='fixed'?{point,target,normal:hit.normal}:null
    this.rockets.push({p,v,t:0,mesh,heavy,delay,edge})
  }
  presentFlight(offset){
    // Render at the current animation time between the fixed 60 Hz steps.
    for(const b of this.rockets){
      b.mesh.position.copy(b.p).addScaledVector(b.v,offset)
      b.mesh.quaternion.setFromUnitVectors(up,temp.copy(b.v).normalize())
    }
    this.fx.presentRockets?.(this.rockets)
    for(const call of this.strikes)this.fx.sky?.present?.(call,offset)
  }
  trigger(){
    const pin=this.fuse
    if(!pin)return
    this.fuse=null
    this.detonate(pin.p,pin.normal,pin.heavy)
  }
  fly(){
    if(this.fuse?.actor){
      const {actor,p,normal,local,facing}=this.fuse
      p.copy(local).applyQuaternion(actor.q).add(actor.p)
      normal.copy(facing).applyQuaternion(actor.q)
      if(!actor.body)this.trigger()
    }
    for(let i=this.rockets.length-1;i>=0;i--){
      const b=this.rockets[i]
      if(!this.permitted(b.p)){
        this.fx.end(b.mesh);this.rockets.splice(i,1);continue
      }
      // Sweep only the approaching corridor. A high shot passing over a
      // roof must not instantiate every campus block along its flight.
      if((b.checkIn??0)<=0){
        const lead=Math.hypot(b.v.x,b.v.z)*STEP*5
        stream(this,b.p.x,b.p.z,lead+4.5,false,b.p.y-Math.abs(b.v.y)*STEP*5-1)
        b.checkIn=5
      }
      b.checkIn--
      b.v.y-=1.6*STEP;b.t+=STEP
      const dir=b.v.clone().normalize(),dist=b.v.length()*STEP
      let hit=this.aim(b.p,dir,dist+.06,b.heavy)
      // A point ray can graze a frame and miss between two ballistic
      // samples. Check the nose radius at the original contact only if
      // that piece still exists and nothing closer blocked this step.
      const edge=b.edge
      if(edge&&edge.target.state==='fixed'&&edge.target.body?.isValid()){
        const shift=temp.subVectors(edge.point,b.p)
        const along=shift.dot(dir)
        if(along>=0&&along<=dist+.06&&(!hit||along+.04<hit.timeOfImpact)&&
           shift.lengthSq()-along*along<.04*.04&&measure(edge.point,edge.target)<.04){
          hit={timeOfImpact:along,normal:edge.normal,collider:edge.target.collider}
        }
      }
      if(hit||b.t>3){
        if(hit){
          const p=b.p.addScaledVector(dir,hit.timeOfImpact),normal=V().copy(hit.normal)
          if(b.delay){
            const actor=this.actors.get(hit.collider.handle)
            const inverse=actor?actor.q.clone().invert():Q()
            this.fuse={p,normal,actor,heavy:b.heavy,
              local:p.clone().sub(actor?.p||V()).applyQuaternion(inverse),facing:normal.clone().applyQuaternion(inverse)}
          }else{
            this.trigger()
            this.detonate(p,normal,b.heavy)
          }
        }
        this.fx.end(b.mesh);this.rockets.splice(i,1)
      }else{
        // Keep launch smoke and blast dust visible even in a dense salvo.
        // Only decimate particles, never ballistic or collision samples.
        const stride=Math.max(1,Math.ceil(this.rockets.length/7))
        if((i+this.round*2)%stride===0)this.fx.trail(b.p)
        b.p.addScaledVector(b.v,STEP);b.mesh.position.copy(b.p)
      }
    }
  }
  move(dir,jump,fast){
    if(this.vehicle)return this.pilot.move(this,STEP)
    if(jump&&!this.riding&&this.grounded)this.vel.y=5.45
    const ease=this.grounded?.22:.071
    const speed=this.riding?this.drive:fast?8.2:4.9
    this.vel.x+=(dir.x*speed-this.vel.x)*ease
    this.vel.z+=(dir.z*speed-this.vel.z)*ease
    this.vel.y-=14*STEP
    const requested=this.vel.clone().multiplyScalar(STEP)
    const mask=this.riding?0xfffffffd:undefined
    this.controller.computeColliderMovement(this.capsule,requested,undefined,mask)
    let delta=this.controller.computedMovement()
    this.grounded=this.controller.computedGrounded()
    // At a seam between two flat road colliders the downward sweep can
    // consume all its iterations on the floor. Retry only the tangential
    // movement, with the same full capsule and obstacle mask.
    if(this.riding&&requested.y<=0&&Math.hypot(delta.x,delta.z)<.92*Math.hypot(requested.x,requested.z)){
      let floorOnly=this.controller.numComputedCollisions()>0
      for(let i=0;i<this.controller.numComputedCollisions()&&floorOnly;i++){
        floorOnly=this.controller.computedCollision(i).normal1.y>.98
      }
      if(floorOnly){
        this.controller.computeColliderMovement(this.capsule,requested.setY(0),undefined,mask)
        const slide=this.controller.computedMovement()
        if(slide.x*requested.x+slide.z*requested.z>delta.x*requested.x+delta.z*requested.z){
          delta=slide
          this.grounded=this.grounded||this.controller.computedGrounded()
        }
      }
    }
    if((this.grounded&&this.vel.y<0)||(this.vel.y>0&&delta.y<this.vel.y*STEP*.7))this.vel.y=0
    const dest=V().copy(this.player.translation()).add(delta)
    const bound=(this.site.edge??1150)-.65
    dest.x=clamp(dest.x,-bound,bound);dest.z=clamp(dest.z,-bound,bound)
    if(this.riding){
      const actual=Math.hypot(delta.x,delta.z)/STEP
      this.wheelSpeed=actual
      if(actual<.24*Math.abs(this.drive)&&Math.abs(this.drive)>1){
        this.drive=Math.sign(this.drive)*actual
        this.vel.x=delta.x/STEP;this.vel.z=delta.z/STEP
      }
    }
    dest.y=Math.max(dest.y,this.site.minHeight?.(dest.x,dest.z)??.9)
    if(this.riding)this.site.vehicleStep?.(this,dest,STEP)
    this.player.setNextKinematicTranslation(dest)
  }
  collisions(){
    // Contact force alone includes static weight. Gate it on the closing
    // velocity before the solver ran, and keep just one impact per member.
    const impacts=this.impacts
    impacts.clear()
    this.events.drainContactForceEvents(e=>{
      const a=this.actors.get(e.collider1()),b=this.actors.get(e.collider2())
      const movingA=a?.state==='free',movingB=b?.state==='free'
      if(!movingA&&!movingB)return
      const va=movingA?a.pre:null,vb=movingB?b.pre:null
      const x=(va?.x||0)-(vb?.x||0),y=(va?.y||0)-(vb?.y||0),z=(va?.z||0)-(vb?.z||0)
      if(x*x+y*y+z*z<8.4)return
      const n=e.maxForceDirection()
      const speed=Math.abs(x*n.x+y*n.y+z*n.z)
      if(speed<2.9)return
      const impulse=e.totalForceMagnitude()*STEP
      for(const o of [a,b])if(o&&impulse>(impacts.get(o)?.impulse||0))impacts.set(o,{impulse,speed})
    })
    for(const [o,{impulse,speed}] of impacts){
      if(o.state==='gone'||o.nextImpact>this.time)continue
      if(o.state==='fixed'){
        const threshold=impactLimits[o.kind]
        if(impulse>threshold&&speed>(o.kind==='post'||o.kind==='slab'?5.75:3.5)){
          o.nextImpact=this.time+.63
          const damage=Math.min(o.kind==='post'?.26:o.kind==='slab'?.38:1,.26*(impulse/threshold-.67))
          this.mark(o);this.revision++;o.hp-=damage
          if(o.hp<=0)this.release(o,null,0,'impact')
        }
      }else if(this.time-o.born>.115){
        o.nextImpact=this.time+.46
        if(!o.shed&&impulse>Math.min(4500,o.weight*1.8)){
          o.shed=true
          if(this.batch.shed(o))this.fx.bitsAt(o.p,8,.61,.4)
        }
        if(impulse>3400){
          if(o.kind==='chunk')this.rubble.land(o,speed)
          this.thud(o,o.p,speed)
        }
        if(o.breakable&&speed>6.8&&impulse>o.weight*2.65&&this.crumble(o,true))continue
        if(o.kind!=='chunk'&&o.kind!=='jamb'&&speed>6.5&&impulse>o.weight*4.8){
          this.fracture(o,o.p.clone().add(V(.1,-.16,.15)),.17)
        }
      }
    }
  }
  relieve(){
    const split=[]
    for(const o of this.dynamic){
      const age=this.time-o.born
      if(age<.72)continue
      const v=o.pre
      const quiet=o.body.isSleeping()||!v||v.x*v.x+v.y*v.y+v.z*v.z<.102
      if(quiet)o.quiet=(o.quiet||0)+1
      else o.quiet=0
      if(o.kind!=='chunk'&&o.quiet>=4&&o.p.y>this.fx.groundAt(o.p.x,o.p.z)+1.26&&o.p.distanceToSquared(o.home)<2.4){
        split.push(o)
        if(split.length===5)break
      }else if(o.quiet>=5&&age>1.65||age>4.8||this.dynamic.size>=this.budget*.82&&age>1.05&&o.quiet>=2)this.retire(o)
    }
    for(const o of split){
      this.crushed++
      this.fracture(o,o.p.clone().add(V(0,.37,0)),.092)
    }
  }
  step(dir,jump,fast){
    this.time+=STEP;this.round++;this.scars=0;this.ripCount=0;this.splits=0
    const p=this.player.translation()
    if(Math.hypot(p.x-this.lastZone.x,p.z-this.lastZone.z)>8){
      this.lastZone.copy(p);stream(this,p.x,p.z)
    }
    // Revisit distant sites after their last piece has come to rest, even
    // while the player is already stationary in the next area.
    if(this.level.free&&this.round%91===0)stream(this,p.x,p.z)
    this.doors?.tick()
    this.move(dir,jump,fast);this.fly()
    if(this.strikes.length||this.waves.length)this.strikesStep()
    this.excavation?.flush()
    this.propagate()
    for(const o of this.dynamic)o.pre=o.body.isSleeping()?null:o.body.linvel()
    this.world.step(this.events)
    for(const o of this.dynamic){
      if(o.body.isSleeping())continue
      o.p.copy(o.body.translation());o.q.copy(o.body.rotation())
      if(o.p.y< -4||o.p.lengthSq()>2250000){this.remove(o);continue}
      if(this.time-o.born>.49&&o.body.isCcdEnabled())o.body.enableCcd(false)
      this.batch.update(o)
    }
    this.collisions()
    this.collapse.step(STEP)
    if(this.round%8===0)this.relieve()
    this.rubble.tick(STEP)
    this.scenery?.tick(STEP)
    this.rooms?.tick()
  }
  get percent(){
    const damage=100*this.lost/this.total
    return Math.min(100,damage>0&&damage<1?Math.max(.1,Math.floor(damage*10)/10):Math.floor(damage+1e-7))
  }
}
