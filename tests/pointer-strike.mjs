import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,key,aim})=>{
  const read=()=>p.evaluate(()=>[demo.sim.shots,demo.sim.strikes.length,demo.sim.vehicle,demo.strategy.contract.tool])
  await p.mouse.click(640,360);await tick(3)
  for(const [mode,k] of [['foot',''],['heli','6']]){
     if(k)await key(k)
     await key('5');await aim(-9,14,-19)
     const [start]=await read()
     await p.mouse.down();await tick(3);await p.mouse.up();await tick(3)
     const after=await read();console.log(mode,start,after)
     if(process.argv.includes('--before')){await tick(100);continue}
     assert.equal(after[0]-start,1);assert.equal(after[1],1)
     await p.mouse.click(640,360); await p.mouse.click(640,360);await tick(2)
     assert.equal((await read())[0],start+3);await tick(110);await aim(-9,0,51)
     await p.mouse.down();await p.waitForTimeout(360);await tick(17);await p.mouse.up()
     const held=(await read())[0];console.log('held',await read(),await p.evaluate(()=>demo.strategy.contract.feedback));assert(held>start+4)
     await tick(125);assert.equal((await read())[0],held)
  }
})
