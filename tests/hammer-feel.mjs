import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,snap,key,aim})=>{
  const energy=[]
  for(const [power,frames] of [[.5,15],[1.75,15]]){
    await p.evaluate(()=>{demo.reset(6);demo.strategy.travel(['打击',-9,92,-9,0,90.85]);demo.tick(10)})
    await key('2')
    const tool='2-'+power
    for(let j=0;j<(power<1?2:3);j++)await key(power<1?'-':'=')
    await aim(-9,0,90.85)
    const record=async()=>p.evaluate(()=>{
      const {sim:s,fx:f,cam}=demo
      const a=f.knock
      return [s.shots,s.hits,a?.material||'',a?.amp||0,a?.stop||0,cam.fov,f.bits.length,s.round]
    })
    await p.keyboard.press('Enter')
    await tick(frames-1)
    assert.equal((await record())[0],0)
    await tick(1)
    const contact=await record()
    console.log('contact',tool,contact)
    assert.deepEqual(contact.slice(0,3),[1,1,'tile'])
    await tick(2)
    const impulse=await record()
    assert(impulse[7]>contact[7]&&impulse[5]<contact[5]&&impulse[6]>10)
    energy.push(contact[3])
    await snap('tool-'+tool+'-shock')
    await tick(3);await snap('tool-'+tool+'-rebound')
    await tick(45)
    assert.equal((await record())[3],0)
    await aim(-9,100,80)
    await p.keyboard.press('Enter');await tick(frames+2)
    const miss=await record();console.log('miss',miss)
    assert.deepEqual(miss.slice(0,4),[2,1,'',0])
  }
  assert(energy[1]>energy[0]*1.6)
})
