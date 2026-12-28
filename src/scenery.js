import {advancePlant,breakPlant,resetPlant,plantHit} from './plant-breakage.js'
import * as T from 'three'
import {V,Q,rnd,clamp} from './graphics.js'

const m=new T.Matrix4(),rot=new T.Matrix4(),back=new T.Matrix4(),q=Q(),up=V(0,1,0)
const fill=new T.Color(),black=new T.Color(.017,.014,.012)
function soot(o){
  const part=o.parts[0],mesh=part.chunk||part.pool.mesh
  mesh.setColorAt(part.slot??part.idx,fill.copy(o.original).lerp(black,o.soot))
  mesh.instanceColor.needsUpdate=true
}
function adjust(o,initial=false){
  if(o.kind==='tree'){
    for(const {mesh,start,n,saved} of o.ranges){
      for(let i=0;i<n;i++){
        m.fromArray(saved,i*16)
        if(!initial)m.premultiply(rot)
        mesh.setMatrixAt(start+i,m)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
    return
  }
  for(let i=0;i<o.parts.length;i++){
    const part=o.parts[i],a=part.chunk||part.pool.mesh,k=part.slot??part.idx
    m.copy(part.local)
    if(o.fixture){
      if(!initial){
        const g=o.flying[i],t=g.t
        const angle=g.start.clone().slerp(g.end,t)
        const p=g.p.clone().lerp(g.land,t)
        p.y+=4*t*(1-t)*g.arc
        m.compose(p,angle,g.size)
      }
      a.setMatrixAt(k,m);a.instanceMatrix.needsUpdate=true
      continue
    }
    if(!initial){
      if(i===0)m.premultiply(rot)
      else m.makeScale(0,0,0)
    }
    a.setMatrixAt(k,m);a.instanceMatrix.needsUpdate=true
    if(i===0){
      a.setColorAt(k,initial?o.original:fill.copy(o.original).lerp(black,o.soot))
      a.instanceColor.needsUpdate=true
    }
  }
}
export function worldProps(items){
  const hit=new Map(),broken=new Set(),moving=new Set(),fires=new Set(),cooling=new Set()
  let sim
  function reset(s){
    sim=s
    for(const o of broken){
      if(o.work)resetPlant(o);else adjust(o,true)
      if(o.ranges)for(const r of o.ranges)r.saved=null
      o.charred=false;o.bodyHit=null;o.flying=null
    }
    for(const o of items)if(o.fixture)o.shapes=[]
    hit.clear();broken.clear();moving.clear();fires.clear();cooling.clear()
  }
  function bind(o,c){
    hit.set(c.handle,o);o.bodyHit=c
    if(o.fixture)(o.shapes??=[]).push(c)
  }
  function scorch(o,center,power){
    if(o.charred)return
    o.charred=true;broken.add(o)
    if(o.fixture){
      for(const c of o.shapes){hit.delete(c.handle);sim.world.removeCollider(c,false)}
      o.shapes=[];o.bodyHit=null
      if(o.work){breakPlant(sim,o,center,power);moving.add(o);return}
      o.flying=o.parts.map(part=>{
        const size=V(),start=Q(),p=V()
        part.local.decompose(p,start,size)
        const way=V(p.x-center.x+rnd(-.8,.8),0,p.z-center.z+rnd(-.8,.8)).normalize()
        const length=Math.min(6,power*rnd(.55,2.32))
        const land=p.clone().addScaledVector(way,length)
        const flat=part.pool.shape==='plane'||size.z<Math.min(size.x,size.y)
        const side=!flat&&size.x<size.y
        const end=Q(0,(o.yaw||0)+rnd(-.55,.55)).multiply(Q(flat?-Math.PI/2:0,0,side?Math.PI/2:0))
        land.y=sim.fx.groundAt(land.x,land.z)+.055+(part.pool.shape==='plane'?.016:Math.min(size.x,size.y,size.z)/2)+rnd(.01,.1)
        return {p,start,size,end,land,arc:rnd(.13,.66)*power,time:rnd(.39,.69)+Math.sqrt(Math.max(0,p.y-land.y)/5),t:0}
      })
      o.t=0;moving.add(o)
      const pos=V(o.x,o.y+.87,o.z)
      sim.fx.bitsAt(pos,12,.66,1.03,false,true);sim.fx.dust(pos,5,2,.56)
      sim.fx.sound.play(1180,114,.54,.31)
      return
    }
    if(o.bodyHit){
      hit.delete(o.bodyHit.handle);sim.world.removeCollider(o.bodyHit,false);o.bodyHit=null
    }
    const {x,y,z}=o
    const tree=o.kind==='tree',car=o.kind==='car'
    const way=V(x-center.x,0,z-center.z)
    if(way.lengthSq()<.002)way.set(1,0,-.4)
    o.axis=up.clone().cross(way.normalize())
    o.t=0;o.end=tree?1.54:car?rnd(.039,.197):1.46
    o.speed=tree?rnd(.6,.84):car?1.45:rnd(1.22,1.8)
    o.arc=tree?0:Math.min(car?.5:1.7,power)*rnd(.48,1)
    o.shift=way.multiplyScalar(tree?.68:car?.12:Math.min(1.8,power*.8))
    o.p=V(x,y,z)
    if(tree){
      for(const r of o.ranges){
        r.saved=r.mesh.instanceMatrix.array.slice(r.start*16,(r.start+r.n)*16)
      }
      sim.batch.add(null,'bark',0x7f6243,V(.364,.56,.364),o.p.clone().add(V(0,.27,0)),Q(),'cylinder')
      sim.batch.add(null,'solid',0xdeaf79,V(.338,.044,.337),o.p.clone().add(V(0,.56,0)),Q(.05,.24,-.08),'cylinder')
      for(let i=0;i<4;i++){
        const a=i*1.57
        sim.batch.add(null,'wood',0xba8853,V(.05,.19+Math.sin(a)*.06,.056),o.p.clone().add(V(Math.cos(a)*.12,.596,Math.sin(a)*.12)),Q(.13,a,-.16),'fracture2')
      }
      sim.fx.bitsAt(o.p,18,.68,.6)
    }else{
      const first=o.parts[0]
      o.original=new T.Color();o.soot=o.kind==='cycle'?.32:.18
      if(o.kind!=='cycle')cooling.add(o)
      ;(first.chunk||first.pool.mesh).getColorAt(first.slot??first.idx,o.original)
      sim.fx.bitsAt(o.p,9,.48,1.14,false,true)
      if(o.kind!=='cycle'){
        o.burn=car?rnd(12,19):rnd(6,11);o.nextFlame=0
        if(fires.size>=10)fires.delete(fires.values().next().value)
        fires.add(o)
      }
    }
    moving.add(o)
  }
  function blast(center,radius,power){
    let wood=false,vehicle=false
    for(const o of items){
      if(o.work){
        if(!o.charred&&Math.abs(o.x-center.x)<radius+11&&Math.abs(o.z-center.z)<radius+11&&plantHit(o,center,radius*.97))scorch(o,center,power)
        continue
      }
      if(o.charred||Math.abs(o.x-center.x)>radius+2.7||Math.abs(o.z-center.z)>radius+2.7)continue
      const dx=center.x-o.x,dz=center.z-o.z,tree=o.kind==='tree'
      const c=Math.cos(o.yaw||0),s=Math.sin(o.yaw||0)
      const dx1=o.fixture?Math.max(0,Math.abs(c*dx-s*dz)-o.w/2):dx
      const dz1=o.fixture?Math.max(0,Math.abs(s*dx+c*dz)-o.d/2):dz
      const d=Math.hypot(dx1,dz1,Math.max(0,Math.abs(center.y-o.y-o.h/2)-o.h/2))
      if(d>(tree?radius*.86:radius*.97+(o.fixture?0:o.w*.21)))continue
      scorch(o,center,power)
      if(tree||o.fixture){
        const p=V(o.x,o.y+.24,o.z)
        if(tree)p.addScaledVector(o.shift,o.h*.32/.68)
        sim.fx.fires?.add?.(sim,p,tree?1.82:o.kind==='bus'?1.88:.85,tree?21:o.kind==='bench'?16:9,o.kind)
      }
      if(tree)wood=true
      else if(!o.fixture)vehicle=true
    }
    if(wood)sim.fx.sound.play(884,173,.52,.48)
    if(vehicle)sim.fx.sound.play(348,73,.88,.83)
  }
  function direct(c,eye,strong){
    const o=hit.get(c.handle)
    if(!o)return false
    scorch(o,eye,strong?1.7:.55)
    return true
  }
  function tick(dt){
    for(const o of moving){
      if(o.work){if(!advancePlant(o,dt))moving.delete(o);continue}
      if(o.fixture){
        o.t+=dt
        for(const v of o.flying)v.t=Math.min(1,o.t/v.time)
        adjust(o)
        if(o.flying.every(v=>v.t===1)){moving.delete(o);o.flying=null}
        continue
      }
      const tree=o.kind==='tree',car=o.kind==='car'
      const t=clamp((o.t+=dt)*o.speed),f=tree?t*t:t*(2-t)
      const angle=o.end*(car?Math.sin(Math.PI*t):f),dy=tree?.21:car?Math.sin(angle)*.76:Math.sin(angle)*.255
      const pivot=tree?.32:0
      rot.makeRotationFromQuaternion(q.setFromAxisAngle(o.axis,angle))
      rot.setPosition(o.x+o.shift.x*f,o.y+dy+4*t*(1-t)*o.arc,o.z+o.shift.z*f)
      rot.multiply(back.makeTranslation(-o.x,-o.y-pivot,-o.z))
      adjust(o)
      if(t>=1){
        moving.delete(o)
        if(tree){
          const tip=V(0,o.h*.56,0).applyQuaternion(q).add(o.p)
          sim.fx.dust(tip,6,4,.57);sim.thud(o,tip,5.4)
        }
      }
    }
    for(const o of cooling){
      o.soot=Math.min(1,o.soot+dt*.37);soot(o)
      if(o.soot===1)cooling.delete(o)
    }
    for(const o of fires){
      o.burn-=dt
      if(o.burn<=0){fires.delete(o);continue}
      o.nextFlame-=dt
      if(o.nextFlame>0||sim.fx.eye.distanceToSquared(o.p)>185*185)continue
      o.nextFlame=sim.fx.busy?.105:.067
      const k=(o.kind==='car'?1.93:1.04)*Math.min(1,o.burn/2)
      const a=o.p.clone().add(o.shift)
      a.y+=o.kind==='car'?.91:.34
      a.x+=rnd(-.49,.49)*k;a.z+=rnd(-.51,.51)*k
      sim.fx.fire.add(a,V(.53,5.3*k,.32),0xff6204,1.28*k,.22,.68,.98)
      sim.fx.cloud.add(a,V(.22,4.36*k,.16),0xce3909,.71*k,.34,.43,.88)
      if(o.kind==='car'&&!sim.fx.busy){
        const u=a.clone().add(V(Math.cos(o.yaw)*1.3,0,-Math.sin(o.yaw)*1.3))
        sim.fx.fire.add(u,V(.3,7.2,.2),0xff8615,1.73,.28,.64,.96)
        sim.fx.cloud.add(u,V(1.09,8.04,.39),0x463730,.78,3.26,2.3,.73)
      }
      sim.fx.fire.add(a,V(.1,3.54*k,-.05),0xffc462,.76*k,.11,.35,.84)
      a.y+=.69*k
      sim.fx.cloud.add(a,V(1.68,4.91*k,.39),0x241f1b,.58*k,2.57*k,2.1,.74)
    }
  }
  return {items,broken,moving,fires,reset,bind,blast,direct,tick,at:c=>hit.get(c.handle)}
}
