import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,photo,key,aim})=>{
  await key('b');await key('o');await tick(4)
  const lookup=()=>p.evaluate(()=>{
    const {sim:s,fx}=demo
    const byKind=list=>Object.fromEntries([...new Set(list.map(a=>a.kind))].map(k=>[k,list.filter(a=>a.kind===k).length]))
    return {broken:byKind([...s.scenery.broken].filter(o=>o.work)),moving:s.scenery.moving.size,shots:s.shots,hits:s.hits,fires:fx.fires.list.length,engines:fx.fires.list.filter(o=>o.fuel==='vehicle').length}
  })
  const at=async (...coords)=>p.evaluate(coords=>demo.strategy.travel(['现场',...coords]),coords)
  const pos=(u,v)=>[-235+.792624*u+.609711*v,829-.609711*u+.792624*v]
  const target=(u,v,y)=>[pos(u,v)[0],y,pos(u,v)[1]]
  // Keep the arrival view. The centre shot must hit the closed gate.
  await key('Enter');await tick(95)
  const gate=await lookup()
  console.log('gate',gate);assert(gate.broken.gateLeaf>=2&&gate.shots===1)
  await photo('breach',...target(89,-17.5,1.7),...target(52,-18,2.25))
  await p.evaluate(()=>{
   const {cam}=demo
   demo.target(cam.position.x-79.2624,cam.position.y,cam.position.z+60.9711)
  })
  await key('x');await p.keyboard.down('w');await tick(146);await p.keyboard.up('w')
  const ride=await p.evaluate(()=>[demo.sim.riding,demo.state.pos])
  console.log('ride',ride)
  assert(ride[0]&&ride[1].x< -186)
  await key('x')
  await at(...pos(67,-22),...target(49,-34,1.86));await tick(5)
  await aim(...target(49,-34,1.86));await key('Enter');await tick(48)
  await photo('rig-hit',...target(62,-20,3.41),...target(49,-34,5.3))
  const rig=await lookup();console.log('hit',rig)
  assert(rig.broken.drill&&rig.engines>0)
  await tick(154)
  await photo('rig-wreck',...target(56,-27,2.6),...target(49,-34,1.64))
  const before=await lookup()
  assert(before.moving===0&&before.fires>0)
  const test=await p.evaluate(()=>{
   const s=demo.sim,v=(x,y,z)=>demo.cam.position.clone().set(x,y,z)
   const list=s.scenery.items.filter(o=>o.work)
   const counts={}
   for(const k of ['pile','excavator','tipper','mixer','drill','hoarding','stock','soil','cone','guard','container']){
     const o=list.find(o=>o.kind===k&&!o.charred)
     const hit=o.shapes[0]
     if(!s.scenery.direct(hit,v(o.x+2,o.y+1,o.z),true))throw Error('unreachable '+k)
     counts[k]=!hit.isValid()&&o.charred&&o.shapes.length===0&&!!o.motion?.length
   }
   demo.tick(200)
   return counts
  })
  console.log('direct',test);assert(Object.values(test).every(Boolean))
  await p.evaluate(()=>{
   const {sim:s,cam}=demo
   const list=s.scenery.items.filter(o=>o.work&&!o.charred)
   for(let j=0;j<40;j++){
     const o=list[(17*j)%list.length]
     s.detonate(cam.position.clone().set(o.x,1.34,o.z),cam.position.clone().set(0,1,0),true)
     if(j%4===3)demo.tick(5)
   }
   demo.tick(460)
  })
  const volley=await lookup()
  console.log('volley',volley)
  assert(volley.moving===0&&volley.hits>=42)
  await photo('yard-wreck',...target(45,-16,6.2),...target(26,4,1.4))
  await p.evaluate(()=>{demo.reset(6);demo.tick(4)})
  await key('b');await key('o');await tick(4)
  assert.deepEqual((await lookup()).broken,{})
  assert(await p.evaluate(()=>demo.sim.scenery.items.filter(o=>o.work).every(o=>o.shapes.length===o.boxes.length&&o.shapes.every(c=>c.isValid()))))
  // Aim the heavy hammer from the adjacent gap at the exposed pile.
  await at(...pos(22.2,12),...target(19.78,12,.15));await tick(5)
  await key('4');await aim(...target(19.78,12,.15));await key('Enter');await tick(96)
  const hammered=await lookup()
  console.log('hammer',hammered)
  assert.equal(hammered.broken.pile,1)
  assert.equal(await p.locator('#percent').textContent(),'1')
})
