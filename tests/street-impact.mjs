import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,snap,photo,key,aim})=>{
  for(const side of ['horizontal','vertical']){
  await p.evaluate(()=>{demo.reset(6);demo.tick(4)})
  await key('b');await key('u')
  const site=await p.evaluate(()=>{
    const {sim:s,cam}=demo
    const b=s.plots[94]
    const all=b.pieces.filter(o=>o.pier&&o.s.z>.6&&o.s.y>2.61)
    const hit=all.find(o=>{
      const v=cam.position.clone().set(0,0,1).applyQuaternion(o.q)
      const eye=o.p.clone().addScaledVector(v,2.4)
      return s.aim(eye,v.negate(),3)?.collider===o.collider
    })
    if(!hit)throw Error('no outdoor pier among '+all.length)
    const n=cam.position.clone().set(0,0,1).applyQuaternion(hit.q)
    const eye=hit.p.clone().addScaledVector(n,2.45)
    demo.strategy.travel(['柱子',eye.x,eye.z,...hit.p.toArray()])
    demo.tick(6);demo.target(...hit.p.toArray())
    window.post=hit
    return [b.name,all.length,hit.p,hit.s]
  })
  console.log('pier',site)
  const prefix=side
  await key('2');await snap(prefix+'-before');await key(side==='vertical'?'Shift+Enter':'Enter');await tick(70);await snap(prefix+'-after')
  const state=await p.evaluate(()=>[post.state,post.parts.length,post.body?.isValid()||false,demo.strategy.contract.feedback])
  console.log('strike',state);assert.deepEqual(state.slice(0,3),['gone',0,false])
  }
  const pose=await p.evaluate(()=>{
     const {sim:s,cam}=demo
     for(const bus of s.scenery.items.filter(o=>o.kind==='bus')){
       const v=cam.position.clone().set(Math.sin(bus.yaw),0,Math.cos(bus.yaw))
       const t=cam.position.clone().set(bus.x,bus.y+2.43,bus.z).addScaledVector(v,1.35)
       const eye=t.clone().addScaledVector(v,9)
       if(!s.permitted(eye)||!s.permitted(t))continue
       demo.strategy.travel(['站牌',eye.x,eye.z,...t.toArray()]);demo.tick(5);demo.target(...t.toArray())
       const dir=cam.getWorldDirection(v),c=s.aim(cam.position,dir,20)?.collider
       if(bus.shapes.includes(c)){window.bus=bus;window.parts=[...bus.shapes];return [...cam.position.toArray(),...t.toArray()]}
     }
  })
  assert(pose)
  await photo('bus-before',...pose);await key('1');await key('Enter');await tick(180)
  await photo('bus-after',...pose)
  const broken=await p.evaluate(()=>[bus.charred,parts.some(o=>o.isValid()),bus.parts.length,demo.sim.scenery.moving.size])
  console.log('bus',pose,broken);assert(broken[0]&&!broken[1]&&broken[2]>18&&broken[3]===0)
  await p.evaluate(()=>{demo.reset(6);demo.tick(4)})
  assert(await p.evaluate(()=>bus.shapes.length===parts.length&&bus.shapes.every(o=>o.isValid())&&!bus.charred))
})
