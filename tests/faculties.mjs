import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,errors})=>{
  await p.evaluate(()=>{demo.reset(6);demo.tick(3)})
  const results=await p.evaluate(()=>{
     const {sim:s,bike,strategy}=demo,vector=(x=0,y=0,z=0)=>demo.cam.position.clone().set(x,y,z)
     const out=[]
     for(const [name,x,z,a,b] of [['east',161.4,-508.15,151,-508.15],['south',94.5,-459,94.5,-473],['pharmacy',203.85,-489,203.85,-507.4]]){
       for(const ride of [false,true]){
         strategy.travel([name,x,z,a,1.7,b])
         const n=vector(a-x,0,b-z).normalize()
         if(ride)bike.toggle(s,0,()=>{})
         const riding=s.riding,points=[]
         for(const dir of [1,-1]){
           const d=n.clone().multiplyScalar(dir)
           let reached=false
           for(let t=0;t<305;t++){
             const pos=s.player.translation()
             const left=dir===1?(a-pos.x)*d.x+(b-pos.z)*d.z:(x-pos.x)*d.x+(z-pos.z)*d.z
             if(left<.41){reached=true;break}
             if(ride)s.drive=Math.min(7,left*3)
             s.step(d,false,false)
           }
           const q=s.player.translation()
           points.push([reached,+q.x.toFixed(2),+q.y.toFixed(2),+q.z.toFixed(2)])
         }
         if(ride)bike.toggle(s,0,()=>{})
         out.push({name,ride,riding,points})
       }
     }
     return out
  })
  console.log(JSON.stringify(results))
  const destruction=await p.evaluate(()=>{
     const {sim:s,strategy}=demo,v=(...a)=>demo.cam.position.clone().set(...a)
     strategy.travel(['入口',168,-477,165,7.2,-494])
     const hits=[]
     for(const [id,x,y,z] of [[39,163,9,-494],[102,155.6,3.78,-508.15],[103,203.9,3.52,-499.52]]){
       const b=s.plots[id],start=b.pieces.filter(o=>o.state==='fixed')
       s.detonate(v(x,y,z),v(0,0,1),true)
       for(let k=0;k<170;k++)s.step(v(0,0,0),false,false)
       hits.push({id,parts:b.pieces.length,damage:start.filter(o=>o.state!=='fixed').length})
     }
     return hits
  })
  console.log(destruction,errors)
  assert.ok(destruction.every(o=>o.damage>0&&o.damage<o.parts*.35))
  assert.ok(results.every(r=>r.ride===r.riding&&r.points.every(p=>p[0])))
},{free:false})
