import * as T from 'three'
import {frame} from './campus.js'
import {buildings,distance} from './levels.js'
import {V,Q,shapes} from './graphics.js'

// Distant façades and active rigid members use the same construction routine.
// Freeze instance matrices into a compact, cullable set per plot. No dummy
// Rapier bodies, substitute façades, or material changes at the streaming line.
function staticBuilding(b,materials,snapshot){
  let serial=0
  const bounds=[]
  const buckets=new Map(),m=new T.Matrix4(),local=new T.Matrix4(),one=V(1,1,1)
  const instance={
    fixed(kind,floor,p,s,q=Q()){
      // Keep a compact oriented box for far aim, including real openings.
      // Never leave an invisible blocker in a previously demolished section.
      if(!snapshot||snapshot.hp[serial]!==-1)bounds.push(p.x,p.y,p.z,s.x*.49,s.y*.49,s.z*.49,q.x,q.y,q.z,q.w)
      return {kind,block:b.id,floor,p,home:p,s,q,state:'fixed',parts:[],serial:serial++}
    },
    batch:{
      add(owner,mat,col,size,p=V(),q=Q(),shape='box'){
        if(snapshot&&owner&&snapshot.hp[owner.serial]===-1)return
        if(!materials[mat]||!shapes[shape])throw Error('Missing '+mat+'/'+shape+' in '+b.name)
        const key=mat+':'+shape
        let a=buckets.get(key)
        if(!a)buckets.set(key,a={mat,shape,matrix:[],colors:[]})
        local.compose(p,q,size)
        if(owner)m.compose(owner.p,owner.q,one).multiply(local)
        else m.copy(local)
        m.toArray(a.matrix,a.matrix.length)
        a.colors.push(col)
      }
    }
  }
  frame(instance,b)
  const group=new T.Group()
  const color=new T.Color()
  for(const {mat,shape,matrix,colors} of buckets.values()){
    const n=colors.length
    // Sort the trim to the tail. Beyond reading distance omit the tiny
    // brackets and rails while keeping the same big windows and silhouette.
    let far=n
    if(shape!=='plane'&&n>8){
      let i=0
      while(i<far){
        const k=i*16
        const a=Math.hypot(matrix[k],matrix[k+1],matrix[k+2]),h=Math.hypot(matrix[k+4],matrix[k+5],matrix[k+6]),d=Math.hypot(matrix[k+8],matrix[k+9],matrix[k+10])
        if(Math.max(a*h,h*d,d*a)>.39||Math.max(a,h,d)>7){i++;continue}
        far--
        for(let j=0;j<16;j++){const v=matrix[k+j];matrix[k+j]=matrix[far*16+j];matrix[far*16+j]=v}
        const c=colors[i];colors[i]=colors[far];colors[far]=c
      }
    }
    const anchored=mat==='brick'||mat==='lime'
    const geo=anchored?shapes[shape].clone():shapes[shape]
    if(anchored){
      const a=new T.InstancedBufferAttribute(new Float32Array(n*3),3)
      for(let i=0;i<n;i++)a.setXYZ(i,matrix[i*16+12],matrix[i*16+13],matrix[i*16+14])
      geo.setAttribute('anchor',a)
    }
    const mesh=new T.InstancedMesh(geo,materials[mat],n)
    mesh.userData.trimmed=far
    mesh.instanceMatrix.array.set(matrix)
    for(let i=0;i<n;i++)mesh.setColorAt(i,color.set(colors[i]))
    mesh.castShadow=mesh.receiveShadow=true
    mesh.computeBoundingSphere()
    group.add(mesh)
  }
  group.userData.bounds=new Float32Array(bounds)
  group.name=b.name;return group
}
export function skyline(scene,mats,site){
  const cached=[],active=new Set(),states=new Map()
  const invalidate=i=>{
    const group=cached[i]
    if(!group)return
    for(const mesh of group.children){
      if(mesh.geometry.getAttribute('anchor'))mesh.geometry.dispose()
      mesh.dispose()
    }
    scene.remove(group);cached[i]=null
  }
  // The ground kit is immutable. Partition only large batches, leaving
  // their matrices in world coordinates for Three's frustum/shadow culling.
  const decor=[]
  for(const mesh of [...scene.children]){
    if(!mesh.isInstancedMesh)continue
    if(mesh.frustumCulled){decor.push(mesh);continue}
    if(mesh.count<150||mesh.geometry.getAttribute('anchor'))continue
    const blocks=new Map(),buf=mesh.instanceMatrix.array
    for(let i=0;i<mesh.count;i++){
      const k=4096*Math.floor(buf[i*16+12]/200)+Math.floor(buf[i*16+14]/200)
      if(!blocks.has(k))blocks.set(k,[])
      blocks.get(k).push(i)
    }
    for(const ids of blocks.values()){
      const group=new T.InstancedMesh(mesh.geometry,mesh.material,ids.length),col=new T.Color()
      ids.forEach((idx,i)=>{
        group.instanceMatrix.array.set(buf.subarray(idx*16,idx*16+16),i*16)
        mesh.getColorAt(idx,col);group.setColorAt(i,col)
        const record=mesh.userData.movingParts?.[idx]
        if(record){record.chunk=group;record.slot=i}
      })
      group.castShadow=mesh.castShadow;group.receiveShadow=mesh.receiveShadow
      group.computeBoundingSphere()
      scene.add(group);decor.push(group)
    }
    scene.remove(mesh);mesh.dispose()
  }
  let lastX=1e8,lastZ=1e8
  function update(x,z,forced=false){
    if(!forced&&Math.hypot(x-lastX,z-lastZ)<7)return
    lastX=x;lastZ=z
    for(const mesh of decor){
      const {center:p,radius:r}=mesh.boundingSphere
      const range=mesh.material===mats.ao||mesh.material===mats.hedge?148:323
      mesh.visible=(p.x-x)**2+(p.z-z)**2<(range+r)**2
    }
    for(const b of buildings){
      const i=b.id,d=distance(b,x,z),show=!active.has(i)&&d<382
      if(show&&!cached[i])scene.add(cached[i]=staticBuilding(b,mats,states.get(i)))
      if(cached[i]){
        cached[i].visible=show
        if(show)for(const mesh of cached[i].children){
          mesh.count=d>165?mesh.userData.trimmed:mesh.instanceMatrix.count
          mesh.visible=mesh.count>0
        }
      }
    }
  }
  // Query distant facades only when a shot is committed. At impact the
  // streamer takes over with the live structure. No whole-map physics pass.
  const localRay=new T.Ray(),boundsBox=new T.Box3(),probe=V(),turn=Q(),normal=V()
  site.distantHit=(eye,dir,range)=>{
    let result=null
    for(const plot of buildings){
      const mesh=cached[plot.id]
      if(!mesh?.visible||active.has(plot.id)||distance(plot,eye.x,eye.z)>range)continue
      const center=(plot.cx-eye.x)*dir.x+(plot.cz-eye.z)*dir.z
      const radius=Math.hypot(plot.w,plot.d)*.5+5
      if(center< -radius||center>range+radius||Math.abs((plot.cx-eye.x)*dir.z-(plot.cz-eye.z)*dir.x)>radius)continue
      const a=mesh.userData.bounds
      for(let i=0;i<a.length;i+=10){
        const dx=eye.x-a[i],dy=eye.y-a[i+1],dz=eye.z-a[i+2]
        const w=a[i+3],h=a[i+4],d=a[i+5],r2=w*w+h*h+d*d
        const t=-(dx*dir.x+dy*dir.y+dz*dir.z)
        if(t<0||dx*dx+dy*dy+dz*dz-t*t>r2||t>range+Math.sqrt(r2))continue
        turn.fromArray(a,i+6).invert()
        localRay.origin.set(dx,dy,dz).applyQuaternion(turn)
        localRay.direction.copy(dir).applyQuaternion(turn)
        boundsBox.min.set(-w,-h,-d);boundsBox.max.set(w,h,d)
        if(!localRay.intersectBox(boundsBox,probe))continue
        const hit=probe.distanceTo(localRay.origin)
        if(hit>range)continue
        range=hit
        const x=Math.abs(probe.x)/w,y=Math.abs(probe.y)/h,z=Math.abs(probe.z)/d
        if(x>y&&x>z)normal.set(Math.sign(probe.x),0,0)
        else if(y>z)normal.set(0,Math.sign(probe.y),0)
        else normal.set(0,0,Math.sign(probe.z))
        result={timeOfImpact:hit,normal:normal.applyQuaternion(turn.invert()).clone(),plot:plot.id}
      }
    }
    return result
  }
  site.restore=()=>{
    for(const i of states.keys())invalidate(i)
    active.clear();states.clear();lastX=1e8
  }
  site.distant=(i,on,snapshot)=>{
    if(on&&states.get(i)!==snapshot){
      invalidate(i)
      if(snapshot)states.set(i,snapshot)
      else states.delete(i)
    }
    if(on)active.delete(i)
    else active.add(i)
    if(cached[i])cached[i].visible=on
    if(on)lastX=1e8
  }
  site.prepare=update
}
