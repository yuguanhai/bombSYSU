import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,snap,aim})=>{
  for(const id of [0,1,2,3,4,5,6]){
  const data=await p.evaluate(id=>{
     demo.reset(id);demo.tick(6)
     const s=demo.sim,eye=demo.cam.position,targets=demo.strategy.contract.targets.map(o=>o.id)
     const hit=v=>{const ray=s.aim(eye,v);return [s.actors.get(ray?.collider?.handle)?.block,ray?.timeOfImpact]}
     const aim=hit(demo.cam.getWorldDirection(eye.clone()))
     const old=hit(eye.clone().set(63,4.5,-146).sub(eye).normalize())
     const visible=[]
     for(const b of s.plots.filter(b=>b.pieces.length)){
       for(const o of [b.pieces.find(o=>o.kind==='wall'&&o.floor===1),b.pieces.find(o=>o.kind==='wall'),b.pieces.find(o=>o.kind==='wall'&&o.floor===2)]){
         if(!o)continue
         const result=hit(o.p.clone().sub(eye).normalize())
         if(result[0]!=null){visible.push([result[0],o.p.toArray().map(n=>+n.toFixed(1))]);break}
       }
     }
     return JSON.stringify({id,targets,aim,old,eye:eye.toArray(),visible:visible.slice(0,6)})
  },id)
  const sample=JSON.parse(data)
  if(sample.targets.length)assert.ok(sample.targets.includes(sample.aim[0]),data)
  console.log(data);await snap('grade-start'+id)
  }
},{free:false})
