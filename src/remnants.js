import * as T from 'three'
import {V,Q,seeded,clamp,shapes} from './graphics.js'

// Each pattern rises from a solid transom to a broken edge. Some intervals
// are empty. The two faces and the bevels use a common cut so nothing floats.
const g=seeded(445168)
for(let k=0;k<5;k++){
  const pos=[],uv=[],n=15+k
  const tri=(a,b,c)=>{for(const p of [a,b,c]){pos.push(...p);uv.push(p[0]+.5,p[1])}}
  let prev
  const side=k%2?1:-1
  for(let i=0;i<=n;i++){
    const x=((i===0||i===n)?i:i+g(-.32,.32))/n-.5
    const envelope=Math.max(.04,1-Math.abs(x+.29*side)*1.61)
    const h=(g()<.52?g(.012,.29):g(.23,1.08))*envelope
    const u=x+g(-.05,.05)*h
    const section=[[x,-.04,.5],[u,h,.37],[u,h,-.42],[x,-.04,-.5]]
    if(prev&&g()>.134){
      for(let m=0;m<3;m++){
        tri(prev[m],section[m],section[m+1]);tri(prev[m],section[m+1],prev[m+1])
      }
    }
    prev=section
  }
  const geo=shapes['glassRip'+k]=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.computeVertexNormals()
}
const yAxis=V(0,1,0)
export function brokenWindow(s,o){
  if(o.s.x<.51||o.s.y<.58||o.s.z>.31||s.ripCount>14)return
  const r=s.skinRandom
  for(const a of o.sill===o.lintel?[o.sill]:[o.sill,o.lintel]){
    if(a?.state!=='fixed'||(a.scars||0)>=4||Math.abs(o.q.dot(a.q))<.972)continue
    const p=o.home.clone().sub(a.home).applyQuaternion(a.q.clone().invert())
    const sign=Math.sign(p.y)
    if(!sign||Math.abs(Math.abs(p.y)-.5*(o.s.y+a.s.y))>.22||Math.abs(p.z)>.44)continue
    const width=Math.min(a.s.x-Math.abs(p.x)*2,o.s.x)
    if(width<.46)continue
    a.scars=(a.scars||0)+1;s.ripCount++
    const lip=a.s.y*.5*sign
    const edge=V(p.x,lip,clamp(p.z,-a.s.z*.45,a.s.z*.45))
    const height=Math.min(r(.49,1.16),o.s.y*r(.08,.57))
    const q=Q(r(-.09,.09),0,sign<0?Math.PI:0)
    s.batch.add(a,'edgeGlass',r()<.5?0x728c92:0xd2dfdb,V(width,height,.037),edge,q,'glassRip'+Math.floor(r(0,5)))
    s.batch.add(a,'metal',0x3c484b,V(width,.072,.109),edge,Q())
    if(r()<.66&&width>1.32){
      // The broken mullion is still fastened at one end. Its other end kinks,
      // leaving a clear passage through the middle of the shattered window.
      const base=edge.clone().add(V(r(.21,.45)*width*(r()<.5?-1:1),0,0))
      const v=V(r(-.11,.11),sign*height*r(.57,.92),r(-.21,.19))
      const add=(start,v)=>s.batch.add(a,'metal',0x495053,V(.058,v.length()+.025,.083),start.clone().addScaledVector(v,.5),Q().setFromUnitVectors(yAxis,v.clone().normalize()))
      add(base,v);add(base.add(v),V(r(-.38,.32),sign*r(.12,.37),r(-.42,.37)))
    }
  }
}

// Keep the stain local to the contact face. Long slabs must not get the
// same wall-sized, centred crack as a narrow pier or an entire row of trim.
export function surfaceDamage(s,o,source){
  if(o.cracked||o.kind==='window'||o.hp>o.maxHp*.805||o.hp<=0)return
  const r=s.skinRandom,p=source.clone().sub(o.home).applyQuaternion(o.q.clone().invert())
  const {x,y,z}=o.s,post=o.kind==='post',slab=o.kind==='slab'
  const xFace=post&&Math.abs(p.x)>Math.abs(p.z)
  const side=slab?Math.sign(p.y)||1:xFace?Math.sign(p.x)||1:Math.sign(p.z)||1
  const w=xFace?z:x,h=slab?z:y
  const ratio=clamp(1-o.hp/o.maxHp)
  const a=Math.min(w,(slab?3.71:1.74)+ratio*2.24),b=Math.min(h,1.42+ratio*2.34)
  const u=clamp(xFace?p.z:p.x,(a-w)*.5,(w-a)*.5)
  const v=clamp(slab?p.z:p.y,(b-h)*.5,(h-b)*.5)
  const center=slab?V(u,side*(y*.5+.009),v):xFace?V(side*(x*.5+.009),v,u):V(u,v,side*(z*.5+.01))
  const q=slab?Q(-side*Math.PI/2):xFace?Q(0,side*Math.PI/2):Q(0,side>0?0:Math.PI)
  o.cracked=true
  s.batch.add(o,'crack',0xffffff,V(a,b,1),center,q,'plane')
  if(!post||ratio<.33)return
  const coord=(du,dv,d)=>V(du,dv,d).applyQuaternion(q).add(center)
  for(let j=-1;j<=1;j++){
    const y0=clamp(j*.23,-b*.26,b*.26)
    s.batch.add(o,'cast',j?0x686158:0x494039,V(w*r(.67,1.06),Math.min(.525,b*.48),.129),coord(r(-.05,.05),y0,-.033),q.clone().multiply(Q(.079,0,r(-.43,.4))),'fracture'+Math.floor(r(0,5)))
  }
  for(const sign of [-1,1]){
    const start=coord(sign*.09,-b*.155,-.035)
    const mid=coord(sign*r(.042,.136),-.039,r(.046,.118))
    const end=coord(sign*.092,b*.155,-.034)
    for(const p of [start,end]){
      const vec=mid.clone().sub(p)
      s.batch.add(o,'iron',0x5b3622,V(.028,vec.length(),.028),p.clone().lerp(mid,.5),Q().setFromUnitVectors(yAxis,vec.normalize()),'cylinder')
    }
  }
}
