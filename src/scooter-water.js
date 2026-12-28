import * as T from 'three'
import {V,Q,paint,seeded,clamp} from './graphics.js'
import {terrain} from './levels.js'
import {WATER} from './river.js'
import landscape from '../assets/landscape.json'
const pi2=2*Math.PI

// Use the same polygons and cut-outs as the visible surface. Roads and
// walkways cross the water without repeating the shore's collision tags.
function region(polygons){
  const bounds=polygons.map(rings=>{
    const x=rings[0].map(p=>p[0]),z=rings[0].map(p=>p[1])
    return {rings,l:Math.min(...x),r:Math.max(...x),b:Math.min(...z),t:Math.max(...z)}
  })
  const contains=(ring,x,z)=>{
    let inside=false
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[i],b=ring[j]
      if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside
    }
    return inside
  }
  return (x,z)=>{
    for(const p of bounds){
      if(x<p.l||x>p.r||z<p.b||z>p.t||!contains(p.rings[0],x,z))continue
      let hole=false
      for(let j=1;j<p.rings.length;j++)if(contains(p.rings[j],x,z)){hole=true;break}
      if(!hole)return true
    }
    return false
  }
}
const wet=region(terrain.land.filter(([t])=>t==='water').map(([,r])=>[r]))
const dry=region([...terrain.drive,...terrain.pave,...landscape.links,...(landscape.bridgeDecks??[])])
export const onWater=({x,y,z})=>y<2.75&&y>-.1&&wet(x,z)&&!dry(x,z)

// A small local lookup keeps banks, bridge parapets and staircase rails
// separate from ordinary walls. Walking still uses their solid Rapier shapes.
export function rideSurface(obstacles){
  const cells=new Map(),key=(u,v)=>u*1024+v
  for(const {x,y,z,w,h,d,yaw,kind} of obstacles){
    if(kind!=='rail'&&kind!=='bank')continue
    const c=Math.cos(yaw),s=Math.sin(yaw),a=w/2,b=d/2
    const rx=Math.abs(c)*a+Math.abs(s)*b+4,rz=Math.abs(s)*a+Math.abs(c)*b+4
    const rail={x,z,c,s,a,b,top:y+h/2,foot:y-h/2,bank:kind==='bank'}
    for(let i=Math.floor((x-rx)/12);i<=Math.floor((x+rx)/12);i++)
      for(let j=Math.floor((z-rz)/12);j<=Math.floor((z+rz)/12);j++){
        const k=key(i,j)
        if(!cells.has(k))cells.set(k,[])
        cells.get(k).push(rail)
      }
  }
  return (player,p,dt)=>{
    const list=cells.get(key(Math.floor(p.x/12),Math.floor(p.z/12)))
    const wet=onWater(p)
    let bottom=wet?.9+.34+.027*Math.sin(player.time*4.4):0
    player.vaulting=false
    if(list)for(const r of list){
      const height=p.y-.9-r.foot
      if(height<-.38||height>2.2)continue
      const dx=p.x-r.x,dz=p.z-r.z
      const f=Math.max(0,Math.abs(dx*r.c-dz*r.s)-r.a)
      const g=Math.max(0,Math.abs(dx*r.s+dz*r.c)-r.b)
      const dist=Math.sqrt(f*f+g*g)
      if(dist>3.9)continue
      const span=r.bank?2.15:3.86
      const t=clamp(1-(dist-.48)/span)
      if(t<=0)continue
      if(dist<.68)player.vaulting=true
      const base=r.foot+.9
      bottom=Math.max(bottom,base+(r.bank?.42:r.top-r.foot+.15)*t*t*(3-2*t))
    }
    if(bottom&&p.y<bottom){
      p.y=bottom
      player.vel.y=0
    }
  }
}

// Two translucent bow waves move with the front wheel. Only the foam scrolls,
// so the detached droplets and the ripples behind it stay in world space.
function bowWave(scene,random){
  const map=paint(512,144,(g,w,h)=>{
    const gradient=g.createLinearGradient(0,0,0,h)
    for(const [p,c] of [[0,'#e4ffff00'],[.37,'#e4ffff52'],[.73,'#84dbdcb7'],[1,'#6fabbe00']])gradient.addColorStop(p,c)
    g.fillStyle=gradient;g.fillRect(0,0,w,h)
    for(let i=0;i<3400;i++){
      const x=random(0,w),y=random(8,141),a=1-Math.abs(y-68)/74
      const weight=Math.max(0,a)*random(.24,.86)
      g.fillStyle='rgba(232,255,249,'+weight+')'
      g.beginPath();g.ellipse(x,y,random(.52,9)*a,random(.7,2.65)*a,.44,0,pi2);g.fill()
    }
  })
  map.wrapS=T.RepeatWrapping
  const geometry=new T.BufferGeometry(),positions=[],uv=[],indices=[],count=72
  for(let side of [-1,1]){
    const start=positions.length/3
    for(let i=0;i<=count;i++){
      const t=i/count
      positions.push(side*(.17+2.16*t),.002,-1.97+t*.32,side*(.17+2.16*t),.002,-1.97+t*.32)
      uv.push(t,0,t,1)
      const k=start+i*2
      if(i<count)indices.push(k,k+1,k+2,k+1,k+3,k+2)
    }
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
  const mesh=new T.Mesh(geometry,material)
  mesh.visible=false;mesh.frustumCulled=false
  scene.add(mesh)
  return (energy,time,x,z,vx,vz)=>{
    mesh.visible=energy>.055
    if(!mesh.visible)return
    mesh.position.set(x,WATER+.025,z)
    mesh.rotation.y=Math.atan2(-vx,-vz)
    const pos=geometry.getAttribute('position')
    for(let j=0;j<2;j++)for(let i=0;i<=count;i++){
      const t=i/count,k=j*(count+1)*2+i*2+1
      const crest=Math.sin(Math.PI*t)**.72*energy**.8
      const t1=11.3*t+j*5.3-time*3.4
      const noise=.52+.26*Math.sin(1.6*t1)+.079*Math.cos(6*t1)+.04*Math.sin(9*t1)
      pos.setXYZ(k,(j===0?-1:1)*(.17+2.16*t+crest*.76),.003+crest*(.495+noise*.62),-1.97+t*.32-crest*(.31+noise*.46))
    }
    pos.needsUpdate=true;material.opacity=Math.min(.96,energy*1.6)
    map.offset.x=-time*1.67
  }
}
export function scooterWake(scene){
  const random=seeded(15861),mat=new T.Matrix4(),up=V(0,1,0),axis=V(),spin=Q(),scale=V()
  const bow=bowWave(scene,random)
  const froth=paint(256,256,(g,w,h)=>{
    for(let i=0;i<2800;i++){
      const t=random(0,Math.PI*2),r=random(.52,1),f=1-Math.abs(r-.82)*3.4
      g.fillStyle='rgba(211,255,246,'+random(.05,.44)*f+')'
      const x=w*(.5+.455*r*Math.sin(t)),z=h*(.5+.455*r*Math.cos(t))
      g.beginPath();g.ellipse(x,z,random(.63,5.4),random(.3,1.38),-t,0,Math.PI*2);g.fill()
    }
    for(let r of [103,110]){
      g.strokeStyle='#dcffffae';g.lineWidth=1.9;g.beginPath()
      g.arc(128,128,r,0,Math.PI*2);g.stroke()
    }
  })
  const ringMat=new T.MeshBasicMaterial({map:froth,depthWrite:false,transparent:true,side:T.DoubleSide})
  ringMat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','diffuseColor.a *= vColor.r;')
  }
  const rings=new T.InstancedMesh(new T.PlaneGeometry(1,1),ringMat,32)
  const sprayMat=new T.MeshBasicMaterial({color:0xc9f4fa,transparent:true,opacity:.79,depthWrite:false})
  const drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),sprayMat,188)
  const tint=new T.Color()
  rings.setColorAt(0,tint)
  for(const o of [rings,drops]){
    o.frustumCulled=false;o.visible=false;o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(o)
  }
  const trail=Array.from({length:32},()=>({p:V(),q:Q(),age:2}))
  const mist=Array.from({length:188},()=>({p:V(),v:V(),age:2}))
  let ri=0,di=0,clock=-1,lastRing=0,acc=0
  function reset(){
    for(let p of trail)p.age=2
    for(let p of mist)p.age=2
    rings.visible=drops.visible=false;rings.count=drops.count=0
    bow(0)
    ri=di=lastRing=acc=0;clock=-1
  }
  function step(s,water){
    if(s.time<clock||!s.riding){if(clock!==-1)reset();return}
    if(clock===s.time)return
    const dt=clock<0?0:Math.min(.092,s.time-clock)
    clock=s.time
    if(!water&&!rings.visible&&!drops.visible)return
    const v=Math.hypot(s.vel.x,s.vel.z)
    const vx=v>.01?s.vel.x/v:0,vz=v>.01?s.vel.z/v:-1
    const player=s.player.translation()
    const energy=clamp(s.wheelSpeed/33.333)
    bow(water?energy:0,clock,player.x,player.z,vx,vz)
    if(water&&clock>=lastRing){
      const p=trail[ri++%trail.length]
      p.p.set(player.x,WATER+.038,player.z)
      p.q.setFromAxisAngle(up,Math.atan2(vx,vz)).multiply(Q(-Math.PI/2))
      p.age=0;p.energy=energy
      lastRing=clock+.059+.45*Math.pow(1-energy,6)
    }
    let n=0
    for(const r of trail){
      if((r.age+=dt)>=1.45)continue
      const k=r.age/1.45,w=.8+k*(1.9+r.energy*3.4)
      scale.set(w,w*(1+r.energy*.5),1)
      rings.setMatrixAt(n,mat.compose(r.p,r.q,scale))
      rings.setColorAt(n++,tint.setScalar((.62+r.energy*.38)*(1-k)**1.42))
    }
    rings.count=n;rings.visible=n>0
    rings.instanceMatrix.needsUpdate=rings.instanceColor.needsUpdate=true
    if(water&&v>1.1){
      acc+=dt*(36+energy*506)
      for(;acc>1;acc--){
        const i=di++,p=mist[i%mist.length]
        const side=(i%2?1:-1),off=side*random(.12,.45),reach=random(.88,1.7)
        p.p.set(player.x+vx*reach-vz*off,WATER+.06,player.z+vz*reach+vx*off)
        const along=v*random(.83,1.08)+random(1.5,5.1),across=side*random(2.8,8.8)
        p.v.set(vx*along-vz*across,random(1.25,4.6)*(.48+energy*.77),vz*along+vx*across)
        p.age=0;p.rad=random(.005,.023)
      }
    }
    n=0
    for(const p of mist){
      if((p.age+=dt)>.56)continue
      p.p.addScaledVector(p.v,dt);p.v.y-=14.3*dt
      if(p.p.y<WATER)continue
      const r=p.rad*(1-p.age/.56)
      spin.setFromUnitVectors(up,axis.copy(p.v).normalize())
      drops.setMatrixAt(n++,mat.compose(p.p,spin,scale.set(r,r*1.64,r)))
    }
    drops.count=n;drops.visible=n>0
    drops.instanceMatrix.needsUpdate=true
  }
  return {step,reset,rings,drops}
}
