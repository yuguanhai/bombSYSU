import * as T from 'three'
import {V,Q,seeded} from './graphics.js'
import {hillHeight,hillColliders} from './relief.js'
import {inWorks} from './site-layout.js'
import {bankLevel} from './terraces.js'
import {inTunnelCut,tunnelMinY} from './tunnels.js'

// The paving grid is 60 cm. Allocate high resolution profiles only in struck
// neighbourhoods. A single byte per tile hides the old finish at its grade,
// including painted lines and interior floor finishes, never a floor above.
const W=2048,H=3072,S=.6,N=16
const index=(i,j)=>(j+1300)*W+i+1500
const noise=(i,j)=>{let a=Math.imul(i,714251)^Math.imul(j,189517);a=Math.imul(a^(a>>>13),48271);return (a>>>0)/4294967296}
const sq=x=>x*x
const width=[0,1.91,3.43,7.22],cut=[0,.58,1.23,2.64]
export class Excavation {
  constructor(scene,m){
    this.scene=scene;this.m=m;this.paths=[]
    this.mask=new T.DataTexture(new Uint8Array(W*H),W/4,H,T.RGBAFormat)
    this.mask.needsUpdate=true
    this.material=new T.MeshStandardMaterial({map:m.photo.crumbling,vertexColors:true,roughness:1,side:T.DoubleSide})
    this.faces=[this.material,new T.MeshStandardMaterial({map:m.map,vertexColors:true,roughness:.87,side:T.DoubleSide})]
    this.cuts=new Map();this.blocks=new Map();this.patches=new Map();this.pending=[]
    this.installed=new Set()
  }
  coat(mat){
    if(this.installed.has(mat))return
    this.installed.add(mat)
    const old=mat.onBeforeCompile,key=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>key+'-paving'
    mat.onBeforeCompile=(s,renderer)=>{
      old.call(mat,s,renderer)
      s.uniforms.surfaceMask={value:this.mask}
      s.vertexShader='varying vec3 parcelPoint;\n'+s.vertexShader.replace('#include <project_vertex>',`
        vec4 sitePoint = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          sitePoint=instanceMatrix*sitePoint;
        #endif
        parcelPoint=(modelMatrix*sitePoint).xyz;
        #include <project_vertex>`)
      s.fragmentShader='uniform sampler2D surfaceMask;varying vec3 parcelPoint;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        vec2 coord=(parcelPoint.xz/0.6+vec2(1500.,1300.))/vec2(2048.,3072.);
        float h=texture2D(surfaceMask,coord)[int(mod(floor(parcelPoint.x/0.6),4.))]*255.;
        if(h>0.5 && abs((h-22.)/7.-parcelPoint.y)<.36) discard;`)
    }
  }
  reset(sim,R){
    this.s=sim;this.R=R;this.surfaces=[];this.sections=[]
    sim.world.forEachCollider(c=>{
      if(c.shapeType()===R.ShapeType.TriMesh)this.surfaces.push({c})
    })
    if(this.cuts.size){this.mask.image.data.fill(0);this.mask.clearUpdateRanges();this.mask.needsUpdate=true}
    for(const {mesh} of this.patches.values())if(mesh){this.scene.remove(mesh);mesh.geometry.dispose()}
    this.cuts.clear();this.blocks.clear();this.patches.clear();this.pending.length=0
  }
  depth(x,z){
    if(!this.blocks.size)return 0
    const list=this.blocks.get(index(Math.floor(x/6),Math.floor(z/6)))
    if(!list)return 0
    let depth=0
    for(const a of list){
      const u=(sq(a.x-x)+sq(a.z-z))/a.r2
      if(u<1)depth=Math.max(depth,a.d*sq(1-u))
    }
    return depth
  }
  hit(p,kind,force=1){
    const {x,y,z}=p,s=this.s
    if(!s.permitted(p)||inTunnelCut(x,z,.5)||tunnelMinY(x,z)<0)return false
    const grade=bankLevel(x,z),level=grade-this.depth(x,z)
    const gap=Math.max(y-grade,level-y,0),reach=[.145,.87,1.59,3.58][kind]
    if(gap>reach)return false
    const factor=Math.sqrt(1-.88*sq(gap/reach))
    const radius=kind?width[kind]*factor:(.29+force*.18),d=cut[kind]*factor
    const i0=Math.floor(x/S),j0=Math.floor(z/S)
    const base=index(i0,j0)
    if(!kind&&this.cuts.has(base))return true
    if(kind&&this.depth(x,z)>d*.93)return true
    const layer=new T.Raycaster(V(x,grade+.38,z),V(0,-1,0),0,.6).intersectObjects(this.paths,false)[0]?.object.material
    const soil=layer===this.grass&&grade===0||hillHeight(x,z)>0||inWorks(x,z),asphalt=!soil&&layer===this.m.road
    const affected=new Set(),tiles=[]
    if(kind){
      const a={x,z,r2:radius*radius,d,r:radius}
      for(let i=Math.floor((x-radius)/6);i<=Math.floor((x+radius)/6);i++)
        for(let j=Math.floor((z-radius)/6);j<=Math.floor((z+radius)/6);j++){
          const k=index(i,j)
          if(!this.blocks.has(k))this.blocks.set(k,[])
          const list=this.blocks.get(k)
          for(let h=list.length-1;h>=0;h--){
            const t=list[h]
            if(t.r+Math.hypot(t.x-x,t.z-z)<radius*.94&&t.d<d*.88)list.splice(h,1)
          }
          list.push(a)
        }
      this.pending.push(a)
    }
    const n=Math.ceil(radius/S)+1
    for(let i=i0-n;i<=i0+n;i++)for(let j=j0-n;j<=j0+n;j++){
      const u=S*(i+.5),v=S*(j+.5),k=index(i,j)
      const r=Math.hypot(x-u,z-v)
      if(k!==base&&r>radius+(kind?.33+noise(i,j)*.33:0))continue
      const a=Math.floor(i/N),b=Math.floor(j/N),id=index(a,b)
      if(!this.patches.has(id))this.patches.set(id,{tiles:[]})
      const part=this.patches.get(id);affected.add(part)
      if(this.cuts.has(k))continue
      const h=bankLevel(u,v)
      this.mask.image.data[k]=Math.round(h*7)+22
      const entry={i,j,u,v,h,shattered:!kind,soil,asphalt}
      this.cuts.set(k,entry);part.tiles.push(entry);tiles.push(entry)
    }
    if(tiles.length){
      for(let j=j0-n;j<=j0+n;j++){
        const l=index(i0-n,j)&~3,r=(index(i0+n,j)+4)&~3
        this.mask.addUpdateRange(l,r-l)
      }
      this.mask.needsUpdate=true
    }
    for(const section of affected)this.rebuild(section)
    const r=seeded(base^kind),count=Math.min([6,15,26,46][kind],tiles.length*6)
    for(let j=0;j<count;j++){
      const {u,v,h}=tiles[Math.floor(r(0,tiles.length))]
      const a=r(0,Math.PI*2),w=r(.13,.42)*(kind?1:.64)
      const size=V(w,r(.046,.109),r(.12,.33))
      const chip={p:V(u+r(-.21,.21),h+.099,v+r(-.21,.21)),q:Q(0,a),parts:[],s:size,trim:true,masonry:true}
      s.batch.add(chip,'cast',soil?0x674d3c:asphalt?0x625f59:j%3===0?0x735842:j%2?0xc6bba8:0xaea594,size,V(),Q(),'fracture'+(j%3))
      const vel=V(u-x+r(-.31,.31),0,v-z+r(-.31,.31)).normalize().multiplyScalar(r(.53,1.2)*(kind?radius:.65))
      vel.y=r(1.2,3.2)+kind*1.36
      s.rubble.throw(chip,vel,V(r(-6,6),r(-3,3),r(-7,7)))
    }
    if(!kind)s.fx.dust(p,3,1,.32)
    return true
  }
  rebuild(section){
    const pos=[],col=[],uv=[],idx=[],caps=[]
    const vertex=(x,z,y,c)=>{
      pos.push(x,y,z);col.push(c.r,c.g,c.b);uv.push(x*.67,z*.67)
    }
    for(const {i,j,u,v,shattered,soil,asphalt} of section.tiles){
      const corner=pos.length/3
      for(let a=0;a<3;a++)for(let b=0;b<3;b++){
        const x=u+(a-1)*S/2,z=v+(b-1)*S/2
        const d=this.depth(x,z),h=bankLevel(x,z),r=noise(2*i+a,2*j+b)
        const c=new T.Color(d>.2?0x77573c:d>.022?0x926d4a:0x918673)
        c.multiplyScalar((.66+.8*r)/(1+d*.88))
        vertex(x,z,h+.029-d+Math.min(.083,d*.4)*(r-.53),c)
        if(a&&b){const k=corner+3*a+b;idx.push(k-4,k-3,k-1,k-1,k-3,k)}
      }
      const depth=this.depth(u,v)
      if(depth>.19||soil&&!shattered)continue
      // Cracked polygonal leaves of the original tile stand proud of the bed.
      const angle=noise(i,j)*6.28
      const ar=noise(i,13*j)*1.43-.72,br=noise(3*i,j)*1.45-.72
      const corners=[[-1,-1],[ar,-1],[1,-1],[1,br],[1,1],[-ar,1],[-1,1],[-1,-br]]
      for(let t=0;t<8;t++){
        const r=noise(i*8+t,j)
        if(r<(shattered?.08:.26+depth*3.4))continue
        const c=new T.Color(asphalt?0x474b4f:t%2?0xd6d7d3:0xcfd1cd).multiplyScalar((.97+r*.44)/(1+depth*12))
        const a=corners[t],b=corners[(t+1)%8],k=pos.length/3
        for(const [l,m] of [[.461*Math.cos(angle),.409*Math.sin(angle)],a,b]){
          const x=u+l*(.288+.012*r),z=v+m*(.288+.012*r)
          const y=bankLevel(x,z)+.045-this.depth(x,z)+r*(1.46-Math.abs(l)*.45-Math.abs(m)*.41)*(shattered?.053:.124)
          vertex(x,z,y,c)
        }
        caps.push(k,k+2,k+1)
        const rim=new T.Color(0x655c4f)
        for(let h=k;h<k+3;h++){
          const j=k+(h-k+1)%3
          vertex(pos[h*3],pos[h*3+2],pos[h*3+1]-.091,rim)
          idx.push(h,h+3,j,j,h+3,j+3)
        }
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(col,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx.concat(caps));g.computeVertexNormals()
    g.addGroup(0,idx.length,0);if(caps.length)g.addGroup(idx.length,caps.length,1)
    if(section.mesh){section.mesh.geometry.dispose();section.mesh.geometry=g}
    else{
      const mesh=section.mesh=new T.Mesh(g,this.faces)
      mesh.receiveShadow=true;this.scene.add(mesh)
    }
  }
  // Refine just the affected triangles of the original Rapier meshes. Sharing
  // edge midpoints keeps wheel and character contacts smooth across the cut.
  flush(){
    if(!this.pending.length)return
    const cuts=this.pending.splice(0)
    // Extract coarse neighbourhoods on demand. Keep fine triangles out of
    // the campus-wide mesh so old craters cost nothing to re-bake elsewhere.
    const R=this.R
    for(const item of this.surfaces){
      const {c}=item
      if(!c)continue
      const box=hillColliders.get(c)
      if(box&&!cuts.some(({x,z,r})=>x+r+1>box.x0&&x-r-1<box.x1&&z+r+1>box.z0&&z-r-1<box.z1))continue
      const v=item.v??=Array.from(c.vertices()),indices=item.indices??=Array.from(c.indices())
      const mid=item.mid??=new Map()
      let changed=false
      for(const {x,z,r} of cuts){
        const inside=(a,b,d,pad)=>{
          const t=r+pad
          return Math.min(v[3*a],v[3*b],v[3*d])<x+t&&Math.max(v[3*a],v[3*b],v[3*d])>x-t&&
            Math.min(v[3*a+2],v[3*b+2],v[3*d+2])<z+t&&Math.max(v[3*a+2],v[3*b+2],v[3*d+2])>z-t
        }
        let near=false
        for(let j=0;j<indices.length;j+=3){
          if(inside(indices[j],indices[j+1],indices[j+2],.53)){near=true;break}
        }
        if(!near)continue
        const part={v:[],indices:[],x,z,r:r+15},local=new Map()
        const take=i=>{
          if(!local.has(i)){local.set(i,part.v.length/3);part.v.push(v[i*3],v[i*3+1],v[i*3+2])}
          part.indices.push(local.get(i))
        }
        let write=0
        const edge=(a,b)=>sq(v[3*a]-v[3*b])+sq(v[3*a+2]-v[3*b+2])
        for(let j=0;j<indices.length;j+=3){
          const a=indices[j],b=indices[j+1],d=indices[j+2]
          if(!inside(a,b,d,6)){
            indices[write++]=a;indices[write++]=b;indices[write++]=d;continue
          }
          changed=true
          const ab=edge(a,b),bd=edge(b,d),da=edge(d,a)
          if(Math.max(ab,bd,da)<64){take(a);take(b);take(d);continue}
          const [l,h,o]=ab>=bd&&ab>=da?[a,b,d]:bd>=da?[b,d,a]:[d,a,b]
          const k=Math.min(l,h)*16777216+Math.max(l,h)
          if(!mid.has(k)){
            mid.set(k,v.length/3)
            for(let i=0;i<3;i++)v.push((v[l*3+i]+v[h*3+i])*.5)
          }
          const m=mid.get(k)
          indices.push(l,m,o,m,h,o)
        }
        indices.length=write
        if(part.indices.length)this.sections.push(part)
      }
      if(!changed)continue
      if(indices.length)c.setShape(new R.TriMesh(new Float32Array(v),new Uint32Array(indices),R.TriMeshFlags.FIX_INTERNAL_EDGES))
      else{this.s.world.removeCollider(c,false);item.c=null}
    }
    for(const item of this.sections){
      if(item.c&&!cuts.some(a=>Math.abs(a.x-item.x)<item.r+a.r&&Math.abs(a.z-item.z)<item.r+a.r))continue
      const c=item.c
      const v=item.v??=Array.from(c.vertices()),indices=item.indices??=Array.from(c.indices())
      const mid=item.mid??=new Map()
      let changed=false
      function midpoint(a,b){
        const key=Math.min(a,b)*16777216+Math.max(a,b)
        if(mid.has(key))return mid.get(key)
        const k=v.length/3
        mid.set(key,k)
        for(let i=0;i<3;i++)v.push((v[a*3+i]+v[b*3+i])*.5)
        return k
      }
      const edge=(a,b)=>sq(v[3*a]-v[3*b])+sq(v[3*a+2]-v[3*b+2])
      for(const {x,z,r} of cuts){
        const size=r+.52
        for(let j=0;j<indices.length;j+=3){
          const a=indices[j],b=indices[j+1],d=indices[j+2]
          if(z<700&&Math.max(v[a*3+1],v[b*3+1],v[d*3+1])<-.05)continue
          if(Math.min(v[a*3],v[b*3],v[d*3])>x+size||Math.max(v[a*3],v[b*3],v[d*3])<x-size||
             Math.min(v[a*3+2],v[b*3+2],v[d*3+2])>z+size||Math.max(v[a*3+2],v[b*3+2],v[d*3+2])<z-size)continue
          changed=true
          const ab=edge(a,b),bd=edge(b,d),da=edge(d,a)
          if(Math.max(ab,bd,da)<.656*.656)continue
          const [l,h,o]=ab>=bd&&ab>=da?[a,b,d]:bd>=da?[b,d,a]:[d,a,b]
          const m=midpoint(l,h)
          indices[j]=l;indices[j+1]=m;indices[j+2]=o
          indices.push(m,h,o);j-=3
        }
      }
      if(!changed&&c)continue
      const pos=new Float32Array(v)
      for(let i=0;i<v.length;i+=3)if(v[i+1]>=-.05||v[i+2]>700)pos[i+1]-=this.depth(v[i],v[i+2])
      const tri=new Uint32Array(indices)
      if(c)c.setShape(new R.TriMesh(pos,tri,R.TriMeshFlags.FIX_INTERNAL_EDGES))
      else item.c=this.s.world.createCollider(R.ColliderDesc.trimesh(pos,tri,R.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(.86))
    }
  }
}
