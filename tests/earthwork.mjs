import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,aim})=>{
  const report=await p.evaluate(()=>{
    const {sim:s,cam}=demo,v=cam.position.clone()
    const earth=s.excavation,zero=v.clone().set(0,0,0)
    const same=[],sweep=[]
    function punch(x,z,n,times){
      const now=performance.now()
      earth.hit(v.set(x,s.site.spawnY(x,z)-.9,z),n)
      earth.flush()
      times.push(performance.now()-now)
    }
    punch(-9,87,2,sweep)
    for(let i=0;i<300;i++)punch(-9,87,2,same)
    for(let i=0;i<52;i++)punch(-9+4*Math.sin(i*.5),87-i*1.83,2,sweep)
    punch(-9,-132,3,sweep)
    for(let i=0;i<6;i++)s.step(zero,false,false)
    const probe=(x,z)=>{
      const floor=s.site.spawnY(x,z)-.9
      return [floor,floor+1-s.aim(v.set(x,floor+1,z),zero.clone().set(0,-1,0),8)?.timeOfImpact]
    }
    const stats=arr=>[arr.length,arr.reduce((a,b)=>a+b)/arr.length,arr.sort((a,b)=>a-b)[Math.floor(arr.length*.95)],arr.at(-1)]
    return {same:stats(same),sweep:stats(sweep),grid:earth.cuts.size,shapes:earth.surfaces.map(o=>o.indices?.length/3),high:probe(-9,-132)}
  })
  console.log(report)
  assert(Math.abs(report.high[0]-report.high[1])<.17)
  assert(report.grid>500)
})
