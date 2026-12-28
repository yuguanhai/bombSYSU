import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,photo})=>{
  const result=await p.evaluate(()=>{
   const {sim:s,cam,strategy}=demo
   const pos=(u,v)=>[-235+.792624*u+.609711*v,829-.609711*u+.792624*v]
   const V=(x,y,z)=>cam.position.clone().set(x,y,z)
   const relocate=([x,z])=>{
     strategy.travel(['试走',x,z,x+6,1.7,z+8])
     demo.tick(8)
     return s.player.translation().y
   }
   const start=relocate(pos(22.2,12))
   const direction=V(.609711,0,.792624)
   for(let j=0;j<125;j++)s.step(direction,false,false)
   const a=s.player.translation()
   const distance=(a.x+235)*.609711+(a.z-829)*.792624-12
   const [x,z]=pos(27,12)
   const base=relocate([x,z])
   const blast=(x,z)=>{
     s.detonate(V(x,s.site.spawnY(x,z)-.9,z),V(0,1,0),true)
     demo.tick(158)
     return s.excavation.depth(x,z)
   }
   const depth=blast(x,z)
   const after=s.player.translation().y
   const cold=s.excavation.surfaces.filter(o=>!o.v).length
   const trees=s.scenery.items.filter(o=>o.kind==='tree'&&o.y>14)
   trees.sort((a,b)=>b.y-a.y)
   const t=trees[0]
   const hill=blast(t.x,t.z)
   return {start,cold,rim:a.y,distance,base,depth,after,hill,trees:trees.length,tree:t.charred,peak:[t.x,t.y,t.z]}
  })
  console.log(result)
  const [x,y,z]=result.peak
  await photo('hill-crater',x+5,y+4.5,z+2,x,y-.7,z)
  await photo('pit-crater',-210,3.2,830,-206,-2,822)
  assert(result.cold>=4)
  assert(result.start<-.8&&result.rim>.8&&result.distance>7)
  assert(result.base<-.8&&result.depth>.8&&result.after<result.base-.5)
  assert(result.hill>.8&&result.tree&&y>20)
})
