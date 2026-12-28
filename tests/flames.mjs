import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,photo,key,aim,errors})=>{
  const read=()=>p.evaluate(()=>[demo.fx.fires.list.length,demo.fx.fires.flame.g.instanceCount,demo.fx.fires.glow.intensity,demo.sim.shots,demo.sim.hits])
  await key('b');await key('i');await tick(5)
  await key('1');await aim(-74.29,18.38,-188.91)
  await key('Enter');await tick(217)
  console.log('link deck',await read())
  await photo('burning-facade',-49.5,12.2,-186,-74,18,-189)
  assert((await read())[1]>0)
  await tick(300);console.log('after 8s',await read());assert((await read())[0]>0)
  await photo('fire-late',-56,12,-183,-74,18,-189)
  await tick(1460);assert.deepEqual((await read()).slice(0,3),[0,0,0])
  await p.evaluate(()=>{demo.reset(6);demo.tick(4)})
  await key('b');await key('e');await key('1');await tick(7)
  await aim(104.4,7.7,-218.18);await key('Enter');await tick(192)
  console.log('lecture room',await read())
  await photo('fire-room',104.43,8.38,-211.25,104.43,7.41,-218)
  assert((await read())[0]>0)
  await p.evaluate(()=>{
     const {sim:s,cam}=demo
     const tree=s.scenery.items.find(o=>o.kind==='tree'&&!o.charred&&s.permitted(o.p||o))
     s.detonate(cam.position.clone().set(tree.x,tree.y+1.27,tree.z),cam.position.clone().set(0,1,0))
     demo.tick(3)
  })
  assert(await p.evaluate(()=>demo.fx.fires.list.some(a=>a.fuel==='tree')))
  await p.evaluate(()=>{
     const {sim:s,cam}=demo
     for(let i=0;i<200;i++)demo.fx.ignite(s,cam.position.clone().set((i%10)*5,1,Math.floor(i/10)*5),cam.position.clone().set(0,1,0),3,true)
     demo.tick(6)
  })
  console.log('cap',await read());assert.equal((await read())[0],28)
  await p.evaluate(()=>{demo.reset(6);demo.tick(3)})
  assert.deepEqual(await read(),[0,0,0,0,0]);assert.deepEqual(errors,[])
})
