import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,photo,key,aim})=>{
  const go=async dest=>{await key('b');await key(dest);await tick(15)}
  const ready=async()=>p.evaluate(()=>{
     const {rubble:r,spoil:m,dynamic:d,collapse:c}=demo.sim
     return {active:[r.moving.size,r.coasting.size,d.size,c.size],piles:m.piles.size,static:m.archived,merged:m.merged,rest:r.resting.size}
  })
  const ruins=()=>p.evaluate(()=>{
    const {sim:s}=demo,m=s.spoil,g=[]
    for(const [id,a] of m.piles){
      if(Math.hypot(a.p.x+9,a.p.z+19)>52)continue
      g.push([id,a.volume,a.p.x,a.p.y,a.p.z,a.height,a.stored?.length??a.parts.length])
    }
    const show=[...m.piles.values()].filter(a=>Math.hypot(a.p.x+9,a.p.z+19)<52&&a.parts.length).length
    return {data:g.sort((a,b)=>a[0]-b[0]),show}
  })
  const fire=async(x,y,z)=>{await aim(x,y,z);await key('Enter')}
  await go('5')
  await key('4')
  await fire(-9,13,-19)
  await tick(1260)
  const a=await ready(),first=await ruins()
  console.log('first',a,first.show)
  assert.ok(a.static>0&&first.show>10)
  assert.deepEqual(a.active,[0,0,0,0])
  const camera=[-18,10.4,-52,-9,9,-25]
  await photo('ruin-before-trip',...camera)
  await photo('ruin-high',-8,28,-45,-9,6,-24)
  await photo('ruin-detail',-19,8.7,-44,-6,7.3,-33)
  await photo('ruin-ground',-2,9.5,-51,-6,8,-21)
  await go('9')
  assert.equal((await ruins()).show,0)
  await key('4')
  await fire(-20,10,806)
  await tick(480)
  await go('8')
  await fire(-108,9,469)
  await tick(700)
  const b=await ready()
  console.log('away',b)
  assert.ok(b.piles>a.piles&&b.piles>96&&b.merged>a.merged)
  assert.deepEqual((await ruins()).data,first.data)
  await go('5')
  await tick(28)
  await photo('ruin-after-trip',...camera)
  assert.deepEqual(await ruins(),first)
  assert.ok(await p.evaluate(()=>[...demo.sim.batch.pools.values()].every(a=>a.slots.length===a.mesh.count&&a.slots.every((o,i)=>o.idx===i))))
  const final=await ready()
  assert.deepEqual(final.active,[0,0,0,0])
  await key('r');await tick(9)
  const cleared=await ready()
  assert.equal(cleared.static+cleared.piles+cleared.rest,0)

  console.log('Ground heaps restored after two more demolition sites, clean reset OK',first.show)
})
