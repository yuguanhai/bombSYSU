import {bedHeight} from './site-layout.js'
import {hillHeight,reliefPhysics} from './relief.js'
import * as T from 'three'
import {paint,weather,Q,seeded,clamp} from './graphics.js'
import {teachingLevel as top,northCourtLevel as court} from './elevations.js'

// Cross sections in metres. The hall, teaching wings and chemistry complex
// share a bench with the administration wings. The west margin follows
// the river, with three lowered crossings outside of the building plots.
const axes=[-71.94,54.055]
const samples=[[-49,5.8],[-42,5.8],[-35,5.8],[-24,5.8],[-19.5,5.8],[-13,5.8],[0,5.8],[10,5.8],[16,5.8],[30,5.8],[36,5.4],[46,3.94],[56,2.35],[65,.89],[70,.24],[73,0]]
const east=[
 [-318,335],[-220,335],[-208.65,329.9],[-195.06,322.4],[-181,315],
 [-165,307],[-140,295],[-112.15,283.5],[-90,275.8],[-78.72,271.8],
 [-64.56,267.7],[-41.71,261.5],[-25.35,257.3],[-3.29,252.7],[19.21,249],
 [34,247.3],[50.13,245.3],[77.11,243],[85,242.7]]
// z, foot and crest of the river edge, and the end of the approach.
// Leave the small waterside island and the three bridge decks at datum.
// Long runs across the bank let a bike descend without a step at a bridge.
const west=[
  [-318,-75,-73,-65],[-300,-76.5,-75,-65],[-290,-79.85,-78,-65.5],
  [-282,-86.2,-84.5,-66],[-278,-90.54,-89,-66.5],[-275,-96.2,-94.6,-67],
  [-273,-98.5,-94.1,-67],[-271,-101.2,-94.1,-68],[-267,-107.36,-97.4,-69],
  [-263,-113.55,-99,-71],[-260,-118.1,-115,-72],[-257,-123.14,-120.8,-73],
  [-253,-128.34,-125.6,-74],[-250,-132.4,-129.2,-76],
  [-243,-139.1,-135,-82],[-232,-139,-135.6,-90],[-223,-138.5,-136.6,-96],[-221.62,-138.45,-137,-97],
  [-219.1,-140.56,-139.8,-100],[-217.82,-141.4,-140.52,-100],
  [-207.7,-141.45,-140.54,-98],[-205.95,-140.75,-139.94,-98],
  [-203.2,-138.25,-136.42,-101],[-202,-138.62,-136.5,-102],
  [-198,-139.9,-138,-104],[-193,-141.53,-139.6,-105.4],
  [-185,-141.62,-139.6,-105.4],[-180,-139.25,-137,-104],
  [-176.2,-137.93,-135.8,-103],[-175,-137.3,-135.3,-103],[-173.25,-140.2,-138,-102],
  [-171.37,-141.49,-140.63,-102],[-160.6,-141.47,-140.55,-102],
  [-159,-140.14,-139,-102],[-157,-135.6,-133.9,-100],[-155,-135.5,-133.5,-99],
  [-143,-138.72,-136,-97],[-140,-136.17,-134.64,-95],
  [-132,-128.39,-126.92,-90],[-125,-121.93,-119.6,-87],[-121,-117.65,-115,-86],
  [-117,-113.2,-110.32,-86],[-110,-105.47,-102.1,-84],
  [-102,-96.32,-93.4,-83],[-98,-93.39,-90,-82],[-84,-90.35,-86,-80],
  [-67,-86.25,-82,-78.7],[-60,-86.02,-81.19,-77.45],
  [-56,-85.99,-81.25,-77.31],[-49,-85.83,-81.25,-77.31],
  [-30,-85.2,-81.25,-77.31],[-21,-85.23,-81.25,-77.31],
  [-18,-88,-82,-77.31],[-8,-93,-84,-77.31],[33,-93,-84,-77.31],[85,-90,-84,-77.31]
]
const cross=west.map(([z])=>z)
const column=i=>west.map(v=>[v[0],v[i]])
const toeLine=column(1),lipLine=column(2),shelfLine=column(3)
const mix=(a,b,t)=>a+(b-a)*clamp(t)
function between(a,v){
  for(let i=1;i<a.length;i++)if(v<=a[i][0])return mix(a[i-1][1],a[i][1],(v-a[i-1][0])/(a[i][0]-a[i-1][0]))
  return a.at(-1)[1]
}
const zs=[...new Set([-318,-313,-307,-296,-287,-280,-271,-266,-260,-257,-253,-245,-236,-227,
  -210,-199,-189,-121,-105,-94,-76,-60,-53,-39,-32,-26,23.6,32,44,60,80,
  ...cross,...east.map(p=>p[0]),...samples.map(p=>p[0])])].sort((a,b)=>a-b)
const minX=-149,maxX=345
export const nearGrade=(x,z,r=0)=>x>minX-r&&x<maxX+r&&z>zs[0]-r&&z<zs.at(-1)+r
function section(z){
  const x=[],y=[]
  function pt(a,b){x.push(a);y.push(b)}
  const foot=between(toeLine,z),crest=between(lipLine,z),shelf=between(shelfLine,z)
  const north=a=>{
    const toe=-313+Math.max(0,a-95)*.18+Math.max(0,a-170)*.342
    const length=a<=170?-271-toe:mix(30,18,(a-170)/130)
    const d=clamp((z-toe)/length)
    return top*(d<.12?d*d/.2112:d>.88?1-(1-d)**2/.2112:(d-.06)/.88)
  }
  const cap=north(0),lane=Math.min(cap,z<=-53?mix(top,5.8,(z+60)/7):between(samples,z))
  const inside=z<=-53?lane:z<=-19.5?Math.min(lane,mix(5.8,court,(z+53)/14)):0
  // Above the library the two former side embankments meet across the
  // full width of the court. Only the building footprint itself is open.
  const shoulder=lane*clamp((72-z)/8)
  const bridge=clamp((Math.abs(z+189)-3.8)/8.8)
  const bend=clamp((z+273)/10)
  const pond=mix(.53,1,clamp((Math.abs(z+53)-5)/20))
  const lip=lane*Math.min(bridge,bend,pond)
  pt(minX,0);pt(foot,0);pt(crest,lip);pt(shelf,lane);pt(-60,lane);pt(-54.08,shoulder)
  pt(-29,inside);pt(12,inside);pt(36.195,shoulder);pt(43,lane);pt(60.455,lane)
  const edge=between(east,z)
  const slope=z<=32?1:between([[32,1],[36,.96],[46,.75],[56,.5],[65,.276],[73,.093],[80,.019],[85,0]],z)
  for(const a of [90,150,170,200,225,...[.25,.5,.75,1].map(t=>mix(225,edge,t))])pt(a,north(a)*slope)
  // Keep the boundary fence at the level of the inner lane, with the
  // highway below it. No part of the field intrudes onto the next parcel.
  pt(edge+6.4,0);pt(maxX,0)
  return {x,y,z}
}
const rows=zs.map(section)
const points=[],faces=[],soil=[],revetment=[]
for(const {x,y,z} of rows)for(let i=0;i<x.length;i++)points.push(x[i],y[i],z)
const width=rows[0].x.length
const libraryLeft=rows[0].x.indexOf(-54.08),libraryRight=rows[0].x.indexOf(36.195)
const insideLibrary=(j,i)=>zs[j]>=-19.5&&i>=libraryLeft&&i<libraryRight
for(let j=0;j<rows.length-1;j++)for(let i=0;i<width-1;i++){
  const a=j*width+i,b=a+1,c=b+width,d=a+width
  if(insideLibrary(j,i)||[a,b,c,d].every(k=>!points[3*k+1]))continue
  faces.push(a,c,b,a,d,c)
  const bank=i===1&&zs[j]>=-257&&zs[j+1]<=-67
  const bed=bank?revetment:soil
  bed.push(a,c,b,a,d,c)
}
// Close the below-grade library walls. A damaged facade must never expose
// a hollow embankment or let debris slide under the courtyard.
const sides=[]
function retaining(a,b){
  const i=points.length/3
  points.push(points[a*3],-.075,points[a*3+2],points[b*3],-.075,points[b*3+2])
  sides.push(a,i,b,b,i,i+1)
  faces.push(a,i,b,b,i,i+1)
}
const first=zs.indexOf(-19.5)
for(let i=libraryLeft;i<libraryRight;i++)retaining(first*width+i,first*width+i+1)
for(let j=first;j<rows.length-1;j++)for(const k of [libraryLeft,libraryRight])retaining(j*width+k,(j+1)*width+k)
const vertices=new Float32Array(points),triangles=new Uint32Array(faces)
export function terracePhysics(world,R){
  reliefPhysics(world,R)
  return world.createCollider(R.ColliderDesc.trimesh(vertices,triangles,R.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(.86))
}
// Evaluate the very same triangles used for contact and shadows, including
// skewed cells along the eastern road. The diagonal runs from NW to SE.
function strip(z){
  let lo=0,hi=zs.length-1
  while(hi-lo>1){const j=(lo+hi)>>1;if(z<=zs[j])hi=j;else lo=j}
  return lo
}
export function bankLevel(x,z){
  if(!nearGrade(x,z))return z>704?bedHeight(x,z):hillHeight(x,z)
  const j=strip(z),a=rows[j],b=rows[j+1],t=(z-a.z)/(b.z-a.z)
  let i=0,k=width-1
  while(k-i>1){
    const c=(i+k)>>1
    if(x<a.x[c]+(b.x[c]-a.x[c])*t)k=c;else i=c
  }
  if(insideLibrary(j,i))return 0
  const dx=x-(a.x[i]+(b.x[k]-a.x[i])*t)
  const u=dx<0?(b.y[k]-b.y[i])/(b.x[k]-b.x[i]):(a.y[k]-a.y[i])/(a.x[k]-a.x[i])
  const y=a.y[i]+(b.y[k]-a.y[i])*t+u*dx
  return y<1e-8?0:y
}

// Clip only near the raised plots. Precompute edges for each coplanar run,
// avoiding extra triangles over the contiguous, level campus lawns.
const sections=[]
for(let j=0;j<rows.length-1;j++){
  const a=rows[j],b=rows[j+1],parts=[]
  const line=(i,k=i)=>{
    const m=(b.x[k]-a.x[i])/(b.z-a.z)
    return [1,-m,m*a.z-a.x[i]]
  }
  for(let i=0;i<width-1;){
    let k=i+1
    const hole=insideLibrary(j,i)
    const level=hole||a.y[i]===a.y[k]&&b.y[i]===b.y[k]
    if(hole)k=libraryRight
    else if(level)while(k<width-1&&!insideLibrary(j,k)&&a.y[k+1]===a.y[i]&&b.y[k+1]===b.y[i])k++
    const left=line(i),right=line(k),diag=line(i,k)
    const plane=(l,r,slope)=>({
      l,r,lo:Math.min(a.x[i],b.x[i]),hi:Math.max(a.x[k],b.x[k]),
      y:hole?0:a.y[i],x0:a.x[i],z0:a.z,slope,
      tilt:hole?0:(b.y[k]-a.y[i]-(b.x[k]-a.x[i])*slope)/(b.z-a.z)
    })
    if(level)parts.push(plane(left,right,0))
    else parts.push(plane(left,diag,(b.y[k]-b.y[i])/(b.x[k]-b.x[i])),plane(diag,right,(a.y[k]-a.y[i])/(a.x[k]-a.x[i])))
    i=k
  }
  sections.push(parts)
}
function clip(poly,[nx,nz,c],sign=1){
  if(!poly.length)return poly
  const next=[]
  let p=poly.at(-1),v=sign*(nx*p[0]+nz*p[1]+c)
  for(const q of poly){
    const w=sign*(nx*q[0]+nz*q[1]+c)
    if((v<0)!==(w<0)){
      const t=v/(v-w)
      next.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])
    }
    if(w>=0)next.push(q)
    p=q;v=w
  }
  return next
}
export function followGrade(pos,uv,idx){
  const source=idx.slice()
  idx.length=0
  for(let i=0;i<source.length;i+=3){
    const a=source[i],b=source[i+1],c=source[i+2],y=pos[a*3+1]
    const lo=Math.min(pos[a*3],pos[b*3],pos[c*3]),hi=Math.max(pos[a*3],pos[b*3],pos[c*3])
    const u=Math.min(pos[a*3+2],pos[b*3+2],pos[c*3+2]),v=Math.max(pos[a*3+2],pos[b*3+2],pos[c*3+2])
    if(hi<=minX||lo>=maxX||v<=zs[0]||u>=zs.at(-1)){idx.push(a,b,c);continue}
    const emit=(poly,s)=>{
      if(poly.length<3)return
      const k=pos.length/3
      for(const [x,z] of poly){
        const h=s?s.y+(x-s.x0)*s.slope+(z-s.z0)*s.tilt:0
        pos.push(x,y+h,z);uv.push(x/6,z/6)
      }
      for(let f=2;f<poly.length;f++){
        const p=poly[0],q=poly[f-1],r=poly[f]
        if(Math.abs((p[0]-q[0])*(p[1]-r[1])-(p[0]-r[0])*(p[1]-q[1]))>1e-9)idx.push(k,k+f-1,k+f)
      }
    }
    let poly=[a,b,c].map(k=>[pos[k*3],pos[k*3+2]])
    for(const e of [[1,0,-minX],[-1,0,maxX],[0,1,-zs[0]],[0,-1,zs.at(-1)]]){
      if(poly.some(p=>p[0]*e[0]+p[1]*e[1]+e[2]<0)){emit(clip(poly,e,-1));poly=clip(poly,e)}
    }
    for(let j=strip(u);j<sections.length&&zs[j]<v;j++){
      const band=clip(clip(poly,[0,1,-zs[j]]),[0,-1,zs[j+1]])
      if(band.length<3)continue
      for(const s of sections[j])if(s.hi>lo&&s.lo<hi)emit(clip(clip(band,s.l),s.r,-1),s)
    }
  }
}
function paving(){
  const R=seeded(181)
  const map=paint(768,768,(g,w,h)=>{
    g.fillStyle='#686763';g.fillRect(0,0,w,h)
    for(let i=0;i<12;i++)for(let j=-1;j<6;j++){
      const x=i*64,y=(j+.5*(i%2))*128
      const tint=Math.round(R(0,16))
      g.fillStyle='rgb('+(156+tint)+','+(146+tint)+','+(128+tint)+')';g.fillRect(x,y,62,126)
      g.fillStyle='#ebe8d87d';g.fillRect(x,y,1,126);g.fillRect(x,y,62,1)
    }
    weather(g,w,h,46500)
  })
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
  return new T.MeshStandardMaterial({map,roughness:.92})
}
export function terraces(scene,grass,m,box,label){
  const grid=points.slice(),layers=[soil,[],sides.slice(),[],[],revetment]
  const X=(side,d)=>axes[side]+(side?-d:d)
  const tile=(l,r,start,end,layer)=>{
    const a=Math.min(l,r),b=Math.max(l,r)
    const pos=[a,0,start,b,0,start,b,0,end,a,0,end],uv=[],tri=[0,2,1,0,3,2]
    followGrade(pos,uv,tri)
    const k=grid.length/3
    for(const p of pos)grid.push(p)
    for(const i of tri)layers[layer].push(k+i)
  }
  for(let side=0;side<2;side++){
    const band=(a,b,layer,z=-49,end=73)=>tile(X(side,a),X(side,b),z,end,layer)
    band(-2.76,2.76,1)
    for(const s of [-1,1]){
      band(2.76*s,3*s,2);band(3*s,5*s,3)
    }
    band(5,17.86,3,16,30)
  }
  // Keep an accessible apron between the side doors and the through roads.
  for(const [x0,x1,z0,z1,across] of [[-72.66,-62.68,-141.39,-137.17,true],[-99.98,-95.76,-258.36,-252.77,false]]){
    for(const [a,b,k] of [[0,.18,4],[.18,4.04,3],[4.04,4.22,4]]){
      if(across)tile(x0,x1,z0+a,z0+b,k)
      else tile(x0+a,x0+b,z0,z1,k)
    }
  }
  // Broad stone forecourt from the north doors to the pedestrian crossing.
  // The darker stone borders are part of this surface, not floating decals.
  const borders=[-54.08,-29.3,-28.8,-24.2,-23.92,6.58,6.86,11.5,12,36.195]
  for(let k=1;k<borders.length;k++){
    const l=borders[k-1],r=borders[k]
    const spans=[-49.94,-49.38,-39.3,-38.96,-34.1,-33.79,-24,-23.7,-19.5]
    for(let j=1;j<spans.length;j++)
      tile(l,r,spans[j-1],spans[j],k%2===0||j%2?4:3)
  }
  const walk=paving(),stone=walk.clone(),inlay=walk.clone()
  stone.color.set(0xb1b2b0);inlay.color.set(0x929994)
  const edge=m.cast.clone();edge.side=T.DoubleSide;edge.color.set(0xbdb8ab)
  const bank=stone.clone();bank.color.set(0x958c80);bank.side=T.DoubleSide
  for(const [li,mat] of [grass,stone,edge,walk,inlay,bank].entries()){
    const g=new T.BufferGeometry(),pos=[],uv=[],indices=[],remap=new Map()
    for(const k of layers[li]){
      if(!remap.has(k)){
        const x=grid[k*3],y=grid[k*3+1],z=grid[k*3+2]
        remap.set(k,pos.length/3)
        pos.push(x,y+(li===0?-.033:li===2?.033:.021),z)
        if(li===5)uv.push(z/6,y/3.5)
        else uv.push(x/(li===0?6:3.9),(z+y*.45)/(li===0?6:3.9))
      }
      indices.push(remap.get(k))
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(indices);g.computeVertexNormals()
    const mesh=new T.Mesh(g,mat)
    mesh.name=['Upper lawns','Library ramps','Retaining stone','Court paving','Court inlay','West bank masonry'][li]
    mesh.receiveShadow=true;mesh.castShadow=li===2;scene.add(mesh)
  }
  const seam=0x928878,pale=0xd0c9b9,dark=0x354746
  for(let side=0;side<2;side++){
    const Xd=d=>X(side,d)
    for(let i=1;i<samples.length;i++){
      const [a,ya]=samples[i-1],[b,yb]=samples[i],z=(a+b)/2,y=(ya+yb)/2
      const len=Math.hypot(b-a,yb-ya),r=Q(-Math.atan2(yb-ya,b-a))
      for(const s of [-1,1]){
        box('cast',pale,Xd(2.88*s),y+.042,z,.233,.095,len+.016,r)
        box('cast',seam,Xd(4.98*s),y+.072,z,.19,.172,len+.016,r)
        box('solid',0x6b6a61,Xd(2.72*s),y+.03,z,.115,.014,len,r)
        if(i>1&&i<samples.length-1){
          const x=Xd(s*4.85)
          if(s<0){
            for(const h of [.56,1.05])box('metal',dark,x,y+h,z,.071,.062,len+.03,r)
            const count=Math.ceil(len/2.5)
            for(let k=0;k<count;k++){
              const t=k/count
              box('metal',dark,x,ya+(yb-ya)*t+.55,a+(b-a)*t,.078,1.04,.078)
              box('cast',pale,x,ya+(yb-ya)*t+.153,a+(b-a)*t,.19,.306,.19)
            }
          }
        }
      }
    }
    const name=side?'东侧门':'西侧门'
    m['slopeSign'+side]=label('图书馆  ·  '+name)
    for(const [z,yaw] of [[-38,Math.PI],[63,0]]){
      const x=Xd(4.7),y=bankLevel(x,z)
      box('metal',dark,x,y+1.51,z,.11,3.02,.11)
      box('metal',dark,x,y+2.74,z,3.12,.68,.12)
      for(const a of [yaw,yaw+Math.PI])box('slopeSign'+side,0xffffff,x,y+2.74,z+Math.cos(a)*.067,3.04,.596,1,Q(0,a),'plane')
    }
    for(const z of [15.5,30.5])for(let j=0;j<5;j++){
      const x=Xd(7.52+2.04*j)
      box('cast',pale,x,5.89,z,.48,.27,.48,Q(),'cylinder')
      box('iron',dark,x,6.28,z,.119,.88,.119,Q(),'cylinder')
      box('solid',0xe8ce7c,x,6.566,z,.135,.138,.135,Q(),'cylinder')
    }
  }
  return terracePhysics
}
