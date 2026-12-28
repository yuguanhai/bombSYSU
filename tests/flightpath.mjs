import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,snap,key,aim})=>{
  for(const air of [false,true]){
    if(air){
      await p.evaluate(()=>{demo.reset(6);demo.tick(4)})
      await key('7');await tick(139)
      await p.keyboard.down('Space');await tick(66);await p.keyboard.up('Space')
    }
    await key('5')
    await aim(-8,15,-18)
    await p.evaluate(()=>demo.fire())
    const label=air?'air':'foot'
    const samples=await p.evaluate(()=>{
      const {sim:s}=demo,c=s.strikes[0]
      if(!c)throw Error('missing strike, '+document.getElementById('notice').textContent)
      const tip=demo.cam.position.clone(),up=tip.clone().set(0,1,0)
      const arr=[]
      for(let i=0;i<164;i++){
        const t=(163-i)/120
        const left=c.left
        c.left=t
        s.presentFlight(0)
        if(c.mesh.visible){
          tip.copy(c.mesh.position).addScaledVector(up.set(0,1,0).applyQuaternion(c.mesh.quaternion),-3.82)
          arr.push(tip.clone())
        }
        c.left=left
      }
      c.mesh.visible=c.streak.mesh.visible=false
      let maxBend=0,reversals=0,screenFrames=0
      demo.cam.updateMatrixWorld()
      for(let i=1;i<arr.length;i++){
        if(arr[i].distanceTo(c.p)>=arr[i-1].distanceTo(c.p)||arr[i].y>=arr[i-1].y)reversals++
        if(i>1)maxBend=Math.max(maxBend,arr[i].clone().sub(arr[i-1]).angleTo(arr[i-1].clone().sub(arr[i-2]))*180/Math.PI)
        const v=arr[i].clone().project(demo.cam)
        if(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1)screenFrames++
      }
      return {air:s.vehicle,count:arr.length,maxBend,reversals,screenFrames,miss:arr.at(-1).distanceTo(c.p)}
    })
    console.log(label,samples)
    assert.ok(samples.maxBend<1&&samples.reversals===0&&samples.screenFrames>=10&&samples.miss<.25)
    let last=0
    for(const i of [66,70,73,76,79,81,84,95,123,188,326]){
      await tick(i-last);last=i
      await snap('flight-'+label+i)
    }
    const state=await p.evaluate(()=>[demo.sim.hits,demo.strategy.contract.broken,demo.sim.strikes.length])
    console.log(label,state)
    assert.ok(state[0]===1&&state[1]>40&&!state[2])
  }
})
