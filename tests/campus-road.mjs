import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,snap})=>{
  await p.evaluate(()=>{demo.reset(4);demo.tick(3)})
  const report=await p.evaluate(()=>{
     const sim=demo.sim,r=[]
     const route=[
       // Public teaching wing, library east side and gymnasium loop.
       [102,-280],[72,-282],[57.3,-260.6],[44.8,-260.6],[44.7,-189],[44.7,-53.2],
       [54,-53.2],[54.1,76.8],[21.1,76.8],[21.1,107.2],[32.3,107.2],[32.4,257.9],
       // Walk around the south guardhouse. Cross both carriageways by the
       // mapped traffic islands, then follow the residential side pavement.
       [-50.2,258],[-60.9,267],[-60.9,286],[-69,292],[-69,304.5],[-79.2,307.1],
       [-108.3,318.7],[-105.9,324.7],[-101.4,335.2],[-98.4,342],[-94,352.1],
       [-91.9,357.5],[-94.8,363.8],[-97.3,369.8],[-141.6,400.6],
       [-135.2,471.6],[-190.5,475.7],[-197.5,474.7],[-208.9,471.1],
       [-214.7,468.4],[-223.6,461.7],[-246,483],[-280,515]]
     demo.bike.toggle(sim,0,()=>{})
     const v=demo.cam.position.clone()
     for(const [x,z] of route){
       let reached=false
       for(let j=0;j<1450;j++){
         const p=sim.player.translation(),d=Math.hypot(x-p.x,z-p.z)
         if(d<.76){reached=true;break}
         v.set(x-p.x,0,z-p.z).normalize()
         sim.drive=Math.min(15,Math.max(1.6,d*4))
         sim.step(v,false,false)
       }
       const a=sim.player.translation()
       r.push([reached,x,z,Math.round(a.x*10)/10,Math.round(a.z*10)/10,sim.structure.length])
       if(!reached)break
     }
     demo.bike.toggle(sim,0,()=>{});demo.tick(3);demo.target(-278,5,540)
     return r
  })
  console.log(report)
  await snap(process.argv[2]?'alignment-route':'crossCampus')
  assert.ok(report.every(a=>a[0]))
},{free:false,file:process.argv[2]?.startsWith('--')?undefined:process.argv[2]})
