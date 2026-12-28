import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,photo,key,aim})=>{
  const start=()=>p.evaluate(()=>{demo.strategy.travel(['路面',-9,92,-9,0,89]);demo.tick(8)})
  const check=()=>p.evaluate(()=>{
     const {sim:s,cam}=demo,cut=s.excavation
     const ray=(x,z)=>s.aim(cam.position.clone().set(x,1,z),cam.position.clone().set(0,-1,0),9)?.timeOfImpact-1
     return [s.hits,s.shots,cut.cuts.size,s.player.translation().y,...[90.9,87,99,115].map(z=>[cut.depth(-9,z),ray(-9,z)])]
  })
  await start()
  await key('2');await aim(-9,0,90.9)
  await key('Enter');await tick(40)
  const h=await check();console.log('hammer',h)
  await photo('chipped',-10.4,1.03,92.37,-9,0,90.9)
  assert(h[2]>0&&h[4][0]===0&&Math.abs(h[4][1])<.05)
  await p.evaluate(()=>{
     const s=demo.sim,v=demo.cam.position.clone()
     for(const [z,heavy] of [[87,false],[99,true]])s.detonate(v.clone().set(-9,0,z),v.clone().set(0,1,0),heavy)
     s.callStrike(v.clone().set(-9,2,115),v.clone().set(0,-1,0))
     demo.tick(240)
  })
  assert(await p.evaluate(()=>[...demo.sim.excavation.patches.values()].every(o=>{
     const geo=o.mesh.geometry
     geo.computeBoundingBox()
     const b=geo.boundingBox
     return b.max.y<.28&&b.min.y>-3&&b.max.x-b.min.x<9.62&&b.max.z-b.min.z<9.62
  })), 'crater fragment outside its patch')
  const d=await check()
  console.log('blasts',JSON.stringify(d))
  await photo('crater',-13.12,2.77,103.9,-9,-.43,99)
  await photo('ground-side',-3,2.1,86.9,-9,0,89)
  await photo('ground-comparison',-21,12.8,100,-9,-1,100)
  await photo('ground-strike',-14,4,124,-9,-.58,114)
  for(let i=5;i<=7;i++){
    assert(Math.abs(d[i][0]-d[i][1])<.12)
    assert(d[i][0]>d[i-1][0]+.42)
  }
  const walk=await p.evaluate(()=>{
    const {sim:s,cam}=demo,q=cam.position.clone().set(0,0,1)
    const ys=[]
    for(let k=0;k<240;k++){s.step(q,false,false);ys.push(s.player.translation().y)}
    demo.tick(10)
    return [Math.min(...ys),s.player.translation()]
  })
  console.log('walk',walk)
  assert(walk[0]<-.16&&walk[1].z>103)
  await p.evaluate(()=>{demo.reset(6);demo.tick(5)})
  assert.equal((await check())[2],0)
})
