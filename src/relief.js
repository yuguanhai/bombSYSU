import * as T from 'three'
import {seeded} from './graphics.js'
import campus from '../assets/campus.json'

// Four wooded areas from the university's East Campus atlas, registered
// by the river bends, stadium and dormitories. Heights are estimates.
const step=2
export const hills=[
  [-256,-307,54,43,-.56,14],
  [-435,-19,72,60,-.53,20],
  [-549,410,111,85,-.56,29],
  [-232,602,46,66,-.19,15]
].map(([x,z,a,b,angle,peak])=>({x,z,a,b,angle,peak}))
const sat=t=>Math.min(1,Math.max(0,t))
const fade=t=>sat(t)**2*(3-2*sat(t))
const belt=(x,z)=>1.3*Math.sin(x*.135)+2.2*Math.sin(z*.071)
const path=(u,v)=>Math.abs(v-6*Math.sin(.064*u)-3*Math.cos(.145*u))
function landscape(h){
  const {x,z,a,b,angle,peak}=h,c=Math.cos(angle),s=Math.sin(angle)
  const half=Math.ceil(Math.max(a,b)*1.2/step),n=2*half+1
  const y=new Float32Array(n*n),vtx=[],tri=[],colors=[]
  const x0=x-half*step,z0=z-half*step
  const edges=[]
  function boundary(points,margin,loop=true){
    for(let i=loop?0:1;i<points.length;i++){
      const [l,t]=points.at(i-1),[r,d]=points[i],u=r-l,v=d-t
      if(Math.max(l,r)<x0-30||Math.min(l,r)>x0+n*step+30||Math.max(t,d)<z0-30||Math.min(t,d)>z0+n*step+30)continue
      edges.push({l,t,u,v,k:1/(u*u+v*v||1),margin})
    }
  }
  for(const [w,pts] of campus.roads)boundary(pts,w/2+5,false)
  for(const o of campus.buildings)boundary(o.rings[0],7)
  for(const [type,r] of campus.land)if(type==='water'||type==='soccer')boundary(r,6)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const X=x0+i*step,Z=z0+j*step,dx=X-x,dz=Z-z,u=c*dx+s*dz,v=c*dz-s*dx
    const r=Math.hypot((u+belt(X,Z))/a,(v+3*Math.sin(u*.075))/b)
    let height=0
    if(r<1.06){
      const top=.975+.055*Math.sin(u*.13+v*.067)+.031*Math.sin(v*.2)+.018*Math.cos(X*.37+Z*.22)
      height=peak*top*fade((1.06-r)/.98)
      for(const e of edges){
        const du=X-e.l,dv=Z-e.t,t=sat((du*e.u+dv*e.v)*e.k)
        const clearance=Math.sqrt((du-t*e.u)**2+(dv-t*e.v)**2)-e.margin
        height=Math.min(height,.52*Math.max(0,clearance)*fade(clearance/12))
      }
    }
    y[j*n+i]=height<.015?0:height
  }
  // Fair the edge against road and water clearances, keeping flat pixels fixed.
  for(let pass=0;pass<3;pass++){
    const old=y.slice()
    for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){
      const k=j*n+i
      if(old[k])y[k]=(old[k]*2+old[k-1]+old[k+1]+old[k-n]+old[k+n])/6
    }
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=i+n*j,X=x0+i*step,Z=z0+j*step,u=c*(X-x)+s*(Z-z),v=c*(Z-z)-s*(X-x)
    vtx.push(X,y[k],Z)
    const tone=.82+.1*Math.sin(u*.18)*Math.sin(v*.29)+.08*Math.cos((X+Z)*.09)
    const track=fade((3.1-path(u,v))/2)*fade(y[k]/3)
    colors.push(tone+track*.64,tone+track*.08,tone-track*.22)
    if(i&&j&&(y[k]||y[k-1]||y[k-n]||y[k-n-1]))tri.push(k-n-1,k-1,k,k-n-1,k,k-n)
  }
  return Object.assign(h,{x0,z0,n,y,vtx:new Float32Array(vtx),tri:new Uint32Array(tri),colors})
}
hills.forEach(landscape)
export function hillHeight(x,z){
  if(x> -156||x< -690||z< -394||z>692)return 0
  for(const {x0,z0,n,y} of hills){
    const u=(x-x0)/step,v=(z-z0)/step
    if(u<0||v<0||u>=n-1||v>=n-1)continue
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=i+j*n
    const height=y[k]*(1-Math.max(a,b))+y[k+n+1]*Math.min(a,b)+(a>b?y[k+1]*(a-b):y[k+n]*(b-a))
    if(height>0)return height
  }
  return 0
}
export function relief(scene,turf){
  const mat=turf.clone();mat.vertexColors=true;mat.onBeforeCompile=turf.onBeforeCompile
  for(const h of hills){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(h.vtx,3))
    g.setAttribute('color',new T.Float32BufferAttribute(h.colors,3))
    const uv=[]
    for(let i=0;i<h.vtx.length;i+=3)uv.push(h.vtx[i]/5,h.vtx[i+2]/5)
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(new T.BufferAttribute(h.tri,1));g.computeVertexNormals()
    const mesh=new T.Mesh(g,mat)
    mesh.receiveShadow=mesh.castShadow=true;mesh.name='Wooded ridge';scene.add(mesh)
  }
}
// Keep the four meshes out of crater subdivision for hits elsewhere.
export const hillColliders=new WeakMap()
export function reliefPhysics(world,R){
  for(const {vtx,tri,x0,z0,n} of hills){
    const c=world.createCollider(R.ColliderDesc.trimesh(vtx,tri,R.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(.93))
    hillColliders.set(c,{x0,z0,x1:x0+(n-1)*step,z1:z0+(n-1)*step})
  }
}
export function grove(){
  const r=seeded(75619),trees=[]
  for(const {x,z,a,b,angle} of hills){
    const c=Math.cos(angle),s=Math.sin(angle)
    for(let i=0;i<a*b/18;i++){
      const u=r(-a,a),v=r(-b,b),X=x+c*u-s*v,Z=z+s*u+c*v
      if(path(u,v)<5.8||hillHeight(X,Z)<1.25||trees.some(([l,t])=>(l-X)**2+(t-Z)**2<55))continue
      trees.push([X,Z,r(6.6,13.6)])
    }
  }
  return trees
}
