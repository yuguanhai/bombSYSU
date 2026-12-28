import * as T from 'three'
import {V,Q} from './graphics.js'

// Insets and decorative piers can extend well beyond the host's collider.
// Test their visible surfaces for tools without adding rigid contacts between
// adjacent storeys. A hit belongs to the original destructible member.
const pos=V(),size=V(),q=Q(),ray=new T.Ray(),point=V(),box=new T.Box3()
export function indexProjections(b){
  b.projections=[]
  for(const o of b.pieces)for(const part of o.parts){
    if(part.pool.shape!=='box'&&part.pool.shape!=='cylinder')continue
    part.local.decompose(pos,q,size)
    if(size.y<1.24||size.x<.128||size.z<.12||size.x>3.6||size.z>4.2)continue
    if(Math.abs(pos.x)+size.x/2<o.s.x/2+.06&&Math.abs(pos.z)+size.z/2<o.s.z/2+.06&&Math.abs(pos.y)+size.y/2<o.s.y/2+.06)continue
    const center=pos.clone().applyQuaternion(o.q).add(o.p)
    const inv=o.q.clone().multiply(q).invert()
    b.projections.push({o,center,inv,half:size.clone().multiplyScalar(.499)})
  }
}
export function detailHit(plots,eye,dir,range,hit){
  let span=Math.min(50,hit?.timeOfImpact??range)
  for(const b of plots){
    if(!b.projections?.length||Math.abs(b.cx-eye.x)>span+b.w/2+9||Math.abs(b.cz-eye.z)>span+b.d/2+9)continue
    for(const {o,center,inv,half} of b.projections){
      if(o.state!=='fixed'||Math.abs(center.x-eye.x)>span+4||Math.abs(center.z-eye.z)>span+4)continue
      ray.origin.subVectors(eye,center).applyQuaternion(inv)
      ray.direction.copy(dir).applyQuaternion(inv)
      box.max.copy(half);box.min.copy(half).negate()
      if(!ray.intersectBox(box,point))continue
      const t=point.distanceTo(ray.origin)
      if(t>=span)continue
      const n=point.clone().divide(half),a=Math.abs(n.x),c=Math.abs(n.y)
      const axis=a>c&&a>Math.abs(n.z)?'x':c>Math.abs(n.z)?'y':'z'
      const normal=V();normal[axis]=Math.sign(n[axis]);normal.applyQuaternion(q.copy(inv).invert())
      hit={timeOfImpact:t,normal,collider:o.collider};span=t
    }
  }
  return hit
}
