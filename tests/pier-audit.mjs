import {lab,stream,V} from './lab.mjs'
import assert from 'node:assert/strict'
const s=lab(),seen=new Set(),miss=[],other=new Set()
let cases=0,extras=0,covered=0
for(const plot of s.plots){
 if(seen.has(plot.id))continue
 stream(s,plot.cx,plot.cz,Math.max(37,Math.hypot(plot.w,plot.d)*.5+8))
 s.world.step()
 for(const b of s.plots)if(b.pieces.length&&!seen.has(b.id)){
   seen.add(b.id)
   for(const o of b.pieces)if(o.pier){
     cases++;other.add(b.id)
     const forward=V(0,0,1).applyQuaternion(o.q)
     let ok=false
     for(const y of [0,-o.s.y*.36,.31])for(const sign of [-1,1]){
       const eye=o.p.clone().addScaledVector(forward,sign*(o.s.z/2+.07));eye.y+=y
       if(s.aim(eye,forward.clone().multiplyScalar(-sign),.28)?.collider===o.collider)ok=true
     }
     if(!ok)miss.push([b.id,o.p])
   }
   for(const p of b.projections||[]){extras++;if(p.o.collider?.isValid())covered++}
 }
}
console.log('sites',seen.size,'pier sites',other.size,'direct',cases,'extended',extras,covered,'misses',miss.length,miss.slice(0,3))
assert.equal(seen.size,s.plots.length);assert(cases>200&&extras>0&&covered===extras);assert.equal(miss.length,0)
