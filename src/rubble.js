import R from '@dimforge/rapier3d-compat'
import {V,Q,clamp} from './graphics.js'
const rot=Q(),axis=V(),groundNormal=V(0,1,0),sample=V(),gravity=9.81
// The garden slopes, raised teaching campus and street do not share a
// datum. In the headless test world only the parcel elevation is available.
export function grade(s,p,block){
  const height=s.site?.spawnY?.(p.x,p.z)
  if(Number.isFinite(height))return height-.9
  const b=s.plots?.[block]
  return b?.ground&&Math.abs(p.x-b.cx)<b.w*.5+3&&Math.abs(p.z-b.cz)<b.d*.5+3?b.ground:0
}
function reach(q,d){
  const {x,y,z,w}=q
  return .5*(Math.abs(2*(x*y+w*z))*d.x+Math.abs(1-2*(x*x+z*z))*d.y+Math.abs(2*(y*z-w*x))*d.z)
}
// Secondary debris gets ballistic motion and swept floor contacts. Retained
// pieces keep their final instance transforms without adding contact pairs.
export class Rubble{
  constructor(sim){
    this.s=sim;this.moving=new Set();this.resting=new Set();this.coasting=new Set()
    this.down=new R.Ray(V(),V(0,-1,0));this.serial=0
    this.filter=c=>{
      const o=sim.actors.get(c.handle)
      return o?o.kind==='slab'||o.stair:!sim.rooms?.colliders.has(c.handle)&&!sim.rooms?.ceilings.colliders.has(c.handle)
    }
  }
  throw(o,v,spin,peel=null){
    o.savedFloor=null;o.stop=null;o.bed=0;o.normal=null
    o.velocity=v;o.spin=spin;o.flights=0;o.born=this.s.time;o.ground=grade(this.s,o.p,o.block);o.on=null
    o.peel=peel;o.settling=0;o.refresh=this.serial++%6;o.rigid=false
    if(o.p.y<o.ground+.83)o.refresh=0
    if(this.moving.size>=370){
      // Extra pieces fly to contact with a coarse ballistic path. Do not
      // delete another moving piece to make room for the new one.
      this.coasting.add(o);o.last=this.s.time;o.peel=null
    }else this.moving.add(o)
  }
  *supported(){
    yield* this.resting
    yield* this.s.spoil.above
  }
  land(o,speed){
    if(o.sounded||o.trim||o.furniture||speed<5||!(o.bulk>.066))return
    o.sounded=true
    this.s.fx.sound?.structure?.('crush',o.p,o.bulk*(o.masonry?1540:2180),speed)
  }
  coast(){
    const s=this.s
    for(const o of this.coasting){
      const dt=s.time-o.last
      if(dt<.001||dt<.042&&o.p.y>o.ground+.9&&s.time-o.born>.04)continue
      o.last=s.time
      const {velocity:v,p,spin,q}=o
      if((--o.refresh<=0||o.on&&o.on.state!=='fixed')&&v.y<.25){
        this.surface(o);o.refresh=4
      }
      p.addScaledVector(v,dt);p.y-=gravity*dt*dt*.5;v.y-=gravity*dt
      const speed=spin.length()
      if(speed>.02)q.premultiply(rot.setFromAxisAngle(axis.copy(spin).multiplyScalar(1/speed),speed*dt))
      const low=p.y-reach(q,o.s)
      if(low<o.ground+.025&&v.y<=0||s.time-o.born>5.2){
        if(low<o.ground+.025)this.land(o,-v.y)
        if(!o.on)o.ground=grade(s,p,o.block)
        const thin=o.s.y<=o.s.x&&o.s.y<=o.s.z?1:o.s.z<=o.s.x?2:0
        axis.setScalar(0).setComponent(thin,1).applyQuaternion(q)
        if(axis.y<0)axis.negate()
        this.bed(o)
        q.premultiply(rot.setFromUnitVectors(axis,o.normal||groundNormal))
        p.y=o.ground+reach(q,o.s)*.88+o.bed
        this.keep(o)
      }
      s.batch.update(o)
    }
  }
  keep(o){
    if(!this.moving.has(o)&&!this.coasting.has(o)){
      o.ground=grade(this.s,o.p,o.block);o.on=null
      if(o.p.y<o.ground-.13){o.p.y=o.ground+reach(o.q,o.s)*.88;this.s.batch.update(o)}
      if(o.p.y>o.ground+reach(o.q,o.s)+.14){this.throw(o,V(0,-.31,0),V(.41,0,.37));return}
    }
    this.moving.delete(o);this.coasting.delete(o)
    o.born=this.s.time
    this.resting.add(o)
    this.s.spoil.land(o)
    if(this.resting.size>510){
      const first=this.resting.values().next().value
      this.resting.delete(first);this.s.spoil.archive(first)
    }
  }
  scatter(origin,radius,power){
    let count=0
    for(const list of [this.moving,this.coasting,this.resting])for(const o of list){
      if(o.p.distanceToSquared(origin)>radius*radius*.84)continue
      const speed=power*clamp(1-o.p.distanceTo(origin)/radius)
      const v=o.p.clone().sub(origin).normalize()
      v.y=Math.max(.24,v.y);v.multiplyScalar(speed)
      if(list===this.resting){
        list.delete(o);this.throw(o,v,V(1.2,.91,-.86).multiplyScalar(speed*.6))
      }else{o.stop=null;o.peel=null;o.settling=0;o.velocity.add(v)}
      if(++count>=30)return
    }
    this.s.spoil.scatter(origin,radius,power)
  }
  bed(o){
    o.bed=0;o.normal=null
    if(o.on||o.trim)return
    const field=this.s.spoil,p=o.p,y=o.ground
    o.bed=field.lift(p,y)
    if(o.bed<.032)return
    const span=clamp(.36*Math.max(o.s.x,o.s.z),.22,.95)
    const level=(x,z)=>field.lift(sample.set(p.x+x,y,p.z+z),y)
    o.normal=V(level(-span,0)-level(span,0),span*2.12,level(0,-span)-level(0,span)).normalize()
  }
  surface(o){
    const s=this.s,low=grade(s,o.p,o.block)
    this.down.origin=o.p
    const hit=s.world.castRay(this.down,Math.max(.01,o.p.y-low+.27),true,R.QueryFilterFlags.ONLY_FIXED,undefined,undefined,undefined,this.filter)
    o.on=hit&&hit.timeOfImpact>.009?s.actors.get(hit.collider.handle):null
    o.ground=hit&&hit.timeOfImpact>.009?Math.max(low,o.p.y-hit.timeOfImpact):low
    if(o.p.y<o.ground+2.3||o.bed)this.bed(o)
  }
  tick(dt){
    const s=this.s
    s.spoil.tick();this.coast()
    let puffs=2
    if(this.rev!==s.revision){
      this.rev=s.revision
      for(const o of this.supported())if(o.on&&o.on.state!=='fixed'){
        if(o.layer)s.spoil.wake(o)
        else this.resting.delete(o)
        this.throw(o,V(0,-.45,0),V(.77,0,.55))
      }
    }
    for(const o of this.moving){
      const {p,q,velocity:v,spin}=o
      const age=s.time-o.born
      // Farther shards bend around the last intact edge for a few frames.
      // A second blast tears them off immediately via scatter().
      if(o.peel){
        const a=o.peel,f=Math.min(1,age/a.delay)
        rot.setFromAxisAngle(a.axis,a.turn*f*f)
        q.copy(rot).multiply(a.q)
        p.copy(a.arm).applyQuaternion(rot).add(a.pin).addScaledVector(a.carry,age)
        p.y-=.92*age*age
        if(f<1&&p.y>o.ground+.11){s.batch.update(o);continue}
        spin.addScaledVector(a.axis,a.turn/a.delay)
        v.y-=1.84*age;o.peel=null;o.refresh=0
      }
      if(o.on&&o.on.state!=='fixed'){o.ground=grade(s,p,o.block);o.on=null;o.settling=0;o.refresh=0}
      if(--o.refresh<=0&&v.y<.24){
        o.refresh=p.y<o.ground+1?4:9
        this.surface(o)
      }
      if(o.stop&&s.time>=o.stop.t){
        if(o.stop.actor?.state==='fixed'&&v.dot(o.stop.n)<0){v.reflect(o.stop.n).multiplyScalar(.32);spin.multiplyScalar(.49)}
        o.stop=null
      }
      if(o.paper&&!o.settling){
        v.x+=dt*(Math.cos(age*6+p.z)*1.48-v.x*1.05)
        v.z+=dt*(Math.sin(age*7+p.x)*1.41-v.z*1.05)
        v.y+=(Math.sin(age*12+p.z)*1.52-v.y*2.96)*dt
      }
      v.y-=gravity*dt;p.addScaledVector(v,dt)
      const speed=spin.length()
      if(speed>.02)q.premultiply(rot.setFromAxisAngle(axis.copy(spin).multiplyScalar(1/speed),dt*speed))
      const dim=o.s,rise=reach(q,dim),base=o.ground+o.bed+rise*.809
      if((p.y<=base||o.settling&&p.y<=o.ground+o.bed+rise+.065)&&v.y<=0){
        p.y=base
        if(!o.trim&&v.y< -5.2&&!o.flights&&puffs>0&&p.distanceToSquared(s.player.translation())<12544){
          s.fx.groundDust?.(p,o.ground,clamp(-v.y*.062,.35,.94),o.masonry);puffs--
        }
        if(!o.flights)this.land(o,-v.y)
        if(o.breakable&&v.y<(o.masonry?-5.1:-7.2)&&age>.123&&s.crumble(o,false))continue
        if(o.furniture&&s.rooms?.breakage.impact(o,v))continue
        if(v.y< -3.6&&o.flights<1){
          if(v.y< -6.3&&!o.trim)s.thud(o,p,-v.y)
          v.y=-v.y*(o.masonry?.117:.167);v.x*=.39;v.z*=.39;spin.multiplyScalar(.58);o.flights++
        }else{
          // Friction dissipates a glancing impact over several frames. Align
          // the nearest broad face to the bed without snapping through 180°.
          o.settling=(o.settling||0)+dt
          spin.multiplyScalar(.69);v.multiplyScalar(.72);v.y=-.37
          const thin=dim.y<=dim.x&&dim.y<=dim.z?1:dim.z<=dim.x?2:0
          axis.setScalar(0).setComponent(thin,1).applyQuaternion(q)
          if(axis.y<0)axis.negate()
          rot.setFromUnitVectors(axis,o.normal||groundNormal).multiply(q)
          q.slerp(rot,.218)
          p.y=o.ground+o.bed+reach(q,dim)*.889
          if(o.trim)p.y=o.ground+reach(q,dim)+.028
          if(o.settling>.17||axis.dot(o.normal||groundNormal)>.994&&v.lengthSq()<.33){
            this.keep(o)
          }
        }
      }
      if(age>5.2&&this.moving.has(o)){
        this.surface(o)
        p.y=o.ground+reach(q,dim)*.88+(o.on?0:s.spoil.lift(p,o.ground))
        this.keep(o)
      }
      s.batch.update(o)
    }
  }
}
