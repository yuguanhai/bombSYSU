import * as T from 'three'
import {V,Q,paint,weather} from './graphics.js'
import {terrain} from './levels.js'

// Twin one-way centrelines beneath the middle ring road. Their open cuts
// follow the paired OSM approach ways on either side of the covered span.
const way=id=>terrain.roads[terrain.roadInfo.findIndex(m=>m.osm===id)][1]
const pair=(a,b)=>way(a).map(([x,z],i)=>{
  const [X,Z]=way(b).at(-i-1)
  return [(x+X)/2,(z+Z)/2]
})
const north=[[-392.75,362.8],...pair(1387922840,1387922841)]
const south=pair(1387922845,1387922844)
const middle=pair(1387922839,1387922842)
const pi=Math.PI,half=7.92,depth=4.98
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.min(1,Math.max(0,t))
const at=(p,w)=>[p.x-p.v*w,p.z+p.u*w]
const sectors=[],cuts=[]
function region(a,b,quad){
  const xs=quad.map(q=>q[0]),zs=quad.map(q=>q[1])
  return {a,b,quad,l:Math.min(...xs),r:Math.max(...xs),t:Math.min(...zs),d:Math.max(...zs)}
}
function sections(points,mode){
  const route=[],L=points.slice(1).reduce((s,p,i)=>s+dist(p,points[i]),0)
  let station=0
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],l=dist(a,b),n=Math.ceil(l/6)
    for(let j=i===1?0:1;j<=n;j++){
      const t=j/n,s=station+t*l
      const f=mode===0?1:mode<0?s/L:1-s/L
      route.push({x:mix(a[0],b[0],t),z:mix(a[1],b[1],t),s,h:-depth*f*f*(3-2*f),mode})
    }
    station+=l
  }
  for(const [i,p]of route.entries()){
    const a=route[Math.max(0,i-1)],b=route[Math.min(route.length-1,i+1)]
    const [dx,dz]=mode&&p.h>-depth+.001?[b.x-a.x,b.z-a.z]:[middle[1][0]-middle[0][0],middle[1][1]-middle[0][1]]
    const len=Math.hypot(dx,dz)
    p.u=dx/len;p.v=dz/len
    if(i){
      const prev=route[i-1],quad=[at(prev,-half),at(p,-half),at(p,half),at(prev,half)]
      const sector=region(prev,p,quad)
      sectors.push(sector)
      if(mode)cuts.push(sector)
    }
  }
  return route
}
const entry=sections(north,-1),inside=sections(middle,0),exit=sections(south,1)
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
function contains({l,r,t,d,quad},x,z,pad){
  if(x<l-pad||x>r+pad||z<t-pad||z>d+pad)return false
  for(let i=0;i<4;i++){
    const a=quad[i],b=quad[(i+1)%4]
    if(cross(a,b,[x,z])< -pad*dist(a,b))return false
  }
  return true
}
export function inTunnelCut(x,z,pad=0){
  return x>=-405-pad&&x<=-255+pad&&z>=355-pad&&z<=678+pad&&cuts.some(c=>contains(c,x,z,pad))
}
export function tunnelMinY(x,z){
  if(x< -405||x> -255||z<355||z>678)return .9
  return sectors.some(c=>contains(c,x,z,.62))?.85-depth:.9
}
export function tunnelMark(box){
  return (mat,c,x,y,z,w,h,d,q,...tail)=>{
    if(x+w*.5>-405&&x-w*.5< -255&&z+w*.5>355&&z-w*.5<678){
      const dx=1-2*q.y*q.y,dz=-2*q.w*q.y
      const n=Math.ceil(w/3)
      for(let i=0;i<=n;i++){
        const s=w*(i/n-.5)
        if(inTunnelCut(x+dx*s,z+dz*s,.18))return
      }
    }
    box(mat,c,x,y,z,w,h,d,q,...tail)
  }
}

// Subtract each convex road section from the ordinary grass, paving and
// asphalt triangles. No shader discard or camera-dependent terrain swap.
function subtract(poly,cut,out){
  const {l,r,t,d,quad}=cut
  if(poly.every(p=>p[0]<=l)||poly.every(p=>p[0]>=r)||poly.every(p=>p[1]<=t)||poly.every(p=>p[1]>=d)){
    out.push(poly);return
  }
  for(let i=0;i<4;i++){
    const a=quad[i],b=quad[(i+1)%4]
    if(poly.every(p=>cross(a,b,p)<=0)){out.push(poly);return}
  }
  for(let i=0;i<4&&poly.length>=3;i++){
    const a=quad[i],b=quad[(i+1)%4],front=[],back=[]
    let p=poly.at(-1),u=cross(a,b,p)
    for(const q of poly){
      const v=cross(a,b,q)
      if((u<0)!==(v<0)){
        const k=u/(u-v),hit=[mix(p[0],q[0],k),mix(p[1],q[1],k)]
        front.push(hit);back.push(hit)
      }
      ;(v<0?back:front).push(q)
      p=q;u=v
    }
    if(back.length>=3)out.push(back)
    poly=front
  }
}
export function cutTunnelGround(pos,uv,idx){
  const old=idx.slice();idx.length=0
  for(let i=0;i<old.length;i+=3){
    const a=old[i],b=old[i+1],c=old[i+2]
    const poly=[a,b,c].map(k=>[pos[3*k],pos[3*k+2]])
    if(poly.every(p=>p[0]<-405)||poly.every(p=>p[0]>-255)||poly.every(p=>p[1]<355)||poly.every(p=>p[1]>678)){
      idx.push(a,b,c);continue
    }
    let pieces=[poly]
    const masks=pos[3*a+1]===-.012?pavingCuts:pos[3*a+1]===.006?asphaltCuts:cuts
    for(const cut of masks){
      const next=[]
      for(const piece of pieces)subtract(piece,cut,next)
      pieces=next
    }
    for(const piece of pieces){
      if(piece===poly){idx.push(a,b,c);continue}
      const first=pos.length/3
      for(const [x,z] of piece){pos.push(x,pos[3*a+1],z);uv.push(x/6,z/6)}
      for(let n=2;n<piece.length;n++){
        if(Math.abs(cross(piece[0],piece[n-1],piece[n]))>.000001)idx.push(first,first+n-1,first+n)
      }
    }
  }
}
// A single cross section is shared between the render mesh and Rapier.
// The ramp elevations are inferred; OSM has no vertical measurements.
const profile=[[-half,.134],[-5.08,.134],[-5.0,0],[5.0,0],[5.08,.134],[half,.134]]
const route=[...entry.slice(0,-1),...inside,...exit.slice(1)]
const floor={pos:[],uv:[],tri:[],regions:[[],[],[]]}
let length=0
for(let j=0;j<route.length;j++){
  const p=route[j]
  if(j)length+=Math.hypot(p.x-route[j-1].x,p.z-route[j-1].z)
  p.distance=length
  for(let i=0;i<profile.length;i++){
    const [w,curb]=profile[i],[x,z]=at(p,w)
    const fade=p.mode<0?clamp(p.s/3):p.mode>0?clamp((exit.at(-1).s-p.s)/3):1
    floor.pos.push(x,p.h+curb*fade,z)
    floor.uv.push(w/6,length/6)
    if(j&&i){
      const a=(j-1)*profile.length+i-1,b=a+profile.length
      const face=[a,a+1,b,b,a+1,b+1]
      floor.tri.push(...face)
      floor.regions[Math.abs(i-3)===2?1:i===3?0:2].push(...face)
    }
  }
}
const portal=inside[0],last=inside.at(-1),coverY=-.68
entry.at(-1).distance=portal.distance
exit[0].distance=last.distance
const heading=-Math.atan2(portal.v,portal.u)
const span=last.s
const roofCenter=V((last.x+portal.x)/2,coverY/2,(last.z+portal.z)/2)
const local=(s,t)=>[portal.x+s*portal.u-t*portal.v,portal.z+s*portal.v+t*portal.u]

// The old map contains a pair of strips showing the tunnel's projection
// on the grass. Remove only the portions outside transverse street verges.
function crossing(id,verge){
  const idx=terrain.roadInfo.findIndex(o=>o.osm===id)
  const [w,line]=terrain.roads[idx]
  for(let j=1;j<line.length;j++){
    const a=line[j-1],b=line[j],length=dist(a,b)
    const start=cross(a,b,middle[0]),end=cross(a,b,middle[1])
    if(start*end>=0||cross(...middle,a)*cross(...middle,b)>0)continue
    const center=span*start/(start-end),radius=Math.abs(span*length/(start-end))*(w/2+verge)
    const slope=span*((b[0]-a[0])*portal.u+(b[1]-a[1])*portal.v)/(start-end)
    return [w=>center-radius+w*slope,w=>center+radius+w*slope]
  }
  return null
}
const stripCut=(a,b,w=5.14)=>region(null,null,[local(a(-w),-w),local(b(-w),-w),local(b(w),w),local(a(w),w)])
const pavingCuts=cuts.slice(),asphaltCuts=cuts.slice()
let start=()=>0
for(const [osm,verge] of [[1559129495,1.48],[1559129505,1.48],[1466651913,0],[1387837649,1.48]]){
  const interval=crossing(osm,verge)
  if(!interval)continue
  pavingCuts.push(stripCut(start,interval[0],6.8))
  start=interval[1]
}
pavingCuts.push(stripCut(start,()=>span,6.8))
asphaltCuts.push(stripCut(()=>0,()=>1.96),stripCut(()=>span-1.96,()=>span))

export function tunnelPhysics(world,R,exterior){
  const solid=(x,y,z,w,h,d,yaw=0)=>world.createCollider(
    R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setRotation(Q(0,yaw)).setFriction(.86))
  // Keep box colliders outside the interchange. The local patch covers the
  // middle ring road above the bore, leaving only the ramps open.
  const x0=-421,x1=-238,z0=338,z1=691,S=1550
  const outer=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]
  if(exterior)exterior(world,R,outer)
  else{
    solid((x0-S)/2,-.5,0,S+x0,1,2*S)
    solid((x1+S)/2,-.5,0,S-x1,1,2*S)
    solid((x0+x1)/2,-.5,(z0-S)/2,x1-x0,1,z0+S)
    solid((x0+x1)/2,-.5,(z1+S)/2,x1-x0,1,S-z1)
  }
  const cut=rows=>[...rows.map(p=>at(p,half)),...rows.map(p=>at(p,-half)).reverse()]
  const loops=[outer,cut(entry),cut(exit)].map(r=>r.map(([x,z])=>new T.Vector2(x,z)))
  const triangles=T.ShapeUtils.triangulateShape(loops[0],loops.slice(1))
  const faces=triangles.flatMap(([a,b,c])=>[a,c,b])
  const patch=loops.flat().flatMap(p=>[p.x,0,p.y])
  const sheet=(pos,tri)=>{
    const shape=R.ColliderDesc.trimesh(new Float32Array(pos),new Uint32Array(tri),R.TriMeshFlags?.FIX_INTERNAL_EDGES)
    world.createCollider(shape.setFriction(.86))
  }
  sheet(patch,faces)
  sheet(floor.pos,floor.tri)
  solid(roofCenter.x,roofCenter.y-.035,roofCenter.z,span,-coverY-.07,half*2,heading)
}

function finishes(m,label){
  const ceramic=paint(768,768,(g,w,h)=>{
    g.fillStyle='#ebeae0';g.fillRect(0,0,w,h)
    g.fillStyle='#194e43';g.fillRect(0,576,w,48)
    g.fillStyle='#c4a663';g.fillRect(0,566,w,5)
    g.fillStyle='#3e4b50';g.fillRect(0,705,w,63)
    for(let i=0;i<16;i++)for(let j=0;j<32;j++){
      const x=i*48,y=j*24
      g.fillStyle='rgba(98,83,54,'+((i*37+j*97)%7)*.012+')'
      g.fillRect(x,y,48,24)
      g.lineWidth=1.6;g.strokeStyle='#252c3038';g.strokeRect(x,y,48,24)
      g.strokeStyle='#ffffff4b';g.strokeRect(x+1,y+1,46,22)
    }
    const shade=g.createLinearGradient(0,0,0,h)
    shade.addColorStop(0,'#42382326');shade.addColorStop(.7,'#34362900');shade.addColorStop(1,'#1e271e7c')
    g.fillStyle=shade;g.fillRect(0,0,w,h)
    weather(g,w,h,19300)
  })
  ceramic.wrapS=T.RepeatWrapping
  m.tunnelTile=new T.MeshStandardMaterial({map:ceramic,emissiveMap:ceramic,emissive:0xb2c9d4,emissiveIntensity:.14,roughness:.46,side:T.DoubleSide})
  m.tunnelLED=new T.MeshBasicMaterial({color:0xe6faff,toneMapped:false})
  m.tunnelFlow=new T.MeshBasicMaterial({map:paint(128,128,(g,w,h)=>{
    g.fillStyle='#112428';g.fillRect(0,0,w,h)
    g.fillStyle='#54ffb1';g.beginPath();g.moveTo(19,54);g.lineTo(52,86)
    g.lineTo(52,18);g.lineTo(76,18);g.lineTo(76,86);g.lineTo(109,54)
    g.lineTo(109,80);g.lineTo(64,120);g.lineTo(19,80);g.fill()
  }),toneMapped:false})
  m.tunnelGrate=new T.MeshStandardMaterial({map:paint(128,64,(g,w,h)=>{
    g.fillStyle='#727872';g.fillRect(0,0,w,h)
    for(let x=6;x<w-4;x+=10){
      g.fillStyle='#191e20';g.fillRect(x,8,6,49)
      g.fillStyle='#a7afad';g.fillRect(x,8,1,49)
    }
    g.fillStyle='#64696c';g.fillRect(0,29,w,5)
  }),metalness:.49,roughness:.48})
  m.tunnelSouth=label('学生生活区  ↑')
  m.tunnelNorth=label('教学区  ↑')
  m.tunnelArrow=new T.MeshLambertMaterial({map:paint(384,192,g=>{
    g.fillStyle='#f4f0e2'
    g.beginPath();g.moveTo(0,74);g.lineTo(231,74);g.lineTo(197,3);g.lineTo(384,96)
    g.lineTo(197,189);g.lineTo(231,118);g.lineTo(0,118);g.fill()
    g.globalCompositeOperation='destination-out'
    weather(g,384,192,5100)
  }),alphaTest:.35})
  const light=paint(128,128,g=>{
    const r=g.createRadialGradient(64,64,0,64,64,64)
    r.addColorStop(0,'#d4eeff85');r.addColorStop(.55,'#bdeaff2c');r.addColorStop(1,'#bdeaff00')
    g.fillStyle=r;g.fillRect(0,0,128,128)
  })
  m.tunnelGlow=new T.MeshBasicMaterial({map:light,transparent:true,opacity:.3,depthWrite:false,blending:T.AdditiveBlending})
}

function wallSurface(scene,m,side){
  const pos=[],uv=[],idx=[]
  for(const [i,p]of route.entries()){
    const [x,z]=at(p,side*(half-.203))
    pos.push(x,p.h,z,x,p.mode?.018:-.13,z)
    uv.push(p.distance/5.82,0,p.distance/5.82,(.018-p.h)/5.82)
    if(i)idx.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  const mesh=new T.Mesh(g,m.tunnelTile)
  mesh.receiveShadow=true
  scene.add(mesh)
}

function fittings(m,box){
  const steel=0x465961,cream=0xddd8ca,green=0x155145
  const beam=(mat,c,s,w,y,L,H,D,turn=0,shape='box')=>{
    const [x,z]=local(s,w)
    box(mat,c,x,y,z,L,H,D,Q(0,heading+turn),shape)
  }
  for(const end of [-1,1]){
    const s=end<0?0:span
    beam('cast',cream,s,0,-.02,.81,1.236,16.42)
    beam('metal',green,s,0,.43,.852,.11,16.51)
    beam('metal',steel,s,0,-.54,.88,.097,16.48)
    beam(end<0?'tunnelSouth':'tunnelNorth',0xffffff,s+end*.419,0,-.058,4.84,.776,1,end*pi/2,'plane')
    beam('iron',steel,s,0,.64,.146,.094,16.43)
    beam('iron',steel,s,0,.96,.14,.106,16.43)
    for(let i=-5;i<=5;i++)beam('iron',steel,s,i*1.6,.713,.142,.58,.092)
    for(const side of [-1,1]){
      beam('cast',cream,s,side*7.58,-2.38,1.22,4.92,.54)
      beam('metal',green,s+end*.648,side*7.54,-2.36,.079,4.35,.59)
      beam('hazard',0xfce387,s+end*.696,side*7.54,-3.61,.55,1.64,1,end*pi/2,'plane')
      beam('metal',steel,s+end*.435,side*5.57,-.019,.12,.24,2.35)
    }
    beam('metal',0x20262a,s+end*.07,-end*2.53,-.917,.31,.599,.649)
    beam('tunnelFlow',0xffffff,s+end*.24,-end*2.53,-.917,.499,.499,1,end*pi/2,'plane')
    const [x,z]=local(s+end*.73,0)
    box('tunnelGrate',0xffffff,x,-depth+.013,z,9.88,.35,1,Q(0,heading+pi/2).multiply(Q(-pi/2)),'plane')
  }
  // Service trays, expansion joints and paired LED strips under the span.
  for(const t of [-6.34,-.135,.135,6.34])beam('iron',steel,span/2,t,coverY-.099,span,.168,.12)
  for(let j=0;j<12;j++){
    const s=(j+.5)*span/12
    beam('cast',0x87897d,s-2.9,0,coverY-.067,.156,.13,15.21)
    for(const side of [-1,1]){
      const t=side*4.024
      beam('metal',steel,s,t,coverY-.107,2.81,.158,.36)
      beam('tunnelLED',0xffffff,s,t,coverY-.197,2.73,.051,.294)
      const [x,z]=local(s,t)
      box('tunnelGlow',0xffffff,x,-depth+.029,z,7.92,6.76,1,Q(0,heading).multiply(Q(-pi/2)),'plane')
      beam('metal',steel,s-2.9,side*7.688,-2.725,.091,4.22,.088)
      beam('tunnelGlow',0xffffff,s,side*7.637,-2.32,7.12,4.75,1,side>0?pi:0,'plane')
      if(j%3===1){
        beam('metal',0x953c32,s,side*7.604,-3.67,.72,1.06,.223)
        beam('solid',0xded2ae,s,side*7.48,-3.55,.46,.12,.036)
      }
    }
  }
}

export function tunnels(scene,m,box,block,label){
  finishes(m,label)
  for(const side of [-1,1])wallSurface(scene,m,side)
  fittings(m,box)
  const tiles=paint(512,512,(g,w,h)=>{
    g.fillStyle='#d4cdbb';g.fillRect(0,0,w,h)
    for(let x=0;x<w;x+=64)for(let y=0;y<h;y+=64){
      g.strokeStyle='#968f7e';g.strokeRect(x,y,64,64)
      g.strokeStyle='#ebe6d6';g.strokeRect(x+1,y+1,62,62)
    }
    weather(g,w,h,11000)
  })
  tiles.wrapS=tiles.wrapT=T.RepeatWrapping
  const paving=new T.MeshStandardMaterial({map:tiles,roughness:.79})
  const curb=new T.MeshLambertMaterial({color:0x827f73})
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(floor.pos,3))
  mesh.setAttribute('uv',new T.Float32BufferAttribute(floor.uv,2))
  const ix=[]
  floor.regions.forEach((group,i)=>{mesh.addGroup(ix.length,group.length,i);ix.push(...group)})
  mesh.setIndex(ix);mesh.computeVertexNormals()
  const surface=new T.Mesh(mesh,[m.road,paving,curb])
  surface.receiveShadow=true;scene.add(surface)
  // Narrow the carriageway back to the surface street at both ends.
  // On the south end the two school roads split immediately after the ramp.
  const taper=(p,d,low,high)=>{
    const g=new T.BufferGeometry(),uv=[],pos=[]
    for(const [s,t] of [[0,-5],[0,5],[d,low],[d,high]]){
      const x=p.x+p.u*s-p.v*t,z=p.z+p.v*s+p.u*t
      pos.push(x,.012,z);uv.push(x/6,z/6)
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(d>0?[0,1,2,2,1,3]:[1,0,2,1,2,3])
    g.computeVertexNormals()
    const join=new T.Mesh(g,m.road)
    join.receiveShadow=true
    scene.add(join)
  }
  taper(entry[0],-10,-2.78,2.78)
  taper(exit.at(-1),5.4,-4.2,3.4)
  box('cast',0xb8b7a9,roofCenter.x,roofCenter.y-.043,roofCenter.z,span,-coverY-.085,half*2+.46,Q(0,heading))
  let arrow=14,streetLight=6
  for(const {a,b}of sectors){
    const station=(a.distance+b.distance)/2
    const mark=station>=arrow,post=station>=streetLight&&a.mode
    for(const side of [-1,1]){
      const [x,z]=at(a,side*half),[X,Z]=at(b,side*half)
      const l=Math.hypot(X-x,Z-z),yaw=-Math.atan2(Z-z,X-x)
      const base=Math.min(a.h,b.h)-.15,top=a.mode?.69:-.115
      box('cast',0xc6c3b5,(x+X)/2,(base+top)/2,(z+Z)/2,l+.045,top-base,.34,Q(0,yaw))
      block((x+X)/2,(base+top)/2,(z+Z)/2,l+.08,top-base,.34,yaw,'tunnel')
      if(a.mode){
        box('cast',0xd7d1bb,(x+X)/2,.684,(z+Z)/2,l+.082,.133,.48,Q(0,yaw))
        box('metal',0x3f5d51,(x+X)/2,1.128,(z+Z)/2,l+.044,.073,.096,Q(0,yaw))
        const n=Math.ceil(l/2.76)
        for(let i=0;i<n;i++)box('metal',0x3f5d51,mix(x,X,i/n),.91,mix(z,Z,i/n),.079,.477,.079,Q(0,yaw))
        if(post){
          const sx=(x+X)/2,sz=(z+Z)/2
          box('metal',0x3f5d51,sx,2.367,sz,.132,4.74,.132,Q(),'cylinder')
          box('metal',0x3f5d51,sx,4.652,sz,.71,.125,.71)
          box('tunnelLED',0xffffdb,sx,4.407,sz,.46,.34,.46)
        }
      }
      const stripe=(offset,width,height,tint)=>{
        const [x,z]=at(a,side*offset),[X,Z]=at(b,side*offset)
        const angle=-Math.atan2(Z-z,X-x),d=Math.hypot(X-x,Z-z)
        const tilt=Q(0,angle,Math.atan2(b.h-a.h,d))
        const y=(a.h+b.h)/2
        box('solid',tint,(x+X)/2,y+height,(z+Z)/2,Math.hypot(d,b.h-a.h)+.011,.014,width,tilt)
      }
      stripe(.134,.116,.017,0xd4a74e)
      stripe(4.542,.113,.016,0xedeadd)
      const [gx,gz]=at(a,side*4.81),[GX,GZ]=at(b,side*4.81)
      const slope=Q(0,-Math.atan2(GZ-gz,GX-gx),Math.atan2(b.h-a.h,Math.hypot(GX-gx,GZ-gz)))
      const y=(a.h+b.h)/2
      box('tunnelGrate',0xd3c9b1,(gx+GX)/2,y+.019,(gz+GZ)/2,.944,.245,1,slope.clone().multiply(Q(-pi/2)),'plane')
      if(mark){
        const [u,v]=at(a,2.5*side),[U,V]=at(b,2.5*side)
        box('tunnelArrow',0xf7f3ec,(u+U)/2,y+.036,(v+V)/2,3.085,1.31,1,slope.multiply(Q(0,side>0?0:pi)).multiply(Q(-pi/2)),'plane')
      }
    }
    if(mark)arrow=station+25
    if(post)streetLight=station+20
  }
}
