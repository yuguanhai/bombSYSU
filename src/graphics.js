import * as T from 'three'
import {details} from './details.js'
import wall from '../assets/wall_diff.webp'
import wallN from '../assets/wall_nor_gl.webp'
import asphalt from '../assets/asphalt_diff.webp'
import asphaltN from '../assets/asphalt_nor_gl.webp'
import sky from '../assets/sky.webp'
import rock from '../assets/rock.webp'

export const V=(...x)=>new T.Vector3(...x), Q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b)), rnd=(a=0,b=1)=>a+Math.random()*(b-a)
export function seeded(seed){return function(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}}
export function paint(w,h,fn){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  fn(canvas.getContext('2d'),w,h)
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export function weather(ctx,w,h,n=900){
  for(let i=0;i<n;i++){
    ctx.fillStyle=Math.random()<.65?'rgba(18,12,6,.17)':'rgba(255,252,231,.17)'
    ctx.fillRect(rnd(0,w),rnd(0,h),rnd(.2,4),rnd(.2,2))
  }
}
export async function materials(){
  const loader=new T.TextureLoader()
  const [map,norm,road,roadN,clouds,stone]=await Promise.all([wall,wallN,asphalt,asphaltN,sky,rock].map(s=>loader.loadAsync(s)))
  for(const t of [map,road,stone,clouds]) t.colorSpace=T.SRGBColorSpace
  for(const t of [map,norm,road,roadN,stone]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8}
  clouds.mapping=T.EquirectangularReflectionMapping
  road.repeat.set(45,45);roadN.repeat.set(45,45)
  const standard=options=>new T.MeshStandardMaterial(options)
  // Scale facade UVs in world units, keeping the grain attached as debris rotates.
  const cast=standard({map,normalMap:norm,normalScale:new T.Vector2(.65,.65),roughness:.88})
  cast.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    vec3 extent=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec2 dims=abs(normal.y)>.7?extent.xz:(abs(normal.x)>.7?extent.zy:extent.xy);
    vMapUv=uv*dims/3.4+fract(vec2(.397,.179)*float(gl_InstanceID));
    vNormalMapUv=vMapUv;`)
  }
  const hazard=paint(512,128,(c,w,h)=>{
    c.fillStyle='#e6ae2b';c.fillRect(0,0,w,h)
    c.fillStyle='#232428'
    for(let x=-128;x<600;x+=128){c.beginPath();c.moveTo(x,0);c.lineTo(x+64,0);c.lineTo(x-4,h);c.lineTo(x-68,h);c.fill()}
    weather(c,w,h,5200)
  })
  const pane=paint(256,256,(c,w,h)=>{
    let g=c.createLinearGradient(0,0,0,h)
    for(let [p,v] of [[0,'#27373e'],[.08,'#98b5c5'],[.52,'#7e99a6'],[.7,'#486474'],[1,'#283540']])g.addColorStop(p,v)
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let i=0;i<60;i++){c.fillStyle='rgba(24,45,46,.06)';c.fillRect(rnd(0,w),0,rnd(1,6),rnd(60,h))}
    weather(c,w,h,2800)
  })
  const mats={
    cast,clouds,map,stone,road:standard({map:road,normalMap:roadN,normalScale:new T.Vector2(1,1),roughness:.96,color:0xcfcac0}),
    iron:standard({roughness:.69,metalness:.19}), metal:standard({roughness:.49,metalness:.48}),
    solid:new T.MeshLambertMaterial(),hazard:standard({map:hazard}),
    edgeGlass:standard({color:0xaccad4,envMap:clouds,envMapIntensity:1.2,transparent:true,opacity:.73,depthWrite:false,roughness:.18,metalness:.3}),
    glass:standard({map:pane,roughness:.28,metalness:.33,envMap:clouds,envMapIntensity:.42}),
    crack:new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(512,256,(c,w,h)=>{
      const R=seeded(73)
      let g=c.createRadialGradient(265,118,0,260,130,198)
      g.addColorStop(0,'#150d08b5');g.addColorStop(1,'#281e1400')
      c.fillStyle=g;c.fillRect(0,0,w,h)
      function split(x,y,a,sz,count){
        for(let i=0;i<count;i++){
          let nx=x+R(8,23)*Math.cos(a)+R(-6,6),ny=y+R(5,20)*Math.sin(a)+R(-7,7)
          c.beginPath();c.moveTo(x,y);c.lineTo(nx,ny)
          c.lineWidth=sz*R(.5,1.6);c.strokeStyle='#1c120ce3';c.stroke()
          if(sz>2&&R()<.24)split(nx,ny,a+R(-1.4,1.4),1,7)
          x=nx;y=ny;sz*=.935
        }
      }
      for(let i=0;i<9;i++)split(260,118,i*.68,4.1,16)
    })}),
    line:standard({map:paint(512,64,(c,w,h)=>{c.fillStyle='white';c.fillRect(0,0,w,h)
    for(let i=0;i<1900;i++)c.clearRect(rnd(0,w),rnd(0,h),rnd(0,5),rnd(0,3))}),transparent:true,opacity:.8,depthWrite:false}),
  }
  for(let i=1;i<=5;i++){
    mats['floor'+i]=standard({map:paint(512,512,(c,w,h)=>{
      c.fillStyle='#ac4821';c.fillRect(0,0,w,h)
      c.fillStyle='#fff5de';c.textAlign='center';c.font='900 280px Arial';c.fillText('0'+i,256,351)
      c.fillRect(102,110,86,10)
      for(let j=0;j<500;j++){
        c.fillStyle='rgba(30,12,5,.032)';c.fillRect(rnd(0,w),0,rnd(1,6),rnd(15,h))}
      const g=c.createLinearGradient(0,0,0,h)
      g.addColorStop(0,'#2417088a');g.addColorStop(.14,'#36251700');g.addColorStop(.87,'#24170800');g.addColorStop(1,'#38271050')
      c.fillStyle=g;c.fillRect(0,0,w,h)
      weather(c,w,h,17000)
    }),roughness:.98})
  }
  await details(mats)
  return mats
}

const unitBox=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,12), cone=new T.CylinderGeometry(.1,.5,1,16)
export const shapes={box:unitBox,cylinder,cone,rock:new T.DodecahedronGeometry(.56,0),plane:new T.PlaneGeometry()}
// Intersect a chipped core with several oblique fracture planes. Welded
// positions sample the same noise on adjoining faces, including UV seams.
for(let k=0;k<5;k++){
  const fracture=new T.BoxGeometry(1,1,1,3,2,3)
  const points=fracture.getAttribute('position'),R=seeded(820+k*72)
  const cuts=Array.from({length:4},()=>[V(R(-1,1),R(-1,1),R(-1,1)).normalize(),R(.32,.56)])
  for(let i=0;i<points.count;i++){
    const v=V().fromBufferAttribute(points,i)
    const chip=.5+.5*Math.sin(v.x*134+v.y*79+v.z*357+k*7.9)
    for(const [dir,len] of cuts)if(v.dot(dir)>len)v.addScaledVector(dir,len-v.dot(dir))
    v.multiplyScalar(1.008-chip*(v.length()>.62?.209:.078))
    points.setXYZ(i,v.x,v.y,v.z)
  }
  const shell=fracture.toNonIndexed()
  shell.computeVertexNormals();shapes['fracture'+k]=shell
}
const m=new T.Matrix4()
// A mesh per material, even during a collapse. Each actor retains local offsets for its details.
export class Batch{
  constructor(scene,mats){this.scene=scene;this.mats=mats;this.pools=new Map()}
  add(owner,mat,color,size,p=V(),q=Q(),shape='box',matrix=null){
    const key=mat+'_'+shape
    let pool=this.pools.get(key)
    if(!pool){
      const capacity=shape.startsWith("loose")?32:shape.startsWith("split")?96:shape.startsWith('fracture')?320:mat.startsWith("plaque")?16:mat==='iron'?12400:mat==='solid'||mat==='cast'||mat==='metal'?5400:mat==='glass'||mat==='crack'||mat==='brick'||mat==='lime'?2800:mat==='leaf'?22000:mat==='bark'?6000:950
      const anchored=mat==='brick'||mat==='lime'
      const g=anchored?shapes[shape].clone():shapes[shape]
      if(anchored)g.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(capacity*3),3))
      const mesh=new T.InstancedMesh(g,this.mats[mat],capacity)
      mesh.count=0;mesh.frustumCulled=false
      mesh.castShadow=mesh.receiveShadow=true
      if(['line','ao','net','tuft','crack','smudge','notices'].includes(mat))mesh.castShadow=false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      this.scene.add(mesh);pool={mesh,slots:[],mat,shape};this.pools.set(key,pool)
    }
    let {mesh,slots}=pool
    if(mesh.count===mesh.instanceMatrix.count){
      const n=mesh.count*2,old=mesh,geom=old.geometry,anchor=geom.getAttribute('anchor')
      if(anchor){
        const data=new Float32Array(n*3);data.set(anchor.array)
        geom.setAttribute('anchor',new T.InstancedBufferAttribute(data,3))
      }
      mesh=pool.mesh=new T.InstancedMesh(geom,old.material,n)
      mesh.count=old.count;mesh.castShadow=old.castShadow;mesh.receiveShadow=true;mesh.frustumCulled=false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.instanceMatrix.array.set(old.instanceMatrix.array)
      mesh.setColorAt(0,new T.Color());mesh.instanceColor.array.set(old.instanceColor.array)
      this.scene.remove(old);old.dispose();this.scene.add(mesh)
    }
    const idx=mesh.count++
    const local=matrix||new T.Matrix4().compose(p,q,size)
    const record={pool,idx,local};slots.push(record)
    if(owner){
      owner.parts.push(record)
      m.compose(owner.p,owner.q,one).multiply(local);mesh.setMatrixAt(idx,m)
    }else mesh.setMatrixAt(idx,local)
    const attr=mesh.geometry.getAttribute('anchor')
    if(attr){
      const t=owner?m.elements:local.elements
      attr.setXYZ(idx,t[12],t[13],t[14]);attr.needsUpdate=true
    }
    mesh.setColorAt(idx,color?.isColor?color:new T.Color(color));mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
    return record
  }
  saveParts(owner,offset){
    return owner.parts.slice(offset).map(({local,idx,pool})=>{
      const color=new T.Color()
      pool.mesh.getColorAt(idx,color)
      return {local,color,mat:pool.mat,shape:pool.shape}
    })
  }
  restoreParts(owner,parts){
    for(const a of parts)this.add(owner,a.mat,a.color,null,null,null,a.shape,a.local)
  }
  update(owner){
    parent.compose(owner.p,owner.q,one)
    for(const {pool:{mesh},idx,local} of owner.parts){
      mesh.setMatrixAt(idx,m.multiplyMatrices(parent,local));mesh.instanceMatrix.needsUpdate=true
    }
  }
  shed(owner){
    // The rigid body covers the panel, not the canopy / railing attached to it.
    // Break off projecting fixtures on impact instead of drawing them through rubble.
    const gone=[],s=owner.s
    owner.parts=owner.parts.filter(part=>{
      const a=part.local.elements
      if(part.pool.mesh.geometry.type==='PlaneGeometry')return true
      for(let i=0;i<3;i++){
        const extent=Math.abs(a[12+i])+.5*(Math.abs(a[i])+Math.abs(a[i+4])+Math.abs(a[i+8]))
        if(extent>s.getComponent(i)/2+.135){gone.push(part);return false}
      }
      return true
    })
    if(!gone.length)return false
    owner.parts=owner.parts.filter(part=>{
      if(part.pool.mesh.geometry.type!=='PlaneGeometry')return true
      const a=part.local.elements
      if(Math.abs(a[14])<s.z*.5+.065)return true
      gone.push(part);return false
    })
    this.erase({parts:gone});return true
  }
  erase(owner){
    // Compact in place. Rendering zero-scale instances still runs their
    // complete vertex and shadow passes for the rest of the session.
    for(const {pool,idx} of owner.parts){
      const {mesh,slots}=pool,tail=slots.pop(),end=--mesh.count
      if(idx===end)continue
      slots[idx]=tail;tail.idx=idx
      const move=a=>{
        if(!a)return
        const n=a.itemSize
        a.array.copyWithin(idx*n,end*n,(end+1)*n);a.needsUpdate=true
      }
      move(mesh.instanceMatrix);move(mesh.instanceColor);move(mesh.geometry.getAttribute('anchor'))
    }
    owner.parts.length=0
  }
  clear(){for(const {mesh,slots} of this.pools.values()){mesh.count=0;slots.length=0}}
}
const parent=new T.Matrix4(),one=V(1,1,1)

export function lighting(scene,mats){
  scene.background=mats.clouds
  scene.backgroundRotation.y=1.38
  scene.backgroundIntensity=1.08
  scene.fog=new T.FogExp2(0xe1e4dc,.0095)
  // Bring the sky down to the same haze colour as distant geometry.
  // The shell follows camera rotation only and shades uncovered pixels.
  const haze=new T.Mesh(new T.SphereGeometry(1,32,20),new T.ShaderMaterial({
    side:T.BackSide,transparent:true,depthWrite:false,
    uniforms:{tint:{value:scene.fog.color}},
    vertexShader:`varying vec3 skyDir;
      void main(){
        skyDir=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader:`varying vec3 skyDir;
      uniform vec3 tint;
      void main(){
        float opacity=1.-smoothstep(.017,.263,normalize(skyDir).y);
        gl_FragColor=vec4(tint,opacity);
        #include <colorspace_fragment>
      }`
  }))
  haze.renderOrder=-300;haze.frustumCulled=false;scene.add(haze)
  const hemi=new T.HemisphereLight(0xe4eeff,0xcac4ac,1.88)
  const sun=new T.DirectionalLight(0xffefd6,3.58)
  sun.position.set(-37.8,39.6,45);sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-42,right:42,bottom:-33,top:33,near:1,far:125})
  sun.shadow.mapSize.set(3072,3072);sun.shadow.bias=-.00013;sun.shadow.normalBias=.024
  scene.add(hemi,sun,sun.target)
  return sun
}
