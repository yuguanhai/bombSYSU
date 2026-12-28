import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,key,aim})=>{
  const log=[]
  await key('q')
  for(const [dest,x,y,z] of [[5,-9,16,-19],[4,66,12.5,-102],[9,-20,10,806],[8,-108,9,469],[2,232,11,-359],[3,-126,14,-149],[5,-9,16,-19]]){
    await key('b');await key(String(dest))
    await aim(x,y,z)
    await p.keyboard.down('Enter')
    const stats=await p.evaluate(([x,y,z])=>{
      const {sim}=demo
      let peak=0,maxBodies=0
      for(let i=0;i<60;i++){
        const width=Math.abs(demo.cam.position.z-z)>33
        const side=15*Math.sin(.4*i)
        demo.target(x+(width?side:0),y+5*Math.sin(.19*i),z+(width?0:side),false)
        demo.tick(7)
        peak=Math.max(peak,sim.dynamic.size)
        maxBodies=Math.max(maxBodies,sim.actors.size)
      }
      return {maxBodies,peak,shots:sim.shots,broken:demo.strategy.contract.broken,mb:(performance.memory?.usedJSHeapSize/1048576).toFixed(1),pos:demo.state.pos}
    },[x,y,z])
    await p.keyboard.up('Enter')
    await tick(205)
    const end=await p.evaluate(()=>{
       const {sim,renderer}=demo
       renderer.info.autoReset=false;renderer.info.reset()
       demo.tick(3)
       const gl=renderer.getContext()
       gl.finish()
       return {tri:Math.round(renderer.info.render.triangles/1000),calls:renderer.info.render.calls,coasting:sim.rubble.coasting.size,archived:sim.spoil.archived,piles:sim.spoil.piles.size,resting:sim.rubble.resting.size,broken:demo.strategy.contract.broken,hits:sim.hits}
    })
    const row={dest,...stats,...end}
    log.push(row);console.log(JSON.stringify(row))
    assert.ok(row.peak<=115&&row.resting<=510)
  }
  await tick(1180)
  const last=await p.evaluate(()=>[demo.sim.dynamic.size,demo.sim.rubble.moving.size,demo.sim.time-demo.sim.lastThud,demo.sim.rubble.coasting.size])
  console.log('after settle',last)
  assert.ok(!last[0]&&!last[1]&&!last[3]&&last[2]>1.2&&log.at(-1).shots>=420&&log.at(-1).broken>900)
  await key('r')
  assert.equal(await p.evaluate(()=>demo.strategy.contract.broken),0)

  const {writeFile}=await import('node:fs/promises')
  await writeFile('tests/soak.json',JSON.stringify({log,last},null,2))
})
