import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,photo,errors})=>{
  await p.evaluate(()=>{demo.strategy.travel(['游泳馆',-132,183,-155,5,183]);demo.tick(4)})
  const r=await p.evaluate(()=>{
    const s=demo.sim,b=s.plots[10],info={}
    for(const id of [48,49,50,60,61,62,63,64,102,103,10]){
       const a=s.plots[id]
       info[id]=[a.name,a.levels,a.h]
    }
    const wet=(x,z)=>z>157.91&&z<208.12&&(x>-211.35&&x< -190.8||x> -181.63&&x< -161.08)
    return {info,piers:b.pieces.filter(o=>o.kind==='post'&&wet(o.p.x,o.p.z)).length,wet:b.pieces.filter(o=>o.kind==='slab'&&o.floor===0&&wet(o.p.x,o.p.z)).length,
       doors:b.pieces.filter(o=>o.overhead&&o.s.y===.96).map(o=>o.p.toArray()),top:Math.max(...b.pieces.filter(o=>o.kind==='slab').map(o=>o.floor))}
  })
  console.log(JSON.stringify(r))
  for(const [id,b] of Object.entries(r.info))assert.equal(b[1],id==='10'?2:5)
  assert.equal(r.piers+r.wet,0);assert.equal(r.top,1)
  const poses={poolGate:[-121,2.31,186,-151,4,183],poolWide:[-124,14,141,-178,5,177],poolIn:[-170,2,155,-173,3,185],poolLane:[-185,2.8,156,-174,2.4,191],poolRoof:[-171,6,209,-172,2,183],
    labNorth:[-471,4,12,-477,8,58],labSouth:[-457,4,321,-468,9,273]}
  for(const [k,v] of Object.entries(poses))await photo(k,...v)
  const out=await p.evaluate(()=>{
    const s=demo.sim
    demo.strategy.travel(['池畔',-186,166,-170,3,175]);demo.tick(8)
    const pos=demo.cam.position.clone()
    s.detonate(pos.set(-172,9.55,167),pos.clone().set(0,-1,0),true);demo.tick(300)
    return [s.plots[10].pieces.length,demo.strategy.contract.broken,s.dynamic.size]
  })
  console.log('hall after hit',out)
  assert.ok(out[1]>0);assert.deepEqual(errors,[])
})
