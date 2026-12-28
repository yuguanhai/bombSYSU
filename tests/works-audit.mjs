import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,key})=>{
  await key('b');await key('o');await tick(4)
  const audit=await p.evaluate(()=>{
     const s=demo.sim
     const items=s.scenery.items.filter(o=>o.work),collide=new Set(),bad=[],stats={}
     const tag=o=>o.kind+'@'+Math.round(o.x)+','+Math.round(o.z)
     for(const o of items){
       stats[o.kind]=(stats[o.kind]||0)+1
       if(!s.permitted(o)||!o.shapes.length||!o.parts.length)bad.push(tag(o))
       for(const c of o.shapes){
         s.world.intersectionsWithShape(c.translation(),c.rotation(),c.shape,d=>{
           if(d===c)return true
           const f=s.scenery.at(d)
           if(f===o||d.shapeType()!==c.shapeType())return true
           const depth=c.contactCollider(d,0)?.distance
           if(depth<-.06)collide.add([tag(o),f?tag(f):'static '+JSON.stringify(d.translation())].sort().join(' & '))
           return true
         })
       }
     }
     return {stats,collide:[...collide],bad}
  })
  console.log(JSON.stringify(audit))
  assert.deepEqual(audit.collide,[])
  assert.deepEqual(audit.bad,[])
  assert.equal(audit.stats.pile,51)
  const {drill,excavator,mixer,tipper}=audit.stats
  assert.equal(drill+excavator+mixer+tipper,14)
})
