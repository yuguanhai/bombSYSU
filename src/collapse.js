import {V,Q,clamp} from './graphics.js'
import {raggedEdge} from './wreckage.js'
import {brokenWindow} from './remnants.js'
import {supported} from './building.js'
import {splitSurface,masonry} from './rupture.js'
import {grade} from './rubble.js'
import R from '@dimforge/rapier3d-compat'

const up=V(0,1,0),down=V(0,-1,0)
const fixed=o=>o?.state==='fixed'
const ties=o=>o.pillars||o.corners||o.caps||[]
const rot=Q(),sag=Q(),twist=Q(),groundPoint=V(),facing=V()
function visit(o,fn){
  for(const set of [ties(o),o.bases,o.joints])if(set)for(const x of set)if(x)fn(x)
  for(const x of [o.lower,o.top,o.base,o.sill,o.lintel,o.edge])if(x)fn(x)
}
// Resolve loss of support before rendering motion. Connectivity on the failed
// subgraph keeps window frames, spandrels and their floors together in flight.
export function detached(b){
  const list=[]
  for(let depth=0;depth<24;depth++){
    const n=list.length
    for(const o of b.pieces)if(fixed(o)&&!supported(o)){
      o.state='yielding';o.depth=depth;list.push(o)
    }
    if(n===list.length)break
  }
  if(!list.length)return []
  for(const o of list)o.root=o
  function find(x){while(x.root!==x){x.root=x.root.root;x=x.root}return x}
  for(const o of list)visit(o,v=>{
    if(v.state==='yielding')find(v).root=find(o)
  })
  const groups=new Map()
  for(const o of list){
    const k=find(o)
    if(!groups.has(k))groups.set(k,[])
    groups.get(k).push(o)
  }
  for(const o of list){o.state='fixed';o.root=null}
  return groups.values()
}
const extent=(q,d)=>{
  const {x,y,z,w}=q
  return .5*(Math.abs(2*(x*y+w*z))*d.x+Math.abs(1-2*(x*x+z*z))*d.y+Math.abs(2*(y*z-w*x))*d.z)
}
export class Collapse{
  constructor(s){
    this.s=s;this.groups=new Set();this.impacts=0;this.merged=0;this.size=0;this.peak=0
    this.ray=new R.Ray(V(),down);this.filter=c=>{
      const o=s.actors.get(c.handle)
      return !o||o.kind==='slab'
    }
  }
  begin(b,members){
    const s=this.s,rand=s.detailRandom
    if(members.length<2&&members[0].kind!=='slab'){
      s.release(members[0]);return
    }
    const center=V(),pinned=V()
    let mass=0,contacts=0,base=Infinity
    for(const o of members){
      center.addScaledVector(o.home,o.weight);mass+=o.weight
      base=Math.min(base,o.home.y-extent(o.q,o.s));o.state='falling'
    }
    center.divideScalar(mass)
    for(const o of members)visit(o,v=>{
      if(fixed(v)&&v.floor<=o.floor){pinned.add(v.home);contacts++}
    })
    const fall=contacts?center.clone().sub(pinned.divideScalar(contacts)):V()
    fall.y=0
    if(fall.lengthSq()<.013&&b.hitAt)fall.copy(b.hitAt).sub(center).setY(0)
    if(fall.lengthSq()<.013)fall.set(rand(-1,1),0,rand(-1,1))
    fall.normalize()
    const axis=up.clone().cross(fall)
    // One overall drift, but each panel has its own last bearing, local
    // bending axis and release time. Travel starts near the failed joint.
    const source=b.hitAt?.clone()||center.clone().setY(base)
    let first=Infinity
    for(const o of members)first=Math.min(first,source.distanceTo(o.home))
    const g={b,center,fall,axis,base,age:0,amount:0,delay:rand(.085,.22),span:1,
      mass,items:[],roll:rand(-.052,.052),omega:rand(.48,.83),v:0,shift:V(),burst:0,source,crush:Infinity}
    for(const o of members){
      const offset=o.home.clone().sub(center)
      g.span=Math.max(g.span,Math.abs(offset.dot(fall))+Math.min(o.extent,3.5))
      o.reason='support';s.lastBreak=s.time;s.lost+=o.weight;s.revision++
      const plate=o.kind==='slab',post=o.kind==='post',pane=o.kind==='window'
      if(plate){raggedEdge(s,o);s.slabs--;s.chains++}
      else if(o.kind==='wall'&&members.length<164)raggedEdge(s,o)
      s.mark(o)
      s.actors.delete(o.collider.handle);s.world.removeRigidBody(o.body);o.body=null
      const d=extent(o.q,o.s)
      const lean=V(),arm=V()
      let held=0,missing=null,distance=Infinity
      for(const joint of ties(o)){
        if(fixed(joint)){arm.add(joint.home);held++;continue}
        if(!joint)continue
        const d=source.distanceToSquared(joint.home)
        if(d<distance){distance=d;missing=joint}
      }
      if(held){
        arm.multiplyScalar(1/held).sub(o.home)
        arm.clampLength(0,Math.min(o.extent,plate?4.31:1.72))
        lean.copy(arm).setY(0).negate()
      }
      if(lean.lengthSq()<.05&&missing)lean.subVectors(missing.home,o.home).setY(0)
      if(lean.lengthSq()<.05)lean.copy(fall)
      const bend=lean.normalize().applyAxisAngle(up,rand(-.19,.19)).cross(up).negate()
      const dist=Math.max(0,source.distanceTo(o.home)-first)
      const start=clamp(dist/49+(o.depth||0)*.009+rand(-.03,.052),0,.39)
      const large=Math.max(o.s.x,o.s.y,o.s.z)>2.47
      // Split spans during the first bend. The fragments carry the rest
      // of the motion, so an intact rectangular bay never gets a long fall.
      const fracture=(pane?rand(.012,.11):plate?rand(.033,.092)+(held?.023:0):post?rand(.23,.57):
        large?rand(.075,.251):rand(.18,.52))*(masonry(o)?.82:1)
      const floor=grade(s,o.home,b.id)
      g.items.push({o,offset,q:o.q.clone(),d,ground:floor,next:0,age:0,delay:rand(.012,.073),fracture,start,
        arm,bend,held,shear:rand(-.32,.32),flex:rand(.71,1.44),plate,large,lowest:o.p.y-d,delayDust:false})
    }
    // In a deep connected failure, the storeys above the crushing front
    // still brace each other. Their shared motion continues until the
    // available clearance under each bay is used up.
    let bottom=Infinity,roof=-Infinity
    for(const item of g.items)if(item.plate){
      bottom=Math.min(bottom,item.lowest);roof=Math.max(roof,item.lowest)
    }
    g.progressive=roof-bottom>2.24
    if(g.progressive){
      for(const item of g.items){
        const along=item.offset.dot(g.fall)/g.span
        const height=item.lowest-g.base
        const glass=item.o.kind==='window',skin=glass||item.o.kind==='wall'
        const dx=item.o.home.x-source.x,dz=item.o.home.z-source.z
        const weak=Math.exp(-(dx*dx+dz*dz)*.0054)
        const zone=.5+.29*Math.sin(dx*.39+dz*.21)+.21*Math.cos(dz*.47-dx*.11)
        item.start=.088*(1-along)+.09*item.start+.152*(1-weak)+.052*zone
        // Masonry and glazing shed ahead of the concrete; a local failure
        // travels down the facade rather than removing an entire row at once.
        const damage=1-clamp(item.o.hp/item.o.maxHp)
        const lead=skin?(glass?1.29:.54)+zone*1.75+weak*2.61+damage*1.9:zone*.44+weak*1.36
        item.clearance=Math.max(0,height-lead-rand(.04,skin?1.17:.41))
        item.give=rand(.86,1.11)
        item.vent=skin&&item.large
        item.fault=zone*weak
        item.flex*=.77
        item.shear*=.62
      }
    }
    s.fx.sound?.structure?.('slip',center,mass)
    if(s.time-s.lastFall>.17){s.fx.collapse(center);s.lastFall=s.time}
    this.merged+=members.length;this.peak=Math.max(this.peak,members.length)
    this.size+=members.length
    this.groups.add(g);b.falling=(b.falling||0)+1
    this.puff(g,members[0].p,.69)
  }
  puff(g,p,strength){
    const s=this.s,fx=s.fx,r=s.detailRandom
    if(!fx.cloud?.add||p.distanceToSquared(s.player.translation())>200*200)return
    const count=s.dynamic.size>89?3:7
    for(let j=0;j<count;j++){
      const k=j/count*Math.PI*2+r(0,.34),speed=r(3,10)*strength
      const v=V(Math.cos(k)*speed,r(.2,2.1),Math.sin(k)*speed)
      fx.cloud.add(p.clone().addScaledVector(v,.133),v,j%2?0xb4a794:0x93877b,.45*strength,r(3.4,7.4)*strength,r(1.7,3.46),.71)
    }
  }
  blast(origin,radius){
    for(const g of this.groups){
      const v=g.center.clone().add(g.shift).sub(origin)
      if(v.length()>radius+g.span+5)continue
      for(const item of g.items)if(item.o.p.distanceToSquared(origin)<radius*radius*.67)item.torn=true
    }
  }
  floor(item){
    const {o}=item,s=this.s
    item.next=s.round+8
    this.ray.origin=o.p
    const gradeY=grade(s,o.p,o.block)
    const hit=s.world.castRay(this.ray,Math.max(0,o.p.y-gradeY+.24),true,R.QueryFilterFlags.ONLY_FIXED,undefined,undefined,undefined,this.filter)
    item.ground=hit&&hit.timeOfImpact>.019?Math.max(gradeY,o.p.y-hit.timeOfImpact):gradeY
    item.anchor=hit&&hit.timeOfImpact>.019?s.actors.get(hit.collider.handle):null
  }
  shatter(g,item,contact){
    const {o}=item,s=this.s,r=s.detailRandom
    s.batch.erase(o);o.state='gone';this.size--
    if(o.kind==='window'){brokenWindow(s,o);if(this.glass-->0)s.fx.glass(o.p,o.q);return}
    const speed=item.speed||g.v,struck=contact&&speed>3
    if(struck)s.fx.sound?.structure?.('crush',o.p,o.weight,speed)
    else if(item.plate||o.kind==='post')s.fx.sound?.structure?.('crack',o.p,o.weight)
    if(contact){
      o.landed=true
      g.crush=Math.min(g.crush,g.age)
      this.impacts++
      if(g.burst<=0&&this.puffs>0){
        this.puffs--;g.burst=.093
        const pos=groundPoint.copy(o.p).setY(item.ground+.06)
        s.fx.groundDust?.(pos,item.ground,clamp(speed*.124,.44,1.5),masonry(o))
        this.puff(g,pos,clamp(speed*.079,.36,1.06));s.thud(o,o.p,speed)
        if(struck&&s.fx.eye?.isVector3){
          const gain=clamp(52/(s.fx.eye.distanceTo(o.p)+1))
          s.fx.shake=Math.max(s.fx.shake,gain*.013)
        }
      }
      if(struck&&fixed(item.anchor)&&item.anchor.kind==='slab'&&speed>7&&(item.anchor.nextCrush||0)<s.time){
        const a=item.anchor
        a.nextCrush=s.time+.85
        a.hp-=clamp(o.weight*speed*speed/6500000,.03,.37)
        s.mark(a);s.revision++
        if(a.hp<=0)s.release(a,null,.13,'impact')
      }
    }
    if(g.progressive&&item.plate&&speed>6&&this.billows>0&&s.fx.cloud?.add&&
       o.p.distanceToSquared(s.player.translation())<16384){
      // Heavy, rolling dust follows the impact of each bay. It has a longer
      // lifetime than the fine chips and can vent out of open windows.
      this.billows--
      const plume=o.p.clone().setY(item.ground+.29)
      const escape=item.offset.clone().setY(0).normalize()
      for(let i=0;i<3;i++){
        const v=escape.clone().multiplyScalar(r(3.9,10.4)).applyAxisAngle(up,r(-.99,.99))
        v.y=r(1.7,5.11)
        s.fx.cloud.add(plume,v,i===0?0x857766:0xb8ab96,1.47,r(6.5,10.6),r(2.51,4.77),.74)
      }
    }
    const v=g.fall.clone().multiplyScalar(r(.14,.99)).addScaledVector(item.bend,item.shear)
    if(g.progressive&&speed>3){
      facing.copy(item.offset).setY(0).normalize()
      v.addScaledVector(facing,Math.min(4.36,speed*r(.068,.23)))
    }
    v.y=contact?r(.22,1.42):-speed
    const coarse=this.splits--<=0||s.rubble.moving.size>313
    const bulk=o.s.x*o.s.y*o.s.z
    if(coarse&&!item.plate&&bulk<2.35){
      if(this.chips-->0)s.fx.bitsAt(o.p,7,.93,.59)
      // Keep the mass of less prominent pieces on a cheap flight path.
      const span=Math.cbrt(bulk)
      const size=V(1.43*span,.58*span,1.18*span)
      const chunk={kind:'chunk',p:o.p.clone(),q:o.q.clone(),s:size,bulk,parts:[],block:o.block,masonry:masonry(o)}
      s.batch.add(chunk,'cast',chunk.masonry?0xcc8963:0xd7cfc3,size,V(),Q(),'splits'+Math.floor(r(0,3)))
      s.rubble.throw(chunk,v,V(r(-1,1),r(-1,1),r(-2,2)))
      return
    }
    splitSurface(s,o,contact?o.p:g.source,contact?.163:.112,v,item,coarse)
  }
  step(dt){
    if(!this.groups.size)return
    const s=this.s
    this.splits=6;this.chips=10;this.puffs=3;this.glass=3;this.dust=4;this.jets=2;this.billows=2;this.rays=42
    for(const g of this.groups){
      g.age+=dt;g.burst-=dt
      const t=Math.max(0,g.age-g.delay)
      g.v=Math.min(29,9.81*t)
      g.shift.copy(g.fall).multiplyScalar(.38*t*t).y=-4.905*t*t
      let alive=0
      for(const item of g.items){
        const {o}=item
        const age=g.age-item.start
        if(age<0&&!item.torn){g.items[alive++]=item;continue}
        const u=Math.max(0,age-g.delay),u2=u*u
        // The compaction front travels up from the failed support. Define it
        // in metres, so the timing scales with both storey height and gravity.
        const depth=4.905*u2
        const crush=g.progressive?(depth*1.134+.43*u-item.clearance)*item.give:0
        const strain=g.progressive?clamp((crush+1.56)/1.74)*clamp(age/g.delay):clamp(age/g.delay)
        const buckle=strain*strain
        const bend=g.progressive?item.flex*(.006*u+.139*buckle):
          Math.min(.44,item.flex*((item.plate?.056:.033)*buckle+.71*u2))
        const turn=g.progressive?Math.min(.29,g.omega*(.035*u+.063*u2)*Math.min(1,13/g.span)):
          Math.min(.46,(.017*buckle+g.omega*u2*.52)*Math.min(1.075,4.83/g.span))
        rot.setFromAxisAngle(g.axis,turn)
        sag.setFromAxisAngle(item.bend,bend).multiply(twist.setFromAxisAngle(up,item.shear*(.043*buckle+u2*(g.progressive?.018:.31))))
        o.q.copy(rot).multiply(sag).multiply(item.q)
        o.p.copy(item.arm).negate().applyQuaternion(sag).add(item.arm).add(item.offset).applyQuaternion(rot)
          .add(g.center).addScaledVector(g.fall,.34*u2)
        o.p.y-=.053*buckle+depth
        if(item.vent&&strain>.22){
          facing.copy(item.offset).setY(0).normalize()
          o.p.addScaledVector(facing,(.13+item.fault*.69)*strain)
        }
        item.speed=9.81*u+.37*strain
        if((s.round>=item.next||item.anchor&&!fixed(item.anchor))&&(this.rays>0||o.p.y<item.ground+item.d+.89)){
          this.rays--;this.floor(item)
        }
        const low=o.p.y-extent(o.q,o.s)
        const hit=low<=item.ground+.046
        if(hit)item.age+=dt
        if(!item.delayDust&&item.large&&strain>.58&&this.dust>0){
          item.delayDust=true;this.dust--
          s.fx.dust(o.p,2,2.8,.56)
          // Pressure vents at the facade on each newly failing storey.
          if(o.kind==='wall'&&this.jets>0&&s.fx.cloud?.add&&o.p.distanceToSquared(s.player.translation())<180**2){
            this.jets--
            const out=V(0,0,1).applyQuaternion(o.q).setY(0).normalize()
            if(out.x*(o.p.x-g.b.cx)+out.z*(o.p.z-g.b.cz)<0)out.negate()
            for(let j=-1;j<=1;j++){
              const v=out.clone().multiplyScalar(s.detailRandom(5.6,13.3)).applyAxisAngle(up,j*.46)
              v.y=s.detailRandom(-1.14,2.42)
              s.fx.cloud.add(o.p,v,j===0?0x8d8172:0xc6b8a6,.72,s.detailRandom(4.7,8.9),s.detailRandom(2.15,3.89),.78)
            }
          }
        }
        // Crack the cladding before the heavier frame comes down. On impact
        // a compression front travels upward through the rest of the group.
        const strainBreak=g.progressive?crush>item.fracture*.82:
          u>item.fracture||g.age-g.crush>(item.lowest-g.base)*.047+item.delay+.16
        if(item.torn||strainBreak||item.age>item.delay||low<item.ground-.29||g.age>3.76){
          if(hit)o.p.y+=Math.min(.72,Math.max(0,item.ground-low))
          this.shatter(g,item,hit);continue
        }
        s.batch.update(o)
        g.items[alive++]=item
      }
      g.items.length=alive
      if(!alive){this.groups.delete(g);g.b.falling--}
    }
  }
}
