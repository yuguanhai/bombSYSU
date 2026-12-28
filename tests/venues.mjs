import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,snap,photo,key,aim})=>{
  for(const [keyCode,name] of [['a','arena'],['t','regular'],['e','lecture']]){
    await key('b');await key(keyCode);await tick(29)
    const info=await p.evaluate(()=>{
     const {sim:s}=demo,p=s.player.translation()
     const tile=[...s.rooms.cells.values()].find(o=>Math.abs(o.origin.x-p.x)<o.tile.s.x/2&&Math.abs(o.origin.z-p.z)<o.tile.s.z/2&&!o.tile.floor)
     return [p,document.getElementById('notice').textContent,tile?.stuff.filter(o=>o.tread).length,tile?.stuff.filter(o=>o.shape==='classPair').length]
    })
    console.log(name,info)
    await p.evaluate(()=>demo.from(...demo.cam.position.toArray(),...demo.cam.getWorldDirection(demo.cam.position.clone()).multiplyScalar(9).add(demo.cam.position).toArray()))
    await snap(name)
    if(name==='lecture')await photo('lecture-side',101.82,8.01,-218.12,105.04,7.93,-213.25)
    if(name==='regular')await photo('ordinary-front',110.33,8.11,-168.13,112.22,7.58,-173.4)
    if(name==='arena'){
      await photo('stadium-side',5,8.6,209,-9,8,189)
      const heights=await p.evaluate(()=>{
        const s=demo.sim,q=demo.cam.position.clone().set(-9,5,191)
        return [1,-1].map(y=>s.aim(q,q.clone().set(0,y,0),30)?.timeOfImpact)
      })
      console.log('vertical spans',heights)
      assert(heights[0]>18&&heights[1]<1)
    }else{assert(info[3]>=4);assert.equal(info[2]>0,name==='lecture')}
  }
})
