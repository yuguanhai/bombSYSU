import {works,worksGround} from './works.js'
import {relief} from './relief.js'
import {inWorks} from './site-layout.js'
import {Excavation} from './craters.js'
import {poolFloor} from './aquatics.js'
import {pharmacyGround} from './pharmacy-entry.js'
import {approaches} from './approaches.js'
import {interiors} from './rooms.js'
import {worldProps} from './scenery.js'
import {terraces,bankLevel,followGrade,nearGrade} from './terraces.js'
import {perimeter,insideCampus} from './perimeter.js'
import {lawn,riverPhysics} from './river.js'
import {rideSurface} from './scooter-water.js'
import {tunnelPhysics,tunnelMinY,tunnels,tunnelMark,inTunnelCut,cutTunnelGround} from './tunnels.js'
import {campusLife} from './campus-life.js'
import {sites} from './campus-life-sites.js'
import {gardens,roadsideTrees,lawngrass} from './gardens.js'
import {campusOverpass,lanePaint} from './alignment.js'
import landscape from '../assets/landscape.json'
import {facadeMaterials} from './campus.js'
import {skyline} from './skyline.js'
import * as T from 'three'
import {V,Q,seeded,Batch,paint,weather} from './graphics.js'
import {terrain,buildings} from './levels.js'
const pi=Math.PI
export function site(scene,m){
  const R=seeded(7281),solid=[],batch=new Batch(scene,m)
  const cuts=solid.excavation=new Excavation(scene,m)
  solid.edge=1105
  solid.canAttack=insideCampus
  solid.spawnY=(x,z)=>.9+bankLevel(x,z)-cuts.depth(x,z)
  const box=(mat,c,x,y,z,w,h,d,q=Q(),shape='box')=>{
    // Only mask the static finish. Debris sharing the same concrete or
    // asphalt material must stay visible when it lands inside the crater.
    if((h<.21||shape==='plane')&&Math.max(w,d)>1&&Math.abs(y-bankLevel(x,z))<.18&&m[mat]?.isMaterial&&!cuts.installed.has(m[mat])){
      const key='surface_'+mat
      if(!m[key]){
        m[key]=m[mat].clone();m[key].onBeforeCompile=m[mat].onBeforeCompile
        cuts.coat(m[key])
      }
      mat=key
    }
    return batch.add(null,mat,c,V(w,h,d),V(x,y,z),q,shape)
  }
  const block=(x,y,z,w,h,d,yaw=0,kind='')=>solid.push({x,y,z,w,h,d,yaw,kind})
  function label(text,arch=false){
    return new T.MeshStandardMaterial({map:paint(768,144,(g,w,h)=>{
      g.fillStyle=arch?'#e5d4af':'#194138';g.fillRect(0,0,w,h)
      g.strokeStyle='#d6b877';g.strokeRect(6,6,w-12,h-12)
      g.fillStyle=arch?'#792813':'#fae3ab';g.textAlign='center'
      g.font='bold '+Math.min(97,697/text.length)+'px Microsoft YaHei'
      g.fillText(text,w/2,106,711);weather(g,w,h,3100)
    })})
  }
  m.lakesideDining=label('行政楼餐厅')
  m.archText=label('學大山中立國',true)
  m.seal=new T.MeshStandardMaterial({map:paint(256,256,(g,w,h)=>{
    g.fillStyle='#e4dfc3';g.beginPath();g.arc(128,128,125,0,pi*2);g.fill()
    g.strokeStyle='#28514c';g.lineWidth=7;g.stroke()
    g.fillStyle='#34524a';g.font='bold 38px KaiTi';g.textAlign='center';g.fillText('中山大学',128,108)
    g.font='bold 51px Georgia';g.fillText('1924',128,175)
  }),alphaTest:.5})
  for(const b of buildings)m['plaque'+b.id]=label(b.name)
  function ground(polys,mat,y){
    const pos=[],uv=[],idx=[]
    for(const loops of polys){
      const vectors=loops.map(loop=>loop.map(([x,z])=>new T.Vector2(x,z)))
      const offset=pos.length/3
      const tris=T.ShapeUtils.triangulateShape(vectors[0],vectors.slice(1))
      for(const v of vectors.flat()){pos.push(v.x,y,v.y);uv.push(v.x/6,v.y/6)}
      for(const [a,b,c] of tris)idx.push(a+offset,c+offset,b+offset)
    }
    cutTunnelGround(pos,uv,idx)
    if(y===.006||y===-.012||y===-.022||y===.028||y===.037||y===.044||y===.002)followGrade(pos,uv,idx)
    if(!idx.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals()
    const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;scene.add(mesh)
    if(y>-.13){cuts.coat(mat);if(mat.map)cuts.paths.push(mesh)}
  }
  const grass=paint(512,512,(g,w,h)=>{
    g.fillStyle='#798844';g.fillRect(0,0,w,h)
    for(let i=0;i<70000;i++){
      g.fillStyle=R()<.48?'#e0dd824b':'#2e55115c'
      g.fillRect(R(0,512),R(0,512),R(.8,3),R(.4,3))
    }
  })
  grass.wrapT=grass.wrapS=T.RepeatWrapping
  const turf=lawngrass(grass,m)
  relief(scene,turf)
  cuts.grass=turf
  ground(lawn,turf,-.055)
  const stone=paint(512,512,(g,w,h)=>{
    g.fillStyle='#b9b9ad';g.fillRect(0,0,w,h)
    for(let x=0;x<10;x++)for(let z=0;z<10;z++){
      g.fillStyle=R()<.47?'#faf1e416':'#61574f0e';g.fillRect(x*51.2,z*51.2,51,51)
      g.strokeStyle='#675c5170';g.strokeRect(x*51.2,z*51.2,51.2,51.2)
    }
    weather(g,w,h,26500)
  });stone.wrapS=stone.wrapT=T.RepeatWrapping
  ground(terrain.pave,new T.MeshStandardMaterial({map:stone,roughness:.93,side:T.DoubleSide}),-.012)
  m.road.map.repeat.setScalar(1);m.road.normalMap.repeat.setScalar(1)
  ground(terrain.drive,m.road,.006)
  const onGround=(mat,c,x,y,z,...args)=>box(mat,c,x,y+bankLevel(x,z),z,...args)
  const elevatedBlock=(x,y,z,...args)=>block(x,y+bankLevel(x,z),z,...args)
  const items=[]
  gardens(m,onGround,elevatedBlock,ground,label,scene,(kind,x,z,yaw,w,h,d,parts)=>{
    for(const part of parts)part.pool.movable=true
    const y=bankLevel(x,z),item={kind,x,y,z,w,h,d,yaw,parts,fixture:true}
    items.push(item)
    if(kind==='guide'){
      solid.push({x,y:y+2.54,z,w,h:.64,d:.15,yaw,kind:'furniture',item})
      solid.push({x,y:y+1.24,z,w:.167,h:2.48,d:.16,yaw,kind:'furniture',item})
    }else solid.push({x,y:y+h/2,z,w,h,d,yaw,kind:'furniture',item})
  })
  // Long boundary sections above the eastern loop must be set out in
  // courses. Short solid spans also follow the slope of the visible rails.
  function fenceBox(mat,c,x,y,z,w,h,d,q=Q(),shape){
    if(x<230||z< -244||z>93)return box(mat,c,x,y,z,w,h,d,q,shape)
    const u=1-2*q.y*q.y,v=-2*q.w*q.y
    const n=w>1?Math.ceil(w/3.5):1
    for(let i=0;i<n;i++){
      const span=w/n,t=(i+.5)*span-w/2,X=x+u*t,Z=z+v*t
      const delta=span>1?bankLevel(X+u*span*.5,Z+v*span*.5)-bankLevel(X-u*span*.5,Z-v*span*.5):0
      box(mat,c,X,y+bankLevel(X,Z),Z,Math.hypot(span,delta)+(n>1?.015:0),h,d,delta?q.clone().multiply(Q(0,0,Math.atan2(delta,span))):q,shape)
    }
  }
  function fenceBlock(x,y,z,w,h,d,yaw,kind){
    if(kind!=='campusWall'||x<230||z< -244||z>93)return block(x,y,z,w,h,d,yaw,kind)
    const n=Math.ceil(w/1.45)
    for(let i=0;i<n;i++){
      const t=w*((i+.5)/n-.5),X=x+t*Math.cos(yaw),Z=z-t*Math.sin(yaw)
      block(X,y+bankLevel(X,Z),Z,w/n+.02,h,d,yaw,kind)
    }
  }
  perimeter(m,fenceBox,fenceBlock,ground,label,scene)
  approaches(m,box,ground)
  pharmacyGround(m,box,block)
  // The end of Guhenan Road meets a single paved apron at the two schools.
  for(let i=0;i<5;i++)for(let j=0;j<2;j++)
    box('phPaving',0xf2f2ed,162.344+i*5.126,.017,-492.853-j*5.376,5.126,5.376,1,Q(-pi/2),'plane')
  for(const x of [165.15,171.86]){
    box('cast',0x746e61,x,.026,-492.52,.171,.026,4.636)
    box('cast',0xc1ab7c,x+.165,.026,-492.52,.101,.026,4.636)
  }
  for(const x of [162.64,175.14,177.31,182.46]){
    box('cast',0x575853,x,.083,-490.67,.502,.148,.502,Q(),'cylinder')
    box('cast',0xb8b5a9,x,.28,-490.67,.413,.412,.413,Q(),'cylinder')
    box('metal',0x716f6c,x,.481,-490.67,.416,.057,.416,Q(),'cylinder')
    box('cast',0xc9c7bd,x,.532,-490.67,.43,.071,.43,Q(),'cylinder')
    block(x,.278,-490.67,.392,.566,.392,0,'rail')
  }
  // A narrow level walk from the sports-ground side to the southern lobby.
  ground([[[[-13.6,64.9],[-4.1,64.9],[-4.1,106.9],[-13.6,106.9]]]],new T.MeshStandardMaterial({map:stone,roughness:.88,side:T.DoubleSide}),.014)
  for(const x of [-13.67,-4.03])for(const [z,d] of [[68.9,8],[91.75,22.15]]){
    box('cast',0xbfbdb2,x,.063,z,.21,.16,d)
  }
  for(let j=-6;j<=6;j++)box('solid',0xece6d2,-8.85+j*.66,.035,76.85,.36,.013,5.28)
  // Parking bays, stands and shelters need a single datum for the whole
  // installation. Following each post independently twists their roofs.
  const pads=[]
  for(const {x,z,w,d,a} of sites()){
    if(!nearGrade(x,z,7))continue
    const c=Math.cos(a),s=Math.sin(a)
    let high=0,low=Infinity
    for(const u of [-w/2,0,w/2])for(const v of [-d/2,0,d/2]){
      const y=bankLevel(x+u*c-v*s,z+u*s+v*c)
      high=Math.max(high,y);low=Math.min(low,y)
    }
    if(!high)continue
    pads.push({x,z,c,s,w:w/2+.18,d:d/2+.18,high})
    if(high-low<.03)continue
    const thick=high-low+.19
    box('cast',0xaca894,x,high-thick/2-.012,z,w+.087,thick,d+.087,Q(0,-a))
    block(x,high-thick/2,z,w,thick,d,-a,'foundation')
  }
  function installation(x,z){
    if(nearGrade(x,z,7))for(const p of pads){
      const u=x-p.x,v=z-p.z
      if(Math.abs(u*p.c+v*p.s)<=p.w&&Math.abs(v*p.c-u*p.s)<=p.d)return p.high
    }
    return bankLevel(x,z)
  }
  const propBox=(mat,c,x,y,z,...args)=>box(mat,c,x,y+installation(x,z),z,...args)
  const propBlock=(x,y,z,...args)=>block(x,y+installation(x,z),z,...args)
  campusLife(m,propBox,propBlock,ground,label,item=>{
    item.y+=installation(item.x,item.z)
    items.push(item)
    const {x,y,z,w,h,d,yaw}=item
    if(item.fixture){
      for(const [x,u,z,w,h,d,yaw] of item.boxes)solid.push({x,y:y+u,z,w,h,d,yaw,kind:'furniture',item})
      return
    }
    solid.push({x,y:y+h*.47,z,w:w*.84,h:h*.94,d:d*.81,yaw,kind:'vehicle',item})
  })
  works(m,box,ground,solid,items)
  solid.scenery=worldProps(items)
  const slopes=terraces(scene,turf,m,box,label)
  solid.groundPhysics=(world,R)=>{tunnelPhysics(world,R,riverPhysics);slopes(world,R);worksGround(world,R)}
  solid.minHeight=(x,z)=>{
    const h=bankLevel(x,z)
    return (h!==0?.895+h:tunnelMinY(x,z))-cuts.depth(x,z)
  }
  // Terrace seating follows the arc of the B wing on the lake side. Furniture
  // spacing is visual, independent of the surveyed building outline.
  for(const [i,[x,z]] of [[-127.83,-154.14],[-126.08,-147.28],[-123.24,-140.81],[-119.35,-134.88],[-114.55,-129.68],[-108.94,-125.33],[-102.7,-121.96]].entries()){
    const yaw=.167*i-.23,shade=i%3===2?0xede0c1:0x306453
    onGround('cast',0xc9bda8,x,-.029,z,4.44,.093,4.44,Q(0,yaw))
    onGround('metal',0x52564b,x,1.375,z,.056,2.75,.056,Q(),'cylinder')
    onGround('metal',0x514132,x,.09,z,.51,.16,.51,Q(),'cylinder')
    onGround('solid',0xe6cfa2,x,.79,z,1.19,.07,1.19,Q(),'cylinder')
    onGround('solid',shade,x,2.57,z,3.79,.59,3.79,Q(),'cone')
    onGround('solid',shade,x,2.22,z,3.79,.123,3.79,Q(),'cylinder')
    onGround('solid',0xeedfc4,x,2.169,z,3.8,.024,3.8,Q(),'cylinder')
    onGround('solid',shade,x,2.865,z,.895,.146,.895,Q(),'cone')
    elevatedBlock(x,.42,z,1.02,.84,1.02)
    for(let j=0;j<4;j++){
      const a=yaw+j*pi/2,dx=Math.sin(a),dz=Math.cos(a),q=Q(0,a)
      onGround('solid',0xa27a52,x+dx,.474,z+dz,.474,.07,.457,q)
      onGround('solid',0x81583d,x+dx*1.21,.727,z+dz*1.21,.474,.389,.05,q)
      for(const sign of [-1,1])onGround('metal',0x46493d,x+dx+dz*.193*sign,.253,z+dz-dx*.193*sign,.035,.47,.374,q)
    }
  }
  campusOverpass(box,block)
  tunnels(scene,m,box,block,label)
  lanePaint(tunnelMark(box),ground)
  solid.vehicleStep=rideSurface(solid)
  for(const [X,Z,angle] of landscape.lamps){
    if(Math.abs(X-180.6)<1.2&&Math.abs(Z+491.03)<1.2)continue
    if(inWorks(X,Z,1.8)||inTunnelCut(X,Z,1.25))continue
    const u=Math.cos(angle),v=Math.sin(angle),q=Q(0,-angle),alt=bankLevel(X,Z)
    const item={kind:'lamp',fixture:true,x:X,y:alt,z:Z,h:6.83,w:.23,d:.23,parts:[]}
    items.push(item)
    solid.push({x:X,y:alt+3.37,z:Z,w:.16,h:6.74,d:.16,yaw:0,kind:'furniture',item})
    const lamp=(mat,c,x,y,z,...args)=>{
      const part=box(mat,c,x,y+alt,z,...args)
      part.pool.movable=true;item.parts.push(part)
    }
    lamp('iron',0x3f4c4d,X,3.38,Z,.121,6.76,.121,Q(),'cylinder')
    lamp('cast',0x918f81,X,.29,Z,.25,.58,.25)
    lamp('metal',0x697472,X+v*.66,6.72,Z-u*.66,.094,.1,1.45,q)
    lamp('metal',0x405057,X+v*1.29,6.66,Z-u*1.29,.38,.158,.85,q)
    lamp('solid',0xfefde0,X+v*1.29,6.57,Z-u*1.29,.34,.042,.76,q)
    lamp('solid',0x12514c,X-v*.51,4.4,Z+u*.51,.061,2.12,.85,q)
    for(let h of [3.56,5.25])lamp('metal',0xe1c683,X-v*.51,h,Z+u*.51,.076,.054,.89,q)
  }
  // Split vegetation into districts for camera / shadow frustum culling.
  const clusters=new Map()
  for(const [x,z,h] of roadsideTrees){
    const alt=bankLevel(x,z)
    const key=Math.floor(x/100)+':'+Math.floor(z/100)
    if(!clusters.has(key))clusters.set(key,[])
    const bucket=clusters.get(key)
    const item={kind:'tree',x,y:alt,z,h,w:.34,d:.34,ranges:[]};items.push(item)
    const add=(type,col,x,y,z,w,h,d,q=Q())=>bucket.push([type,col,new T.Matrix4().compose(V(x,y+alt,z),q,V(w,h,d)),item])
    add(0,0xc1ad8f,x,h*.28,z,.36,h*.56,.36)
    add(1,0xdad9cd,x,.61,z,.378,1.24,.378)
    solid.push({x,y:alt+h*.24,z,w:.34,h:h*.48,d:.34,yaw:0,kind:'tree',item})
    const color=[0x92bf58,0x89a94b,0xadbc68,0x85b470][Math.floor(R(0,4))]
    for(let k=0;k<6;k++){
      const a=k*2.4+x,r=R(.12,.297)*h,px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r,py=h*R(.58,.88)
      const delta=V(px-x,py-h*.36,pz-z)
      add(0,0x99816a,(x+px)/2,h*.18+py*.5,(z+pz)/2,.14,delta.length(),.14,new T.Quaternion().setFromUnitVectors(V(0,1,0),delta.normalize()))
      for(let n=0;n<6;n++){
        const size=h*R(.365,.534),q=Q(R(-1.52,1.52),n*1.43,R(-2,2))
        add(2,new T.Color(color).multiplyScalar(R(1.9,3.7)),px+R(-.9,.9),py+R(-1,1),pz+R(-.94,.94),size,size,1,q)
      }
    }
  }
  const geo=[new T.CylinderGeometry(.36,.5,1,6),new T.CylinderGeometry(.5,.5,1,6),new T.PlaneGeometry()]
  for(const bucket of clusters.values())for(const [i,mat] of [m.bark,m.solid,m.leaf].entries()){
    const list=bucket.filter(a=>a[0]===i)
    const mesh=new T.InstancedMesh(geo[i],mat,list.length)
    list.forEach(([,c,matrix,item],j)=>{
      mesh.setMatrixAt(j,matrix);mesh.setColorAt(j,c.isColor?c:new T.Color(c))
      const r=item.ranges.at(-1)
      if(r?.mesh===mesh)r.n++
      else item.ranges.push({mesh,start:j,n:1})
    })
    mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh)
  }
  interiors(m)
  solid.interior=true
  facadeMaterials(m)
  poolFloor(terrain,box,m)
  for(const {mesh,slots,movable} of batch.pools.values())if(movable)mesh.userData.movingParts=slots
  // Apply the cut to the paved and planted layers before skyline batches
  // are split, preserving their existing material shaders.
  for(const mesh of scene.children)if(mesh.isMesh&&!mesh.isInstancedMesh&&mesh.geometry?.index&&mesh.material?.isMaterial&&mesh.material?.map&&mesh.material?.isShaderMaterial!==true)cuts.coat(mesh.material)
  for(const [name,mat] of Object.entries(m))if(mat?.isMaterial&&(/^(bayFinish|phPaving|road$|line$|smudge$|paving)/.test(name)))cuts.coat(mat)
  skyline(scene,m,solid)
  return solid
}
