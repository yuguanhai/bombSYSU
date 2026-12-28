import * as T from 'three'
import {V,Q,rnd,clamp} from './graphics.js'

// A tread, wheel set or mast section moves as one assembly. No persistent
// contacts or solver islands are created for bolts, cables or railings.
const matrix=new T.Matrix4(),pivot=new T.Matrix4(),root=new T.Matrix4()
const colour=new T.Color(),charcoal=new T.Color(.022,.019,.016)
const centre=V(),spin=Q(),up=V(0,1,0)
function instance(part){
  return part.chunk||part.pool.mesh
}
function restore(part){
  const mesh=instance(part),i=part.slot??part.idx
  mesh.setMatrixAt(i,part.local);mesh.instanceMatrix.needsUpdate=true
  if(part.baseColor){mesh.setColorAt(i,part.baseColor);mesh.instanceColor.needsUpdate=true}
}
export function resetPlant(o){
  for(const part of o.parts)restore(part)
  o.motion=null
}
export function breakPlant(sim,o,origin,power){
  const groups=new Map()
  for(const part of o.parts){
    const n=part.assembly
    if(!groups.has(n))groups.set(n,{parts:[],bounds:new T.Box3()})
    const g=groups.get(n)
    g.parts.push(part)
    g.bounds.expandByPoint(centre.setFromMatrixPosition(part.local))
    if(o.engine&&!part.baseColor){
      part.baseColor=new T.Color()
      instance(part).getColorAt(part.slot??part.idx,part.baseColor)
    }
  }
  o.motion=[]
  const lean=rnd(-.45,.45)
  for(const [name,g] of groups){
    const p=g.bounds.getCenter(V()),heavy=name==='chassis',long=name.startsWith('mast')
    const dir=V(p.x-origin.x+rnd(-.64,.64),0,p.z-origin.z+rnd(-.64,.64)).normalize()
    if(long)dir.set(Math.sin(o.yaw+lean),0,Math.cos(o.yaw+lean))
    const offset=heavy?.33:long?Math.min(10,p.y*.49):Math.min(6,rnd(1.15,3.3)*power)
    const land=p.clone().addScaledVector(dir,offset)
    const a=V().crossVectors(up,dir).normalize()
    // Let flat assemblies come down on a face, including the full-width
    // gate header. A random final rotation leaves them balanced on a tip.
    const base=name==='frame'||name==='roof'||name.startsWith('rod')
    const flat=o.kind==='gate'||o.kind==='gateLeaf'||o.kind==='hoarding'||
      o.kind==='guard'||o.kind==='container'||/^(track|wheel|motor|cab|load)/.test(name)
    if(flat||base){
      const side=name.startsWith('end')||name.startsWith('wheel')
      const yaw=o.yaw+(side?Math.PI/2:0)
      const sign=a.x*Math.cos(yaw)-a.z*Math.sin(yaw)<0?-1:1
      a.set(sign*Math.cos(yaw),0,-sign*Math.sin(yaw))
    }
    const angle=heavy||base?rnd(.01,.06):flat||long||name.startsWith('pile')?Math.PI/2:rnd(.94,2.7)
    const end=Q().setFromAxisAngle(a,angle)
    pivot.makeTranslation(-p.x,-p.y,-p.z)
    root.makeRotationFromQuaternion(end).multiply(pivot)
    let bottom=Infinity
    for(const part of g.parts){
      const m=matrix.multiplyMatrices(root,part.local).elements
      bottom=Math.min(bottom,m[13]-(Math.abs(m[1])+Math.abs(m[5])+(part.pool.shape==='plane'?0:Math.abs(m[9])))*.5)
    }
    land.y=sim.fx.groundAt(land.x,land.z)-bottom+rnd(.003,.037)
    const arc=heavy?.17:long?.32:rnd(.19,.89)*power
    const time=Math.sqrt((2*Math.abs(p.y-land.y)+8*arc)/9.81)+.14
    o.motion.push({p,land,end,arc,time,parts:g.parts})
  }
  if(o.engine){
    sim.fx.fires?.add(sim,V(o.x,.94,o.z),2.34,rnd(15,23),'vehicle')
    sim.fx.sound.play(221,49,.69,.54)
  }
  const at=V(o.x,Math.min(o.h,Math.max(.45,origin.y)),o.z)
  sim.fx.bitsAt(at,o.engine?20:8,.61,1.1,false,o.kind!=='pile')
  sim.fx.dust(at,o.engine?10:4,o.engine?3.4:1.4,.85)
  o.t=0
}
export function advancePlant(o,dt){
  o.t+=dt
  let live=false
  for(const g of o.motion){
    if(g.done)continue
    const t=clamp(o.t/g.time)
    centre.copy(g.p).lerp(g.land,t);centre.y+=4*g.arc*t*(1-t)
    spin.identity().slerp(g.end,t*(1.64-.64*t))
    root.makeRotationFromQuaternion(spin).setPosition(centre)
    root.multiply(pivot.makeTranslation(-g.p.x,-g.p.y,-g.p.z))
    for(const part of g.parts){
      const mesh=instance(part),k=part.slot??part.idx
      mesh.setMatrixAt(k,matrix.multiplyMatrices(root,part.local))
      mesh.instanceMatrix.needsUpdate=true
      if(part.baseColor){
        mesh.setColorAt(k,colour.copy(part.baseColor).lerp(charcoal,t*.82))
        mesh.instanceColor.needsUpdate=true
      }
    }
    g.done=t>=1
    live||=!g.done
  }
  if(!live)o.motion=null
  return live
}
// Match the real collider set, particularly the tall rigs, without a
// full-height invisible box extending above the cab and engine.
export function plantHit(o,p,r){
  return o.boxes.some(([x,y,z,w,h,d,yaw])=>{
    const c=Math.cos(yaw),s=Math.sin(yaw),a=p.x-x,b=p.z-z
    return Math.hypot(Math.max(0,Math.abs(a*c-b*s)-w/2),Math.max(0,Math.abs(p.y-y)-h/2),
      Math.max(0,Math.abs(a*s+b*c)-d/2))<r
  })
}
